-- 敲敲 (Knock) D1 数据库结构
-- 执行：npx wrangler d1 execute knock-db --remote --file=./schema.sql
-- 或在 Cloudflare 控制台 D1 数据库的 Console 里粘贴执行。可重复执行，不会清空已有数据。
-- V2 的 version / parse_status / content_hash / status / subcategory 等元数据写在 data_json 内，
-- 不新增必填列，已有行无需手工迁移。Worker 启动后会执行 CREATE TABLE IF NOT EXISTS。
-- 截图保存在 item_images（D1 BLOB），不另开 R2 / KV。单张上限约 1.8MB，低于 D1 单行 2MB 限制。

CREATE TABLE IF NOT EXISTS items (
  id          TEXT PRIMARY KEY,                 -- 记录 ID（UUID）
  category    TEXT NOT NULL,                    -- expense / article / diary / english
  raw_text    TEXT NOT NULL,                    -- 原始输入文本（OCR 或手动粘贴）
  data_json   TEXT NOT NULL DEFAULT '{}',       -- AI 结构化结果（JSON）
  tags_json   TEXT NOT NULL DEFAULT '[]',       -- 标签数组（JSON，不带 #）
  source      TEXT NOT NULL DEFAULT 'web',      -- 来源：web / ios-shortcut / ios-url
  created_at  TEXT NOT NULL,                    -- 创建时间（ISO 8601 UTC）
  updated_at  TEXT NOT NULL                     -- 更新时间（ISO 8601 UTC）
);

CREATE TABLE IF NOT EXISTS item_images (
  item_id     TEXT PRIMARY KEY,                 -- 对应 items.id
  mime        TEXT NOT NULL,                    -- image/jpeg 等
  bytes       BLOB NOT NULL,                    -- 截图二进制
  byte_size   INTEGER NOT NULL,                 -- 字节数
  created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_category_created ON items (category, created_at DESC);
