// 敲敲 (Knock) — Cloudflare Worker 入口
import { newRequestId, withRequestId, fail } from "./http.js";
import { handleRequest, logRequest } from "./router.js";

export default {
  async fetch(request, env, ctx) {
    const requestId = request.headers.get("X-Request-Id") || newRequestId();
    const started = Date.now();
    let response;
    try {
      response = await handleRequest(request, env, ctx, requestId);
    } catch (e) {
      const message = "服务暂时不可用";
      logRequest({
        requestId,
        request,
        status: 500,
        ms: Date.now() - started,
        error: String((e && e.message) || e).slice(0, 160),
      });
      response = fail(message, 500, "internal_error", requestId);
    }
    response = withRequestId(response, requestId);
    logRequest({ requestId, request, status: response.status, ms: Date.now() - started });
    return response;
  },
};
