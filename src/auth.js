// 访问口令校验。比较前先做 SHA-256，避免通过耗时猜测口令。
import { fail, clientIp } from "./http.js";
import { sha256Hex } from "./hash.js";

export function readToken(request) {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const x = request.headers.get("X-App-Token");
  if (x) return x.trim();
  return "";
}

export async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

export async function checkAuth(request, env, requestId) {
  const expected = env && env.APP_TOKEN ? String(env.APP_TOKEN) : "";
  if (!expected) return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token", requestId);
  const given = readToken(request);
  if (!given || !(await safeEqual(given, expected))) return fail("访问口令不正确", 401, "unauthorized", requestId);
  return null;
}

export async function rateLimitKey(request) {
  const token = readToken(request);
  if (token) return "tok:" + (await sha256Hex(token)).slice(0, 24);
  return "ip:" + clientIp(request);
}
