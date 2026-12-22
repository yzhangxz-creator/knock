// 截图读写：校验格式与大小，D1 BLOB 读回时兼容 Array / Uint8Array / ArrayBuffer。

export const MAX_IMAGE_BYTES = 1800000;
export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export function blobToBytes(value) {
  if (!value) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return new Uint8Array(value);
  return null;
}

export function detectImageMime(bytes) {
  if (!bytes || bytes.length < 12) return "";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return "";
}

function decodeBase64(raw) {
  const s = String(raw || "")
    .trim()
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
    .replace(/\s+/g, "");
  if (!s) return null;
  try {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch (_) {
    return null;
  }
}

export function imageError(message, code) {
  const err = new Error(message);
  err.code = code || "invalid_image";
  err.status = 400;
  return err;
}

export function normalizeImageInput(input) {
  if (!input) return null;
  let bytes = null;
  if (input.bytes) bytes = blobToBytes(input.bytes);
  else if (typeof input === "string") bytes = decodeBase64(input);
  else if (typeof input.base64 === "string") bytes = decodeBase64(input.base64);
  else if (typeof input.image === "string") bytes = decodeBase64(input.image);
  if (!bytes || !bytes.length) throw imageError("截图内容无法读取", "invalid_image");
  if (bytes.length > MAX_IMAGE_BYTES) throw imageError("截图过大，请压缩后再上传", "image_too_large");
  const mime = detectImageMime(bytes);
  if (!mime) throw imageError("仅支持 JPEG、PNG、GIF、WebP 截图", "invalid_image");
  return { bytes, mime, byte_size: bytes.length };
}

export function imageFromJsonBody(body) {
  if (!body || typeof body !== "object") return null;
  const raw = body.image ?? body.image_base64 ?? body.screenshot;
  if (raw == null || raw === "") return null;
  if (typeof raw !== "string") throw imageError("截图格式不正确", "invalid_image");
  return normalizeImageInput(raw);
}

export function bytesToBase64(bytes) {
  const arr = blobToBytes(bytes);
  if (!arr) return "";
  let s = "";
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) {
    s += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
  }
  return btoa(s);
}

export function imageDataUrl(image) {
  if (!image || !image.bytes) return "";
  return "data:" + image.mime + ";base64," + bytesToBase64(image.bytes);
}
