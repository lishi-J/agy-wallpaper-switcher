<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Wallpaper Switcher Logo">

# Antigravity 壁纸切换器（Wallpaper Switcher）

**专为 Google Antigravity 桌面端打造的轻量侧边栏壁纸管理与自定义主题插件。**

[![Google Antigravity](https://img.shields.io/badge/Google%20Antigravity-Desktop%20Plugin-4285F4?style=flat-square&logo=google&logoColor=white)](https://antigravity.google)
[![AGY Sidecar](https://img.shields.io/badge/AGY-Theme%20%2B%20Sidecar%20UI-818cf8?style=flat-square)](https://antigravity.google/docs/plugins)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-ec4899?style=flat-square)](#项目结构与原理)
[![Version](https://img.shields.io/badge/Version-1.0.0-6366f1?style=flat-square)](plugin.json)

[English](README.md) · **简体中文**

</div>

---

## 简介

**Antigravity 壁纸切换器**（`agy-wallpaper-switcher`）是一款运行在 **Google Antigravity 桌面端** 的独立主题 + 侧边栏插件。你可以通过侧边栏可视化面板直接拖拽上传本地图片，分别配置 **首页（Home）**、**聊天区（Chat）** 和 **对话列（Chat Column）** 的背景图与透度，保存后自动热刷新，无需手动编辑 JSON。

完全基于 Antigravity 官方 **Theme Plugin** 与 **Sidecar Web UI** 规范构建，**零第三方运行时依赖**，不侵入其他插件。

## 核心功能

- **开箱即用默认壁纸**：内置默认背景图（`assets/wallpapers/default-bg.png`），已为深色 / 浅色两套 `Custom Wallpaper` 预设配置好开箱效果。
- **本地图库与拖拽上传**：支持点击或直接拖拽本地图片上传，侧边栏缩略图预览、一键选用、随时删除。
- **三区域独立控制**：
  - **首页背景（`home`）**：新建对话 / 首页视图背景。
  - **聊天区背景（`chat`）**：整个对话面板背景。
  - **对话列背景（`chatColumn`）**：叠加在聊天区之上的阅读列背景。
- **精细化外观调节**：
  - **图片可见度（`5% ~ 100%`）**：每个区域独立调节不透明度。
  - **缩放渲染模式**：支持平滑缩放（`auto`）和像素风（`pixelated`）。
  - **界面卡片 / 侧栏不透明度（`15% ~ 100%`）**：实时调整输入框、用户气泡与左侧栏的毛玻璃通透感（同步写入 `card`、`sidebar`、`cardStrong`、`sidebarStrong`）。
  - **主题主色调**：内置取色器自定义主题强调色（`primary`）。
- **深色 / 浅色双主题独立保存**：顶部一键切换配置深色主题（`custom-dark.json`）与浅色主题（`custom-light.json`）。
- **自动热刷新**：保存时原子写入主题配置，Antigravity 自动重载壁纸，无需重启客户端。
- **支持动态壁纸**：原生支持动态 `.webp` 与带 CSS `@keyframes` 动画的 `.svg`。

## 支持的图片格式与大小限制

| 格式 | 大小上限 | 说明 |
| :--- | :--- | :--- |
| `.png` / `.jpg` / `.jpeg` | `≤ 4 MiB` | 常规静态壁纸 |
| `.webp` | `≤ 4 MiB` | 同时支持静态与 **动态 WebP** |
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
        └── server.mjs               # 零依赖 Node 本地服务与交互面板
```

- **本地隔离与安全**：Sidecar 仅监听 `127.0.0.1` 回环地址，使用常量时间校验宿主注入的 `ANTIGRAVITY_SIDECAR_UI_TOKEN`，严格校验文件后缀与体积并阻断路径穿越，主题文件采用临时文件原子替换写入。
- **零外部依赖**：仅使用 Node.js 内置模块（`node:http`、`node:fs`、`node:crypto`、`node:path`），启动快、内存占用极低。

## 卸载方式

```bash
agy plugin disable agy-wallpaper-switcher
agy plugin uninstall agy-wallpaper-switcher
```

## 开源协议

本项目基于 **[MIT License](LICENSE)** 协议开源，详见 [LICENSE](LICENSE) 文件。
