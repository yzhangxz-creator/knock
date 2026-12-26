# 贡献指南 / Contributing

感谢你考虑为敲敲 (Knock) 做贡献。请先阅读本页，再提交改动。

Thanks for considering a contribution to Knock. Please read this page before opening a pull request.

## 本地测试 / Run tests locally

```bash
npm install
npm test
```

`npm test` 会先执行 `node scripts/build-single.mjs`，再跑 `test/smoke.mjs`。提交前请确认全部通过。

`npm test` rebuilds `cloudflare-paste/worker.js` and then runs the smoke suite. All tests must pass before you open a PR.

语法检查：

```bash
npm run check
```

## 自行部署 / Self-host on your own Cloudflare account

请在你自己的 Cloudflare 账号上部署，不要连接维护者的生产 Worker 或 D1。

Deploy to **your own** Cloudflare account. Do not point a fork, preview, or local experiment at the maintainer's production Worker or D1 database.

1. 复制示例配置：`cp wrangler.example.toml wrangler.toml`
2. 把 `name` 改成你的 Worker 名称，把 `YOUR_D1_DATABASE_ID` 换成你创建的 D1 ID
3. 按 [DEPLOY.md](./DEPLOY.md) 建表、设置 `DEEPSEEK_API_KEY` 与 `APP_TOKEN`，然后 `npx wrangler deploy`
4. 邀请码不会预置在仓库里。需要朋友注册时，自行把邀请码的 SHA-256 哈希写入你自己的 `invite_codes` 表

PR 预览不得绑定生产 D1。`wrangler.toml` 里的生产库只给 `main` 上的正式部署使用。

## 提交改动 / Pull requests

- 较大改动请先开 issue 讨论范围，再写代码。  
  Open an issue before large changes so the scope is agreed first.
- 每个 PR 必须通过 CI（`npm run check`、`npm test`、`npx wrangler deploy --dry-run`）。  
  Every PR must pass CI.
- 改了 `src/` 后请运行 `node scripts/build-single.mjs`，保证 `cloudflare-paste/worker.js` 与源码一致。  
  Rebuild the single-file worker after editing `src/`.
- 不要把密钥、访问口令、邀请码明文或生产数据库 ID 写进 PR。  
  Do not commit secrets, tokens, invite-code plaintext, or production database IDs.

## 拒绝低质量批量 PR / No low-effort drive-by PRs

维护者会直接关闭以下 PR，且不保证回复：

- 未经本地验证、测试失败、或明显无法运行的改动
- 由模型批量生成、没有针对本仓库问题的空泛重构、文档堆砌或“AI slop”
- 未说明动机、未复现问题、也未跑过 `npm test` 的顺手 PR
- 试图接入维护者生产实例、扫描线上接口、或提交真实用户数据的改动

Maintainers will close, without obligation to review:

- Unverified changes, failing tests, or patches that clearly do not run
- Low-effort, unverified, AI-generated drive-by PRs and generic “AI slop”
- Drive-by refactors or docs dumps that do not address a real issue in this repo
- Anything that probes or depends on a maintainer-hosted instance

请提交你自己跑过、能说明原因的小而完整的改动。

Please send small, complete changes that you have run yourself and can explain.
