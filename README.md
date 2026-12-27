# 敲敲 (Knock)

个人 AI 收集箱：截屏或粘贴文字后，由 DeepSeek 分类为记账、收藏、日记或英语，写入 Cloudflare D1，手机和电脑打开同一网址即可查看。

V2/V3 提供极简列表、详情抽屉、多词结构化搜索与平台/场景筛选、收藏原帖资产卡片、生活待办（含提醒事项闭环）、月度消费预算、旅行多人显式确认分账，以及解析失败时仍保存原文。部署步骤见 [DEPLOY.md](./DEPLOY.md)。密钥 `DEEPSEEK_API_KEY` 与 `APP_TOKEN` 只通过 Cloudflare Worker secrets 配置，不要写入仓库。

### 三条 iPhone 快捷指令（V3）

均支持自动写入 iOS 原生提醒事项（当识别出生活待办）及进行中旅行的显式分账确认弹窗（当消费未明确参与人）：

```bash
# 1. 分享面板（小红书/抖音/公众号/B站/知乎/Safari 链接与文字）
python3 scripts/build-share-shortcut.py --url https://your-knock.your-subdomain.workers.dev

# 2. 背面轻点截屏 OCR
python3 scripts/build-shortcut.py --url https://your-knock.your-subdomain.workers.dev

# 3. 操作按钮口述录音（Action Button）
python3 scripts/build-voice-shortcut.py --url https://your-knock.your-subdomain.workers.dev
```

自托管时请复制 [wrangler.example.toml](./wrangler.example.toml) 为 `wrangler.toml`，填入你自己的 Worker 名称和 D1 数据库 ID，再部署到你自己的 Cloudflare 账号。部署完成后的访问地址形如：

```
https://your-knock.your-subdomain.workers.dev
```

贡献方式见 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全问题请按 [SECURITY.md](./SECURITY.md) 私下报告。本仓库以 [MIT](./LICENSE) 许可发布。
