// 收藏结构化：清理截图界面杂字、校验原话、整理关键信息。
import { clipFirstLine } from "./hash.js";
import { firstAllowedLink } from "./links.js";

export const CONTENT_TYPES = ["post_screenshot", "image", "text", "video_link"];

const UI_EXACT =
  /^(关注|已关注|回关|说点什么[.…。]*|说点什么吧|评论|点赞|分享|收藏|转发|展开|展开全文|收起|作者|回复|写评论|留下你的想法吧.*|善语结善缘.*)$/;
const TIME_LINE = /^\d{1,2}:\d{2,4}$/;
const STATUS_LINE = /^(?:\d{1,2}:\d{2,4}|5G|4G|LTE|Wi-?Fi|\d{1,3}%)$/i;
const COUNT_LINE = /^\d{1,6}$/;
const URL_RE = /https?:\/\/[^\s]+/i;

function clip(v, max = 2000) {
  if (v === null || v === undefined || typeof v === "object") return "";
  return String(v).trim().slice(0, max);
}

export function cleanOcrNoise(text) {
  const lines = String(text || "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const kept = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (kept.length && kept[kept.length - 1] !== "") kept.push("");
      continue;
    }
    if (TIME_LINE.test(line) || STATUS_LINE.test(line) || UI_EXACT.test(line)) continue;
    if (COUNT_LINE.test(line)) continue;
    kept.push(line);
  }
  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractUrl(text) {
  const allowed = firstAllowedLink(text);
  if (allowed) return allowed.url;
  const m = String(text || "").match(URL_RE);
  if (!m) return "";
  return m[0].replace(/[)\].,，。；;]+$/, "").slice(0, 500);
}

export function detectPlatform(text, url) {
  const s = String(text || "") + " " + String(url || "");
  if (/小红书|xiaohongshu|xhslink|rednote/i.test(s)) return "小红书";
  if (/抖音|douyin|iesdouyin/i.test(s)) return "抖音";
  if (/微信|公众号|weixin|mp\.weixin/i.test(s)) return "微信";
  if (/微博|weibo/i.test(s)) return "微博";
  if (/知乎|zhihu/i.test(s)) return "知乎";
  if (/bilibili|哔哩哔哩|B站/i.test(s)) return "哔哩哔哩";
  return "";
}

export function detectContentType({ hasImage, text, url, hinted } = {}) {
  const hint = clip(hinted, 40);
  if (CONTENT_TYPES.includes(hint)) return hint;
  const link = url || extractUrl(text);
  if (link && /(douyin|tiktok|bilibili|b23\.tv|youtube|youtu\.be|v\.qq\.com)/i.test(link)) return "video_link";
  if (hasImage) return "post_screenshot";
  return "text";
}

function compact(s) {
  return String(s || "")
    .replace(/\s+/g, "")
    .replace(/[“”"「」『』‘’']/g, "");
}

export function quoteAppearsInSource(quote, sources) {
  const q = compact(quote);
  if (q.length < 4) return false;
  for (const src of sources || []) {
    if (compact(src).includes(q)) return true;
  }
  return false;
}

export function sourceSentences(text) {
  const cleaned = cleanOcrNoise(text);
  return cleaned
    .split(/[\n。！？!?]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6)
    .map((s) => clip(s, 80));
}

export function pickQuoteFromSource(text) {
  const parts = sourceSentences(text);
  const sentence = parts.find((s) => s.length <= 42) || parts[0] || clipFirstLine(cleanOcrNoise(text), 36);
  return clip(sentence, 80);
}

export function normalizeQuoteCandidates(candidates, sources, selected) {
  const out = [];
  const push = (q) => {
    const n = normalizeQuote(q, sources);
    if (n && !out.includes(n)) out.push(n);
  };
  if (Array.isArray(candidates)) candidates.forEach(push);
  if (selected) push(selected);
  if (out.length < 3) {
    for (const src of sources || []) {
      sourceSentences(src).forEach(push);
      if (out.length >= 5) break;
    }
  }
  return out.slice(0, 5);
}

export function normalizeQuote(quote, sources) {
  const q = clip(quote, 80).replace(/^[“"「『]+|[”"」』]+$/g, "");
  if (q && quoteAppearsInSource(q, sources)) return q;
  const fallback = pickQuoteFromSource((sources && sources[0]) || "");
  return fallback;
}

export function normalizeKeyFacts(v) {
  let list = v;
  if (typeof list === "string") {
    list = list
      .split(/[\n;；]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (typeof item === "string") {
      const value = clip(item, 80);
      if (value) out.push({ label: "", value });
    } else if (item && typeof item === "object") {
      const label = clip(item.label || item.name || item.key, 20);
      const value = clip(item.value || item.text || item.amount, 80);
      if (value) out.push({ label, value });
    }
    if (out.length >= 8) break;
  }
  return out;
}

export function extractKeyFactsFromText(text) {
  const s = String(text || "");
  const out = [];
  const money = s.match(/(?:¥|￥)?\s*\d+(?:\.\d+)?\s*万(?:\s*\d)?|\d+(?:\.\d+)?\s*万|\d{3,6}\s*元/g) || [];
  for (const m of money) {
    const value = m.replace(/\s+/g, "");
    if (value && !out.some((x) => x.value === value)) out.push({ label: "", value });
    if (out.length >= 6) break;
  }
  return out;
}

export function polishedFromSummary(summary, fallback) {
  const list = Array.isArray(summary) ? summary.map((s) => clip(s, 300)).filter(Boolean) : [];
  if (list.length) return list.join("");
  return clip(fallback, 1200);
}

export function enrichArticleData(data, rawText, { hasImage } = {}) {
  const d = Object.assign({}, data || {});
  const cleaned = clip(d.cleaned_text, 8000) || cleanOcrNoise(rawText) || clip(rawText, 8000);
  const url = clip(d.source_url, 500) || extractUrl(rawText) || extractUrl(cleaned);
  const platform = clip(d.source_platform, 20) || detectPlatform(rawText + "\n" + cleaned, url);
  const contentType = detectContentType({
    hasImage: !!hasImage,
    text: rawText,
    url,
    hinted: d.content_type,
  });
  let summary = Array.isArray(d.summary) ? d.summary.map((s) => clip(s, 300)).filter(Boolean).slice(0, 3) : [];
  if (!summary.length && d.polished_text) summary = [clip(d.polished_text, 300)];
  if (!summary.length) summary = [clipFirstLine(cleaned || rawText, 80)];
  const polished = clip(d.polished_text, 1200) || polishedFromSummary(summary, cleaned);
  const quote = normalizeQuote(d.quote, [cleaned, rawText, d.cleaned_text]);
  const quoteCandidates = normalizeQuoteCandidates(d.quote_candidates, [cleaned, rawText, d.cleaned_text], quote);
  let facts = normalizeKeyFacts(d.key_facts);
  if (!facts.length) facts = extractKeyFactsFromText(cleaned);
  d.title = clip(d.title, 80) || clipFirstLine(cleaned || rawText, 30);
  d.cleaned_text = cleaned;
  d.quote = quoteCandidates.includes(quote) ? quote : quoteCandidates[0] || quote;
  d.quote_candidates = quoteCandidates;
  d.polished_text = polished;
  d.summary = summary;
  d.key_facts = facts;
  d.content_type = contentType;
  d.source_platform = platform;
  d.source_url = url;
  return d;
}

export function articleQuote(item) {
  const d = (item && item.data) || {};
  if (d.quote) return d.quote;
  if (Array.isArray(d.summary) && d.summary[0]) return d.summary[0];
  return pickQuoteFromSource((d.cleaned_text || (item && item.raw_text) || "").trim());
}

export function articleBody(item) {
  const d = (item && item.data) || {};
  if (d.polished_text) return d.polished_text;
  if (Array.isArray(d.summary) && d.summary.length) return d.summary.join("");
  return d.cleaned_text || cleanOcrNoise(item && item.raw_text) || (item && item.raw_text) || "";
}
