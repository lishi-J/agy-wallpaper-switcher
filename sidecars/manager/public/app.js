(() => {
  const token = new URLSearchParams(location.search).get('token') || '';
  const apiUrl = path => path + (token ? (path.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token) : '');
  const headers = token
    ? { 'Content-Type': 'application/json', 'X-Sidecar-Token': token }
    : { 'Content-Type': 'application/json' };

  const HOST_MAX_RASTER = 4 * 1024 * 1024;
  const TARGET_RASTER = 3.85 * 1024 * 1024;
  const HOST_MAX_SVG = 512 * 1024;

  const I18N = {
    zh: {
      title: '🖼️ 壁纸切换器',
      sub: '无大小限制 · 大图自动压为高清 WebP · 支持拖拽与 Ctrl+V 粘贴',
      langBtn: 'EN',
      tabDark: '🌙 深色主题',
      tabLight: '☀️ 浅色主题',
      libraryTitle: '本地壁纸库',
      random: '🎲 随机',
      count: n => `${n} 张`,
      dropzone: '点击、拖拽多图或 Ctrl+V 粘贴图片（大图自动优化体积）',
      surfaceTitle: '背景与外观',
      autoApply: '实时应用',
      previewProse: 'Aa 正文可读性预览',
      tintLabel: '界面底色风格',
      cardOpLabel: '卡片 / 气泡不透明度',
      sidebarOpLabel: '侧边栏不透明度',
      borderlessLabel: '隐藏内部边框线（无边框）',
      onText: '开启',
      offText: '关闭',
      saveBtn: '💾 保存并刷新主题',
      clearBtn: '清空壁纸',
      tipHtml: '首次使用请在 <b>Settings → Appearance → Preset</b> 选中 <b>Custom Wallpaper</b>；之后每次保存都会自动热更新。聊天区建议可见度 15%～30%。',
      surfaces: [
        { key: 'home', label: '首页背景 (Home)', badge: '首', defaultOpacity: 0.9 },
        { key: 'chat', label: '聊天区背景 (Chat)', badge: '聊', defaultOpacity: 0.22 },
        { key: 'chatColumn', label: '对话列背景 (Column)', badge: '列', defaultOpacity: 0.18 },
      ],
      tints: {
        dark: { midnight: '午夜蓝', obsidian: '深邃黑', warm: '暖棕灰', plum: '柔雾紫' },
        light: { clean: '纯净白', warm: '暖纸白', mist: '雾霾蓝' },
      },
      noneOpt: '（不使用）',
      opacityLabel: '图片可见度',
      renderingLabel: '缩放渲染',
      renderAuto: '平滑 (Auto)',
      renderPixel: '像素风 (Pixelated)',
      confirmDel: '确认?',
      delTitle: '删除这张壁纸',
      delInUse: '该壁纸正在使用中，再次点击「确认?」将移除它',
      deleted: name => `已删除 ${name}`,
      uploading: name => `正在处理 ${name}…`,
      compressing: (name, mb) => `${name} (${mb} MB) 超过宿主 4 MB 上限，正在无感压缩为高清 WebP…`,
      compressedOk: (fromMb, toMb) => `已自动优化为 WebP（${fromMb} MB → ${toMb} MB）并选入当前区域 ✨`,
      uploadOk: n => (n > 1 ? `成功上传 ${n} 张壁纸 ✨` : '上传成功！已选入当前区域 ✨'),
      uploadLibraryOk: n => (n > 1 ? `成功上传 ${n} 张壁纸到图库！请先在下方选中区域再点图应用 ✨` : '上传成功！请先在下方选中区域再点图应用 ✨'),
      pickSurfaceFirst: '请先在下方点击选中「首页 / 聊天区 / 对话列」，再选择或随机壁纸',
      uploadErr: err => `上传失败：${err}`,
      svgTooBig: 'SVG 超过 Antigravity 宿主 512 KB 上限，请精简后再上传',
      animWebpTooBig: '动态 WebP 超过宿主 4 MB 上限（无法自动静帧压缩），请先压缩动图体积',
      selectedHint: s => `已选定到 ${s}，点击「保存并刷新主题」生效`,
      savedOk: t => `已保存并热刷新（${t}）✨`,
      saveErr: err => `保存失败：${err}`,
      cleared: '已清空当前模式的所有背景图',
      noWallpapers: '图库里还没有壁纸，先上传几张吧',
    },
    en: {
      title: '🖼️ Wallpaper Switcher',
      sub: 'No size limit · Auto-compresses large images to WebP · Drag or Ctrl+V',
      langBtn: '中',
      tabDark: '🌙 Dark Theme',
      tabLight: '☀️ Light Theme',
      libraryTitle: 'Local Library',
      random: '🎲 Random',
      count: n => `${n} items`,
      dropzone: 'Click, drop images, or press Ctrl+V to paste (auto-optimizes large files)',
      surfaceTitle: 'Surfaces & Appearance',
      autoApply: 'Auto-apply',
      previewProse: 'Aa Readability Preview',
      tintLabel: 'Surface Tint',
      cardOpLabel: 'Card / Bubble Opacity',
      sidebarOpLabel: 'Sidebar Opacity',
      borderlessLabel: 'Hide Inner Borders',
      onText: 'On',
      offText: 'Off',
      saveBtn: '💾 Save & Refresh Theme',
      clearBtn: 'Clear',
      tipHtml: 'First time: select <b>Custom Wallpaper</b> in <b>Settings → Appearance → Preset</b>. Subsequent saves hot-reload automatically. 15%–30% is ideal for Chat.',
      surfaces: [
        { key: 'home', label: 'Home Background', badge: 'H', defaultOpacity: 0.9 },
        { key: 'chat', label: 'Chat Background', badge: 'C', defaultOpacity: 0.22 },
        { key: 'chatColumn', label: 'Chat Column', badge: 'Col', defaultOpacity: 0.18 },
      ],
      tints: {
        dark: { midnight: 'Midnight', obsidian: 'Obsidian', warm: 'Warm', plum: 'Plum' },
        light: { clean: 'Clean', warm: 'Paper', mist: 'Mist' },
      },
      noneOpt: '(None)',
      opacityLabel: 'Image Opacity',
      renderingLabel: 'Scaling',
      renderAuto: 'Smooth (Auto)',
      renderPixel: 'Pixelated',
      confirmDel: 'Sure?',
      delTitle: 'Delete wallpaper',
      delInUse: 'Wallpaper is in use. Click "Sure?" again to delete.',
      deleted: name => `Deleted ${name}`,
      uploading: name => `Processing ${name}…`,
      compressing: (name, mb) => `${name} (${mb} MB) exceeds host 4 MB limit, auto-compressing to WebP…`,
      compressedOk: (fromMb, toMb) => `Auto-optimized to WebP (${fromMb} MB → ${toMb} MB) ✨`,
      uploadOk: n => (n > 1 ? `Uploaded ${n} wallpapers ✨` : 'Uploaded and selected ✨'),
      uploadLibraryOk: n => (n > 1 ? `Uploaded ${n} wallpapers! Select a surface below to assign ✨` : 'Uploaded! Select a surface below to assign ✨'),
      pickSurfaceFirst: 'Please click a surface (Home / Chat / Column) below first',
      uploadErr: err => `Upload failed: ${err}`,
      svgTooBig: 'SVG exceeds Antigravity host 512 KB limit. Please minify it first.',
      animWebpTooBig: 'Animated WebP exceeds host 4 MB limit (cannot auto-compress without losing frames).',
      selectedHint: s => `Assigned to ${s}. Click Save to apply.`,
      savedOk: t => `Saved & hot-reloaded (${t}) ✨`,
      saveErr: err => `Save failed: ${err}`,
      cleared: 'Cleared all wallpapers for current mode',
      noWallpapers: 'No wallpapers in library yet',
    },
  };

  let lang = localStorage.getItem('agy-wp-lang') || (navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');
  let autoApply = localStorage.getItem('agy-wp-auto') !== 'false';
  let mode = 'dark';
  let activeSurface = null;
  let state = { wallpapers: [], themes: { dark: {}, light: {} }, tints: { dark: {}, light: {} } };
  let dirty = { dark: false, light: false };
  let saveTimer = null;

  const t = () => I18N[lang] || I18N.zh;
  const statusEl = document.getElementById('status');
  const setStatus = (msg, kind = '') => {
    statusEl.textContent = msg;
    statusEl.className = 'status ' + kind;
  };

  function currentTheme() {
    return state.themes[mode] || { seeds: { primary: '#818cf8' }, wallpapers: {} };
  }

  function extractAlphaPct(hex, fallback = 70) {
    if (typeof hex === 'string' && /^#[0-9a-fA-F]{8}$/.test(hex)) {
      return Math.min(100, Math.max(0, Math.round((parseInt(hex.slice(7, 9), 16) / 255) * 100)));
    }
    return fallback;
  }

  function withAlphaHex(rgb, pct) {
    const aa = Math.round((Math.min(100, Math.max(0, pct)) / 100) * 255).toString(16).padStart(2, '0');
    return `${rgb.slice(0, 7)}${aa}`;
  }

  function isThemeBorderless(theme) {
    const b = String(theme?.seeds?.border || '');
    return /^#[0-9a-fA-F]{6}00$/.test(b);
  }

  function detectTintKey(theme) {
    const presets = state.tints?.[mode] || {};
    const bg = String(theme.seeds?.background || '').toLowerCase();
    for (const [k, v] of Object.entries(presets)) {
      if (v.background.toLowerCase() === bg) return k;
    }
    return mode === 'light' ? 'clean' : 'midnight';
  }

  function pickContrastInk(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const toLin = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const l = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    return l > 0.36 ? '#0f111a' : '#ffffff';
  }

  function formatSize(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function applyStaticLabels() {
    const L = t();
    document.getElementById('titleText').textContent = L.title;
    document.getElementById('subText').textContent = L.sub;
    document.getElementById('langBtn').textContent = L.langBtn;
    document.getElementById('tabDark').textContent = L.tabDark;
    document.getElementById('tabLight').textContent = L.tabLight;
    document.getElementById('libraryTitle').textContent = L.libraryTitle;
    document.getElementById('randomBtn').textContent = L.random;
    document.getElementById('dropzone').textContent = L.dropzone;
    document.getElementById('surfaceTitle').textContent = L.surfaceTitle;
    document.getElementById('autoApplyLabel').textContent = L.autoApply;
    document.getElementById('previewText').textContent = L.previewProse;
    document.getElementById('tintLabel').textContent = L.tintLabel;
    document.getElementById('cardOpLabel').textContent = L.cardOpLabel;
    document.getElementById('sidebarOpLabel').textContent = L.sidebarOpLabel;
    document.getElementById('borderlessLabel').textContent = L.borderlessLabel;
    document.getElementById('saveBtn').textContent = L.saveBtn;
    document.getElementById('clearBtn').textContent = L.clearBtn;
    document.getElementById('tipText').innerHTML = L.tipHtml;
  }

  function updatePreview() {
    const theme = currentTheme();
    const seeds = theme.seeds || {};
    const entry = theme.wallpapers?.[activeSurface] || theme.wallpapers?.chat || theme.wallpapers?.home;
    const box = document.getElementById('previewBox');
    const bgEl = document.getElementById('previewBg');
    const sideEl = document.getElementById('previewSidebar');
    const cardEl = document.getElementById('previewCard');
    const proseEl = document.getElementById('previewText');
    const btnEl = document.getElementById('previewBtn');

    box.style.background = seeds.background || (mode === 'light' ? '#f8fafc' : '#24273a');
    const fg = seeds.foreground || (mode === 'light' ? '#0f172a' : '#e6e9f5');
    proseEl.style.color = fg;
    sideEl.style.color = fg;
    cardEl.style.color = fg;

    const primary = (seeds.primary || '#818cf8').slice(0, 7);
    btnEl.style.background = primary;
    btnEl.style.color = pickContrastInk(primary);

    sideEl.style.background = seeds.sidebar || (mode === 'light' ? '#f1f5f9c7' : '#131622b3');
    cardEl.style.background = seeds.card || (mode === 'light' ? '#ffffffc7' : '#171a27b3');
    const isBorderless = isThemeBorderless(theme);
    const borderStyle = isBorderless ? 'transparent' : 'rgba(255, 255, 255, 0.08)';
    sideEl.style.borderColor = borderStyle;
    cardEl.style.borderColor = borderStyle;

    if (entry?.src) {
      const name = entry.src.split('/').pop();
      bgEl.style.backgroundImage = `url("${apiUrl('/api/file?name=' + encodeURIComponent(name))}")`;
      bgEl.style.opacity = String(entry.opacity ?? 1);
      bgEl.style.imageRendering = entry.rendering === 'pixelated' ? 'pixelated' : 'auto';
    } else {
      bgEl.style.backgroundImage = 'none';
      bgEl.style.opacity = '0';
    }
  }

  function updateGalleryDecorations() {
    const theme = currentTheme();
    const activeSrc = activeSurface ? (theme.wallpapers?.[activeSurface]?.src || '') : '';
    const L = t();
    const usageMap = new Map();
    for (const meta of L.surfaces) {
      const src = theme.wallpapers?.[meta.key]?.src;
      if (src) {
        const arr = usageMap.get(src) || [];
        arr.push(meta.badge);
        usageMap.set(src, arr);
      }
    }
    document.querySelectorAll('#gallery .thumb').forEach(box => {
      const src = box.dataset.src;
      box.classList.toggle('selected', src === activeSrc);
      const badgesEl = box.querySelector('.badges');
      badgesEl.replaceChildren();
      for (const b of usageMap.get(src) || []) {
        const span = document.createElement('span');
        span.className = 'badge';
        span.textContent = b;
        badgesEl.appendChild(span);
      }
    });
  }

  function renderGallery() {
    const gallery = document.getElementById('gallery');
    document.getElementById('count').textContent = t().count(state.wallpapers.length);
    gallery.replaceChildren();

    for (const wp of state.wallpapers) {
      const box = document.createElement('div');
      box.className = 'thumb';
      box.dataset.src = wp.src;
      box.title = `${wp.name} (${wp.ext || ''} · ${formatSize(wp.size)})`;

      const img = document.createElement('img');
      img.loading = 'lazy';
      img.src = apiUrl('/api/file?name=' + encodeURIComponent(wp.name));
      img.alt = wp.name;
      box.appendChild(img);

      const badges = document.createElement('div');
      badges.className = 'badges';
      box.appendChild(badges);

      const del = document.createElement('button');
      del.className = 'del';
      del.textContent = '×';
      del.title = t().delTitle;
      let resetTimer = null;

      del.addEventListener('click', async e => {
        e.stopPropagation();
        if (!del.classList.contains('confirming')) {
          del.classList.add('confirming');
          del.textContent = t().confirmDel;
          const inUse = ['dark', 'light'].some(m =>
            Object.values(state.themes[m]?.wallpapers || {}).some(w => w?.src === wp.src)
          );
          if (inUse) setStatus(t().delInUse, 'err');
          resetTimer = setTimeout(() => {
            del.classList.remove('confirming');
            del.textContent = '×';
          }, 3000);
          return;
        }
        clearTimeout(resetTimer);
        const resp = await fetch(apiUrl('/api/delete'), {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: wp.name }),
        });
        const json = await resp.json();
        if (resp.ok) {
          state.wallpapers = state.wallpapers.filter(item => item.name !== wp.name);
          // Only strip deleted src from in-memory drafts without wiping unsaved edits
          for (const m of ['dark', 'light']) {
            const wps = state.themes[m]?.wallpapers || {};
            for (const key of Object.keys(wps)) {
              if (wps[key]?.src === wp.src) delete wps[key];
            }
          }
          renderGallery();
          renderControls();
          setStatus(t().deleted(wp.name), 'ok');
        } else {
          setStatus(json.error || 'Delete failed', 'err');
        }
      });
      box.appendChild(del);

      box.addEventListener('click', () => {
        if (!activeSurface) {
          setStatus(t().pickSurfaceFirst, 'err');
          document.getElementById('surfaces').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }
        const cur = currentTheme();
        if (!cur.wallpapers) cur.wallpapers = {};
        const meta = t().surfaces.find(m => m.key === activeSurface);
        const prev = cur.wallpapers[activeSurface] || { opacity: meta.defaultOpacity, rendering: 'auto' };
        cur.wallpapers[activeSurface] = { ...prev, src: wp.src };
        renderControls();
        updateGalleryDecorations();
        markDirtyAndMaybeSave(t().selectedHint(meta.label));
      });

      gallery.appendChild(box);
    }
    updateGalleryDecorations();
  }

  function renderTintPills() {
    const wrap = document.getElementById('tintPills');
    wrap.replaceChildren();
    const theme = currentTheme();
    const currentKey = detectTintKey(theme);
    const presets = state.tints?.[mode] || {};
    const labels = t().tints[mode] || {};

    for (const [key, preset] of Object.entries(presets)) {
      const btn = document.createElement('button');
      btn.className = 'tint-pill' + (key === currentKey ? ' active' : '');
      const dot = document.createElement('span');
      dot.className = 'tint-dot';
      dot.style.background = preset.background;
      btn.append(dot, document.createTextNode(labels[key] || key));
      btn.addEventListener('click', () => {
        const cur = currentTheme();
        const cardPct = Number(document.getElementById('cardOpacity').value);
        const sidePct = Number(document.getElementById('sidebarOpacity').value);
        cur.seeds.background = preset.background;
        cur.seeds.card = withAlphaHex(preset.card, cardPct);
        cur.seeds.sidebar = withAlphaHex(preset.sidebar, sidePct);
        cur._tint = key;
        renderTintPills();
        updatePreview();
        markDirtyAndMaybeSave();
      });
      wrap.appendChild(btn);
    }
  }

  function renderControls() {
    document.querySelectorAll('.tab').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    const theme = currentTheme();

    const cardPct = extractAlphaPct(theme.seeds?.card, mode === 'light' ? 78 : 70);
    const sidePct = extractAlphaPct(theme.seeds?.sidebar, mode === 'light' ? 78 : 70);
    document.getElementById('cardOpacity').value = String(cardPct);
    document.getElementById('cardOpacityVal').textContent = cardPct + '%';
    document.getElementById('sidebarOpacity').value = String(sidePct);
    document.getElementById('sidebarOpacityVal').textContent = sidePct + '%';
    const borderless = isThemeBorderless(theme);
    document.getElementById('borderlessToggle').checked = borderless;
    document.getElementById('borderlessState').textContent = borderless ? t().onText : t().offText;
    document.getElementById('saveBtn').classList.toggle('dirty', !!dirty[mode]);

    renderTintPills();

    const L = t();
    const container = document.getElementById('surfaces');
    container.replaceChildren();
    for (const meta of L.surfaces) {
      const entry = theme.wallpapers?.[meta.key] || null;
      const wrap = document.createElement('div');
      wrap.className = 'surface-item' + (activeSurface === meta.key ? ' active' : '');
      wrap.addEventListener('click', () => {
        if (activeSurface !== meta.key) {
          activeSurface = meta.key;
          renderControls();
          updateGalleryDecorations();
        }
      });

      const top = document.createElement('div');
      top.className = 'row';
      top.style.margin = '0 0 4px';
      const lbl = document.createElement('strong');
      lbl.textContent = meta.label;
      lbl.style.fontSize = '12.5px';

      const sel = document.createElement('select');
      const noneOpt = document.createElement('option');
      noneOpt.value = '';
      noneOpt.textContent = L.noneOpt;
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
        activeSurface = meta.key;
        renderControls();
        updateGalleryDecorations();
        markDirtyAndMaybeSave();
      });
      top.append(lbl, sel);
      wrap.appendChild(top);

      if (entry?.src) {
        const opRow = document.createElement('div');
        opRow.className = 'row';
        opRow.style.margin = '4px 0';
        const opLbl = document.createElement('label');
        opLbl.textContent = L.opacityLabel;
        const range = document.createElement('input');
        range.type = 'range';
        range.min = '5';
        range.max = '100';
        range.value = String(Math.round((entry.opacity ?? meta.defaultOpacity) * 100));
        const val = document.createElement('span');
        val.className = 'val';
        val.textContent = range.value + '%';
        const syncOpacity = isFinal => {
          val.textContent = range.value + '%';
          const target = currentTheme().wallpapers?.[meta.key];
          if (target) target.opacity = Number(range.value) / 100;
          updatePreview();
          if (isFinal) markDirtyAndMaybeSave();
          else markDirtyOnly();
        };
        range.addEventListener('click', e => e.stopPropagation());
        range.addEventListener('input', () => syncOpacity(false));
        range.addEventListener('change', () => syncOpacity(true));
        opRow.append(opLbl, range, val);
        wrap.appendChild(opRow);

        const renRow = document.createElement('div');
        renRow.className = 'row';
        renRow.style.margin = '4px 0 0';
        const renLbl = document.createElement('label');
        renLbl.textContent = L.renderingLabel;
        const renSel = document.createElement('select');
        renSel.innerHTML = `<option value="auto">${L.renderAuto}</option><option value="pixelated">${L.renderPixel}</option>`;
        renSel.value = entry.rendering || 'auto';
        renSel.addEventListener('click', e => e.stopPropagation());
        renSel.addEventListener('change', () => {
          const target = currentTheme().wallpapers?.[meta.key];
          if (target) target.rendering = renSel.value;
          updatePreview();
          markDirtyAndMaybeSave();
        });
        renRow.append(renLbl, renSel);
        wrap.appendChild(renRow);
      }
      container.appendChild(wrap);
    }

    updatePreview();
  }

  function markDirtyOnly() {
    dirty[mode] = true;
    document.getElementById('saveBtn').classList.add('dirty');
  }

  function markDirtyAndMaybeSave(manualHint = '') {
    markDirtyOnly();
    if (autoApply) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveTheme(mode), 320);
    } else if (manualHint) {
      setStatus(manualHint, '');
    }
  }

  async function saveTheme(targetMode = mode) {
    const theme = state.themes[targetMode];
    if (!theme) return;
    const cardOpacity = extractAlphaPct(theme.seeds?.card, targetMode === 'light' ? 78 : 70) / 100;
    const sidebarOpacity = extractAlphaPct(theme.seeds?.sidebar, targetMode === 'light' ? 78 : 70) / 100;
    const tint = theme._tint || detectTintKey(theme);
    const resp = await fetch(apiUrl('/api/save'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        mode: targetMode,
        tint,
        cardOpacity,
        sidebarOpacity,
        borderless: isThemeBorderless(theme),
        wallpapers: theme.wallpapers || {},
      }),
    });
    const json = await resp.json();
    if (!resp.ok) {
      setStatus(t().saveErr(json.error || resp.status), 'err');
      return;
    }
    state.themes[targetMode] = json.theme;
    dirty[targetMode] = false;
    if (targetMode === mode) {
      document.getElementById('saveBtn').classList.remove('dirty');
      updatePreview();
    }
    setStatus(t().savedOk(new Date().toLocaleTimeString()), 'ok');
  }

  async function isAnimatedWebP(file) {
    if (!file.name.toLowerCase().endsWith('.webp') && file.type !== 'image/webp') return false;
    const buf = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    const ascii = String.fromCharCode(...buf);
    return ascii.includes('ANIM');
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function compressRasterToWebP(file) {
    const bitmap = await createImageBitmap(file);
    const maxDims = [2560, 2048, 1920, 1600, 1280];
    const qualities = [0.9, 0.82, 0.72, 0.6];
    let bestBlob = null;

    for (const maxDim of maxDims) {
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, w, h);

      for (const q of qualities) {
        const blob = await new Promise(res => canvas.toBlob(res, 'image/webp', q));
        if (!blob) continue;
        bestBlob = blob;
        if (blob.size <= TARGET_RASTER) {
          bitmap.close();
          return blob;
        }
      }
    }
    bitmap.close();
    return bestBlob;
  }

  async function uploadSingleFile(file) {
    const rawName = file.name || `pasted-${Date.now()}.png`;
    const isSvg = rawName.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml';

    if (isSvg) {
      if (file.size > HOST_MAX_SVG) throw new Error(t().svgTooBig);
      const base64 = await blobToBase64(file);
      return { name: rawName, base64, compressed: false };
    }

    if (file.size <= HOST_MAX_RASTER) {
      const base64 = await blobToBase64(file);
      return { name: rawName, base64, compressed: false };
    }

    // Large image (> 4 MiB): preserve animated WebP check, auto-compress static rasters
    if (await isAnimatedWebP(file)) {
      throw new Error(t().animWebpTooBig);
    }

    const fromMb = (file.size / (1024 * 1024)).toFixed(2);
    setStatus(t().compressing(rawName, fromMb));
    const compressedBlob = await compressRasterToWebP(file);
    if (!compressedBlob || compressedBlob.size > HOST_MAX_RASTER) {
      throw new Error('Compression failed to fit within 4 MB host limit');
    }
    const base64 = await blobToBase64(compressedBlob);
    const outName = rawName.replace(/\.[^.]+$/, '') + '.webp';
    const toMb = (compressedBlob.size / (1024 * 1024)).toFixed(2);
    return { name: outName, base64, compressed: true, fromMb, toMb };
  }

  async function uploadFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    let uploadedCount = 0;
    let lastWp = null;
    let lastCompressedMsg = '';

    for (const file of files) {
      try {
        setStatus(t().uploading(file.name || 'image'));
        const payload = await uploadSingleFile(file);
        const resp = await fetch(apiUrl('/api/upload'), {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: payload.name, data: payload.base64 }),
        });
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.error || resp.status);
        state.wallpapers.unshift(json.wallpaper);
        lastWp = json.wallpaper;
        uploadedCount += 1;
        if (payload.compressed) {
          lastCompressedMsg = t().compressedOk(payload.fromMb, payload.toMb);
        }
      } catch (err) {
        setStatus(t().uploadErr(err.message), 'err');
      }
    }

    if (lastWp) {
      if (activeSurface) {
        const theme = currentTheme();
        if (!theme.wallpapers) theme.wallpapers = {};
        const meta = t().surfaces.find(m => m.key === activeSurface);
        theme.wallpapers[activeSurface] = {
          src: lastWp.src,
          opacity: theme.wallpapers[activeSurface]?.opacity ?? meta.defaultOpacity,
          rendering: theme.wallpapers[activeSurface]?.rendering || 'auto',
        };
        renderGallery();
        renderControls();
        setStatus(lastCompressedMsg || t().uploadOk(uploadedCount), 'ok');
        markDirtyAndMaybeSave();
      } else {
        renderGallery();
        renderControls();
        setStatus(lastCompressedMsg || t().uploadLibraryOk(uploadedCount), 'ok');
      }
    }
  }

  async function load() {
    const res = await fetch(apiUrl('/api/state'), { headers });
    state = await res.json();
    applyStaticLabels();
    document.getElementById('autoApply').checked = autoApply;
    renderGallery();
    renderControls();
  }

  // Event bindings
  document.getElementById('langBtn').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    localStorage.setItem('agy-wp-lang', lang);
    applyStaticLabels();
    renderGallery();
    renderControls();
  });

  document.getElementById('autoApply').addEventListener('change', e => {
    autoApply = e.target.checked;
    localStorage.setItem('agy-wp-auto', String(autoApply));
    if (autoApply && dirty[mode]) saveTheme(mode);
  });

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      renderControls();
      updateGalleryDecorations();
    });
  });

  document.getElementById('randomBtn').addEventListener('click', () => {
    if (!state.wallpapers.length) {
      setStatus(t().noWallpapers, 'err');
      return;
    }
    if (!activeSurface) {
      setStatus(t().pickSurfaceFirst, 'err');
      document.getElementById('surfaces').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const cur = currentTheme();
    const curSrc = cur.wallpapers?.[activeSurface]?.src || '';
    const pool = state.wallpapers.length > 1
      ? state.wallpapers.filter(w => w.src !== curSrc)
      : state.wallpapers;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!cur.wallpapers) cur.wallpapers = {};
    const meta = t().surfaces.find(m => m.key === activeSurface);
    cur.wallpapers[activeSurface] = {
      src: pick.src,
      opacity: cur.wallpapers[activeSurface]?.opacity ?? meta.defaultOpacity,
      rendering: cur.wallpapers[activeSurface]?.rendering || 'auto',
    };
    renderControls();
    updateGalleryDecorations();
    markDirtyAndMaybeSave();
  });

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) uploadFiles(fileInput.files);
    fileInput.value = '';
  });
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
  });

  document.addEventListener('paste', e => {
    const items = Array.from(e.clipboardData?.items || []);
    const files = items
      .filter(it => it.kind === 'file' && it.type.startsWith('image/'))
      .map(it => it.getAsFile())
      .filter(Boolean);
    if (files.length) {
      e.preventDefault();
      uploadFiles(files);
    }
  });

  const bindOpacitySlider = (id, valId, seedKey) => {
    const el = document.getElementById(id);
    const valEl = document.getElementById(valId);
    const sync = isFinal => {
      valEl.textContent = el.value + '%';
      const cur = currentTheme();
      const rgb = (cur.seeds?.[seedKey] || (mode === 'light' ? '#ffffff' : '#171a27')).slice(0, 7);
      cur.seeds[seedKey] = withAlphaHex(rgb, Number(el.value));
      updatePreview();
      if (isFinal) markDirtyAndMaybeSave();
      else markDirtyOnly();
    };
    el.addEventListener('input', () => sync(false));
    el.addEventListener('change', () => sync(true));
  };
  bindOpacitySlider('cardOpacity', 'cardOpacityVal', 'card');
  bindOpacitySlider('sidebarOpacity', 'sidebarOpacityVal', 'sidebar');

  document.getElementById('borderlessToggle').addEventListener('change', e => {
    const enabled = e.target.checked;
    const cur = currentTheme();
    if (!cur.seeds) cur.seeds = {};
    if (enabled) {
      cur.seeds.border = '#00000000';
      cur.seeds.cardBorder = '#00000000';
      cur.seeds.borderStrong = '#00000000';
      cur.seeds.cardBorderStrong = '#00000000';
    } else {
      delete cur.seeds.border;
      delete cur.seeds.cardBorder;
      delete cur.seeds.borderStrong;
      delete cur.seeds.cardBorderStrong;
    }
    document.getElementById('borderlessState').textContent = enabled ? t().onText : t().offText;
    updatePreview();
    markDirtyAndMaybeSave();
  });

  document.getElementById('saveBtn').addEventListener('click', () => saveTheme(mode));

  document.getElementById('clearBtn').addEventListener('click', async () => {
    const cur = currentTheme();
    cur.wallpapers = {};
    renderControls();
    updateGalleryDecorations();
    await saveTheme(mode);
    setStatus(t().cleared, 'ok');
  });

  load().catch(err => setStatus('Load failed: ' + err.message, 'err'));
})();
