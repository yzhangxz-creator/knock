// 敲敲 (Knock) — Cloudflare Worker 入口
import { sanitizeRequestId, withRequestId, fail } from "./http.js";
import { handleRequest, logRequest } from "./router.js";

export default {
  async fetch(request, env, ctx) {
    const requestId = sanitizeRequestId(request.headers.get("X-Request-Id"));
    const started = Date.now();
    let response;
    let error;
    try {
      response = await handleRequest(request, env, ctx, requestId);
    } catch (e) {
      error = String((e && e.message) || e).slice(0, 160);
      response = fail("服务暂时不可用", 500, "internal_error", requestId);
    }
    response = withRequestId(response, requestId);
    logRequest({ requestId, request, status: response.status, ms: Date.now() - started, error });
    return response;
  },
};
