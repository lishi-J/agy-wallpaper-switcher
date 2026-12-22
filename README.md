# Antigravity Wallpaper Switcher (`agy-wallpaper-switcher`)

A lightweight theme & side-pane UI plugin for **Google Antigravity Desktop** that lets you upload, preview, and switch custom **Home**, **Chat**, and **Chat Column** wallpapers with live hot-reload.

一款用于 **Google Antigravity 桌面端** 的轻量壁纸切换与主题插件：支持通过侧边栏面板拖拽上传本地图片、分别配置首页 / 聊天区 / 对话列背景与透明度，保存后自动热刷新。

## Features / 功能特性

- **Built-in Default Wallpaper**: Ships with a default wallpaper (`assets/wallpapers/default-bg.png`) configured for both Dark and Light `Custom Wallpaper` presets.
- **Drag & Drop Local Upload**: Supports `.png`, `.jpg`, `.jpeg`, `.webp` (including animated WebP, `<= 4 MiB`), and `.svg` (`<= 512 KiB`).
- **Per-Surface Controls**: Independently configure **Home**, **Chat**, and **Chat Column** image, visibility/opacity (`5%–100%`), and scaling (`auto` / `pixelated`).
- **Frosted UI Surface Opacity**: Adjust sidebar and card translucency (`15%–100%`) and theme accent color.
- **Zero External Dependencies**: Pure Node.js standard library sidecar + official Antigravity Theme Plugin schema.

## Install / 安装方式

```bash
agy plugin install https://github.com/lishi-J/agy-wallpaper-switcher
```

1. Open **Customizations → Wallpaper Switcher** and click **Apply** on **Custom Wallpaper** (or select **Custom Wallpaper** under **Settings → Appearance → Preset**).
2. Open the **Wallpaper Switcher** side pane from the titlebar **⋯** menu or side pane **+** menu (**Extensions → Wallpaper**).
3. Upload or choose a wallpaper, tune visibility & card translucency, and click **Save & Refresh Theme**.

## License

MIT
