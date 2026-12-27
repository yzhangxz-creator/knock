// 多笔记账切割：一张截图或一段文字里的多笔支付，拆成独立记录。
import { defaultSubcategory, formatMoney, normalizeSubcategory, parseAmount } from "./deepseek.js";
import { beijingParts, isValidYmd, shiftYmd } from "./split.js";

const TIME_LABEL =
  /(?:今天|昨天|前天|(?:星期|周)[日天一二三四五六]|\d{1,2}月\d{1,2}日|\d{4}[年./-]\d{1,2}[月./-]\d{1,2}日?)\s*\d{1,2}:\d{2}/;
const AMOUNT_MARK = /[¥￥]\s*\d+(?:\.\d{1,2})?/;
const WEEKDAY = { 日: 0, 天: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 };
const NOISE_LINE =
  /^(微信支付|支付宝|我的账单|支付服务|支付成功|付款成功|支付完成|已支付|优惠|实付.*|实际支付.*|付款金额.*|余额.*|原价.*|账单详情.*|使用.+支付.*|[¥￥].*|\d+\.\d{2}|今天|昨天|前天|(?:星期|周)[日天一二三四五六].*|\d{1,2}月\d{1,2}日.*|\d{1,2}:\d{2}|5G|\d{1,3})$/;

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoBeijing(y, m, d, hh, mm) {
  if (!isValidYmd(y, m, d)) return null;
  return y + "-" + pad(m) + "-" + pad(d) + "T" + pad(hh) + ":" + pad(mm) + ":00+08:00";
}

export function parseBillTime(label, now = new Date()) {
  const s = String(label || "").trim();
  const tm = s.match(/(\d{1,2}):(\d{2})/);
  if (!tm) return null;
  const hh = parseInt(tm[1], 10);
  const mm = parseInt(tm[2], 10);
  if (hh > 23 || mm > 59) return null;
  const p = beijingParts(now);

  const abs = s.match(/(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})/);
  if (abs) return isoBeijing(parseInt(abs[1], 10), parseInt(abs[2], 10), parseInt(abs[3], 10), hh, mm);

  const md = s.match(/(\d{1,2})月(\d{1,2})日/);
  if (md) {
    let y = p.y;
    const m = parseInt(md[1], 10);
    const d = parseInt(md[2], 10);
    if (m > p.m || (m === p.m && d > p.d)) y -= 1;
    return isoBeijing(y, m, d, hh, mm);
  }

  if (/今天/.test(s)) return isoBeijing(p.y, p.m, p.d, hh, mm);
  if (/昨天/.test(s)) {
    const dt = shiftYmd(p, -1);
    return isoBeijing(dt.y, dt.m, dt.d, hh, mm);
  }
  if (/前天/.test(s)) {
    const dt = shiftYmd(p, -2);
    return isoBeijing(dt.y, dt.m, dt.d, hh, mm);
  }

  const wd = s.match(/(?:星期|周)([日天一二三四五六])/);
  if (wd) {
    const target = WEEKDAY[wd[1]];
    const delta = (p.wd - target + 7) % 7;
    const dt = shiftYmd(p, -delta);
    return isoBeijing(dt.y, dt.m, dt.d, hh, mm);
  }

  return isoBeijing(p.y, p.m, p.d, hh, mm);
}

function firstTimeLabel(text) {
  const m = String(text || "").match(TIME_LABEL);
  return m ? m[0] : "";
}

function extractAmount(text) {
  const raw = String(text || "");
  const paid = raw.match(/(?:实付|实际支付|付款金额|支付金额)[^\d¥￥\n]{0,8}[¥￥]?\s*(\d+(?:\.\d{1,2})?)/);
  if (paid) return parseAmount(paid[1]);
  const lines = raw.split(/\n/).map((s) => s.trim());
  const usable = [];
  for (const line of lines) {
    if (/余额|原价|优惠|积分|找零/.test(line)) continue;
    const marks = [...line.matchAll(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/g)];
    for (const m of marks) usable.push(m[1]);
  }
  if (usable.length) return parseAmount(usable[usable.length - 1]);
  const marks = [...raw.matchAll(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/g)];
  if (marks.length) return parseAmount(marks[marks.length - 1][1]);
  const line = lines.find((l) => /^\d+\.\d{2}$/.test(l));
  return line ? parseAmount(line) : 0;
}

export function looksLikePaymentText(text) {
  const s = String(text || "");
  if (extractAmount(s) <= 0) return false;
  return /支付成功|付款成功|支付完成|已支付|微信支付|支付宝|实付|实际支付|付款金额|收款成功|转账成功|使用.+支付|[¥￥]\s*\d/.test(s);
}

function extractMerchant(chunk) {
  const lines = String(chunk || "")
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const line of lines) {
    if (TIME_LABEL.test(line) || NOISE_LINE.test(line)) continue;
    if (line.length > 40) continue;
    return line.slice(0, 60);
  }
  return "";
}

function extractPayNote(chunk) {
  const line = String(chunk || "")
    .split(/\n/)
    .map((s) => s.trim())
    .find((l) => /^使用.+支付/.test(l));
  return line ? line.slice(0, 80) : "";
}

export function refineExpenseSubcategory(subcategory, merchant, rawText) {
  const blob = String(merchant || "") + "\n" + String(rawText || "");
  const sub = normalizeSubcategory("expense", subcategory, blob);
  if (/便利店|超市|日用品/.test(blob) && (sub === "购物" || sub === "其他")) return "日用";
  if (/滴滴|出行|打车|地铁|公交|高铁|火车|机票/.test(blob) && (sub === "其他" || sub === "购物")) return "交通";
  return sub;
}

function splitByTime(text) {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const starts = [];
  for (let i = 0; i < lines.length; i++) {
    if (TIME_LABEL.test(lines[i].trim())) starts.push(i);
  }
  if (starts.length < 2) return [];
  const chunks = [];
  for (let i = 0; i < starts.length; i++) {
    const end = i + 1 < starts.length ? starts[i + 1] : lines.length;
    const chunk = lines.slice(starts[i], end).join("\n").trim();
    if (chunk && (AMOUNT_MARK.test(chunk) || extractAmount(chunk) > 0)) chunks.push(chunk);
  }
  return chunks.length >= 2 ? chunks : [];
}

function splitByDetail(text) {
  const parts = String(text || "")
    .split(/账单详情/)
    .map((s) => s.trim())
    .filter((s) => s && (AMOUNT_MARK.test(s) || extractAmount(s) > 0));
  return parts.length >= 2 ? parts : [];
}

function splitByPayMethod(text) {
  const raw = String(text || "");
  const payCount = (raw.match(/使用.+支付/g) || []).length;
  if (payCount < 2) return [];
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const idxs = [];
  for (let i = 0; i < lines.length; i++) {
    if (AMOUNT_MARK.test(lines[i]) || /^\s*\d+\.\d{2}\s*$/.test(lines[i])) idxs.push(i);
  }
  if (idxs.length < 2) return [];
  const chunks = [];
  for (let i = 0; i < idxs.length; i++) {
    const start = i === 0 ? 0 : idxs[i - 1] + 1;
    const end = i + 1 < idxs.length ? idxs[i + 1] : lines.length;
    const chunk = lines.slice(start, end).join("\n").trim();
    if (chunk) chunks.push(chunk);
  }
  return chunks.length >= 2 ? chunks : [];
}

export function splitBillChunks(text) {
  const byTime = splitByTime(text);
  if (byTime.length >= 2) return byTime;
  const byDetail = splitByDetail(text);
  if (byDetail.length >= 2) return byDetail;
  return splitByPayMethod(text);
}

export function localExpenseFromChunk(chunk, sourceText, now = new Date()) {
  const merchant = extractMerchant(chunk) || "未命名商户";
  const amount = extractAmount(chunk);
  const subcategory = refineExpenseSubcategory(defaultSubcategory("expense", merchant + "\n" + chunk), merchant, chunk);
  const timeLabel = firstTimeLabel(chunk);
  const occurred = timeLabel ? parseBillTime(timeLabel, now) : null;
  const note = extractPayNote(chunk);
  const data = {
    amount,
    merchant,
    subcategory,
    expense_category: subcategory,
    participants: "仅自己",
    account_type: "personal",
    note,
  };
  if (occurred) data.occurred_at = occurred;
  if (sourceText && sourceText !== chunk) data.source_text = sourceText;
  return {
    category: "expense",
    data,
    tags: [],
    raw_text: String(chunk || "").trim() || String(sourceText || "").trim(),
  };
}

function sameAmount(a, b) {
  return Math.abs(parseAmount(a) - parseAmount(b)) < 0.001;
}

function merchantClose(a, b) {
  const x = String(a || "").replace(/\s+/g, "");
  const y = String(b || "").replace(/\s+/g, "");
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

function pickAiMatch(aiExpenses, local, used) {
  const bothIdx = aiExpenses.findIndex(
    (r, i) =>
      !used.has(i) &&
      sameAmount(r.data && r.data.amount, local.data.amount) &&
      merchantClose(r.data && r.data.merchant, local.data.merchant)
  );
  if (bothIdx >= 0) {
    used.add(bothIdx);
    return aiExpenses[bothIdx];
  }
  const amountIdx = aiExpenses.findIndex((r, i) => !used.has(i) && sameAmount(r.data && r.data.amount, local.data.amount));
  if (amountIdx >= 0) {
    used.add(amountIdx);
    return aiExpenses[amountIdx];
  }
  const merchantIdx = aiExpenses.findIndex(
    (r, i) => !used.has(i) && merchantClose(r.data && r.data.merchant, local.data.merchant)
  );
  if (merchantIdx >= 0) {
    used.add(merchantIdx);
    return aiExpenses[merchantIdx];
  }
  return null;
}

function mergeExpense(ai, local, chunk, sourceText) {
  const data = Object.assign({}, local.data);
  if (ai && ai.data) {
    if (parseAmount(ai.data.amount) > 0) data.amount = parseAmount(ai.data.amount);
    if (ai.data.merchant && ai.data.merchant !== "未命名商户") data.merchant = ai.data.merchant;
    if (ai.data.note) data.note = ai.data.note;
    if (ai.data.participants) data.participants = ai.data.participants;
    if (ai.data.account_type) data.account_type = ai.data.account_type;
    if (ai.data.payer) data.payer = ai.data.payer;
    if (ai.data.participant_names) data.participant_names = ai.data.participant_names;
    if (typeof ai.data.explicit_participants === "boolean") data.explicit_participants = ai.data.explicit_participants;
    if (ai.data.occurred_at) data.occurred_at = ai.data.occurred_at;
    data.subcategory = refineExpenseSubcategory(
      ai.data.subcategory || ai.data.expense_category || data.subcategory,
      data.merchant,
      chunk
    );
  } else {
    data.subcategory = refineExpenseSubcategory(data.subcategory, data.merchant, chunk);
  }
  data.expense_category = data.subcategory;
  if (sourceText && sourceText !== chunk) data.source_text = sourceText;
  return {
    category: "expense",
    data,
    tags: (ai && ai.tags) || [],
    raw_text: String(chunk || "").trim(),
  };
}

function portionForRecord(record, rawText) {
  const text = String(rawText || "");
  const merchant = record && record.data && record.data.merchant;
  const amount = record && record.data ? formatMoney(record.data.amount).replace("¥", "") : "";
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if ((merchant && line.includes(merchant)) || (amount && amount !== "0.00" && line.includes(amount))) {
      start = i;
      break;
    }
  }
  if (start < 0) return text;
  let from = start;
  while (from > 0 && !TIME_LABEL.test(lines[from].trim()) && start - from < 3) from--;
  if (!TIME_LABEL.test(lines[from].trim())) from = start;
  let to = start + 1;
  while (to < lines.length && to - from < 8) {
    if (TIME_LABEL.test(lines[to].trim()) && to > start) break;
    to++;
    if (/账单详情/.test(lines[to - 1])) break;
  }
  const chunk = lines.slice(from, to).join("\n").trim();
  return chunk || text;
}

function attachSingleMeta(record, rawText, now) {
  const rec = {
    category: record.category,
    data: Object.assign({}, record.data),
    tags: record.tags || [],
    raw_text: record.raw_text || rawText,
  };
  if (rec.category === "expense") {
    rec.data.subcategory = refineExpenseSubcategory(rec.data.subcategory, rec.data.merchant, rawText);
    rec.data.expense_category = rec.data.subcategory;
    const label = firstTimeLabel(rawText);
    if (label && !rec.data.occurred_at) rec.data.occurred_at = parseBillTime(label, now);
  }
  return rec;
}

export function expandBillRecords(records, rawText, now = new Date()) {
  const text = String(rawText || "");
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  const chunks = splitBillChunks(text);

  if (chunks.length >= 2) {
    const aiExpenses = list.filter((r) => r.category === "expense");
    const used = new Set();
    return chunks.slice(0, 12).map((chunk) => {
      const local = localExpenseFromChunk(chunk, text, now);
      const ai = pickAiMatch(aiExpenses, local, used);
      return mergeExpense(ai, local, chunk, text);
    });
  }

  if (list.length >= 2) {
    return list.slice(0, 12).map((record) => {
      const portion = portionForRecord(record, text);
      const next = attachSingleMeta(record, portion, now);
      next.raw_text = portion;
      if (portion !== text) next.data.source_text = text;
      return next;
    });
  }

  if (list.length === 1) return [attachSingleMeta(list[0], text, now)];
  return [];
}

export function fallbackBillRecords(rawText, now = new Date()) {
  const chunks = splitBillChunks(rawText);
  if (chunks.length < 2) return [];
  return chunks.slice(0, 12).map((chunk) => localExpenseFromChunk(chunk, rawText, now));
}

export function fallbackSingleExpense(rawText, now = new Date()) {
  const text = String(rawText || "").trim();
  if (!text || splitBillChunks(text).length >= 2) return null;
  if (!looksLikePaymentText(text)) return null;
  const rec = localExpenseFromChunk(text, text, now);
  if (!rec.data || !(rec.data.amount > 0)) return null;
  return rec;
}
