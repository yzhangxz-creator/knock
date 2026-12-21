// 敲敲 (Knock) 本地冒烟测试：用内存 SQLite 模拟 D1，拦截 fetch 模拟 DeepSeek。
// 同时测试 src/index.js 与 cloudflare-paste/worker.js 两个版本。
// 用法：node test/smoke.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOKEN = "knock-test-token-123";

/* ---------------- D1 模拟 ---------------- */
function createD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(root, "schema.sql"), "utf8"));
  db.exec(readFileSync(join(root, "schema.sql"), "utf8")); // 重复执行应安全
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

/* ---------------- DeepSeek 模拟 ---------------- */
const ds = { calls: [], mode: "normal", reviewQuizCount: 5 };

function classify(text) {
  if (text.includes("星巴克")) {
    // 故意包上 Markdown 代码块，测试防御性解析
    return "```json\n" + JSON.stringify({
      category: "expense", amount: "38.00", merchant: "星巴克", expense_category: "餐饮",
      participants: "仅自己", note: "拿铁一杯", tags: ["#咖啡", "咖啡", "日常"],
    }) + "\n```";
  }
  if (text.includes("火锅")) {
    return JSON.stringify({
      category: "expense", amount: 450, merchant: "海底捞", expense_category: "美食", // 非法分类 → 应归一为餐饮
      participants: "全员5人", note: "五人聚餐", tags: ["聚餐"],
    });
  }
  if (text.includes("打车")) {
    return "好的，结果如下：" + JSON.stringify({
      category: "expense", amount: 60, merchant: "滴滴出行", expense_category: "交通",
      participants: "我+小王", note: "和小王一起打车", tags: ["出行"],
    });
  }
  if (text.includes("深度工作")) {
    return JSON.stringify({
      category: "article", title: "深度工作的四个原则", summary: ["专注是稀缺能力", "减少切换成本", "安排整块时间", "多余的第四条"],
      tags: ["效率", "阅读"],
    });
  }
  if (text.includes("serendipity")) {
    return JSON.stringify({
      category: "english", title: "serendipity",
      expressions: [{ term: "serendipity", translation: "意外发现美好事物的运气", context: "形容偶然的幸运发现", example: "Finding that café was pure serendipity." }],
      tags: ["单词"],
    });
  }
  return JSON.stringify({ category: "diary", title: "周末的想法", polished_text: "周末想把阳台收拾一下，顺便读完那本书。", tags: ["生活"] });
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
  if (!u.startsWith("https://api.deepseek.com/")) throw new Error("测试中出现未预期的外部请求：" + u);
  const body = JSON.parse(init.body);
  ds.calls.push({ url: u, auth: init.headers && init.headers.Authorization, body });
  if (ds.mode === "badjson") {
    return new Response(JSON.stringify({ choices: [{ message: { content: "这不是 JSON" } }] }), { status: 200 });
  }
  const system = body.messages[0].content;
  const user = body.messages[1].content;
  let content;
  if (system.includes("归档助手")) content = classify(user);
  else content = reviewReply(system, user);
  return new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content }, finish_reason: "stop" }] }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
};

/* ---------------- 测试框架 ---------------- */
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

async function call(worker, env, path, { method = "GET", token, header = "bearer", body } = {}) {
  const headers = {};
  if (token !== undefined) {
    if (header === "bearer") headers.Authorization = "Bearer " + token;
    else headers["X-App-Token"] = token;
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const req = new Request("https://little-waterfall-e41a.yzhangxz.workers.dev" + path, {
    method, headers, body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  });
  const res = await worker.fetch(req, env, {});
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (_) { data = text; }
  return { status: res.status, data, headers: res.headers };
}

async function runSuite(name, modulePath) {
  console.log("\n=== " + name + " ===");
  const mod = await import(pathToFileURL(join(root, modulePath)).href + "?t=" + Date.now());
  const worker = mod.default;
  ds.calls.length = 0;
  const env = { DB: createD1(), DEEPSEEK_API_KEY: "sk-test", APP_TOKEN: TOKEN };

  // 首页
  let r = await call(worker, env, "/");
  check("GET / 返回 200 HTML", r.status === 200 && /text\/html/.test(r.headers.get("content-type")) && String(r.data).includes("敲敲"), r.status);
  const html = String(r.data);
  check("首页包含 PWA 配置（apple-mobile-web-app-capable / viewport-fit=cover / SVG 图标）",
    html.includes('name="apple-mobile-web-app-capable"') && html.includes("viewport-fit=cover") && html.includes("image/svg+xml"));
  check("首页包含 ?auto=true 自动归档逻辑与 knock_app_token", html.includes("knock_app_token") && html.includes('params.get("auto")') && html.includes("replaceState"));
  check("首页不包含任何密钥", !html.includes("sk-test") && !html.includes(TOKEN));

  // 鉴权
  r = await call(worker, env, "/api/items");
  check("无口令访问 /api/items → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/items", { token: "wrong" });
  check("错误口令 → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/ingest", { method: "POST", token: "wrong", header: "x", body: { text: "星巴克" } });
  check("错误口令（X-App-Token）POST /api/ingest → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/review", { method: "POST", body: { range: "all" } });
  check("无口令 POST /api/review → 401", r.status === 401, r.status);
  r = await call(worker, env, "/api/auth", { token: TOKEN, header: "x" });
  check("X-App-Token 正确 → /api/auth 200", r.status === 200 && r.data.ok === true, r.status);
  r = await call(worker, { DB: env.DB, DEEPSEEK_API_KEY: "sk-test" }, "/api/items", { token: TOKEN });
  check("服务端未配置 APP_TOKEN → 500 且拒绝访问", r.status === 500, r.status);
  check("鉴权失败时没有调用 DeepSeek", ds.calls.length === 0, ds.calls.length);

  // 归档四类
  const auth = { token: TOKEN };
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, header: "x", body: { text: "星巴克\n支付成功\n实付 ¥38.00\n余额 ¥120.50\n原价 ¥45.00", source: "ios-shortcut" } });
  const expense1 = r.data && r.data.item;
  check("POST /api/ingest 记账（X-App-Token，Markdown 包裹的 JSON）", r.status === 200 && expense1 && expense1.category === "expense", r.data);
  check("记账金额为数字 38，商户星巴克，默认仅自己 → 私账", expense1 && expense1.data.amount === 38 && expense1.data.merchant === "星巴克" && expense1.data.participants === "仅自己" && expense1.data.account_type === "personal", expense1 && expense1.data);
  check("标签去掉 # 并去重", expense1 && JSON.stringify(expense1.tags) === JSON.stringify(["咖啡", "日常"]), expense1 && expense1.tags);
  check("通知文案：✅ 已归档到记账本 · 星巴克 ¥38.00", r.data.notification === "✅ 已归档到记账本 · 星巴克 ¥38.00", r.data.notification);
  check("保存了原文 raw_text 与来源 source", expense1 && expense1.raw_text.includes("余额 ¥120.50") && expense1.source === "ios-shortcut");
  const lastCall = ds.calls[ds.calls.length - 1];
  check("DeepSeek 请求：模型 deepseek-flash、json_object、服务端 Bearer Key",
    lastCall && lastCall.body.model === "deepseek-flash" && lastCall.body.response_format.type === "json_object" && lastCall.auth === "Bearer sk-test" && lastCall.url === "https://api.deepseek.com/chat/completions",
    lastCall && { model: lastCall.body.model, rf: lastCall.body.response_format });

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "海底捞 火锅 合计450 五人聚餐 AA", source: "web" } });
  const expense2 = r.data.item;
  check("记账：全员5人 → 团队公账，非法消费分类归一为餐饮", r.status === 200 && expense2.category === "expense" && expense2.data.account_type === "team" && expense2.data.expense_category === "餐饮", expense2 && expense2.data);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "和小王一起打车 60 元" } });
  const expense3 = r.data.item;
  check("记账：前后有多余文字的 JSON 也能解析，我+小王 → 公账", r.status === 200 && expense3.data.account_type === "team" && expense3.data.participants === "我+小王", r.data);

  r = await call(worker, env, "/api/analyze", { method: "POST", ...auth, body: { text: "深度工作：如何在分心时代保持专注。关注 点赞 分享", source: "ios-url" } });
  const article = r.data.item;
  check("收藏（兼容路径 /api/analyze）：标题 + 最多 3 条观点", r.status === 200 && article.category === "article" && article.data.summary.length === 3, article && article.data);
  check("收藏通知", /^✅ 已归档到收藏夹 · 深度工作的四个原则$/.test(r.data.notification), r.data.notification);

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
  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "随便一句" } });
  ds.mode = "normal";
  check("AI 返回非 JSON → 502 中文错误，不入库", r.status === 502 && /JSON/.test(r.data.error), r.data);

  r = await call(worker, env, "/api/ingest", { method: "POST", ...auth, body: { text: "随便一句" } });
  const tmp = r.data.item;

  // 列表与筛选
  r = await call(worker, env, "/api/items", auth);
  check("GET /api/items 全部：7 条", r.status === 200 && r.data.items.length === 7, r.data.items && r.data.items.length);
  check("列表项包含解析后的 data 与 tags", r.data.items[0].data && Array.isArray(r.data.items[0].tags));

  r = await call(worker, env, "/api/items?category=expense", auth);
  const t = r.data.totals;
  check("按分类筛选记账：3 条", r.data.items.length === 3 && r.data.items.every((i) => i.category === "expense"), r.data.items.length);
  check("记账统计：总支出 548 / 私账 38 / 公账 510", t.total === 548 && t.personal === 38 && t.team === 510, t);

  r = await call(worker, env, "/api/items?tag=%E5%92%96%E5%95%A1", auth);
  check("按标签筛选（咖啡）→ 1 条", r.data.items.length === 1 && r.data.items[0].id === expense1.id, r.data.items.length);
  r = await call(worker, env, "/api/items?tag=%23%E6%95%88%E7%8E%87", auth);
  check("按标签筛选（带 #效率）→ 1 条收藏", r.data.items.length === 1 && r.data.items[0].category === "article", r.data.items.length);
  r = await call(worker, env, "/api/items?q=%E5%88%86%E5%BF%83%E6%97%B6%E4%BB%A3", auth);
  check("关键词搜索（分心时代，命中原文）→ 1 条收藏", r.data.items.length === 1 && r.data.items[0].category === "article", r.data.items.length);
  check("返回全部标签列表", Array.isArray((await call(worker, env, "/api/items", auth)).data.tags));

  r = await call(worker, env, "/api/items/" + expense1.id, auth);
  check("GET /api/items/:id", r.status === 200 && r.data.item.id === expense1.id, r.status);

  // 修改参与人
  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, body: { participants: "全员5人" } });
  check("PATCH 参与人 仅自己 → 全员5人，账本变公账", r.status === 200 && r.data.item.data.participants === "全员5人" && r.data.item.data.account_type === "team", r.data);
  r = await call(worker, env, "/api/items?category=expense", auth);
  check("修改后统计更新：私账 0 / 公账 548", r.data.totals.personal === 0 && r.data.totals.team === 548 && r.data.totals.total === 548, r.data.totals);

  r = await call(worker, env, "/api/items/" + expense1.id, { method: "PATCH", ...auth, body: { participants: "仅自己", data: { amount: "40.5", merchant: "星巴克臻选" } } });
  check("PATCH 改回仅自己 → 私账，同时可改金额和商户", r.data.item.data.account_type === "personal" && r.data.item.data.amount === 40.5 && r.data.item.data.merchant === "星巴克臻选", r.data.item.data);

  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "article", tags: "#想法，周末" } });
  check("PATCH 修改分类 日记 → 收藏，并更新标签", r.status === 200 && r.data.item.category === "article" && Array.isArray(r.data.item.data.summary) && JSON.stringify(r.data.item.tags) === JSON.stringify(["想法", "周末"]), r.data.item);
  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "diary" } });
  check("PATCH 改回日记，结构恢复", r.data.item.category === "diary" && typeof r.data.item.data.polished_text === "string", r.data.item.data);
  r = await call(worker, env, "/api/items/" + diary.id, { method: "PATCH", ...auth, body: { category: "nope" } });
  check("PATCH 非法分类 → 400", r.status === 400, r.status);

  // 删除
  r = await call(worker, env, "/api/items/" + tmp.id, { method: "DELETE", ...auth });
  check("DELETE /api/items/:id", r.status === 200 && r.data.ok === true, r.data);
  r = await call(worker, env, "/api/items/" + tmp.id, auth);
  check("删除后再读取 → 404", r.status === 404, r.status);
  r = await call(worker, env, "/api/items/" + tmp.id, { method: "DELETE", ...auth });
  check("重复删除 → 404", r.status === 404, r.status);
  r = await call(worker, env, "/api/items", auth);
  check("删除后剩 6 条", r.data.items.length === 6, r.data.items.length);

  // 复盘
  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "all", category: "article" } });
  check("复盘 收藏 → 复习提纲", r.status === 200 && r.data.result.kind === "outline" && r.data.result.sections.length === 1 && r.data.item_count === 1, r.data);

  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "7d", category: "english" } });
  const quiz = r.data.result && r.data.result.quiz;
  check("复盘 英语 → 5 道测验，每题含 question/hint/reference_answer/explanation",
    r.status === 200 && r.data.result.kind === "quiz" && quiz.length === 5 && quiz.every((q) => q.question && q.hint && q.reference_answer && q.explanation), r.data);

  ds.reviewQuizCount = 7;
  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "all", category: "english" } });
  ds.reviewQuizCount = 5;
  check("AI 多给题目时截为 5 道", r.data.result.quiz.length === 5, r.data.result.quiz.length);

  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "30d", category: "expense" } });
  const st = r.data.result && r.data.result.stats;
  check("复盘 记账 → 消费分析报告", r.status === 200 && r.data.result.kind === "expense_report" && r.data.item_count === 3, r.data);
  check("消费统计：总 550.5 / 私账 40.5 / 公账 510", st && st.total === 550.5 && st.personal_total === 40.5 && st.team_total === 510, st);
  const g5 = st && st.aa.settlements.find((s) => s.participants === "全员5人");
  const gw = st && st.aa.settlements.find((s) => s.participants === "我+小王");
  check("AA 分账：全员5人 450 → 人均 90，他人应付我 360", g5 && g5.count === 5 && g5.per_person === 90 && g5.others_owe_me === 360, g5);
  check("AA 分账：我+小王 60 → 人均 30，他人应付我 30", gw && gw.count === 2 && gw.per_person === 30 && gw.others_owe_me === 30, gw);
  check("AA 分账：他人应付我合计 390", st && st.aa.others_owe_me_total === 390, st && st.aa);
  check("分类合计包含餐饮", st && st.by_category.some((c) => c.name === "餐饮" && c.amount === 490.5), st && st.by_category);

  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "all", category: "all" } });
  check("复盘 全部 → 阶段复盘总结", r.status === 200 && r.data.result.kind === "summary" && r.data.item_count === 6, r.data);
  r = await call(worker, env, "/api/review", { method: "POST", ...auth, body: { range: "all", category: "diary", tag: "#不存在" } });
  check("复盘 范围内无记录 → 404", r.status === 404, r.status);

  // 其他
  r = await call(worker, env, "/api/unknown", auth);
  check("未知接口 → 404", r.status === 404, r.status);
  r = await call(worker, { DEEPSEEK_API_KEY: "sk", APP_TOKEN: TOKEN }, "/api/items", auth);
  check("未绑定 D1 → 500 中文提示", r.status === 500 && /D1/.test(r.data.error), r.data);
  const emptyDb = { prepare: () => ({ bind() { return this; }, all: async () => { throw new Error("D1_ERROR: no such table: items"); } }) };
  r = await call(worker, { DB: emptyDb, APP_TOKEN: TOKEN }, "/api/items", auth);
  check("未建表 → 提示先执行 schema.sql", r.status === 500 && /schema\.sql/.test(r.data.error), r.data);
}

await runSuite("src/index.js（模块化版本）", "src/index.js");
await runSuite("cloudflare-paste/worker.js（单文件粘贴版本）", "cloudflare-paste/worker.js");

// 两个版本的首页应完全一致
const a = (await import(pathToFileURL(join(root, "src/html.js")).href)).HTML;
const single = readFileSync(join(root, "cloudflare-paste/worker.js"), "utf8");
check("单文件版本包含完整前端页面", single.includes(a.slice(0, 200)) && single.includes("</html>"));

globalThis.fetch = realFetch;
console.log("\n结果：通过 " + passed + " 项，失败 " + failed + " 项");
if (failed) {
  console.log(failures.join("\n"));
  process.exit(1);
}
