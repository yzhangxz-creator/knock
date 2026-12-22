# 敲敲 (Knock)

个人 AI 收集箱：截屏或粘贴文字后，由 DeepSeek 分类为记账、收藏、日记或英语，写入 Cloudflare D1，手机和电脑打开同一网址即可查看。

V2 提供极简列表、详情抽屉、二级分类与标签筛选、Markdown 导出，以及解析失败时仍保存原文。2.3 起收藏可同时保存截图与识别文字，列表显示标题、原话和缩略图，详情按阅读顺序展示。快捷指令会读取剪贴板中的公众号、小红书、抖音链接；公众号在拿到链接后尝试抓取正文。截图存在现有 D1 的 `item_images` 表，不另开 R2。部署步骤见 [DEPLOY.md](./DEPLOY.md)。密钥 `DEEPSEEK_API_KEY` 与 `APP_TOKEN` 只通过 Cloudflare Worker secrets 配置，不要写入仓库。本项目部署到 Cloudflare Worker `steep-surf-9fe4`，不发布到 Grok Build。
