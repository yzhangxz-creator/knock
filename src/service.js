// 条目服务：归档、去重、乐观锁更新、重新解析、列表与导出。
import {
  CATEGORIES,
  accountTypeFor,
  buildNotification,
  normalizeParticipants,
  normalizeTags,
  normalizeSubcategory,
  parseAmount,
  subcategoriesFor,
} from "./deepseek.js";
import { contentHash, clipFirstLine } from "./hash.js";
import { createParser, fallbackStructured, DeepSeekError } from "./parser.js";
import {
  deleteItem,
  getItem,
  insertItem,
  itemTitle,
  listRecentItems,
  listTags,
  queryItems,
  updateItem,
} from "./repo.js";
import { strField, validateIngestBody, validatePatchBody, parseExpectedVersion } from "./validate.js";
import { itemsToMarkdown } from "./markdown.js";

const DEDUP_WINDOW_MS = 60000;
const REVIEW_MAX_ITEMS = 300;
const RANGE_LABEL = { "7d": "近 7 天", "30d": "近 30 天", all: "全部时间" };

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function computeTotals(items) {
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

function reshapeForCategory(item, newCategory) {
  const d = item.data || {};
  const title = d.title || d.merchant || "";
  const text = d.polished_text || (Array.isArray(d.summary) ? d.summary.join("\n") : "") || d.note || item.raw_text;
  if (newCategory === "expense") {
    const participants = "仅自己";
    return {
      amount: parseAmount(d.amount),
      merchant: strField(d.merchant || title, 60) || "未命名商户",
      subcategory: "其他",
      expense_category: "其他",
      participants,
      account_type: "personal",
      note: strField(text, 300),
    };
  }
  if (newCategory === "article") {
    return { title: strField(title, 80) || clipFirstLine(item.raw_text, 30), subcategory: "其他", summary: [strField(text, 300)] };
  }
  if (newCategory === "english") {
    return {
      title: strField(title, 80) || clipFirstLine(item.raw_text, 60),
      subcategory: "学习成长",
      expressions: [{ term: strField(title, 200) || clipFirstLine(item.raw_text, 60), translation: "", context: "", example: "" }],
    };
  }
  return {
    title: strField(title, 80) || clipFirstLine(item.raw_text, 20),
    subcategory: normalizeSubcategory("diary", d.subcategory, item.raw_text),
    polished_text: strField(text, 5000) || item.raw_text,
  };
}

function applyTitle(item, title) {
  const t = strField(title, 80);
  if (!t) return;
  if (item.category === "expense") item.data.merchant = t.slice(0, 60);
  else item.data.title = t;
}

async function findDuplicate(env, { hash, idempotencyKey }) {
  const since = new Date(Date.now() - DEDUP_WINDOW_MS).toISOString();
  const recent = await listRecentItems(env, since, 80);
  if (idempotencyKey) {
    const byKey = recent.find((it) => it.idempotency_key && it.idempotency_key === idempotencyKey);
    if (byKey) return byKey;
  }
  if (hash) {
    const byHash = recent.find((it) => it.content_hash && it.content_hash === hash);
    if (byHash) return byHash;
    // 旧行没有 content_hash：用规范化原文现场比对，避免升级后 60 秒窗口失效
    for (const it of recent) {
      if (!it.content_hash) {
        const h = await contentHash(it.raw_text);
        if (h === hash) return it;
      }
    }
  }
  return null;
}

export async function ingestItem(env, request, body) {
  const { text, source } = validateIngestBody(body);
  const hash = await contentHash(text);
  const idempotencyKey = String((request.headers.get("Idempotency-Key") || body.idempotency_key || "")).trim().slice(0, 120);

  const dup = await findDuplicate(env, { hash, idempotencyKey });
  if (dup) {
    return {
      item: dup,
      notification: buildNotification(dup.category, dup.data),
      deduplicated: true,
    };
  }

  const parser = createParser(env);
  let parsed;
  let parseStatus = "parsed";
  try {
    parsed = await parser.parse(text);
  } catch (_) {
    parsed = fallbackStructured(text);
    parseStatus = "pending_reparse";
  }

  const now = new Date().toISOString();
  const item = {
    id: crypto.randomUUID(),
    category: parsed.category,
    raw_text: text,
    data: parsed.data,
    tags: parsed.tags || [],
    source,
    created_at: now,
    updated_at: now,
    version: 1,
    parse_status: parseStatus,
    content_hash: hash,
    idempotency_key: idempotencyKey,
    status: "open",
    due_at: null,
  };
  item.title = itemTitle(item.category, item.data, item.raw_text);
  item.subcategory = (item.data && item.data.subcategory) || "";
  await insertItem(env, item);
  const notification =
    parseStatus === "parsed"
      ? buildNotification(item.category, item.data)
      : "✅ 已保存原文，待重新解析 · " + clipFirstLine(text, 24);
  return { item, notification, deduplicated: false };
}

export async function listItems(env, query) {
  const items = await queryItems(env, query);
  const tags = await listTags(env);
  return { items, totals: computeTotals(items), tags };
}

export async function patchItem(env, id, body, request) {
  validatePatchBody(body);
  const item = await getItem(env, id);
  if (!item) {
    const err = new Error("记录不存在或已删除");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }

  const expected = parseExpectedVersion(body, request);
  if (expected != null && expected !== item.version) {
    const err = new Error("记录已被更新，请刷新后重试");
    err.status = 409;
    err.code = "conflict";
    err.item = item;
    throw err;
  }

  let category = item.category;
  let data = Object.assign({}, item.data);
  let tags = item.tags;
  let rawText = item.raw_text;
  let status = item.status;
  let dueAt = item.due_at;

  if (body.category !== undefined && body.category !== category) {
    category = body.category;
    data = reshapeForCategory(item, category);
  }

  if (body.data && typeof body.data === "object") {
    const patch = body.data;
    if (category === "expense") {
      if (patch.amount !== undefined) data.amount = parseAmount(patch.amount);
      if (patch.merchant !== undefined) data.merchant = strField(patch.merchant, 60) || data.merchant;
      if (patch.expense_category !== undefined) {
        data.subcategory = normalizeSubcategory("expense", patch.expense_category, rawText);
        data.expense_category = data.subcategory;
      }
      if (patch.subcategory !== undefined) {
        data.subcategory = normalizeSubcategory("expense", patch.subcategory, rawText);
        data.expense_category = data.subcategory;
      }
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
    data.account_type = accountTypeFor(data.participants);
  }

  if (body.tags !== undefined) tags = normalizeTags(body.tags);
  if (body.subcategory !== undefined || (body.data && body.data.subcategory !== undefined && category !== "expense")) {
    const rawSub = body.subcategory !== undefined ? body.subcategory : body.data.subcategory;
    const allowed = subcategoriesFor(category, rawText);
    const nextSub = String(rawSub || "").trim();
    if (!allowed.includes(nextSub)) {
      const err = new Error("二级分类不正确");
      err.status = 400;
      err.code = "invalid_subcategory";
      throw err;
    }
    data.subcategory = nextSub;
    if (category === "expense") data.expense_category = nextSub;
  } else if (!data.subcategory) {
    data.subcategory = normalizeSubcategory(category, data.expense_category, rawText);
    if (category === "expense") data.expense_category = data.subcategory;
  }
  if (body.title !== undefined) applyTitle({ category, data }, body.title);
  if (body.raw_text !== undefined) rawText = String(body.raw_text).trim();
  if (body.status !== undefined) status = body.status;
  if (body.due_at !== undefined) dueAt = body.due_at ? new Date(body.due_at).toISOString() : null;
  if (body.notes !== undefined && body.raw_text === undefined) rawText = String(body.notes).trim() || rawText;

  const now = new Date().toISOString();
  const next = Object.assign({}, item, {
    category,
    data,
    tags,
    raw_text: rawText,
    status,
    due_at: dueAt,
    updated_at: now,
    version: item.version + 1,
    content_hash: await contentHash(rawText),
    title: itemTitle(category, data, rawText),
    subcategory: data.subcategory,
  });
  await updateItem(env, next);
  return next;
}

export async function reparseItem(env, id) {
  const item = await getItem(env, id);
  if (!item) {
    const err = new Error("记录不存在或已删除");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  const parser = createParser(env);
  let parsed;
  try {
    parsed = await parser.parse(item.raw_text);
  } catch (e) {
    const err = new Error(e instanceof DeepSeekError ? e.message : "AI 解析失败，请稍后重试");
    err.status = e instanceof DeepSeekError ? e.status : 502;
    err.code = "ai_error";
    throw err;
  }
  const now = new Date().toISOString();
  const next = Object.assign({}, item, {
    category: parsed.category,
    data: parsed.data,
    tags: parsed.tags || [],
    parse_status: "parsed",
    updated_at: now,
    version: item.version + 1,
    title: itemTitle(parsed.category, parsed.data, item.raw_text),
  });
  await updateItem(env, next);
  return next;
}

export async function removeItem(env, id) {
  const item = await getItem(env, id);
  if (!item) {
    const err = new Error("记录不存在或已删除");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  await deleteItem(env, id);
  return id;
}

export async function exportMarkdown(env, query) {
  const items = await queryItems(env, Object.assign({}, query, { limit: query.limit || 1000 }));
  return itemsToMarkdown(items);
}

export async function reviewItems(env, body) {
  const range = ["7d", "30d", "all"].includes(body.range) ? body.range : "all";
  const category = CATEGORIES.includes(body.category) ? body.category : "all";
  const tag = String(body.tag || "")
    .trim()
    .replace(/^[#＃]+/, "")
    .slice(0, 40);
  const items = await queryItems(env, { category, tag, range, status: "all", limit: REVIEW_MAX_ITEMS });
  if (!items.length) {
    const err = new Error("所选范围内没有记录");
    err.status = 404;
    err.code = "no_items";
    throw err;
  }
  const parser = createParser(env);
  try {
    const result = await parser.review({
      category,
      items,
      rangeLabel: RANGE_LABEL[range],
      tag: tag ? "#" + tag : "",
    });
    return { range, category, tag, item_count: items.length, result };
  } catch (e) {
    const err = new Error(e instanceof DeepSeekError ? e.message : "AI 复盘失败，请稍后重试");
    err.status = e instanceof DeepSeekError ? e.status : 502;
    err.code = "ai_error";
    throw err;
  }
}

