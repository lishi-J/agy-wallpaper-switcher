<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Wallpaper Switcher Logo">

# Antigravity 壁纸切换器（Wallpaper Switcher）

**专为 Google Antigravity 桌面端打造的轻量侧边栏壁纸管理与自定义主题插件。**

[![Google Antigravity](https://img.shields.io/badge/Google%20Antigravity-Desktop%20Plugin-4285F4?style=flat-square&logo=google&logoColor=white)](https://antigravity.google)
[![AGY Sidecar](https://img.shields.io/badge/AGY-Theme%20%2B%20Sidecar%20UI-818cf8?style=flat-square)](https://antigravity.google/docs/plugins)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-ec4899?style=flat-square)](#项目结构与原理)
[![Version](https://img.shields.io/badge/Version-1.1.0-6366f1?style=flat-square)](plugin.json)

[English](README.md) · **简体中文**

</div>

---

## 简介

**Antigravity 壁纸切换器**（`agy-wallpaper-switcher`）是一款运行在 **Google Antigravity 桌面端** 的独立主题 + 侧边栏插件。你可以通过侧边栏可视化面板直接拖拽上传本地图片，分别配置 **首页（Home）**、**聊天区（Chat）** 和 **对话列（Chat Column）** 的背景图与透度，保存后自动热刷新，无需手动编辑 JSON。

完全基于 Antigravity 官方 **Theme Plugin** 与 **Sidecar Web UI** 规范构建，**零第三方运行时依赖**，不侵入其他插件。

## 核心功能

- **开箱即用默认壁纸**：内置默认背景图（`assets/wallpapers/default-bg.png`），已为深色 / 浅色两套 `Custom Wallpaper` 预设配置好开箱效果。
- **突破上传体积限制（大图自动无感压为 WebP）**：任意大小的 4K/8K 静态 PNG/JPG/WebP 都能直接上传，超过 Antigravity 宿主 4 MiB 上限时自动在浏览器端缩放并压缩为高清 WebP 落盘。
- **批量上传、拖拽与 `Ctrl+V` 剪贴板粘贴**：支持一次拖入多图或直接 `Ctrl+V` 粘贴截图；图库带占用角标（`首`/`聊`/`列`）、一键随机换图、防误删二次确认与长效缓存不闪烁。
- **三区域独立控制**：
  - **首页背景（`home`）**：新建对话 / 首页视图背景。
  - **聊天区背景（`chat`）**：整个对话面板背景。
  - **对话列背景（`chatColumn`）**：叠加在聊天区之上的阅读列背景。
  - 打开面板默认不选中任何区域，防止浏览图库时误触覆盖。
- **精细化外观调节**：
  - **图片可见度（`5% ~ 100%`）**：每个区域独立调节不透明度。
  - **缩放渲染模式**：支持平滑缩放（`auto`）和像素风（`pixelated`）。
  - **独立卡片 / 侧栏不透明度（`0% ~ 100%`）**：分别微调输入框/气泡与侧边栏的通透度，最低支持 `0%` 全透明。
  - **隐藏内部边框线（无边框模式）**：一键将 `border`、`cardBorder`、`borderStrong`、`cardBorderStrong` 设为全透明，打造无边界一体化画布。
  - **界面底色风格预设**：深色（午夜蓝 / 深邃黑 / 暖棕灰 / 柔雾紫）与浅色（纯净白 / 暖纸白 / 雾霾蓝）一键切换。
- **实时迷你预览 & 实时应用开关**：面板顶部内置实时可读性预览，支持防抖自动保存热刷新。
- **浅色/深色系统自适应 & 中英双语切换**：面板样式自动适配系统外观，右上角支持一键切换 `中 / EN`。

## 支持的图片格式与大小限制

| 格式 | 宿主上限 | 说明 |
| :--- | :--- | :--- |
| `.png` / `.jpg` / `.jpeg` | `≤ 4 MiB`（超限自动压缩） | 超过 4 MiB 的静态图会自动在前端压为高清 `.webp` |
| `.webp` | `≤ 4 MiB` | 同时支持静态（超限自动压缩）与 **动态 WebP** |
| `.svg` | `≤ 512 KiB` | 支持内联 CSS `@keyframes` 矢量动效 |
| `.gif` | 不支持 | 建议先将 `.gif` / `.mp4` 转换为 `≤ 4 MiB` 的动态 `.webp` |

## 安装方式

> 需要 **Google Antigravity 桌面端** 及 **Node.js >= 22**。

使用 Antigravity CLI（`agy`）一键安装：

```bash
agy plugin install https://github.com/lishi-J/agy-wallpaper-switcher
```

或直接克隆到 Antigravity 插件目录：

```bash
git clone https://github.com/lishi-J/agy-wallpaper-switcher.git ~/.gemini/config/plugins/agy-wallpaper-switcher
```

## 快速上手

1. **首次启用主题预设（只需操作一次）**
   - 打开 **Customizations（自定义）→ Wallpaper Switcher**，在 **Themes** 卡片中点击 **Custom Wallpaper** 旁的 **Apply**；
   - 或者在 **Settings → Appearance → Preset** 下直接选择 **Custom Wallpaper**（若刚安装完列表未刷新，重启一次 Antigravity 即可）。
2. **打开壁纸切换器侧边栏**
   - 在标题栏 **⋯** 菜单或侧边栏标签旁的 **+** 菜单中，选择 **Extensions → Wallpaper**。
3. **上传并保存生效**
   - 顶部选择要配置的 **深色主题** 或 **浅色主题**；
   - 点击或拖拽图片到上传区；
   - 选中目标区域（首页 / 聊天区 / 对话列），挑图并调节「图片可见度」与「界面卡片/侧栏不透明度」，最后点击 **💾 保存并刷新主题** 即可实时生效。

## 实用小贴士

- **聊天区建议可见度**：推荐设置在 **`15% ~ 30%`**，既能看清壁纸又不会影响代码与文字阅读。
- **拉到 100% 仍觉得发灰？**：请检查 **Settings → Appearance** 是否开启了 **Strong contrast（高对比度）**，该选项会在聊天背景上叠加一层 55% 不透明度的底色遮罩，关闭后会立刻通透许多。
- **随时恢复默认**：在 **Settings → Appearance → Preset** 中切回 `Default` 即可还原官方主题。

## 项目结构与原理

```text
agy-wallpaper-switcher/
├── plugin.json                      # 插件清单
├── assets/
│   ├── logo.svg                     # 插件图标
│   └── wallpapers/
│       ├── default-bg.png           # 内置默认壁纸
│       └── default-nebula.svg       # 备用极简 SVG 星云壁纸
├── themes/
│   ├── custom-dark.json             # 深色主题预设（Custom Wallpaper）
│   └── custom-light.json            # 浅色主题预设（Custom Wallpaper）
└── sidecars/
    └── manager/
        ├── sidecar.json             # 侧边栏 Sidecar 声明
        ├── server.mjs               # 零依赖 Node 本地 API 与静态文件服务
        └── public/
            ├── index.html           # 侧边栏面板页面结构
            ├── style.css            # 深色/浅色自适应样式
            └── app.js               # 图库交互、大图自动压缩与实时预览逻辑
```

- **本地隔离与安全**：Sidecar 仅监听 `127.0.0.1` 回环地址，使用常量时间校验宿主注入的 `ANTIGRAVITY_SIDECAR_UI_TOKEN`，校验文件魔数并阻断路径穿越，为图片启用 `immutable` 缓存与 SVG 沙箱 CSP 头，主题文件采用临时文件原子替换写入。
- **零外部依赖**：仅使用 Node.js 内置模块（`node:http`、`node:fs`、`node:crypto`、`node:path`），启动快、内存占用极低。

## 卸载方式

```bash
agy plugin disable agy-wallpaper-switcher
agy plugin uninstall agy-wallpaper-switcher
```

## 开源协议

本项目基于 **[MIT License](LICENSE)** 协议开源，详见 [LICENSE](LICENSE) 文件。
