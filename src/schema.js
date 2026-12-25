// 运行时幂等建表。已有 items 表时 CREATE IF NOT EXISTS 不会改动现有行。
// V2 元数据存放在 data_json._knock 中，不要求手工迁移。
// 多用户：补齐 owner_id，把空归属回填为 owner，并按用户隔离 app_settings。
import { fail, logEvent } from "./http.js";

export const OWNER_USER_ID = "owner";

export const USERS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  password_hash  TEXT NOT NULL UNIQUE,
  created_at     TEXT NOT NULL
)`;

export const INVITE_CODES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS invite_codes (
  code_hash  TEXT PRIMARY KEY,
  used_at    TEXT,
  used_by    TEXT
)`;

export const ITEMS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS items (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  raw_text    TEXT NOT NULL,
  data_json   TEXT NOT NULL DEFAULT '{}',
  tags_json   TEXT NOT NULL DEFAULT '[]',
  source      TEXT NOT NULL DEFAULT 'web',
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  owner_id    TEXT NOT NULL DEFAULT 'owner'
)`;

export const ITEMS_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_items_category_created ON items (category, created_at DESC)",
];

export const OWNER_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_items_owner_created ON items (owner_id, created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_projects_owner_updated ON projects (owner_id, updated_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_trip_expenses_owner_project ON trip_expenses (owner_id, project_id, created_at DESC)",
];

export const PROJECTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  members_json  TEXT NOT NULL DEFAULT '[]',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  owner_id      TEXT NOT NULL DEFAULT 'owner'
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
  updated_at         TEXT NOT NULL,
  owner_id           TEXT NOT NULL DEFAULT 'owner'
)`;

export const TRIP_EXPENSE_COLUMN_SQL = [
  "ALTER TABLE trip_expenses ADD COLUMN confirm_status TEXT",
  "ALTER TABLE trip_expenses ADD COLUMN pending_names_json TEXT",
];

export const APP_SETTINGS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS app_settings (
  owner_id  TEXT NOT NULL DEFAULT 'owner',
  key       TEXT NOT NULL,
  value     TEXT NOT NULL,
  PRIMARY KEY (owner_id, key)
)`;

export const APP_SETTINGS_NEXT_SQL = `CREATE TABLE IF NOT EXISTS app_settings_next (
  owner_id  TEXT NOT NULL DEFAULT 'owner',
  key       TEXT NOT NULL,
  value     TEXT NOT NULL,
  PRIMARY KEY (owner_id, key)
)`;

export const TRIP_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_trip_expenses_project ON trip_expenses (project_id, created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_trip_expenses_item ON trip_expenses (item_id)",
];

export const OWNER_COLUMN_SQL = {
  items: "ALTER TABLE items ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'owner'",
  projects: "ALTER TABLE projects ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'owner'",
  trip_expenses: "ALTER TABLE trip_expenses ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'owner'",
};

export const SEED_OWNER_SQL =
  "INSERT OR IGNORE INTO users (id, password_hash, created_at) VALUES ('owner', '', '1970-01-01T00:00:00.000Z')";

export const SEED_INVITE_HASHES = [
  "9139832e5c7694971cc59d50d761b9885acd0155ee47170b5c54056fa4368216",
  "b148202df8e35f7e67ed237b0c6d27ff3238e0657c3adae37fa40b11313e6d59",
  "6fac012532c85b9cca25e115e6fff4682a5dd70618182f0eb75ae21614f282b0",
  "817a80820c545b7e9f08fd09c035c0a13313ae36ea837469325cb1b3d23e3688",
  "cb6edf69ee2eae2e35767840d1ea3072eb9cc605145bc94045a283024726cd19",
];

export const SEED_INVITE_SQL = SEED_INVITE_HASHES.map(
  (hash) => "INSERT OR IGNORE INTO invite_codes (code_hash, used_at, used_by) VALUES ('" + hash + "', NULL, NULL)"
);

const TABLE_NAME_RE = /^[a-z_]+$/;

export function tenantId(env) {
  const id = env && env.ownerId != null ? String(env.ownerId).trim() : "";
  if (!id) throw new Error("missing owner scope");
  return id;
}

export function withOwner(env, ownerId) {
  return Object.assign({}, env, { ownerId: String(ownerId || OWNER_USER_ID) });
}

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

async function tableInfo(env, table) {
  if (!TABLE_NAME_RE.test(table)) return [];
  try {
    const info = await env.DB.prepare("SELECT name, pk FROM pragma_table_info('" + table + "')").all();
    return info.results || [];
  } catch (_) {
    return [];
  }
}

async function tableExists(env, table) {
  if (!TABLE_NAME_RE.test(table)) return false;
  try {
    const row = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").bind(table).first();
    return Boolean(row && row.name);
  } catch (_) {
    return false;
  }
}

async function addColumnIfMissing(env, table, col, sql) {
  const cols = await tableInfo(env, table);
  if (cols.some((r) => String(r.name || "") === col)) return;
  try {
    await env.DB.prepare(sql).run();
  } catch (_) {
    /* 列已存在、或当前 D1 实现不支持时忽略 */
  }
}

async function backfillOwnerId(env, table) {
  if (!TABLE_NAME_RE.test(table)) return;
  try {
    await env.DB.prepare("UPDATE " + table + " SET owner_id = ? WHERE owner_id IS NULL OR owner_id = ''")
      .bind(OWNER_USER_ID)
      .run();
  } catch (_) {
    /* 旧库尚未补列时忽略，下一轮迁移会再试 */
  }
}

function settingsPkReady(cols) {
  const pk = (cols || [])
    .filter((r) => Number(r.pk) > 0)
    .sort((a, b) => Number(a.pk) - Number(b.pk))
    .map((r) => String(r.name || ""));
  return pk.length === 2 && pk[0] === "owner_id" && pk[1] === "key";
}

async function migrateAppSettings(env) {
  const hasCurrent = await tableExists(env, "app_settings");
  const hasNext = await tableExists(env, "app_settings_next");
  const hasLegacy = await tableExists(env, "app_settings_legacy");

  if (!hasCurrent && hasNext) {
    await env.DB.prepare("ALTER TABLE app_settings_next RENAME TO app_settings").run();
    return;
  }
  if (!hasCurrent && hasLegacy) {
    await env.DB.prepare("ALTER TABLE app_settings_legacy RENAME TO app_settings").run();
  } else if (!hasCurrent && (await tableExists(env, "app_settings_legacy_prev"))) {
    await env.DB.prepare("ALTER TABLE app_settings_legacy_prev RENAME TO app_settings").run();
  }

  const cols = await tableInfo(env, "app_settings");
  if (!cols.length) return;
  if (settingsPkReady(cols)) {
    await backfillOwnerId(env, "app_settings");
    return;
  }

  await env.DB.prepare(APP_SETTINGS_NEXT_SQL).run();
  const hasOwnerCol = cols.some((r) => String(r.name || "") === "owner_id");
  if (hasOwnerCol) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO app_settings_next (owner_id, key, value) SELECT CASE WHEN owner_id IS NULL OR owner_id = '' THEN ? ELSE owner_id END, key, value FROM app_settings"
    )
      .bind(OWNER_USER_ID)
      .run();
  } else {
    await env.DB.prepare("INSERT OR IGNORE INTO app_settings_next (owner_id, key, value) SELECT ?, key, value FROM app_settings")
      .bind(OWNER_USER_ID)
      .run();
  }

  const legacyName = (await tableExists(env, "app_settings_legacy")) ? "app_settings_legacy_prev" : "app_settings_legacy";
  await env.DB.prepare("ALTER TABLE app_settings RENAME TO " + legacyName).run();
  await env.DB.prepare("ALTER TABLE app_settings_next RENAME TO app_settings").run();
}

const ensuredPromises = new WeakMap();

export async function ensureSchema(env) {
  if (!env || !env.DB) return;
  const inflight = ensuredPromises.get(env.DB);
  if (inflight) return inflight;

  const task = (async () => {
    const ddl = [
      USERS_TABLE_SQL,
      INVITE_CODES_TABLE_SQL,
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

    for (const table of ["items", "projects", "trip_expenses"]) {
      await addColumnIfMissing(env, table, "owner_id", OWNER_COLUMN_SQL[table]);
      await backfillOwnerId(env, table);
    }
    await migrateAppSettings(env);

    try {
      await runWriteBatch(
        env,
        [SEED_OWNER_SQL, ...SEED_INVITE_SQL, ...OWNER_INDEX_SQL].map((sql) => env.DB.prepare(sql))
      );
    } catch (_) {
      for (const sql of OWNER_INDEX_SQL) {
        try {
          await env.DB.prepare(sql).run();
        } catch (__) {
          /* 旧库补列尚未完成时忽略，下一轮再建立索引 */
        }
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
