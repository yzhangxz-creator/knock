# 敲敲 (Knock) 部署指南（新手版）

「敲敲」是一个个人 AI 收集箱：在 iPhone 上轻点两下背面截屏，文字自动送到你的网页，由 DeepSeek 判断是记账、收藏、日记还是英语，存进 Cloudflare D1 数据库，手机和电脑打开同一个网址就能看到同一份数据。

部署完成后你会得到一个网址，形如：

```
https://little-waterfall-e41a.yzhangxz.workers.dev
```

## 开始前准备

| 需要的东西 | 说明 |
| --- | --- |
| Cloudflare 账号 | 你已经有了，Worker 子域名为 `little-waterfall-e41a` |
| DeepSeek API Key | 在 https://platform.deepseek.com 注册 → 左侧「API keys」→ 创建，以 `sk-` 开头。建议顺便充一点余额 |
| 访问口令 `APP_TOKEN` | 你自己定一串密码，例如 `knock-2026-yang`。网页和快捷指令都要用它，防止别人刷你的 DeepSeek 额度 |
| Node.js（仅方法一需要） | 版本 18 或更高，下载：https://nodejs.org |

> 三个配置项的名字必须完全一致：`DB`（D1 绑定名）、`DEEPSEEK_API_KEY`、`APP_TOKEN`。

## 项目文件说明

```
knock/
├── package.json                 项目信息与命令
├── wrangler.toml                Worker 配置（名称、入口、D1 绑定）
├── schema.sql                   D1 数据库建表脚本
├── src/
│   ├── index.js                 Worker 入口：路由、口令校验、D1 读写、接口
│   ├── deepseek.js              DeepSeek 调用、分类提示词、JSON 校验
│   ├── article.js               收藏结构化与界面杂字清理
│   ├── image.js                 截图校验与读写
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

### 第 4 步：把 database_id 填进 wrangler.toml

用任意文本编辑器打开 `wrangler.toml`，找到：

```toml
database_id = "请替换为你的_D1_DATABASE_ID"
```

把引号里的占位文字换成刚才复制的 ID，例如：

```toml
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

保存。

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

2.3 新增 `item_images` 表保存截图。合并上线后，Worker 处理请求时会自动执行 `CREATE TABLE IF NOT EXISTS`，已有 `items` 行不会改动。如果想手动执行，再跑一遍上面的 `schema.sql` 即可。不需要开通 R2 或 KV。单张截图需小于约 1.8MB；新快捷指令会先缩小并转成 JPEG。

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

Uploaded little-waterfall-e41a
Deployed little-waterfall-e41a triggers
  https://little-waterfall-e41a.yzhangxz.workers.dev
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
结果：通过全部测试，失败 0 项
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

- 如果已经有名为 `little-waterfall-e41a` 的 Worker：左侧 **Compute（Workers）→ Workers & Pages**，点进去。
- 如果还没有：在 **Workers & Pages** 点 **Create（创建）→ Start with Hello World → Deploy**，名字填 `little-waterfall-e41a`。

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

打开 `https://little-waterfall-e41a.yzhangxz.workers.dev`，出现「敲敲」页面和「访问口令」输入框，输入口令进入即可。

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

打开 iPhone 上的「快捷指令」App → 右上角 **＋** 新建 → 名称改为「敲敲」。依次添加下面这些动作。也可以运行仓库里的 `python3 scripts/build-shortcut.py` 生成未签名快捷指令，导入时再填访问口令。旧的只上传文字的快捷指令仍然可用。

**动作 1：截屏**

搜索「截屏」，添加。

**动作 2：从图像中提取文本**

搜索「从图像中提取文本」，添加。图像选上一步的「截屏」。

**动作 3：获取剪贴板**

搜索「获取剪贴板」，添加。用户需先在微信或小红书里复制链接，再轻点背面两下。剪贴板里如果夹着分享文字，后端会提取其中的公众号、小红书、抖音链接；无关内容会被忽略。

**动作 4：调整图像大小**

搜索「调整图像大小」，添加。图像选「截屏」，宽度填 `1280`。

**动作 5：转换图像**

搜索「转换图像」，添加。图像选「调整后的图像」，格式选 JPEG。

**动作 6：Base64 编码**

搜索「Base64 编码」，添加。输入选「转换后的图像」，模式选编码。

**动作 7：获取 URL 内容**

搜索「获取 URL 内容」，添加，然后这样设置：

| 设置项 | 填什么 |
| --- | --- |
| URL | `https://steep-surf-9fe4.yzhangxz.workers.dev/api/ingest` |
| 方法 | `POST` |
| 头部 | 第 1 个：键 `Content-Type`，值 `application/json` |
| 头部 | 第 2 个：键 `X-App-Token`，值 `你的访问口令`（和第 7 步 / 网页端设置的 APP_TOKEN 一样） |
| 请求体 | 选 `JSON` |
| JSON 字段 | 添加文本字段：键 `text`，值选择变量 **「从图像中提取文本」** 的结果 |
| JSON 字段 | 再添加文本字段：键 `source`，值填 `ios-shortcut` |
| JSON 字段 | 再添加文本字段：键 `image`，值选择变量 **「Base64 编码」** 的结果 |
| JSON 字段 | 再添加文本字段：键 `image_mime`，值填 `image/jpeg` |
| JSON 字段 | 再添加文本字段：键 `clipboard`，值选择变量 **「剪贴板」** |

**动作 8：显示通知**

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
https://little-waterfall-e41a.yzhangxz.workers.dev/?auto=true&text=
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

---

## 接口一览（供排查问题）

除 `GET /api/health` 外，所有 `/api/*` 接口都需要请求头 `Authorization: Bearer <访问口令>` 或 `X-App-Token: <访问口令>`。错误响应格式为 `{ ok: false, error: { code, message, requestId } }`，每个响应都带 `X-Request-Id`。

| 接口 | 作用 |
| --- | --- |
| `GET /` | 网页 |
| `GET /api/health` | 健康检查，返回 `{ ok, version, db, timestamp }`，不含密钥 |
| `GET /api/auth` | 检查口令是否正确 |
| `POST /api/ingest` | 归档一条文字。可附带 `image`（Base64）或 multipart 截图。支持 `Idempotency-Key`；60 秒内相同原文会去重。DeepSeek 失败时仍保存原文。旧的只传文字请求仍然可用 |
| `POST /api/analyze`、`POST /api/deepseek` | 与 `/api/ingest` 相同，兼容旧名字 |
| `GET /api/items?q=&category=&subcategory=&tag=&status=&range=` | 列表，可组合筛选 |
| `GET /api/items/:id` | 单条记录 |
| `GET /api/items/:id/image` | 读取该条保存的截图 |
| `GET /api/digest?format=html` | 当日收藏简报，默认 JSON，也可返回 HTML |
| `PATCH /api/items/:id` | 修改标题、分类、二级分类、标签、状态、原文等。带 `version` 或 `If-Match` 时做乐观锁，冲突返回 409 |
| `POST /api/items/:id/reparse` | 按原文重新解析 |
| `DELETE /api/items/:id` | 删除 |
| `GET /api/export?format=markdown` | 导出 Markdown |
| `POST /api/review` | AI 复盘，请求体 `{ "range": "7d", "category": "english", "tag": "" }` |

用电脑终端快速测试接口（把口令换成你的）：

```bash
curl -X POST https://little-waterfall-e41a.yzhangxz.workers.dev/api/ingest \
  -H "Content-Type: application/json" \
  -H "X-App-Token: 你的访问口令" \
  -d '{"text":"星巴克 支付成功 实付 ¥38.00","source":"test"}'
```

预期返回里包含 `"ok":true` 和 `"notification":"✅ 已归档到记账本 · ..."`。
