# 敲敲 (Knock)

个人 AI 收集箱：截屏或粘贴文字后，由 DeepSeek 分类为记账、收藏、日记或英语，写入 Cloudflare D1，手机和电脑打开同一网址即可查看。

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" width="260" alt="敲敲首页"></td>
    <td align="center"><img src="docs/screenshots/voice-journal.png" width="260" alt="口述日记时间线"></td>
    <td align="center"><img src="docs/screenshots/voice-calendar.png" width="260" alt="口述日记折叠月历"></td>
  </tr>
  <tr>
    <td align="center">首页极简流式输入与卡片</td>
    <td align="center">口述日记时间线与自动关联账单</td>
    <td align="center">折叠月历与黄点检索</td>
  </tr>
</table>

截图均为演示数据。想参与贡献？可以从标有 [good first issue](https://github.com/yzhangxz-creator/knock/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) 的 Issue 开始。

V2 提供极简列表、详情抽屉、二级分类与标签筛选、Markdown 导出，以及解析失败时仍保存原文。部署步骤见 [DEPLOY.md](./DEPLOY.md)。密钥 `DEEPSEEK_API_KEY` 与 `APP_TOKEN` 只通过 Cloudflare Worker secrets 配置，不要写入仓库。

自托管时请复制 [wrangler.example.toml](./wrangler.example.toml) 为 `wrangler.toml`，填入你自己的 Worker 名称和 D1 数据库 ID，再部署到你自己的 Cloudflare 账号。部署完成后的访问地址形如：

```
https://your-knock.your-subdomain.workers.dev
```

贡献方式见 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全问题请按 [SECURITY.md](./SECURITY.md) 私下报告。本仓库以 [MIT](./LICENSE) 许可发布。
