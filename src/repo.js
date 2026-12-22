// 条目仓储：D1 读写与 V2 元数据打包。旧行缺少 _knock 时按 version=1、parsed、open 读取。
import { CATEGORIES, formatMoney, normalizeSubcategory } from "./deepseek.js";
import { clipFirstLine } from "./hash.js";
import { blobToBytes } from "./image.js";
import { enrichArticleData } from "./article.js";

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
  const hasImage = !!row.has_image;
  if (row.category === "article") {
    Object.assign(data, enrichArticleData(data, row.raw_text, { hasImage }));
  }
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
    has_image: hasImage,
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
  const row = await env.DB.prepare(
    "SELECT " +
      ITEM_COLUMNS +
      ", EXISTS(SELECT 1 FROM item_images WHERE item_images.item_id = items.id) AS has_image FROM items WHERE id = ?"
  )
    .bind(id)
    .first();
  return row ? unpackRow(row) : null;
}

export async function insertItem(env, item) {
  await env.DB.prepare(
    "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      item.id,
      item.category,
      item.raw_text,
      packDataJson(item.data, metaFromItem(item)),
      JSON.stringify(item.tags || []),
      item.source,
      item.created_at,
      item.updated_at
    )
    .run();
  return item;
}

export async function updateItem(env, item) {
  await env.DB.prepare("UPDATE items SET category = ?, raw_text = ?, data_json = ?, tags_json = ?, updated_at = ? WHERE id = ?")
    .bind(item.category, item.raw_text, packDataJson(item.data, metaFromItem(item)), JSON.stringify(item.tags || []), item.updated_at, item.id)
    .run();
  return item;
}

export async function deleteItem(env, id) {
  await env.DB.prepare("DELETE FROM item_images WHERE item_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
}

export async function putItemImage(env, itemId, image) {
  if (!image || !image.bytes) return;
  await env.DB.prepare(
    "INSERT OR REPLACE INTO item_images (item_id, mime, bytes, byte_size, created_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(itemId, image.mime, image.bytes, image.byte_size || image.bytes.length, new Date().toISOString())
    .run();
}

export async function getItemImage(env, itemId) {
  const row = await env.DB.prepare("SELECT mime, bytes, byte_size FROM item_images WHERE item_id = ?")
    .bind(itemId)
    .first();
  if (!row) return null;
  const bytes = blobToBytes(row.bytes);
  if (!bytes || !bytes.length) return null;
  return { mime: row.mime || "image/jpeg", bytes, byte_size: row.byte_size || bytes.length };
}

export async function copyItemImage(env, fromId, toId) {
  const image = await getItemImage(env, fromId);
  if (!image) return false;
  await putItemImage(env, toId, image);
  return true;
}

export async function queryItems(env, { category, tag, q, range, status, subcategory, limit }) {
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
    ", EXISTS(SELECT 1 FROM item_images WHERE item_images.item_id = items.id) AS has_image FROM items" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY created_at DESC LIMIT ?";
  const cap = Math.min(Math.max(limit || 500, 1), 1000);
  binds.push(1000);
  const res = await env.DB.prepare(sql)
    .bind(...binds)
    .all();
  let items = (res.results || []).map(unpackRow);
  if (status && status !== "all") items = items.filter((it) => it.status === status);
  if (subcategory && subcategory !== "all") items = items.filter((it) => it.subcategory === subcategory);
  return items.slice(0, cap);
}

export async function listRecentItems(env, sinceIso, limit = 80) {
  const res = await env.DB.prepare(
    "SELECT " +
      ITEM_COLUMNS +
      ", EXISTS(SELECT 1 FROM item_images WHERE item_images.item_id = items.id) AS has_image FROM items WHERE created_at >= ? ORDER BY created_at DESC LIMIT ?"
  )
    .bind(sinceIso, limit)
    .all();
  return (res.results || []).map(unpackRow);
}

export async function listTags(env) {
  const tagRows = await env.DB.prepare(
    "SELECT json_each.value AS tag, COUNT(*) AS n FROM items, json_each(items.tags_json) GROUP BY json_each.value ORDER BY n DESC, tag ASC LIMIT 100"
  ).all();
  return (tagRows.results || []).map((r) => ({ tag: r.tag, count: r.n }));
}

export async function pingDb(env) {
  await env.DB.prepare("SELECT 1 AS ok").first();
  return true;
}
