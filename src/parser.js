// AI 解析适配层。后续可替换为其他模型，而不改归档主流程。
import { analyzeText, generateReview, DeepSeekError, defaultSubcategory } from "./deepseek.js";
import { clipFirstLine } from "./hash.js";

export function fallbackStructured(rawText) {
  const title = clipFirstLine(rawText, 20);
  const subcategory = defaultSubcategory("diary", rawText);
  return {
    category: "diary",
    data: { title, subcategory, polished_text: String(rawText || "").trim() },
    tags: [],
  };
}

export function createParser(env) {
  return {
    name: "deepseek",
    async parse(text) {
      return analyzeText(env, text);
    },
    async review(opts) {
      return generateReview(env, opts);
    },
  };
}

export { DeepSeekError };
