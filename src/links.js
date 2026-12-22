// 从文字或剪贴板里提取可识别链接。只接受公众号、小红书、抖音等已知来源，其余忽略。

const URL_FIND = /https?:\/\/[^\s<>"'，。；、]+/gi;

const RULES = [
  { platform: "微信", kind: "wechat", test: (u) => /(^|\.)mp\.weixin\.qq\.com$/i.test(u.hostname) },
  { platform: "小红书", kind: "xiaohongshu", test: (u) => /(^|\.)xiaohongshu\.com$/i.test(u.hostname) || /(^|\.)xhslink\.com$/i.test(u.hostname) },
  { platform: "抖音", kind: "douyin", test: (u) => /(^|\.)douyin\.com$/i.test(u.hostname) || /(^|\.)iesdouyin\.com$/i.test(u.hostname) },
  { platform: "哔哩哔哩", kind: "bilibili", test: (u) => /(^|\.)bilibili\.com$/i.test(u.hostname) || /(^|\.)b23\.tv$/i.test(u.hostname) },
];

function cleanUrl(raw) {
  return String(raw || "")
    .trim()
    .replace(/[)\].,，。；;！!？?]+$/g, "")
    .slice(0, 500);
}

export function parseAllowedUrl(raw) {
  const href = cleanUrl(raw);
  if (!href) return null;
  let parsed;
  try {
    parsed = new URL(href);
  } catch (_) {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  const rule = RULES.find((r) => r.test(parsed));
  if (!rule) return null;
  return { url: parsed.toString(), platform: rule.platform, kind: rule.kind };
}

export function extractAllowedLinks(...parts) {
  const found = [];
  const seen = new Set();
  for (const part of parts) {
    const text = String(part || "");
    const matches = text.match(URL_FIND) || [];
    const direct = parseAllowedUrl(text);
    const list = direct ? [direct.url, ...matches] : matches;
    for (const m of list) {
      const item = parseAllowedUrl(m);
      if (!item || seen.has(item.url)) continue;
      seen.add(item.url);
      found.push(item);
    }
  }
  return found;
}

export function firstAllowedLink(...parts) {
  return extractAllowedLinks(...parts)[0] || null;
}

export function isWechatArticleUrl(url) {
  const item = parseAllowedUrl(url);
  return !!(item && item.kind === "wechat");
}

export function isDouyinUrl(url) {
  const item = parseAllowedUrl(url);
  return !!(item && item.kind === "douyin");
}

export function isXiaohongshuUrl(url) {
  const item = parseAllowedUrl(url);
  return !!(item && item.kind === "xiaohongshu");
}
