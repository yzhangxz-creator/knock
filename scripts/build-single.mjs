// 把 src/ 下的模块合并成单文件 cloudflare-paste/worker.js，供 Cloudflare 网页端直接粘贴部署。
// 用法：node scripts/build-single.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

function stripModuleSyntax(code, file) {
  // 去掉 import 语句（支持多行）
  let out = code.replace(/^import\s[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "");
  // export function / class / const / async function → 普通声明
  out = out.replace(/^export\s+(async\s+function|function|class|const|let|var)\b/gm, "$1");
  if (file === "src/index.js") {
    out = out.replace(/^export default \{/m, "const worker = {");
    out = out.trimEnd() + "\n\nexport default worker;\n";
  }
  if (/^\s*(import|export)\b/m.test(out.replace(/^export default worker;$/m, ""))) {
    throw new Error(file + " 中还有未处理的 import/export，请检查 build-single.mjs");
  }
  return out.trim() + "\n";
}

const parts = [
  "// 敲敲 (Knock) — 单文件版本，由 scripts/build-single.mjs 从 src/ 自动生成，请勿直接修改本文件。",
  "// 内容与 src/index.js + src/deepseek.js + src/html.js 完全一致，可直接粘贴到 Cloudflare 控制台的代码编辑器。",
  "",
  "// ===== src/deepseek.js =====",
  stripModuleSyntax(read("src/deepseek.js"), "src/deepseek.js"),
  "// ===== src/html.js =====",
  stripModuleSyntax(read("src/html.js"), "src/html.js"),
  "// ===== src/index.js =====",
  stripModuleSyntax(read("src/index.js"), "src/index.js"),
];

mkdirSync(join(root, "cloudflare-paste"), { recursive: true });
const target = join(root, "cloudflare-paste/worker.js");
writeFileSync(target, parts.join("\n"));
console.log("已生成 cloudflare-paste/worker.js（" + Buffer.byteLength(parts.join("\n")) + " 字节）");
