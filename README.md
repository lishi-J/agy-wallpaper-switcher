<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Wallpaper Switcher Logo">

# Antigravity Wallpaper Switcher

**A lightweight side-pane wallpaper manager & custom theme plugin for Google Antigravity Desktop.**

[![Google Antigravity](https://img.shields.io/badge/Google%20Antigravity-Desktop%20Plugin-4285F4?style=flat-square&logo=google&logoColor=white)](https://antigravity.google)
[![AGY Sidecar](https://img.shields.io/badge/AGY-Theme%20%2B%20Sidecar%20UI-818cf8?style=flat-square)](https://antigravity.google/docs/plugins)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-ec4899?style=flat-square)](#architecture)
[![Version](https://img.shields.io/badge/Version-1.0.0-6366f1?style=flat-square)](plugin.json)

**English** · [简体中文](README.zh-CN.md)

</div>

---

## Overview

**Antigravity Wallpaper Switcher** (`agy-wallpaper-switcher`) gives you an interactive side-pane UI inside **Google Antigravity Desktop** to upload, organize, and switch custom wallpapers for **Home**, **Chat**, and **Chat Column** — with instant hot-reload and zero manual JSON editing.

Built strictly on Antigravity's official **Theme Plugin** and **Sidecar Web UI** specifications, with **zero external runtime dependencies**.

## Features

- **Ready Out of the Box**: Ships with a built-in default wallpaper (`assets/wallpapers/default-bg.png`) preconfigured for both **Dark** and **Light** `Custom Wallpaper` presets.
- **Drag & Drop Local Gallery**: Upload images directly from your computer, preview thumbnails in the side pane, assign any image with one click, or delete unused files.
- **Independent Surface Controls**:
  - **Home (`home`)** — background behind the Home view.
  - **Chat (`chat`)** — full conversation pane background.
  - **Chat Column (`chatColumn`)** — reading-column layered background.
- **Fine-Grained Visual Tuning**:
  - **Image Visibility (`5%–100%`)** per surface (`opacity`).
  - **Scaling Mode**: Smooth (`auto`) or Pixel Art (`pixelated`).
  - **UI Card & Sidebar Opacity (`15%–100%`)**: Adjust frosted translucency for cards, input composer, and sidebar (`card`, `sidebar`, `cardStrong`, `sidebarStrong`).
  - **Accent Color**: Live color picker for the theme `primary` seed.
- **Paired Dark & Light Themes**: Configure separate wallpapers, opacities, and accents for Dark mode (`custom-dark.json`) and Light mode (`custom-light.json`).
- **Live Hot-Reload**: Saving writes atomically to `themes/custom-{dark,light}.json`; Antigravity picks up changes automatically without restarting.
- **Animated Wallpaper Support**: Works with animated `.webp` and CSS-animated `.svg` wallpapers.

## Supported Formats & Limits

| Format | Max Size | Notes |
| :--- | :--- | :--- |
| `.png`, `.jpg`, `.jpeg` | `<= 4 MiB` | Standard static wallpapers |
| `.webp` | `<= 4 MiB` | Supports both static and **animated WebP** |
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
        └── server.mjs               # Zero-dependency Node HTTP server & UI
```

- **Local-only & secure**: The sidecar binds strictly to `127.0.0.1`, validates Antigravity's `ANTIGRAVITY_SIDECAR_UI_TOKEN` with constant-time comparison, enforces file extension & size limits, blocks path traversal, and writes theme JSONs atomically.
- **No external dependencies**: Uses only built-in Node.js modules (`node:http`, `node:fs`, `node:crypto`, `node:path`).

## Uninstall

```bash
agy plugin disable agy-wallpaper-switcher
agy plugin uninstall agy-wallpaper-switcher
```

## License

This project is licensed under the **[MIT License](LICENSE)** — see the [LICENSE](LICENSE) file for details.
