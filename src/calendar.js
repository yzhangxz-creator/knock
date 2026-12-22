// 个人日历账本：只汇总 items 里 category 为 expense 的记录，不依赖旅行项目。
import { parseAmount } from "./deepseek.js";
import { queryItems } from "./repo.js";
import { beijingDayKey, yuanToCents } from "./split.js";

export function personalExpenseTime(item) {
  const occurred = item && item.data && item.data.occurred_at;
  if (occurred) return String(occurred);
  return String((item && item.created_at) || "");
}

export function personalExpenseDayKey(item) {
  return beijingDayKey(personalExpenseTime(item));
}

export function personalExpenseCents(item) {
  const data = (item && item.data) || {};
  if (data.amount_cents != null && data.amount_cents !== "" && Number.isFinite(Number(data.amount_cents))) {
    return Math.round(Number(data.amount_cents));
  }
  return yuanToCents(parseAmount(data.amount));
}

export function groupPersonalExpensesByDay(items) {
  const map = new Map();
  for (const item of items || []) {
    if (!item || item.category !== "expense") continue;
    const day = personalExpenseDayKey(item);
    if (!day) continue;
    if (!map.has(day)) map.set(day, { day, total_cents: 0, count: 0, item_ids: [] });
    const row = map.get(day);
    row.total_cents += personalExpenseCents(item);
    row.count += 1;
    row.item_ids.push(item.id);
  }
  return Array.from(map.values()).sort((a, b) => String(b.day).localeCompare(String(a.day)));
}

export async function personalCalendar(env, query = {}) {
  const items = await queryItems(env, {
    category: "expense",
    status: "all",
    subcategory: "all",
    tag: query.tag || "",
    q: query.q || "",
    range: "all",
    limit: 1000,
  });
  const expenses = items
    .filter((item) => item && item.category === "expense")
    .map((item) => ({
      id: item.id,
      title: item.title,
      merchant: (item.data && item.data.merchant) || "",
      amount_cents: personalExpenseCents(item),
      occurred_at: (item.data && item.data.occurred_at) || null,
      created_at: item.created_at,
      day: personalExpenseDayKey(item),
      subcategory: item.subcategory || "",
    }));
  return {
    days: groupPersonalExpensesByDay(items),
    expenses,
  };
}
