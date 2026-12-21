// 内容哈希与原文规范化，用于短窗口去重。

export function normalizeRawText(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .trim()
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text || "")));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function contentHash(text) {
  return sha256Hex(normalizeRawText(text));
}

export function clipFirstLine(text, max = 24) {
  const line = String(text || "")
    .split(/\n/)
    .map((s) => s.trim())
    .find(Boolean) || "未命名";
  return line.length > max ? line.slice(0, max) + "…" : line;
}
