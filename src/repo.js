// 条目仓储：D1 读写与 V2 元数据打包。旧行缺少 _knock 时按 version=1、parsed、open 读取。
import { CATEGORIES, formatMoney, normalizeSubcategory } from "./deepseek.js";
import { clipFirstLine } from "./hash.js";
import { runReadBatch, runWriteBatch, tenantId } from "./schema.js";

export const META_KEY = "_knock";
const ITEM_COLUMNS = "id, category, raw_text, data_json, tags_json, source, created_at, updated_at";

export function safeParse(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch (_) {
    return fallback;
  }
}

export function itemTitle(category, data, rawText) {
  const d = data || {};
  if (category === "expense") {
    const merchant = d.merchant || "未命名商户";
    const sub = d.subcategory || d.expense_category || "";
    return merchant + " · " + formatMoney(d.amount) + (sub ? " · " + sub : "");
  }
  if (d.title) return String(d.title);
  return clipFirstLine(rawText, 30);
}

export function unpackRow(row) {
  const rawData = safeParse(row.data_json, {});
  const dataObj = rawData && typeof rawData === "object" && !Array.isArray(rawData) ? rawData : {};
  const meta = dataObj[META_KEY] && typeof dataObj[META_KEY] === "object" ? dataObj[META_KEY] : {};
  const data = Object.assign({}, dataObj);
  delete data[META_KEY];
  const versionNum = Number(meta.version);
  const version = Number.isInteger(versionNum) && versionNum >= 1 ? versionNum : 1;
  const parseStatus = meta.parse_status === "pending_reparse" || meta.parse_status === "fallback" ? meta.parse_status : "parsed";
  const status = meta.status === "done" ? "done" : "open";
  const subcategory = normalizeSubcategory(row.category, data.subcategory || data.expense_category, row.raw_text);
  data.subcategory = subcategory;
  if (row.category === "expense") data.expense_category = subcategory;
  const tagsRaw = safeParse(row.tags_json, []);
  const tags = Array.isArray(tagsRaw) ? tagsRaw : [];
  return {
    id: row.id,
    category: row.category,
    raw_text: row.raw_text,
    data,
    tags,
    subcategory,
    source: row.source,
    created_at: row.created_at,
    updated_at: row.updated_at,
    version,
    parse_status: parseStatus,
    content_hash: meta.content_hash || "",
    idempotency_key: meta.idempotency_key || "",
    status,
    due_at: meta.due_at || null,
    title: itemTitle(row.category, data, row.raw_text),
  };
}

export function packDataJson(data, meta) {
  const clean = Object.assign({}, data || {});
  delete clean[META_KEY];
  clean[META_KEY] = {
    version: meta.version || 1,
    parse_status: meta.parse_status || "parsed",
    content_hash: meta.content_hash || "",
    idempotency_key: meta.idempotency_key || "",
    status: meta.status === "done" ? "done" : "open",
    due_at: meta.due_at || null,
  };
  return JSON.stringify(clean);
}

export function metaFromItem(item) {
  return {
    version: item.version || 1,
    parse_status: item.parse_status || "parsed",
    content_hash: item.content_hash || "",
    idempotency_key: item.idempotency_key || "",
    status: item.status === "done" ? "done" : "open",
    due_at: item.due_at || null,
  };
}

function rangeStart(range) {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 0;
  if (!days) return null;
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
}

function cleanTag(tag) {
  return String(tag || "")
    .trim()
    .replace(/^[#＃]+/, "")
    .slice(0, 40);
}

export async function getItem(env, id) {
  const row = await env.DB.prepare("SELECT " + ITEM_COLUMNS + " FROM items WHERE id = ? AND owner_id = ?")
    .bind(id, tenantId(env))
    .first();
  return row ? unpackRow(row) : null;
}

export function prepareInsertItem(env, item) {
  return env.DB.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    item.id,
    item.category,
    item.raw_text,
    packDataJson(item.data, metaFromItem(item)),
    JSON.stringify(item.tags || []),
    item.source,
    item.created_at,
    item.updated_at,
    tenantId(env)
  );
}

export async function insertItem(env, item) {
  await prepareInsertItem(env, item).run();
  return item;
}

export async function insertItems(env, items) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!list.length) return [];
  if (list.length === 1) {
    await insertItem(env, list[0]);
    return list;
  }
  await runWriteBatch(
    env,
    list.map((it) => prepareInsertItem(env, it))
  );
  return list;
}

export function prepareUpdateItem(env, item) {
  return env.DB.prepare(
    "UPDATE items SET category = ?, raw_text = ?, data_json = ?, tags_json = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
  ).bind(
    item.category,
    item.raw_text,
    packDataJson(item.data, metaFromItem(item)),
    JSON.stringify(item.tags || []),
    item.updated_at,
    item.id,
    tenantId(env)
  );
}

export async function updateItem(env, item) {
  await prepareUpdateItem(env, item).run();
  return item;
}

// 原子版本乐观锁更新：在 SQL 层校验 _knock.version（旧行缺省按 1 计），避免并发 PATCH 覆盖。
export async function updateItemIfVersion(env, item, expectedVersion) {
  const res = await env.DB.prepare(
    "UPDATE items SET category = ?, raw_text = ?, data_json = ?, tags_json = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND CASE WHEN json_valid(data_json) AND CAST(json_extract(data_json, '$._knock.version') AS INTEGER) >= 1 THEN CAST(json_extract(data_json, '$._knock.version') AS INTEGER) ELSE 1 END = ?"
  )
    .bind(
      item.category,
      item.raw_text,
      packDataJson(item.data, metaFromItem(item)),
      JSON.stringify(item.tags || []),
      item.updated_at,
      item.id,
      tenantId(env),
      expectedVersion
    )
    .run();
  return Boolean(res && res.meta && res.meta.changes > 0);
}

export function prepareDeleteItem(env, id) {
  return env.DB.prepare("DELETE FROM items WHERE id = ? AND owner_id = ?").bind(id, tenantId(env));
}

export async function deleteItem(env, id) {
  await prepareDeleteItem(env, id).run();
}

export function prepareQueryItems(env, { category, tag, q, range, status, subcategory, limit }) {
  const where = ["owner_id = ?"];
  const binds = [tenantId(env)];
  if (category && category !== "all" && CATEGORIES.includes(category)) {
    where.push("category = ?");
    binds.push(category);
  }
  const t = cleanTag(tag);
  if (t) {
    where.push("EXISTS (SELECT 1 FROM json_each(items.tags_json) WHERE lower(json_each.value) = lower(?))");
    binds.push(t);
  }
  const kw = String(q || "")
    .trim()
    .slice(0, 60);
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
    "SELECT " +
    ITEM_COLUMNS +
    " FROM items" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY created_at DESC LIMIT ?";
  const cap = Math.min(Math.max(limit || 500, 1), 1000);
  const needsPostFilter = Boolean((status && status !== "all") || (subcategory && subcategory !== "all"));
  binds.push(needsPostFilter ? 1000 : cap);
  return {
    stmt: env.DB.prepare(sql).bind(...binds),
    cap,
    status,
    subcategory,
  };
}

function finalizeQueriedItems(rows, { cap, status, subcategory }) {
  let items = (rows || []).map(unpackRow);
  if (status && status !== "all") items = items.filter((it) => it.status === status);
  if (subcategory && subcategory !== "all") items = items.filter((it) => it.subcategory === subcategory);
  return items.slice(0, cap);
}

export function prepareListTags(env) {
  return env.DB.prepare(
    "SELECT json_each.value AS tag, COUNT(*) AS n FROM items, json_each(items.tags_json) WHERE items.owner_id = ? GROUP BY json_each.value ORDER BY n DESC, tag ASC LIMIT 100"
  ).bind(tenantId(env));
}

export async function queryItems(env, query) {
  const spec = prepareQueryItems(env, query);
  const res = await spec.stmt.all();
  return finalizeQueriedItems(res.results, spec);
}

export async function queryItemsWithTags(env, query) {
  const spec = prepareQueryItems(env, query);
  const [itemsRes, tagsRes] = await runReadBatch(env, [spec.stmt, prepareListTags(env)]);
  const items = finalizeQueriedItems(itemsRes && itemsRes.results, spec);
  const tags = ((tagsRes && tagsRes.results) || []).map((r) => ({ tag: r.tag, count: r.n }));
  return { items, tags };
}

export async function listRecentItems(env, sinceIso, limit = 80) {
  const res = await env.DB.prepare("SELECT " + ITEM_COLUMNS + " FROM items WHERE owner_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT ?")
    .bind(tenantId(env), sinceIso, limit)
    .all();
  return (res.results || []).map(unpackRow);
}

export async function listTags(env) {
  const tagRows = await prepareListTags(env).all();
  return (tagRows.results || []).map((r) => ({ tag: r.tag, count: r.n }));
}

export async function pingDb(env) {
  await env.DB.prepare("SELECT 1 AS ok").first();
  return true;
}
