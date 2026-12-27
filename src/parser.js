// AI 解析适配层。后续可替换为其他模型，而不改归档主流程。
import { analyzeText, analyzeVoiceText, generateReview, DeepSeekError, defaultSubcategory } from "./deepseek.js";
import { clipFirstLine } from "./hash.js";
import { expandBillRecords, fallbackBillRecords, fallbackSingleExpense } from "./bills.js";

export function fallbackStructured(rawText) {
  const title = clipFirstLine(rawText, 20);
  const subcategory = defaultSubcategory("diary", rawText);
  return {
    category: "diary",
    data: { title, subcategory, polished_text: String(rawText || "").trim() },
    tags: [],
    raw_text: String(rawText || "").trim(),
  };
}

export function fallbackRecords(rawText) {
  const split = fallbackBillRecords(rawText);
  if (split.length >= 2 && split.every((r) => r.category === "expense" && r.data && r.data.amount > 0 && r.data.merchant)) {
    return { records: split, parseStatus: "parsed" };
  }
  const single = fallbackSingleExpense(rawText);
  if (single && single.data && single.data.amount > 0 && single.data.merchant) {
    return { records: [single], parseStatus: "parsed" };
  }
  return { records: [fallbackStructured(rawText)], parseStatus: "pending_reparse" };
}

export function createParser(env) {
  return {
    name: "deepseek",
    async parse(text, cleanMeta) {
      const parsed = await analyzeText(env, text, cleanMeta);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const expanded = expandBillRecords(list, text);
      return expanded.length ? expanded : list;
    },
    async parseVoice(text, cleanMeta) {
      return analyzeVoiceText(env, text, cleanMeta);
    },
    async review(opts) {
      return generateReview(env, opts);
    },
  };
}

export { DeepSeekError };
