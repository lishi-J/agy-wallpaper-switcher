<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Wallpaper Switcher Logo">

# Antigravity Wallpaper Switcher

**A lightweight side-pane wallpaper manager & custom theme plugin for Google Antigravity Desktop.**

[![Google Antigravity](https://img.shields.io/badge/Google%20Antigravity-Desktop%20Plugin-4285F4?style=flat-square&logo=google&logoColor=white)](https://antigravity.google)
[![AGY Sidecar](https://img.shields.io/badge/AGY-Theme%20%2B%20Sidecar%20UI-818cf8?style=flat-square)](https://antigravity.google/docs/plugins)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-ec4899?style=flat-square)](#architecture)
[![Version](https://img.shields.io/badge/Version-1.1.0-6366f1?style=flat-square)](plugin.json)

**English** · [简体中文](README.zh-CN.md)

</div>

---

## Overview

**Antigravity Wallpaper Switcher** (`agy-wallpaper-switcher`) gives you an interactive side-pane UI inside **Google Antigravity Desktop** to upload, organize, and switch custom wallpapers for **Home**, **Chat**, and **Chat Column** — with instant hot-reload and zero manual JSON editing.

Built strictly on Antigravity's official **Theme Plugin** and **Sidecar Web UI** specifications, with **zero external runtime dependencies**.

## Features

- **Ready Out of the Box**: Ships with a built-in default wallpaper (`assets/wallpapers/default-bg.png`) preconfigured for both **Dark** and **Light** `Custom Wallpaper` presets.
- **No Upload Size Limit (Auto WebP Compression)**: Upload 4K/8K static PNG/JPG/WebP files of any size — files over Antigravity's 4 MiB host limit are automatically resized and compressed to high-quality WebP in the browser before saving.
- **Batch Upload, Drag & Drop, and `Ctrl+V` Paste**: Drop multiple images at once or paste directly from the clipboard; thumbnails show usage badges (`H` / `C` / `Col`), support one-click random pick, and require inline confirmation before deletion.
- **Independent Surface Controls**:
  - **Home (`home`)** — background behind the Home view.
  - **Chat (`chat`)** — full conversation pane background.
  - **Chat Column (`chatColumn`)** — reading-column layered background.
  - Surfaces start unselected to prevent accidental overwrites when browsing your gallery.
- **Fine-Grained Visual Tuning**:
  - **Image Visibility (`5%–100%`)** per surface (`opacity`).
  - **Scaling Mode**: Smooth (`auto`) or Pixel Art (`pixelated`).
  - **Independent Card & Sidebar Opacity (`0%–100%`)**: Tune cards/bubbles and sidebar translucency separately all the way down to `0%` full transparency.
  - **Hide Inner Borders (Borderless Mode)**: Optionally set `border`, `cardBorder`, `borderStrong`, and `cardBorderStrong` to transparent for a seamless full-bleed canvas.
  - **Surface Tint Presets**: Switch surface tint palettes (Midnight / Obsidian / Warm / Plum for Dark; Clean / Paper / Mist for Light).
- **Live Mini-Preview & Auto-Apply**: Preview readability in real time inside the side pane, with optional debounced auto-save for instant hot-reload.
- **Adaptive Dark/Light & Bilingual UI**: Side-pane UI follows system light/dark mode and includes a one-click **EN / 中文** toggle.

## Supported Formats & Limits

| Format | Host Limit | Notes |
| :--- | :--- | :--- |
| `.png`, `.jpg`, `.jpeg` | `<= 4 MiB` (auto-compressed if larger) | Static images over 4 MiB are auto-converted to WebP |
| `.webp` | `<= 4 MiB` | Supports both static (auto-compressed if > 4 MiB) and **animated WebP** |
| `.svg` | `<= 512 KiB` | Supports native inline CSS `@keyframes` animations |
| `.gif` | Not supported | Convert `.gif` / `.mp4` to animated `.webp` (`<= 4 MiB`) first |

## Installation

> Requires **Google Antigravity Desktop** and **Node.js >= 22**.

Install via the Antigravity CLI (`agy`):

```bash
agy plugin install https://github.com/lishi-J/agy-wallpaper-switcher
```

Or clone directly into your Antigravity plugins directory:

```bash
git clone https://github.com/lishi-J/agy-wallpaper-switcher.git ~/.gemini/config/plugins/agy-wallpaper-switcher
```

## Quick Start

1. **Apply the Theme Preset (one-time setup)**
   - Open **Customizations → Wallpaper Switcher** and click **Apply** on **Custom Wallpaper** (or go to **Settings → Appearance → Preset** and choose **Custom Wallpaper**).
   - If the preset does not appear immediately after installing, refresh the UI or restart Antigravity once.
2. **Open the Wallpaper Switcher Side Pane**
   - Click the titlebar **⋯** menu or the **+** menu beside the side pane tabs, then choose **Extensions → Wallpaper**.
3. **Customize & Save**
   - Switch between **Dark** and **Light** tabs at the top.
   - Drag & drop or click to upload local images.
   - Select a surface (**Home** / **Chat** / **Chat Column**), pick a wallpaper, tune **Image Visibility** and **UI Card / Sidebar Opacity**, then click **Save & Refresh Theme**.

## Tips for Best Readability

- **Chat background visibility**: `15%–30%` is usually the sweet spot so code blocks and assistant text stay crisp.
- **Strong Contrast veil**: If your wallpaper still looks dim at `100%`, check **Settings → Appearance** and turn off **Strong contrast** (which adds a 55% background veil over chat wallpapers).
- **Revert anytime**: Switch back to `Default` under **Settings → Appearance → Preset** at any time.

## Architecture

```text
agy-wallpaper-switcher/
├── plugin.json                      # Plugin manifest
├── assets/
│   ├── logo.svg                     # Plugin icon
│   └── wallpapers/
│       ├── default-bg.png           # Built-in default wallpaper
│       └── default-nebula.svg       # Fallback minimal SVG wallpaper
├── themes/
│   ├── custom-dark.json             # Dark preset ("Custom Wallpaper")
│   └── custom-light.json            # Light preset ("Custom Wallpaper")
└── sidecars/
    └── manager/
        ├── sidecar.json             # AUX_PANE sidecar descriptor
        ├── server.mjs               # Zero-dependency Node HTTP API & static server
        └── public/
            ├── index.html           # Side-pane UI markup
            ├── style.css            # Adaptive dark/light styles
            └── app.js               # Gallery, auto-compression & live preview logic
```

- **Local-only & secure**: The sidecar binds strictly to `127.0.0.1`, validates Antigravity's `ANTIGRAVITY_SIDECAR_UI_TOKEN` with constant-time comparison, checks file magic bytes, sets `immutable` caching and SVG sandbox CSP headers, blocks path traversal, and writes theme JSONs atomically.
- **No external dependencies**: Uses only built-in Node.js modules (`node:http`, `node:fs`, `node:crypto`, `node:path`).

## Uninstall

```bash
agy plugin disable agy-wallpaper-switcher
agy plugin uninstall agy-wallpaper-switcher
```

## License

This project is licensed under the **[MIT License](LICENSE)** — see the [LICENSE](LICENSE) file for details.
