// 条目服务：归档、去重、乐观锁更新、重新解析、列表与导出。
import {
  CATEGORIES,
  accountTypeFor,
  buildBatchNotification,
  buildNotification,
  normalizeParticipants,
  normalizeTags,
  normalizeSubcategory,
  parseAmount,
  subcategoriesFor,
} from "./deepseek.js";
import { contentHash, clipFirstLine } from "./hash.js";
import { createParser, fallbackRecords, DeepSeekError } from "./parser.js";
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
import { attachExpenseToProject, attachIngestedItems, deleteTripExpenseByItem, getActiveProjectId } from "./trips.js";
import { beijingDayKey, yuanToCents } from "./split.js";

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

function sortByCreated(items) {
  return items.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
}

function sourceTextOf(item) {
  return (item && item.data && item.data.source_text) || (item && item.raw_text) || "";
}

async function itemContentHash(item) {
  if (item && item.content_hash) return item.content_hash;
  return contentHash(sourceTextOf(item));
}

async function findDuplicateItems(env, { hash, idempotencyKey }) {
  const since = new Date(Date.now() - DEDUP_WINDOW_MS).toISOString();
  const recent = await listRecentItems(env, since, 80);
  if (idempotencyKey) {
    const byKey = recent.filter((it) => it.idempotency_key && it.idempotency_key === idempotencyKey);
    if (byKey.length) return sortByCreated(byKey);
  }
  if (hash) {
    const byHash = [];
    for (const it of recent) {
      const h = await itemContentHash(it);
      if (h === hash) byHash.push(it);
    }
    if (byHash.length) return sortByCreated(byHash);
  }
  return [];
}

function stampIso(baseMs, offset) {
  return new Date(baseMs + offset).toISOString();
}

function materializeRecord(parsed, { text, source, hash, idempotencyKey, parseStatus, createdAt }) {
  const portion = String((parsed && parsed.raw_text) || "").trim();
  const rawText = portion || text;
  const data = Object.assign({}, parsed.data || {});
  if (rawText !== text) data.source_text = text;
  else if (data.source_text && data.source_text === rawText) delete data.source_text;
  const item = {
    id: crypto.randomUUID(),
    category: parsed.category,
    raw_text: rawText,
    data,
    tags: parsed.tags || [],
    source,
    created_at: createdAt,
    updated_at: createdAt,
    version: 1,
    parse_status: parseStatus,
    content_hash: hash,
    idempotency_key: idempotencyKey,
    status: "open",
    due_at: data.occurred_at || null,
    title: "",
    subcategory: data.subcategory || "",
  };
  item.title = itemTitle(item.category, item.data, item.raw_text);
  return item;
}

export async function ingestItem(env, request, body) {
  const { text, source } = validateIngestBody(body);
  const hash = await contentHash(text);
  const idempotencyKey = String((request.headers.get("Idempotency-Key") || body.idempotency_key || "")).trim().slice(0, 120);

  const dups = await findDuplicateItems(env, { hash, idempotencyKey });
  if (dups.length) {
    return {
      item: dups[0],
      items: dups,
      notification: dups.length > 1 ? buildBatchNotification(dups) : buildNotification(dups[0].category, dups[0].data),
      deduplicated: true,
    };
  }

  const parser = createParser(env);
  let records;
  let parseStatus = "parsed";
  try {
    records = await parser.parse(text);
    if (!Array.isArray(records)) records = [records];
  } catch (_) {
    const fallback = fallbackRecords(text);
    records = fallback.records;
    parseStatus = fallback.parseStatus;
  }
  if (!records.length) {
    const fallback = fallbackRecords(text);
    records = fallback.records;
    parseStatus = fallback.parseStatus;
  }

  const baseMs = Date.now();
  const items = [];
  for (let i = 0; i < records.length; i++) {
    const item = materializeRecord(records[i], {
      text,
      source,
      hash,
      idempotencyKey,
      parseStatus,
      createdAt: stampIso(baseMs, i),
    });
    await insertItem(env, item);
    items.push(item);
  }
  await attachIngestedItems(env, items);
  const notification =
    parseStatus === "parsed"
      ? buildBatchNotification(items)
      : "✅ 已保存原文，待重新解析 · " + clipFirstLine(text, 24);
  return { item: items[0], items, notification, deduplicated: false };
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
      if (patch.amount !== undefined) {
        data.amount = parseAmount(patch.amount);
        data.amount_cents = yuanToCents(data.amount);
      }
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
  if (body.raw_text !== undefined) {
    const incoming = String(body.raw_text).trim();
    const sourceText = data.source_text ? String(data.source_text).trim() : "";
    if (!(sourceText && incoming === sourceText)) rawText = incoming;
  }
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
    content_hash: await contentHash(data.source_text || rawText),
    title: itemTitle(category, data, rawText),
    subcategory: data.subcategory,
  });
  await updateItem(env, next);
  const projectId = (next.data && next.data.project_id) || (await getActiveProjectId(env));
  if (next.category === "expense" && projectId) {
    await attachExpenseToProject(env, next, projectId);
  }
  return next;
}

async function listHashSiblings(env, item) {
  const hash = await itemContentHash(item);
  const source = sourceTextOf(item);
  const all = await queryItems(env, { status: "all", limit: 1000 });
  const siblings = [];
  for (const it of all) {
    const h = await itemContentHash(it);
    if (h && h === hash) siblings.push(it);
    else if (source && sourceTextOf(it) === source) siblings.push(it);
  }
  const uniq = [];
  const seen = new Set();
  for (const it of sortByCreated(siblings)) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    uniq.push(it);
  }
  return uniq.length ? uniq : [item];
}

function applyParsedToItem(item, parsed, sourceText, now) {
  const portion = String((parsed && parsed.raw_text) || "").trim();
  const rawText = portion || sourceText || item.raw_text;
  const data = Object.assign({}, parsed.data || {});
  if (rawText !== sourceText) data.source_text = sourceText;
  const next = Object.assign({}, item, {
    category: parsed.category,
    raw_text: rawText,
    data,
    tags: parsed.tags || [],
    parse_status: "parsed",
    updated_at: now,
    version: item.version + 1,
    content_hash: item.content_hash,
    due_at: data.occurred_at || item.due_at || null,
    title: itemTitle(parsed.category, data, rawText),
    subcategory: data.subcategory || "",
  });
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
  const sourceText = sourceTextOf(item);
  const parser = createParser(env);
  let records;
  try {
    records = await parser.parse(sourceText);
    if (!Array.isArray(records)) records = [records];
  } catch (e) {
    const err = new Error(e instanceof DeepSeekError ? e.message : "AI 解析失败，请稍后重试");
    err.status = e instanceof DeepSeekError ? e.status : 502;
    err.code = "ai_error";
    throw err;
  }
  if (!records.length) {
    const err = new Error("AI 解析失败，请稍后重试");
    err.status = 502;
    err.code = "ai_error";
    throw err;
  }

  const now = new Date().toISOString();
  const hash = item.content_hash || (await contentHash(sourceText));
  if (records.length === 1) {
    const next = applyParsedToItem(item, records[0], sourceText, now);
    next.content_hash = hash;
    await updateItem(env, next);
    await attachIngestedItems(env, [next]);
    return { item: next, items: [next], notification: buildNotification(next.category, next.data) };
  }

  const siblings = await listHashSiblings(env, item);
  const used = new Set();
  const saved = [];
  const baseMs = Date.now();

  for (let i = 0; i < records.length; i++) {
    const parsed = records[i];
    let target = siblings.find((s) => !used.has(s.id) && s.id === item.id && i === 0);
    if (!target) {
      target = siblings.find((s) => {
        if (used.has(s.id)) return false;
        const merchant = s.data && s.data.merchant;
        const amount = s.data && s.data.amount;
        return (
          s.category === "expense" &&
          parsed.category === "expense" &&
          ((merchant && parsed.data && merchant === parsed.data.merchant) ||
            (amount != null && parsed.data && Math.abs(parseAmount(amount) - parseAmount(parsed.data.amount)) < 0.001))
        );
      });
    }
    if (!target && i < siblings.length && !used.has(siblings[i].id)) target = siblings[i];

    if (target) {
      used.add(target.id);
      const next = applyParsedToItem(target, parsed, sourceText, now);
      next.content_hash = hash;
      await updateItem(env, next);
      saved.push(next);
    } else {
      const created = materializeRecord(parsed, {
        text: sourceText,
        source: item.source,
        hash,
        idempotencyKey: item.idempotency_key || "",
        parseStatus: "parsed",
        createdAt: stampIso(baseMs, i),
      });
      await insertItem(env, created);
      saved.push(created);
    }
  }

  const current = saved.find((it) => it.id === item.id) || saved[0];
  await attachIngestedItems(env, saved);
  return {
    item: current,
    items: saved,
    notification: buildBatchNotification(saved),
  };
}

export async function removeItem(env, id) {
  const item = await getItem(env, id);
  if (!item) {
    const err = new Error("记录不存在或已删除");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  await deleteTripExpenseByItem(env, id);
  await deleteItem(env, id);
  return id;
}

export async function exportMarkdown(env, query) {
  const items = await queryItems(env, Object.assign({}, query, { limit: query.limit || 1000 }));
  return itemsToMarkdown(items);
}

function reviewPad2(n) {
  return String(n).padStart(2, "0");
}

function reviewBeijingYmd(now = new Date()) {
  const bj = new Date(now.getTime() + 8 * 3600 * 1000);
  return { y: bj.getUTCFullYear(), m: bj.getUTCMonth() + 1, d: bj.getUTCDate() };
}

function reviewYmdOrNull(y, m, d) {
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
  return year + "-" + reviewPad2(month) + "-" + reviewPad2(day);
}

function reviewShiftYmd(parts, delta) {
  const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + delta));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function orderedRange(from, to) {
  if (!from || !to) return null;
  return from <= to ? { from, to } : { from: to, to: from };
}

// 只在提问里写出可核对的日期时换算；换算不出来就返回 null，沿用用户选的范围。
export function parseReviewDateRange(prompt, now = new Date()) {
  const text = String(prompt || "").trim();
  if (!text) return null;
  const today = reviewBeijingYmd(now);

  const isoRange = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s*[到至~\-—]\s*(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoRange) {
    return orderedRange(
      reviewYmdOrNull(isoRange[1], isoRange[2], isoRange[3]),
      reviewYmdOrNull(isoRange[4], isoRange[5], isoRange[6])
    );
  }

  const cnFullRange = text.match(
    /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*[到至~\-—]\s*(?:(\d{4})\s*年\s*)?(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号]/
  );
  if (cnFullRange) {
    const y2 = cnFullRange[4] || cnFullRange[1];
    const m2 = cnFullRange[5] || cnFullRange[2];
    return orderedRange(
      reviewYmdOrNull(cnFullRange[1], cnFullRange[2], cnFullRange[3]),
      reviewYmdOrNull(y2, m2, cnFullRange[6])
    );
  }

  const mdRange = text.match(
    /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*[到至~\-—]\s*(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号]/
  );
  if (mdRange) {
    const m2 = mdRange[3] || mdRange[1];
    return orderedRange(reviewYmdOrNull(today.y, mdRange[1], mdRange[2]), reviewYmdOrNull(today.y, m2, mdRange[4]));
  }

  const dayRange = text.match(/(\d{1,2})\s*[号日]\s*[到至~\-—]\s*(\d{1,2})\s*[号日]/);
  if (dayRange) {
    return orderedRange(reviewYmdOrNull(today.y, today.m, dayRange[1]), reviewYmdOrNull(today.y, today.m, dayRange[2]));
  }

  const isoDay = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoDay) {
    const day = reviewYmdOrNull(isoDay[1], isoDay[2], isoDay[3]);
    return day ? { from: day, to: day } : null;
  }

  const cnDay = text.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (cnDay) {
    const day = reviewYmdOrNull(cnDay[1], cnDay[2], cnDay[3]);
    return day ? { from: day, to: day } : null;
  }

  const mdDay = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (mdDay) {
    const day = reviewYmdOrNull(today.y, mdDay[1], mdDay[2]);
    return day ? { from: day, to: day } : null;
  }

  const dDay = text.match(/(\d{1,2})\s*[号日]/);
  if (dDay) {
    const day = reviewYmdOrNull(today.y, today.m, dDay[1]);
    return day ? { from: day, to: day } : null;
  }

  if (/今天|今日/.test(text) && !/\d/.test(text)) {
    const day = reviewYmdOrNull(today.y, today.m, today.d);
    return day ? { from: day, to: day } : null;
  }
  if (/昨天|昨日/.test(text) && !/\d/.test(text)) {
    const prev = reviewShiftYmd(today, -1);
    const day = reviewYmdOrNull(prev.y, prev.m, prev.d);
    return day ? { from: day, to: day } : null;
  }
  if (/前天/.test(text) && !/\d/.test(text)) {
    const prev = reviewShiftYmd(today, -2);
    const day = reviewYmdOrNull(prev.y, prev.m, prev.d);
    return day ? { from: day, to: day } : null;
  }
  return null;
}

function reviewItemTime(item) {
  if (item && item.category === "expense") {
    return (item.data && item.data.occurred_at) || item.created_at || "";
  }
  return (item && item.created_at) || "";
}

function inPresetRange(iso, range) {
  if (!range || range === "all") return true;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 0;
  if (!days) return true;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return t >= Date.now() - days * 24 * 3600 * 1000;
}

function inDayRange(iso, from, to) {
  const day = beijingDayKey(iso);
  return !!(day && day >= from && day <= to);
}

function filterReviewItems(items, { range, custom }) {
  return (items || []).filter((item) => {
    const when = reviewItemTime(item);
    if (custom) return inDayRange(when, custom.from, custom.to);
    return inPresetRange(when, range);
  });
}

export async function reviewItems(env, body) {
  const range = ["7d", "30d", "all"].includes(body.range) ? body.range : "all";
  const category = CATEGORIES.includes(body.category) ? body.category : "all";
  const tag = String(body.tag || "")
    .trim()
    .replace(/^[#＃]+/, "")
    .slice(0, 40);
  // 用户提问只作为问题内容；分类、标签仍由请求字段决定。提问里写明日期时才改用该日期范围。
  const prompt = String(body.prompt || "")
    .trim()
    .slice(0, 500);
  const custom = parseReviewDateRange(prompt);
  const needsOccurred = category === "expense" || category === "all" || !!custom;
  const fetched = await queryItems(env, {
    category,
    tag,
    range: needsOccurred ? "all" : range,
    status: "all",
    limit: 1000,
  });
  const items = filterReviewItems(fetched, { range, custom }).slice(0, REVIEW_MAX_ITEMS);
  if (!items.length) {
    const err = new Error("所选范围内没有记录");
    err.status = 404;
    err.code = "no_items";
    throw err;
  }
  const rangeLabel = custom
    ? custom.from === custom.to
      ? custom.from
      : custom.from + " 至 " + custom.to
    : RANGE_LABEL[range];
  const parser = createParser(env);
  try {
    const result = await parser.review({
      category,
      items,
      rangeLabel,
      tag: tag ? "#" + tag : "",
      prompt,
    });
    return { range: custom ? "custom" : range, category, tag, item_count: items.length, result, date_range: custom || null };
  } catch (e) {
    const err = new Error(e instanceof DeepSeekError ? e.message : "AI 复盘失败，请稍后重试");
    err.status = e instanceof DeepSeekError ? e.status : 502;
    err.code = "ai_error";
    throw err;
  }
}

