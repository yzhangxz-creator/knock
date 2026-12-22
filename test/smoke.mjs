// 敲敲 (Knock) 本地测试：内存 SQLite 模拟 D1，拦截 fetch 模拟 DeepSeek。
// 同时测试 src/index.js 与 cloudflare-paste/worker.js。
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { normalizeStructured, normalizeStructuredList, normalizeSubcategory } from "../src/deepseek.js";
import { expandBillRecords, splitBillChunks } from "../src/bills.js";
import { itemTitle } from "../src/repo.js";
import { cleanOcrNoise, normalizeQuote } from "../src/article.js";
import { detectImageMime } from "../src/image.js";
import { firstAllowedLink } from "../src/links.js";
import { parseWechatHtml } from "../src/wechat.js";

const PNG_1X1 = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0)
);
const PNG_1X1_B64 = btoa(String.fromCharCode(...PNG_1X1));

const BAG_OCR = [
  "18:424",
  "momo",
  "关注",
  "女友要我送1万5的包，不送就做朋友",
  "发帖人税前月薪9000，房租水电约2500。",
  "共同开销难道不是开销吗。",
  "说点什么…",
  "800",
].join("\n");

const TWO_BILL_TEXT = [
  "微信支付",
  "星期日 22:50",
  "瑞卿便利店",
  "使用中国银行储蓄卡 (3024) 支付",
  "¥11.00",
  "账单详情",
  "星期日 22:56",
  "滴滴出行",
  "使用零钱支付",
  "¥27.65",
  "账单详情",
].join("\n");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOKEN = "knock-test-token-123";

function createD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(root, "schema.sql"), "utf8"));
  db.exec(readFileSync(join(root, "schema.sql"), "utf8"));
  const wrap = (sql, params = []) => ({
    bind: (...args) => wrap(sql, args),
    async first(col) {
      const row = db.prepare(sql).get(...params);
      if (!row) return null;
      return col ? row[col] : { ...row };
    },
    async all() {
      return { success: true, results: db.prepare(sql).all(...params).map((r) => ({ ...r })), meta: {} };
    },
    async run() {
      const r = db.prepare(sql).run(...params);
      return { success: true, meta: { changes: Number(r.changes) } };
    },
  });
  return { prepare: (sql) => wrap(sql), _raw: db };
}

const ds = { calls: [], mode: "normal", reviewQuizCount: 5, lastHadImage: false };

function userTextOf(user) {
  if (typeof user === "string") return user;
  if (Array.isArray(user)) {
    const part = user.find((p) => p && p.type === "text");
    return part ? String(part.text || "") : "";
  }
  return String(user || "");
}

function userHasImage(user) {
  return Array.isArray(user) && user.some((p) => p && p.type === "image_url" && p.image_url && p.image_url.url);
}

function classify(text) {
  if (text.includes("瑞卿便利店") && text.includes("滴滴出行")) {
    // 复现线上问题：模型只返回第一笔，第二笔文字在原文里但没有单独记账。
    return JSON.stringify({
      category: "expense", amount: 11, merchant: "瑞卿便利店", subcategory: "购物",
      participants: "仅自己", note: "使用中国银行储蓄卡 (3024) 支付", tags: ["便利店"],
    });
  }
  if (text.includes("星巴克")) {
    return "```json\n" + JSON.stringify({
      category: "expense", amount: "38.00", merchant: "星巴克", subcategory: "餐饮",
      participants: "仅自己", note: "拿铁一杯", tags: ["#咖啡", "咖啡", "日常", "多余"],
    }) + "\n```";
  }
  if (text.includes("火锅")) {
    return JSON.stringify({
      category: "expense", amount: 450, merchant: "海底捞", expense_category: "美食",
      participants: "全员5人", note: "五人聚餐", tags: ["聚餐"],
    });
  }
  if (text.includes("打车")) {
    return "好的，结果如下：" + JSON.stringify({
      category: "expense", amount: 60, merchant: "滴滴出行", subcategory: "交通",
      participants: "我+小王", note: "和小王一起打车", tags: ["出行"],
    });
  }
  if (text.includes("深度工作")) {
    return JSON.stringify({
      category: "article", title: "深度工作的四个原则", subcategory: "科技效率",
      summary: ["专注是稀缺能力", "减少切换成本", "安排整块时间", "多余的第四条"],
      tags: ["效率", "阅读"],
    });
  }
  if (text.includes("公众号测试标题") || text.includes("公众号正文")) {
    return JSON.stringify({
      category: "article",
      title: "公众号测试标题",
      subcategory: "科技效率",
      content_type: "text",
      source_platform: "微信",
      cleaned_text: "这是一篇公众号正文，用来验证抓取后的结构化。共同开销难道不是开销吗。",
      quote: "共同开销难道不是开销吗。",
      quote_candidates: ["共同开销难道不是开销吗。", "这是一篇公众号正文，用来验证抓取后的结构化。"],
      polished_text: "这是一篇公众号正文，用来验证抓取后的结构化。",
      summary: ["抓取公众号正文"],
      tags: ["公众号"],
    });
  }
  if (text.includes("1万5的包") || text.includes("1w5的包")) {
    return JSON.stringify({
      category: "article",
      title: "女友要我送1万5的包，不送就做朋友",
      subcategory: "生活技能",
      content_type: "post_screenshot",
      source_platform: "小红书",
      cleaned_text: "女友要我送1万5的包，不送就做朋友\n发帖人税前月薪9000，房租水电约2500。\n共同开销难道不是开销吗。",
      quote: "共同开销难道不是开销吗。",
      quote_candidates: ["共同开销难道不是开销吗。", "发帖人税前月薪9000，房租水电约2500。", "女友要我送1万5的包，不送就做朋友"],
      polished_text: "发帖人税前月薪 9000，房租水电约 2500。恋爱里吃饭、周末出游的共同开销基本由他承担，女友却要求生日送 1 万 5 的包，不送就做朋友。",
      summary: ["礼物要求脱离承受力", "共同开销分配失衡"],
      key_facts: [{ label: "对方要求的包", value: "¥15,000" }, { label: "税前月薪", value: "¥9,000" }],
      tags: ["恋爱", "消费观"],
    });
  }
  if (text.includes("serendipity")) {
    return JSON.stringify({
      category: "english", title: "serendipity", subcategory: "学习成长",
      expressions: [{ term: "serendipity", translation: "意外发现美好事物的运气", context: "形容偶然的幸运发现", example: "Finding that café was pure serendipity." }],
      tags: ["单词"],
    });
  }
  if (text.includes("房租")) {
    return JSON.stringify({
      category: "expense", amount: 3200, merchant: "房东", subcategory: "居住",
      participants: "仅自己", note: "本月房租", tags: ["住房"],
    });
  }
  return JSON.stringify({ category: "diary", title: "周末的想法", subcategory: "灵感", polished_text: "周末想把阳台收拾一下，顺便读完那本书。", tags: ["生活"] });
}

function reviewReply(system, user) {
  if (system.includes("口语小测验")) {
    const quiz = [];
    for (let i = 1; i <= ds.reviewQuizCount; i++) {
      quiz.push({ question: "第 " + i + " 题：请用英语描述一次偶然的幸运发现", hint: "serendipity", reference_answer: "It was pure serendipity.", explanation: "serendipity 指意外的美好发现。" });
    }
    return JSON.stringify({ title: "英语口语小测验", quiz });
  }
  if (system.includes("AA 分账")) {
    const payload = JSON.parse(user);
    return JSON.stringify({
      title: "消费分析报告", overview: "本期共 " + payload.stats.count + " 笔消费。",
      insights: ["餐饮占比最高"], suggestions: ["聚餐后及时标记参与人"],
      settlement_advice: ["团队公账他人共需付给我 ¥" + payload.stats.aa.others_owe_me_total],
    });
  }
  if (system.includes("复习提纲")) {
    return JSON.stringify({ title: "效率主题复习提纲", overview: "围绕专注力。", sections: [{ heading: "专注", points: ["减少切换"] }], key_takeaways: ["整块时间更高效"], review_questions: ["什么是切换成本？"] });
  }
  return JSON.stringify({ title: "阶段复盘", overview: "整体平稳。", highlights: ["生活记录"], sections: [], suggestions: ["保持记录习惯"] });
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.startsWith("https://mp.weixin.qq.com/")) {
    const rawHeaders = init.headers || {};
    const ua = String(
      (typeof rawHeaders.get === "function" && (rawHeaders.get("User-Agent") || rawHeaders.get("user-agent"))) ||
        rawHeaders["User-Agent"] ||
        rawHeaders["user-agent"] ||
        ""
    );
    if (!/Mozilla\/5\.0/.test(ua)) {
      return new Response("captcha", { status: 302, headers: { Location: "https://mp.weixin.qq.com/mp/wappoc_appmsgcaptcha" } });
    }
    return new Response(
      '<html><meta property="og:title" content="公众号测试标题"><div id="js_content">这是一篇公众号正文，用来验证抓取后的结构化。共同开销难道不是开销吗。</div><script></script></html>',
      { status: 200, headers: { "Content-Type": "text/html" } }
    );
  }
  if (!u.startsWith("https://api.deepseek.com/")) throw new Error("测试中出现未预期的外部请求：" + u);
  const body = JSON.parse(init.body);
  ds.calls.push({ url: u, auth: init.headers && init.headers.Authorization, body });
  if (ds.mode === "timeout") {
    return new Promise((_, reject) => {
      const signal = init.signal;
      if (signal) {
        if (signal.aborted) reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
        else signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
      }
    });
  }
  if (ds.mode === "http500") return new Response("nope", { status: 500 });
  if (ds.mode === "badjson") {
    return new Response(JSON.stringify({ choices: [{ message: { content: "这不是 JSON" } }] }), { status: 200 });
  }
  const system = body.messages[0].content;
  const user = body.messages[1].content;
  let content;
  if (system.includes("归档助手")) content = classify(userTextOf(user));
  else content = reviewReply(system, user);
  ds.lastHadImage = userHasImage(user);
  return new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content }, finish_reason: "stop" }] }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
};

let passed = 0;
let failed = 0;
const failures = [];
function check(label, cond, detail) {
  if (cond) {
    passed++;
    console.log("  ✓ " + label);
  } else {
    failed++;
    failures.push(label + (detail !== undefined ? " → " + JSON.stringify(detail) : ""));
    console.log("  ✗ " + label + (detail !== undefined ? " → " + JSON.stringify(detail) : ""));
  }
}
function errText(data) {
  if (!data) return "";
  if (data.error && typeof data.error === "object") return String(data.error.message || "");
  return String(data.error || "");
}
function errCode(data) {
  return data && data.error && typeof data.error === "object" ? data.error.code : data && data.code;
}

async function call(worker, env, path, { method = "GET", token, header = "bearer", body, headers: extra } = {}) {
  const headers = Object.assign({}, extra || {});
  if (token !== undefined) {
    if (header === "bearer") headers.Authorization = "Bearer " + token;
    else headers["X-App-Token"] = token;
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const req = new Request("https://steep-surf-9fe4.yzhangxz.workers.dev" + path, {
    method, headers, body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  });
  const res = await worker.fetch(req, env, {});
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (_) { data = text; }
  return { status: res.status, data, headers: res.headers, text };
}

async function runSuite(name, modulePath) {
  console.log("\n=== " + name + " ===");
  const mod = await import(pathToFileURL(join(root, modulePath)).href + "?t=" + Date.now() + Math.random());
  const worker = mod.default;
  ds.calls.length = 0;
  ds.mode = "normal";
  const token = TOKEN + "-" + name.replace(/\W/g, "").slice(0, 12);
  const env = { DB: createD1(), DEEPSEEK_API_KEY: "sk-test", APP_TOKEN: token };

  let r = await call(worker, env, "/");
  check("GET / 返回 200 HTML", r.status === 200 && /text\/html/.test(r.headers.get("content-type")) && String(r.data).includes("敲敲"), r.status);
  const html = String(r.data);
  check("首页包含 PWA 配置（apple-mobile-web-app-capable / viewport-fit=cover / SVG 图标）",
    html.includes('name="apple-mobile-web-app-capable"') && html.includes("viewport-fit=cover") && html.includes("image/svg+xml"));
  check("首页包含 ?auto=true 自动归档逻辑与 knock_app_token", html.includes("knock_app_token") && html.includes('params.get("auto")') && html.includes("replaceState"));
  check("首页包含详情抽屉、重新解析与导出 Markdown", html.includes("detailOverlay") && html.includes("重新解析") && html.includes("导出 Markdown"));
  check("列表卡片使用标题展示记账摘要", html.includes('class="title"') && html.includes("item.title"));
  check("收藏列表卡片含原话、缩略图和二级分类", html.includes("article-card") && html.includes("card-quote") && html.includes("card-thumb") && html.includes("card-sub"));
  check("收藏详情默认阅读页，编辑里才有重新解析", html.includes("renderArticleRead") && html.includes('id="dEdit"') && html.includes("重新解析"));
  check("首页包含金句点选和当日简报", html.includes("quote-pick") && html.includes("当日简报") && html.includes("btnDigest"));
  check("首页不包含任何密钥", !html.includes("sk-test") && !html.includes(TOKEN) && !html.includes(token));
  check("页面响应带 X-Request-Id", !!r.headers.get("X-Request-Id"));

  r = await call(worker, env, "/api/health");
  check("GET /api/health 无需口令", r.status === 200 && r.data.ok === true && r.data.version && r.data.db === "ok" && r.data.timestamp, r.data);
  check("health 不暴露密钥", !JSON.stringify(r.data).includes("sk-test") && !JSON.stringify(r.data).includes(token));

  r = await call(worker, env, "/api/items");
  check("无口令访问 /api/items → 401", r.status === 401, r.status);
  check("401 为结构化错误且带 requestId", r.data.ok === false && r.data.error && r.data.error.code === "unauthorized" && r.data.error.requestId, r.data);
  r = await call(worker, env, "/api/items", { token: "wrong" });
  check("错误口令 → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/ingest", { method: "POST", token: "wrong", header: "x", body: { text: "星巴克" } });
  check("错误口令（X-App-Token）POST /api/ingest → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/review", { method: "POST", body: { range: "all" } });
  check("无口令 POST /api/review → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/auth", { token: token, header: "x" });
  check("X-App-Token 正确 → /api/auth 200", r.status === 200 && r.data.ok === true, r.status);
  r = await call(worker, { DB: env.DB, DEEPSEEK_API_KEY: "sk-test" }, "/api/items", { token: token });
  check("服务端未配置 APP_TOKEN → 500 且拒绝访问", r.status === 500, r.status);
  check("鉴权失败时没有调用 DeepSeek", ds.calls.length === 0, ds.calls.length);

  const auth = { token: token };
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, header: "x", body: { text: "星巴克\n支付成功\n实付 ¥38.00\n余额 ¥120.50\n原价 ¥45.00", source: "ios-shortcut" } });
  const expense1 = r.data && r.data.item;
  check("POST /api/ingest 记账（X-App-Token，Markdown 包裹的 JSON）", r.status === 200 && expense1 && expense1.category === "expense", r.data);
  check("记账金额为数字 38，商户星巴克，默认仅自己 → 私账", expense1 && expense1.data.amount === 38 && expense1.data.merchant === "星巴克" && expense1.data.participants === "仅自己" && expense1.data.account_type === "personal", expense1 && expense1.data);
  check("记账 subcategory 为餐饮，tags 最多 3 个且去重", expense1 && expense1.subcategory === "餐饮" && expense1.tags.length <= 3 && expense1.tags.includes("咖啡"), expense1);
  check("通知文案：✅ 已归档到记账本 · 星巴克 ¥38.00", r.data.notification === "✅ 已归档到记账本 · 星巴克 ¥38.00", r.data.notification);
  check("保存了原文 raw_text 与来源 source", expense1 && expense1.raw_text.includes("余额 ¥120.50") && expense1.source === "ios-shortcut");
  check("新记录 version=1 且 parse_status=parsed", expense1 && expense1.version === 1 && expense1.parse_status === "parsed", expense1);
  const lastCall = ds.calls[ds.calls.length - 1];
  check("DeepSeek 请求：模型 deepseek-flash、json_object、服务端 Bearer Key",
    lastCall && lastCall.body.model === "deepseek-flash" && lastCall.body.response_format.type === "json_object" && lastCall.auth === "Bearer sk-test" && lastCall.url === "https://api.deepseek.com/chat/completions",
    lastCall && { model: lastCall.body.model, rf: lastCall.body.response_format });

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "海底捞 火锅 合计450 五人聚餐 AA", source: "web" } });
  const expense2 = r.data.item;
  check("记账：全员5人 → 团队公账，非法消费分类归一为餐饮", r.status === 200 && expense2.category === "expense" && expense2.data.account_type === "team" && expense2.subcategory === "餐饮", expense2 && expense2.data);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "和小王一起打车 60 元" } });
  const expense3 = r.data.item;
  check("记账：前后有多余文字的 JSON 也能解析，我+小王 → 公账", r.status === 200 && expense3.data.account_type === "team" && expense3.data.participants === "我+小王", r.data);

  r = await call(worker, env, "/api/analyze", { method: "POST", ...auth, body: { text: "深度工作：如何在分心时代保持专注。关注 点赞 分享", source: "ios-url" } });
  const article = r.data.item;
  check("收藏（兼容路径 /api/analyze）：标题 + 最多 3 条观点 + 二级分类", r.status === 200 && article.category === "article" && article.data.summary.length === 3 && article.subcategory === "科技效率", article && article.data);
  check("纯文字收藏仍可入库，且没有截图", article && article.has_image === false && article.data.quote, article && { has_image: article.has_image, quote: article.data.quote });

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "周末想把阳台收拾一下 顺便读完那本书" } });
  const diary = r.data.item;
  check("日记：整理后的随想", r.status === 200 && diary.category === "diary" && diary.data.polished_text.length > 0 && r.data.notification.startsWith("✅ 已归档到日记本"), r.data);

  r = await call(worker, env, "/api/deepseek", { method: "POST", ...auth, body: { text: "serendipity 偶然发现美好事物的能力" } });
  const english = r.data.item;
  check("英语（兼容路径 /api/deepseek）：表达含翻译/语境/例句", r.status === 200 && english.category === "english" && english.data.expressions[0].example.includes("serendipity") && r.data.notification === "✅ 已归档到英语本 · serendipity", r.data);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "   " } });
  check("空文本 → 400", r.status === 400, r.status);
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: "not json" });
  check("非 JSON 请求体 → 400", r.status === 400, r.status);

  ds.mode = "badjson";
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "AI 失败也要保住的原文 ABC" } });
  ds.mode = "normal";
  const fallbackItem = r.data && r.data.item;
  check("AI 返回非 JSON → 仍入库，parse_status=pending_reparse，原文完整",
    r.status === 200 && fallbackItem && fallbackItem.parse_status === "pending_reparse" && fallbackItem.raw_text.includes("原文 ABC") && fallbackItem.subcategory,
    r.data);

  const timeoutEnv = { DB: env.DB, DEEPSEEK_API_KEY: "sk-test", APP_TOKEN: token, DEEPSEEK_TIMEOUT_MS: 40 };
  ds.mode = "timeout";
  r = await call(worker, timeoutEnv, "/api/ingest", { method: "POST", ...auth, body: { text: "超时也要保存的一条记录 XYZ" } });
  ds.mode = "normal";
  check("DeepSeek 超时 → 仍保存原文", r.status === 200 && r.data.item && r.data.item.parse_status === "pending_reparse" && r.data.item.raw_text.includes("XYZ"), r.data);

  ds.mode = "http500";
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "DeepSeek 500 仍保存" } });
  ds.mode = "normal";
  check("DeepSeek HTTP 错误 → 仍保存", r.status === 200 && r.data.item.parse_status === "pending_reparse", r.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth, body: { text: "星巴克\n支付成功\n实付 ¥38.00\n余额 ¥120.50\n原价 ¥45.00" },
  });
  check("60 秒内相同原文去重", r.status === 200 && r.data.deduplicated === true && r.data.item.id === expense1.id, r.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth, headers: { "Idempotency-Key": "tap-1" }, body: { text: "幂等键测试文本一号" },
  });
  const idem1 = r.data.item;
  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth, headers: { "Idempotency-Key": "tap-1" }, body: { text: "幂等键测试文本二号但同一键" },
  });
  check("Idempotency-Key 重复提交返回原记录", r.status === 200 && r.data.deduplicated === true && r.data.item.id === idem1.id, r.data);

  r = await call(worker, env, "/api/items", auth);
  const totalAfterIngest = r.data.items.length;
  check("GET /api/items 返回列表", r.status === 200 && totalAfterIngest >= 8, totalAfterIngest);
  check("列表项包含解析后的 data 与 tags", r.data.items[0].data && Array.isArray(r.data.items[0].tags));

  r = await call(worker, env, "/api/items?category=expense", auth);
  const t = r.data.totals;
  check("按分类筛选记账", r.data.items.length >= 3 && r.data.items.every((i) => i.category === "expense"), r.data.items.length);
  check("记账统计包含金额", t.total > 0, t);

  r = await call(worker, env, "/api/items?category=expense&subcategory=%E9%A4%90%E9%A5%AE", auth);
  check("多维筛选 category+subcategory 餐饮", r.data.items.length >= 2 && r.data.items.every((i) => i.category === "expense" && i.subcategory === "餐饮"), r.data.items.map((i) => i.subcategory));
  r = await call(worker, env, "/api/items?category=article&subcategory=%E7%A7%91%E6%8A%80%E6%95%88%E7%8E%87&q=%E5%88%86%E5%BF%83%E6%97%B6%E4%BB%A3", auth);
  check("多维筛选 category+subcategory+q", r.data.items.length === 1 && r.data.items[0].id === article.id, r.data.items.length);

  r = await call(worker, env, "/api/items?tag=%E5%92%96%E5%95%A1", auth);
  check("按标签筛选（咖啡）", r.data.items.length >= 1 && r.data.items.some((i) => i.id === expense1.id), r.data.items.length);
  r = await call(worker, env, "/api/items?q=%E5%88%86%E5%BF%83%E6%97%B6%E4%BB%A3", auth);
  check("关键词搜索（分心时代，命中原文）→ 1 条收藏", r.data.items.length === 1 && r.data.items[0].category === "article", r.data.items.length);

  r = await call(worker, env, "/api/items/" + expense1.id, auth);
  check("GET /api/items/:id", r.status === 200 && r.data.item.id === expense1.id, r.status);

  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, body: { participants: "全员5人", version: expense1.version } });
  check("PATCH 参与人 仅自己 → 全员5人，账本变公账", r.status === 200 && r.data.item.data.participants === "全员5人" && r.data.item.data.account_type === "team" && r.data.item.version === expense1.version + 1, r.data);
  const v2 = r.data.item.version;

  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, body: { participants: "仅自己", version: expense1.version } });
  check("PATCH 过期 version → 409 并返回最新记录", r.status === 409 && errCode(r.data) === "conflict" && r.data.item && r.data.item.version === v2, r.data);

  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, headers: { "If-Match": String(v2) }, body: { subcategory: "社交", tags: ["咖啡", "下午茶"], status: "done" } });
  check("PATCH 可改 subcategory / tags / status", r.status === 200 && r.data.item.subcategory === "社交" && r.data.item.tags.includes("下午茶") && r.data.item.status === "done", r.data.item);

  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, body: { subcategory: "人文" } });
  check("PATCH 非法二级分类 → 400", r.status === 400 && errCode(r.data) === "invalid_subcategory", r.data);

  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "article", tags: "#想法，周末" } });
  check("PATCH 修改分类 日记 → 收藏，并更新标签", r.status === 200 && r.data.item.category === "article" && Array.isArray(r.data.item.data.summary) && JSON.stringify(r.data.item.tags) === JSON.stringify(["想法", "周末"]), r.data.item);
  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "diary" } });
  check("PATCH 改回日记，结构恢复", r.data.item.category === "diary" && typeof r.data.item.data.polished_text === "string", r.data.item.data);
  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "nope" } });
  check("PATCH 非法分类 → 400", r.status === 400, r.status);

  r = await call(worker, env, "/api/items/" + fallbackItem.id + "/reparse", { method: "POST", ...auth, body: {} });
  check("POST /reparse 成功后 parse_status=parsed", r.status === 200 && r.data.item.parse_status === "parsed" && r.data.item.raw_text.includes("原文 ABC"), r.data);

  r = await call(worker, env, "/api/export?format=markdown", auth);
  check("GET /api/export Markdown 含原文、二级分类与标签", r.status === 200 && String(r.text).includes("# 敲敲") && String(r.text).includes("二级分类") && String(r.text).includes("原文：") && String(r.text).includes("星巴克"), String(r.text).slice(0, 80));

  r = await call(worker, env, "/api/items?status=done", auth);
  check("按 status=done 筛选", r.data.items.length >= 1 && r.data.items.every((i) => i.status === "done"), r.data.items.length);

  r = await call(worker, env, "/api/items/" + expense3.id, { method: "DELETE", ...auth });
  check("DELETE /api/items/:id", r.status === 200 && r.data.ok === true, r.data);
  r = await call(worker, env, "/api/items/" + expense3.id, auth);
  check("删除后再读取 → 404", r.status === 404, r.status);

  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "all", category: "article" } });
  check("复盘 收藏 → 复习提纲", r.status === 200 && r.data.result.kind === "outline" && r.data.item_count >= 1, r.data);

  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "7d", category: "english" } });
  check("复盘 英语 → 测验", r.status === 200 && r.data.result.kind === "quiz" && r.data.result.quiz.length === 5, r.data);

  r = await call(worker, env, "/api/unknown", auth);
  check("未知接口 → 404", r.status === 404, r.status);
  r = await call(worker, { DEEPSEEK_API_KEY: "sk", APP_TOKEN: token }, "/api/items", auth);
  check("未绑定 D1 → 500 中文提示", r.status === 500 && /D1/.test(errText(r.data)), r.data);

  // 旧行：没有 V2 字段、没有 subcategory/tags
  const legacyId = "legacy-row-1";
  env.DB._raw.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(legacyId, "diary", "这是一条旧日记原文，需要完整保留。", JSON.stringify({ title: "旧日记", polished_text: "以前的内容" }), "[]", "web", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z");
  r = await call(worker, env, "/api/items/" + legacyId, auth);
  check("旧行可读：默认 version=1、status=open、parse_status=parsed、补齐 subcategory",
    r.status === 200 && r.data.item.version === 1 && r.data.item.status === "open" && r.data.item.parse_status === "parsed" && r.data.item.subcategory && r.data.item.raw_text.includes("旧日记原文") && Array.isArray(r.data.item.tags),
    r.data.item);
  r = await call(worker, env, "/api/items/" + legacyId, { method: "PATCH", ...auth, body: { title: "旧日记改标题", subcategory: "人文", tags: ["旧"] } });
  check("旧行可编辑 subcategory/tags/title", r.status === 200 && r.data.item.version === 2 && r.data.item.subcategory === "人文" && r.data.item.data.title === "旧日记改标题", r.data.item);
  r = await call(worker, env, "/api/items/" + legacyId + "/reparse", { method: "POST", ...auth, body: {} });
  check("旧行可重新解析且原文仍在", r.status === 200 && r.data.item.parse_status === "parsed" && r.data.item.raw_text.includes("旧日记原文"), r.data.item);
  r = await call(worker, env, "/api/export?format=markdown&q=%E6%97%A7%E6%97%A5%E8%AE%B0%E5%8E%9F%E6%96%87", auth);
  check("旧行可导出 Markdown", r.status === 200 && String(r.text).includes("旧日记原文"), String(r.text).slice(0, 60));

  const legacyExpenseId = "legacy-expense-1";
  env.DB._raw.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(legacyExpenseId, "expense", "旧记账 办公用品 12 元", JSON.stringify({ amount: 12, merchant: "文具店", expense_category: "办公", participants: "仅自己", account_type: "personal", note: "" }), "[]", "web", "2026-01-02T00:00:00.000Z", "2026-01-02T00:00:00.000Z");
  r = await call(worker, env, "/api/items/" + legacyExpenseId, auth);
  check("旧记账行 expense_category=办公 映射为 subcategory=学习", r.status === 200 && r.data.item.subcategory === "学习" && r.data.item.data.amount === 12, r.data.item);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: TWO_BILL_TEXT, source: "ios-shortcut" } });
  const splitItems = (r.data && r.data.items) || [];
  const shop = splitItems.find((it) => it.data && it.data.merchant === "瑞卿便利店");
  const ride = splitItems.find((it) => it.data && it.data.merchant === "滴滴出行");
  check("一张截图两份账单会拆成两条记账", r.status === 200 && splitItems.length === 2 && shop && ride, r.data);
  check("两笔金额分别为 11.00 和 27.65", shop && ride && shop.data.amount === 11 && ride.data.amount === 27.65, splitItems.map((it) => it.data));
  check("便利店记为日用，滴滴记为交通", shop && ride && shop.subcategory === "日用" && ride.subcategory === "交通", splitItems.map((it) => it.subcategory));
  check("列表标题含金额和二级分类",
    shop && ride && shop.title === "瑞卿便利店 · ¥11.00 · 日用" && ride.title === "滴滴出行 · ¥27.65 · 交通",
    splitItems.map((it) => it.title));
  check("每条记录保留各自账单原文，详情仍能看到整张截图",
    shop && ride && shop.raw_text.includes("瑞卿便利店") && !shop.raw_text.includes("滴滴出行") &&
      ride.raw_text.includes("滴滴出行") && !ride.raw_text.includes("瑞卿便利店") &&
      shop.data.source_text.includes("滴滴出行") && ride.data.source_text.includes("瑞卿便利店"),
    { shop: shop && shop.raw_text, ride: ride && ride.raw_text });
  check("两笔交易时间分别记下",
    shop && ride && String(shop.data.occurred_at || "").includes("T22:50:00+08:00") && String(ride.data.occurred_at || "").includes("T22:56:00+08:00"),
    { a: shop && shop.data.occurred_at, b: ride && ride.data.occurred_at });
  check("多笔记账通知说明保存了 2 笔", /已归档 2 笔记账/.test(r.data.notification) && r.data.notification.includes("瑞卿便利店") && r.data.notification.includes("滴滴出行"), r.data.notification);

  r = await call(worker, env, "/api/items?category=expense", auth);
  const listedShop = r.data.items.find((it) => it.id === shop.id);
  const listedRide = r.data.items.find((it) => it.id === ride.id);
  check("列表接口同时返回两笔，且标题含金额与分类",
    listedShop && listedRide && listedShop.title.includes("¥11.00") && listedShop.title.includes("日用") &&
      listedRide.title.includes("¥27.65") && listedRide.title.includes("交通"),
    r.data.items.filter((it) => it.id === shop.id || it.id === ride.id).map((it) => it.title));

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: TWO_BILL_TEXT, source: "ios-shortcut" } });
  check("同一张两账单截图重复提交不会再写入", r.status === 200 && r.data.deduplicated === true && (r.data.items || []).length === 2, r.data);
  r = await call(worker, env, "/api/items?q=%E7%91%9E%E5%8D%BF%E4%BE%BF%E5%88%A9%E5%BA%97", auth);
  const shopAgain = r.data.items.filter((it) => it.data && it.data.merchant === "瑞卿便利店" && it.data.source_text === TWO_BILL_TEXT);
  r = await call(worker, env, "/api/items?q=%E6%BB%B4%E6%BB%B4%E5%87%BA%E8%A1%8C", auth);
  const rideAgain = r.data.items.filter((it) => it.data && it.data.merchant === "滴滴出行" && (it.raw_text.includes("滴滴出行") || (it.data.source_text || "").includes("滴滴出行")));
  check("同截图拆出的两笔不会互相去重丢掉", shopAgain.length === 1 && rideAgain.length >= 1, { shop: shopAgain.length, ride: rideAgain.length });

  await call(worker, env, "/api/items/" + shop.id, { method: "DELETE", ...auth });
  await call(worker, env, "/api/items/" + ride.id, { method: "DELETE", ...auth });
  const combinedId = "combined-bills-1";
  env.DB._raw.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    combinedId,
    "expense",
    TWO_BILL_TEXT,
    JSON.stringify({ amount: 11, merchant: "瑞卿便利店", subcategory: "购物", expense_category: "购物", participants: "仅自己", account_type: "personal", note: "只记下了第一笔" }),
    "[]",
    "ios-shortcut",
    "2026-12-20T14:50:00.000Z",
    "2026-12-20T14:50:00.000Z"
  );
  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth, header: "x",
    body: { text: BAG_OCR, source: "ios-shortcut", image: PNG_1X1_B64, image_mime: "image/png" },
  });
  const bag = r.data && r.data.item;
  check("带截图上传收藏：保存图片并结构化",
    r.status === 200 && bag && bag.category === "article" && bag.has_image === true && bag.data.quote === "共同开销难道不是开销吗。" &&
      bag.data.cleaned_text && !bag.data.cleaned_text.includes("说点什么") && bag.data.key_facts.length >= 2 &&
      Array.isArray(bag.data.quote_candidates) && bag.data.quote_candidates.length >= 3,
    bag && bag.data);
  r = await call(worker, env, "/api/items/" + bag.id, { method: "PATCH", ...auth, body: { data: { quote: "发帖人税前月薪9000，房租水电约2500。" } } });
  check("点选金句后详情原话更新", r.status === 200 && r.data.item.data.quote === "发帖人税前月薪9000，房租水电约2500。", r.data.item && r.data.item.data);
  check("带图归档时 DeepSeek 请求包含图片", ds.lastHadImage === true, ds.lastHadImage);
  r = await call(worker, env, "/api/items/" + bag.id + "/image", auth);
  check("GET /api/items/:id/image 返回截图", r.status === 200 && /image\/png/.test(r.headers.get("content-type") || ""), r.status);
  r = await call(worker, env, "/api/items?category=article&q=" + encodeURIComponent("1万5的包"), auth);
  const listedBag = (r.data.items || []).find((it) => it.id === bag.id);
  check("收藏列表返回标题、原话和 has_image",
    listedBag && listedBag.title.includes("1万5的包") && listedBag.data.quote && listedBag.has_image === true,
    listedBag);

  const legacyArticleId = "legacy-article-1";
  env.DB._raw.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    legacyArticleId,
    "article",
    BAG_OCR,
    JSON.stringify({ title: "女友要我送1万5的包，不送就做朋友", subcategory: "生活技能", summary: ["旧摘要仍要能看"] }),
    "[]",
    "ios-shortcut",
    "2026-12-01T00:00:00.000Z",
    "2026-12-01T00:00:00.000Z"
  );
  r = await call(worker, env, "/api/items/" + legacyArticleId, auth);
  check("旧收藏没有图片也能读，并补齐清理后的正文和原话",
    r.status === 200 && r.data.item.has_image === false && r.data.item.data.cleaned_text &&
      !r.data.item.data.cleaned_text.includes("说点什么") && r.data.item.data.quote && r.data.item.raw_text.includes("18:424"),
    r.data.item && r.data.item.data);
  r = await call(worker, env, "/api/items/" + legacyArticleId + "/image", auth);
  check("旧收藏没有截图时图片接口 404", r.status === 404, r.status);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "星巴克 支付成功 实付 ¥38.00", image: "not-an-image" } });
  check("非法截图 → 400", r.status === 400, r.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth,
    body: { text: "公众号截图识别文字", clipboard: "随便复制的无关内容 https://example.com/foo", source: "ios-shortcut" },
  });
  check("无关剪贴板链接会被忽略", r.status === 200 && !(r.data.item.data && r.data.item.data.source_url === "https://example.com/foo"), r.data.item && r.data.item.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth,
    body: {
      text: "小红书分享截图",
      clipboard: "女友要我送包 https://www.xiaohongshu.com/explore/abc123 复制这条信息",
      source: "ios-shortcut",
    },
  });
  check("小红书剪贴板会提取链接且不依赖抓取正文",
    r.status === 200 && r.data.item.data.source_url.includes("xiaohongshu.com") && r.data.item.raw_text.includes("小红书分享截图"),
    r.data.item && r.data.item.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth,
    body: { text: "抖音画面", clipboard: "https://v.douyin.com/abcd/", source: "ios-shortcut" },
  });
  check("抖音链接保存为视频收藏",
    r.status === 200 && r.data.item.category === "article" && r.data.item.data.content_type === "video_link" && r.data.item.data.source_url.includes("douyin.com"),
    r.data.item && r.data.item.data);

  r = await call(worker, env, "/api/ingest", {
    method: "POST", ...auth,
    body: { text: "公众号截图", clipboard: "https://mp.weixin.qq.com/s/A1ccG16ykOtuJMp0nOYCaQ", source: "ios-shortcut" },
  });
  check("公众号链接会抓取正文并结构化",
    r.status === 200 && r.data.item.category === "article" && String(r.data.item.raw_text).includes("公众号正文") && r.data.item.data.source_url.includes("mp.weixin.qq.com"),
    r.data.item);

  r = await call(worker, env, "/api/digest", auth);
  check("当日简报返回当天收藏", r.status === 200 && r.data.ok === true && r.data.count >= 1, r.data);
  r = await call(worker, env, "/api/digest?format=html", auth);
  check("当日简报 HTML 含标题和原话", r.status === 200 && String(r.text).includes("当日简报") && String(r.text).includes("女友要我送1万5的包"), String(r.text).slice(0, 80));

  r = await call(worker, env, "/api/items/" + combinedId + "/reparse", { method: "POST", ...auth, body: {} });
  const reparsed = (r.data && r.data.items) || [];
  const reShop = reparsed.find((it) => it.data && it.data.merchant === "瑞卿便利店");
  const reRide = reparsed.find((it) => it.data && it.data.merchant === "滴滴出行");
  check("重新解析会把只记了第一笔的旧记录拆成两笔",
    r.status === 200 && reparsed.length === 2 && reShop && reRide && reShop.data.amount === 11 && reRide.data.amount === 27.65 &&
      reShop.subcategory === "日用" && reRide.subcategory === "交通",
    r.data);
  r = await call(worker, env, "/api/items?category=expense", auth);
  check("拆分后的两笔都出现在列表中",
    r.data.items.some((it) => it.data && it.data.merchant === "瑞卿便利店" && it.title.includes("日用")) &&
      r.data.items.some((it) => it.data && it.data.merchant === "滴滴出行" && it.title.includes("交通")),
    r.data.items.map((it) => it.title));
}

async function runRateLimitSuite() {
  console.log("\n=== rate limit ===");
  const mod = await import(pathToFileURL(join(root, "src/index.js")).href + "?rl=" + Date.now());
  const worker = mod.default;
  const rlToken = TOKEN + "-ratelimit";
  const env = { DB: createD1(), DEEPSEEK_API_KEY: "sk-test", APP_TOKEN: rlToken, RATE_LIMIT_MAX: 3, RATE_LIMIT_WINDOW_MS: 60000 };
  let last;
  for (let i = 0; i < 3; i++) last = await call(worker, env, "/api/auth", { token: rlToken });
  check("限流窗口内前 3 次通过", last.status === 200, last.status);
  last = await call(worker, env, "/api/auth", { token: rlToken });
  check("超过限额 → 429 且带 Retry-After 与结构化错误", last.status === 429 && last.headers.get("Retry-After") && last.data.error && last.data.error.code === "rate_limited" && last.data.error.requestId, last);
}

check("normalizeSubcategory 美食 → 餐饮", normalizeSubcategory("expense", "美食", "火锅") === "餐饮");
check("normalizeSubcategory 办公 → 学习", normalizeSubcategory("expense", "办公", "买笔") === "学习");
check("normalizeStructured 输出 subcategory 且 tags ≤ 3", (() => {
  const n = normalizeStructured({ category: "article", title: "t", subcategory: "科技效率", summary: ["a"], tags: ["a", "b", "c", "d"] }, "hello");
  return n.data.subcategory === "科技效率" && n.tags.length === 3;
})());
check("normalizeStructured 缺 subcategory 时给默认值", (() => {
  const n = normalizeStructured({ category: "diary", title: "t", polished_text: "x" }, "随便");
  return !!n.data.subcategory;
})());
check("normalizeStructuredList 能读取 items 数组", (() => {
  const list = normalizeStructuredList({
    items: [
      { category: "expense", amount: 11, merchant: "瑞卿便利店", subcategory: "日用" },
      { category: "expense", amount: 27.65, merchant: "滴滴出行", subcategory: "交通" },
    ],
  }, TWO_BILL_TEXT);
  return list.length === 2 && list[0].data.amount === 11 && list[1].data.merchant === "滴滴出行";
})());
check("两账单截图文本能切成两段", splitBillChunks(TWO_BILL_TEXT).length === 2);
check("单笔支付成功页不会被余额和原价拆开", splitBillChunks("星巴克\n支付成功\n实付 ¥38.00\n余额 ¥120.50\n原价 ¥45.00").length < 2);
check("模型只返回第一笔时仍能展开成两笔记账", (() => {
  const expanded = expandBillRecords([
    normalizeStructured({ category: "expense", amount: 11, merchant: "瑞卿便利店", subcategory: "购物" }, TWO_BILL_TEXT),
  ], TWO_BILL_TEXT, new Date("2026-12-22T07:53:00.000Z"));
  return expanded.length === 2 && expanded[0].data.amount === 11 && expanded[1].data.amount === 27.65 &&
    expanded[0].data.subcategory === "日用" && expanded[1].data.subcategory === "交通";
})());
check("cleanOcrNoise 去掉截图界面杂字", (() => {
  const cleaned = cleanOcrNoise(BAG_OCR);
  return cleaned.includes("1万5的包") && !cleaned.includes("说点什么") && !cleaned.includes("关注") && !cleaned.includes("18:424") && !/^800$/m.test(cleaned);
})());
check("原话必须来自原文，编造的句子会被替换", (() => {
  const q = normalizeQuote("这是模型编造的金句", [BAG_OCR]);
  return q && BAG_OCR.replace(/\s+/g, "").includes(q.replace(/\s+/g, ""));
})());
check("PNG 文件头可识别", detectImageMime(PNG_1X1) === "image/png");
check("小红书分享文字能提取链接", (() => {
  const link = firstAllowedLink("7.88 复制打开小红书 https://www.xiaohongshu.com/explore/xyz 看更多");
  return link && link.platform === "小红书";
})());
check("无关链接不会被当成收藏来源", firstAllowedLink("https://example.com/a") == null);
check("公众号 HTML 能抽出标题和正文", (() => {
  const parsed = parseWechatHtml('<meta property="og:title" content="标题A"><div id="js_content"><p>正文第一段足够长用来通过校验。</p></div><script></script>', "https://mp.weixin.qq.com/s/x");
  return parsed && parsed.title === "标题A" && parsed.text.includes("正文第一段");
})());
check("记账列表标题包含金额和二级分类",
  itemTitle("expense", { merchant: "瑞卿便利店", amount: 11, subcategory: "日用" }, "") === "瑞卿便利店 · ¥11.00 · 日用" &&
  itemTitle("expense", { merchant: "滴滴出行", amount: 27.65, subcategory: "交通" }, "") === "滴滴出行 · ¥27.65 · 交通");

await runSuite("src/index.js（模块化版本）", "src/index.js");
await runSuite("cloudflare-paste/worker.js（单文件粘贴版本）", "cloudflare-paste/worker.js");
await runRateLimitSuite();

const a = (await import(pathToFileURL(join(root, "src/html.js")).href)).HTML;
const single = readFileSync(join(root, "cloudflare-paste/worker.js"), "utf8");
check("单文件版本包含完整前端页面", single.includes(a.slice(0, 200)) && single.includes("</html>"));

globalThis.fetch = realFetch;
console.log("\n结果：通过 " + passed + " 项，失败 " + failed + " 项");
if (failed) {
  console.log(failures.join("\n"));
  process.exit(1);
}
