-- 敲敲 (Knock) D1 数据库结构
-- 执行：npx wrangler d1 execute knock-db --remote --file=./schema.sql
-- 或在 Cloudflare 控制台 D1 数据库的 Console 里粘贴执行。可重复执行，不会清空已有数据。
-- V2 的 version / parse_status / content_hash / status / subcategory 等元数据写在 data_json 内，
-- 不新增必填列，已有行无需手工迁移。Worker 启动后会执行 CREATE TABLE IF NOT EXISTS。
-- 多用户：所有业务行按 owner_id 隔离。已有行默认归属 owner。邀请码只保存 SHA-256 哈希。

CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  password_hash  TEXT NOT NULL UNIQUE,
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invite_codes (
  code_hash  TEXT PRIMARY KEY,
  used_at    TEXT,
  used_by    TEXT
);

CREATE TABLE IF NOT EXISTS items (
  id          TEXT PRIMARY KEY,                 -- 记录 ID（UUID）
  category    TEXT NOT NULL,                    -- expense / article / diary / english
  raw_text    TEXT NOT NULL,                    -- 原始输入文本（OCR 或手动粘贴）
  data_json   TEXT NOT NULL DEFAULT '{}',       -- AI 结构化结果（JSON）
  tags_json   TEXT NOT NULL DEFAULT '[]',       -- 标签数组（JSON，不带 #）
  source      TEXT NOT NULL DEFAULT 'web',      -- 来源：web / ios-shortcut / ios-url
  created_at  TEXT NOT NULL,                    -- 创建时间（ISO 8601 UTC）
  updated_at  TEXT NOT NULL,                    -- 更新时间（ISO 8601 UTC）
  owner_id    TEXT NOT NULL DEFAULT 'owner'     -- 所属用户
);

CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_category_created ON items (category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_owner_created ON items (owner_id, created_at DESC);

-- 旅行多人记账。CREATE IF NOT EXISTS，不会改动已有 items 行。
-- 旧的个人记账继续只存在 items 中，没有 project_id 时照常显示。
-- 多人旅行是单个用户自己的分账，不是跨用户共享账本。

CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  members_json  TEXT NOT NULL DEFAULT '[]',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  owner_id      TEXT NOT NULL DEFAULT 'owner'
);

CREATE TABLE IF NOT EXISTS trip_expenses (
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
);

CREATE TABLE IF NOT EXISTS app_settings (
  owner_id  TEXT NOT NULL DEFAULT 'owner',
  key       TEXT NOT NULL,
  value     TEXT NOT NULL,
  PRIMARY KEY (owner_id, key)
);

CREATE INDEX IF NOT EXISTS idx_trip_expenses_project ON trip_expenses (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trip_expenses_item ON trip_expenses (item_id);
CREATE INDEX IF NOT EXISTS idx_projects_owner_updated ON projects (owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_trip_expenses_owner_project ON trip_expenses (owner_id, project_id, created_at DESC);

INSERT OR IGNORE INTO users (id, password_hash, created_at)
VALUES ('owner', '', '1970-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO invite_codes (code_hash, used_at, used_by) VALUES
  ('9139832e5c7694971cc59d50d761b9885acd0155ee47170b5c54056fa4368216', NULL, NULL),
  ('b148202df8e35f7e67ed237b0c6d27ff3238e0657c3adae37fa40b11313e6d59', NULL, NULL),
  ('6fac012532c85b9cca25e115e6fff4682a5dd70618182f0eb75ae21614f282b0', NULL, NULL),
  ('817a80820c545b7e9f08fd09c035c0a13313ae36ea837469325cb1b3d23e3688', NULL, NULL),
  ('cb6edf69ee2eae2e35767840d1ea3072eb9cc605145bc94045a283024726cd19', NULL, NULL);
