// 敲敲 (Knock) V3 — 采集文本降噪、链接归一化与平台识别
// 不依赖 Node API，兼容 Cloudflare Workers 运行时。

export const SOURCE_PLATFORMS = ["小红书", "抖音", "公众号", "B站", "知乎", "微博", "网页", "其他"];
export const SCENE_TYPES = ["探店", "食谱", "工具", "攻略", "种草", "干货", "灵感", "其他"];

const PLATFORM_HOST_RULES = [
  { platform: "小红书", re: /(?:^|\.)(?:xhslink\.com|xiaohongshu\.com)$/i },
  { platform: "抖音", re: /(?:^|\.)(?:v\.douyin\.com|douyin\.com|iesdouyin\.com)$/i },
  { platform: "公众号", re: /(?:^|\.)mp\.weixin\.qq\.com$/i },
  { platform: "B站", re: /(?:^|\.)(?:b23\.tv|bilibili\.com)$/i },
  { platform: "知乎", re: /(?:^|\.)(?:zhihu\.com|zhuanlan\.zhihu\.com)$/i },
  { platform: "微博", re: /(?:^|\.)(?:weibo\.com|weibo\.cn)$/i },
];

const URL_RE = /https?:\/\/[^\s<>"'`，。！？；：、（）【】《》「」『』]+/gi;
const TRACKING_PARAM_RE = /^(?:utm_[a-z0-9_]*|fbclid|gclid)$/i;

const TRAILING_PUNCT_RE = /[),.;:!?\]}>，。！？；：、）】》」』]+$/;

export function sanitizeHttpUrl(rawUrl) {
  let candidate = String(rawUrl || "").trim();
  if (!candidate) return "";
  candidate = candidate.replace(TRAILING_PUNCT_RE, "");
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch (_) {
    return "";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
  // 只移除常见广告追踪参数（utm_*、fbclid、gclid），绝不改动小红书/抖音短链或公众号/B站必需参数。
  const toDelete = [];
  for (const key of parsed.searchParams.keys()) {
    if (TRACKING_PARAM_RE.test(key)) toDelete.push(key);
  }
  for (const key of toDelete) parsed.searchParams.delete(key);
  return parsed.toString();
}

export function detectPlatform(text, url) {
  if (url) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      for (const rule of PLATFORM_HOST_RULES) {
        if (rule.re.test(host)) return rule.platform;
      }
    } catch (_) {
      /* ignore */
    }
  }
  const s = String(text || "");
  if (/打开「?小红书」?|小红书\s*App|小红书号|小红书笔记/i.test(s)) return "小红书";
  if (/打开\s*(?:Dou音|抖音)|(?:Dou音|抖音)搜索|抖音号/i.test(s)) return "抖音";
  if (/微信公众号|公众号文章|mp\.weixin\.qq\.com/i.test(s)) return "公众号";
  if (/哔哩哔哩|bilibili|b23\.tv|B站/i.test(s)) return "B站";
  if (/知乎专栏|知乎回答|zhihu\.com/i.test(s)) return "知乎";
  if (/weibo\.com|weibo\.cn|新浪微博/i.test(s)) return "微博";
  if (url) return "网页";
  return "其他";
}

function extractBestUrl(text) {
  const raw = String(text || "");
  const matches = raw.match(URL_RE) || [];
  let firstValid = "";
  let changedParam = false;
  for (const m of matches) {
    const cleanRaw = m.replace(TRAILING_PUNCT_RE, "");
    const normalized = sanitizeHttpUrl(cleanRaw);
    if (!normalized) continue;
    if (normalized !== cleanRaw) changedParam = true;
    if (!firstValid) firstValid = normalized;
    try {
      const host = new URL(normalized).hostname.toLowerCase();
      if (PLATFORM_HOST_RULES.some((r) => r.re.test(host))) {
        return { url: normalized, changedParam };
      }
    } catch (_) {
      /* ignore */
    }
  }
  return { url: firstValid, changedParam };
}

// 分享口令与平台套话行
const SHARE_BOILERPLATE_LINE_RE =
  /^(?:复制本条信息[，,]?\s*打开「?小红书」?.*|复制此链接[，,]?\s*打开\s*(?:Dou音|抖音).*|长按复制此条消息.*|打开「?(?:小红书|抖音|Dou音|哔哩哔哩|B站|知乎)」?(?:App)?查看.*|小红书号[：:]\s*\S+|抖音号[：:]\s*\S+|微信号[：:]\s*\S+)$/i;

// 孤立的随机分享口令行（避免误删正常金额如 ¥38.00 或 AI/LLM、10:30am、12/2026、99/100）
const SHARE_CODE_LINE_RE =
  /^(?:\d+(?:\.\d+)?\s+(?=[A-Za-z0-9:/@._\- ]*[:/])[A-Za-z0-9:/@._\- ]{2,28}|[¥￥][A-Za-z0-9]{6,}[¥￥]|[A-Za-z0-9]{1,3}:\/[A-Za-z0-9]{3,}(?:\s+[A-Za-z0-9]{2,})?)$/;

// 行内可安全剥离的分享套话片段
const INLINE_BOILERPLATE_RES = [
  /复制本条信息[，,]?\s*打开「?小红书」?\s*App\s*查看精彩内容[！!]?/gi,
  /复制此链接[，,]?\s*打开\s*(?:Dou音|抖音)\s*搜索[，,]?\s*(?:直接观看视频[！!]?)?/gi,
  /长按复制此条消息[，,]?\s*(?:打开(?:抖音|小红书|Dou音)[^。\n]*)?/gi,
  /[¥￥][A-Za-z0-9]{6,}[¥￥]/g,
  /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\s*[A-Za-z0-9]{8,}\s*[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu,
  /^\d{1,3}\s+(?=.*发布了一篇小红书笔记)/,
];

// iOS 截屏 OCR 状态栏与 App 底部导航噪声（仅 source === "ios-shortcut" 启用）
const IOS_STATUS_LINE_RE =
  /^(?:(?:上午|下午)?\s*\d{1,2}:\d{2}\s*(?:AM|PM)?|5G|4G|3G|LTE|Wi-?Fi|WLAN|\d{1,3}%|[•●○●]{3,})$/i;

const IOS_CHROME_WORDS = new Set([
  "首页",
  "购物",
  "消息",
  "我",
  "说点什么...",
  "说点什么…",
  "说点什么",
  "关注",
  "已关注",
  "赞",
  "点赞",
  "收藏",
  "评论",
  "分享",
  "发弹幕",
  "发现",
  "商城",
  "朋友",
  "同城",
  "推荐",
  "附近",
  "写评论",
  "发评论",
  "展开全文",
  "收起",
]);

function normalizeLineForChrome(line) {
  return line.replace(/\s+/g, "").replace(/[·•|丨]+/g, "");
}

export function cleanIngestText(rawText, source) {
  const original = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!original) {
    return { cleanedText: "", url: "", sourcePlatform: "其他", hadNoise: false };
  }
  const { url, changedParam } = extractBestUrl(original);
  const sourcePlatform = detectPlatform(original, url);
  const isIosOcr = String(source || "").trim().toLowerCase() === "ios-shortcut";
  let hadNoise = changedParam;

  const lines = original.split("\n");
  const kept = [];
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      if (kept.length && kept[kept.length - 1] !== "") kept.push("");
      continue;
    }
    if (SHARE_BOILERPLATE_LINE_RE.test(line)) {
      hadNoise = true;
      continue;
    }
    if (SHARE_CODE_LINE_RE.test(line)) {
      hadNoise = true;
      continue;
    }
    if (isIosOcr) {
      if (IOS_STATUS_LINE_RE.test(line)) {
        hadNoise = true;
        continue;
      }
      const compact = normalizeLineForChrome(line);
      if (IOS_CHROME_WORDS.has(line) || IOS_CHROME_WORDS.has(compact)) {
        hadNoise = true;
        continue;
      }
    }
    // 剥离行内分享套话与口令
    let next = line;
    for (const re of INLINE_BOILERPLATE_RES) {
      const replaced = next.replace(re, " ");
      if (replaced !== next) {
        hadNoise = true;
        next = replaced;
      }
    }
    next = next.replace(/[ \t]{2,}/g, " ").trim();
    if (!next) {
      hadNoise = true;
      continue;
    }
    kept.push(next);
  }

  while (kept.length && kept[kept.length - 1] === "") kept.pop();
  const cleaned = kept.join("\n").trim();
  return {
    cleanedText: cleaned || original,
    url,
    sourcePlatform,
    hadNoise,
  };
}
