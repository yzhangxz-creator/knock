// 请求字段校验。失败时抛出带 code 的错误，由路由层转成结构化响应。
import { CATEGORIES, subcategoriesFor, EXPENSE_SUBCATEGORIES, BOOKMARK_SUBCATEGORIES, TODO_SUBCATEGORIES } from "./deepseek.js";
import { imageFromJsonBody, normalizeImageInput } from "./image.js";
import { firstAllowedLink } from "./links.js";

const ALL_SUBCATEGORIES = [...new Set([...EXPENSE_SUBCATEGORIES, ...BOOKMARK_SUBCATEGORIES, ...TODO_SUBCATEGORIES])];

export const ITEM_STATUSES = ["open", "done"];
export const PARSE_STATUSES = ["parsed", "pending_reparse", "fallback"];
export const MAX_TEXT_LENGTH = 12000;

export function validationError(message, code) {
  const err = new Error(message);
  err.code = code || "validation_error";
  err.status = 400;
  return err;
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
  const n = typeof raw === "number" ? raw : parseInt(String(raw).trim(), 10);
  if (!Number.isInteger(n) || n < 1) throw validationError("version 必须是从 1 开始的整数", "invalid_version");
  return n;
}

export function validateIngestBody(body) {
  let text = body && (body.text ?? body.content ?? body.ocr);
  if (Array.isArray(text)) text = text.join("\n");
  text = typeof text === "string" ? text.trim() : text == null ? "" : String(text).trim();
  let image = null;
  try {
    if (body && body._image) image = body._image;
    else if (body && body._image_bytes) image = normalizeImageInput({ bytes: body._image_bytes });
    else image = imageFromJsonBody(body);
  } catch (e) {
    throw validationError(e.message, e.code || "invalid_image");
  }
  const clipboard = String((body && (body.clipboard ?? body.pasteboard ?? body.link_text)) || "").slice(0, 4000);
  const explicitUrl = String((body && (body.url ?? body.link ?? body.source_url)) || "").trim();
  const link = firstAllowedLink(explicitUrl, clipboard, text);
  if (!text && !image && !link) throw validationError("没有收到要归档的文字", "empty_text");
  if (!text && image) text = "（截图）";
  if (!text && link) text = link.url;
  if (text.length > MAX_TEXT_LENGTH) text = text.slice(0, MAX_TEXT_LENGTH);
  const source = String((body && body.source) || "web").slice(0, 40);
  return { text, source, image, clipboard, link };
}

export function validatePatchBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw validationError("请求内容格式不正确", "invalid_body");
  }
  if (body.category !== undefined && !CATEGORIES.includes(body.category)) {
    throw validationError("分类不正确", "invalid_category");
  }
  if (body.subcategory !== undefined) {
    const sub = String(body.subcategory || "").trim();
    const allowed = body.category ? subcategoriesFor(body.category, body.raw_text || "") : ALL_SUBCATEGORIES;
    if (!sub || (!allowed.includes(sub) && !ALL_SUBCATEGORIES.includes(sub))) {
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
  if (body.title !== undefined && typeof body.title !== "string" && typeof body.title !== "number") {
    throw validationError("标题格式不正确", "invalid_title");
  }
  if (body.due_at !== undefined && body.due_at !== null && body.due_at !== "") {
    const t = Date.parse(String(body.due_at));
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
  const limitRaw = parseInt(url.searchParams.get("limit") || "500", 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 500, 1), 1000);
  return {
    category,
    status,
    subcategory,
    tag: url.searchParams.get("tag") || "",
    q: url.searchParams.get("q") || "",
    range: url.searchParams.get("range") || "all",
    limit,
  };
}
