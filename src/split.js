// 旅行多人记账：金额一律用分做整数计算。均摊、净额、最少转账都由本脚本完成，不交给模型。

export const BEIJING_OFFSET_MS = 8 * 3600 * 1000;
const YMD_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const BEIJING_NAIVE_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

export function yuanToCents(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  const scaled = Math.abs(n) * 100;
  if (!Number.isFinite(scaled)) return 0;
  return Math.round(scaled);
}

export function centsToYuan(cents) {
  return (Number(cents) || 0) / 100;
}

export function formatCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return sign + "¥" + (abs / 100).toFixed(2);
}

// 把 amountCents 均摊给 n 人。除不尽的余数按名单顺序每人多 1 分，保证合计等于原金额。
export function splitEqualCents(amountCents, count) {
  const total = Math.round(Number(amountCents) || 0);
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n <= 0) return [];
  if (total < 0) {
    return splitEqualCents(-total, n).map((x) => -x);
  }
  const base = Math.floor(total / n);
  let rem = total % n;
  const shares = [];
  for (let i = 0; i < n; i++) {
    shares.push(base + (rem > 0 ? 1 : 0));
    if (rem > 0) rem -= 1;
  }
  return shares;
}

export function sharesForParticipants(amountCents, participantIds) {
  const ids = Array.isArray(participantIds) ? participantIds.filter(Boolean) : [];
  const shares = splitEqualCents(amountCents, ids.length);
  const out = {};
  ids.forEach((id, i) => {
    out[id] = (out[id] || 0) + shares[i];
  });
  return out;
}

function memberIndex(members) {
  const map = new Map();
  (members || []).forEach((m, i) => {
    if (m && m.id) map.set(m.id, { id: m.id, name: m.name || m.id, order: i });
  });
  return map;
}

// 每人净额 = 已付 − 应付。正数表示应收回，负数表示应付出。
export function computeNets(members, expenses) {
  const index = memberIndex(members);
  const nets = {};
  for (const m of members || []) {
    if (!m || !m.id) continue;
    nets[m.id] = { id: m.id, name: m.name || m.id, paid_cents: 0, share_cents: 0, net_cents: 0 };
  }
  for (const exp of expenses || []) {
    const amount = Math.round(Number(exp.amount_cents) || 0);
    const payer = exp.payer_id;
    const parts = Array.isArray(exp.participant_ids)
      ? [...new Set(exp.participant_ids.filter((id) => index.has(id)))]
      : [];
    if (!payer || !parts.length || amount === 0) continue;
    if (nets[payer]) nets[payer].paid_cents += amount;
    else {
      nets[payer] = { id: payer, name: exp.payer_name || payer, paid_cents: amount, share_cents: 0, net_cents: 0 };
    }
    const shareMap = sharesForParticipants(amount, parts);
    for (const [id, share] of Object.entries(shareMap)) {
      if (!nets[id]) nets[id] = { id, name: id, paid_cents: 0, share_cents: 0, net_cents: 0 };
      nets[id].share_cents += share;
    }
  }
  const list = Object.values(nets).map((row) => {
    row.net_cents = row.paid_cents - row.share_cents;
    return row;
  });
  list.sort((a, b) => {
    const ia = index.has(a.id) ? index.get(a.id).order : 999;
    const ib = index.has(b.id) ? index.get(b.id).order : 999;
    return ia - ib;
  });
  return list;
}

// 贪心最少转账：每次让欠得最多的人付给应收最多的人，直到净额全部结清。
export function minTransfers(nets) {
  const debtors = [];
  const creditors = [];
  for (const row of nets || []) {
    const net = Math.round(Number(row.net_cents) || 0);
    if (net < 0) debtors.push({ id: row.id, name: row.name, remain: -net });
    else if (net > 0) creditors.push({ id: row.id, name: row.name, remain: net });
  }
  const byRemain = (a, b) => b.remain - a.remain || String(a.name).localeCompare(String(b.name), "zh");
  debtors.sort(byRemain);
  creditors.sort(byRemain);
  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].remain, creditors[j].remain);
    if (pay > 0) {
      transfers.push({
        from_id: debtors[i].id,
        from_name: debtors[i].name,
        to_id: creditors[j].id,
        to_name: creditors[j].name,
        amount_cents: pay,
      });
    }
    debtors[i].remain -= pay;
    creditors[j].remain -= pay;
    if (debtors[i].remain === 0) i += 1;
    if (creditors[j].remain === 0) j += 1;
  }
  return transfers;
}

export function settleTrip(members, expenses) {
  const nets = computeNets(members, expenses);
  const transfers = minTransfers(nets);
  const netSum = nets.reduce((s, n) => s + n.net_cents, 0);
  const transferSum = transfers.reduce((s, t) => s + t.amount_cents, 0);
  const creditSum = nets.reduce((s, n) => s + Math.max(0, n.net_cents), 0);
  return {
    nets,
    transfers,
    balanced: netSum === 0 && transferSum === creditSum,
  };
}

export function settlementHolds(members, expenses) {
  const result = settleTrip(members, expenses);
  const after = {};
  for (const n of result.nets) after[n.id] = n.net_cents;
  for (const t of result.transfers) {
    after[t.from_id] = (after[t.from_id] || 0) + t.amount_cents;
    after[t.to_id] = (after[t.to_id] || 0) - t.amount_cents;
  }
  const cleared = Object.values(after).every((v) => v === 0);
  return result.balanced && cleared;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

export function isValidYmd(y, m, d) {
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export function formatYmd(y, m, d) {
  if (!isValidYmd(y, m, d)) return null;
  return Number(y) + "-" + pad2(Number(m)) + "-" + pad2(Number(d));
}

export function beijingParts(now = new Date()) {
  const bj = new Date(now.getTime() + BEIJING_OFFSET_MS);
  return {
    y: bj.getUTCFullYear(),
    m: bj.getUTCMonth() + 1,
    d: bj.getUTCDate(),
    wd: bj.getUTCDay(),
    hh: bj.getUTCHours(),
    mm: bj.getUTCMinutes(),
  };
}

export function shiftYmd(parts, delta) {
  const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + delta));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

// 解析时间戳为 UTC 毫秒；缺少时区偏移的本地日期时间统一按 Asia/Shanghai (+08:00) 解释。
export function parseBeijingTimeMs(iso) {
  const raw = String(iso || "").trim();
  if (!raw) return NaN;
  const ymdOnly = raw.match(YMD_ONLY_RE);
  if (ymdOnly) {
    const y = Number(ymdOnly[1]);
    const m = Number(ymdOnly[2]);
    const d = Number(ymdOnly[3]);
    if (!isValidYmd(y, m, d)) return NaN;
    return Date.UTC(y, m - 1, d) - BEIJING_OFFSET_MS;
  }
  const naive = raw.match(BEIJING_NAIVE_RE);
  if (naive) {
    const y = Number(naive[1]);
    const m = Number(naive[2]);
    const d = Number(naive[3]);
    const hh = Number(naive[4]);
    const mm = Number(naive[5]);
    const ss = naive[6] ? Number(naive[6]) : 0;
    const ms = naive[7] ? Number(naive[7].padEnd(3, "0")) : 0;
    if (!isValidYmd(y, m, d) || hh > 23 || mm > 59 || ss > 59) return NaN;
    return Date.UTC(y, m - 1, d, hh, mm, ss, ms) - BEIJING_OFFSET_MS;
  }
  return new Date(raw).getTime();
}

// 把任意时间戳归到北京时间的日历日 YYYY-MM-DD。
export function beijingDayKey(iso) {
  const raw = String(iso || "").trim();
  if (!raw) return "";
  const ymdOnly = raw.match(YMD_ONLY_RE);
  if (ymdOnly) return formatYmd(ymdOnly[1], ymdOnly[2], ymdOnly[3]) || "";
  const ms = parseBeijingTimeMs(raw);
  if (!Number.isFinite(ms)) {
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? formatYmd(m[1], m[2], m[3]) || "" : "";
  }
  const bj = new Date(ms + BEIJING_OFFSET_MS);
  return bj.getUTCFullYear() + "-" + pad2(bj.getUTCMonth() + 1) + "-" + pad2(bj.getUTCDate());
}

export function expenseDayKey(expense) {
  return beijingDayKey((expense && (expense.occurred_at || expense.created_at)) || "");
}

export function groupExpensesByDay(expenses) {
  const map = new Map();
  for (const exp of expenses || []) {
    const day = expenseDayKey(exp);
    if (!day) continue;
    if (!map.has(day)) map.set(day, { day, total_cents: 0, count: 0, expense_ids: [] });
    const row = map.get(day);
    row.total_cents += Math.round(Number(exp.amount_cents) || 0);
    row.count += 1;
    row.expense_ids.push(exp.id);
  }
  return Array.from(map.values()).sort((a, b) => String(b.day).localeCompare(String(a.day)));
}
