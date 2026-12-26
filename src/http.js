// HTTP 响应、请求 ID、结构化错误。日志里绝不写入访问口令或 API Key。

const REQUEST_ID_RE = /^[a-zA-Z0-9._:-]{1,64}$/;

export function newRequestId() {
  try {
    return crypto.randomUUID();
  } catch (_) {
    return "req_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
}

export function sanitizeRequestId(raw) {
  const s = String(raw || "").trim();
  return REQUEST_ID_RE.test(s) ? s : newRequestId();
}

export function httpError(message, status = 400, code = "error", extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra && typeof extra === "object") Object.assign(err, extra);
  return err;
}

export function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-App-Token, Idempotency-Key, If-Match, X-Request-Id, X-Voice-Source, X-Voice-Language, X-Captured-At",
    "Access-Control-Expose-Headers": "X-Request-Id, Retry-After, ETag",
    "Access-Control-Max-Age": "86400",
  };
}

export function withRequestId(response, requestId) {
  const headers = new Headers(response.headers);
  headers.set("X-Request-Id", requestId);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
      extraHeaders
    ),
  });
}

export function fail(message, status, code, requestId, extra) {
  const body = {
    ok: false,
    error: {
      code: code || "error",
      message: String(message || "请求失败"),
      requestId: requestId || "",
    },
  };
  if (extra && typeof extra === "object") Object.assign(body, extra);
  // 快捷指令仍读取 notification 字段展示失败原因
  if (!body.notification) body.notification = "⚠️ " + body.error.message;
  return json(body, status || 400);
}

export function htmlResponse(html) {
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export function logEvent(entry) {
  try {
    console.log(JSON.stringify(entry));
  } catch (_) {
    /* 忽略日志失败 */
  }
}

export async function readJsonBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) return {};
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (_) {
    const ct = request.headers.get("Content-Type") || "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(text);
      return Object.fromEntries(params.entries());
    }
    throw httpError("请求内容不是有效的 JSON", 400, "invalid_json");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw httpError("请求内容格式不正确", 400, "invalid_body");
  }
  return parsed;
}

export function clientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For") ||
    "unknown"
  )
    .split(",")[0]
    .trim();
}
