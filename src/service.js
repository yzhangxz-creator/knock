// 条目服务：归档、去重、乐观锁更新、重新解析、列表与导出。
import {
  CATEGORIES,
  accountTypeFor,
  buildBatchNotification,
  buildNotification,
  buildVoiceNotification,
  isVoiceSource,
  normalizeParticipants,
  normalizeTags,
  normalizeSubcategory,
  parseAmount,
  subcategoriesFor,
} from "./deepseek.js";
import { cleanIngestText, sanitizeHttpUrl } from "./clean.js";
import { contentHash, clipFirstLine } from "./hash.js";
import { httpError } from "./http.js";
import { createParser, fallbackRecords, DeepSeekError } from "./parser.js";
import {
  getItem,
  insertItems,
  itemTitle,
  listRecentItems,
  prepareDeleteItemWithSearch,
  prepareInsertItemWithSearch,
  prepareUpdateItemWithSearch,
  queryItems,
  queryItemsWithTags,
  updateItem,
  updateItemIfVersion,
} from "./repo.js";
import { runWriteBatch } from "./schema.js";
import { strField, validateIngestBody, validatePatchBody, parseExpectedVersion } from "./validate.js";
import { itemsToMarkdown } from "./markdown.js";
import {
  attachExpenseToProject,
  attachIngestedItems,
  buildTripConfirmPayload,
  getActiveProjectId,
  prepareDeleteTripExpenseByItem,
} from "./trips.js";
import { beijingDayKey, beijingParts, formatYmd, parseBeijingTimeMs, shiftYmd, yuanToCents } from "./split.js";

const DEDUP_WINDOW_MS = 60000;
const REVIEW_MAX_ITEMS = 300;
const RANGE_LABEL = { "7d": "近 7 天", "30d": "近 30 天", all: "全部时间" };

export function computeTotals(items) {
  let totalCents = 0;
  let personalCents = 0;
  let teamCents = 0;
  let count = 0;
  for (const it of items) {
    if (it.category !== "expense") continue;
    const cents = yuanToCents(parseAmount(it.data && it.data.amount));
    totalCents += cents;
    if (it.data && it.data.account_type === "team") teamCents += cents;
    else personalCents += cents;
    count++;
  }
  return { total: totalCents / 100, personal: personalCents / 100, team: teamCents / 100, count };
}

const VOICE_DATA_FIELDS = ["capture_id", "voice_source", "captured_at"];

// 改分类或重新解析时保留口述关联字段，避免日记与拆出的记账失联。
function carryVoiceFields(from, data) {
  const src = (from && from.data) || {};
  for (const k of VOICE_DATA_FIELDS) {
    if (src[k] && data[k] === undefined) data[k] = src[k];
  }
  return data;
}

function reshapeForCategory(item, newCategory) {
  return carryVoiceFields(item, reshapeDataForCategory(item, newCategory));
}

function reshapeDataForCategory(item, newCategory) {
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

function applyTitle(item, title, skipTodoTitle) {
  const t = strField(title, 80);
  if (!t) return;
  if (item.category === "expense") item.data.merchant = t.slice(0, 60);
  else {
    item.data.title = t;
    if (item.category === "diary" && item.data.is_todo === true && !skipTodoTitle) {
      item.data.todo_title = t.slice(0, 30);
    }
  }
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

function formatReminderDueBeijing(rawIso) {
  const ms = parseBeijingTimeMs(rawIso);
  if (!Number.isFinite(ms)) return "";
  const bj = beijingParts(new Date(ms));
  const p = (n) => String(n).padStart(2, "0");
  return bj.y + "-" + p(bj.m) + "-" + p(bj.d) + " " + p(bj.hh || 0) + ":" + p(bj.mm || 0);
}

function buildReminderFields(items) {
  const reminders = [];
  for (const it of items || []) {
    if (!it || it.category !== "diary") continue;
    const d = it.data || {};
    if (d.is_todo !== true) continue;
    reminders.push({
      item_id: it.id,
      title: String(d.todo_title || d.title || it.title || "待办").trim().slice(0, 60),
      due_at: it.due_at || d.due_at || null,
      note: String(d.polished_text || it.raw_text || "").trim().slice(0, 300),
    });
  }
  const first = reminders[0] || null;
  return {
    reminders,
    has_reminder: Boolean(first),
    reminder_title: first ? first.title : "",
    reminder_due_at: first && first.due_at ? formatReminderDueBeijing(first.due_at) : "",
  };
}

function buildTripConfirmFromAttached(attached) {
  const pending = (attached || []).find((e) => e && e.confirm_status === "pending");
  if (!pending) return { required: false };
  return buildTripConfirmPayload(pending._project, pending);
}

function materializeRecord(parsed, { text, source, hash, idempotencyKey, parseStatus, createdAt }) {
  const portion = String((parsed && parsed.raw_text) || "").trim();
  const rawText = portion || text;
  const data = Object.assign({}, parsed.data || {});
  if (rawText !== text) data.source_text = text;
  else if (data.source_text && data.source_text === rawText) delete data.source_text;
  const dueAt =
    parsed.category === "diary" && data.is_todo === true && data.due_at
      ? String(data.due_at)
      : data.occurred_at || null;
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
    due_at: dueAt,
    title: "",
    subcategory: data.subcategory || "",
  };
  item.title = itemTitle(item.category, item.data, item.raw_text);
  return item;
}

export function readIdempotencyKey(request, body) {
  return String((request.headers.get("Idempotency-Key") || (body && body.idempotency_key) || "")).trim().slice(0, 120);
}

function normalizeCapturedAt(raw) {
  const s = String(raw || "").trim().slice(0, 40);
  if (!s) return "";
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString() : "";
}

function duplicateResult(dups, voice) {
  const first = dups[0];
  let notification;
  if (voice) notification = buildVoiceNotification(dups);
  else notification = dups.length > 1 ? buildBatchNotification(dups) : buildNotification(first.category, first.data);
  return {
    item: first,
    items: dups,
    notification,
    deduplicated: true,
    capture_id: (first.data && first.data.capture_id) || null,
    reminders: [],
    has_reminder: false,
    reminder_title: "",
    reminder_due_at: "",
    trip_confirm: { required: false },
  };
}

// 语音上传在转写前先按幂等键查重，重复点击不再重复调用 Whisper。
export async function findIdempotentCapture(env, idempotencyKey) {
  if (!idempotencyKey) return null;
  const dups = await findDuplicateItems(env, { idempotencyKey });
  return dups.length ? duplicateResult(dups, true) : null;
}

export async function ingestItem(env, request, body, opts = {}) {
  const { text, source } = validateIngestBody(body);
  const voice = isVoiceSource(source);
  const cleanMeta = cleanIngestText(text, source);
  const parseText = cleanMeta.cleanedText || text;
  const hash = await contentHash(parseText);
  const idempotencyKey = readIdempotencyKey(request, body);

  const dups = await findDuplicateItems(env, { hash, idempotencyKey });
  if (dups.length) return duplicateResult(dups, voice);

  const parser = createParser(env);
  let records;
  let parseStatus = "parsed";
  try {
    records = voice ? await parser.parseVoice(parseText, cleanMeta) : await parser.parse(parseText, cleanMeta);
    if (!Array.isArray(records)) records = [records];
  } catch (_) {
    const fallback = fallbackRecords(parseText);
    records = fallback.records;
    parseStatus = fallback.parseStatus;
  }
  if (!records.length) {
    const fallback = fallbackRecords(parseText);
    records = fallback.records;
    parseStatus = fallback.parseStatus;
  }

  // 回填 cleanMeta 抽取到的 url / source_platform，防止 AI 漏写或 fallback 时丢失链接。
  for (const rec of records) {
    if (rec && rec.category === "article" && rec.data) {
      if (!rec.data.url && cleanMeta.url) rec.data.url = cleanMeta.url;
      if (!rec.data.source_platform && cleanMeta.sourcePlatform && cleanMeta.sourcePlatform !== "其他") {
        rec.data.source_platform = cleanMeta.sourcePlatform;
      }
    }
  }

  const baseMs = Date.now();
  const items = records.map((rec, i) =>
    materializeRecord(rec, {
      text,
      source,
      hash,
      idempotencyKey,
      parseStatus,
      createdAt: stampIso(baseMs, i),
    })
  );
  const captureId = voice ? crypto.randomUUID() : null;
  if (voice) {
    const capturedAt = normalizeCapturedAt(opts.capturedAt !== undefined ? opts.capturedAt : body.captured_at);
    for (const it of items) {
      it.data.capture_id = captureId;
      it.data.voice_source = source;
      if (capturedAt) it.data.captured_at = capturedAt;
    }
  }
  await insertItems(env, items);
  const attached = await attachIngestedItems(env, items, { fromIngest: true });
  let notification;
  if (parseStatus !== "parsed") notification = "✅ 已保存原文，待重新解析 · " + clipFirstLine(parseText, 24);
  else notification = voice ? buildVoiceNotification(items) : buildBatchNotification(items);
  const reminderFields = buildReminderFields(items);
  const tripConfirm = buildTripConfirmFromAttached(attached);
  return Object.assign(
    {
      item: items[0],
      items,
      notification,
      deduplicated: false,
      capture_id: captureId,
      trip_confirm: tripConfirm,
    },
    reminderFields
  );
}

export async function listItems(env, query) {
  const { items, tags } = await queryItemsWithTags(env, query);
  return { items, totals: computeTotals(items), tags };
}

export async function patchItem(env, id, body, request) {
  validatePatchBody(body);
  const item = await getItem(env, id);
  if (!item) throw httpError("记录不存在或已删除", 404, "not_found");

  const expected = parseExpectedVersion(body, request);
  if (expected != null && expected !== item.version) {
    throw httpError("记录已被更新，请刷新后重试", 409, "conflict", { item });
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
      if (patch.url !== undefined) {
        const safe = sanitizeHttpUrl(patch.url);
        if (safe) data.url = safe;
        else delete data.url;
      }
      if (patch.source_platform !== undefined) data.source_platform = strField(patch.source_platform, 20);
      if (patch.author !== undefined) data.author = strField(patch.author, 40);
      if (patch.scene_type !== undefined) data.scene_type = strField(patch.scene_type, 20);
      if (patch.location !== undefined) data.location = strField(patch.location, 80);
      if (patch.price_hint !== undefined) data.price_hint = strField(patch.price_hint, 40);
      if (patch.highlights !== undefined) {
        const hs = Array.isArray(patch.highlights) ? patch.highlights : String(patch.highlights).split("\n");
        data.highlights = hs.map((x) => strField(x, 160)).filter(Boolean).slice(0, 5);
      }
    } else if (category === "diary") {
      if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
      if (patch.polished_text !== undefined) data.polished_text = strField(patch.polished_text, 5000) || data.polished_text;
      if (patch.is_todo !== undefined) data.is_todo = Boolean(patch.is_todo);
      if (patch.todo_title !== undefined) data.todo_title = strField(patch.todo_title, 30);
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
  const subHint = category === "diary" && data.is_todo === true ? "待办 " + rawText : rawText;
  if (body.subcategory !== undefined || (body.data && body.data.subcategory !== undefined && category !== "expense")) {
    const rawSub = body.subcategory !== undefined ? body.subcategory : body.data.subcategory;
    const allowed = subcategoriesFor(category, subHint);
    const nextSub = String(rawSub || "").trim();
    if (!allowed.includes(nextSub)) {
      throw httpError("二级分类不正确", 400, "invalid_subcategory");
    }
    data.subcategory = nextSub;
    if (category === "expense") data.expense_category = nextSub;
  } else if (!data.subcategory) {
    data.subcategory = normalizeSubcategory(category, data.expense_category, subHint);
    if (category === "expense") data.expense_category = data.subcategory;
  }
  const explicitTodoTitle = Boolean(body.data && body.data.todo_title !== undefined);
  if (body.title !== undefined) applyTitle({ category, data }, body.title, explicitTodoTitle);
  if (body.raw_text !== undefined) {
    const incoming = String(body.raw_text).trim();
    const sourceText = data.source_text ? String(data.source_text).trim() : "";
    if (!(sourceText && incoming === sourceText)) rawText = incoming;
  }
  if (body.status !== undefined) status = body.status;
  if (body.due_at !== undefined) {
    dueAt = body.due_at ? new Date(body.due_at).toISOString() : null;
    if (category === "diary" && data.is_todo === true) data.due_at = dueAt;
  }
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
  if (expected != null) {
    const updated = await updateItemIfVersion(env, next, expected);
    if (!updated) {
      const latest = await getItem(env, id);
      if (!latest) throw httpError("记录不存在或已删除", 404, "not_found");
      throw httpError("记录已被更新，请刷新后重试", 409, "conflict", { item: latest });
    }
  } else {
    await updateItem(env, next);
  }
  if (next.category === "expense") {
    const projectId = (next.data && next.data.project_id) || (await getActiveProjectId(env));
    if (projectId) await attachExpenseToProject(env, next, projectId);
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
  const data = carryVoiceFields(item, Object.assign({}, parsed.data || {}));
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
    due_at:
      parsed.category === "diary" && data.is_todo === true && data.due_at
        ? String(data.due_at)
        : data.occurred_at || item.due_at || null,
    title: itemTitle(parsed.category, data, rawText),
    subcategory: data.subcategory || "",
  });
  return next;
}

export async function reparseItem(env, id) {
  const item = await getItem(env, id);
  if (!item) throw httpError("记录不存在或已删除", 404, "not_found");
  const sourceText = sourceTextOf(item);
  const cleanMeta = cleanIngestText(sourceText, item.source);
  const parseText = cleanMeta.cleanedText || sourceText;
  const parser = createParser(env);
  const voice = isVoiceSource(item.source);
  let records;
  try {
    records = voice ? await parser.parseVoice(parseText, cleanMeta) : await parser.parse(parseText, cleanMeta);
    if (!Array.isArray(records)) records = [records];
  } catch (e) {
    throw httpError(
      e instanceof DeepSeekError ? e.message : "AI 解析失败，请稍后重试",
      e instanceof DeepSeekError ? e.status : 502,
      "ai_error"
    );
  }
  if (!records.length) throw httpError("AI 解析失败，请稍后重试", 502, "ai_error");

  const now = new Date().toISOString();
  const hash = item.content_hash || (await contentHash(sourceText));
  if (records.length === 1) {
    const next = applyParsedToItem(item, records[0], sourceText, now);
    next.content_hash = hash;
    await updateItem(env, next);
    await attachIngestedItems(env, [next], { fromIngest: false });
    const notification = voice ? buildVoiceNotification([next]) : buildNotification(next.category, next.data);
    return { item: next, items: [next], notification };
  }

  const siblings = await listHashSiblings(env, item);
  const used = new Set();
  const saved = [];
  const stmts = [];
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
      stmts.push(...prepareUpdateItemWithSearch(env, next));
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
      carryVoiceFields(item, created.data);
      stmts.push(...prepareInsertItemWithSearch(env, created));
      saved.push(created);
    }
  }
  await runWriteBatch(env, stmts);

  const current = saved.find((it) => it.id === item.id) || saved[0];
  await attachIngestedItems(env, saved, { fromIngest: false });
  return {
    item: current,
    items: saved,
    notification: voice ? buildVoiceNotification(saved) : buildBatchNotification(saved),
  };
}

export async function removeItem(env, id) {
  const item = await getItem(env, id);
  if (!item) throw httpError("记录不存在或已删除", 404, "not_found");
  await runWriteBatch(env, [prepareDeleteTripExpenseByItem(env, id), ...prepareDeleteItemWithSearch(env, id)]);
  return id;
}

export async function exportMarkdown(env, query) {
  const items = await queryItems(env, Object.assign({}, query, { limit: query.limit || 1000 }));
  return itemsToMarkdown(items);
}

function orderedRange(from, to) {
  if (!from || !to) return null;
  return from <= to ? { from, to } : { from: to, to: from };
}

// 只在提问里写出可核对的日期时换算；换算不出来就返回 null，沿用用户选的范围。
export function parseReviewDateRange(prompt, now = new Date()) {
  const text = String(prompt || "").trim();
  if (!text) return null;
  const today = beijingParts(now);

  const isoRange = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s*[到至~\-—]\s*(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoRange) {
    return orderedRange(
      formatYmd(isoRange[1], isoRange[2], isoRange[3]),
      formatYmd(isoRange[4], isoRange[5], isoRange[6])
    );
  }

  const cnFullRange = text.match(
    /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*[到至~\-—]\s*(?:(\d{4})\s*年\s*)?(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号]/
  );
  if (cnFullRange) {
    const y2 = cnFullRange[4] || cnFullRange[1];
    const m2 = cnFullRange[5] || cnFullRange[2];
    return orderedRange(
      formatYmd(cnFullRange[1], cnFullRange[2], cnFullRange[3]),
      formatYmd(y2, m2, cnFullRange[6])
    );
  }

  const mdRange = text.match(
    /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*[到至~\-—]\s*(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号]/
  );
  if (mdRange) {
    const m2 = mdRange[3] || mdRange[1];
    return orderedRange(formatYmd(today.y, mdRange[1], mdRange[2]), formatYmd(today.y, m2, mdRange[4]));
  }

  const dayRange = text.match(/(\d{1,2})\s*[号日]\s*[到至~\-—]\s*(\d{1,2})\s*[号日]/);
  if (dayRange) {
    return orderedRange(formatYmd(today.y, today.m, dayRange[1]), formatYmd(today.y, today.m, dayRange[2]));
  }

  const isoDay = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoDay) {
    const day = formatYmd(isoDay[1], isoDay[2], isoDay[3]);
    return day ? { from: day, to: day } : null;
  }

  const cnDay = text.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (cnDay) {
    const day = formatYmd(cnDay[1], cnDay[2], cnDay[3]);
    return day ? { from: day, to: day } : null;
  }

  const mdDay = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  if (mdDay) {
    const day = formatYmd(today.y, mdDay[1], mdDay[2]);
    return day ? { from: day, to: day } : null;
  }

  const dDay = text.match(/(\d{1,2})\s*[号日]/);
  if (dDay) {
    const day = formatYmd(today.y, today.m, dDay[1]);
    return day ? { from: day, to: day } : null;
  }

  if (/今天|今日/.test(text) && !/\d/.test(text)) {
    const day = formatYmd(today.y, today.m, today.d);
    return day ? { from: day, to: day } : null;
  }
  if (/昨天|昨日/.test(text) && !/\d/.test(text)) {
    const prev = shiftYmd(today, -1);
    const day = formatYmd(prev.y, prev.m, prev.d);
    return day ? { from: day, to: day } : null;
  }
  if (/前天/.test(text) && !/\d/.test(text)) {
    const prev = shiftYmd(today, -2);
    const day = formatYmd(prev.y, prev.m, prev.d);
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
  const t = parseBeijingTimeMs(iso);
  if (!Number.isFinite(t)) return false;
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
  if (!items.length) throw httpError("所选范围内没有记录", 404, "no_items");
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
    throw httpError(
      e instanceof DeepSeekError ? e.message : "AI 复盘失败，请稍后重试",
      e instanceof DeepSeekError ? e.status : 502,
      "ai_error"
    );
  }
}

