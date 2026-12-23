// Wallpaper Switcher sidecar for Antigravity Theme Plugins.
// Serves a side-pane UI to upload/manage local wallpapers and update themes/custom-{dark,light}.json.
import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SIDECAR_DIR = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(SIDECAR_DIR, 'public');
const PLUGIN_ROOT = resolve(SIDECAR_DIR, '..', '..');
const THEMES_DIR = join(PLUGIN_ROOT, 'themes');
const WALLPAPERS_DIR = join(PLUGIN_ROOT, 'assets', 'wallpapers');
mkdirSync(THEMES_DIR, { recursive: true });
mkdirSync(WALLPAPERS_DIR, { recursive: true });

const PORT = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || process.env.WALLPAPER_PORT || 0);
const TOKEN = process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '';

const ALLOWED_EXT = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
]);
// Antigravity host hard limits for theme wallpaper rendering.
// Static rasters larger than 4 MiB are auto-compressed to WebP in the browser before upload.
const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const MAX_UPLOAD_BODY = 8 * 1024 * 1024; // covers 4 MiB base64 payload + JSON overhead
const SURFACES = ['home', 'chat', 'chatColumn'];

const TINT_PRESETS = {
  dark: {
    midnight: { background: '#24273a', foreground: '#f0f4ff', card: '#171a27', sidebar: '#131622' },
    obsidian: { background: '#0a0a0c', foreground: '#eceef4', card: '#141418', sidebar: '#101014' },
    warm: { background: '#161311', foreground: '#f2ece4', card: '#211d19', sidebar: '#1b1714' },
    plum: { background: '#14101c', foreground: '#efe9f7', card: '#1e182b', sidebar: '#181323' },
  },
  light: {
    clean: { background: '#f8fafc', foreground: '#0f172a', card: '#ffffff', sidebar: '#f1f5f9' },
    warm: { background: '#faf7f2', foreground: '#1f1a14', card: '#fffdf9', sidebar: '#f3ede2' },
    mist: { background: '#f2f6fb', foreground: '#0f172a', card: '#f8fbff', sidebar: '#e9f0f8' },
  },
};

const sameToken = (provided, expected) => {
  const a = Buffer.from(String(provided || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

function authorized(req, url) {
  if (!TOKEN) return true;
  return sameToken(req.headers['x-sidecar-token'], TOKEN) || sameToken(url.searchParams.get('token'), TOKEN);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendStatic(res, relPath, contentType) {
  const full = join(PUBLIC_DIR, relPath);
  if (!existsSync(full)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(readFileSync(full));
}

function readJson(req, limit = 256 * 1024) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function safeFileName(rawName, fallbackExt = '.png') {
  const ext = extname(String(rawName || '')).toLowerCase();
  const validExt = ALLOWED_EXT.has(ext) ? ext : fallbackExt;
  const stem = String(rawName || 'wallpaper')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'wallpaper';
  const rand = Math.random().toString(36).slice(2, 5);
  return `${stem}-${Date.now().toString(36)}${rand}${validExt}`;
}

function validateMagicBytes(ext, buf) {
  if (ext === '.png') {
    return buf.length >= 8
      && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
      && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.webp') {
    return buf.length >= 12
      && buf.subarray(0, 4).toString('ascii') === 'RIFF'
      && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (ext === '.svg') {
    const text = buf.toString('utf8').trim();
    if (!/<svg[\s>]/i.test(text)) return false;
    if (/<!DOCTYPE[\s\S]*?\[/i.test(text)) return false; // reject DTD internal subset
    return true;
  }
  return false;
}

function extractAlpha(hex, fallback = 0.85) {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{8}$/.test(hex)) {
    return parseInt(hex.slice(7, 9), 16) / 255;
  }
  return fallback;
}

function withAlpha(rgbHex, opacity) {
  const clamped = Math.min(1, Math.max(0, opacity));
  const aa = Math.round(clamped * 255).toString(16).padStart(2, '0');
  return `${rgbHex.slice(0, 7).toLowerCase()}${aa}`;
}

function listWallpapers() {
  if (!existsSync(WALLPAPERS_DIR)) return [];
  return readdirSync(WALLPAPERS_DIR)
    .filter(name => ALLOWED_EXT.has(extname(name).toLowerCase()))
    .map(name => {
      const full = join(WALLPAPERS_DIR, name);
      const st = statSync(full);
      return {
        name,
        src: `assets/wallpapers/${name}`,
        ext: extname(name).toLowerCase().slice(1).toUpperCase(),
        size: st.size,
        mtimeMs: st.mtimeMs,
      };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function themeFile(mode) {
  return join(THEMES_DIR, mode === 'light' ? 'custom-light.json' : 'custom-dark.json');
}

function defaultTheme(mode) {
  if (mode === 'light') {
    return {
      id: 'custom-light',
      label: 'Custom Wallpaper',
      mode: 'light',
      seeds: {
        background: '#f8fafc',
        foreground: '#0f172a',
        primary: '#4f46e5',
        primaryForeground: '#ffffff',
        card: '#ffffffc7',
        sidebar: '#f1f5f9c7',
        cardStrong: '#ffffffc7',
        sidebarStrong: '#f1f5f9c7',
      },
      wallpapers: {
        home: { src: 'assets/wallpapers/default-bg.png', rendering: 'auto', opacity: 0.85 },
        chat: { src: 'assets/wallpapers/default-bg.png', rendering: 'auto', opacity: 0.18 },
      },
    };
  }
  return {
    id: 'custom-dark',
    label: 'Custom Wallpaper',
    mode: 'dark',
    seeds: {
      background: '#24273a',
      foreground: '#f0f4ff',
      primary: '#38bdf8',
      primaryForeground: '#0f111a',
      card: '#171a27b3',
      sidebar: '#131622b3',
      cardStrong: '#171a27b3',
      sidebarStrong: '#131622b3',
    },
    wallpapers: {
      home: { src: 'assets/wallpapers/default-bg.png', rendering: 'auto', opacity: 0.9 },
      chat: { src: 'assets/wallpapers/default-bg.png', rendering: 'auto', opacity: 0.28 },
    },
  };
}

function readTheme(mode) {
  const file = themeFile(mode);
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    return {
      ...defaultTheme(mode),
      ...parsed,
      seeds: { ...defaultTheme(mode).seeds, ...(parsed.seeds || {}) },
      wallpapers: { ...(parsed.wallpapers || {}) },
    };
  } catch {
    return defaultTheme(mode);
  }
}

function writeTheme(mode, next) {
  const file = themeFile(mode);
  const base = readTheme(mode);
  const cleanWallpapers = {};
  for (const surface of SURFACES) {
    const entry = next?.wallpapers?.[surface];
    if (!entry || !entry.src) continue;
    const rel = String(entry.src).replace(/\\/g, '/').replace(/^\/+/, '');
    if (!rel.startsWith('assets/wallpapers/') || rel.includes('..')) continue;
    if (!existsSync(join(PLUGIN_ROOT, rel))) continue;
    const opacityNum = Number(entry.opacity);
    const opacity = Number.isFinite(opacityNum) ? Math.min(1, Math.max(0.05, Math.round(opacityNum * 100) / 100)) : 1;
    const rendering = entry.rendering === 'pixelated' ? 'pixelated' : 'auto';
    cleanWallpapers[surface] = { src: rel, rendering, opacity };
  }

  const seeds = { ...base.seeds };

  const presets = TINT_PRESETS[mode === 'light' ? 'light' : 'dark'];
  const tintPreset = typeof next?.tint === 'string' ? presets[next.tint] : null;
  if (tintPreset) {
    seeds.background = tintPreset.background;
  }

  const defaultPreset = mode === 'light' ? presets.clean : presets.midnight;
  const cardRgb = tintPreset?.card
    || (typeof seeds.card === 'string' && /^#[0-9a-fA-F]{6,8}$/.test(seeds.card) ? seeds.card.slice(0, 7) : defaultPreset.card);
  const sideRgb = tintPreset?.sidebar
    || (typeof seeds.sidebar === 'string' && /^#[0-9a-fA-F]{6,8}$/.test(seeds.sidebar) ? seeds.sidebar.slice(0, 7) : defaultPreset.sidebar);

  const fallbackOpacity = Number.isFinite(Number(next?.surfaceOpacity)) ? Number(next.surfaceOpacity) : null;
  const cardOpacity = Number.isFinite(Number(next?.cardOpacity))
    ? Number(next.cardOpacity)
    : (fallbackOpacity ?? extractAlpha(seeds.card, mode === 'light' ? 0.78 : 0.7));
  const sidebarOpacity = Number.isFinite(Number(next?.sidebarOpacity))
    ? Number(next.sidebarOpacity)
    : (fallbackOpacity ?? extractAlpha(seeds.sidebar, mode === 'light' ? 0.78 : 0.7));

  seeds.card = withAlpha(cardRgb, cardOpacity);
  seeds.sidebar = withAlpha(sideRgb, sidebarOpacity);
  seeds.cardStrong = seeds.card;
  seeds.sidebarStrong = seeds.sidebar;

  if (typeof next?.borderless === 'boolean') {
    if (next.borderless) {
      seeds.border = '#00000000';
      seeds.cardBorder = '#00000000';
      seeds.borderStrong = '#00000000';
      seeds.cardBorderStrong = '#00000000';
    } else {
      delete seeds.border;
      delete seeds.cardBorder;
      delete seeds.borderStrong;
      delete seeds.cardBorderStrong;
    }
  }

  const out = {
    id: mode === 'light' ? 'custom-light' : 'custom-dark',
    label: 'Custom Wallpaper',
    mode: mode === 'light' ? 'light' : 'dark',
    seeds,
    wallpapers: cleanWallpapers,
  };
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  renameSync(tmp, file);
  return out;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');

    if (req.method === 'GET' && url.pathname === '/') {
      sendStatic(res, 'index.html', 'text/html; charset=utf-8');
      return;
    }
    if (req.method === 'GET' && url.pathname === '/assets/style.css') {
      sendStatic(res, 'style.css', 'text/css; charset=utf-8');
      return;
    }
    if (req.method === 'GET' && url.pathname === '/assets/app.js') {
      sendStatic(res, 'app.js', 'application/javascript; charset=utf-8');
      return;
    }

    if (!authorized(req, url)) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/state') {
      sendJson(res, 200, {
        wallpapers: listWallpapers(),
        themes: { dark: readTheme('dark'), light: readTheme('light') },
        tints: TINT_PRESETS,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/file') {
      const name = String(url.searchParams.get('name') || '');
      if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
        sendJson(res, 400, { error: 'Invalid filename' });
        return;
      }
      const ext = extname(name).toLowerCase();
      const mime = ALLOWED_EXT.get(ext);
      const full = join(WALLPAPERS_DIR, name);
      if (!mime || !existsSync(full)) {
        sendJson(res, 404, { error: 'Not found' });
        return;
      }
      const headers = {
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      };
      if (ext === '.svg') {
        headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
      }
      res.writeHead(200, headers);
      res.end(readFileSync(full));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const body = await readJson(req, MAX_UPLOAD_BODY);
      const ext = extname(String(body.name || '')).toLowerCase();
      if (!ALLOWED_EXT.has(ext)) {
        sendJson(res, 400, { error: 'Unsupported format (use PNG, JPG, WebP, or SVG)' });
        return;
      }
      const buf = Buffer.from(String(body.data || ''), 'base64');
      if (!buf.length) {
        sendJson(res, 400, { error: 'Empty file' });
        return;
      }
      const maxBytes = ext === '.svg' ? MAX_SVG_BYTES : MAX_RASTER_BYTES;
      if (buf.length > maxBytes) {
        sendJson(res, 400, {
          error: ext === '.svg'
            ? 'SVG exceeds Antigravity host limit (512 KiB)'
            : 'Image exceeds Antigravity host limit (4 MiB)',
        });
        return;
      }
      if (!validateMagicBytes(ext, buf)) {
        sendJson(res, 400, { error: 'Invalid or corrupted image file content' });
        return;
      }
      const fileName = safeFileName(body.name, ext);
      writeFileSync(join(WALLPAPERS_DIR, fileName), buf);
      sendJson(res, 200, {
        ok: true,
        wallpaper: {
          name: fileName,
          src: `assets/wallpapers/${fileName}`,
          ext: ext.slice(1).toUpperCase(),
          size: buf.length,
          mtimeMs: Date.now(),
        },
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/delete') {
      const body = await readJson(req);
      const name = String(body.name || '');
      if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
        sendJson(res, 400, { error: 'Invalid filename' });
        return;
      }
      const full = join(WALLPAPERS_DIR, name);
      if (existsSync(full)) rmSync(full, { force: true });
      const rel = `assets/wallpapers/${name}`;
      const updatedThemes = {};
      for (const m of ['dark', 'light']) {
        const theme = readTheme(m);
        let changed = false;
        for (const s of SURFACES) {
          if (theme.wallpapers?.[s]?.src === rel) {
            delete theme.wallpapers[s];
            changed = true;
          }
        }
        updatedThemes[m] = changed
          ? writeTheme(m, { wallpapers: theme.wallpapers })
          : theme;
      }
      sendJson(res, 200, { ok: true, deletedSrc: rel, themes: updatedThemes });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/save') {
      const body = await readJson(req);
      const mode = body.mode === 'light' ? 'light' : 'dark';
      const theme = writeTheme(mode, body);
      sendJson(res, 200, { ok: true, theme });
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, 400, { error: err?.message || 'Bad request' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const addr = server.address();
  console.log(`[wallpaper-switcher] listening on http://127.0.0.1:${addr.port}`);
});
