// HTTP 响应、请求 ID、结构化错误。日志里绝不写入访问口令或 API Key。

export function newRequestId() {
  try {
    return crypto.randomUUID();
  } catch (_) {
    return "req_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
}

export function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-App-Token, Idempotency-Key, If-Match, X-Request-Id",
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
  try {
    return JSON.parse(text);
  } catch (_) {
    const ct = request.headers.get("Content-Type") || "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(text);
      return Object.fromEntries(params.entries());
    }
    const err = new Error("请求内容不是有效的 JSON");
    err.code = "invalid_json";
    throw err;
  }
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
