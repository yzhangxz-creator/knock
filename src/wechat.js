// 公众号正文抓取。只请求 mp.weixin.qq.com。
// 实测一篇公开文章：不带浏览器 User-Agent 会跳到验证页；带手机浏览器标识能拿到正文。
// 只测过这一篇，不能当成普遍可靠。失败时由调用方退回截图和识别文字。
import { isWechatArticleUrl } from "./links.js";

export const WECHAT_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function decodeEntities(text) {
  return String(text || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\\x3c/g, "<")
    .replace(/\\x3e/g, ">")
    .replace(/\\x26/g, "&");
}

function htmlToText(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|section|h[1-6]|li|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function metaContent(html, key) {
  const re = new RegExp('<meta[^>]+(?:property|name)=["\\\']' + key + '["\\\'][^>]+content=["\\\']([^"\\\']+)["\\\']', "i");
  const m = String(html || "").match(re);
  if (m) return decodeEntities(m[1]).trim();
  const re2 = new RegExp('<meta[^>]+content=["\\\']([^"\\\']+)["\\\'][^>]+(?:property|name)=["\\\']' + key + '["\\\']', "i");
  const m2 = String(html || "").match(re2);
  return m2 ? decodeEntities(m2[1]).trim() : "";
}

function extractById(html, id) {
  const re = new RegExp('id=["\\\']' + id + '["\\\'][^>]*>([\\s\\S]*?)</(?:div|h1)>', "i");
  const m = String(html || "").match(re);
  return m ? m[1] : "";
}

export function parseWechatHtml(html, url) {
  const raw = String(html || "");
  if (!raw || /环境异常|wappoc_appmsgcaptcha|请在微信客户端打开/.test(raw)) {
    return null;
  }
  const title =
    metaContent(raw, "og:title") ||
    htmlToText(extractById(raw, "activity-name")) ||
    htmlToText((raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "");
  let bodyHtml = "";
  const js = raw.match(/id=["']js_content["'][^>]*>([\s\S]*?)<\/div>\s*<script/i);
  if (js) bodyHtml = js[1];
  if (!bodyHtml) {
    const loose = raw.match(/id=["']js_content["'][^>]*>([\s\S]{80,})/i);
    if (loose) bodyHtml = loose[1].slice(0, 80000);
  }
  let text = htmlToText(bodyHtml);
  if (text.length < 40) {
    const encoded = raw.match(/content_noencode:\s*'([\s\S]*?)',\s*create_time/);
    if (encoded) text = htmlToText(encoded[1]);
  }
  if (!title && text.length < 40) return null;
  return {
    title: title.slice(0, 80),
    text: text.slice(0, 12000),
    url,
    platform: "微信",
  };
}

export async function fetchWechatArticle(url, { timeoutMs = 15000 } = {}) {
  if (!isWechatArticleUrl(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": WECHAT_UA,
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
    });
    const finalUrl = String(res.url || url);
    if (/wappoc_appmsgcaptcha|captcha/i.test(finalUrl)) return null;
    if (!res.ok) return null;
    const html = await res.text();
    return parseWechatHtml(html, url);
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
