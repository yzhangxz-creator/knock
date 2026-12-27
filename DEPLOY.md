# 敲敲 (Knock) 部署指南（新手版）

「敲敲」是一个个人 AI 收集箱：在 iPhone 上轻点两下背面截屏，文字自动送到你的网页，由 DeepSeek 判断是记账、收藏、日记还是英语，存进 Cloudflare D1 数据库，手机和电脑打开同一个网址就能看到同一份数据。

部署完成后你会得到一个网址，形如：

```
https://your-knock.your-subdomain.workers.dev
```

请部署到**你自己的** Cloudflare 账号。不要把预览环境或本地实验指向任何维护者的生产 Worker 或 D1。

## 开始前准备

| 需要的东西 | 说明 |
| --- | --- |
| Cloudflare 账号 | 使用你自己的账号。Worker 名称可自定，例如 `your-knock-worker` |
| DeepSeek API Key | 在 https://platform.deepseek.com 注册 → 左侧「API keys」→ 创建，以 `sk-` 开头。建议顺便充一点余额 |
| 访问口令 `APP_TOKEN` | 你自己定一串密码，例如 `knock-2026-yang`。网页和快捷指令都要用它，防止别人刷你的 DeepSeek 额度 |
| Node.js（仅方法一需要） | 版本 18 或更高，下载：https://nodejs.org |

> 三个配置项的名字必须完全一致：`DB`（D1 绑定名）、`DEEPSEEK_API_KEY`、`APP_TOKEN`。

## 项目文件说明

```
knock/
├── package.json                 项目信息与命令
├── wrangler.toml                生产 Worker 配置（名称、入口、D1 绑定）
├── wrangler.example.toml        自托管示例配置（占位名称与数据库 ID）
├── schema.sql                   D1 数据库建表脚本
├── src/
│   ├── index.js                 Worker 入口：路由、口令校验、D1 读写、接口
│   ├── deepseek.js              DeepSeek 调用、分类提示词、JSON 校验
│   └── html.js                  前端页面（单页应用）
├── cloudflare-paste/
│   └── worker.js                单文件版本，供网页端直接粘贴（由脚本自动生成）
├── scripts/
│   ├── build-single.mjs         从 src/ 生成单文件版本
│   └── check.mjs                语法检查
├── test/
│   └── smoke.mjs                本地自测脚本
└── DEPLOY.md                    本说明
```

两种部署方法**二选一**即可：

- **方法一：wrangler 命令行**（推荐，步骤最少，改代码后一条命令就能更新）
- **方法二：Cloudflare 网页端**（完全不用命令行）

---

## 方法一：wrangler 命令行部署（推荐）

### 第 1 步：进入项目目录并安装依赖

打开终端（Windows 用 PowerShell，Mac 用「终端」），进入 `knock` 文件夹：

```bash
cd knock
npm install
```

预期结果（最后几行类似）：

```
added 40 packages in 8s
```

### 第 2 步：登录 Cloudflare

```bash
npx wrangler login
```

会自动打开浏览器，点「Allow / 允许」。

预期结果：

```
Successfully logged in.
```

### 第 3 步：创建 D1 数据库

```bash
npx wrangler d1 create knock-db
```

预期结果类似：

```
✅ Successfully created DB 'knock-db'

[[d1_databases]]
binding = "DB"
database_name = "knock-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

复制 `database_id` 那一串。

### 第 4 步：用 wrangler.example.toml 填写你自己的配置

自托管时先复制示例配置，不要直接改仓库里给维护者生产环境用的绑定：

```bash
cp wrangler.example.toml wrangler.toml
```

用任意文本编辑器打开 `wrangler.toml`，把 Worker 名称和数据库 ID 换成你自己的：

```toml
name = "your-knock-worker"
database_id = "YOUR_D1_DATABASE_ID"
```

把 `YOUR_D1_DATABASE_ID` 换成刚才复制的 ID，例如：

```toml
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

保存。PR 预览不得绑定生产 D1。

### 第 5 步：建表

```bash
npx wrangler d1 execute knock-db --remote --file=./schema.sql
```

如果询问是否继续，输入 `y` 回车。

预期结果：输出中出现

```
"success": true
```

（这个脚本可以重复执行，不会清空已有记录。）

仓库不预置邀请码。如果需要朋友注册，请自行生成邀请码，把它去掉空白并转成大写后做 SHA-256，再把哈希写入你自己的数据库：

```sql
INSERT INTO invite_codes (code_hash, used_at, used_by)
VALUES ('<邀请码 SHA-256 哈希>', NULL, NULL);
```

### 第 6 步：设置 DeepSeek API Key

```bash
npx wrangler secret put DEEPSEEK_API_KEY
```

提示 `Enter a secret value:` 时，粘贴你的 DeepSeek API Key（粘贴时屏幕上不显示是正常的），回车。

如果提示 Worker 还不存在、是否创建，输入 `y`。

预期结果：

```
✨ Success! Uploaded secret DEEPSEEK_API_KEY
```

### 第 7 步：设置访问口令

```bash
npx wrangler secret put APP_TOKEN
```

提示时输入你自己定的访问口令，回车。

预期结果：

```
✨ Success! Uploaded secret APP_TOKEN
```

### 第 8 步：部署

```bash
npx wrangler deploy
```

预期结果类似：

```
Total Upload: 98.06 KiB / gzip: 26.14 KiB
Your Worker has access to the following bindings:
Binding                Resource
env.DB (knock-db)      D1 Database

Uploaded your-knock-worker
Deployed your-knock-worker triggers
  https://your-knock.your-subdomain.workers.dev
```

用浏览器打开最后那行网址，出现「敲敲」页面和「访问口令」输入框，就部署成功了。输入第 7 步设置的口令进入。

### 以后修改代码后

```bash
npm run build     # 如果改了 src/，同步更新单文件版本
npx wrangler deploy
```

### 本地自测（可选）

```bash
npm test
```

预期结果最后一行：

```
结果：通过 119 项，失败 0 项
```

---

## 方法二：Cloudflare 网页端零命令行部署

### 第 1 步：创建 D1 数据库

1. 打开 https://dash.cloudflare.com 并登录。
2. 左侧菜单找到 **Storage & Databases（存储和数据库）→ D1 SQLite Database**（有的界面叫 **D1**）。
3. 点 **Create（创建）**，数据库名称填 `knock-db`，创建。

### 第 2 步：建表

1. 进入刚创建的 `knock-db`，打开 **Console（控制台）** 标签。
2. 用文本编辑器打开项目里的 `schema.sql`，复制全部内容，粘贴到 Console 输入框。
3. 点 **Execute（执行）**。
4. 执行成功后，左侧或表列表里能看到 `items` 表。

### 第 3 步：创建（或打开）Worker

- 如果已经有你自己的 Worker：左侧 **Compute（Workers）→ Workers & Pages**，点进去。
- 如果还没有：在 **Workers & Pages** 点 **Create（创建）→ Start with Hello World → Deploy**，名字填你自己的 Worker 名称，例如 `your-knock-worker`。

### 第 4 步：粘贴代码

1. 在 Worker 页面点右上角 **Edit code（编辑代码）**。
2. 打开项目里的 `cloudflare-paste/worker.js`，全选复制。
3. 在编辑器里删掉原来的全部代码，粘贴进去。
4. 点右上角 **Deploy（部署）**。

### 第 5 步：绑定 D1 数据库

1. 回到这个 Worker 的 **Settings（设置）→ Bindings（绑定）**。
2. 点 **Add（添加）→ D1 database**。
3. **Variable name（变量名称）** 填 `DB`（必须是大写 DB）。
4. **D1 database** 选择 `knock-db`。
5. 保存。

### 第 6 步：添加密钥

1. 在 Worker 的 **Settings（设置）→ Variables and Secrets（变量和机密）**。
2. 点 **Add（添加）**：
   - 类型选 **Secret（机密）**，名称填 `DEEPSEEK_API_KEY`，值填你的 DeepSeek API Key，保存。
3. 再点 **Add（添加）**：
   - 类型选 **Secret（机密）**，名称填 `APP_TOKEN`，值填你自己定的访问口令，保存。
4. 如果页面提示需要部署才能生效，点 **Deploy（部署）**。

### 第 7 步：验证

打开 `https://your-knock.your-subdomain.workers.dev`，出现「敲敲」页面和「访问口令」输入框，输入口令进入即可。

---

## 第一次使用网页

1. 打开网址，输入访问口令，点「进入」。口令会保存在这台设备的浏览器里，下次不用再输。
2. 右上角齿轮可以更换或清除口令。
3. iPhone 上用 Safari 打开网址 → 点底部分享按钮 → **添加到主屏幕**，之后就像 App 一样从桌面打开。

常见提示：

| 页面提示 | 原因与处理 |
| --- | --- |
| 访问口令不正确 | 输入的口令和 `APP_TOKEN` 不一致，注意前后空格 |
| 服务端还没有配置 APP_TOKEN 访问口令 | 没做「设置访问口令」那一步 |
| 服务端还没有配置 DEEPSEEK_API_KEY | 没添加 DeepSeek API Key |
| 服务端还没有绑定 D1 数据库 | 绑定名不是 `DB`，或没有绑定 |
| 数据库还没有建表，请先执行 schema.sql | 没执行建表脚本，或建到了别的数据库 |
| DeepSeek 账户余额不足 | 去 DeepSeek 开放平台充值 |

---

## iPhone 快捷指令 + 背面轻点配置

### 方案 A（推荐）：后台直接归档，不打开网页

打开 iPhone 上的「快捷指令」App → 右上角 **＋** 新建 → 名称改为「敲敲」。依次添加下面 4 个动作：

**动作 1：截屏**

搜索「截屏」，添加。

**动作 2：从图像中提取文本**

搜索「从图像中提取文本」，添加。它会自动使用上一步的「截屏」。

**动作 3：获取 URL 内容**

搜索「获取 URL 内容」，添加，然后这样设置：

| 设置项 | 填什么 |
| --- | --- |
| URL | `https://your-knock.your-subdomain.workers.dev/api/ingest` |
| 方法 | `POST` |
| 头部 | 第 1 个：键 `Content-Type`，值 `application/json` |
| 头部 | 第 2 个：键 `X-App-Token`，值 `你的访问口令`（和第 7 步 / 网页端设置的 APP_TOKEN 一样） |
| 请求体 | 选 `JSON` |
| JSON 字段 | 添加文本字段：键 `text`，值选择变量 **「从图像中提取文本」** 的结果 |
| JSON 字段 | 再添加文本字段：键 `source`，值填 `ios-shortcut` |

**动作 4：显示通知**

搜索「显示通知」，添加。点通知内容，插入变量「URL 的内容」。

- 如果通知正常显示成 `✅ 已归档到记账本 · 星巴克 ¥38.00` 这样，就完成了。
- 如果通知里显示的是一整段 `{...}` 文字：在「获取 URL 内容」和「显示通知」之间加一个「获取词典值」动作，设置「获取」「值」，键填 `notification`，「在」「URL 的内容」中；然后把「显示通知」的内容改成「词典值」。

运行一次试试：随便打开一个支付成功页面，手动运行「敲敲」，屏幕顶部应弹出归档通知。如果弹出 `⚠️ 访问口令不正确`，检查动作 3 里的 `X-App-Token`。

### 方案 B（备用）：打开网页自动归档

适合方案 A 不可用时。新建一个快捷指令，添加 3 个动作：

1. **截屏**
2. **从图像中提取文本**
3. **打开 URL**，URL 填：

```
https://your-knock.your-subdomain.workers.dev/?auto=true&text=
```

紧跟在 `text=` 后面插入变量 **「从图像中提取文本」** 的结果。

运行后会打开网页，自动归档并在顶部显示「✅ 已归档」。第一次需要在网页里输入访问口令。

### 绑定到「背面轻点两下」

1. 打开 iPhone **设置 → 辅助功能 → 触控**。
2. 拉到最下面，点 **轻点背面**。
3. 点 **轻点两下**。
4. 在「快捷指令」分组里选择 **敲敲**。

之后在任何界面轻点两下手机背面，就会截屏并自动归档。

> 「轻点背面」需要 iPhone 8 或更新机型，并使用 iOS 14 或更高版本。如果轻点没反应，检查是否戴了很厚的手机壳，或者改用方案 B 测试一次。

### V3 三条 iPhone 快捷指令（分享 / 截屏 / 口述）

三条脚本均输出未签名 `.shortcut` 二进制 plist（依赖同目录 `scripts/shortcut_common.py`），并在识别出生活待办时自动写入 iOS 原生「提醒事项」，在有进行中旅行且未明确写出参与人时弹出快速分账菜单（`我付 · 全员 AA` / `仅自己` / `自选付款人 & 勾选参与人`）：

```bash
# 1. 系统分享面板（ActionExtension）：小红书、抖音、公众号、B站、知乎、微博、Safari
python3 scripts/build-share-shortcut.py --url https://your-knock.your-subdomain.workers.dev
# -> 敲敲-分享-unsigned.shortcut

# 2. 轻点背面截屏 OCR
python3 scripts/build-shortcut.py --url https://your-knock.your-subdomain.workers.dev
# -> 敲敲-unsigned.shortcut

# 3. 操作按钮口述日记（按住/轻按录音，上传成功后自动删除本地副本）
python3 scripts/build-voice-shortcut.py --url https://your-knock.your-subdomain.workers.dev
# -> 敲敲-口述-unsigned.shortcut
```

省略 `--url` 时使用占位地址 `https://your-knock.your-subdomain.workers.dev`。上传失败时，口述音频副本留在「文件 → iCloud 云盘 → 快捷指令 → 敲敲/口述待上传」，重试会复用同一 `Idempotency-Key`（音频 SHA256）避免重复入账。签名后导入 iPhone（导入时填写访问口令），分别在分享面板置顶「敲敲 分享」、轻点背面绑定「敲敲」、操作按钮绑定「敲敲 口述」。单次录音上限 3MB（约 3–5 分钟）。

---

## 接口一览（供排查问题）

除 `GET /api/health` 外，所有 `/api/*` 接口都需要请求头 `Authorization: Bearer <访问口令>` 或 `X-App-Token: <访问口令>`。错误响应格式为 `{ ok: false, error: { code, message, requestId } }`，每个响应都带 `X-Request-Id`。

| 接口 | 作用 |
| --- | --- |
| `GET /` | 网页 |
| `GET /api/health` | 健康检查，返回 `{ ok, version, db, timestamp }`，不含密钥 |
| `GET /api/auth` | 检查口令是否正确 |
| `POST /api/ingest` | 归档一条文字。支持 `Idempotency-Key`；60 秒内相同原文会去重。DeepSeek 失败时仍保存原文 |
| `POST /api/analyze`、`POST /api/deepseek` | 与 `/api/ingest` 相同，兼容旧名字 |
| `POST /api/voice-capture` | 口述日记。请求体为原始音频（`audio/*` 或 `application/octet-stream`，上限 3MB，只在内存中转写，不存音频），或 JSON `{ text, source, captured_at }`。可选请求头 `X-Voice-Source`、`X-Captured-At`、`Idempotency-Key`；默认不指定语言，可用 `?language=en` 指定。可拆成最多 1 条普通日记 + N 条记账 + N 条生活待办，共享 `capture_id`。返回 `{ ok, capture_id, transcript, item, items, notification, deduplicated, reminders, has_reminder, reminder_title, reminder_due_at, trip_confirm }` |
| `GET /api/items?q=&category=&subcategory=&platform=&scene_type=&todo_only=&tag=&status=&range=` | 结构化多词搜索与组合筛选 |
| `POST /api/trip-expenses/:id/quick-assign` | 旅行消费快捷分账：`mode` 为 `all_me` / `personal` / `custom` |
| `GET /api/settings/budget`、`PUT /api/settings/budget` | 读取/设置个人月度消费预算（按用户隔离） |
| `GET /api/items/:id` | 单条记录 |
| `PATCH /api/items/:id` | 修改标题、分类、二级分类、标签、状态、原文等。带 `version` 或 `If-Match` 时做乐观锁，冲突返回 409 |
| `POST /api/items/:id/reparse` | 按原文重新解析 |
| `DELETE /api/items/:id` | 删除 |
| `GET /api/export?format=markdown` | 导出 Markdown |
| `POST /api/review` | AI 复盘，请求体 `{ "range": "7d", "category": "english", "tag": "" }` |

用电脑终端快速测试接口（把口令换成你的）：

```bash
curl -X POST https://your-knock.your-subdomain.workers.dev/api/ingest \
  -H "Content-Type: application/json" \
  -H "X-App-Token: 你的访问口令" \
  -d '{"text":"星巴克 支付成功 实付 ¥38.00","source":"test"}'
```

预期返回里包含 `"ok":true` 和 `"notification":"✅ 已归档到记账本 · ..."`。
