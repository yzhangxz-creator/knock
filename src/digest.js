// 当日收藏简报：把当天收藏整理成可阅读的 HTML。
import { articleBody, articleQuote } from "./article.js";
import { APP_VERSION } from "./version.js";

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function beijingDate(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function itemsForDigest(items, date) {
  const day = date || beijingDate();
  return (items || []).filter((it) => {
    if (it.category !== "article") return false;
    const created = String(it.created_at || "");
    const bj = new Date(new Date(created).getTime() + 8 * 3600 * 1000);
    if (Number.isNaN(bj.getTime())) return created.slice(0, 10) === day;
    return bj.toISOString().slice(0, 10) === day;
  });
}

export function renderDigestHtml(items, { date, exportedAt } = {}) {
  const day = date || beijingDate();
  const list = itemsForDigest(items, day);
  const cards = list
    .map((it) => {
      const d = it.data || {};
      const quote = articleQuote(it);
      const body = articleBody(it);
      const facts = Array.isArray(d.key_facts) ? d.key_facts : [];
      return [
        '<article class="item">',
        "<h2>" + esc(d.title || it.title || "未命名") + "</h2>",
        d.source_platform || it.subcategory
          ? '<p class="meta">' + esc([d.source_platform, it.subcategory].filter(Boolean).join(" · ")) + "</p>"
          : "",
        quote ? '<blockquote>“' + esc(quote) + "”</blockquote>" : "",
        body ? "<p>" + esc(body) + "</p>" : "",
        facts.length
          ? "<ul>" +
            facts
              .map((f) => "<li>" + esc((f.label ? f.label + "：" : "") + (f.value || f)) + "</li>")
              .join("") +
            "</ul>"
          : "",
        d.source_url ? '<p><a href="' + esc(d.source_url) + '">' + esc(d.source_url) + "</a></p>" : "",
        "</article>",
      ].join("");
    })
    .join("");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>当日简报 ${esc(day)}</title>
<style>
  :root { --paper:#FAF9F6; --ink:#2B2825; --ink-2:#5F5A54; --article:#3F6B8A; --article-bg:#EAF1F6; --line:#ECE8E1; }
  body { margin:0; background:var(--paper); color:var(--ink); font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB",sans-serif; }
  main { max-width:680px; margin:0 auto; padding:24px 16px 48px; }
  h1 { font-size:24px; margin:0 0 6px; }
  .lead { color:var(--ink-2); margin:0 0 20px; }
  .item { background:#fff; border:1px solid var(--line); border-radius:16px; padding:16px; margin:0 0 12px; }
  h2 { font-size:18px; margin:0 0 8px; }
  .meta { color:var(--article); font-size:13px; margin:0 0 8px; }
  blockquote { margin:0 0 10px; padding-left:12px; border-left:3px solid var(--article); font-weight:650; }
  p, li { color:var(--ink-2); line-height:1.7; }
  a { color:var(--article); }
</style>
</head>
<body>
<main>
  <h1>当日简报</h1>
  <p class="lead">${esc(day)} · ${list.length} 条收藏 · 敲敲 ${esc(APP_VERSION)}</p>
  ${cards || "<p>今天还没有收藏。</p>"}
</main>
</body>
</html>`;
}
