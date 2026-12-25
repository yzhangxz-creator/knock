// 轻量滑动窗口限流：按访问口令或 IP 计数。Worker 隔离实例内生效。

const buckets = new Map();

export function resetRateLimitForTests() {
  buckets.clear();
}

export function checkRateLimit(key, env) {
  const maxRaw = env && env.RATE_LIMIT_MAX != null ? Number(env.RATE_LIMIT_MAX) : 120;
  const windowRaw = env && env.RATE_LIMIT_WINDOW_MS != null ? Number(env.RATE_LIMIT_WINDOW_MS) : 60000;
  const max = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 120;
  const windowMs = Number.isFinite(windowRaw) && windowRaw > 0 ? windowRaw : 60000;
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
