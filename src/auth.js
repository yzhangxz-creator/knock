// 访问口令校验。先做 SHA-256 等长摘要，再以恒定时间比对，避免通过长度或耗时猜测口令。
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

async function digestBytes(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text ?? "")));
  return new Uint8Array(buf);
}

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeBytesEqual(va, vb) {
  if (va.byteLength !== vb.byteLength) return false;
  if (crypto && crypto.subtle && typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(va, vb);
  }
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

export async function safeEqual(a, b) {
  const [va, vb] = await Promise.all([digestBytes(a), digestBytes(b)]);
  return constantTimeBytesEqual(va, vb);
}

// 统一计算鉴权状态与限流键：仅合法口令按口令哈希限流，未认证或错误口令按客户端 IP 限流，防止伪造随机口令绕过限流。
export async function evaluateAuth(request, env) {
  const expected = env && env.APP_TOKEN ? String(env.APP_TOKEN).trim() : "";
  const ipKey = "ip:" + clientIp(request);
  if (!expected) {
    return { configured: false, authenticated: false, rateKey: ipKey };
  }
  const given = readToken(request);
  if (!given) {
    return { configured: true, authenticated: false, rateKey: ipKey };
  }
  const [va, vb] = await Promise.all([digestBytes(given), digestBytes(expected)]);
  const authenticated = constantTimeBytesEqual(va, vb);
  return {
    configured: true,
    authenticated,
    rateKey: authenticated ? "tok:" + bytesToHex(va).slice(0, 24) : ipKey,
  };
}

export async function checkAuth(request, env, requestId) {
  const result = await evaluateAuth(request, env);
  if (!result.configured) return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token", requestId);
  if (!result.authenticated) return fail("访问口令不正确", 401, "unauthorized", requestId);
  return null;
}

export async function rateLimitKey(request, env) {
  if (env) return (await evaluateAuth(request, env)).rateKey;
  const token = readToken(request);
  if (token) return "tok:" + (await sha256Hex(token)).slice(0, 24);
  return "ip:" + clientIp(request);
}
