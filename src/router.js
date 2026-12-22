// 路由：健康检查、鉴权、限流、条目 CRUD、导出与复盘。
import { HTML } from "./html.js";
import { APP_VERSION } from "./version.js";
import { corsHeaders, fail, htmlResponse, json, logEvent, readIngestBody, readJsonBody } from "./http.js";
import { checkAuth, rateLimitKey } from "./auth.js";
import { checkRateLimit } from "./rate-limit.js";
import { dbError, dbMissing, ensureSchema } from "./schema.js";
import { parseListQuery } from "./validate.js";
import {
  buildDailyDigest,
  exportMarkdown,
  ingestItem,
  listItems,
  patchItem,
  removeItem,
  reparseItem,
  reviewItems,
} from "./service.js";
import { getItem, getItemImage, pingDb } from "./repo.js";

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
    const limited = checkRateLimit(await rateLimitKey(request), env);
    if (!limited.ok) {
      const res = fail("请求太频繁，请稍后再试", 429, "rate_limited", requestId, {
        retry_after: limited.retryAfter,
      });
      const headers = new Headers(res.headers);
      headers.set("Retry-After", String(limited.retryAfter));
      return new Response(res.body, { status: 429, headers });
    }

    const authFail = await checkAuth(request, env, requestId);
    if (authFail) return authFail;

    if (path === "/api/auth" && method === "GET") return json({ ok: true, version: APP_VERSION });

    if ((path === "/api/ingest" || path === "/api/analyze" || path === "/api/deepseek") && method === "POST") {
      return withDb(env, requestId, async () => {
        let body;
        try {
          body = await readIngestBody(request);
        } catch (e) {
          return fail(e.message, 400, e.code || "invalid_json", requestId);
        }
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

    if (path === "/api/items" && method === "GET") {
      return withDb(env, requestId, async () => {
        const query = parseListQuery(url);
        const data = await listItems(env, query);
        return json({ ok: true, items: data.items, totals: data.totals, tags: data.tags });
      });
    }

    if (path === "/api/digest" && method === "GET") {
      return withDb(env, requestId, async () => {
        const format = (url.searchParams.get("format") || "json").toLowerCase();
        const date = url.searchParams.get("date") || "";
        const data = await buildDailyDigest(env, { date, format });
        if (format === "html") {
          return new Response(data.html, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        return json({ ok: true, date: data.date, count: data.count, items: data.items });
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
        let body;
        try {
          body = await readJsonBody(request);
        } catch (e) {
          return fail(e.message, 400, e.code || "invalid_json", requestId);
        }
        const data = await reviewItems(env, body || {});
        return json(Object.assign({ ok: true }, data));
      });
    }

    const reparse = path.match(/^\/api\/items\/([^/]+)\/reparse$/);
    if (reparse && method === "POST") {
      const id = decodeURIComponent(reparse[1]);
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

    const imageMatch = path.match(/^\/api\/items\/([^/]+)\/image$/);
    if (imageMatch && method === "GET") {
      const id = decodeURIComponent(imageMatch[1]);
      return withDb(env, requestId, async () => {
        const image = await getItemImage(env, id);
        if (!image) return fail("这条记录没有截图", 404, "not_found", requestId);
        return new Response(image.bytes, {
          status: 200,
          headers: {
            "Content-Type": image.mime || "image/jpeg",
            "Cache-Control": "private, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      });
    }

    const m = path.match(/^\/api\/items\/([^/]+)$/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (method === "GET") {
        return withDb(env, requestId, async () => {
          const item = await getItem(env, id);
          return item ? json({ ok: true, item }) : fail("记录不存在或已删除", 404, "not_found", requestId);
        });
      }
      if (method === "PATCH" || method === "PUT") {
        return withDb(env, requestId, async () => {
          let body;
          try {
            body = await readJsonBody(request);
          } catch (e) {
            return fail(e.message, 400, e.code || "invalid_json", requestId);
          }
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
        background_color: "#FAF9F6",
        theme_color: "#FAF9F6",
      }),
      { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } }
    );
  }

  return new Response("页面不存在", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export function logRequest({ requestId, request, status, ms, error }) {
  const url = new URL(request.url);
  logEvent({
    ts: new Date().toISOString(),
    requestId,
    method: request.method,
    path: url.pathname,
    status,
    ms,
    error: error || undefined,
  });
}
