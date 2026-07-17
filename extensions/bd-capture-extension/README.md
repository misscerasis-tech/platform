# BD OS Capture Extension

Chrome / Edge MV3 信息捕获插件 MVP。

## 功能

- 在网页选中文字后，通过右键菜单“发送到 BD OS”发送到工作台。
- 使用快捷键 `Alt+Shift+B` 捕获当前选中文本。
- Popup 支持确认写入、保存到待确认、取消。
- 自动带上 `selectedText`、`pageTitle`、`pageUrl`、`sourceType`、`capturedAt`。
- 识别 Gmail、Outlook Web、WhatsApp Web、LinkedIn、飞书网页和普通网页。

## 本地安装

1. 启动 BD OS 工作台，默认地址为 `http://localhost:3000`。
2. 打开 Chrome 或 Edge 的扩展管理页面。
3. 开启开发者模式。
4. 选择“加载已解压的扩展程序”。
5. 选择本目录：`extensions/bd-capture-extension`。
6. 如需修改 API 地址，打开插件设置页。

## API

插件调用：

```http
POST /api/capture
```

请求字段：

- `selectedText`
- `pageTitle`
- `pageUrl`
- `sourceType`
- `capturedAt`
- `optionalContext`
