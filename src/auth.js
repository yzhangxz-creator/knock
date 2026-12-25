// 访问口令校验。先做 SHA-256 等长摘要，再以恒定时间比对，避免通过长度或耗时猜测口令。
// 多用户：APP_TOKEN 仍认证为 owner；朋友用自己的口令登录。口令全局唯一，只保存哈希。
import { fail, clientIp, httpError } from "./http.js";
import { sha256Hex } from "./hash.js";
import { ensureSchema, OWNER_USER_ID } from "./schema.js";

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

export function normalizeInviteCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

export async function hashInviteCode(code) {
  return sha256Hex(normalizeInviteCode(code));
}

export async function hashPassword(password) {
  return sha256Hex(String(password || "").trim());
}

function appTokenOf(env) {
  return env && env.APP_TOKEN ? String(env.APP_TOKEN).trim() : "";
}

async function findUserByPasswordHash(env, passwordHash) {
  if (!env || !env.DB || !passwordHash) return null;
  const row = await env.DB.prepare("SELECT id, password_hash FROM users WHERE password_hash = ?").bind(passwordHash).first();
  if (!row || !row.id) return null;
  const stored = String(row.password_hash || "");
  if (!(await safeEqual(stored, passwordHash))) return null;
  if (String(row.id) === OWNER_USER_ID) return null;
  return { id: String(row.id) };
}

async function passwordTaken(env, password, passwordHash) {
  const expected = appTokenOf(env);
  if (expected && (await safeEqual(password, expected))) return true;
  if (!env || !env.DB) return false;
  const row = await env.DB.prepare("SELECT id FROM users WHERE password_hash = ?").bind(passwordHash).first();
  return Boolean(row && row.id);
}

async function unclaimInvite(env, codeHash, userId) {
  try {
    await env.DB.prepare("UPDATE invite_codes SET used_at = NULL, used_by = NULL WHERE code_hash = ? AND used_by = ?")
      .bind(codeHash, userId)
      .run();
  } catch (_) {
    /* 回滚失败时仍返回注册失败，避免重复开户 */
  }
}

export async function registerWithInvite(env, body) {
  if (!env || !env.DB) throw httpError("服务端还没有绑定 D1 数据库（绑定名需为 DB）", 500, "no_db");
  await ensureSchema(env);

  const inviteCode = normalizeInviteCode(body && (body.invite_code ?? body.inviteCode ?? body.code));
  const password = String((body && (body.password ?? body.token)) || "").trim();
  if (!inviteCode) throw httpError("请输入邀请码", 400, "invalid_invite");
  if (!password) throw httpError("请设置访问口令", 400, "invalid_password");

  const passwordHash = await hashPassword(password);
  if (await passwordTaken(env, password, passwordHash)) {
    throw httpError("这个口令已被使用，请换一个", 409, "password_taken");
  }

  const codeHash = await hashInviteCode(inviteCode);
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();
  const claim = await env.DB.prepare(
    "UPDATE invite_codes SET used_at = ?, used_by = ? WHERE code_hash = ? AND used_at IS NULL"
  )
    .bind(now, userId, codeHash)
    .run();
  if (!claim || !claim.meta || Number(claim.meta.changes) !== 1) {
    throw httpError("邀请码无效或已使用", 400, "invalid_invite");
  }

  try {
    await env.DB.prepare("INSERT INTO users (id, password_hash, created_at) VALUES (?, ?, ?)")
      .bind(userId, passwordHash, now)
      .run();
  } catch (e) {
    await unclaimInvite(env, codeHash, userId);
    const msg = String((e && e.message) || e);
    if (/unique/i.test(msg)) throw httpError("这个口令已被使用，请换一个", 409, "password_taken");
    throw e;
  }

  return { userId, password };
}

// 统一计算鉴权状态与限流键：仅合法口令按口令哈希限流，未认证或错误口令按客户端 IP 限流，防止伪造随机口令绕过限流。
export async function evaluateAuth(request, env) {
  const expected = appTokenOf(env);
  const ipKey = "ip:" + clientIp(request);
  if (!expected) {
    return { configured: false, authenticated: false, rateKey: ipKey, ownerId: "" };
  }
  const given = readToken(request);
  if (!given) {
    return { configured: true, authenticated: false, rateKey: ipKey, ownerId: "" };
  }
  const [va, vb] = await Promise.all([digestBytes(given), digestBytes(expected)]);
  if (constantTimeBytesEqual(va, vb)) {
    return {
      configured: true,
      authenticated: true,
      rateKey: "tok:" + bytesToHex(va).slice(0, 24),
      ownerId: OWNER_USER_ID,
    };
  }

  try {
    if (env && env.DB) await ensureSchema(env);
    const passwordHash = bytesToHex(va);
    const user = await findUserByPasswordHash(env, passwordHash);
    if (user) {
      return {
        configured: true,
        authenticated: true,
        rateKey: "tok:" + passwordHash.slice(0, 24),
        ownerId: user.id,
      };
    }
  } catch (_) {
    /* 用户表尚未就绪时按未认证处理 */
  }

  return {
    configured: true,
    authenticated: false,
    rateKey: ipKey,
    ownerId: "",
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
