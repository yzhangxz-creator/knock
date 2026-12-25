// 运行时幂等建表。已有 items 表时 CREATE IF NOT EXISTS 不会改动现有行。
// V2 元数据存放在 data_json._knock 中，不要求手工迁移。
import { fail, logEvent } from "./http.js";


export const ITEMS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS items (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  raw_text    TEXT NOT NULL,
  data_json   TEXT NOT NULL DEFAULT '{}',
  tags_json   TEXT NOT NULL DEFAULT '[]',
  source      TEXT NOT NULL DEFAULT 'web',
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
)`;

export const ITEMS_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_items_category_created ON items (category, created_at DESC)",
];

export const PROJECTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  members_json  TEXT NOT NULL DEFAULT '[]',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
)`;

export const TRIP_EXPENSES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS trip_expenses (
  id                 TEXT PRIMARY KEY,
  project_id         TEXT NOT NULL,
  item_id            TEXT,
  amount_cents       INTEGER NOT NULL,
  payer_id           TEXT NOT NULL,
  participants_json  TEXT NOT NULL DEFAULT '[]',
  category           TEXT NOT NULL DEFAULT '其他',
  merchant           TEXT NOT NULL DEFAULT '',
  note               TEXT NOT NULL DEFAULT '',
  occurred_at        TEXT,
  confirm_status     TEXT,
  pending_names_json TEXT,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
)`;

export const TRIP_EXPENSE_COLUMN_SQL = [
  "ALTER TABLE trip_expenses ADD COLUMN confirm_status TEXT",
  "ALTER TABLE trip_expenses ADD COLUMN pending_names_json TEXT",
];

export const APP_SETTINGS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS app_settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
)`;

export const TRIP_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_trip_expenses_project ON trip_expenses (project_id, created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_trip_expenses_item ON trip_expenses (item_id)",
];

// D1 批处理辅助：优先使用单次往返的原子 env.DB.batch()，无 batch 实现时安全退化。
export async function runWriteBatch(env, statements) {
  const list = (statements || []).filter(Boolean);
  if (!list.length) return [];
  if (typeof env.DB.batch === "function") return env.DB.batch(list);
  const out = [];
  for (const stmt of list) out.push(await stmt.run());
  return out;
}

export async function runReadBatch(env, statements) {
  const list = (statements || []).filter(Boolean);
  if (!list.length) return [];
  if (typeof env.DB.batch === "function") return env.DB.batch(list);
  return Promise.all(list.map((stmt) => stmt.all()));
}

const ensuredPromises = new WeakMap();

export async function ensureSchema(env) {
  if (!env || !env.DB) return;
  const inflight = ensuredPromises.get(env.DB);
  if (inflight) return inflight;

  const task = (async () => {
    const ddl = [
      ITEMS_TABLE_SQL,
      PROJECTS_TABLE_SQL,
      TRIP_EXPENSES_TABLE_SQL,
      APP_SETTINGS_TABLE_SQL,
      ...ITEMS_INDEX_SQL,
      ...TRIP_INDEX_SQL,
    ].map((sql) => env.DB.prepare(sql));
    await runWriteBatch(env, ddl);

    const requiredCols = [
      ["confirm_status", TRIP_EXPENSE_COLUMN_SQL[0]],
      ["pending_names_json", TRIP_EXPENSE_COLUMN_SQL[1]],
    ];
    let existingCols = null;
    try {
      const info = await env.DB.prepare("SELECT name FROM pragma_table_info('trip_expenses')").all();
      existingCols = new Set((info.results || []).map((r) => String(r.name || "")));
    } catch (_) {
      existingCols = null;
    }
    for (const [col, sql] of requiredCols) {
      if (existingCols && existingCols.has(col)) continue;
      try {
        await env.DB.prepare(sql).run();
      } catch (_) {
        /* 列已存在、或当前 D1 实现不支持时忽略，不改写已有旅行账目 */
      }
    }
  })();

  ensuredPromises.set(env.DB, task);
  try {
    await task;
  } catch (e) {
    ensuredPromises.delete(env.DB);
    throw e;
  }
}

export function dbMissing(env, requestId) {
  if (!env || !env.DB) return fail("服务端还没有绑定 D1 数据库（绑定名需为 DB）", 500, "no_db", requestId);
  return null;
}

export function dbError(e, requestId) {
  const msg = String((e && e.message) || e);
  if (/no such table/i.test(msg)) return fail("数据库还没有建表，请先执行 schema.sql", 500, "no_table", requestId);
  logEvent({
    ts: new Date().toISOString(),
    requestId: requestId || "",
    level: "error",
    code: "db_error",
    error: msg.slice(0, 300),
  });
  return fail("数据库操作失败，请稍后重试", 500, "db_error", requestId);
}
