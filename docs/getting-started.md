# 拾页使用指南

## 安装与配对

1. 在 [Releases](https://github.com/HonestLiu/ShiYe/releases) 下载客户端安装包和 `shiye-browser-extension.zip`。若尚无适合平台的 Release，请参考[客户端构建说明](../desktop-client/README.md#构建与检查)。
2. 安装并打开客户端。macOS 请先将应用移动到最终安装位置，再进行配对。
3. 解压扩展 ZIP，在浏览器扩展管理页面打开开发者模式，选择「加载已解压的扩展程序」，并选择解压后的目录。
4. 在扩展「导出设置 → 拾页客户端」复制扩展 ID，在客户端「设置 → 浏览器连接」中粘贴并连接。
5. 刷新要使用扩展的网页，然后通过拾页入口保存；在 ChatGPT 页面可以先选择消息，再点击「存到拾页」。

移动客户端或更换扩展 ID 后，请重新配对。更多配对和使用说明见[客户端文档](../desktop-client/README.md#安装与首次连接)和[扩展文档](../exporter-extension/README.md)。

## 平台与当前状态

拾页目前处于预览阶段。Release 工作流配置了 macOS Apple Silicon、Windows x64 和 Linux x64 安装包；实际可下载版本以 Release 页面为准。

- macOS 需要 macOS 13 或更新版本。应用未使用 Apple 开发者证书签名和公证。
- Windows 和 Linux 的浏览器连接面向 Google Chrome，尚需实机验收；Linux 请先打开一次 Chrome。安装包未使用发行证书签名。
- 客户端原生 PDF 导出目前仅支持 macOS。其他格式的使用情况请以实际版本为准。

## 内容与同步

收藏、笔记和阅读记录保存在本机；可在客户端设置中导出或恢复备份。macOS 可选择开启 iCloud Drive 同步，使用条件和限制见 [iCloud Drive 同步](../desktop-client/README.md#icloud-drive-同步0170)。

保存网页前请展开需要的内容。动态加载、虚拟列表、受保护资源和视频等内容可能无法完整保存，建议在收藏后检查结果。更多说明见[通用网页收藏](../desktop-client/README.md#通用网页收藏)。

## 开发与技术文档

- [客户端开发与构建](../desktop-client/README.md#构建与检查)
- [扩展实现与验证](../exporter-extension/README.md)
- [旧版 PDF 服务与部署](../local-pdf-server/README.md)
- [阅读器设计与进度](desktop-reader-plan.md)
