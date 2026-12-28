// 运行时幂等建表。已有 items 表时 CREATE IF NOT EXISTS 不会改动现有行。
// V2 元数据存放在 data_json._knock 中，不要求手工迁移。
// 多用户：补齐 owner_id，把空归属回填为 owner，并按用户隔离 app_settings。
import { fail, logEvent } from "./http.js";
import { looksLikeTodo } from "./deepseek.js";

export const OWNER_USER_ID = "owner";
export const SCHEMA_VERSION = "3";
export const SCHEMA_VERSION_SQL =
  "SELECT value FROM app_settings WHERE owner_id = 'owner' AND key = 'schema_version'";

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

export const ITEMS_SEARCH_TABLE_SQL = `CREATE TABLE IF NOT EXISTS items_search (
  item_id          TEXT PRIMARY KEY,
  owner_id         TEXT NOT NULL DEFAULT 'owner',
  category         TEXT NOT NULL,
  source_platform  TEXT NOT NULL DEFAULT '',
  scene_type       TEXT NOT NULL DEFAULT '',
  is_todo          INTEGER NOT NULL DEFAULT 0,
  title            TEXT NOT NULL DEFAULT '',
  tags             TEXT NOT NULL DEFAULT '',
  merchant         TEXT NOT NULL DEFAULT '',
  location         TEXT NOT NULL DEFAULT '',
  body             TEXT NOT NULL DEFAULT '',
  search_text      TEXT NOT NULL DEFAULT ''
)`;

export const ITEMS_SEARCH_INDEX_SQL = [
  "CREATE INDEX IF NOT EXISTS idx_items_search_owner_platform ON items_search (owner_id, source_platform)",
  "CREATE INDEX IF NOT EXISTS idx_items_search_owner_scene ON items_search (owner_id, scene_type)",
  "CREATE INDEX IF NOT EXISTS idx_items_search_owner_todo ON items_search (owner_id, is_todo)",
];

export const SEED_OWNER_SQL =
  "INSERT OR IGNORE INTO users (id, password_hash, created_at) VALUES ('owner', '', '1970-01-01T00:00:00.000Z')";

function safeJsonParse(raw, fallback) {
  if (raw && typeof raw === "object") return raw;
  try {
    const v = JSON.parse(String(raw || ""));
    return v === null || v === undefined ? fallback : v;
  } catch (_) {
    return fallback;
  }
}

export function buildSearchFields(item) {
  const data = (item && item.data && typeof item.data === "object" && !Array.isArray(item.data))
    ? item.data
    : safeJsonParse(item && item.data_json, {});
  const tagsRaw = Array.isArray(item && item.tags) ? item.tags : safeJsonParse(item && item.tags_json, []);
  const tagsArr = Array.isArray(tagsRaw) ? tagsRaw.map((t) => String(t || "").trim()).filter(Boolean) : [];
  const category = String((item && item.category) || "diary");
  const rawText = String((item && item.raw_text) || "");
  const sourcePlatform = String(data.source_platform || "").trim().slice(0, 40);
  const sceneType = String(data.scene_type || "").trim().slice(0, 40);
  const isTodo =
    category === "diary" &&
    (data.is_todo === true || (typeof data.is_todo !== "boolean" && looksLikeTodo(rawText + " " + String(data.title || ""))))
      ? 1
      : 0;
  const title = String(data.title || data.todo_title || data.merchant || "").trim();
  const merchant = String(data.merchant || "").trim();
  const location = String(data.location || "").trim();
  const tags = tagsArr.join(" ");
  const summary = Array.isArray(data.summary) ? data.summary.join(" ") : "";
  const highlights = Array.isArray(data.highlights) ? data.highlights.join(" ") : "";
  const polished = String(data.polished_text || "");
  const todoTitle = String(data.todo_title || "");
  const author = String(data.author || "");
  const note = String(data.note || "");
  const url = String(data.url || "");
  const exprText = Array.isArray(data.expressions)
    ? data.expressions.map((e) => (e && typeof e === "object" ? [e.term, e.translation, e.context, e.example].filter(Boolean).join(" ") : String(e || ""))).join(" ")
    : "";
  const body = [summary, highlights, polished, todoTitle, note, exprText, rawText].filter(Boolean).join(" ");
  const searchText = [
    title,
    summary,
    highlights,
    polished,
    todoTitle,
    tags,
    merchant,
    location,
    sourcePlatform,
    sceneType,
    author,
    note,
    exprText,
    rawText,
    url,
  ]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();

  return {
    item_id: String((item && (item.id || item.item_id)) || ""),
    owner_id: String((item && item.owner_id) || OWNER_USER_ID).trim() || OWNER_USER_ID,
    category,
    source_platform: sourcePlatform,
    scene_type: sceneType,
    is_todo: isTodo,
    title,
    tags,
    merchant,
    location,
    body,
    search_text: searchText,
  };
}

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

async function schemaVersionCurrent(env) {
  try {
    const row = await env.DB.prepare(SCHEMA_VERSION_SQL).first();
    return Boolean(row && String(row.value) === SCHEMA_VERSION);
  } catch (_) {
    return false;
  }
}

async function writeSchemaVersion(env) {
  await env.DB.prepare(
    "INSERT INTO app_settings (owner_id, key, value) VALUES (?, ?, ?) ON CONFLICT(owner_id, key) DO UPDATE SET value = excluded.value"
  )
    .bind(OWNER_USER_ID, "schema_version", SCHEMA_VERSION)
    .run();
}

export async function ensureSchema(env) {
  if (!env || !env.DB) return;
  const inflight = ensuredPromises.get(env.DB);
  if (inflight) return inflight;

  const task = (async () => {
    if (await schemaVersionCurrent(env)) return;
    const ddl = [
      USERS_TABLE_SQL,
      INVITE_CODES_TABLE_SQL,
      ITEMS_TABLE_SQL,
      PROJECTS_TABLE_SQL,
      TRIP_EXPENSES_TABLE_SQL,
      APP_SETTINGS_TABLE_SQL,
      ITEMS_SEARCH_TABLE_SQL,
      ...ITEMS_INDEX_SQL,
      ...TRIP_INDEX_SQL,
      ...ITEMS_SEARCH_INDEX_SQL,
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
        [SEED_OWNER_SQL, ...OWNER_INDEX_SQL].map((sql) => env.DB.prepare(sql))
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
    // 分批回填历史 items 行到 items_search（每批 100 行，避免大库超批上限或遗漏）。
    try {
      while (true) {
        const missingRes = await env.DB.prepare(
          "SELECT i.id, i.owner_id, i.category, i.raw_text, i.data_json, i.tags_json FROM items i LEFT JOIN items_search s ON s.item_id = i.id WHERE s.item_id IS NULL LIMIT 100"
        ).all();
        const missingRows = (missingRes && missingRes.results) || [];
        if (!missingRows.length) break;
        const stmts = [];
        for (const r of missingRows) {
          const sf = buildSearchFields(r);
          stmts.push(
            env.DB.prepare(
              "INSERT OR REPLACE INTO items_search (item_id, owner_id, category, source_platform, scene_type, is_todo, title, tags, merchant, location, body, search_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            ).bind(
              sf.item_id,
              sf.owner_id,
              sf.category,
              sf.source_platform,
              sf.scene_type,
              sf.is_todo,
              sf.title,
              sf.tags,
              sf.merchant,
              sf.location,
              sf.body,
              sf.search_text
            )
          );
        }
        await runWriteBatch(env, stmts);
        if (missingRows.length < 100) break;
      }
    } catch (_) {
      /* 回填失败不阻塞启动，下次查询仍可回退到 items 表 */
    }
    await writeSchemaVersion(env);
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
