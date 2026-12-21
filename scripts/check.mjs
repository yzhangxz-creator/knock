// 语法检查所有 JS 文件，并抽出前端内联 <script> 单独检查。
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcFiles = readdirSync(join(root, "src"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => "src/" + f);
const files = [
  ...srcFiles,
  "cloudflare-paste/worker.js",
  "scripts/build-single.mjs",
  "scripts/check.mjs",
  "test/smoke.mjs",
];
let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ["--check", join(root, f)], { stdio: "pipe" });
    console.log("✓ node --check " + f);
  } catch (e) {
    failed++;
    console.log("✗ node --check " + f + "\n" + (e.stderr || e.message));
  }
}
const dir = mkdtempSync(join(tmpdir(), "knock-check-"));
for (const [label, mod] of [["src/html.js", "src/html.js"], ["cloudflare-paste/worker.js", "src/html.js"]]) {
  const { HTML } = await import(pathToFileURL(join(root, mod)).href);
  const scripts = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  scripts.forEach((code, i) => {
    const p = join(dir, label.replace(/\W/g, "_") + "_" + i + ".js");
    writeFileSync(p, code);
    try {
      execFileSync(process.execPath, ["--check", p], { stdio: "pipe" });
      console.log("✓ 前端内联脚本语法正确（" + label + "，第 " + (i + 1) + " 段，" + code.length + " 字符）");
    } catch (e) {
      failed++;
      console.log("✗ 前端内联脚本语法错误（" + label + "）\n" + (e.stderr || e.message));
    }
  });
  if (!scripts.length) { failed++; console.log("✗ " + label + " 中没有找到内联脚本"); }
}
process.exit(failed ? 1 : 0);
