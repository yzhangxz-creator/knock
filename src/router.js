// 路由：健康检查、鉴权、限流、条目 CRUD、导出与复盘。
import { HTML } from "./html.js";
import { APP_VERSION } from "./version.js";
import { clientIp, corsHeaders, fail, htmlResponse, json, logEvent, readJsonBody } from "./http.js";
import { evaluateAuth, registerWithInvite } from "./auth.js";
import { checkRateLimit } from "./rate-limit.js";
import { dbError, dbMissing, ensureSchema, withOwner } from "./schema.js";
import { parseListQuery } from "./validate.js";
import {
  exportMarkdown,
  ingestItem,
  listItems,
  patchItem,
  removeItem,
  reparseItem,
  reviewItems,
} from "./service.js";
import { personalCalendar } from "./calendar.js";
import { getItem, pingDb } from "./repo.js";
import {
  createProject,
  patchTripExpenseWithBoard,
  projectBoard,
  setActiveProjectAndOverview,
  tripOverview,
  updateProject,
} from "./trips.js";

function shortcutIcloudUrl(env) {
  const raw = env && env.SHORTCUT_ICLOUD_URL ? String(env.SHORTCUT_ICLOUD_URL).trim() : "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return "";
    if (url.hostname !== "www.icloud.com" && url.hostname !== "icloud.com") return "";
    if (!url.pathname.startsWith("/shortcuts/")) return "";
    return url.toString();
  } catch (_) {
    return "";
  }
}

function bytesToBase64(bytes) {
  const parts = [];
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
  }
  return btoa(parts.join(""));
}

function decodePathParam(raw) {
  try {
    return decodeURIComponent(raw);
  } catch (_) {
    return null;
  }
}

function serviceError(e, requestId) {
  if (e && e.status === 409) {
    return fail(e.message, 409, e.code || "conflict", requestId, { item: e.item });
  }
  if (e && e.status) return fail(e.message, e.status, e.code || "error", requestId);
  if (e && e.code === "invalid_json") return fail(e.message, 400, "invalid_json", requestId);
  return dbError(e, requestId);
}

async function handleHealth(env, requestId) {
  let db = "error";
  try {
    if (env && env.DB) {
      await ensureSchema(env);
      await pingDb(env);
      db = "ok";
    }
  } catch (_) {
    db = "error";
  }
  return json({ ok: true, version: APP_VERSION, db, timestamp: new Date().toISOString() });
}

async function withDb(env, requestId, fn) {
  const missing = dbMissing(env, requestId);
  if (missing) return missing;
  try {
    await ensureSchema(env);
    return await fn();
  } catch (e) {
    return serviceError(e, requestId);
  }
}

export async function handleRequest(request, env, ctx, requestId) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (method === "OPTIONS" && path.startsWith("/api/")) {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (path === "/api/health" && method === "GET") {
    return handleHealth(env, requestId);
  }

  if (path.startsWith("/api/")) {
    if (path === "/api/register" && method === "POST") {
      if (!env || !env.APP_TOKEN || !String(env.APP_TOKEN).trim()) {
        return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token", requestId);
      }
      const limitedRegister = checkRateLimit("ip:" + clientIp(request), env);
      if (!limitedRegister.ok) {
        const res = fail("请求太频繁，请稍后再试", 429, "rate_limited", requestId, {
          retry_after: limitedRegister.retryAfter,
        });
        const headers = new Headers(res.headers);
        headers.set("Retry-After", String(limitedRegister.retryAfter));
        return new Response(res.body, { status: 429, headers });
      }
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        await registerWithInvite(env, body);
        return json({ ok: true });
      });
    }

    const auth = await evaluateAuth(request, env);
    const limited = checkRateLimit(auth.rateKey, env);
    if (!limited.ok) {
      const res = fail("请求太频繁，请稍后再试", 429, "rate_limited", requestId, {
        retry_after: limited.retryAfter,
      });
      const headers = new Headers(res.headers);
      headers.set("Retry-After", String(limited.retryAfter));
      return new Response(res.body, { status: 429, headers });
    }

    if (!auth.configured) return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token", requestId);
    if (!auth.authenticated) return fail("访问口令不正确", 401, "unauthorized", requestId);

    env = withOwner(env, auth.ownerId);

    if (path === "/api/auth" && method === "GET") {
      return json({ ok: true, version: APP_VERSION, shortcut_icloud_url: shortcutIcloudUrl(env) });
    }

    if (path === "/api/config" && method === "GET") {
      return json({ ok: true, shortcut_icloud_url: shortcutIcloudUrl(env) });
    }

    if (path === "/api/transcribe" && method === "POST") {
      if (!env || !env.AI || typeof env.AI.run !== "function") {
        return fail("语音识别未启用，请在 Worker 绑定 AI", 503, "ai_not_bound", requestId);
      }
      const maxBytes = 10 * 1024 * 1024;
      const contentLength = Number(request.headers.get("Content-Length"));
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        return fail("音频过长（上限 10MB）", 413, "audio_too_large", requestId);
      }
      let buf;
      try {
        buf = await request.arrayBuffer();
      } catch (_) {
        return fail("音频读取失败", 400, "invalid_audio", requestId);
      }
      if (!buf || !buf.byteLength) {
        return fail("没有收到音频数据", 400, "empty_audio", requestId);
      }
      if (buf.byteLength > maxBytes) {
        return fail("音频过长（上限 10MB）", 413, "audio_too_large", requestId);
      }
      try {
        const base64 = bytesToBase64(new Uint8Array(buf));
        const res = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
          audio: base64,
          language: "zh",
        });
        const text = String((res && res.text) || "").trim();
        return json({ ok: true, text, language: (res && res.language) || "zh" });
      } catch (e) {
        logEvent({
          ts: new Date().toISOString(),
          requestId,
          level: "error",
          code: "transcribe_failed",
          error: String((e && e.message) || e).slice(0, 300),
        });
        return fail("语音识别失败，请稍后重试", 502, "transcribe_failed", requestId);
      }
    }

    if ((path === "/api/ingest" || path === "/api/analyze" || path === "/api/deepseek") && method === "POST") {
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const result = await ingestItem(env, request, body);
        return json({
          ok: true,
          item: result.item,
          items: result.items || (result.item ? [result.item] : []),
          notification: result.notification,
          deduplicated: !!result.deduplicated,
        });
      });
    }

    if (path === "/api/trips" && method === "GET") {
      return withDb(env, requestId, async () => {
        const data = await tripOverview(env);
        return json({ ok: true, projects: data.projects, active_project_id: data.active_project_id, active: data.active });
      });
    }

    if (path === "/api/trips" && method === "POST") {
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const project = await createProject(env, body);
        return json({ ok: true, project, active_project_id: project.id });
      });
    }

    if (path === "/api/trips/active" && method === "POST") {
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const id = String((body && body.project_id) || "").trim();
        const data = await setActiveProjectAndOverview(env, id);
        return json({ ok: true, active_project_id: data.active_project_id, projects: data.projects, active: data.active });
      });
    }

    const tripBoard = path.match(/^\/api\/trips\/([^/]+)$/);
    if (tripBoard && method === "GET") {
      const id = decodePathParam(tripBoard[1]);
      if (id === null) return fail("请求路径格式不正确", 400, "invalid_path", requestId);
      return withDb(env, requestId, async () => {
        const board = await projectBoard(env, id);
        return json(Object.assign({ ok: true }, board));
      });
    }
    if (tripBoard && (method === "PATCH" || method === "PUT")) {
      const id = decodePathParam(tripBoard[1]);
      if (id === null) return fail("请求路径格式不正确", 400, "invalid_path", requestId);
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const project = await updateProject(env, id, body);
        return json({ ok: true, project });
      });
    }

    const tripExpense = path.match(/^\/api\/trip-expenses\/([^/]+)$/);
    if (tripExpense && (method === "PATCH" || method === "PUT")) {
      const id = decodePathParam(tripExpense[1]);
      if (id === null) return fail("请求路径格式不正确", 400, "invalid_path", requestId);
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const { expense, board } = await patchTripExpenseWithBoard(env, id, body);
        return json({ ok: true, expense, board });
      });
    }

    if (path === "/api/calendar" && method === "GET") {
      return withDb(env, requestId, async () => {
        const query = parseListQuery(url);
        const data = await personalCalendar(env, query);
        return json({ ok: true, days: data.days, expenses: data.expenses });
      });
    }

    if (path === "/api/items" && method === "GET") {
      return withDb(env, requestId, async () => {
        const query = parseListQuery(url);
        const data = await listItems(env, query);
        return json({ ok: true, items: data.items, totals: data.totals, tags: data.tags });
      });
    }

    if (path === "/api/export" && method === "GET") {
      return withDb(env, requestId, async () => {
        const format = (url.searchParams.get("format") || "markdown").toLowerCase();
        if (format !== "markdown" && format !== "md") {
          return fail("仅支持 format=markdown", 400, "invalid_format", requestId);
        }
        const query = parseListQuery(url);
        const md = await exportMarkdown(env, query);
        return new Response(md, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Disposition": 'attachment; filename="knock.md"',
          },
        });
      });
    }

    if (path === "/api/review" && method === "POST") {
      return withDb(env, requestId, async () => {
        const body = await readJsonBody(request);
        const data = await reviewItems(env, body);
        return json(Object.assign({ ok: true }, data));
      });
    }

    const reparse = path.match(/^\/api\/items\/([^/]+)\/reparse$/);
    if (reparse && method === "POST") {
      const id = decodePathParam(reparse[1]);
      if (id === null) return fail("请求路径格式不正确", 400, "invalid_path", requestId);
      return withDb(env, requestId, async () => {
        const result = await reparseItem(env, id);
        return json({
          ok: true,
          item: result.item,
          items: result.items || (result.item ? [result.item] : []),
          notification: result.notification,
        });
      });
    }

    const m = path.match(/^\/api\/items\/([^/]+)$/);
    if (m) {
      const id = decodePathParam(m[1]);
      if (id === null) return fail("请求路径格式不正确", 400, "invalid_path", requestId);
      if (method === "GET") {
        return withDb(env, requestId, async () => {
          const item = await getItem(env, id);
          return item ? json({ ok: true, item }) : fail("记录不存在或已删除", 404, "not_found", requestId);
        });
      }
      if (method === "PATCH" || method === "PUT") {
        return withDb(env, requestId, async () => {
          const body = await readJsonBody(request);
          const item = await patchItem(env, id, body, request);
          return json({ ok: true, item }, 200, { ETag: '"' + item.version + '"' });
        });
      }
      if (method === "DELETE") {
        return withDb(env, requestId, async () => {
          await removeItem(env, id);
          return json({ ok: true, id });
        });
      }
    }
    return fail("接口不存在", 404, "not_found", requestId);
  }

  if ((path === "/" || path === "/index.html") && (method === "GET" || method === "HEAD")) {
    return htmlResponse(HTML);
  }
  if (path === "/favicon.ico") return new Response(null, { status: 204 });
  if (path === "/manifest.webmanifest") {
    return new Response(
      JSON.stringify({
        name: "敲敲",
        short_name: "敲敲",
        start_url: "/",
        display: "standalone",
        background_color: "#EEF5FF",
        theme_color: "#EEF5FF",
      }),
      { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } }
    );
  }

  return new Response("页面不存在", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export function logRequest({ requestId, request, status, ms, error }) {
  let pathname = "";
  try {
    pathname = new URL(request.url).pathname;
  } catch (_) {
    pathname = "";
  }
  logEvent({
    ts: new Date().toISOString(),
    requestId,
    method: request.method,
    path: pathname,
    status,
    ms,
    error: error || undefined,
  });
}
