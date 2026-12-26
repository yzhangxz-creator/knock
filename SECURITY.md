# 安全策略 / Security Policy

## 报告漏洞 / Reporting a vulnerability

请**不要**通过公开 Issue、Discussion 或 Pull Request 报告安全问题。

Please **do not** report security issues in public issues, discussions, or pull requests.

私下报告方式：

1. 打开本仓库的 GitHub Security Advisory：  
   [https://github.com/yzhangxz-creator/knock/security/advisories/new](https://github.com/yzhangxz-creator/knock/security/advisories/new)
2. 若你无法使用 Advisory，请通过 GitHub 私下联系仓库维护者，并在标题中注明 `SECURITY`。

Report privately by opening a GitHub Security Advisory for this repository. If you cannot use advisories, contact the maintainer privately on GitHub and mark the message `SECURITY`.

请尽量包含：影响范围、复现步骤、受影响版本或提交，以及你建议的修复方向。不要附上真实用户数据、访问口令、API Key 或邀请码。

Include the impact, reproduction steps, affected revision, and a suggested fix if you have one. Do not attach real user data, tokens, API keys, or invite codes.

## 不要测试维护者实例 / Do not test maintainer instances

请只在你自己部署的 Worker 和 D1 上验证问题。

**不要**对任何维护者托管的实例做扫描、爆破、邀请码探测、注册刷接口或其他安全测试。这包括文档或历史记录里出现过的 `*.workers.dev` 地址。

Only test against a Knock instance that **you** deployed. Do **not** scan, brute-force, probe invite codes, or otherwise security-test any maintainer-hosted instance, including any `*.workers.dev` URL that may appear in docs or git history.

## 支持范围 / Supported versions

安全修复针对 `main` 上的当前代码。自托管时请使用你自己的 Cloudflare 账号、密钥和数据库。
