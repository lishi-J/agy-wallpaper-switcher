// Wallpaper Switcher sidecar for Antigravity Theme Plugins.
// Serves a side-pane UI to upload/manage local wallpapers and update themes/custom-{dark,light}.json.
import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const MAX_UPLOAD_BODY = 7 * 1024 * 1024; // base64 overhead
const SURFACES = ['home', 'chat', 'chatColumn'];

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

function readJson(req, limit = 256 * 1024) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { reject(new Error('Request body too large')); req.destroy(); return; }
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
  return `${stem}-${Date.now().toString(36)}${validExt}`;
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
      background: '#0f111a',
      foreground: '#e6e9f5',
      primary: '#818cf8',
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
    return { ...defaultTheme(mode), ...parsed, wallpapers: { ...(parsed.wallpapers || {}) } };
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
  if (typeof next?.primary === 'string' && /^#[0-9a-fA-F]{6}$/.test(next.primary.trim())) {
    seeds.primary = next.primary.trim().toLowerCase();
  }
  const surfNum = Number(next?.surfaceOpacity);
  if (Number.isFinite(surfNum)) {
    const clamped = Math.min(1, Math.max(0.15, surfNum));
    const aa = Math.round(clamped * 255).toString(16).padStart(2, '0');
    const cardRgb = mode === 'light' ? '#ffffff' : '#171a27';
    const sideRgb = mode === 'light' ? '#f1f5f9' : '#131622';
    seeds.card = `${cardRgb}${aa}`;
    seeds.sidebar = `${sideRgb}${aa}`;
    seeds.cardStrong = `${cardRgb}${aa}`;
    seeds.sidebarStrong = `${sideRgb}${aa}`;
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

function htmlPage() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Wallpaper Switcher</title>
<style>
  :root {
    --bg: #12141e;
    --panel: #1a1d2b;
    --border: rgba(255, 255, 255, 0.1);
    --text: #e6e9f5;
    --muted: #9aa3bd;
    --accent: #818cf8;
    --danger: #f87171;
    --ok: #34d399;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background: var(--bg);
    color: var(--text);
    font: 13px/1.5 "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif;
  }
  h1 { margin: 0 0 4px; font-size: 16px; display: flex; align-items: center; gap: 8px; }
  .sub { color: var(--muted); font-size: 12px; margin-bottom: 14px; }
  .tabs { display: flex; gap: 6px; margin-bottom: 12px; }
  .tab {
    flex: 1; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--panel); color: var(--muted); cursor: pointer; font-weight: 600;
  }
  .tab.active { background: rgba(129, 140, 248, 0.18); border-color: var(--accent); color: var(--text); }
  .card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 12px; margin-bottom: 12px;
  }
  .card-title { font-weight: 600; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; }
  .dropzone {
    border: 1.5px dashed rgba(129, 140, 248, 0.5); border-radius: 10px;
    padding: 14px; text-align: center; cursor: pointer; color: var(--muted);
    transition: background .15s, border-color .15s;
  }
  .dropzone.dragover, .dropzone:hover { background: rgba(129, 140, 248, 0.1); border-color: var(--accent); color: var(--text); }
  .gallery {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr));
    gap: 8px; margin-top: 10px;
  }
  .thumb {
    position: relative; border-radius: 8px; overflow: hidden; border: 1.5px solid var(--border);
    background: #0d0f17; cursor: pointer; aspect-ratio: 16 / 10;
  }
  .thumb.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thumb .del {
    position: absolute; top: 3px; right: 3px; width: 20px; height: 20px; border: none;
    border-radius: 999px; background: rgba(0,0,0,0.68); color: #fff; cursor: pointer;
    font-size: 12px; line-height: 20px; padding: 0; display: none;
  }
  .thumb:hover .del { display: block; }
  .thumb .del:hover { background: var(--danger); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0; }
  .row label { color: var(--muted); font-size: 12px; white-space: nowrap; }
  select, input[type="range"], input[type="color"] {
    background: #0f111a; color: var(--text); border: 1px solid var(--border); border-radius: 6px;
  }
  select { padding: 4px 6px; max-width: 170px; font-size: 12px; }
  input[type="range"] { flex: 1; accent-color: var(--accent); }
  input[type="color"] { width: 34px; height: 26px; padding: 2px; cursor: pointer; }
  .val { min-width: 36px; text-align: right; font-variant-numeric: tabular-nums; font-size: 12px; }
  .actions { display: flex; gap: 8px; margin-top: 10px; }
  button.primary {
    flex: 1; padding: 9px 12px; border-radius: 8px; border: none; cursor: pointer;
    background: var(--accent); color: #0f111a; font-weight: 700; font-size: 13px;
  }
  button.primary:hover { filter: brightness(1.08); }
  button.ghost {
    padding: 9px 12px; border-radius: 8px; border: 1px solid var(--border); cursor: pointer;
    background: transparent; color: var(--muted); font-size: 12px;
  }
  button.ghost:hover { color: var(--text); border-color: rgba(255,255,255,0.25); }
  .status { margin-top: 8px; font-size: 12px; min-height: 18px; }
  .status.ok { color: var(--ok); }
  .status.err { color: var(--danger); }
  .tip { font-size: 11.5px; color: var(--muted); margin-top: 8px; line-height: 1.5; }
</style>
</head>
<body>
  <h1>🖼️ 壁纸切换器</h1>
  <div class="sub">上传本地图片并配置首页 / 聊天区 / 对话列背景（支持 PNG / JPG / WebP / SVG）</div>

  <div class="tabs">
    <button class="tab active" data-mode="dark">🌙 深色主题</button>
    <button class="tab" data-mode="light">☀️ 浅色主题</button>
  </div>

  <div class="card">
    <div class="card-title">
      <span>本地壁纸库</span>
      <span id="count" style="color:var(--muted);font-weight:400;font-size:12px"></span>
    </div>
    <div id="dropzone" class="dropzone">点击或拖拽图片到这里上传（≤ 4 MB，SVG ≤ 512 KB）</div>
    <input id="fileInput" type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" hidden>
    <div id="gallery" class="gallery"></div>
  </div>

  <div class="card" id="surfacesCard">
    <div class="card-title"><span>背景区域配置</span></div>
    <div id="surfaces"></div>
    <div class="row" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
      <label for="surfaceOpacity">界面卡片/侧栏不透明度</label>
      <input id="surfaceOpacity" type="range" min="15" max="100" value="85">
      <span id="surfaceOpacityVal" class="val">85%</span>
    </div>
    <div class="row" style="margin-top:6px">
      <label for="accentColor">主题主色调</label>
      <input id="accentColor" type="color" value="#818cf8">
    </div>
    <div class="actions">
      <button id="saveBtn" class="primary">💾 保存并刷新主题</button>
      <button id="clearBtn" class="ghost">清空壁纸</button>
    </div>
    <div id="status" class="status"></div>
    <div class="tip">首次使用请先在 <b>Settings → Appearance → Preset</b>（或插件页）选中 <b>Custom Wallpaper</b>；之后每次点「保存并刷新主题」都会自动热更新。聊天区建议透明度 15%～30% 以保证文字清晰。</div>
  </div>

<script>
(() => {
  const token = new URLSearchParams(location.search).get('token') || '';
  const apiUrl = path => path + (token ? (path.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token) : '');
  const headers = token ? { 'Content-Type': 'application/json', 'X-Sidecar-Token': token } : { 'Content-Type': 'application/json' };

  const SURFACE_META = [
    { key: 'home', label: '首页背景 (Home)', defaultOpacity: 0.9 },
    { key: 'chat', label: '聊天区背景 (Chat)', defaultOpacity: 0.22 },
    { key: 'chatColumn', label: '对话列背景 (Column)', defaultOpacity: 0.18 },
  ];

  let mode = 'dark';
  let state = { wallpapers: [], themes: { dark: {}, light: {} } };
  let activeSurface = 'chat';

  const statusEl = document.getElementById('status');
  const setStatus = (msg, kind = '') => { statusEl.textContent = msg; statusEl.className = 'status ' + kind; };

  async function load() {
    const res = await fetch(apiUrl('/api/state'), { headers });
    state = await res.json();
    render();
  }

  function currentTheme() {
    return state.themes[mode] || { seeds: { primary: '#818cf8' }, wallpapers: {} };
  }

  function render() {
    document.querySelectorAll('.tab').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    document.getElementById('count').textContent = state.wallpapers.length + ' 张';
    const theme = currentTheme();
    document.getElementById('accentColor').value = (theme.seeds?.primary || '#818cf8').slice(0, 7);
    const cardHex = String(theme.seeds?.card || '');
    const surfPct = /^#[0-9a-fA-F]{8}$/.test(cardHex) ? Math.round((parseInt(cardHex.slice(7, 9), 16) / 255) * 100) : 85;
    const surfRange = document.getElementById('surfaceOpacity');
    surfRange.value = String(Math.min(100, Math.max(15, surfPct)));
    document.getElementById('surfaceOpacityVal').textContent = surfRange.value + '%';

    // Gallery
    const gallery = document.getElementById('gallery');
    gallery.replaceChildren();
    const activeSrc = theme.wallpapers?.[activeSurface]?.src || '';
    for (const wp of state.wallpapers) {
      const box = document.createElement('div');
      box.className = 'thumb' + (wp.src === activeSrc ? ' selected' : '');
      box.title = wp.name + '（点击设为当前选中区域背景）';
      const img = document.createElement('img');
      img.src = apiUrl('/api/file?name=' + encodeURIComponent(wp.name));
      img.alt = wp.name;
      box.appendChild(img);

      const del = document.createElement('button');
      del.className = 'del';
      del.textContent = '×';
      del.title = '删除这张壁纸';
      del.addEventListener('click', async e => {
        e.stopPropagation();
        await fetch(apiUrl('/api/delete'), { method: 'POST', headers, body: JSON.stringify({ name: wp.name }) });
        await load();
        setStatus('已删除 ' + wp.name, 'ok');
      });
      box.appendChild(del);

      box.addEventListener('click', () => {
        const cur = currentTheme();
        if (!cur.wallpapers) cur.wallpapers = {};
        const prev = cur.wallpapers[activeSurface] || { opacity: SURFACE_META.find(m => m.key === activeSurface).defaultOpacity, rendering: 'auto' };
        cur.wallpapers[activeSurface] = { ...prev, src: wp.src };
        render();
        setStatus('已选定图片到 ' + activeSurface + '，点下方「保存并刷新主题」生效', '');
      });
      gallery.appendChild(box);
    }

    // Surfaces
    const container = document.getElementById('surfaces');
    container.replaceChildren();
    for (const meta of SURFACE_META) {
      const entry = theme.wallpapers?.[meta.key] || null;
      const wrap = document.createElement('div');
      wrap.style.padding = '8px';
      wrap.style.borderRadius = '8px';
      wrap.style.marginBottom = '8px';
      wrap.style.border = activeSurface === meta.key ? '1px solid var(--accent)' : '1px solid var(--border)';
      wrap.style.background = activeSurface === meta.key ? 'rgba(129,140,248,0.07)' : 'transparent';
      wrap.addEventListener('click', () => { if (activeSurface !== meta.key) { activeSurface = meta.key; render(); } });

      const top = document.createElement('div');
      top.className = 'row';
      top.style.margin = '0 0 6px';
      const lbl = document.createElement('strong');
      lbl.textContent = meta.label;
      lbl.style.fontSize = '12.5px';
      const sel = document.createElement('select');
      const noneOpt = document.createElement('option');
      noneOpt.value = '';
      noneOpt.textContent = '（不使用）';
      sel.appendChild(noneOpt);
      for (const wp of state.wallpapers) {
        const opt = document.createElement('option');
        opt.value = wp.src;
        opt.textContent = wp.name;
        sel.appendChild(opt);
      }
      sel.value = entry?.src || '';
      sel.addEventListener('click', e => e.stopPropagation());
      sel.addEventListener('change', () => {
        const cur = currentTheme();
        if (!cur.wallpapers) cur.wallpapers = {};
        if (!sel.value) {
          delete cur.wallpapers[meta.key];
        } else {
          const prev = cur.wallpapers[meta.key];
          cur.wallpapers[meta.key] = {
            src: sel.value,
            opacity: prev?.opacity ?? meta.defaultOpacity,
            rendering: prev?.rendering || 'auto',
          };
        }
        render();
      });
      top.append(lbl, sel);
      wrap.appendChild(top);

      if (entry?.src) {
        const opRow = document.createElement('div');
        opRow.className = 'row';
        opRow.style.margin = '4px 0';
        const opLbl = document.createElement('label');
        opLbl.textContent = '图片可见度';
        const range = document.createElement('input');
        range.type = 'range';
        range.min = '5';
        range.max = '100';
        range.value = String(Math.round((entry.opacity ?? meta.defaultOpacity) * 100));
        const val = document.createElement('span');
        val.className = 'val';
        val.textContent = range.value + '%';
        const syncOpacity = () => {
          val.textContent = range.value + '%';
          const target = currentTheme().wallpapers?.[meta.key];
          if (target) target.opacity = Number(range.value) / 100;
        };
        range.addEventListener('click', e => e.stopPropagation());
        range.addEventListener('input', syncOpacity);
        range.addEventListener('change', syncOpacity);
        opRow.append(opLbl, range, val);
        wrap.appendChild(opRow);

        const renRow = document.createElement('div');
        renRow.className = 'row';
        renRow.style.margin = '4px 0 0';
        const renLbl = document.createElement('label');
        renLbl.textContent = '缩放渲染';
        const renSel = document.createElement('select');
        renSel.innerHTML = '<option value="auto">平滑 (Auto)</option><option value="pixelated">像素风 (Pixelated)</option>';
        renSel.value = entry.rendering || 'auto';
        renSel.addEventListener('click', e => e.stopPropagation());
        renSel.addEventListener('change', () => {
          const target = currentTheme().wallpapers?.[meta.key];
          if (target) target.rendering = renSel.value;
        });
        renRow.append(renLbl, renSel);
        wrap.appendChild(renRow);
      }
      container.appendChild(wrap);
    }
  }

  async function uploadFile(file) {
    if (!file) return;
    setStatus('正在上传 ' + file.name + '…');
    const dataUrl = await new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = rej;
      reader.readAsDataURL(file);
    });
    const base64 = String(dataUrl).split(',')[1] || '';
    const resp = await fetch(apiUrl('/api/upload'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: file.name, data: base64 }),
    });
    const json = await resp.json();
    if (!resp.ok) { setStatus('上传失败：' + (json.error || resp.status), 'err'); return; }
    await load();
    // Auto-select uploaded image for active surface
    const theme = currentTheme();
    if (!theme.wallpapers) theme.wallpapers = {};
    const meta = SURFACE_META.find(m => m.key === activeSurface);
    theme.wallpapers[activeSurface] = {
      src: json.wallpaper.src,
      opacity: theme.wallpapers[activeSurface]?.opacity ?? meta.defaultOpacity,
      rendering: theme.wallpapers[activeSurface]?.rendering || 'auto',
    };
    render();
    setStatus('上传成功！已选入当前区域，点击「保存并刷新主题」生效', 'ok');
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => { mode = btn.dataset.mode; render(); });
  });

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) uploadFile(fileInput.files[0]); fileInput.value = ''; });
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]);
  });

  const surfRangeEl = document.getElementById('surfaceOpacity');
  const surfValEl = document.getElementById('surfaceOpacityVal');
  surfRangeEl.addEventListener('input', () => { surfValEl.textContent = surfRangeEl.value + '%'; });

  document.getElementById('saveBtn').addEventListener('click', async () => {
    const theme = currentTheme();
    const primary = document.getElementById('accentColor').value;
    const surfaceOpacity = Number(surfRangeEl.value) / 100;
    const resp = await fetch(apiUrl('/api/save'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode, primary, surfaceOpacity, wallpapers: theme.wallpapers || {} }),
    });
    const json = await resp.json();
    if (!resp.ok) { setStatus('保存失败：' + (json.error || resp.status), 'err'); return; }
    state.themes[mode] = json.theme;
    render();
    setStatus('已保存（' + new Date().toLocaleTimeString() + '）！Antigravity 会自动刷新 Custom Wallpaper 主题 ✨', 'ok');
  });

  document.getElementById('clearBtn').addEventListener('click', async () => {
    const resp = await fetch(apiUrl('/api/save'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode, primary: document.getElementById('accentColor').value, wallpapers: {} }),
    });
    const json = await resp.json();
    if (resp.ok) {
      state.themes[mode] = json.theme;
      render();
      setStatus('已清空当前模式的所有背景图', 'ok');
    }
  });

  load().catch(err => setStatus('加载失败：' + err.message, 'err'));
})();
</script>
</body>
</html>`;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(htmlPage());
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
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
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
        sendJson(res, 400, { error: ext === '.svg' ? 'SVG exceeds 512 KiB limit' : 'Image exceeds 4 MiB limit' });
        return;
      }
      const fileName = safeFileName(body.name, ext);
      writeFileSync(join(WALLPAPERS_DIR, fileName), buf);
      sendJson(res, 200, { ok: true, wallpaper: { name: fileName, src: `assets/wallpapers/${fileName}`, size: buf.length } });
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
      for (const m of ['dark', 'light']) {
        const theme = readTheme(m);
        let changed = false;
        for (const s of SURFACES) {
          if (theme.wallpapers?.[s]?.src === rel) { delete theme.wallpapers[s]; changed = true; }
        }
        if (changed) writeTheme(m, { primary: theme.seeds?.primary, wallpapers: theme.wallpapers });
      }
      sendJson(res, 200, { ok: true });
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
