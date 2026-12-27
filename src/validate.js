// 请求字段校验。失败时抛出带 code 的错误，由路由层转成结构化响应。
import { CATEGORIES, EXPENSE_SUBCATEGORIES, BOOKMARK_SUBCATEGORIES, TODO_SUBCATEGORIES } from "./deepseek.js";
import { SCENE_TYPES, SOURCE_PLATFORMS } from "./clean.js";
import { httpError } from "./http.js";

const ALL_SUBCATEGORIES = [...new Set([...EXPENSE_SUBCATEGORIES, ...BOOKMARK_SUBCATEGORIES, ...TODO_SUBCATEGORIES])];

export const ITEM_STATUSES = ["open", "done"];
export const PARSE_STATUSES = ["parsed", "pending_reparse", "fallback"];
export const MAX_TEXT_LENGTH = 12000;

export function validationError(message, code) {
  return httpError(message, 400, code || "validation_error");
}

export function strField(v, max) {
  if (v === null || v === undefined || typeof v === "object") return "";
  return String(v).trim().slice(0, max);
}

export function parseExpectedVersion(body, request) {
  let raw;
  if (body && body.version !== undefined && body.version !== null && body.version !== "") raw = body.version;
  else {
    const header = request && request.headers ? request.headers.get("If-Match") : "";
    if (header) raw = String(header).trim().replace(/^W\//, "").replace(/^"+|"+$/g, "");
  }
  if (raw === undefined || raw === null || raw === "") return null;
  let n;
  if (typeof raw === "number") n = raw;
  else if (typeof raw === "string") {
    const trimmed = raw.trim();
    n = /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
  } else {
    n = NaN;
  }
  if (!Number.isInteger(n) || n < 1) throw validationError("version 必须是从 1 开始的整数", "invalid_version");
  return n;
}

export function validateIngestBody(body) {
  let text = body && (body.text ?? body.content ?? body.ocr);
  if (Array.isArray(text)) text = text.join("\n");
  text = typeof text === "string" ? text.trim() : text == null ? "" : String(text).trim();
  if (!text) throw validationError("没有收到要归档的文字", "empty_text");
  if (text.length > MAX_TEXT_LENGTH) text = text.slice(0, MAX_TEXT_LENGTH);
  const source = String((body && body.source) || "web").slice(0, 40);
  return { text, source };
}

export function validatePatchBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw validationError("请求内容格式不正确", "invalid_body");
  }
  if (body.category !== undefined && !CATEGORIES.includes(body.category)) {
    throw validationError("分类不正确", "invalid_category");
  }
  if (body.subcategory !== undefined) {
    const sub = typeof body.subcategory === "string" ? body.subcategory.trim() : "";
    if (!sub || !ALL_SUBCATEGORIES.includes(sub)) {
      throw validationError("二级分类不正确", "invalid_subcategory");
    }
  }
  if (body.tags !== undefined && typeof body.tags !== "string" && !Array.isArray(body.tags)) {
    throw validationError("标签格式不正确", "invalid_tags");
  }
  if (body.status !== undefined && !ITEM_STATUSES.includes(body.status)) {
    throw validationError("状态不正确", "invalid_status");
  }
  if (body.raw_text !== undefined) {
    if (typeof body.raw_text !== "string") throw validationError("原文必须是文字", "invalid_raw_text");
    if (!body.raw_text.trim()) throw validationError("原文不能为空", "empty_text");
    if (body.raw_text.length > MAX_TEXT_LENGTH) throw validationError("原文过长", "text_too_long");
  }
  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") throw validationError("原文必须是文字", "invalid_raw_text");
    if (body.notes.length > MAX_TEXT_LENGTH) throw validationError("原文过长", "text_too_long");
  }
  if (body.title !== undefined && typeof body.title !== "string" && typeof body.title !== "number") {
    throw validationError("标题格式不正确", "invalid_title");
  }
  if (body.due_at !== undefined && body.due_at !== null && body.due_at !== "") {
    if (typeof body.due_at !== "string") throw validationError("时间格式不正确", "invalid_due_at");
    const t = Date.parse(body.due_at);
    if (!Number.isFinite(t)) throw validationError("时间格式不正确", "invalid_due_at");
  }
  if (body.data !== undefined && (typeof body.data !== "object" || Array.isArray(body.data) || body.data === null)) {
    throw validationError("结构化字段格式不正确", "invalid_data");
  }
  return body;
}

export function parseListQuery(url) {
  const category = url.searchParams.get("category") || "all";
  if (category !== "all" && !CATEGORIES.includes(category)) {
    throw validationError("分类不正确", "invalid_category");
  }
  const status = url.searchParams.get("status") || "all";
  if (status !== "all" && !ITEM_STATUSES.includes(status)) {
    throw validationError("状态不正确", "invalid_status");
  }
  const subcategory = url.searchParams.get("subcategory") || "all";
  if (subcategory !== "all" && !ALL_SUBCATEGORIES.includes(subcategory)) {
    throw validationError("二级分类不正确", "invalid_subcategory");
  }
  const platformRaw = String(url.searchParams.get("platform") || "").trim();
  const platform = !platformRaw || platformRaw === "all" ? "" : platformRaw;
  if (platform && !SOURCE_PLATFORMS.includes(platform)) {
    throw validationError("来源平台不正确", "invalid_platform");
  }
  const sceneRaw = String(url.searchParams.get("scene_type") || "").trim();
  const scene_type = !sceneRaw || sceneRaw === "all" ? "" : sceneRaw;
  if (scene_type && !SCENE_TYPES.includes(scene_type)) {
    throw validationError("场景类型不正确", "invalid_scene_type");
  }
  const todoRaw = String(url.searchParams.get("todo_only") || "").trim().toLowerCase();
  const todo_only = todoRaw === "1" || todoRaw === "true";
  const limitRaw = parseInt(url.searchParams.get("limit") || "500", 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 500, 1), 1000);
  return {
    category,
    status,
    subcategory,
    platform,
    scene_type,
    todo_only,
    tag: url.searchParams.get("tag") || "",
    q: url.searchParams.get("q") || "",
    range: url.searchParams.get("range") || "all",
    limit,
  };
}
