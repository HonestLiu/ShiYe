<div align="center">
  <img src="desktop-client/src-tauri/icons/128x128@2x.png" width="120" alt="拾页图标">
  <h1>拾页</h1>
  <p><strong>把值得再读的内容，留在自己的书架上。</strong></p>
  <p>
    <a href="https://github.com/HonestLiu/ShiYe/stargazers"><img src="https://img.shields.io/github/stars/HonestLiu/ShiYe?style=flat-square&amp;label=Stars&amp;color=5865f2" alt="GitHub Stars"></a>
    <a href="https://github.com/HonestLiu/ShiYe/releases"><img src="https://img.shields.io/github/v/release/HonestLiu/ShiYe?style=flat-square&amp;label=Release&amp;color=5865f2" alt="最新 Release"></a>
    <a href="https://github.com/HonestLiu/ShiYe/actions/workflows/desktop-release.yml"><img src="https://img.shields.io/github/actions/workflow/status/HonestLiu/ShiYe/desktop-release.yml?style=flat-square&amp;label=Build" alt="客户端构建状态"></a>
    <img src="https://img.shields.io/badge/status-preview-5865f2?style=flat-square" alt="预览版">
    <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-5865f2?style=flat-square" alt="支持平台">
  </p>
  <p><a href="README.md">English</a> · 简体中文</p>
</div>

拾页是一款本地优先的稍后读工具。遇到想收藏的文章、网页或 ChatGPT 对话，随手保存；有时间时再离线阅读、整理、标注和导出。内容保存在自己的设备上，无需注册拾页账号。

[下载安装](https://github.com/HonestLiu/ShiYe/releases) · [使用指南](docs/getting-started.md) · [客户端文档](desktop-client/README.md) · [浏览器扩展文档](exporter-extension/README.md)

![拾页内容库界面预览](desktop-client/previews/workspace-library.png)

<sub>界面预览使用测试文章和浏览器模拟环境。</sub>

## 用拾页做什么

- **收藏网页**：保存网页原貌和适合阅读的正文，离线时也能继续看。
- **留住对话**：挑选 ChatGPT 消息存入内容库，方便回顾与整理。
- **专注阅读**：用收藏夹、标签、搜索、星标和阅读进度管理内容。
- **留下自己的想法**：划线高亮、添加批注和笔记，也可以编辑正文。
- **带走你的资料**：导出 HTML、Markdown、TXT、JSON 等格式，或备份整个内容库；macOS 还支持 PDF 导出。

## 开始使用

1. 从 [Releases](https://github.com/HonestLiu/ShiYe/releases) 下载适合自己电脑的客户端和浏览器扩展。
2. 安装并打开客户端；解压扩展，在浏览器的扩展管理页面以开发者模式加载。
3. 在客户端的「设置 → 浏览器连接」中填入扩展 ID，完成配对。
4. 打开想保存的网页，使用扩展收藏；阅读时在拾页客户端打开。

详细步骤和平台要求见[使用指南](docs/getting-started.md)。目前客户端为预览版：macOS 支持 Apple Silicon；Windows 和 Linux 的 Chrome 连接尚需实机验收，原生 PDF 导出暂仅支持 macOS。

## 你的内容，由你掌握

拾页以本地内容库为中心，阅读和整理已有收藏无需远程服务。你可以导出资料和备份，也可以在 macOS 上选择开启 iCloud Drive 同步。网页保存效果会受来源页面影响：请先展开需要的内容，动态媒体和受保护资源可能无法完整保存。

有关同步、备份和采集限制，请查看[客户端文档](desktop-client/README.md)与[扩展文档](exporter-extension/README.md)。

## 文档

- [使用指南](docs/getting-started.md)：安装、配对、使用与平台支持
- [客户端文档](desktop-client/README.md)：功能说明、数据管理、开发与构建
- [浏览器扩展文档](exporter-extension/README.md)：采集、标注与扩展设置
- [旧版 PDF 服务](local-pdf-server/README.md) · [自托管部署](deploy/README.md)：独立的兼容工具，使用稍后读客户端不需要启动它
