// 敲敲 (Knock) — Cloudflare Worker 入口：路由、访问口令校验、D1 读写、AI 归档与复盘
import { HTML } from "./html.js";
import {
  CATEGORIES,
  DeepSeekError,
  accountTypeFor,
  analyzeText,
  buildNotification,
  generateReview,
  normalizeParticipants,
  normalizeTags,
  parseAmount,
} from "./deepseek.js";

const MAX_TEXT_LENGTH = 12000;
const REVIEW_MAX_ITEMS = 300;
const ITEM_COLUMNS = "id, category, raw_text, data_json, tags_json, source, created_at, updated_at";

/* ------------------------------ 响应工具 ------------------------------ */

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
      extraHeaders
    ),
  });
}

function fail(message, status = 400, code) {
  return json({ ok: false, error: message, code: code || undefined, notification: "⚠️ " + message }, status);
}

function htmlResponse() {
  return new Response(HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

/* ------------------------------ 访问口令 ------------------------------ */

function readToken(request) {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const x = request.headers.get("X-App-Token");
  if (x) return x.trim();
  return "";
}

// 先做 SHA-256 再逐字节比较，避免通过比较耗时猜测口令
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

async function checkAuth(request, env) {
  const expected = env && env.APP_TOKEN ? String(env.APP_TOKEN) : "";
  if (!expected) return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token");
  const given = readToken(request);
  if (!given || !(await safeEqual(given, expected))) return fail("访问口令不正确", 401, "unauthorized");
  return null;
}

/* ------------------------------ 数据转换 ------------------------------ */

function safeParse(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch (_) {
    return fallback;
  }
}

function rowToItem(row) {
  return {
    id: row.id,
    category: row.category,
    raw_text: row.raw_text,
    data: safeParse(row.data_json, {}),
    tags: safeParse(row.tags_json, []),
    source: row.source,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function cleanTag(tag) {
  return String(tag || "").trim().replace(/^[#＃]+/, "").slice(0, 40);
}

async function readJsonBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch (_) {
    // 兼容表单提交
    const ct = request.headers.get("Content-Type") || "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(text);
      return Object.fromEntries(params.entries());
    }
    throw new Error("请求内容不是有效的 JSON");
  }
}

function dbMissing(env) {
  if (!env || !env.DB) return fail("服务端还没有绑定 D1 数据库（绑定名需为 DB）", 500, "no_db");
  return null;
}

function dbError(e) {
  const msg = String((e && e.message) || e);
  if (/no such table/i.test(msg)) return fail("数据库还没有建表，请先执行 schema.sql", 500, "no_table");
  return fail("数据库操作失败：" + msg.slice(0, 160), 500, "db_error");
}

/* -------------------------------- 归档 -------------------------------- */

async function handleIngest(request, env) {
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  let text = body && (body.text ?? body.content ?? body.ocr);
  if (Array.isArray(text)) text = text.join("\n");
  text = typeof text === "string" ? text.trim() : text == null ? "" : String(text).trim();
  if (!text) return fail("没有收到要归档的文字", 400, "empty_text");
  if (text.length > MAX_TEXT_LENGTH) text = text.slice(0, MAX_TEXT_LENGTH);
  const source = String((body && body.source) || "web").slice(0, 40);

  const missing = dbMissing(env);
  if (missing) return missing;

  let result;
  try {
    result = await analyzeText(env, text);
  } catch (e) {
    if (e instanceof DeepSeekError) return fail(e.message, e.status, "ai_error");
    return fail("AI 解析失败，请稍后重试", 502, "ai_error");
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(
      "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(id, result.category, text, JSON.stringify(result.data), JSON.stringify(result.tags), source, now, now)
      .run();
  } catch (e) {
    return dbError(e);
  }

  const item = {
    id,
    category: result.category,
    raw_text: text,
    data: result.data,
    tags: result.tags,
    source,
    created_at: now,
    updated_at: now,
  };
  return json({ ok: true, item, notification: buildNotification(result.category, result.data) });
}

/* -------------------------------- 列表 -------------------------------- */

function rangeStart(range) {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 0;
  if (!days) return null;
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
}

async function queryItems(env, { category, tag, q, range, limit }) {
  const where = [];
  const binds = [];
  if (category && category !== "all" && CATEGORIES.includes(category)) {
    where.push("category = ?");
    binds.push(category);
  }
  const t = cleanTag(tag);
  if (t) {
    where.push("EXISTS (SELECT 1 FROM json_each(items.tags_json) WHERE lower(json_each.value) = lower(?))");
    binds.push(t);
  }
  const kw = String(q || "").trim().slice(0, 60);
  if (kw) {
    where.push("(instr(lower(raw_text), lower(?)) > 0 OR instr(lower(data_json), lower(?)) > 0 OR instr(lower(tags_json), lower(?)) > 0)");
    binds.push(kw, kw, kw);
  }
  const start = rangeStart(range);
  if (start) {
    where.push("created_at >= ?");
    binds.push(start);
  }
  const sql =
    "SELECT " + ITEM_COLUMNS + " FROM items" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY created_at DESC LIMIT ?";
  binds.push(limit);
  const res = await env.DB.prepare(sql).bind(...binds).all();
  return (res.results || []).map(rowToItem);
}

function computeTotals(items) {
  let total = 0;
  let personal = 0;
  let team = 0;
  let count = 0;
  for (const it of items) {
    if (it.category !== "expense") continue;
    const amount = parseAmount(it.data && it.data.amount);
    total += amount;
    if (it.data && it.data.account_type === "team") team += amount;
    else personal += amount;
    count++;
  }
  return { total: roundMoney(total), personal: roundMoney(personal), team: roundMoney(team), count };
}

async function handleList(request, env) {
  const missing = dbMissing(env);
  if (missing) return missing;
  const url = new URL(request.url);
  const limitRaw = parseInt(url.searchParams.get("limit") || "500", 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 500, 1), 1000);
  try {
    const items = await queryItems(env, {
      category: url.searchParams.get("category") || "all",
      tag: url.searchParams.get("tag") || "",
      q: url.searchParams.get("q") || "",
      range: url.searchParams.get("range") || "all",
      limit,
    });
    // 全部标签（用于搜索建议）
    const tagRows = await env.DB.prepare(
      "SELECT json_each.value AS tag, COUNT(*) AS n FROM items, json_each(items.tags_json) GROUP BY json_each.value ORDER BY n DESC, tag ASC LIMIT 100"
    ).all();
    const tags = (tagRows.results || []).map((r) => ({ tag: r.tag, count: r.n }));
    return json({ ok: true, items, totals: computeTotals(items), tags });
  } catch (e) {
    return dbError(e);
  }
}

/* ----------------------------- 单条读写 ----------------------------- */

async function getItem(env, id) {
  const row = await env.DB.prepare("SELECT " + ITEM_COLUMNS + " FROM items WHERE id = ?").bind(id).first();
  return row ? rowToItem(row) : null;
}

function strField(v, max) {
  if (v === null || v === undefined || typeof v === "object") return "";
  return String(v).trim().slice(0, max);
}

// 用户修改分类后，原结构对不上时，用原文和已有字段拼出新分类的基本结构
function reshapeForCategory(item, newCategory) {
  const d = item.data || {};
  const title = d.title || d.merchant || "";
  const text = d.polished_text || (Array.isArray(d.summary) ? d.summary.join("\n") : "") || d.note || item.raw_text;
  if (newCategory === "expense") {
    const participants = "仅自己";
    return {
      amount: parseAmount(d.amount),
      merchant: strField(d.merchant || title, 60) || "未命名商户",
      expense_category: "其他",
      participants,
      account_type: "personal",
      note: strField(text, 300),
    };
  }
  if (newCategory === "article") {
    return { title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 30), summary: [strField(text, 300)] };
  }
  if (newCategory === "english") {
    return {
      title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 60),
      expressions: [{ term: strField(title, 200) || item.raw_text.split("\n")[0].slice(0, 60), translation: "", context: "", example: "" }],
    };
  }
  return { title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 20), polished_text: strField(text, 5000) || item.raw_text };
}

async function handlePatch(request, env, id) {
  const missing = dbMissing(env);
  if (missing) return missing;
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  if (!body || typeof body !== "object") return fail("请求内容格式不正确", 400);

  try {
    const item = await getItem(env, id);
    if (!item) return fail("记录不存在或已删除", 404, "not_found");

    let category = item.category;
    let data = Object.assign({}, item.data);
    let tags = item.tags;

    if (body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) return fail("分类不正确", 400);
      if (body.category !== category) {
        category = body.category;
        data = reshapeForCategory(item, category);
      }
    }

    if (body.data && typeof body.data === "object") {
      const patch = body.data;
      if (category === "expense") {
        if (patch.amount !== undefined) data.amount = parseAmount(patch.amount);
        if (patch.merchant !== undefined) data.merchant = strField(patch.merchant, 60) || data.merchant;
        if (patch.expense_category !== undefined) data.expense_category = strField(patch.expense_category, 20) || data.expense_category;
        if (patch.note !== undefined) data.note = strField(patch.note, 300);
      } else if (category === "article") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
        if (patch.summary !== undefined) {
          const s = Array.isArray(patch.summary) ? patch.summary : String(patch.summary).split("\n");
          data.summary = s.map((x) => strField(x, 300)).filter(Boolean).slice(0, 3);
        }
      } else if (category === "diary") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
        if (patch.polished_text !== undefined) data.polished_text = strField(patch.polished_text, 5000) || data.polished_text;
      } else if (category === "english") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
      }
    }

    if (category === "expense") {
      const p = body.participants !== undefined ? body.participants : body.data && body.data.participants;
      if (p !== undefined) data.participants = normalizeParticipants(p);
      data.participants = normalizeParticipants(data.participants);
      // 账本类型始终由参与人推导，保证一致
      data.account_type = accountTypeFor(data.participants);
    }

    if (body.tags !== undefined) tags = normalizeTags(body.tags);

    const now = new Date().toISOString();
    await env.DB.prepare("UPDATE items SET category = ?, data_json = ?, tags_json = ?, updated_at = ? WHERE id = ?")
      .bind(category, JSON.stringify(data), JSON.stringify(tags), now, id)
      .run();

    return json({ ok: true, item: Object.assign({}, item, { category, data, tags, updated_at: now }) });
  } catch (e) {
    return dbError(e);
  }
}

async function handleDelete(env, id) {
  const missing = dbMissing(env);
  if (missing) return missing;
  try {
    const item = await getItem(env, id);
    if (!item) return fail("记录不存在或已删除", 404, "not_found");
    await env.DB.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
    return json({ ok: true, id });
  } catch (e) {
    return dbError(e);
  }
}

/* -------------------------------- 复盘 -------------------------------- */

const RANGE_LABEL = { "7d": "近 7 天", "30d": "近 30 天", all: "全部时间" };

async function handleReview(request, env) {
  const missing = dbMissing(env);
  if (missing) return missing;
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  const range = ["7d", "30d", "all"].includes(body.range) ? body.range : "all";
  const category = CATEGORIES.includes(body.category) ? body.category : "all";
  const tag = cleanTag(body.tag);

  let items;
  try {
    items = await queryItems(env, { category, tag, range, limit: REVIEW_MAX_ITEMS });
  } catch (e) {
    return dbError(e);
  }
  if (!items.length) return fail("所选范围内没有记录", 404, "no_items");

  try {
    const result = await generateReview(env, {
      category,
      items,
      rangeLabel: RANGE_LABEL[range],
      tag: tag ? "#" + tag : "",
    });
    return json({
      ok: true,
      range,
      category,
      tag,
      item_count: items.length,
      result,
    });
  } catch (e) {
    if (e instanceof DeepSeekError) return fail(e.message, e.status, "ai_error");
    return fail("AI 复盘失败，请稍后重试", 502, "ai_error");
  }
}

/* -------------------------------- 路由 -------------------------------- */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();

    if (method === "OPTIONS" && path.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, X-App-Token",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    if (path.startsWith("/api/")) {
      const authFail = await checkAuth(request, env);
      if (authFail) return authFail;

      if (path === "/api/auth" && method === "GET") return json({ ok: true });
      if ((path === "/api/ingest" || path === "/api/analyze" || path === "/api/deepseek") && method === "POST") {
        return handleIngest(request, env);
      }
      if (path === "/api/items" && method === "GET") return handleList(request, env);
      if (path === "/api/review" && method === "POST") return handleReview(request, env);

      const m = path.match(/^\/api\/items\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === "GET") {
          const miss = dbMissing(env);
          if (miss) return miss;
          try {
            const item = await getItem(env, id);
            return item ? json({ ok: true, item }) : fail("记录不存在或已删除", 404, "not_found");
          } catch (e) {
            return dbError(e);
          }
        }
        if (method === "PATCH" || method === "PUT") return handlePatch(request, env, id);
        if (method === "DELETE") return handleDelete(env, id);
      }
      return fail("接口不存在", 404, "not_found");
    }

    if ((path === "/" || path === "/index.html") && (method === "GET" || method === "HEAD")) {
      return htmlResponse();
    }
    if (path === "/favicon.ico") return new Response(null, { status: 204 });
    if (path === "/manifest.webmanifest") {
      return new Response(
        JSON.stringify({
          name: "敲敲",
          short_name: "敲敲",
          start_url: "/",
          display: "standalone",
          background_color: "#FAF9F6",
          theme_color: "#FAF9F6",
        }),
        { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } }
      );
    }

    return new Response("页面不存在", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  },
};
