// 轻量滑动窗口限流：按访问口令或 IP 计数。Worker 隔离实例内生效。

const buckets = new Map();

export function resetRateLimitForTests() {
  buckets.clear();
}

export function checkRateLimit(key, env, limits) {
  const fallbackMax = limits && Number(limits.max) > 0 ? Number(limits.max) : 120;
  const fallbackWindow = limits && Number(limits.windowMs) > 0 ? Number(limits.windowMs) : 60000;
  const maxEnv = (limits && limits.maxEnv) || "RATE_LIMIT_MAX";
  const windowEnv = (limits && limits.windowEnv) || "RATE_LIMIT_WINDOW_MS";
  const maxRaw = env && env[maxEnv] != null ? Number(env[maxEnv]) : fallbackMax;
  const windowRaw = env && env[windowEnv] != null ? Number(env[windowEnv]) : fallbackWindow;
  const max = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : fallbackMax;
  const windowMs = Number.isFinite(windowRaw) && windowRaw > 0 ? windowRaw : fallbackWindow;
  const now = Date.now();
  let hits = buckets.get(key) || [];
  hits = hits.filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    const retryAfter = Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000));
    buckets.delete(key);
    buckets.set(key, hits);
    return { ok: false, retryAfter, remaining: 0 };
  }
  hits.push(now);
  buckets.delete(key);
  buckets.set(key, hits);
  while (buckets.size > 5000) {
    const first = buckets.keys().next().value;
    buckets.delete(first);
  }
  return { ok: true, retryAfter: 0, remaining: Math.max(0, max - hits.length) };
}
