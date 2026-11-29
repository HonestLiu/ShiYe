<div align="center">
  <img src="desktop-client/src-tauri/icons/128x128@2x.png" width="120" alt="ShiYe app icon">
  <h1>ShiYe</h1>
  <p><strong>Keep the things worth reading on your own shelf.</strong></p>
  <p>
    <a href="https://github.com/HonestLiu/ShiYe/stargazers"><img src="https://img.shields.io/github/stars/HonestLiu/ShiYe?style=flat-square&amp;label=Stars&amp;color=5865f2" alt="GitHub stars"></a>
    <a href="https://github.com/HonestLiu/ShiYe/releases"><img src="https://img.shields.io/github/v/release/HonestLiu/ShiYe?style=flat-square&amp;label=Release&amp;color=5865f2" alt="Latest release"></a>
    <a href="https://github.com/HonestLiu/ShiYe/actions/workflows/desktop-release.yml"><img src="https://img.shields.io/github/actions/workflow/status/HonestLiu/ShiYe/desktop-release.yml?style=flat-square&amp;label=Build" alt="Desktop build status"></a>
    <img src="https://img.shields.io/badge/status-preview-5865f2?style=flat-square" alt="Preview status">
    <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-5865f2?style=flat-square" alt="Platforms: macOS, Windows, Linux">
  </p>
  <p>English · <a href="README.zh-CN.md">简体中文</a></p>
</div>

ShiYe is a local-first read-it-later app for web pages, articles, and ChatGPT conversations. Save something when you find it, then read, organize, annotate, and export it when you have time. Your library lives on your own device, and no ShiYe account is required.

[Download](https://github.com/HonestLiu/ShiYe/releases) · [Getting started](#getting-started) · [User guide (Chinese)](docs/getting-started.md) · [Desktop docs (Chinese)](desktop-client/README.md) · [Extension docs (Chinese)](exporter-extension/README.md)

![Preview of the ShiYe library](desktop-client/previews/workspace-library.png)

<sub>Interface preview shown with sample articles in a simulated browser environment.</sub>

## What you can do

- **Save pages for later.** Keep both a page snapshot and a distraction-free article view for offline reading.
- **Keep conversations.** Select ChatGPT messages and save them to your library for later reference.
- **Find your way back.** Organize with folders, tags, search, stars, and reading progress.
- **Make it yours.** Highlight text, add annotations and notes, and edit article content.
- **Take your work with you.** Export HTML, Markdown, TXT, and JSON, or back up your library. PDF export is also available on macOS.

## Getting started

1. Download the desktop app for your computer and the browser extension from [Releases](https://github.com/HonestLiu/ShiYe/releases).
2. Install and open the app. Unzip the extension and load the extracted folder in your browser's extension manager with developer mode enabled.
3. In the extension settings, choose **English** under **Interface language**, then copy the extension ID under **ShiYe desktop app**. In the desktop app, open **Settings → Browser connection**, paste the ID, and connect. The desktop app interface is currently in Chinese.
4. Open a page you want to keep and save it with the extension. Find it later in the ShiYe library.

The app is in preview. The macOS build targets Apple Silicon; Chrome connections on Windows and Linux still need testing on real devices. Native PDF export currently supports macOS only. See the [user guide (Chinese)](docs/getting-started.md) for installation details and platform requirements.

## Your library, on your terms

Your saved content and reading records stay in your local library; reading and organizing them does not require a remote service. You can export and back up your data, and optionally enable iCloud Drive sync on macOS.

Capture depends on the source page. Expand the content you want to keep before saving; dynamic media and protected resources may not be captured completely. See the [desktop](desktop-client/README.md) and [extension](exporter-extension/README.md) documentation for details (Chinese).

## Documentation

- [User guide](docs/getting-started.md) — installation, pairing, and platform support (Chinese)
- [Desktop client](desktop-client/README.md) — features, data management, development, and builds (Chinese)
- [Browser extension](exporter-extension/README.md) — capture, annotations, and settings (Chinese)
- [Legacy PDF server](local-pdf-server/README.md) · [Self-hosting](deploy/README.md) — a separate compatibility tool, not required for the read-it-later app (Chinese)
