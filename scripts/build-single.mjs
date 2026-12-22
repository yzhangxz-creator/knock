// 把 src/ 下的模块合并成单文件 cloudflare-paste/worker.js，供 Cloudflare 网页端直接粘贴部署。
// 用法：node scripts/build-single.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

function stripModuleSyntax(code, file) {
  let out = code.replace(/^import\s[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "");
  out = out.replace(/^export\s+(async\s+function|function|class|const|let|var)\b/gm, "$1");
  out = out.replace(/^export\s*\{[\s\S]*?\};?\s*$/gm, "");
  if (file === "src/index.js") {
    out = out.replace(/^export default \{/m, "const worker = {");
    out = out.trimEnd() + "\n\nexport default worker;\n";
  }
  if (/^\s*(import|export)\b/m.test(out.replace(/^export default worker;$/m, ""))) {
    throw new Error(file + " 中还有未处理的 import/export，请检查 build-single.mjs");
  }
  return out.trim() + "\n";
}

const files = [
  "src/version.js",
  "src/http.js",
  "src/hash.js",
  "src/image.js",
  "src/links.js",
  "src/article.js",
  "src/wechat.js",
  "src/digest.js",
  "src/deepseek.js",
  "src/bills.js",
  "src/auth.js",
  "src/rate-limit.js",
  "src/validate.js",
  "src/schema.js",
  "src/repo.js",
  "src/parser.js",
  "src/markdown.js",
  "src/service.js",
  "src/html.js",
  "src/router.js",
  "src/index.js",
];

const parts = [
  "// 敲敲 (Knock) — 单文件版本，由 scripts/build-single.mjs 从 src/ 自动生成，请勿直接修改本文件。",
  "// 内容与 src/ 模块完全一致，可直接粘贴到 Cloudflare 控制台的代码编辑器。",
  "",
];
for (const file of files) {
  parts.push("// ===== " + file + " =====");
  parts.push(stripModuleSyntax(read(file), file));
}

mkdirSync(join(root, "cloudflare-paste"), { recursive: true });
const target = join(root, "cloudflare-paste/worker.js");
writeFileSync(target, parts.join("\n"));
console.log("已生成 cloudflare-paste/worker.js（" + Buffer.byteLength(parts.join("\n")) + " 字节）");
