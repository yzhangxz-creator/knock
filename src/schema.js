// 运行时幂等建表。已有 items 表时 CREATE IF NOT EXISTS 不会改动现有行。
// V2 元数据存放在 data_json._knock 中，不要求手工迁移。
import { fail } from "./http.js";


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

const ensured = new WeakSet();

export async function ensureSchema(env) {
  if (!env || !env.DB) return;
  if (ensured.has(env.DB)) return;
  await env.DB.prepare(ITEMS_TABLE_SQL).run();
  await env.DB.prepare(PROJECTS_TABLE_SQL).run();
  await env.DB.prepare(TRIP_EXPENSES_TABLE_SQL).run();
  await env.DB.prepare(APP_SETTINGS_TABLE_SQL).run();
  for (const sql of ITEMS_INDEX_SQL.concat(TRIP_INDEX_SQL).concat(TRIP_EXPENSE_COLUMN_SQL)) {
    try {
      await env.DB.prepare(sql).run();
    } catch (_) {
      /* 索引或列已存在、或当前 D1 实现不支持时忽略，不改写已有旅行账目 */
    }
  }
  ensured.add(env.DB);
}

export function dbMissing(env, requestId) {
  if (!env || !env.DB) return fail("服务端还没有绑定 D1 数据库（绑定名需为 DB）", 500, "no_db", requestId);
  return null;
}

export function dbError(e, requestId) {
  const msg = String((e && e.message) || e);
  if (/no such table/i.test(msg)) return fail("数据库还没有建表，请先执行 schema.sql", 500, "no_table", requestId);
  return fail("数据库操作失败：" + msg.slice(0, 160), 500, "db_error", requestId);
}
