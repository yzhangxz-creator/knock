// 把条目导出为干净的 Markdown。
import { CATEGORY_BOOK, formatMoney } from "./deepseek.js";
import { APP_VERSION } from "./version.js";

function fence(text) {
  return String(text || "").replace(/\r\n/g, "\n");
}

function structuredLines(item) {
  const d = item.data || {};
  const lines = [];
  if (item.category === "expense") {
    lines.push("- 金额：" + formatMoney(d.amount));
    if (d.merchant) lines.push("- 商户：" + d.merchant);
    if (d.subcategory || d.expense_category) lines.push("- 消费分类：" + (d.subcategory || d.expense_category));
    if (d.participants) lines.push("- 参与人：" + d.participants);
    if (d.note) lines.push("- 备注：" + d.note);
    if (d.occurred_at) lines.push("- 交易时间：" + d.occurred_at);
  } else if (item.category === "article") {
    if (d.quote) lines.push("- 原话：" + d.quote);
    if (d.polished_text) lines.push(d.polished_text);
    else (d.summary || []).forEach((s) => lines.push("- " + s));
    (d.key_facts || []).forEach((f) => {
      if (!f) return;
      lines.push("- " + (f.label ? f.label + "：" : "") + (f.value || f));
    });
    if (d.source_platform) lines.push("- 来源：" + d.source_platform);
    if (d.source_url) lines.push("- 链接：" + d.source_url);
  } else if (item.category === "diary") {
    if (d.polished_text) lines.push(d.polished_text);
  } else if (item.category === "english") {
    (d.expressions || []).forEach((e) => {
      lines.push("- **" + (e.term || "") + "** " + (e.translation || ""));
      if (e.example) lines.push("  - " + e.example);
    });
  }
  return lines;
}

export function itemsToMarkdown(items, { exportedAt } = {}) {
  const when = exportedAt || new Date().toISOString();
  const out = ["# 敲敲", "", "导出时间：" + when, "版本：" + APP_VERSION, "条目数：" + items.length, ""];
  for (const item of items) {
    const book = CATEGORY_BOOK[item.category] || item.category;
    out.push("## " + (item.title || "未命名"));
    out.push("");
    out.push("- 分类：" + book);
    if (item.subcategory) out.push("- 二级分类：" + item.subcategory);
    out.push("- 状态：" + (item.status === "done" ? "已完成" : "未完成"));
    out.push("- 解析：" + (item.parse_status === "parsed" ? "已解析" : "待重新解析"));
    out.push("- 时间：" + (item.created_at || ""));
    if (item.due_at) out.push("- 到期：" + item.due_at);
    if (item.tags && item.tags.length) out.push("- 标签：" + item.tags.map((t) => "#" + t).join(" "));
    out.push("");
    const extra = structuredLines(item);
    if (extra.length) {
      out.push.apply(out, extra);
      out.push("");
    }
    out.push("原文：");
    out.push("");
    out.push("```");
    out.push(fence(item.raw_text));
    out.push("```");
    out.push("");
  }
  return out.join("\n");
}
