// 敲敲 (Knock) — 前端单页应用（自包含 HTML/CSS/JS，由 Worker 在 / 返回）

export const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="敲敲">
<meta name="theme-color" content="#EEF5FF">
<meta name="format-detection" content="telephone=no">
<meta name="robots" content="noindex, nofollow">
<title>敲敲</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23FF9E8E'/%3E%3Cstop offset='100%25' stop-color='%23FF6E62'/%3E%3C/linearGradient%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23E8F3FF'/%3E%3Cstop offset='100%25' stop-color='%23FFF1E6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='18' fill='url(%23bg)'/%3E%3Crect x='20' y='13' width='25' height='38' rx='7' fill='url(%23g)'/%3E%3Ccircle cx='38' cy='32' r='2.7' fill='%23FFFFFF'/%3E%3Cpath d='M13 24a11 11 0 0 0 0 16' stroke='%23FF7F70' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23FF9E8E'/%3E%3Cstop offset='100%25' stop-color='%23FF6E62'/%3E%3C/linearGradient%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23E8F3FF'/%3E%3Cstop offset='100%25' stop-color='%23FFF1E6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' fill='url(%23bg)'/%3E%3Crect x='20' y='13' width='25' height='38' rx='7' fill='url(%23g)'/%3E%3Ccircle cx='38' cy='32' r='2.7' fill='%23FFFFFF'/%3E%3Cpath d='M13 24a11 11 0 0 0 0 16' stroke='%23FF7F70' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<style>
:root {
  --paper: #F4F6FB;
  --glass-fill: linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.46) 100%);
  --glass-fill-hover: linear-gradient(155deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.60) 100%);
  --glass: rgba(255, 255, 255, 0.62);
  --glass-strong: rgba(255, 255, 255, 0.78);
  --glass-soft: rgba(255, 255, 255, 0.42);
  --glass-border: rgba(255, 255, 255, 0.74);
  --glass-rim: inset 0 1px 0 rgba(255, 255, 255, 0.94), inset 1px 0 0 rgba(255, 255, 255, 0.56), inset 0 -1px 0 rgba(255, 255, 255, 0.34);
  --glass-line: rgba(30, 36, 48, 0.08);
  --card: rgba(255, 255, 255, 0.60);
  --ink: #1E2430;
  --ink-2: #4A5468;
  --muted: #758094;
  --line: rgba(30, 36, 48, 0.07);
  --line-strong: rgba(30, 36, 48, 0.12);
  --accent: #FF7B6B;
  --accent-deep: #F25F50;
  --accent-grad: linear-gradient(135deg, #FF998A 0%, #F46353 100%);
  --accent-ink: #D84B3C;
  --accent-soft: rgba(255, 123, 107, 0.13);
  --danger: #D13D45;
  --mint: #2EC287;
  --mint-ink: #138255;
  --mint-bg: rgba(46, 194, 135, 0.14);
  --expense: #FF7B6B; --expense-ink: #D84B3C; --expense-bg: rgba(255, 123, 107, 0.13);
  --article: #8E7BF0; --article-ink: #5A45C6; --article-bg: rgba(142, 123, 240, 0.13);
  --diary: #F2AE3D;   --diary-ink: #A36808;   --diary-bg: rgba(242, 174, 61, 0.16);
  --english: #4E9FF5; --english-ink: #1F6CC2; --english-bg: rgba(78, 159, 245, 0.13);
  --c: #FF7B6B; --c-ink: #D84B3C; --cb: rgba(255, 123, 107, 0.13); --c-fade: rgba(255, 123, 107, 0.26); --c-line: rgba(255, 123, 107, 0.38); --c-dot: #FF7B6B; --c-muted: #A94D42;
  --c-grad: linear-gradient(135deg, #FF998A 0%, #F46353 100%);
  --blur: blur(18px) saturate(180%);
  --blur-strong: blur(28px) saturate(190%);
  --shadow: 0 10px 30px rgba(30, 42, 68, 0.06);
  --sh-card: 0 1px 2px rgba(30, 42, 68, 0.04), 0 10px 28px rgba(30, 42, 68, 0.065), 0 0 0 0.5px rgba(30, 42, 68, 0.04), var(--glass-rim);
  --sh-card-hover: 0 2px 6px rgba(30, 42, 68, 0.05), 0 16px 36px rgba(30, 42, 68, 0.095), 0 0 0 0.5px rgba(30, 42, 68, 0.05), var(--glass-rim);
  --sh-raise: 0 1px 2px rgba(30, 42, 68, 0.05), 0 4px 12px rgba(30, 42, 68, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.96);
  --sh-sel: 0 2px 4px rgba(242, 95, 80, 0.16), 0 8px 22px rgba(242, 95, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.38);
  --sh-sheet: 0 -10px 44px rgba(30, 42, 68, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  --sh-accent: 0 2px 4px rgba(242, 95, 80, 0.16), 0 8px 22px rgba(242, 95, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.38);
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --spring: cubic-bezier(0.32, 0.72, 0, 1);
  --radius: 22px;
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  :root {
    --glass-fill: linear-gradient(155deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.92) 100%);
    --glass-fill-hover: rgba(255, 255, 255, 0.98);
    --glass: rgba(255, 255, 255, 0.95);
    --glass-strong: rgba(255, 255, 255, 0.98);
    --glass-soft: rgba(255, 255, 255, 0.88);
    --card: rgba(255, 255, 255, 0.95);
  }
}
@media (prefers-reduced-transparency: reduce) {
  :root {
    --glass-fill: #FFFFFF;
    --glass-fill-hover: #FFFFFF;
    --glass: #FFFFFF;
    --glass-strong: #FFFFFF;
    --glass-soft: #F3F5F9;
    --card: #FFFFFF;
    --blur: none;
    --blur-strong: none;
  }
}
@media (prefers-contrast: more) {
  :root {
    --glass-border: rgba(30, 36, 48, 0.28);
    --line-strong: rgba(30, 36, 48, 0.30);
    --muted: #525B6E;
  }
}
body[data-cat="expense"], .overlay.drawer[data-cat="expense"] {
  --c: var(--expense); --c-ink: var(--expense-ink); --cb: var(--expense-bg);
  --c-fade: rgba(255, 123, 107, 0.26); --c-line: rgba(255, 123, 107, 0.38); --c-dot: #FF7B6B; --c-muted: #A94D42;
  --c-grad: linear-gradient(135deg, #FF998A 0%, #F46353 100%);
  --sh-sel: 0 2px 4px rgba(242, 95, 80, 0.16), 0 8px 22px rgba(242, 95, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.38);
}
body[data-cat="article"], .overlay.drawer[data-cat="article"] {
  --c: var(--article); --c-ink: var(--article-ink); --cb: var(--article-bg);
  --c-fade: rgba(142, 123, 240, 0.26); --c-line: rgba(142, 123, 240, 0.38); --c-dot: #8E7BF0; --c-muted: #5F4FB5;
  --c-grad: linear-gradient(135deg, #AA9AFF 0%, #7B64EA 100%);
  --sh-sel: 0 2px 4px rgba(123, 100, 234, 0.16), 0 8px 22px rgba(123, 100, 234, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.38);
}
body[data-cat="calendar"] {
  --c: var(--expense); --c-ink: var(--expense-ink); --cb: var(--expense-bg);
  --c-fade: rgba(255, 123, 107, 0.26); --c-line: rgba(255, 123, 107, 0.38); --c-dot: #FF7B6B; --c-muted: #A94D42;
  --c-grad: linear-gradient(135deg, #FF998A 0%, #F46353 100%);
  --sh-sel: 0 2px 4px rgba(242, 95, 80, 0.16), 0 8px 22px rgba(242, 95, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.38);
}
body[data-cat="diary"], .overlay.drawer[data-cat="diary"] {
  --c: var(--diary); --c-ink: var(--diary-ink); --cb: var(--diary-bg);
  --c-fade: rgba(242, 174, 61, 0.28); --c-line: rgba(242, 174, 61, 0.42); --c-dot: #F2AE3D; --c-muted: #8C5C12;
  --c-grad: linear-gradient(135deg, #FFCB6B 0%, #ED9D28 100%);
  --sh-sel: 0 2px 4px rgba(237, 157, 40, 0.16), 0 8px 22px rgba(237, 157, 40, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.38);
}
body[data-cat="english"], .overlay.drawer[data-cat="english"] {
  --c: var(--english); --c-ink: var(--english-ink); --cb: var(--english-bg);
  --c-fade: rgba(78, 159, 245, 0.26); --c-line: rgba(78, 159, 245, 0.38); --c-dot: #4E9FF5; --c-muted: #326BA8;
  --c-grad: linear-gradient(135deg, #74BCFF 0%, #3E8FEA 100%);
  --sh-sel: 0 2px 4px rgba(62, 143, 234, 0.16), 0 8px 22px rgba(62, 143, 234, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.38);
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; }
body {
  background: var(--paper);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 16px;
  line-height: 1.5;
  min-height: 100dvh;
  position: relative;
}
body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(58% 44% at 10% 4%, #CFE5FF 0%, rgba(207, 229, 255, 0) 70%),
    radial-gradient(56% 44% at 94% 8%, #FFE0CC 0%, rgba(255, 224, 204, 0) 68%),
    radial-gradient(50% 42% at 52% 46%, rgba(232, 224, 255, 0.62) 0%, rgba(232, 224, 255, 0) 72%),
    radial-gradient(54% 46% at 88% 92%, rgba(207, 242, 230, 0.72) 0%, rgba(207, 242, 230, 0) 70%),
    radial-gradient(52% 46% at 8% 88%, rgba(255, 228, 212, 0.72) 0%, rgba(255, 228, 212, 0) 70%),
    linear-gradient(155deg, #EBF3FF 0%, #F6F5FA 48%, #FFF2E9 100%);
}
button, input, textarea, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; transition: transform .18s var(--ease), background-color .2s var(--ease), box-shadow .22s var(--ease), color .18s var(--ease), border-color .18s var(--ease); }
button:active { transform: scale(0.965); }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
[hidden] { display: none !important; }
.app { max-width: 680px; margin: 0 auto; padding: calc(var(--sat) + 14px) 16px calc(var(--sab) + 44px); }
.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 2px 16px; min-width: 0; }
.brand { display: flex; align-items: center; gap: 9px; font-size: 22px; font-weight: 750; letter-spacing: -.025em; color: var(--ink); flex: 0 0 auto; }
.brand svg { width: 30px; height: 30px; filter: drop-shadow(0 4px 10px rgba(242, 95, 80, 0.24)); }
.top-actions { display: flex; align-items: center; gap: 6px; min-width: 0; }
.btn-quiet, .btn-review {
  display: inline-flex; align-items: center; border-radius: 999px; padding: 8px 13px; font-size: 13px; font-weight: 600; white-space: nowrap;
}
.btn-review { background: linear-gradient(135deg, #2E3646 0%, #191E28 100%); color: #fff; box-shadow: 0 2px 4px rgba(25, 30, 40, 0.14), 0 8px 18px rgba(25, 30, 40, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.22); }
.btn-quiet {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  color: var(--ink-2);
  box-shadow: var(--sh-raise), 0 0 0 0.5px rgba(30, 42, 68, 0.05);
}
.btn-quiet[aria-pressed="true"] { background: var(--accent-grad); color: #fff; box-shadow: var(--sh-accent); }
.icon-btn {
  width: 38px; height: 38px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--ink-2);
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  box-shadow: var(--sh-raise), 0 0 0 0.5px rgba(30, 42, 68, 0.05);
}
.icon-btn svg { width: 19px; height: 19px; }
.composer {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 15px 15px 12px 17px;
  box-shadow: var(--sh-card);
}
.composer textarea { width: 100%; border: 0; resize: none; background: transparent; outline: none; min-height: 52px; max-height: 220px; font-size: 16px; color: var(--ink); font-weight: 450; }
.composer textarea::placeholder { color: var(--muted); }
.composer-wrap { position: relative; }
.composer-clear {
  position: absolute; right: 0; top: 0; width: 28px; height: 28px; border-radius: 999px;
  color: var(--muted); font-size: 18px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;
  background: rgba(30, 42, 68, 0.05);
}
.composer textarea { padding-right: 34px; }
.composer-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
.composer-actions { display: inline-flex; align-items: center; gap: 8px; }
.composer-modes {
  position: relative; display: inline-flex; align-items: center; gap: 2px; padding: 3px;
  border-radius: 999px; background: rgba(30, 42, 68, 0.055);
}
.seg-thumb {
  position: absolute; top: 0; left: 0; border-radius: 999px; pointer-events: none; z-index: 0;
  transition: transform .34s var(--spring, var(--ease)), width .30s var(--spring, var(--ease)), background .24s var(--ease), box-shadow .24s var(--ease);
  will-change: transform, width;
}
.composer-modes .seg-thumb {
  top: 3px; bottom: 3px; background: linear-gradient(135deg, #2E3646 0%, #1C222D 100%);
  box-shadow: 0 2px 6px rgba(30, 36, 48, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.18);
}
.composer-modes[data-active-mode="ai"] .seg-thumb {
  background: linear-gradient(135deg, #9482F2 0%, #6D58E2 100%);
  box-shadow: 0 4px 14px rgba(109, 88, 226, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.32);
}
.mode-pill {
  position: relative; z-index: 1;
  border-radius: 999px; padding: 6px 13px; font-size: 13px; font-weight: 600;
  color: var(--ink-2); background: transparent;
  transition: color .18s var(--ease), transform .16s var(--ease);
}
.mode-pill[aria-pressed="true"] { color: #fff; background: transparent; box-shadow: none; }
.filters { margin-top: 14px; }
.btn-primary {
  background: var(--accent-grad);
  color: #fff;
  border-radius: 999px;
  padding: 9px 21px;
  font-size: 15px;
  font-weight: 650;
  box-shadow: var(--sh-accent);
}
.btn-primary:disabled { opacity: .45; }
.btn-ghost {
  border: 0;
  border-radius: 999px;
  padding: 8px 16px;
  font-size: 15px;
  font-weight: 550;
  color: var(--ink-2);
  background: rgba(255, 255, 255, 0.72);
  box-shadow: var(--sh-raise), 0 0 0 0.5px rgba(30, 42, 68, 0.06);
}
.btn-danger {
  color: var(--danger);
  border: 0;
  border-radius: 999px;
  padding: 8px 16px;
  font-size: 15px;
  font-weight: 550;
  background: rgba(255, 232, 230, 0.80);
  box-shadow: 0 1px 2px rgba(209, 61, 69, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.75);
}
.filters { margin-top: 16px; display: flex; flex-direction: column; }
.search { position: relative; }
.search input {
  width: 100%;
  border: 0;
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border-radius: 999px;
  padding: 11px 40px 11px 41px;
  font-size: 15px;
  font-weight: 500;
  outline: none;
  box-shadow: var(--sh-card);
  color: var(--ink);
}
.search input::placeholder { color: var(--muted); font-weight: 450; }
.search .s-ico { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: var(--muted); width: 17px; height: 17px; pointer-events: none; }
.search .s-clear { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; color: var(--muted); font-size: 18px; border-radius: 999px; }
.nav-l1 {
  display: flex; gap: 4px; margin-top: 16px; padding: 5px;
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: 999px;
  box-shadow: var(--sh-card);
  position: relative; z-index: 2;
}
.nav-l1 .seg-thumb {
  top: 5px; bottom: 5px;
  background: var(--c-grad);
  box-shadow: var(--sh-sel);
}
.cat-btn {
  position: relative; z-index: 1;
  flex: 1 1 0; min-width: 0; text-align: center; border-radius: 999px; padding: 9px 0;
  font-size: 15px; font-weight: 600; color: var(--ink-2); background: transparent;
  transition: color .2s var(--ease), transform .16s var(--ease);
}
.cat-btn[aria-pressed="true"] { color: #fff; font-weight: 700; font-size: 15.5px; background: transparent; box-shadow: none; }
.nav-tree { position: relative; margin-top: 10px; padding: 0 2px; display: flex; flex-direction: column; align-items: flex-start; }
.sub-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 13px; border-radius: 999px; font-size: 13px; font-weight: 600;
  color: var(--ink-2);
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  box-shadow: var(--sh-raise), 0 0 0 0.5px rgba(30, 42, 68, 0.05);
}
.sub-toggle[data-active="true"] { background: var(--cb); color: var(--c-ink); }
.sub-chev { display: inline-block; font-size: 13px; line-height: 1; transition: transform .2s var(--ease); transform: translateY(-1px); }
.sub-toggle[aria-expanded="true"] .sub-chev { transform: rotate(180deg) translateY(-1px); }
.sub-drawer {
  width: 100%; display: grid; grid-template-rows: 0fr; opacity: 0;
  pointer-events: none; margin-top: 0;
  transition: grid-template-rows .26s var(--ease), opacity .2s var(--ease), margin-top .24s var(--ease);
}
.sub-drawer.is-open {
  grid-template-rows: 1fr; opacity: 1; pointer-events: auto; margin-top: 8px;
}
.sub-drawer-inner { overflow: hidden; padding: 2px 2px 6px; margin: -2px -2px -6px; }
.nav-l2 {
  border: 0;
  border-radius: 18px;
  padding: 10px;
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  box-shadow: var(--sh-card);
  display: flex; flex-wrap: wrap; justify-content: flex-start; gap: 7px 6px;
}
.sub-btn { font-size: 13.5px; font-weight: 550; color: var(--c-muted); padding: 5px 12px; border-radius: 999px; background: rgba(30, 42, 68, 0.045); }
.sub-btn[aria-pressed="true"] { background: var(--c-grad); color: #fff; font-weight: 650; box-shadow: var(--sh-sel); }
.pills { display: flex; gap: 7px; overflow-x: auto; padding: 2px; scrollbar-width: none; }
.pills::-webkit-scrollbar { display: none; }
.pill {
  flex: 0 0 auto; border-radius: 999px; padding: 7px 14px; font-size: 14px; font-weight: 550;
  color: var(--ink-2);
  background: rgba(255, 255, 255, 0.68);
  border: 0;
  box-shadow: 0 1px 2px rgba(30, 42, 68, 0.04), 0 0 0 0.5px rgba(30, 42, 68, 0.06);
}
.pill[aria-pressed="true"] { background: var(--accent-grad); color: #fff; box-shadow: var(--sh-accent); }
.list { display: flex; flex-direction: column; gap: 11px; margin-top: 14px; }
.card {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 15px 17px;
  box-shadow: var(--sh-card);
  cursor: pointer;
  transition: transform .22s var(--ease), box-shadow .22s var(--ease), background .22s var(--ease);
}
.card:hover { background: var(--glass-fill-hover); box-shadow: var(--sh-card-hover); transform: translateY(-1px); }
.card:active { transform: scale(0.985); }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.badge { font-size: 12px; font-weight: 650; border-radius: 999px; padding: 3px 9px; background: rgba(30, 42, 68, 0.06); color: var(--ink-2); }
.badge.expense { color: var(--expense-ink); background: var(--expense-bg); }
.badge.article { color: var(--article-ink); background: var(--article-bg); }
.badge.diary { color: var(--diary-ink); background: var(--diary-bg); }
.badge.english { color: var(--english-ink); background: var(--english-bg); }
.badge.warn { color: #9A6304; background: rgba(242, 174, 61, 0.22); }
.time { font-size: 12.5px; font-weight: 500; color: var(--muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
.title { font-size: 16.5px; font-weight: 650; margin-top: 7px; color: var(--ink); overflow-wrap: anywhere; word-break: break-word; letter-spacing: -.01em; }
.toasts { position: fixed; left: 0; right: 0; top: calc(var(--sat) + 66px); z-index: 80; display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; padding: 0 16px; }
.toast {
  pointer-events: auto; max-width: 92vw;
  background: rgba(26, 32, 43, 0.86);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  backdrop-filter: blur(20px) saturate(160%);
  color: #fff; border-radius: 999px; padding: 10px 18px; font-size: 14.5px; font-weight: 550;
  box-shadow: 0 12px 30px rgba(20, 26, 36, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.16);
  opacity: 0; transform: translateY(-10px);
  transition: opacity .22s var(--ease), transform .22s var(--ease);
}
.toast.show { opacity: 1; transform: none; }
.toast.error { background: rgba(209, 61, 69, 0.90); }
.toast.undo {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 8px 8px 18px;
}
.toast-undo {
  flex: 0 0 auto; border: 0; border-radius: 999px;
  background: rgba(255, 255, 255, 0.18); color: #fff;
  font-size: 14.5px; font-weight: 700; padding: 7px 14px;
}
.overlay {
  position: fixed; inset: 0; z-index: 60;
  background: rgba(26, 34, 52, 0.22);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  display: flex; align-items: flex-end; justify-content: center;
  opacity: 0; transition: opacity .22s var(--ease);
}
.overlay.show { opacity: 1; }
.sheet {
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.82) 0%, rgba(248, 250, 255, 0.78) 100%);
  -webkit-backdrop-filter: var(--blur-strong);
  backdrop-filter: var(--blur-strong);
  border: 0;
  width: 100%; max-width: 680px; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain;
  border-radius: 28px 28px 0 0;
  padding: 10px 20px calc(var(--sab) + 24px);
  box-shadow: var(--sh-sheet);
  transform: translateY(28px);
  transition: transform .26s var(--ease);
}
.overlay.show .sheet { transform: none; }
.sheet.is-dragging { transition: none; }
.overlay.drawer { align-items: flex-end; background: rgba(26, 34, 52, 0.20); }
.overlay.drawer .sheet {
  background: linear-gradient(165deg, rgba(238, 246, 255, 0.86) 0%, rgba(255, 245, 238, 0.86) 100%);
  padding: 10px 20px calc(var(--sab) + 24px);
  box-shadow: var(--sh-sheet);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .sheet, .overlay.drawer .sheet { background: #F7F8FC; }
  .grab, .overlay.drawer .grab { background: #F7F8FC; }
}
@media (prefers-reduced-transparency: reduce) {
  .sheet, .overlay.drawer .sheet { background: #FFFFFF; }
  .grab, .overlay.drawer .grab { background: #FFFFFF; }
}
@media (min-width: 720px) {
  .overlay:not(.drawer) { align-items: center; }
  .overlay:not(.drawer) .sheet { border-radius: 28px; max-height: 86dvh; }
  .overlay.drawer { align-items: stretch; justify-content: flex-end; }
  .overlay.drawer .sheet { max-width: 430px; width: min(430px, 100%); height: 100dvh; max-height: 100dvh; border-radius: 28px 0 0 28px; transform: translateX(30px); }
  .overlay.drawer.show .sheet { transform: none; }
}
.grab {
  width: auto; height: 5px; margin: -10px -20px 12px; padding: 14px 0 10px;
  position: sticky; top: 0; z-index: 3; touch-action: none;
  display: flex; justify-content: center; align-items: flex-start;
  background: #F7F9FD;
}
.grab::before {
  content: ""; width: 40px; height: 5px; border-radius: 999px; background: rgba(30, 42, 68, 0.16);
}
.grab::after {
  content: ""; position: absolute; left: 50%; top: 50%;
  width: 88px; height: 32px; transform: translate(-50%, -50%);
}
.overlay.drawer .grab {
  background: #F4F7FC;
}
@media (min-width: 720px) { .overlay.drawer .grab { display: none; } }
.sheet-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.sheet-title { font-size: 19px; font-weight: 750; color: var(--ink); letter-spacing: -.015em; }
.close { width: 34px; height: 34px; border-radius: 999px; background: rgba(255, 255, 255, 0.78); color: var(--ink-2); font-size: 20px; box-shadow: 0 1px 3px rgba(30, 42, 68, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.field { margin-top: 14px; }
.field > label, .field > .label { display: block; font-size: 13.5px; color: var(--muted); margin-bottom: 7px; font-weight: 550; }
.seg { display: flex; flex-wrap: wrap; gap: 8px; }
.input, .textarea, select.input {
  width: 100%; border: 0; background: rgba(255, 255, 255, 0.76);
  border-radius: 16px; padding: 11px 14px; font-size: 16px; outline: none; color: var(--ink);
  box-shadow: inset 0 1px 2px rgba(30, 42, 68, 0.05), 0 0 0 0.5px rgba(30, 42, 68, 0.08);
}
.textarea { resize: vertical; min-height: 90px; }
.raw { background: rgba(255, 255, 255, 0.58); border-radius: 16px; padding: 12px 14px; font-size: 14px; color: var(--ink-2); white-space: pre-wrap; word-break: break-word; }
.d-label { display: block; font-size: 13px; font-weight: 600; color: var(--ink-2); }
.d-title-wrap { margin-top: 16px; }
.d-title { display: block; width: 100%; margin-top: 6px; border: 0; border-bottom: 1px solid var(--line-strong); background: transparent; border-radius: 0; padding: 2px 0 12px; font-size: 20.5px; font-weight: 750; line-height: 1.45; color: var(--ink); resize: none; overflow: hidden; outline: none; overflow-wrap: anywhere; word-break: break-word; }
.d-raw-wrap { margin-top: 16px; }
.d-raw-wrap .d-label { color: var(--muted); }
.d-raw { display: block; width: 100%; margin-top: 7px; border: 0; border-radius: 18px; padding: 13px 15px; font-size: 14.5px; line-height: 1.75; color: var(--ink-2); background: rgba(255, 255, 255, 0.62); box-shadow: inset 0 1px 3px rgba(30, 42, 68, 0.05), inset 0 0 0 0.5px rgba(30, 42, 68, 0.05); resize: none; overflow: hidden; outline: none; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; }
.d-extra { margin-top: 16px; background: rgba(255, 255, 255, 0.72); border: 0; border-radius: 20px; padding: 14px 16px; box-shadow: 0 2px 10px rgba(30, 42, 68, 0.045), inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.d-extra .field { margin-top: 12px; }
.d-extra .field:first-child { margin-top: 0; }
.d-extra .input, .d-extra .textarea { border: 0; border-bottom: 1px solid var(--line-strong); border-radius: 0; background: transparent; padding: 6px 0; box-shadow: none; font-variant-numeric: tabular-nums; }
.d-tree { margin-top: 18px; padding: 16px; background: rgba(255, 255, 255, 0.72); border: 0; border-radius: 20px; box-shadow: 0 2px 10px rgba(30, 42, 68, 0.045), inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.d-cats { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.d-cat { border-radius: 999px; padding: 6px 15px; font-size: 14px; font-weight: 600; color: var(--ink-2); background: rgba(30, 42, 68, 0.05); }
.d-cat[aria-pressed="true"] { background: var(--c-grad); color: #fff; box-shadow: var(--sh-sel); }
.d-subrow { position: relative; margin: 0 0 0 20px; padding: 16px 0 0 20px; border-left: 1.5px solid var(--c-line); }
.d-subrow .elbow { position: absolute; left: 0; top: 42px; width: 14px; height: 1.5px; background: var(--c-line); }
.d-subrow .d-label { margin-bottom: 6px; color: var(--muted); }
.d-subline { position: relative; display: flex; align-items: center; background: var(--cb); border-radius: 14px; }
.d-subline select { width: 100%; appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--c-ink); font-weight: 650; font-size: 15px; padding: 10px 36px 10px 14px; outline: none; }
.d-subline .chev { position: absolute; right: 14px; color: var(--c-ink); font-size: 18px; line-height: 1; pointer-events: none; }
.d-meta { margin-top: 14px; background: rgba(255, 255, 255, 0.72); border: 0; border-radius: 20px 20px 0 0; padding: 14px 16px 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.d-meta > div { min-width: 0; }
.d-meta .d-label { margin-bottom: 5px; color: var(--muted); font-weight: 550; }
.d-inp { width: 100%; min-width: 0; border: 0; border-bottom: 1px solid var(--line-strong); background: transparent; border-radius: 0; padding: 6px 0; font-size: 16px; outline: none; font-variant-numeric: tabular-nums; }
.d-stat { background: rgba(255, 255, 255, 0.72); border: 0; border-top: 1px solid var(--line); border-radius: 0 0 20px 20px; padding: 12px 16px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 4px 14px rgba(30, 42, 68, 0.045); }
.d-stat .d-label { color: var(--muted); font-weight: 550; }
.d-stat .seg { display: flex; flex-wrap: nowrap; gap: 0; background: rgba(30, 42, 68, 0.06); border-radius: 999px; padding: 3px; }
.d-st { font-size: 13.5px; font-weight: 500; color: var(--ink-2); padding: 5px 14px; border-radius: 999px; }
.d-st[aria-pressed="true"] { background: #fff; color: var(--ink); font-weight: 700; box-shadow: var(--sh-raise); }
.detail-actions { display: flex; justify-content: space-between; gap: 10px; margin-top: 24px; flex-wrap: wrap; }
.detail-actions .right { display: flex; gap: 8px; flex-wrap: wrap; }
.kv { font-size: 14.5px; color: var(--ink-2); margin-top: 4px; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.review-go { width: 100%; margin-top: 20px; padding: 12px; }
.loading { display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--ink-2); padding: 40px 0; }
.spinner { width: 20px; height: 20px; border-radius: 50%; border: 2.5px solid rgba(255, 123, 107, 0.22); border-top-color: var(--accent-deep); animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.result { margin-top: 20px; background: rgba(255, 255, 255, 0.72); border: 0; border-radius: 20px; padding: 16px 18px; box-shadow: 0 2px 12px rgba(30, 42, 68, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.result h3 { font-size: 18px; margin: 0 0 8px; color: var(--ink); }
.result h4 { font-size: 15.5px; margin: 16px 0 6px; color: var(--ink); }
.result p, .result li { color: var(--ink-2); }
.result .stat-row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.result .stat-row b { color: var(--ink); font-weight: 700; }
.gate { align-items: center; padding: 16px; }
.gate .sheet { border-radius: 28px; max-width: 380px; padding: 24px 22px 22px; transform: none; }
.gate .btn-primary { width: 100%; margin-top: 14px; padding: 12px; }
.gate .input + .input { margin-top: 10px; }
.gate .sheet-title + .input { margin-top: 12px; }
.gate-password-title { margin-top: 16px; }
.gate-error { color: var(--danger); font-size: 14px; margin-top: 8px; min-height: 20px; }
.gate-switch { width: 100%; margin-top: 10px; }
.settings-row { display: flex; gap: 10px; margin-top: 12px; }
.settings-shortcut { width: 100%; margin-top: 12px; }
.shortcut-step { margin-top: 16px; }
.shortcut-step:first-of-type { margin-top: 4px; }
.shortcut-step-title { font-size: 15px; font-weight: 700; color: var(--ink); margin-bottom: 8px; }
.shortcut-step .btn-primary, .shortcut-step .btn-ghost { width: 100%; padding: 12px; }
.shortcut-note { margin-top: 8px; font-size: 13.5px; color: var(--ink-2); line-height: 1.5; }
.shortcut-path { margin-top: 4px; font-size: 14.5px; color: var(--ink); line-height: 1.55; font-weight: 600; }
.shortcut-skip { width: 100%; margin-top: 16px; }
@media (max-width: 400px) {
  .brand { font-size: 20px; gap: 7px; }
  .brand svg { width: 26px; height: 26px; }
  .btn-quiet, .btn-review { padding: 7px 10px; font-size: 12.5px; }
  .icon-btn { width: 34px; height: 34px; }
  .cat-btn { font-size: 14.5px; }
  .cat-btn[aria-pressed="true"] { font-size: 15px; }
}
.trip-bar { margin-top: 14px; display: flex; flex-direction: column; gap: 10px; }
.trip-switch { display: flex; gap: 8px; overflow-x: auto; padding: 2px; scrollbar-width: none; }
.trip-switch::-webkit-scrollbar { display: none; }
.trip-chip { flex: 0 0 auto; border-radius: 999px; padding: 7px 14px; font-size: 14px; font-weight: 600; color: var(--expense-ink); background: var(--expense-bg); }
.trip-chip[aria-pressed="true"] { background: var(--accent-grad); color: #fff; box-shadow: var(--sh-accent); }
.trip-chip.add {
  display: inline-flex; align-items: center; gap: 6px; color: var(--ink-2);
  background: var(--glass-fill); padding: 7px 13px; box-shadow: var(--sh-raise), 0 0 0 0.5px rgba(30, 42, 68, 0.05);
}
.trip-chip.add svg { width: 16px; height: 16px; flex: 0 0 auto; }
.trip-modes {
  position: relative; display: inline-flex; align-self: flex-start; gap: 2px; padding: 4px;
  background: var(--glass-fill); border-radius: 999px; box-shadow: var(--sh-card);
}
.trip-modes .seg-thumb {
  top: 4px; bottom: 4px; background: #fff;
  box-shadow: var(--sh-raise);
}
.trip-mode {
  position: relative; z-index: 1;
  border-radius: 999px; padding: 6px 15px; font-size: 13.5px; font-weight: 600;
  color: var(--ink-2); background: transparent;
  transition: color .18s var(--ease), transform .16s var(--ease);
}
.trip-mode[aria-pressed="true"] { color: var(--expense-ink); font-weight: 700; background: transparent; box-shadow: none; }
.trip-card {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 15px 17px 14px;
  box-shadow: var(--sh-card);
  --payer: var(--expense);
}
.trip-card.payer-tone-0 { --payer: #FF7B6B; }
.trip-card.payer-tone-1 { --payer: #4E9FF5; }
.trip-card.payer-tone-2 { --payer: #8E7BF0; }
.trip-card.payer-tone-3 { --payer: #2EC287; }
.trip-card.payer-tone-4 { --payer: #F2AE3D; }
.trip-card[class*="payer-tone-"] { border-left: 4px solid var(--payer); }
.trip-card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.trip-amt { font-size: 23px; font-weight: 750; color: var(--payer, var(--expense-ink)); letter-spacing: -.025em; font-variant-numeric: tabular-nums; }
.trip-cat { font-size: 12.5px; font-weight: 650; color: var(--expense-ink); background: var(--expense-bg); border-radius: 999px; padding: 3px 9px; }
.trip-merchant { margin-top: 4px; font-size: 16.5px; font-weight: 650; color: var(--ink); }
.trip-time { margin-top: 2px; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.trip-payer { margin-top: 7px; font-size: 13.5px; font-weight: 500; color: var(--ink-2); display: flex; align-items: center; gap: 7px; }
.payer-mark { width: 22px; height: 22px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 750; color: #fff; background: var(--payer, var(--expense)); box-shadow: 0 2px 6px rgba(30, 42, 68, 0.14); }
.trip-parts { margin-top: 4px; font-size: 13px; color: var(--muted); }
.trip-pending { margin-top: 8px; font-size: 13px; font-weight: 700; color: var(--expense-ink); }
.pending-names { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.pending-name {
  border-radius: 999px; padding: 6px 12px; font-size: 13.5px; font-weight: 650;
  color: var(--expense-ink); background: var(--expense-bg);
}
.trip-confirm { margin-top: 10px; }
.avatars { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.avatar {
  width: 38px; height: 38px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 700; color: var(--ink-2); background: rgba(30, 42, 68, 0.06);
}
.avatar.on { color: #fff; background: var(--accent-grad); box-shadow: var(--sh-accent); }
.avatar.payer { outline: 2px solid var(--payer, var(--expense)); outline-offset: 2px; }
.settle-block {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 14px 17px;
  box-shadow: var(--sh-card);
}
.settle-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.settle-row:last-child { border-bottom: 0; }
.settle-name { display: flex; align-items: center; gap: 10px; font-weight: 650; color: var(--ink); }
.settle-net { font-weight: 750; font-variant-numeric: tabular-nums; padding: 3px 11px; border-radius: 999px; font-size: 14.5px; }
.settle-net.pos { color: var(--mint-ink); background: var(--mint-bg); }
.settle-net.neg { color: var(--expense-ink); background: var(--expense-bg); }
.transfer { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 15.5px; font-weight: 500; color: var(--ink); }
.transfer:last-child { border-bottom: 0; }
.transfer b { font-weight: 750; color: var(--expense-ink); font-variant-numeric: tabular-nums; }
.member-row { display: flex; gap: 8px; margin-top: 8px; }
.member-row .input { flex: 1; }
.cal {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 14px 14px 12px;
  box-shadow: var(--sh-card);
}
.cal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.cal-title { font-size: 16.5px; font-weight: 750; color: var(--ink); font-variant-numeric: tabular-nums; }
.cal-nav { width: 34px; height: 34px; border-radius: 999px; background: var(--expense-bg); color: var(--expense-ink); font-size: 20px; line-height: 1; }
.cal-week, .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
.cal-week span { text-align: center; font-size: 12px; color: var(--muted); padding: 4px 0; font-weight: 550; }
.cal-day { min-height: 48px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; color: var(--ink); }
.cal-day.mute { color: rgba(120, 131, 150, 0.42); }
.cal-day.has { background: var(--expense-bg); color: var(--expense-ink); font-weight: 700; }
.cal-day[aria-pressed="true"] { background: var(--accent-grad); color: #fff; box-shadow: var(--sh-accent); }
.cal-num { font-size: 14px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
.cal-sum { font-size: 10px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.cal-day-list { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }
.cal-day-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 4px 6px 0; }
.cal-day-head span { font-size: 15px; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
.cal-day-head b { font-size: 18px; font-weight: 750; color: var(--expense-ink); font-variant-numeric: tabular-nums; min-width: 4.6em; text-align: right; }
.expense-card {
  display: flex; flex-direction: row; align-items: center; gap: 13px; padding: 13px 16px;
}
.exp-ico {
  flex: 0 0 42px; width: 42px; height: 42px; border-radius: 14px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ic-bg, var(--expense-bg)); color: var(--ic-fg, var(--expense-ink));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
}
.exp-ico svg { width: 20px; height: 20px; }
.exp-body { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.exp-sub { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12.5px; color: var(--muted); font-weight: 500; font-variant-numeric: tabular-nums; }
.expense-amt, .cal-item-amt, .trip-amt { font-variant-numeric: tabular-nums; letter-spacing: -.025em; }
.expense-amt { flex: 0 0 auto; font-size: 18px; font-weight: 750; color: var(--ink); line-height: 1.2; text-align: right; }
.expense-name { font-size: 15.5px; font-weight: 650; color: var(--ink); overflow-wrap: anywhere; word-break: break-word; line-height: 1.3; }
@keyframes listRise { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
.list.is-entering > * { animation: listRise .24s var(--ease) both; }
.list.is-entering > *:nth-child(2) { animation-delay: 28ms; }
.list.is-entering > *:nth-child(3) { animation-delay: 56ms; }
.list.is-entering > *:nth-child(4) { animation-delay: 84ms; }
.list.is-entering > *:nth-child(n+5) { animation-delay: 105ms; }
.cal-item {
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--blur);
  backdrop-filter: var(--blur);
  border: 0;
  border-radius: var(--radius);
  padding: 14px 17px;
  box-shadow: var(--sh-card);
  cursor: pointer;
  display: flex; flex-direction: column; gap: 4px;
  transition: transform .22s var(--ease), box-shadow .22s var(--ease);
}
.cal-item:active { transform: scale(0.985); }
.cal-item-amt { font-size: 22px; font-weight: 750; color: var(--expense-ink); line-height: 1.15; }
.cal-item-name { font-size: 16.5px; font-weight: 650; color: var(--ink); overflow-wrap: anywhere; }
.cal-item-time { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.cal-page-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 4px 0 14px; }
.cal-page-title { font-size: 18px; font-weight: 750; color: var(--ink); }
.btn-cal { background: var(--accent-grad); color: #fff; box-shadow: var(--sh-accent); }
body[data-page="calendar"] .composer,
body[data-page="calendar"] .filters { display: none; }
body[data-page="voice"] .composer,
body[data-page="voice"] .filters { display: none; }
body[data-page="voice"] #btnVoiceJournal[aria-pressed="true"] { background: var(--c-grad); color: #fff; box-shadow: var(--sh-sel); }
body[data-page="todos"] .composer,
body[data-page="todos"] .filters { display: none; }
body[data-page="todos"] #btnTodos[aria-pressed="true"] { background: var(--c-grad); color: #fff; box-shadow: var(--sh-sel); }

/* V3: 收藏平台/场景筛选与资产卡片 */
.bm-filters { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
.bm-chip-row { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 6px; padding-bottom: 2px; scrollbar-width: none; }
.bm-chip-row::-webkit-scrollbar { display: none; }
.bm-chip {
  flex: 0 0 auto; border: 1px solid var(--hair); background: rgba(255,255,255,.7); color: var(--muted);
  border-radius: 999px; padding: 5px 11px; font-size: 12.5px; font-weight: 550; cursor: pointer;
  transition: background .16s var(--ease), color .16s var(--ease), border-color .16s var(--ease);
}
.bm-chip[aria-pressed="true"] { background: var(--ink); color: #fff; border-color: var(--ink); }
.bm-meta-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.bm-pill {
  font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px;
  background: rgba(18, 42, 82, .06); color: var(--ink-2);
}
.bm-pill.plat { background: #E9F3FF; color: #1E5EB0; }
.bm-pill.scene { background: #F0EBFF; color: #5B3FC4; }
.bm-highlights { margin: 7px 0 0; padding-left: 16px; font-size: 13px; color: var(--ink-2); line-height: 1.5; }
.bm-actions { display: flex; align-items: center; gap: 8px; margin-top: 9px; }
.bm-link, .bm-status-btn {
  display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 600;
  padding: 5px 11px; border-radius: 999px; text-decoration: none; cursor: pointer;
  border: 1px solid var(--hair); background: rgba(255,255,255,.85); color: var(--ink);
}
.bm-link { color: #1E5EB0; border-color: rgba(30,94,176,.22); background: #F1F7FF; }
.bm-status-btn.done { color: #167F54; border-color: rgba(22,127,84,.25); background: #E8F8F0; }

/* V3: 月度预算进度条 */
.budget-bar {
  margin-bottom: 10px; padding: 12px 14px; border-radius: 16px;
  background: rgba(255,255,255,.82); border: 1px solid var(--hair); cursor: pointer;
  transition: transform .15s var(--ease), box-shadow .15s var(--ease);
}
.budget-bar:hover { transform: translateY(-1px); }
.budget-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 13px; }
.budget-title { font-weight: 650; color: var(--ink); }
.budget-nums { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 12.5px; }
.budget-nums b { color: var(--ink); font-weight: 650; }
.budget-track { margin-top: 8px; height: 7px; border-radius: 999px; background: rgba(18,42,82,.08); overflow: hidden; }
.budget-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #34C759, #5AC8FA); transition: width .3s var(--ease); }
.budget-fill.warn { background: linear-gradient(90deg, #FF9F0A, #FFCC00); }
.budget-fill.over { background: linear-gradient(90deg, #FF453A, #FF6961); }

/* V3: 生活待办独立页 */
.todo-add-row { display: flex; gap: 8px; margin: 12px 0 4px; }
.todo-add-row .input { flex: 1; }
.todo-group-title { margin: 16px 4px 8px; font-size: 12.5px; font-weight: 650; color: var(--muted); }
.todo-group-title.overdue { color: #C9362C; }
.todo-row {
  display: flex; align-items: flex-start; gap: 10px; padding: 12px 13px; margin-bottom: 8px;
  border-radius: 16px; background: rgba(255,255,255,.86); border: 1px solid var(--hair);
}
.todo-check {
  flex: 0 0 auto; width: 22px; height: 22px; margin-top: 2px; border-radius: 50%;
  border: 1.8px solid rgba(18,42,82,.28); background: #fff; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; font-size: 12px; color: #fff;
}
.todo-check.done { background: #167F54; border-color: #167F54; }
.todo-body { flex: 1; min-width: 0; }
.todo-title { font-size: 15px; font-weight: 600; color: var(--ink); overflow-wrap: anywhere; cursor: pointer; }
.todo-title.done { text-decoration: line-through; color: var(--muted); }
.todo-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
.todo-due { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.todo-due.overdue { color: #C9362C; font-weight: 600; }
.todo-snooze {
  font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px;
  border: 1px solid var(--hair); background: rgba(255,255,255,.9); color: var(--ink-2); cursor: pointer;
}
.todo-date {
  font-size: 11.5px; padding: 2px 6px; border-radius: 8px;
  border: 1px solid var(--hair); background: #fff; color: var(--ink-2);
}
.todo-empty { padding: 36px 0; text-align: center; font-size: 14px; color: var(--muted); }
.list-load-error { padding: 36px 0; text-align: center; font-size: 14px; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 12px; }

/* V3: 旅行显式确认弹窗 */
.assign-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 6px; }
.assign-chip {
  padding: 6px 12px; border-radius: 999px; border: 1px solid var(--hair);
  background: rgba(255,255,255,.85); color: var(--ink-2); font-size: 13px; font-weight: 600; cursor: pointer;
}
.assign-chip[aria-pressed="true"] { background: var(--ink); color: #fff; border-color: var(--ink); }
.assign-toolbar { display: flex; gap: 6px; margin-top: 6px; }
.review-actions { display: flex; gap: 8px; align-items: center; }
.review-actions .review-go { flex: 1; }
.vj-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.vj-links .badge { font-size: 12.5px; padding: 4px 10px; font-variant-numeric: tabular-nums; }
.vj-tools { display: flex; align-items: center; gap: 10px; }
.vj-tools .search { flex: 1 1 auto; min-width: 0; }
.vj-cal-toggle { flex: 0 0 auto; width: 42px; height: 42px; box-shadow: var(--sh-card); }
.vj-cal-toggle[aria-expanded="true"] { background: var(--cb); color: var(--c-ink); }
.vj-cal {
  display: grid; grid-template-rows: 0fr; opacity: 0;
  pointer-events: none; margin-top: 0; overflow: hidden;
  transition: grid-template-rows .26s var(--ease), opacity .2s var(--ease), margin-top .24s var(--ease);
}
.vj-cal.is-open {
  grid-template-rows: 1fr; opacity: 1; pointer-events: auto; margin-top: 12px;
}
.vj-cal-inner { overflow: hidden; min-height: 0; padding: 2px 2px 8px; margin: -2px -2px -8px; }
.vj-cal .cal { overflow: hidden; }
.vj-cal .cal-nav { background: var(--diary-bg); color: var(--diary-ink); }
.vj-cal .cal-day { min-height: 44px; gap: 4px; }
.vj-cal .cal-day.has { background: transparent; color: var(--ink); font-weight: 700; }
.vj-cal button.cal-day.has { transition: transform .16s var(--ease), background .18s var(--ease), box-shadow .18s var(--ease), color .18s var(--ease); }
.vj-cal button.cal-day.has:active { transform: scale(0.94); }
.vj-cal .cal-day[aria-pressed="true"] { background: var(--c-grad); color: #fff; box-shadow: var(--sh-sel); }
.vj-cal .cal-day.is-picked { animation: vjDayPop .28s var(--spring) both; }
.vj-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--diary); }
.vj-cal .cal-day[aria-pressed="true"] .vj-dot { background: #fff; }
.vj-cal .cal-day.is-picked .vj-dot { animation: vjDotPop .28s var(--spring) both; }
@keyframes vjDayPop { from { transform: scale(0.9); } to { transform: none; } }
@keyframes vjDotPop { from { transform: scale(0.35); } to { transform: none; } }
@keyframes vjCalSlideNext { from { opacity: 0; transform: translate3d(14px, 0, 0); } to { opacity: 1; transform: none; } }
@keyframes vjCalSlidePrev { from { opacity: 0; transform: translate3d(-14px, 0, 0); } to { opacity: 1; transform: none; } }
.vj-cal-month.is-slide-next { animation: vjCalSlideNext .19s var(--ease) both; }
.vj-cal-month.is-slide-prev { animation: vjCalSlidePrev .19s var(--ease) both; }
.vj-chip {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; margin: 16px 0 2px; padding: 6px 8px 6px 13px; border-radius: 999px;
  font-size: 13.5px; font-weight: 650; color: var(--diary-ink); background: var(--diary-bg); font-variant-numeric: tabular-nums;
}
.vj-chip span { font-size: 16px; line-height: 1; opacity: .7; }
.vj-list .vj-chip + .card { margin-top: 6px; }
.vj-day { margin: 20px 6px 9px; font-size: 13px; font-weight: 650; color: var(--muted); font-variant-numeric: tabular-nums; }
.vj-list { display: flex; flex-direction: column; gap: 10px; }
.vj-list.is-entering > * { animation: listRise .24s var(--ease) both; }
.vj-list.is-entering > *:nth-child(2) { animation-delay: 28ms; }
.vj-list.is-entering > *:nth-child(3) { animation-delay: 56ms; }
.vj-list.is-entering > *:nth-child(4) { animation-delay: 84ms; }
.vj-list.is-entering > *:nth-child(n+5) { animation-delay: 105ms; }
.vj-list .vj-day:first-child { margin-top: 18px; }
.vj-entry-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.vj-title { font-size: 16px; font-weight: 650; color: var(--ink); letter-spacing: -.01em; overflow-wrap: anywhere; word-break: break-word; }
.vj-text {
  margin-top: 5px; font-size: 14.5px; line-height: 1.65; color: var(--ink-2); overflow-wrap: anywhere; word-break: break-word;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.vj-empty { padding: 40px 0; text-align: center; font-size: 14.5px; color: var(--muted); }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 2s; }
  button, .card, .cal-item, .toast, .overlay, .sheet, .seg-thumb, .sub-drawer, .sub-chev, .toast-undo, .vj-cal, .vj-cal .cal-day, .vj-dot, .vj-cal-month { transition: none; animation: none; }
  .list.is-entering > *, .vj-list.is-entering > * { animation: none; }
}
</style>
</head>
<body>
<div class="toasts" id="toasts" aria-live="polite"></div>
<main class="app">
  <header class="top">
    <div class="brand">
      <svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="kG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF9E8E"/><stop offset="100%" stop-color="#FF6E62"/></linearGradient></defs><rect x='19' y='12' width='26' height='40' rx='7' fill='url(#kG)'/><circle cx='38' cy='32' r='2.6' fill='#FFFFFF'/><path d='M12 24a11 11 0 0 0 0 16' stroke='#FF7F70' stroke-width='3.2' fill='none' stroke-linecap='round'/></svg>
      <span>敲敲</span>
    </div>
    <div class="top-actions">
      <button class="btn-quiet" id="btnTodos" type="button" aria-pressed="false">待办</button>
      <button class="btn-quiet" id="btnVoiceJournal" type="button" aria-pressed="false">口述日记</button>
      <button class="btn-quiet" id="btnLedgerCal" type="button">记账日历</button>
      <button class="btn-review" id="btnReview" type="button">AI 复盘</button>
      <button class="icon-btn" id="btnSettings" type="button" aria-label="访问口令设置">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
      </button>
    </div>
  </header>
  <section class="composer">
    <div class="composer-wrap">
      <textarea id="input" rows="2" placeholder="输入账单、想法或链接，AI 自动分类…" aria-label="输入内容、查找或向 AI 提问"></textarea>
      <button class="composer-clear" id="inputClear" type="button" aria-label="清除输入" hidden>×</button>
    </div>
    <div class="composer-row">
      <div class="composer-modes" id="composerModes" data-active-mode="ingest" role="group" aria-label="操作模式">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="mode-pill" type="button" data-mode="ingest" aria-pressed="true">记</button>
        <button class="mode-pill" type="button" data-mode="search" aria-pressed="false">查</button>
        <button class="mode-pill" type="button" data-mode="ai" aria-pressed="false">AI</button>
      </div>
      <div class="composer-actions">
        <button class="btn-primary" id="btnSend" type="button">Go!</button>
      </div>
    </div>
  </section>
  <section class="filters">
    <div class="nav-l1" id="catPills" role="group" aria-label="分类筛选">
      <span class="seg-thumb" aria-hidden="true"></span>
      <button class="cat-btn" type="button" data-cat="expense" aria-pressed="true">记账</button>
      <button class="cat-btn" type="button" data-cat="article" aria-pressed="false">收藏</button>
    </div>
    <div class="nav-tree" id="subTree" hidden>
      <button class="sub-toggle" id="subToggle" type="button" aria-expanded="false" aria-controls="subDrawer"><span id="subToggleLabel">按分类查找</span><span class="sub-chev" aria-hidden="true">⌄</span></button>
      <div class="sub-drawer" id="subDrawer" aria-hidden="true">
        <div class="sub-drawer-inner">
          <div class="nav-l2" id="subPills" role="group" aria-label="二级分类"></div>
        </div>
      </div>
    </div>
    <div class="bm-filters" id="bmFilters" hidden>
      <div class="bm-chip-row" id="bmPlatformPills" role="group" aria-label="来源平台"></div>
      <div class="bm-chip-row" id="bmScenePills" role="group" aria-label="场景类型"></div>
    </div>
    <div class="trip-bar" id="tripBar" hidden>
      <div class="trip-switch" id="tripSwitch" role="group" aria-label="旅行项目"></div>
      <div class="trip-modes" id="tripModes" role="group" aria-label="旅行视图">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="trip-mode" type="button" data-trip-mode="flow" aria-pressed="true">流水</button>
        <button class="trip-mode" type="button" data-trip-mode="calendar" aria-pressed="false">日历</button>
        <button class="trip-mode" type="button" data-trip-mode="settle" aria-pressed="false">结算</button>
      </div>
    </div>
  </section>
  <section class="list" id="budgetWrap" hidden></section>
  <section class="list" id="list" aria-live="polite"></section>
  <section class="list" id="tripPanel" hidden aria-live="polite"></section>
  <section id="todoPage" hidden aria-live="polite">
    <div class="cal-page-bar">
      <button class="btn-quiet" id="btnTodoBack" type="button">返回</button>
      <div class="cal-page-title">生活待办</div>
      <span style="width:64px"></span>
    </div>
    <div class="todo-add-row">
      <input class="input" id="todoAddInput" type="text" placeholder="添加待办，如：明天下午3点取快递" maxlength="200" aria-label="新待办">
      <button class="btn-primary" id="btnTodoAdd" type="button">添加</button>
    </div>
    <div id="todoBody"></div>
  </section>
  <section id="ledgerCalPage" hidden aria-live="polite">
    <div class="cal-page-bar">
      <button class="btn-quiet" id="btnCalBack" type="button">返回</button>
      <div class="cal-page-title">记账日历</div>
      <span style="width:64px"></span>
    </div>
    <div id="ledgerCalBody"></div>
  </section>
  <section id="voicePage" hidden>
    <div class="cal-page-bar">
      <button class="btn-quiet" id="btnVoiceBack" type="button">返回</button>
      <div class="cal-page-title">口述日记</div>
      <span style="width:64px"></span>
    </div>
    <div class="vj-tools">
      <div class="search vj-search">
        <input id="vjSearch" type="search" placeholder="搜索日记" aria-label="搜索日记" autocomplete="off">
        <svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      </div>
      <button class="icon-btn vj-cal-toggle" id="vjCalToggle" type="button" aria-label="日历" aria-expanded="false" aria-controls="vjCal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg></button>
    </div>
    <div class="vj-cal" id="vjCal" aria-hidden="true" inert><div class="vj-cal-inner" id="vjCalInner"></div></div>
    <div class="vj-list" id="vjList" aria-live="polite"></div>
  </section>
</main>

<div class="overlay drawer" id="detailOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="detailTitle">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="detailTitle">详情</div>
      <button class="close" type="button" data-close="detailOverlay" aria-label="关闭">×</button>
    </div>
    <div id="detailBody"></div>
  </div>
</div>

<div class="overlay" id="tripOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tripFormTitle" style="max-width:420px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="tripFormTitle">新旅行</div>
      <button class="close" type="button" data-close="tripOverlay" aria-label="关闭">×</button>
    </div>
    <div class="field"><label for="tripName">名称</label><input class="input" id="tripName" maxlength="40"></div>
    <div class="field"><label for="tripMembers">成员</label><input class="input" id="tripMembers" maxlength="80"></div>
    <div class="member-row"><button class="btn-primary" id="btnCreateTrip" type="button" style="width:100%;padding:11px">建立</button></div>
  </div>
</div>

<div class="overlay" id="reviewOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="reviewTitle">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="reviewTitle">AI 复盘</div>
      <button class="close" type="button" data-close="reviewOverlay" aria-label="关闭">×</button>
    </div>
    <div class="review-form">
      <div class="field"><div class="label">时间</div><div class="seg" id="rvRange">
        <button class="pill" type="button" data-v="7d" aria-pressed="true">近 7 天</button>
        <button class="pill" type="button" data-v="30d" aria-pressed="false">近 30 天</button>
        <button class="pill" type="button" data-v="all" aria-pressed="false">全部</button>
      </div></div>
      <div class="field"><div class="label">分类</div><div class="seg" id="rvCat">
        <button class="pill" type="button" data-v="all" aria-pressed="true">全部</button>
        <button class="pill" type="button" data-v="article" aria-pressed="false">收藏</button>
        <button class="pill" type="button" data-v="english" aria-pressed="false">英语</button>
        <button class="pill" type="button" data-v="expense" aria-pressed="false">记账</button>
        <button class="pill" type="button" data-v="diary" aria-pressed="false">日记</button>
      </div></div>
      <div class="review-actions">
        <button class="btn-primary review-go" id="btnRunReview" type="button">开始复盘</button>
        <button class="btn-ghost" id="btnQuickWeekReview" type="button">一键本周复盘</button>
      </div>
    </div>
    <div id="reviewResult"></div>
  </div>
</div>

<div class="overlay" id="budgetOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="budgetTitle" style="max-width:420px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="budgetTitle">月度预算</div>
      <button class="close" type="button" data-close="budgetOverlay" aria-label="关闭">×</button>
    </div>
    <div class="field">
      <label for="budgetAmount">每月预算（元，填 0 表示关闭）</label>
      <input class="input" id="budgetAmount" inputmode="decimal" placeholder="例如：3000">
    </div>
    <div class="settings-row">
      <button class="btn-ghost" id="btnClearBudget" type="button">关闭预算</button>
      <span style="flex:1"></span>
      <button class="btn-primary" id="btnSaveBudget" type="button">保存</button>
    </div>
  </div>
</div>

<div class="overlay" id="tripAssignOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tripAssignTitle" style="max-width:440px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="tripAssignTitle">确认这笔消费的分账</div>
      <button class="close" type="button" data-close="tripAssignOverlay" aria-label="关闭">×</button>
    </div>
    <div id="tripAssignBody"></div>
  </div>
</div>

<div class="overlay" id="settingsOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" style="max-width:420px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="settingsTitle">访问口令</div>
      <button class="close" type="button" data-close="settingsOverlay" aria-label="关闭">×</button>
    </div>
    <input class="input" id="settingsToken" type="password" autocomplete="current-password" aria-label="新的访问口令">
    <div class="settings-row">
      <button class="btn-ghost" id="btnClearToken" type="button">清除口令</button>
      <span style="flex:1"></span>
      <button class="btn-primary" id="btnSaveToken" type="button">保存</button>
    </div>
    <button class="btn-ghost settings-shortcut" id="btnShortcutGuide" type="button">一键配置快捷指令</button>
  </div>
</div>

<div class="overlay" id="shortcutOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shortcutTitle" style="max-width:420px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="shortcutTitle">一键配置快捷指令</div>
      <button class="close" type="button" data-close="shortcutOverlay" aria-label="关闭">×</button>
    </div>
    <div class="shortcut-step">
      <div class="shortcut-step-title">1. 一键复制口令</div>
      <button class="btn-primary" id="btnCopyShortcutToken" type="button">复制口令</button>
    </div>
    <div class="shortcut-step">
      <div class="shortcut-step-title">2. 添加快捷指令</div>
      <button class="btn-primary" id="btnAddShortcut" type="button">添加快捷指令</button>
      <div class="shortcut-note" id="shortcutImportNote">导入时粘贴刚复制的口令</div>
    </div>
    <div class="shortcut-step">
      <div class="shortcut-step-title">3. 开启背面轻点</div>
      <div class="shortcut-path">设置 → 辅助功能 → 触控 → 轻点背面 → 轻点两下 → 敲敲</div>
      <div class="shortcut-note">iPhone 15 Pro 及以上也可绑定操作按钮</div>
    </div>
    <button class="btn-ghost shortcut-skip" id="btnSkipShortcut" type="button">稍后再说</button>
  </div>
</div>

<div class="overlay gate" id="gate" hidden>
  <form class="sheet" id="gateForm" role="dialog" aria-modal="true" aria-labelledby="gateTitle">
    <div id="gateLoginFields">
      <div class="sheet-title" id="gateTitle">访问口令</div>
      <input class="input" id="gateInput" type="password" autocomplete="current-password" aria-label="访问口令">
    </div>
    <div id="gateRegisterFields" hidden>
      <div class="sheet-title" id="gateRegisterTitle">邀请码</div>
      <input class="input" id="gateInvite" type="text" autocomplete="one-time-code" aria-label="邀请码" autocapitalize="characters">
      <div class="sheet-title gate-password-title" id="gatePasswordTitle">设置口令</div>
      <input class="input" id="gateNewPassword" type="password" autocomplete="new-password" aria-label="设置口令">
    </div>
    <div class="gate-error" id="gateError"></div>
    <button class="btn-primary" type="submit" id="gateSubmit">进入</button>
    <button class="btn-ghost gate-switch" id="gateToggle" type="button">邀请码注册</button>
  </form>
</div>

<script>
(function () {
  "use strict";
  var TOKEN_KEY = "knock_app_token";
  var BOOK = { expense: "记账", article: "收藏", diary: "日记", english: "英语" };
  var CATS = ["expense", "article", "diary", "english"];
  var SUBS = {
    expense: ["餐饮", "购物", "日用", "交通", "娱乐", "居住", "医疗", "学习", "社交", "其他"],
    article: ["人文", "娱乐", "生活技能", "科技效率", "学习成长", "商业财经", "灵感", "其他"],
    english: ["人文", "娱乐", "生活技能", "科技效率", "学习成长", "商业财经", "灵感", "其他"],
    diary: ["人文", "娱乐", "生活技能", "科技效率", "学习成长", "商业财经", "灵感", "工作", "生活", "学习", "健康", "其他"]
  };
  var BM_PLATFORMS = ["全部", "小红书", "抖音", "公众号", "B站", "知乎", "微博", "网页"];
  var BM_SCENES = ["全部", "探店", "食谱", "工具", "攻略", "种草", "干货", "灵感"];
  var state = { token: "", page: "list", mode: "ingest", category: "expense", subcategory: "all", subOpen: false, tag: "", q: "", bmPlatform: "全部", bmScene: "全部", bmOpenOnly: false, items: [], todoItems: [], budgetCents: 0, monthlySpentCents: 0, pendingAuto: null, projects: [], activeProjectId: "", tripMode: "flow", board: null, calYear: 0, calMonth: 0, calDay: "", pCalYear: 0, pCalMonth: 0, pCalDay: "", vjQ: "", vjExpenses: [], vjCalOpen: false, vjCalYear: 0, vjCalMonth: 0, vjDay: "", loadError: "" };
  function safeHttpUrl(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    try {
      var u = new URL(s);
      if (u.protocol === "http:" || u.protocol === "https:") return u.toString();
    } catch (e) {}
    return "";
  }
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "¥" + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2); }
  function fmtTime(iso) {
    var raw = String(iso || "");
    var d = new Date(raw);
    if (isNaN(d.getTime())) return "";
    var pad = function (x) { return (x < 10 ? "0" : "") + x; };
    var beijing = raw.indexOf("+08:00") >= 0;
    var bj = beijing ? new Date(d.getTime() + 8 * 3600 * 1000) : d;
    var now = beijing ? new Date(Date.now() + 8 * 3600 * 1000) : new Date();
    var hours = beijing ? bj.getUTCHours() : d.getHours();
    var minutes = beijing ? bj.getUTCMinutes() : d.getMinutes();
    var hm = pad(hours) + ":" + pad(minutes);
    var sameDay = beijing
      ? bj.getUTCFullYear() === now.getUTCFullYear() && bj.getUTCMonth() === now.getUTCMonth() && bj.getUTCDate() === now.getUTCDate()
      : d.toDateString() === now.toDateString();
    if (sameDay) return hm;
    var month = beijing ? bj.getUTCMonth() + 1 : d.getMonth() + 1;
    var day = beijing ? bj.getUTCDate() : d.getDate();
    return month + "/" + day + " " + hm;
  }
  function errMsg(data, fallback) {
    if (!data) return fallback;
    if (data.error && typeof data.error === "object") return data.error.message || fallback;
    if (typeof data.error === "string") return data.error;
    return fallback;
  }
  function dismissToast(el) {
    if (!el || !el.parentNode) return;
    el.classList.remove("show");
    setTimeout(function () { if (el.parentNode) el.remove(); }, 260);
  }
  function toast(msg, type, ms) {
    var el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " error" : "");
    el.textContent = msg;
    $("toasts").appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    var timer = setTimeout(function () { dismissToast(el); }, ms || 2400);
    el._toastTimer = timer;
    return el;
  }
  function toastUndo(msg, onUndo, ms) {
    var el = document.createElement("div");
    el.className = "toast undo";
    var label = document.createElement("span");
    label.textContent = msg;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-undo";
    btn.textContent = "撤销";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (el._toastTimer) clearTimeout(el._toastTimer);
      dismissToast(el);
      if (onUndo) onUndo();
    });
    el.appendChild(label);
    el.appendChild(btn);
    $("toasts").appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    el._toastTimer = setTimeout(function () { dismissToast(el); }, ms || 5000);
    return el;
  }
  function api(path, options) {
    options = options || {};
    var method = String(options.method || "GET").toUpperCase();
    var headers = { "Authorization": "Bearer " + state.token };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.headers) Object.keys(options.headers).forEach(function (k) { headers[k] = options.headers[k]; });
    var canRetry = method === "GET";
    var delays = [300, 800];
    function wait(ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }
    function retryableStatus(status) {
      return status === 500 || status === 502 || status === 503 || status === 504;
    }
    function request(attempt) {
      return fetch(path, {
        method: method,
        headers: headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        keepalive: !!options.keepalive
      }).then(function (res) {
        if (canRetry && attempt < delays.length && retryableStatus(res.status)) {
          return wait(delays[attempt]).then(function () { return request(attempt + 1); });
        }
        var ct = res.headers.get("content-type") || "";
        if (ct.indexOf("text/markdown") >= 0) {
          if (!res.ok) throw new Error("导出失败");
          return res.text();
        }
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.status === 401) {
            showGate("访问口令不正确");
            var e = new Error(errMsg(data, "访问口令不正确"));
            e.status = 401;
            throw e;
          }
          if (!res.ok || data.ok === false) {
            var err = new Error(errMsg(data, "请求失败（" + res.status + "）"));
            err.status = res.status;
            err.payload = data;
            throw err;
          }
          return data;
        });
      }, function () {
        if (canRetry && attempt < delays.length) {
          return wait(delays[attempt]).then(function () { return request(attempt + 1); });
        }
        throw new Error("网络连接失败，请稍后重试");
      });
    }
    return request(0);
  }
  function loadErrorHtml() {
    return '<div class="list-load-error"><div>' + esc(state.loadError) + '</div><button class="btn-quiet" type="button" data-list-retry="1">重试</button></div>';
  }
  function showLoadError(e) {
    state.loadError = (e && e.message) || "请求失败";
    render();
  }
  function retryLoad() {
    if (!state.token) { showGate(""); return Promise.resolve(); }
    return api("/api/auth").then(afterAuth).catch(function (e) {
      if (e.status !== 401) showLoadError(e);
    });
  }
  function getSavedToken() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function saveToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  var gateMode = "login";
  function setGateMode(mode) {
    gateMode = mode === "register" ? "register" : "login";
    $("gateLoginFields").hidden = gateMode !== "login";
    $("gateRegisterFields").hidden = gateMode !== "register";
    $("gateSubmit").textContent = gateMode === "register" ? "注册" : "进入";
    $("gateToggle").textContent = gateMode === "register" ? "返回登录" : "邀请码注册";
    $("gateForm").setAttribute("aria-labelledby", gateMode === "register" ? "gateRegisterTitle" : "gateTitle");
    $("gateError").textContent = "";
    setTimeout(function () { $(gateMode === "register" ? "gateInvite" : "gateInput").focus(); }, 80);
  }
  function showGate(msg) { $("gateError").textContent = msg || ""; openOverlay("gate"); setTimeout(function () { $(gateMode === "register" ? "gateInvite" : "gateInput").focus(); }, 80); }
  function hideGate() {
    $("gateError").textContent = "";
    $("gateInput").value = "";
    $("gateInvite").value = "";
    $("gateNewPassword").value = "";
    setGateMode("login");
    closeOverlay("gate");
  }
  $("gateToggle").addEventListener("click", function () { setGateMode(gateMode === "login" ? "register" : "login"); });
  $("gateForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var btn = $("gateSubmit");
    if (gateMode === "register") {
      var invite = $("gateInvite").value.trim();
      var pwd = $("gateNewPassword").value.trim();
      if (!invite) { $("gateError").textContent = "请输入邀请码"; return; }
      if (!pwd) { $("gateError").textContent = "请设置访问口令"; return; }
      btn.disabled = true;
      fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite_code: invite, password: pwd })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.ok === false) {
            var err = new Error(errMsg(data, "注册失败"));
            err.status = res.status;
            throw err;
          }
          var prev = state.token; state.token = pwd;
          return api("/api/auth").then(function () { saveToken(pwd); hideGate(); afterAuth(); openShortcutGuide(); }).catch(function (e) {
            state.token = prev; throw e;
          });
        });
      }).catch(function (e) {
        $("gateError").textContent = e.message || "注册失败";
      }).then(function () { btn.disabled = false; });
      return;
    }
    var t = $("gateInput").value.trim();
    if (!t) { $("gateError").textContent = "请输入访问口令"; return; }
    btn.disabled = true;
    var prev = state.token; state.token = t;
    api("/api/auth").then(function () { saveToken(t); hideGate(); afterAuth(); }).catch(function (e) {
      state.token = prev; $("gateError").textContent = e.status === 401 ? "访问口令不正确" : e.message;
    }).then(function () { btn.disabled = false; });
  });
  $("btnSettings").addEventListener("click", function () { $("settingsToken").value = ""; openOverlay("settingsOverlay"); });
  $("btnSaveToken").addEventListener("click", function () {
    var t = $("settingsToken").value.trim();
    if (!t) { closeOverlay("settingsOverlay"); return; }
    var prev = state.token; state.token = t;
    api("/api/auth").then(function () { saveToken(t); closeOverlay("settingsOverlay"); loadItems(); }).catch(function (e) {
      state.token = prev; if (e.status !== 401) toast(e.message, "error");
    });
  });
  $("btnClearToken").addEventListener("click", function () {
    saveToken(""); state.token = ""; state.items = []; render(); closeOverlay("settingsOverlay"); showGate("");
  });
  var shortcutIcloudUrl = "";
  function applyShortcutConfig(url) {
    shortcutIcloudUrl = url || "";
    var btn = $("btnAddShortcut");
    var note = $("shortcutImportNote");
    if (shortcutIcloudUrl) {
      btn.disabled = false;
      btn.textContent = "添加快捷指令";
      note.hidden = false;
    } else {
      btn.disabled = true;
      btn.textContent = "暂不可用";
      note.hidden = true;
    }
  }
  function loadShortcutConfig() {
    if (!state.token) return Promise.resolve("");
    return api("/api/config").then(function (data) {
      applyShortcutConfig(data && data.shortcut_icloud_url);
      return shortcutIcloudUrl;
    }).catch(function () {
      applyShortcutConfig("");
      return "";
    });
  }
  function openShortcutGuide() {
    applyShortcutConfig(shortcutIcloudUrl);
    openOverlay("shortcutOverlay");
    loadShortcutConfig();
  }
  $("btnShortcutGuide").addEventListener("click", function () {
    closeOverlay("settingsOverlay");
    openShortcutGuide();
  });
  $("btnSkipShortcut").addEventListener("click", function () { closeOverlay("shortcutOverlay"); });
  $("btnCopyShortcutToken").addEventListener("click", function () {
    var token = state.token || getSavedToken();
    var btn = $("btnCopyShortcutToken");
    if (!token) { toast("请先登录", "error"); return; }
    var done = function () {
      btn.textContent = "已复制";
      setTimeout(function () { btn.textContent = "复制口令"; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(token).then(done).catch(function () { toast("复制失败", "error"); });
    } else {
      try {
        var ta = document.createElement("textarea");
        ta.value = token; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
        done();
      } catch (e) { toast("复制失败", "error"); }
    }
  });
  $("btnAddShortcut").addEventListener("click", function () {
    if (!shortcutIcloudUrl) return;
    window.open(shortcutIcloudUrl, "_blank", "noopener");
  });
  function resetSheetDrag(overlay) {
    if (!overlay) return;
    var sheet = overlay.querySelector(".sheet");
    if (!sheet) return;
    sheet.classList.remove("is-dragging");
    sheet.style.transform = "";
    overlay.style.opacity = "";
  }
  function openOverlay(id) {
    var o = $(id); o.hidden = false;
    resetSheetDrag(o);
    var sheet = o.querySelector(".sheet");
    if (sheet) sheet.scrollTop = 0;
    requestAnimationFrame(function () { o.classList.add("show"); });
    document.body.style.overflow = "hidden";
  }
  function closeOverlay(id) {
    var o = $(id); o.classList.remove("show");
    resetSheetDrag(o);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () { o.hidden = true; }, reduce ? 0 : 200);
    var anyOpen = ["detailOverlay", "reviewOverlay", "settingsOverlay", "shortcutOverlay", "gate", "tripOverlay", "budgetOverlay", "tripAssignOverlay"].some(function (x) { return x !== id && !$(x).hidden; });
    if (!anyOpen) document.body.style.overflow = "";
  }
  var suppressOverlayClick = false;
  document.addEventListener("click", function (ev) {
    if (suppressOverlayClick) { suppressOverlayClick = false; return; }
    var c = ev.target.closest("[data-close]");
    if (c) { closeOverlay(c.getAttribute("data-close")); return; }
    if (ev.target.classList && ev.target.classList.contains("overlay") && ev.target.id !== "gate") closeOverlay(ev.target.id);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    ["detailOverlay", "reviewOverlay", "settingsOverlay", "shortcutOverlay", "tripOverlay", "budgetOverlay", "tripAssignOverlay"].forEach(function (id) { if (!$(id).hidden) closeOverlay(id); });
  });
  function queryString() {
    var p = new URLSearchParams();
    if (state.page === "todos") {
      p.set("category", "diary");
      p.set("todo_only", "1");
      p.set("limit", "500");
      return p.toString();
    }
    if (state.page === "voice") {
      p.set("category", "diary");
      if (state.vjQ) p.set("q", state.vjQ);
      return p.toString();
    }
    if (state.page === "calendar") p.set("category", "expense");
    else if (state.category !== "all") p.set("category", state.category);
    if (state.page !== "calendar") {
      if (state.subcategory !== "all") p.set("subcategory", state.subcategory);
    }
    if (state.page === "list" && state.category === "article") {
      if (state.bmPlatform && state.bmPlatform !== "全部") p.set("platform", state.bmPlatform);
      if (state.bmScene && state.bmScene !== "全部") p.set("scene_type", state.bmScene);
      if (state.bmOpenOnly) p.set("status", "open");
    }
    if (state.tag) p.set("tag", state.tag);
    else if (state.q) p.set("q", state.q);
    return p.toString();
  }
  var UNDO_MS = 5000;
  var PENDING_DEL_KEY = "knock_pending_delete";
  var pendingDelete = null;
  var undoToastEl = null;
  function readPersistedDeleteIds() {
    try {
      var raw = localStorage.getItem(PENDING_DEL_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch (e) { return []; }
  }
  function writePersistedDeleteIds(ids) {
    try {
      if (ids && ids.length) localStorage.setItem(PENDING_DEL_KEY, JSON.stringify(ids));
      else localStorage.removeItem(PENDING_DEL_KEY);
    } catch (e) {}
  }
  function persistDeleteId(id, on) {
    if (!id) return;
    var ids = readPersistedDeleteIds().filter(function (x) { return x !== id; });
    if (on) ids.push(id);
    writePersistedDeleteIds(ids);
  }
  function isHiddenDeleteId(id) {
    if (!id) return false;
    if (pendingDelete && pendingDelete.id === id) return true;
    return readPersistedDeleteIds().indexOf(id) >= 0;
  }
  function filterHiddenDeletes(items) {
    return (items || []).filter(function (it) { return it && !isHiddenDeleteId(it.id); });
  }
  function splitEqualCentsLocal(amountCents, count) {
    var total = Math.round(Number(amountCents) || 0);
    var n = Math.max(0, Math.floor(Number(count) || 0));
    if (n <= 0) return [];
    if (total < 0) return splitEqualCentsLocal(-total, n).map(function (x) { return -x; });
    var base = Math.floor(total / n);
    var rem = total % n;
    var shares = [];
    var i;
    for (i = 0; i < n; i++) {
      shares.push(base + (rem > 0 ? 1 : 0));
      if (rem > 0) rem -= 1;
    }
    return shares;
  }
  function recomputeBoardView(board, expenses) {
    var members = (board.project && board.project.members) || [];
    var index = {};
    members.forEach(function (m, i) { if (m && m.id) index[m.id] = i; });
    var netsMap = {};
    members.forEach(function (m) {
      if (m && m.id) netsMap[m.id] = { id: m.id, name: m.name || m.id, paid_cents: 0, share_cents: 0, net_cents: 0 };
    });
    (expenses || []).forEach(function (exp) {
      if (exp.confirm_status === "pending") return;
      var amount = Math.round(Number(exp.amount_cents) || 0);
      var payer = exp.payer_id;
      var parts = (exp.participant_ids || []).filter(function (id) { return index[id] != null; });
      if (!parts.length || amount === 0) return;
      if (payer && netsMap[payer]) netsMap[payer].paid_cents += amount;
      else if (payer && !netsMap[payer]) netsMap[payer] = { id: payer, name: exp.payer_name || payer, paid_cents: amount, share_cents: 0, net_cents: 0 };
      var shares = splitEqualCentsLocal(amount, parts.length);
      parts.forEach(function (id, i) {
        if (!netsMap[id]) netsMap[id] = { id: id, name: id, paid_cents: 0, share_cents: 0, net_cents: 0 };
        netsMap[id].share_cents += shares[i] || 0;
      });
    });
    var nets = Object.keys(netsMap).map(function (id) {
      var row = netsMap[id];
      row.net_cents = row.paid_cents - row.share_cents;
      return row;
    });
    nets.sort(function (a, b) {
      var ia = index[a.id] != null ? index[a.id] : 999;
      var ib = index[b.id] != null ? index[b.id] : 999;
      return ia - ib;
    });
    var debtors = [];
    var creditors = [];
    nets.forEach(function (row) {
      var net = Math.round(Number(row.net_cents) || 0);
      if (net < 0) debtors.push({ id: row.id, name: row.name, remain: -net });
      else if (net > 0) creditors.push({ id: row.id, name: row.name, remain: net });
    });
    var byRemain = function (a, b) { return b.remain - a.remain || String(a.name).localeCompare(String(b.name), "zh"); };
    debtors.sort(byRemain);
    creditors.sort(byRemain);
    var transfers = [];
    var di = 0;
    var ci = 0;
    while (di < debtors.length && ci < creditors.length) {
      var pay = Math.min(debtors[di].remain, creditors[ci].remain);
      if (pay > 0) transfers.push({ from_id: debtors[di].id, from_name: debtors[di].name, to_id: creditors[ci].id, to_name: creditors[ci].name, amount_cents: pay });
      debtors[di].remain -= pay;
      creditors[ci].remain -= pay;
      if (debtors[di].remain === 0) di += 1;
      if (creditors[ci].remain === 0) ci += 1;
    }
    var dayMap = {};
    (expenses || []).forEach(function (exp) {
      var key = dayKeyOf(exp);
      if (!key) return;
      if (!dayMap[key]) dayMap[key] = { day: key, total_cents: 0, count: 0, expense_ids: [] };
      dayMap[key].total_cents += Math.round(Number(exp.amount_cents) || 0);
      dayMap[key].count += 1;
      dayMap[key].expense_ids.push(exp.id);
    });
    var days = Object.keys(dayMap).sort().reverse().map(function (k) { return dayMap[k]; });
    var netSum = nets.reduce(function (s, n) { return s + n.net_cents; }, 0);
    var transferSum = transfers.reduce(function (s, t) { return s + t.amount_cents; }, 0);
    var creditSum = nets.reduce(function (s, n) { return s + Math.max(0, n.net_cents); }, 0);
    return {
      project: board.project,
      expenses: expenses,
      days: days,
      nets: nets,
      transfers: transfers,
      balanced: netSum === 0 && transferSum === creditSum
    };
  }
  function visibleBoard(board) {
    if (!board) return board;
    var expenses = (board.expenses || []).filter(function (exp) { return !exp.item_id || !isHiddenDeleteId(exp.item_id); });
    if (expenses.length === (board.expenses || []).length) return board;
    return recomputeBoardView(board, expenses);
  }
  function sendItemDelete(id, keepalive) {
    return api("/api/items/" + encodeURIComponent(id), { method: "DELETE", keepalive: !!keepalive }).then(function (res) {
      persistDeleteId(id, false);
      return res;
    }, function (e) {
      if (e && e.status === 404) {
        persistDeleteId(id, false);
        return { ok: true };
      }
      throw e;
    });
  }
  function restorePendingItem(pending) {
    if (!pending || !pending.item) return;
    if (findItem(pending.id)) return;
    var items = (state.items || []).slice();
    var idx = items.length;
    var i;
    var placed = false;
    if (pending.prevId) {
      for (i = 0; i < items.length; i++) if (items[i].id === pending.prevId) { idx = i + 1; placed = true; break; }
    }
    if (!placed && pending.nextId) {
      for (i = 0; i < items.length; i++) if (items[i].id === pending.nextId) { idx = i; placed = true; break; }
    }
    if (!placed && typeof pending.index === "number") {
      idx = Math.max(0, Math.min(pending.index, items.length));
    }
    items.splice(idx, 0, pending.item);
    state.items = items;
  }
  function clearUndoToast() {
    if (!undoToastEl) return;
    if (undoToastEl._toastTimer) clearTimeout(undoToastEl._toastTimer);
    dismissToast(undoToastEl);
    undoToastEl = null;
  }
  function commitPendingDelete(keepalive) {
    if (!pendingDelete) return Promise.resolve();
    var pending = pendingDelete;
    pendingDelete = null;
    if (pending.timer) clearTimeout(pending.timer);
    persistDeleteId(pending.id, true);
    clearUndoToast();
    return sendItemDelete(pending.id, keepalive).then(function () {
      if (!keepalive) return loadItems();
    }).catch(function (e) {
      persistDeleteId(pending.id, false);
      restorePendingItem(pending);
      render();
      if (!keepalive && e && e.status !== 401) toast(e.message || "删除失败", "error");
    });
  }
  function flushDeletesForHide() {
    var ids = readPersistedDeleteIds().slice();
    if (pendingDelete) {
      var pending = pendingDelete;
      pendingDelete = null;
      if (pending.timer) clearTimeout(pending.timer);
      persistDeleteId(pending.id, true);
      if (ids.indexOf(pending.id) < 0) ids.push(pending.id);
      clearUndoToast();
    }
    ids.forEach(function (id) {
      sendItemDelete(id, true).catch(function () {});
    });
  }
  function resumePersistedDeletes() {
    var ids = readPersistedDeleteIds();
    if (!ids.length || !state.token) return Promise.resolve();
    return Promise.all(ids.map(function (id) {
      return sendItemDelete(id, false).catch(function (e) {
        persistDeleteId(id, false);
        if (e && e.status !== 401) toast((e && e.message) || "删除失败", "error");
      });
    }));
  }
  function undoPendingDelete() {
    if (!pendingDelete) return;
    var pending = pendingDelete;
    pendingDelete = null;
    if (pending.timer) clearTimeout(pending.timer);
    persistDeleteId(pending.id, false);
    clearUndoToast();
    restorePendingItem(pending);
    render();
  }
  function startPendingDelete(item) {
    if (!item || !item.id) return;
    var list = state.items || [];
    var index = -1;
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === item.id) { index = i; break; }
    var pending = {
      id: item.id,
      item: item,
      index: index < 0 ? list.length : index,
      prevId: index > 0 ? list[index - 1].id : "",
      nextId: index >= 0 && index < list.length - 1 ? list[index + 1].id : "",
      timer: null
    };
    pendingDelete = pending;
    persistDeleteId(item.id, true);
    state.items = list.filter(function (it) { return it.id !== item.id; });
    render();
    undoToastEl = toastUndo("已删除", undoPendingDelete, UNDO_MS);
    pending.timer = setTimeout(function () {
      if (pendingDelete && pendingDelete.id === pending.id) commitPendingDelete(false);
    }, UNDO_MS);
  }
  function moneyCents(cents) {
    var n = Math.round(Number(cents) || 0);
    var sign = n < 0 ? "-" : "";
    return sign + "¥" + (Math.abs(n) / 100).toFixed(2);
  }
  function initialOf(name) {
    var s = String(name || "").trim();
    return s ? s.slice(0, 1) : "·";
  }
  function loadTrips() {
    if (!state.token) return Promise.resolve();
    return api("/api/trips").then(function (data) {
      state.projects = data.projects || [];
      state.activeProjectId = data.active_project_id || "";
      if (state.category === "expense" && state.activeProjectId) return loadBoard();
      state.board = null;
      return null;
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }
  function loadBoard() {
    if (!state.activeProjectId) { state.board = null; return Promise.resolve(); }
    return api("/api/trips/" + encodeURIComponent(state.activeProjectId)).then(function (data) {
      state.board = data;
    });
  }
  function loadVoiceJournal() {
    return Promise.all([
      api("/api/items?" + queryString()),
      api("/api/items?category=expense")
    ]).then(function (res) {
      state.items = filterHiddenDeletes(res[0].items || []);
      state.vjExpenses = (res[1].items || []).filter(function (it) { return it && it.data && it.data.capture_id; });
      state.loadError = "";
      render();
      if (vjListEnter) {
        vjListEnter = false;
        triggerListEnter($("vjList"));
      }
    }).catch(function (e) { if (e.status !== 401) showLoadError(e); });
  }
  function loadBudget() {
    if (!state.token) return Promise.resolve();
    return api("/api/settings/budget").then(function (data) {
      state.budgetCents = Number(data && data.monthly_budget_cents) || 0;
      state.monthlySpentCents = Number(data && data.monthly_spent_cents) || 0;
    }).catch(function () {});
  }
  function loadItems() {
    if (!state.token) return Promise.resolve();
    if (state.page === "voice") return loadVoiceJournal();
    if (state.page === "todos") {
      return api("/api/items?" + queryString()).then(function (data) {
        state.todoItems = filterHiddenDeletes(data.items || []);
        state.loadError = "";
        render();
      }).catch(function (e) { if (e.status !== 401) showLoadError(e); });
    }
    return api("/api/items?" + queryString()).then(function (data) {
      state.items = filterHiddenDeletes(data.items || []);
      return Promise.all([loadTrips(), loadBudget()]);
    }).then(function () { state.loadError = ""; render(); }).catch(function (e) { if (e.status !== 401) showLoadError(e); });
  }
  var EXP_ICONS = {
    "餐饮": { bg: "#FFF0DD", fg: "#C66D0E", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M8 7c0-1.2.8-1.6.8-2.6"/><path d="M12 7c0-1.2.8-1.6.8-2.6"/><path d="M16 7c0-1.2.8-1.6.8-2.6"/></svg>' },
    "交通": { bg: "#E4F1FF", fg: "#236EC4", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14l2-6h10l2 6"/><rect x="3" y="14" width="18" height="4" rx="1.5"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/></svg>' },
    "购物": { bg: "#FFE9E5", fg: "#CC4C3D", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>' },
    "日用": { bg: "#E2F7EE", fg: "#167F54", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7"/><path d="M2 7h20v5H2z"/><path d="M12 7v14"/></svg>' },
    "娱乐": { bg: "#EFEAFF", fg: "#5F47C7", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/></svg>' },
    "居住": { bg: "#EAF4FF", fg: "#2C6B9E", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>' },
    "医疗": { bg: "#FFEBF0", fg: "#C03B5E", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>' },
    "学习": { bg: "#FFF5DF", fg: "#A76A0B", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6a2 2 0 0 1 2-2h12v16H6a2 2 0 0 1-2-2V6z"/><path d="M8 8h6"/></svg>' },
    "社交": { bg: "#FBEBF7", fg: "#A63E8A", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.2"/><path d="M3.5 19c.6-2.5 2.7-4 5.5-4s4.9 1.5 5.5 4"/></svg>' }
  };
  var EXP_ICON_DEFAULT = { bg: "#FFEBE6", fg: "#CE4D3F", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="2.5"/></svg>' };
  function expenseIcon(sub) { return EXP_ICONS[sub] || EXP_ICON_DEFAULT; }
  function syncSegThumb(groupId) {
    var g = $(groupId);
    if (!g || g.hidden) return;
    var thumb = g.querySelector(".seg-thumb");
    var active = g.querySelector('[aria-pressed="true"]');
    if (!thumb || !active || active.offsetWidth === 0) return;
    thumb.style.width = active.offsetWidth + "px";
    thumb.style.transform = "translate3d(" + active.offsetLeft + "px, 0, 0)";
  }
  function syncAllThumbs() {
    syncSegThumb("catPills");
    syncSegThumb("composerModes");
    syncSegThumb("tripModes");
  }
  function triggerListEnter(el) {
    if (!el || el.hidden) return;
    el.classList.remove("is-entering");
    void el.offsetWidth;
    el.classList.add("is-entering");
  }
  function cardHtml(item) {
    var pending = item.parse_status && item.parse_status !== "parsed";
    var time = esc(fmtTime((item.data && item.data.occurred_at) || item.due_at || item.created_at));
    if (item.category === "expense") {
      var d = item.data || {};
      var sub = item.subcategory || d.subcategory || "";
      var name = d.merchant || "未命名商户";
      var ic = expenseIcon(sub);
      return '<article class="card expense-card" data-id="' + esc(item.id) + '">' +
        '<span class="exp-ico" style="--ic-bg:' + ic.bg + ';--ic-fg:' + ic.fg + '" aria-hidden="true">' + ic.svg + '</span>' +
        '<div class="exp-body"><div class="expense-name">' + esc(name) + '</div>' +
        '<div class="exp-sub"><span>' + esc(sub || "记账") + '</span><span>·</span><span>' + time + '</span>' +
        (pending ? '<span class="badge warn">待解析</span>' : "") +
        '</div></div>' +
        '<div class="expense-amt">' + money(d.amount) + '</div></article>';
    }
    if (item.category === "article") {
      var ad = item.data || {};
      var safeUrl = safeHttpUrl(ad.url);
      var metaPills = "";
      if (ad.source_platform) metaPills += '<span class="bm-pill plat">' + esc(ad.source_platform) + "</span>";
      if (ad.scene_type) metaPills += '<span class="bm-pill scene">' + esc(ad.scene_type) + "</span>";
      if (ad.location) metaPills += '<span class="bm-pill">📍 ' + esc(ad.location) + "</span>";
      if (ad.price_hint) metaPills += '<span class="bm-pill">' + esc(ad.price_hint) + "</span>";
      var hs = Array.isArray(ad.highlights) ? ad.highlights.slice(0, 2) : [];
      var hsHtml = hs.length ? '<ul class="bm-highlights">' + hs.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" : "";
      var isDone = item.status === "done";
      return '<article class="card" data-id="' + esc(item.id) + '"><div class="card-head"><div class="meta">' +
        '<span class="badge article">' + esc(BOOK.article) + "</span>" +
        (pending ? '<span class="badge warn">待解析</span>' : "") +
        '</div><span class="time">' + time + "</span></div>" +
        '<div class="title">' + esc(item.title || item.raw_text || "") + "</div>" +
        (metaPills ? '<div class="bm-meta-pills">' + metaPills + "</div>" : "") +
        hsHtml +
        '<div class="bm-actions">' +
        (safeUrl ? '<a class="bm-link" href="' + esc(safeUrl) + '" target="_blank" rel="noopener noreferrer" data-bm-ext="1">去原帖 ↗</a>' : "") +
        '<button class="bm-status-btn' + (isDone ? " done" : "") + '" type="button" data-bm-toggle="' + esc(item.id) + '" data-bm-next="' + (isDone ? "open" : "done") + '">' + (isDone ? "✓ 已打卡" : "待看") + "</button>" +
        "</div></article>";
    }
    return '<article class="card" data-id="' + esc(item.id) + '"><div class="card-head"><div class="meta">' +
      '<span class="badge ' + item.category + '">' + esc(BOOK[item.category] || item.category) + "</span>" +
      (pending ? '<span class="badge warn">待解析</span>' : "") +
      '</div><span class="time">' + time + "</span></div>" +
      '<div class="title">' + esc(item.title || item.raw_text || "") + "</div></article>";
  }
  function applyHomeTheme() {
    document.body.setAttribute("data-page", state.page || "list");
    document.body.setAttribute("data-cat", state.page === "calendar" ? "calendar" : state.page === "voice" ? "diary" : (state.category || "expense"));
  }
  function placeConnector() {
    var tree = $("subTree");
    var rail = $("subPills");
    var on = $("catPills").querySelector('[aria-pressed="true"]');
    if (!tree || tree.hidden || !rail || !on) return;
    var railRect = rail.getBoundingClientRect();
    var onRect = on.getBoundingClientRect();
    var x = onRect.left + onRect.width / 2 - railRect.left;
    rail.style.setProperty("--connector-x", x + "px");
  }
  function renderSubPills() {
    var tree = $("subTree");
    var drawer = $("subDrawer");
    var toggle = $("subToggle");
    var label = $("subToggleLabel");
    var box = $("subPills");
    applyHomeTheme();
    if (state.page === "calendar" || state.category === "all") { tree.hidden = true; drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); box.innerHTML = ""; return; }
    var list = (SUBS[state.category] || []).slice();
    if (state.subcategory !== "all" && list.indexOf(state.subcategory) < 0) list.push(state.subcategory);
    tree.hidden = false;
    toggle.setAttribute("aria-expanded", state.subOpen ? "true" : "false");
    toggle.setAttribute("data-active", state.subcategory !== "all" ? "true" : "false");
    label.textContent = state.subcategory !== "all" ? ("分类：" + state.subcategory) : "按分类查找";
    drawer.classList.toggle("is-open", !!state.subOpen);
    drawer.setAttribute("aria-hidden", state.subOpen ? "false" : "true");
    box.innerHTML = '<button class="sub-btn" type="button" data-sub="all" aria-pressed="' + (state.subcategory === "all" ? "true" : "false") + '">全部</button>' +
      list.map(function (s) {
        return '<button class="sub-btn" type="button" data-sub="' + esc(s) + '" aria-pressed="' + (state.subcategory === s ? "true" : "false") + '">' + esc(s) + "</button>";
      }).join("");
  }
  function renderTripSwitch() {
    var bar = $("tripBar");
    var box = $("tripSwitch");
    var show = state.category === "expense";
    bar.hidden = !show;
    if (!show) return;
    var html = state.projects.map(function (p) {
      return '<button class="trip-chip" type="button" data-trip="' + esc(p.id) + '" aria-pressed="' + (p.id === state.activeProjectId ? "true" : "false") + '">' + esc(p.name) + "</button>";
    }).join("");
    html += '<button class="trip-chip add" type="button" data-trip-add="1" aria-label="多人旅行"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.4"/><path d="M3.8 18.2c.6-2.6 2.6-4 5.2-4s4.6 1.4 5.2 4"/><path d="M14.2 14.6c1.7.2 3.1 1.2 3.8 3.1"/></svg>多人旅行</button>';
    box.innerHTML = html;
    Array.prototype.forEach.call($("tripModes").querySelectorAll(".trip-mode"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-trip-mode") === state.tripMode ? "true" : "false");
    });
    $("tripModes").hidden = !state.activeProjectId;
  }
  function avatarBtn(member, on, payer, expenseId) {
    return '<button class="avatar' + (on ? " on" : "") + (payer ? " payer" : "") + '" type="button" data-exp="' + esc(expenseId) + '" data-member="' + esc(member.id) + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + esc(member.name) + '">' + esc(initialOf(member.name)) + "</button>";
  }
  function payerTone(members, payerId) {
    var i;
    for (i = 0; i < (members || []).length; i++) if (members[i] && members[i].id === payerId) return i % 5;
    return 0;
  }
  function shanghaiHm(iso) {
    var raw = String(iso || "");
    var d = new Date(raw);
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    if (isNaN(d.getTime())) {
      var m = raw.match(/T(\\d{2}):(\\d{2})/);
      return m ? m[1] + ":" + m[2] : "";
    }
    var bj = new Date(d.getTime() + 8 * 3600 * 1000);
    return p(bj.getUTCHours()) + ":" + p(bj.getUTCMinutes());
  }
  function personalWhen(item) {
    return (item && item.data && item.data.occurred_at) || (item && item.created_at) || "";
  }
  function personalDayKey(item) {
    return dayKeyOf({ occurred_at: personalWhen(item) });
  }
  function personalCents(item) {
    var d = (item && item.data) || {};
    if (d.amount_cents != null && d.amount_cents !== "") return Math.round(Number(d.amount_cents) || 0);
    return Math.round((Number(d.amount) || 0) * 100);
  }
  function monthPrefix(year, month) {
    return year + "-" + (month < 10 ? "0" : "") + month;
  }
  function dayLabel(key) {
    var month = parseInt(String(key || "").slice(5, 7), 10);
    var day = parseInt(String(key || "").slice(8, 10), 10);
    if (!month || !day) return "";
    return month + "月" + day + "日";
  }
  function beijingToday() {
    var bj = new Date(Date.now() + 8 * 3600 * 1000);
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return bj.getUTCFullYear() + "-" + p(bj.getUTCMonth() + 1) + "-" + p(bj.getUTCDate());
  }
  function dayKeyOf(exp) {
    var raw = String((exp && (exp.occurred_at || exp.created_at)) || "");
    var d = new Date(raw);
    if (isNaN(d.getTime())) {
      var m = raw.match(/^(\\d{4}-\\d{2}-\\d{2})/);
      return m ? m[1] : "";
    }
    var bj = new Date(d.getTime() + 8 * 3600 * 1000);
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return bj.getUTCFullYear() + "-" + p(bj.getUTCMonth() + 1) + "-" + p(bj.getUTCDate());
  }
  function ensureCalendarCursor(board) {
    if (state.calYear && state.calMonth) return;
    var days = (board && board.days) || [];
    var pick = (days[0] && days[0].day) || beijingToday();
    state.calDay = state.calDay || pick;
    state.calYear = parseInt(pick.slice(0, 4), 10);
    state.calMonth = parseInt(pick.slice(5, 7), 10);
  }
  function tripCardHtml(exp, members, showTime) {
    var selected = {};
    (exp.participant_ids || []).forEach(function (id) { selected[id] = true; });
    var tone = payerTone(members, exp.payer_id);
    var payerName = exp.payer_name || "";
    var parts = (exp.participants || []).map(function (p) { return p.name; }).filter(Boolean);
    if (!parts.length) {
      parts = members.filter(function (m) { return selected[m.id]; }).map(function (m) { return m.name; });
    }
    var when = exp.occurred_at || exp.created_at || "";
    var pending = exp.confirm_status === "pending";
    var pendingNames = exp.pending_names || [];
    return '<article class="trip-card payer-tone-' + tone + (pending ? " pending" : "") + '" data-exp-card="' + esc(exp.id) + '" data-payer="' + esc(exp.payer_id || "") + '"><div class="trip-card-top"><div class="trip-amt">' + moneyCents(exp.amount_cents) + '</div><span class="trip-cat">' + esc(exp.category || "其他") + "</span></div>" +
      '<div class="trip-merchant">' + esc(exp.merchant || "未命名") + "</div>" +
      (showTime && when ? '<div class="trip-time">' + esc(shanghaiHm(when)) + "</div>" : "") +
      '<div class="trip-payer"><span class="payer-mark">' + esc(initialOf(payerName)) + "</span><span>" + esc(payerName) + " 付</span></div>" +
      (parts.length ? '<div class="trip-parts">' + esc(parts.join("、")) + "</div>" : "") +
      (pending ? '<div class="trip-pending" role="button" tabindex="0" data-confirm-exp="' + esc(exp.id) + '">待确认 · 点击分账</div>' : "") +
      (pending && pendingNames.length ? '<div class="pending-names">' + pendingNames.map(function (name) {
        return '<button class="pending-name" type="button" data-add-pending="' + esc(name) + '" data-exp="' + esc(exp.id) + '">' + esc(name) + "</button>";
      }).join("") + "</div>" : "") +
      '<div class="avatars">' + members.map(function (m) { return avatarBtn(m, !!selected[m.id], m.id === exp.payer_id, exp.id); }).join("") + "</div>" +
      (pending ? '<div class="trip-confirm"><button class="btn-ghost" type="button" data-confirm-exp="' + esc(exp.id) + '">确认</button></div>' : "") +
      "</article>";
  }
  function renderCalendar(board, members) {
    ensureCalendarCursor(board);
    var year = state.calYear;
    var month = state.calMonth;
    var first = new Date(Date.UTC(year, month - 1, 1));
    var startWeek = first.getUTCDay();
    var daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    var prevDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();
    var byDay = {};
    ((board && board.days) || []).forEach(function (row) { byDay[row.day] = row; });
    var cells = [];
    var i;
    for (i = 0; i < startWeek; i++) {
      cells.push({ n: prevDays - startWeek + 1 + i, mute: true, key: "" });
    }
    for (i = 1; i <= daysInMonth; i++) {
      var key = year + "-" + (month < 10 ? "0" : "") + month + "-" + (i < 10 ? "0" : "") + i;
      cells.push({ n: i, mute: false, key: key, row: byDay[key] || null });
    }
    var next = 1;
    while (cells.length % 7) { cells.push({ n: next, mute: true, key: "" }); next += 1; }
    var html = '<div class="cal"><div class="cal-head"><button class="cal-nav" type="button" data-cal-nav="-1" aria-label="上个月">‹</button><div class="cal-title">' + year + "年" + month + '月</div><button class="cal-nav" type="button" data-cal-nav="1" aria-label="下个月">›</button></div>';
    html += '<div class="cal-week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div><div class="cal-grid">';
    cells.forEach(function (c) {
      if (c.mute) { html += '<div class="cal-day mute"><span class="cal-num">' + c.n + "</span></div>"; return; }
      var has = !!c.row;
      html += '<button class="cal-day' + (has ? " has" : "") + '" type="button" data-cal-day="' + c.key + '" aria-pressed="' + (state.calDay === c.key ? "true" : "false") + '"><span class="cal-num">' + c.n + "</span>" +
        (has ? '<span class="cal-sum">' + moneyCents(c.row.total_cents).replace("¥", "") + "</span>" : "") + "</button>";
    });
    html += "</div></div>";
    var dayExpenses = ((board && board.expenses) || []).filter(function (exp) { return dayKeyOf(exp) === state.calDay; }).sort(function (a, b) {
      return new Date(a.occurred_at || a.created_at || 0).getTime() - new Date(b.occurred_at || b.created_at || 0).getTime();
    });
    var dayTotal = dayExpenses.reduce(function (sum, exp) { return sum + (Math.round(Number(exp.amount_cents) || 0)); }, 0);
    html += '<div class="cal-day-list">';
    if (state.calDay) html += '<div class="cal-day-head"><span>' + esc(dayLabel(state.calDay)) + '</span><b data-day-total="trip" data-cents="' + dayTotal + '">' + moneyCents(dayTotal) + "</b></div>";
    html += dayExpenses.map(function (exp) { return tripCardHtml(exp, members, true); }).join("") + "</div>";
    return html;
  }
  function ensurePersonalCalendarCursor(items) {
    if (state.pCalYear && state.pCalMonth) return;
    var latest = "";
    (items || []).forEach(function (item) {
      var key = personalDayKey(item);
      if (key && key > latest) latest = key;
    });
    var pick = latest || beijingToday();
    state.pCalDay = state.pCalDay || pick;
    state.pCalYear = parseInt(pick.slice(0, 4), 10);
    state.pCalMonth = parseInt(pick.slice(5, 7), 10);
  }
  function renderPersonalCalendar(items) {
    var expenses = (items || []).filter(function (item) { return item && item.category === "expense"; });
    ensurePersonalCalendarCursor(expenses);
    var year = state.pCalYear;
    var month = state.pCalMonth;
    var first = new Date(Date.UTC(year, month - 1, 1));
    var startWeek = first.getUTCDay();
    var daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    var prevDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();
    var byDay = {};
    expenses.forEach(function (item) {
      var key = personalDayKey(item);
      if (!key) return;
      if (!byDay[key]) byDay[key] = { total_cents: 0, items: [] };
      byDay[key].total_cents += personalCents(item);
      byDay[key].items.push(item);
    });
    var cells = [];
    var i;
    for (i = 0; i < startWeek; i++) {
      cells.push({ n: prevDays - startWeek + 1 + i, mute: true, key: "" });
    }
    for (i = 1; i <= daysInMonth; i++) {
      var key = year + "-" + (month < 10 ? "0" : "") + month + "-" + (i < 10 ? "0" : "") + i;
      cells.push({ n: i, mute: false, key: key, row: byDay[key] || null });
    }
    var next = 1;
    while (cells.length % 7) { cells.push({ n: next, mute: true, key: "" }); next += 1; }
    var html = '<div class="cal" id="personalCal"><div class="cal-head"><button class="cal-nav" type="button" data-pcal-nav="-1" aria-label="上个月">‹</button><div class="cal-title">' + year + "年" + month + '月</div><button class="cal-nav" type="button" data-pcal-nav="1" aria-label="下个月">›</button></div>';
    html += '<div class="cal-week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div><div class="cal-grid">';
    cells.forEach(function (c) {
      if (c.mute) { html += '<div class="cal-day mute"><span class="cal-num">' + c.n + "</span></div>"; return; }
      var has = !!c.row;
      html += '<button class="cal-day' + (has ? " has" : "") + '" type="button" data-pcal-day="' + c.key + '" aria-pressed="' + (state.pCalDay === c.key ? "true" : "false") + '"><span class="cal-num">' + c.n + "</span>" +
        (has ? '<span class="cal-sum">' + moneyCents(c.row.total_cents).replace("¥", "") + "</span>" : "") + "</button>";
    });
    html += "</div></div>";
    var dayRow = byDay[state.pCalDay] || { total_cents: 0, items: [] };
    var dayItems = dayRow.items.slice().sort(function (a, b) {
      return new Date(personalWhen(a)).getTime() - new Date(personalWhen(b)).getTime();
    });
    html += '<div class="cal-day-list">';
    if (state.pCalDay) html += '<div class="cal-day-head"><span>' + esc(dayLabel(state.pCalDay)) + '</span><b data-day-total="personal" data-cents="' + dayRow.total_cents + '">' + moneyCents(dayRow.total_cents) + "</b></div>";
    html += dayItems.map(function (item) {
      var d = item.data || {};
      return '<article class="cal-item" data-id="' + esc(item.id) + '"><div class="cal-item-amt">' + moneyCents(personalCents(item)) + '</div><div class="cal-item-name">' + esc(d.merchant || item.title || "") + '</div><div class="cal-item-time">' + esc(shanghaiHm(personalWhen(item))) + "</div></article>";
    }).join("");
    html += "</div>";
    return html;
  }
  var dayTotalShown = { personal: null, trip: null };
  var dayTotalRaf = { personal: 0, trip: 0 };
  function prefersReduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function paintDayTotal(kind, animate) {
    var el = document.querySelector('[data-day-total="' + kind + '"]');
    if (!el) {
      dayTotalShown[kind] = null;
      return;
    }
    var cents = Math.round(Number(el.getAttribute("data-cents")) || 0);
    var from = dayTotalShown[kind];
    dayTotalShown[kind] = cents;
    if (dayTotalRaf[kind]) cancelAnimationFrame(dayTotalRaf[kind]);
    if (!animate || from == null || from === cents || prefersReduceMotion()) {
      el.textContent = moneyCents(cents);
      return;
    }
    var start = performance.now();
    var dur = 420;
    el.textContent = moneyCents(from);
    function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var cur = Math.round(from + (cents - from) * eased);
      el.textContent = moneyCents(cur);
      if (t < 1) dayTotalRaf[kind] = requestAnimationFrame(tick);
      else el.textContent = moneyCents(cents);
    }
    dayTotalRaf[kind] = requestAnimationFrame(tick);
  }
  function renderTripPanel() {
    var panel = $("tripPanel");
    var list = $("list");
    var tripOn = state.category === "expense" && state.activeProjectId && state.board;
    list.hidden = !!tripOn;
    panel.hidden = !tripOn;
    if (!tripOn) { panel.innerHTML = ""; dayTotalShown.trip = null; return; }
    var board = visibleBoard(state.board);
    var members = (board.project && board.project.members) || [];
    if (state.tripMode === "calendar") {
      panel.innerHTML = renderCalendar(board, members);
      paintDayTotal("trip", true);
      return;
    }
    dayTotalShown.trip = null;
    if (state.tripMode === "settle") {
      var nets = board.nets || [];
      var transfers = board.transfers || [];
      var html = '<div class="settle-block">';
      nets.forEach(function (n) {
        var cls = n.net_cents > 0 ? "pos" : n.net_cents < 0 ? "neg" : "";
        html += '<div class="settle-row"><div class="settle-name"><span class="avatar on">' + esc(initialOf(n.name)) + "</span>" + esc(n.name) + '</div><div class="settle-net ' + cls + '">' + moneyCents(n.net_cents) + "</div></div>";
      });
      html += "</div>";
      html += '<div class="settle-block" style="margin-top:10px">';
      if (!transfers.length) html += '<div class="settle-row"><div class="settle-name">已结清</div></div>';
      transfers.forEach(function (t) {
        html += '<div class="transfer"><span>' + esc(t.from_name) + " → " + esc(t.to_name) + "</span><b>" + moneyCents(t.amount_cents) + "</b></div>";
      });
      html += "</div>";
      panel.innerHTML = html;
      return;
    }
    var flow = (board.expenses || []).map(function (exp) { return tripCardHtml(exp, members); }).join("");
    flow += '<div class="member-row"><input class="input" id="tripAddMember" maxlength="20" aria-label="成员名字"><button class="btn-ghost" type="button" id="btnAddMember">加入</button></div>';
    panel.innerHTML = flow;
  }
  function renderBookmarkFilters() {
    var wrap = $("bmFilters");
    if (!wrap) return;
    var show = state.page === "list" && state.category === "article";
    wrap.hidden = !show;
    if (!show) return;
    $("bmPlatformPills").innerHTML = BM_PLATFORMS.map(function (p) {
      return '<button class="bm-chip" type="button" data-bm-plat="' + esc(p) + '" aria-pressed="' + (state.bmPlatform === p ? "true" : "false") + '">' + esc(p) + "</button>";
    }).join("");
    $("bmScenePills").innerHTML = BM_SCENES.map(function (s) {
      return '<button class="bm-chip" type="button" data-bm-scene="' + esc(s) + '" aria-pressed="' + (state.bmScene === s ? "true" : "false") + '">' + esc(s) + "</button>";
    }).join("") +
      '<button class="bm-chip" type="button" data-bm-open="1" aria-pressed="' + (state.bmOpenOnly ? "true" : "false") + '">仅看待看</button>';
  }
  function renderBudgetBar() {
    var wrap = $("budgetWrap");
    if (!wrap) return;
    var show = state.page === "list" && state.category === "expense" && !state.activeProjectId;
    wrap.hidden = !show;
    if (!show) { wrap.innerHTML = ""; return; }
    var spentCents = Number(state.monthlySpentCents) || 0;
    var budget = Number(state.budgetCents) || 0;
    if (budget <= 0) {
      wrap.innerHTML = '<div class="budget-bar" id="budgetBarBtn" role="button" tabindex="0"><div class="budget-top"><span class="budget-title">本月个人支出</span><span class="budget-nums"><b>' + moneyCents(spentCents) + '</b> · 点此设置月度预算</span></div></div>';
      return;
    }
    var pct = Math.min(100, Math.round((spentCents / budget) * 100));
    var remain = budget - spentCents;
    var fillCls = spentCents >= budget ? "over" : (pct >= 80 ? "warn" : "");
    wrap.innerHTML = '<div class="budget-bar" id="budgetBarBtn" role="button" tabindex="0">' +
      '<div class="budget-top"><span class="budget-title">本月预算（' + pct + '%）</span><span class="budget-nums"><b>' + moneyCents(spentCents) + "</b> / " + moneyCents(budget) + (remain >= 0 ? " · 剩 " + moneyCents(remain) : " · 超支 " + moneyCents(-remain)) + "</span></div>" +
      '<div class="budget-track"><div class="budget-fill ' + fillCls + '" style="width:' + pct + '%"></div></div></div>';
  }
  function renderTodoPage() {
    var body = $("todoBody");
    if (!body) return;
    var today = beijingToday();
    var groups = { overdue: [], today: [], upcoming: [], nodate: [], done: [] };
    (filterHiddenDeletes(state.todoItems) || []).forEach(function (it) {
      if (it.status === "done") { groups.done.push(it); return; }
      var due = it.due_at || (it.data && it.data.due_at) || "";
      if (!due) { groups.nodate.push(it); return; }
      var dk = dayKeyOf({ occurred_at: due });
      if (!dk) groups.nodate.push(it);
      else if (dk < today) groups.overdue.push(it);
      else if (dk === today) groups.today.push(it);
      else groups.upcoming.push(it);
    });
    function renderGroup(label, arr, cls) {
      if (!arr.length) return "";
      return '<div class="todo-group-title ' + (cls || "") + '">' + esc(label) + "（" + arr.length + "）</div>" +
        arr.map(function (it) {
          var isDone = it.status === "done";
          var title = (it.data && it.data.todo_title) || it.title || it.raw_text || "";
          var due = it.due_at || (it.data && it.data.due_at) || "";
          var dk = due ? dayKeyOf({ occurred_at: due }) : "";
          var isOver = !isDone && dk && dk < today;
          return '<div class="todo-row" data-todo-id="' + esc(it.id) + '">' +
            '<button class="todo-check' + (isDone ? " done" : "") + '" type="button" data-todo-toggle="' + esc(it.id) + '" data-todo-next="' + (isDone ? "open" : "done") + '" aria-label="切换完成">' + (isDone ? "✓" : "") + "</button>" +
            '<div class="todo-body"><div class="todo-title' + (isDone ? " done" : "") + '" data-todo-open="' + esc(it.id) + '">' + esc(title) + "</div>" +
            '<div class="todo-meta">' +
            (dk ? '<span class="todo-due' + (isOver ? " overdue" : "") + '">' + esc(dk) + "</span>" : "") +
            '<button class="todo-snooze" type="button" data-todo-snooze="' + esc(it.id) + '">+1天</button>' +
            '<input class="todo-date" type="date" data-todo-date="' + esc(it.id) + '" value="' + esc(dk) + '" aria-label="截止日期">' +
            "</div></div></div>";
        }).join("");
    }
    var html = renderGroup("逾期", groups.overdue, "overdue") +
      renderGroup("今日", groups.today, "") +
      renderGroup("即将到期", groups.upcoming, "") +
      renderGroup("无日期", groups.nodate, "") +
      renderGroup("已完成", groups.done, "");
    body.innerHTML = html || '<div class="todo-empty">暂无生活待办，上方输入添加</div>';
  }
  function render() {
    if ($("inputClear")) $("inputClear").hidden = !$("input").value;
    applyHomeTheme();
    $("btnLedgerCal").setAttribute("aria-pressed", state.page === "calendar" ? "true" : "false");
    $("btnVoiceJournal").setAttribute("aria-pressed", state.page === "voice" ? "true" : "false");
    $("btnTodos").setAttribute("aria-pressed", state.page === "todos" ? "true" : "false");
    $("voicePage").hidden = state.page !== "voice";
    $("todoPage").hidden = state.page !== "todos";
    if (state.loadError) {
      $("budgetWrap").hidden = true;
      $("bmFilters").hidden = true;
      $("tripPanel").hidden = true;
      $("tripPanel").innerHTML = "";
      if (state.page === "voice") {
        $("list").hidden = true;
        $("ledgerCalPage").hidden = true;
        $("ledgerCalBody").innerHTML = "";
        $("vjList").innerHTML = loadErrorHtml();
        return;
      }
      if (state.page === "todos") {
        $("list").hidden = true;
        $("ledgerCalPage").hidden = true;
        $("ledgerCalBody").innerHTML = "";
        $("todoBody").innerHTML = loadErrorHtml();
        return;
      }
      if (state.page === "calendar") {
        $("list").hidden = true;
        $("ledgerCalPage").hidden = false;
        $("ledgerCalBody").innerHTML = loadErrorHtml();
        return;
      }
      $("ledgerCalPage").hidden = true;
      $("ledgerCalBody").innerHTML = "";
      $("list").hidden = false;
      $("list").innerHTML = loadErrorHtml();
      return;
    }
    if (state.page === "voice") {
      $("list").hidden = true;
      $("budgetWrap").hidden = true;
      $("bmFilters").hidden = true;
      $("tripPanel").hidden = true;
      $("tripPanel").innerHTML = "";
      $("ledgerCalPage").hidden = true;
      $("ledgerCalBody").innerHTML = "";
      renderVoicePage();
      return;
    }
    if (state.page === "todos") {
      $("list").hidden = true;
      $("budgetWrap").hidden = true;
      $("bmFilters").hidden = true;
      $("tripPanel").hidden = true;
      $("tripPanel").innerHTML = "";
      $("ledgerCalPage").hidden = true;
      $("ledgerCalBody").innerHTML = "";
      renderTodoPage();
      return;
    }
    if (state.page === "calendar") {
      $("list").hidden = true;
      $("budgetWrap").hidden = true;
      $("bmFilters").hidden = true;
      $("tripPanel").hidden = true;
      $("tripPanel").innerHTML = "";
      $("ledgerCalPage").hidden = false;
      $("ledgerCalBody").innerHTML = renderPersonalCalendar(filterHiddenDeletes(state.items));
      paintDayTotal("personal", true);
      dayTotalShown.trip = null;
      return;
    }
    $("ledgerCalPage").hidden = true;
    $("ledgerCalBody").innerHTML = "";
    dayTotalShown.personal = null;
    renderSubPills();
    renderBookmarkFilters();
    renderTripSwitch();
    renderBudgetBar();
    $("list").innerHTML = filterHiddenDeletes(state.items).map(cardHtml).join("");
    renderTripPanel();
    requestAnimationFrame(syncAllThumbs);
  }
  $("btnLedgerCal").addEventListener("click", function () {
    if (!state.token) { showGate(""); return; }
    state.page = "calendar";
    loadItems();
  });
  $("btnCalBack").addEventListener("click", function () {
    state.page = "list";
    loadItems();
  });
  $("catPills").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-cat]"); if (!b) return;
    state.page = "list";
    state.category = b.getAttribute("data-cat");
    state.subcategory = "all";
    state.subOpen = false;
    Array.prototype.forEach.call($("catPills").querySelectorAll(".cat-btn"), function (p) { p.setAttribute("aria-pressed", p === b ? "true" : "false"); });
    applyHomeTheme();
    syncSegThumb("catPills");
    loadItems().then(function () { triggerListEnter($("list")); triggerListEnter($("tripPanel")); });
  });
  $("subToggle").addEventListener("click", function () {
    state.subOpen = !state.subOpen;
    renderSubPills();
  });
  $("subPills").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-sub]"); if (!b) return;
    state.subcategory = b.getAttribute("data-sub");
    state.subOpen = false;
    loadItems();
  });
  var MODE_META = {
    ingest: { ph: "输入账单、想法或链接，AI 自动分类…" },
    search: { ph: "输入关键词或 #标签，实时筛选下方记录…" },
    ai: { ph: "例如：20号到25号花了多少钱，大开支和小开支…" }
  };
  function setComposerMode(mode) {
    state.mode = MODE_META[mode] ? mode : "ingest";
    $("composerModes").setAttribute("data-active-mode", state.mode);
    Array.prototype.forEach.call($("composerModes").querySelectorAll(".mode-pill"), function (p) {
      p.setAttribute("aria-pressed", p.getAttribute("data-mode") === state.mode ? "true" : "false");
    });
    syncSegThumb("composerModes");
    var meta = MODE_META[state.mode];
    if (!sending) $("btnSend").textContent = "Go!";
    $("input").setAttribute("placeholder", meta.ph);
    if (state.mode === "search") {
      applySearchFromInput();
    } else if (state.q || state.tag) {
      state.q = ""; state.tag = "";
      loadItems();
    }
  }
  function applySearchFromInput() {
    var v = $("input").value.trim();
    if (/^[#＃]/.test(v)) { state.tag = v.replace(/^[#＃]+/, ""); state.q = ""; }
    else { state.q = v; state.tag = ""; }
    loadItems();
  }
  function runComposerAction() {
    var text = $("input").value.trim();
    if (state.mode === "search") {
      applySearchFromInput();
      return;
    }
    if (state.mode === "ai") {
      if (!state.token) { showGate(""); return; }
      openOverlay("reviewOverlay");
      runReview(text);
      return;
    }
    ingest(text, "web");
  }
  $("composerModes").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-mode]"); if (!b) return;
    setComposerMode(b.getAttribute("data-mode"));
    $("input").focus();
  });
  var searchTimer = null;
  $("inputClear").addEventListener("click", function () {
    $("input").value = "";
    $("inputClear").hidden = true;
    autoGrow();
    if (state.mode === "search" || state.q || state.tag) { state.q = ""; state.tag = ""; loadItems(); }
    $("input").focus();
  });
  $("ledgerCalPage").addEventListener("click", function (ev) {
    var nav = ev.target.closest("[data-pcal-nav]");
    if (nav) {
      var delta = parseInt(nav.getAttribute("data-pcal-nav"), 10) || 0;
      var month = state.pCalMonth + delta;
      var year = state.pCalYear;
      if (month < 1) { month = 12; year -= 1; }
      if (month > 12) { month = 1; year += 1; }
      state.pCalYear = year;
      state.pCalMonth = month;
      var prefix = monthPrefix(year, month);
      if (!state.pCalDay || state.pCalDay.indexOf(prefix) !== 0) state.pCalDay = prefix + "-01";
      render();
      return;
    }
    var dayBtn = ev.target.closest("[data-pcal-day]");
    if (dayBtn) {
      state.pCalDay = dayBtn.getAttribute("data-pcal-day");
      render();
      return;
    }
    var item = ev.target.closest(".cal-item");
    if (item) openDetail(item.getAttribute("data-id"));
  });
  $("list").addEventListener("click", function (ev) {
    if (ev.target.closest("[data-bm-ext]")) return;
    var bmToggle = ev.target.closest("[data-bm-toggle]");
    if (bmToggle) {
      ev.preventDefault();
      ev.stopPropagation();
      var bid = bmToggle.getAttribute("data-bm-toggle");
      var nextStatus = bmToggle.getAttribute("data-bm-next");
      var found = findItem(bid);
      if (bmToggle.disabled) return;
      bmToggle.disabled = true;
      api("/api/items/" + encodeURIComponent(bid), {
        method: "PATCH",
        body: { status: nextStatus, version: found ? found.version : undefined }
      }).then(function () { return loadItems(); }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); }).then(function () { bmToggle.disabled = false; });
      return;
    }
    var card = ev.target.closest(".card");
    if (card) openDetail(card.getAttribute("data-id"));
  });
  $("bmFilters").addEventListener("click", function (ev) {
    var pb = ev.target.closest("[data-bm-plat]");
    if (pb) { state.bmPlatform = pb.getAttribute("data-bm-plat"); loadItems(); return; }
    var sb = ev.target.closest("[data-bm-scene]");
    if (sb) { state.bmScene = sb.getAttribute("data-bm-scene"); loadItems(); return; }
    var ob = ev.target.closest("[data-bm-open]");
    if (ob) { state.bmOpenOnly = !state.bmOpenOnly; loadItems(); }
  });
  $("budgetWrap").addEventListener("click", function (ev) {
    if (!ev.target.closest("#budgetBarBtn")) return;
    var cur = Number(state.budgetCents) || 0;
    $("budgetAmount").value = cur > 0 ? String(cur / 100) : "";
    openOverlay("budgetOverlay");
    setTimeout(function () { $("budgetAmount").focus(); }, 60);
  });
  function saveBudgetValue(yuan) {
    api("/api/settings/budget", { method: "PUT", body: { monthly_budget: yuan } }).then(function (data) {
      state.budgetCents = Number(data.monthly_budget_cents) || 0;
      if (data.monthly_spent_cents !== undefined) state.monthlySpentCents = Number(data.monthly_spent_cents) || 0;
      closeOverlay("budgetOverlay");
      toast(state.budgetCents > 0 ? "已保存月度预算" : "已关闭月度预算");
      render();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }
  $("btnSaveBudget").addEventListener("click", function () {
    var v = Number(String($("budgetAmount").value || "").trim());
    if (!isFinite(v) || v < 0) { toast("请输入正确的预算金额", "error"); return; }
    saveBudgetValue(v);
  });
  $("btnClearBudget").addEventListener("click", function () { saveBudgetValue(0); });
  $("btnTodos").addEventListener("click", function () {
    if (!state.token) { showGate(""); return; }
    state.page = "todos";
    render();
    loadItems();
  });
  $("btnTodoBack").addEventListener("click", function () {
    state.page = "list";
    loadItems();
  });
  function submitTodoAdd() {
    var inp = $("todoAddInput");
    var btn = $("btnTodoAdd");
    var txt = inp.value.trim();
    if (!txt || btn.disabled) return;
    btn.disabled = true;
    ingest(txt, "web-todo").then(function (ok) {
      if (ok) inp.value = "";
    }).then(function () { btn.disabled = false; });
  }
  $("btnTodoAdd").addEventListener("click", submitTodoAdd);
  $("todoAddInput").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); submitTodoAdd(); }
  });
  $("todoPage").addEventListener("click", function (ev) {
    var tg = ev.target.closest("[data-todo-toggle]");
    if (tg) {
      if (tg.disabled) return;
      tg.disabled = true;
      var id = tg.getAttribute("data-todo-toggle");
      var next = tg.getAttribute("data-todo-next");
      var it = state.todoItems.find(function (x) { return x.id === id; });
      api("/api/items/" + encodeURIComponent(id), { method: "PATCH", body: { status: next, version: it ? it.version : undefined } })
        .then(function () { return loadItems(); })
        .catch(function (e) { if (e.status !== 401) toast(e.message, "error"); })
        .then(function () { tg.disabled = false; });
      return;
    }
    var sn = ev.target.closest("[data-todo-snooze]");
    if (sn) {
      var sid = sn.getAttribute("data-todo-snooze");
      var sit = state.todoItems.find(function (x) { return x.id === sid; });
      var baseDue = sit && (sit.due_at || (sit.data && sit.data.due_at));
      var baseMs = baseDue ? Date.parse(baseDue) : NaN;
      var nextIso;
      if (isFinite(baseMs)) nextIso = new Date(baseMs + 86400000).toISOString();
      else {
        var tomorrow = new Date(Date.now() + 8 * 3600 * 1000 + 86400000);
        nextIso = tomorrow.getUTCFullYear() + "-" + pad2(tomorrow.getUTCMonth() + 1) + "-" + pad2(tomorrow.getUTCDate()) + "T09:00:00+08:00";
      }
      api("/api/items/" + encodeURIComponent(sid), { method: "PATCH", body: { due_at: nextIso, version: sit ? sit.version : undefined } })
        .then(function () { toast("已顺延 1 天"); return loadItems(); })
        .catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
      return;
    }
    var open = ev.target.closest("[data-todo-open]");
    if (open) openDetail(open.getAttribute("data-todo-open"));
  });
  $("todoPage").addEventListener("change", function (ev) {
    var dt = ev.target.closest("[data-todo-date]");
    if (!dt) return;
    var id = dt.getAttribute("data-todo-date");
    var val = dt.value;
    var it = state.todoItems.find(function (x) { return x.id === id; });
    var dueAt = val ? (val + "T09:00:00+08:00") : null;
    api("/api/items/" + encodeURIComponent(id), { method: "PATCH", body: { due_at: dueAt, version: it ? it.version : undefined } })
      .then(function () { return loadItems(); })
      .catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  });
  var assignState = { tripExpenseId: "", mode: "trip", payerId: "me", participantIds: [], members: [], merchant: "", amount: 0 };
  function renderTripAssignModal() {
    var body = $("tripAssignBody");
    if (!body) return;
    var isTrip = assignState.mode === "trip";
    var html = '<div class="kv">' + esc(assignState.merchant || "未命名商户") + " · " + money(assignState.amount) + "</div>" +
      '<div class="field"><div class="label">归属</div><div class="seg">' +
      '<button class="pill" type="button" data-as-scope="trip" aria-pressed="' + (isTrip ? "true" : "false") + '">归属当前旅行</button>' +
      '<button class="pill" type="button" data-as-scope="personal" aria-pressed="' + (!isTrip ? "true" : "false") + '">记为个人私账</button></div></div>';
    if (isTrip) {
      html += '<div class="field"><div class="label">谁付的钱</div><div class="assign-chips">' +
        assignState.members.map(function (m) {
          return '<button class="assign-chip" type="button" data-as-payer="' + esc(m.id) + '" aria-pressed="' + (assignState.payerId === m.id ? "true" : "false") + '">' + esc(m.name) + "</button>";
        }).join("") + "</div></div>";
      html += '<div class="field"><div class="label">谁参与 AA</div>' +
        '<div class="assign-toolbar"><button class="todo-snooze" type="button" data-as-all="1">全选</button><button class="todo-snooze" type="button" data-as-invert="1">反选</button></div>' +
        '<div class="assign-chips">' +
        assignState.members.map(function (m) {
          var on = assignState.participantIds.indexOf(m.id) >= 0;
          return '<button class="assign-chip" type="button" data-as-part="' + esc(m.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(m.name) + "</button>";
        }).join("") + "</div></div>";
    }
    html += '<div class="settings-row" style="margin-top:14px"><span style="flex:1"></span><button class="btn-primary" type="button" data-as-save="1">确认保存</button></div>';
    body.innerHTML = html;
  }
  function openTripAssignModal(info) {
    var members = (info && info.members) || [];
    if (!members.length && state.board && state.board.project) members = state.board.project.members || [];
    var defaultPayer = (info && info.payer_id) || "me";
    if (!members.some(function (m) { return m.id === defaultPayer; }) && members[0]) defaultPayer = members[0].id;
    var defaultParts = (info && info.participant_ids && info.participant_ids.length)
      ? info.participant_ids.slice()
      : members.map(function (m) { return m.id; });
    assignState = {
      tripExpenseId: (info && info.trip_expense_id) || "",
      mode: "trip",
      payerId: defaultPayer,
      participantIds: defaultParts,
      members: members,
      merchant: (info && info.merchant) || "",
      amount: Number((info && info.amount) || 0)
    };
    renderTripAssignModal();
    openOverlay("tripAssignOverlay");
  }
  $("tripAssignBody").addEventListener("click", function (ev) {
    var sc = ev.target.closest("[data-as-scope]");
    if (sc) { assignState.mode = sc.getAttribute("data-as-scope"); renderTripAssignModal(); return; }
    var py = ev.target.closest("[data-as-payer]");
    if (py) { assignState.payerId = py.getAttribute("data-as-payer"); renderTripAssignModal(); return; }
    var pt = ev.target.closest("[data-as-part]");
    if (pt) {
      var mid = pt.getAttribute("data-as-part");
      var idx = assignState.participantIds.indexOf(mid);
      if (idx >= 0) assignState.participantIds.splice(idx, 1);
      else assignState.participantIds.push(mid);
      renderTripAssignModal();
      return;
    }
    if (ev.target.closest("[data-as-all]")) {
      assignState.participantIds = assignState.members.map(function (m) { return m.id; });
      renderTripAssignModal();
      return;
    }
    if (ev.target.closest("[data-as-invert]")) {
      var next = [];
      assignState.members.forEach(function (m) { if (assignState.participantIds.indexOf(m.id) < 0) next.push(m.id); });
      assignState.participantIds = next;
      renderTripAssignModal();
      return;
    }
    var saveBtn = ev.target.closest("[data-as-save]");
    if (saveBtn) {
      if (!assignState.tripExpenseId || saveBtn.disabled) return;
      var payload = assignState.mode === "personal"
        ? { mode: "personal" }
        : { mode: "custom", payer_id: assignState.payerId, participant_ids: assignState.participantIds };
      if (assignState.mode !== "personal" && !assignState.participantIds.length) { toast("至少选择一位参与人", "error"); return; }
      saveBtn.disabled = true;
      api("/api/trip-expenses/" + encodeURIComponent(assignState.tripExpenseId) + "/quick-assign", { method: "POST", body: payload })
        .then(function (res) {
          closeOverlay("tripAssignOverlay");
          if (res.notification) toast(res.notification);
          if (res.board) state.board = res.board;
          return loadItems();
        }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); })
        .then(function () { saveBtn.disabled = false; });
    }
  });
  $("tripSwitch").addEventListener("click", function (ev) {
    if (ev.target.closest("[data-trip-add]")) {
      $("tripName").value = "";
      $("tripMembers").value = "";
      openOverlay("tripOverlay");
      setTimeout(function () { $("tripName").focus(); }, 80);
      return;
    }
    var chip = ev.target.closest("[data-trip]");
    if (!chip) return;
    var id = chip.getAttribute("data-trip");
    var next = id === state.activeProjectId ? "" : id;
    api("/api/trips/active", { method: "POST", body: { project_id: next } }).then(function () {
      state.activeProjectId = next;
      state.tripMode = "flow";
      return next ? loadBoard() : Promise.resolve().then(function () { state.board = null; });
    }).then(function () { render(); }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  });
  $("tripModes").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-trip-mode]");
    if (!b) return;
    state.tripMode = b.getAttribute("data-trip-mode");
    render();
    triggerListEnter($("tripPanel"));
  });
  $("tripPanel").addEventListener("click", function (ev) {
    var nav = ev.target.closest("[data-cal-nav]");
    if (nav) {
      var delta = parseInt(nav.getAttribute("data-cal-nav"), 10) || 0;
      var month = state.calMonth + delta;
      var year = state.calYear;
      if (month < 1) { month = 12; year -= 1; }
      if (month > 12) { month = 1; year += 1; }
      state.calYear = year;
      state.calMonth = month;
      var prefix = year + "-" + (month < 10 ? "0" : "") + month;
      if (!state.calDay || state.calDay.indexOf(prefix) !== 0) state.calDay = prefix + "-01";
      render();
      return;
    }
    var dayBtn = ev.target.closest("[data-cal-day]");
    if (dayBtn) {
      state.calDay = dayBtn.getAttribute("data-cal-day");
      render();
      return;
    }
    var addPending = ev.target.closest("[data-add-pending]");
    if (addPending) {
      api("/api/trip-expenses/" + encodeURIComponent(addPending.getAttribute("data-exp")), {
        method: "PATCH",
        body: { add_pending_member: addPending.getAttribute("data-add-pending") }
      }).then(function (res) {
        state.board = res.board;
        return loadTrips();
      }).then(function () { render(); }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
      return;
    }
    var confirmExp = ev.target.closest("[data-confirm-exp]");
    if (confirmExp) {
      var confirmId = confirmExp.getAttribute("data-confirm-exp");
      var pendingExp = ((state.board && state.board.expenses) || []).find(function (x) { return x.id === confirmId; });
      if (pendingExp) {
        openTripAssignModal({
          trip_expense_id: pendingExp.id,
          merchant: pendingExp.merchant,
          amount: pendingExp.amount,
          payer_id: pendingExp.payer_id,
          participant_ids: pendingExp.participant_ids,
          members: (state.board && state.board.project && state.board.project.members) || []
        });
      }
      return;
    }
    var av = ev.target.closest(".avatar[data-member]");
    if (av) {
      var expId = av.getAttribute("data-exp");
      var memberId = av.getAttribute("data-member");
      var exp = ((state.board && state.board.expenses) || []).find(function (x) { return x.id === expId; });
      if (!exp) return;
      var ids = (exp.participant_ids || []).slice();
      var idx = ids.indexOf(memberId);
      if (idx >= 0) ids.splice(idx, 1);
      else ids.push(memberId);
      if (!ids.length) { toast("至少保留一位参与人", "error"); return; }
      var patchBody = { participant_ids: ids };
      if (exp.confirm_status === "pending" && !(exp.pending_names || []).length) patchBody.confirm = true;
      api("/api/trip-expenses/" + encodeURIComponent(expId), { method: "PATCH", body: patchBody }).then(function (res) {
        state.board = res.board;
        render();
      }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
      return;
    }
    if (ev.target.id === "btnAddMember") {
      var name = ($("tripAddMember") && $("tripAddMember").value.trim()) || "";
      if (!name || !state.activeProjectId) return;
      api("/api/trips/" + encodeURIComponent(state.activeProjectId), { method: "PATCH", body: { add_member: name } }).then(function () {
        return loadBoard();
      }).then(function () { render(); }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
    }
  });
  $("btnCreateTrip").addEventListener("click", function () {
    var name = $("tripName").value.trim();
    if (!name) return;
    var members = $("tripMembers").value.split(/[,，、+\\s]+/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (n) { return { name: n }; });
    api("/api/trips", { method: "POST", body: { name: name, members: members } }).then(function (res) {
      closeOverlay("tripOverlay");
      state.activeProjectId = res.project.id;
      state.tripMode = "flow";
      return loadItems();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  });
  var detailId = null;
  var detailItem = null;
  function findItem(id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }
  function openDetail(id) {
    var it = findItem(id) || findVoiceExpense(id);
    if (it) { renderDetail(it); openOverlay("detailOverlay"); requestAnimationFrame(growDetailFields); return; }
    api("/api/items/" + encodeURIComponent(id)).then(function (res) { renderDetail(res.item); openOverlay("detailOverlay"); requestAnimationFrame(growDetailFields); })
      .catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }
  function fieldRows(item) {
    var d = item.data || {};
    var html = "";
    if (item.category === "expense") {
      html += '<div class="d-extra">';
      html += '<div class="kv">' + money(d.amount) + (d.participants ? " · " + esc(d.participants) : "") + "</div>";
      html += '<div class="field"><label for="dAmount">金额</label><input class="input" id="dAmount" inputmode="decimal" value="' + esc(d.amount) + '"></div>';
      html += '<div class="field"><label for="dMerchant">商户</label><input class="input" id="dMerchant" maxlength="60" value="' + esc(d.merchant || "") + '"></div>';
      if (d.note) html += '<div class="field"><label for="dNote">备注</label><input class="input" id="dNote" value="' + esc(d.note) + '"></div>';
      html += "</div>";
    } else if (item.category === "article") {
      var bmUrl = safeHttpUrl(d.url);
      var bmMeta = "";
      if (d.source_platform) bmMeta += '<span class="bm-pill plat">' + esc(d.source_platform) + "</span>";
      if (d.scene_type) bmMeta += '<span class="bm-pill scene">' + esc(d.scene_type) + "</span>";
      if (d.author) bmMeta += '<span class="bm-pill">@' + esc(d.author) + "</span>";
      if (d.location) bmMeta += '<span class="bm-pill">📍 ' + esc(d.location) + "</span>";
      if (d.price_hint) bmMeta += '<span class="bm-pill">' + esc(d.price_hint) + "</span>";
      var bmHs = Array.isArray(d.highlights) ? d.highlights : [];
      var bmSum = Array.isArray(d.summary) ? d.summary : [];
      if (bmMeta || bmUrl || bmHs.length || bmSum.length) {
        html += '<div class="d-extra">';
        if (bmMeta) html += '<div class="bm-meta-pills">' + bmMeta + "</div>";
        if (bmSum.length) html += '<ul class="bm-highlights">' + bmSum.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
        if (bmHs.length) html += '<ul class="bm-highlights">' + bmHs.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>";
        if (bmUrl) html += '<div class="bm-actions"><a class="bm-link" href="' + esc(bmUrl) + '" target="_blank" rel="noopener noreferrer">去原帖 ↗</a></div>';
        html += "</div>";
      }
    } else if (item.category === "diary") {
      html += '<div class="d-extra"><div class="field"><label for="dPolished">整理</label><textarea class="textarea" id="dPolished">' + esc(d.polished_text || "") + "</textarea></div></div>";
    } else if (item.category === "english") {
      var expr = "";
      (d.expressions || []).forEach(function (e) {
        expr += '<div class="kv"><b>' + esc(e.term) + "</b> " + esc(e.translation || "") + (e.example ? "<div>" + esc(e.example) + "</div>" : "") + "</div>";
      });
      if (expr) html += '<div class="d-extra">' + expr + "</div>";
    }
    return html;
  }
  function growField(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.max(el.scrollHeight + 6, el.id === "dRaw" ? 120 : 40) + "px";
  }
  function growDetailFields() {
    growField($("dTitle"));
    growField($("dRaw"));
    growField($("dPolished"));
  }
  function applyDetailTheme(cat) {
    $("detailOverlay").setAttribute("data-cat", cat || "article");
  }
  function toLocalDateTimeInput(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  function renderDetail(item) {
    detailId = item.id;
    detailItem = item;
    applyDetailTheme(item.category);
    var d = item.data || {};
    var subs = (SUBS[item.category] || []).slice();
    if (item.subcategory && subs.indexOf(item.subcategory) < 0) subs.push(item.subcategory);
    var dueVal = toLocalDateTimeInput(item.due_at);
    var titleVal = item.category === "expense" ? (d.merchant || item.title || "") : (d.title || item.title || "");
    var html = "";
    html += '<div class="d-title-wrap"><label class="d-label" for="dTitle">标题</label><textarea class="d-title" id="dTitle" maxlength="80" rows="1">' + esc(titleVal) + "</textarea></div>";
    html += '<div class="d-raw-wrap"><label class="d-label" for="dRaw">原文</label><textarea class="d-raw" id="dRaw">' + esc((item.data && item.data.source_text) || item.raw_text || "") + "</textarea></div>";
    html += fieldRows(item);
    html += '<div class="d-tree"><div class="d-label">分类</div><div class="d-cats" id="dCat">' + CATS.map(function (c) {
      return '<button class="d-cat" type="button" data-dc="' + c + '" aria-pressed="' + (c === item.category ? "true" : "false") + '">' + BOOK[c] + "</button>";
    }).join("") + "</div>";
    html += '<div class="d-subrow"><i class="elbow" aria-hidden="true"></i><label class="d-label" for="dSub">二级分类</label><div class="d-subline"><select id="dSub">' + subs.map(function (s) {
      return '<option' + (s === item.subcategory ? " selected" : "") + ">" + esc(s) + "</option>";
    }).join("") + '</select><span class="chev" aria-hidden="true">⌄</span></div></div></div>';
    html += '<div class="d-meta"><div><label class="d-label" for="dTags">标签</label><input class="d-inp" id="dTags" value="' + esc((item.tags || []).map(function (t) { return "#" + t; }).join(" ")) + '"></div>';
    html += '<div><label class="d-label" for="dDue">时间</label><input class="d-inp" id="dDue" type="datetime-local" value="' + esc(dueVal) + '"></div></div>';
    html += '<div class="d-stat"><div class="d-label">状态</div><div class="seg" id="dStatus">' +
      '<button class="d-st" type="button" data-st="open" aria-pressed="' + (item.status !== "done" ? "true" : "false") + '">未完成</button>' +
      '<button class="d-st" type="button" data-st="done" aria-pressed="' + (item.status === "done" ? "true" : "false") + '">已完成</button></div></div>';
    html += '<div class="detail-actions"><button class="btn-danger" type="button" id="dDelete">删除</button><div class="right">' +
      '<button class="btn-ghost" type="button" id="dReparse">重新解析</button>' +
      '<button class="btn-ghost" type="button" id="dCancel">取消</button>' +
      '<button class="btn-primary" type="button" id="dSave">保存</button></div></div>';
    $("detailBody").innerHTML = html;
    growDetailFields();
  }
  $("detailBody").addEventListener("click", function (ev) {
    var dc = ev.target.closest("[data-dc]");
    if (dc) {
      Array.prototype.forEach.call($("dCat").children, function (p) { p.setAttribute("aria-pressed", p === dc ? "true" : "false"); });
      var cat = dc.getAttribute("data-dc");
      applyDetailTheme(cat);
      var subs = SUBS[cat] || [];
      $("dSub").innerHTML = subs.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("");
      return;
    }
    var st = ev.target.closest("[data-st]");
    if (st) {
      Array.prototype.forEach.call($("dStatus").children, function (p) { p.setAttribute("aria-pressed", p === st ? "true" : "false"); });
      return;
    }
    if (ev.target.id === "dSave") saveDetail();
    if (ev.target.id === "dCancel") closeOverlay("detailOverlay");
    if (ev.target.id === "dDelete") deleteDetail();
    if (ev.target.id === "dReparse") reparseDetail();
  });
  function selectedCat() {
    var on = $("dCat") && $("dCat").querySelector('[aria-pressed="true"]');
    return on ? on.getAttribute("data-dc") : (detailItem && detailItem.category);
  }
  function selectedStatus() {
    var on = $("dStatus") && $("dStatus").querySelector('[aria-pressed="true"]');
    return on ? on.getAttribute("data-st") : "open";
  }
  function saveDetail() {
    if (!detailId || !detailItem) return;
    var body = {
      version: detailItem.version || 1,
      category: selectedCat(),
      subcategory: $("dSub").value,
      tags: $("dTags").value,
      status: selectedStatus(),
      title: $("dTitle").value,
      raw_text: $("dRaw").value,
      due_at: $("dDue").value ? new Date($("dDue").value).toISOString() : null
    };
    if ($("dAmount")) body.data = { amount: $("dAmount").value, merchant: $("dMerchant").value, note: $("dNote") ? $("dNote").value : undefined };
    if ($("dPolished")) body.data = Object.assign(body.data || {}, { polished_text: $("dPolished").value, title: $("dTitle").value });
    api("/api/items/" + encodeURIComponent(detailId), { method: "PATCH", body: body, headers: { "If-Match": String(detailItem.version || 1) } }).then(function () {
      closeOverlay("detailOverlay");
      return loadItems();
    }).catch(function (e) {
      if (e.status === 409 && e.payload && e.payload.item) {
        toast("记录已更新，已载入最新内容", "error");
        renderDetail(e.payload.item);
        return loadItems();
      }
      if (e.status !== 401) toast(e.message, "error");
    });
  }
  function deleteDetail() {
    if (!detailId || !detailItem) return;
    var item = detailItem;
    closeOverlay("detailOverlay");
    var ready = pendingDelete ? commitPendingDelete(false) : Promise.resolve();
    ready.then(function () { startPendingDelete(item); });
  }
  function reparseDetail() {
    if (!detailId) return;
    api("/api/items/" + encodeURIComponent(detailId) + "/reparse", { method: "POST", body: {} }).then(function (res) {
      if (res.notification) toast(res.notification);
      renderDetail(res.item);
      return loadItems();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }
  var sending = false;
  function ingest(text, source) {
    text = String(text || "").trim();
    if (!text) return Promise.resolve(false);
    if (!state.token) { state.pendingAuto = { text: text, source: source }; showGate(""); return Promise.resolve(false); }
    if (sending) return Promise.resolve(false);
    sending = true;
    var btn = $("btnSend"); btn.disabled = true; btn.textContent = "…";
    var key = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
    return api("/api/ingest", { method: "POST", body: { text: text, source: source || "web" }, headers: { "Idempotency-Key": key } }).then(function (res) {
      if (source === "web") $("input").value = "";
      autoGrow();
      toast(res.notification || "已归档");
      if (state.page !== "calendar" && state.category !== "expense" && (res.item && res.item.category === "expense") && state.activeProjectId) {
        state.category = "expense";
        Array.prototype.forEach.call($("catPills").querySelectorAll(".cat-btn"), function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-cat") === "expense" ? "true" : "false"); });
        syncSegThumb("catPills");
      }
      return loadItems().then(function () {
        if (res.trip_confirm && res.trip_confirm.required && res.trip_confirm.trip_expense_id) {
          openTripAssignModal(res.trip_confirm);
        }
        return true;
      });
    }).catch(function (e) {
      if (e.status === 401) state.pendingAuto = { text: text, source: source };
      else toast(e.message, "error", 3600);
      return false;
    }).then(function (ok) {
      sending = false; btn.disabled = false; btn.textContent = "Go!";
      return ok;
    });
  }
  function autoGrow() {
    var t = $("input"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 220) + "px";
  }
  $("input").addEventListener("input", function () {
    autoGrow();
    $("inputClear").hidden = !$("input").value;
    if (state.mode === "search") {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(applySearchFromInput, 220);
    }
  });
  $("detailBody").addEventListener("input", function (ev) {
    if (ev.target && (ev.target.id === "dTitle" || ev.target.id === "dRaw" || ev.target.id === "dPolished")) growField(ev.target);
  });
  window.addEventListener("resize", syncAllThumbs);
  var VJ_WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  var vjSearchTimer = null;
  var vjListEnter = false;
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function findVoiceExpense(id) {
    var list = state.vjExpenses || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function vjWhen(item) { return (item.data && item.data.captured_at) || item.created_at || ""; }
  function vjKeyOf(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function vjItemDay(item) {
    var d = new Date(vjWhen(item));
    return isNaN(d.getTime()) ? "" : vjKeyOf(d);
  }
  function vjDiaries() {
    return filterHiddenDeletes(state.items).filter(function (it) { return it.category === "diary"; });
  }
  function vjDayLabel(d) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var day = new Date(d.getTime()); day.setHours(0, 0, 0, 0);
    var diff = Math.round((today.getTime() - day.getTime()) / 86400000);
    if (diff === 0) return "今天";
    if (diff === 1) return "昨天";
    var label = (d.getMonth() + 1) + "月" + d.getDate() + "日 " + VJ_WEEKDAYS[d.getDay()];
    return d.getFullYear() === today.getFullYear() ? label : d.getFullYear() + "年" + label;
  }
  function vjKeyLabel(key) {
    return vjDayLabel(new Date(parseInt(key.slice(0, 4), 10), parseInt(key.slice(5, 7), 10) - 1, parseInt(key.slice(8, 10), 10)));
  }
  function vjExpenseBadge(exp) {
    var d = exp.data || {};
    return '<button class="badge expense" type="button" data-vj-open="' + esc(exp.id) + '">' + money(d.amount) + (d.merchant ? " · " + esc(d.merchant) : "") + "</button>";
  }
  function voiceTimelineHtml() {
    var items = vjDiaries();
    var html = state.vjDay ? '<button class="vj-chip" type="button" data-vj-clear-day aria-label="显示全部日记">' + esc(vjKeyLabel(state.vjDay)) + '<span aria-hidden="true">×</span></button>' : "";
    if (state.vjDay) items = items.filter(function (it) { return vjItemDay(it) === state.vjDay; });
    if (!items.length) return html + '<div class="vj-empty">' + (state.vjQ || state.vjDay ? "没有找到" : "还没有日记") + "</div>";
    var links = {};
    filterHiddenDeletes(state.vjExpenses).forEach(function (exp) {
      var k = exp.data.capture_id;
      (links[k] = links[k] || []).push(exp);
    });
    items.sort(function (a, b) { return String(vjWhen(b)).localeCompare(String(vjWhen(a))); });
    var lastDay = null;
    items.forEach(function (it) {
      var d = new Date(vjWhen(it));
      var ok = !isNaN(d.getTime());
      var label = ok ? vjDayLabel(d) : "";
      if (!state.vjDay && label !== lastDay) { html += '<div class="vj-day">' + esc(label) + "</div>"; lastDay = label; }
      var data = it.data || {};
      var title = data.title || it.title || "";
      var text = data.polished_text || it.raw_text || "";
      var linked = data.capture_id ? (links[data.capture_id] || []) : [];
      var pending = it.parse_status && it.parse_status !== "parsed";
      html += '<article class="card" data-vj-open="' + esc(it.id) + '">' +
        '<div class="vj-entry-head"><div class="vj-title">' + esc(title) + '</div><span class="time">' + (ok ? pad2(d.getHours()) + ":" + pad2(d.getMinutes()) : "") + "</span></div>" +
        (text && text !== title ? '<div class="vj-text">' + esc(text) + "</div>" : "") +
        (pending || linked.length ? '<div class="vj-links">' + (pending ? '<span class="badge warn">待解析</span>' : "") + linked.map(vjExpenseBadge).join("") + "</div>" : "") +
        "</article>";
    });
    return html;
  }
  function vjEnsureCalCursor() {
    if (state.vjCalYear && state.vjCalMonth) return;
    var pick = state.vjDay;
    if (!pick) vjDiaries().forEach(function (it) { var k = vjItemDay(it); if (k && k > pick) pick = k; });
    if (!pick) pick = vjKeyOf(new Date());
    state.vjCalYear = parseInt(pick.slice(0, 4), 10);
    state.vjCalMonth = parseInt(pick.slice(5, 7), 10);
  }
  function voiceCalendarHtml() {
    vjEnsureCalCursor();
    var year = state.vjCalYear;
    var month = state.vjCalMonth;
    var startWeek = new Date(year, month - 1, 1).getDay();
    var daysInMonth = new Date(year, month, 0).getDate();
    var prevDays = new Date(year, month - 1, 0).getDate();
    var has = {};
    vjDiaries().forEach(function (it) { var k = vjItemDay(it); if (k) has[k] = true; });
    var html = '<div class="cal"><div class="cal-head"><button class="cal-nav" type="button" data-vj-nav="-1" aria-label="上个月">‹</button><div class="cal-title">' + year + "年" + month + '月</div><button class="cal-nav" type="button" data-vj-nav="1" aria-label="下个月">›</button></div>';
    html += '<div class="vj-cal-month"><div class="cal-week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div><div class="cal-grid">';
    var i, cells = 0;
    for (i = 0; i < startWeek; i++, cells++) html += '<div class="cal-day mute"><span class="cal-num">' + (prevDays - startWeek + 1 + i) + "</span></div>";
    for (i = 1; i <= daysInMonth; i++, cells++) {
      var key = year + "-" + pad2(month) + "-" + pad2(i);
      if (!has[key]) { html += '<div class="cal-day"><span class="cal-num">' + i + "</span></div>"; continue; }
      html += '<button class="cal-day has" type="button" data-vj-day="' + key + '" aria-pressed="' + (state.vjDay === key ? "true" : "false") + '"><span class="cal-num">' + i + '</span><span class="vj-dot" aria-hidden="true"></span></button>';
    }
    for (i = 1; cells % 7; i++, cells++) html += '<div class="cal-day mute"><span class="cal-num">' + i + "</span></div>";
    return html + "</div></div></div>";
  }
  function playVjMonthSlide(dir) {
    if (!dir || prefersReduceMotion()) return;
    var month = $("vjCalInner").querySelector(".vj-cal-month");
    if (!month) return;
    month.classList.remove("is-slide-next", "is-slide-prev");
    void month.offsetWidth;
    month.classList.add(dir > 0 ? "is-slide-next" : "is-slide-prev");
  }
  function playVjDayPop(key) {
    if (!key || prefersReduceMotion()) return;
    var cell = $("vjCalInner").querySelector('[data-vj-day="' + key + '"]');
    if (cell) cell.classList.add("is-picked");
  }
  function renderVoiceCalendar(opts) {
    var cal = $("vjCal");
    var inner = $("vjCalInner");
    var open = !!state.vjCalOpen;
    var wasOpen = cal.classList.contains("is-open");
    $("vjCalToggle").setAttribute("aria-expanded", open ? "true" : "false");
    cal.setAttribute("aria-hidden", open ? "false" : "true");
    cal.inert = !open;
    if (!open) {
      cal.classList.remove("is-open");
      return;
    }
    inner.innerHTML = voiceCalendarHtml();
    if (!wasOpen && !prefersReduceMotion()) {
      cal.classList.remove("is-open");
      requestAnimationFrame(function () { if (state.vjCalOpen) cal.classList.add("is-open"); });
    } else {
      cal.classList.add("is-open");
    }
    if (opts && opts.monthDir) playVjMonthSlide(opts.monthDir);
    if (opts && opts.pickPop) playVjDayPop(opts.pickPop);
  }
  function renderVoicePage(opts) {
    opts = opts || {};
    renderVoiceCalendar(opts);
    if (opts.keepList) return;
    $("vjList").innerHTML = voiceTimelineHtml();
    if (opts.enterList) triggerListEnter($("vjList"));
  }
  $("btnVoiceJournal").addEventListener("click", function () {
    if (!state.token) { showGate(""); return; }
    state.page = "voice";
    state.vjCalOpen = false;
    state.vjDay = "";
    state.vjCalYear = 0;
    state.vjCalMonth = 0;
    vjListEnter = true;
    render();
    window.scrollTo(0, 0);
    loadItems();
  });
  $("btnVoiceBack").addEventListener("click", function () {
    state.page = "list";
    loadItems();
  });
  $("vjCalToggle").addEventListener("click", function () {
    state.vjCalOpen = !state.vjCalOpen;
    renderVoicePage({ keepList: true });
  });
  $("vjSearch").addEventListener("input", function () {
    clearTimeout(vjSearchTimer);
    vjSearchTimer = setTimeout(function () {
      state.vjQ = $("vjSearch").value.trim();
      loadItems();
    }, 220);
  });
  $("voicePage").addEventListener("click", function (ev) {
    var nav = ev.target.closest("[data-vj-nav]");
    if (nav) {
      var month = state.vjCalMonth + (parseInt(nav.getAttribute("data-vj-nav"), 10) || 0);
      var year = state.vjCalYear;
      if (month < 1) { month = 12; year -= 1; }
      if (month > 12) { month = 1; year += 1; }
      state.vjCalYear = year;
      state.vjCalMonth = month;
      renderVoicePage({ keepList: true, monthDir: parseInt(nav.getAttribute("data-vj-nav"), 10) || 0 });
      return;
    }
    var day = ev.target.closest("[data-vj-day]");
    if (day) {
      var key = day.getAttribute("data-vj-day");
      state.vjDay = state.vjDay === key ? "" : key;
      renderVoicePage({ enterList: true, pickPop: state.vjDay });
      return;
    }
    if (ev.target.closest("[data-vj-clear-day]")) {
      state.vjDay = "";
      renderVoicePage({ enterList: true });
      return;
    }
    var el = ev.target.closest("[data-vj-open]");
    if (el) openDetail(el.getAttribute("data-vj-open"));
  });
  $("btnSend").addEventListener("click", runComposerAction);
  $("input").addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") { ev.preventDefault(); runComposerAction(); }
    if (ev.key === "Enter" && !ev.shiftKey && state.mode === "search") { ev.preventDefault(); applySearchFromInput(); }
  });
  function detectAuto() {
    var params = new URLSearchParams(location.search);
    var auto = params.get("auto");
    var text = params.get("text");
    if ((auto === "true" || auto === "1") && text && text.trim()) {
      state.pendingAuto = { text: text, source: "ios-url" };
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
    }
  }
  function afterAuth() {
    var p = resumePersistedDeletes().then(function () { return loadItems(); });
    loadShortcutConfig();
    if (state.pendingAuto) { var a = state.pendingAuto; state.pendingAuto = null; ingest(a.text, a.source); }
    return p;
  }
  function bindSeg(id, key) {
    $(id).addEventListener("click", function (ev) {
      var b = ev.target.closest(".pill"); if (!b) return;
      state.review[key] = b.getAttribute("data-v");
      Array.prototype.forEach.call($(id).children, function (p) { p.setAttribute("aria-pressed", p === b ? "true" : "false"); });
    });
  }
  state.review = { range: "7d", category: "all" };
  bindSeg("rvRange", "range");
  bindSeg("rvCat", "category");
  $("btnReview").addEventListener("click", function () { if (!state.token) { showGate(""); return; } openOverlay("reviewOverlay"); });
  function listBlock(title, arr) {
    if (!arr || !arr.length) return "";
    return "<h4>" + esc(title) + "</h4><ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
  }
  function sectionsHtml(sections) {
    if (!sections || !sections.length) return "";
    return sections.map(function (sec) {
      var html = "";
      if (sec && sec.heading) html += "<h4>" + esc(sec.heading) + "</h4>";
      var points = (sec && sec.points) || [];
      if (points.length) html += "<ul>" + points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      return html;
    }).join("");
  }
  function statsHtml(stats) {
    if (!stats) return "";
    var html = "<h4>消费统计</h4>";
    html += '<div class="stat-row"><span>合计</span><b>' + money(stats.total) + "</b></div>";
    html += '<div class="stat-row"><span>个人</span><b>' + money(stats.personal_total) + "</b></div>";
    html += '<div class="stat-row"><span>团队</span><b>' + money(stats.team_total) + "</b></div>";
    (stats.by_category || []).forEach(function (row) {
      html += '<div class="stat-row"><span>' + esc(row.name) + "</span><b>" + money(row.amount) + "</b></div>";
    });
    var aa = stats.aa || {};
    (aa.settlements || []).forEach(function (row) {
      html += '<div class="stat-row"><span>' + esc(row.participants) + "</span><b>" + money(row.amount) + " · " + money(row.per_person) + "</b></div>";
    });
    if (aa.others_owe_me_total) html += '<div class="stat-row"><span>他人应付</span><b>' + money(aa.others_owe_me_total) + "</b></div>";
    return html;
  }
  function quizHtml(quiz) {
    if (!quiz || !quiz.length) return "";
    return quiz.map(function (q, i) {
      var html = "<p>" + (i + 1) + ". " + esc(q.question) + "</p>";
      if (q.hint) html += "<p>" + esc(q.hint) + "</p>";
      if (q.reference_answer) html += "<p>" + esc(q.reference_answer) + "</p>";
      if (q.explanation) html += "<p>" + esc(q.explanation) + "</p>";
      return html;
    }).join("");
  }
  function runReview(promptText) {
    var btn = $("btnRunReview"); btn.disabled = true;
    $("reviewResult").innerHTML = '<div class="loading"><span class="spinner"></span></div>';
    var payload = { range: state.review.range, category: state.review.category, tag: "" };
    if (promptText) payload.prompt = promptText;
    api("/api/review", { method: "POST", body: payload }).then(function (data) {
      var r = data.result || {};
      var html = '<div class="result"><h3>' + esc(r.title || "AI 总结") + "</h3>";
      if (r.kind === "answer") {
        if (r.answer) html += "<p>" + esc(r.answer) + "</p>";
        html += statsHtml(r.stats);
      } else {
        if (r.overview) html += "<p>" + esc(r.overview) + "</p>";
        html += statsHtml(r.stats);
        html += sectionsHtml(r.sections);
        html += listBlock("重点", r.highlights || r.insights || r.key_takeaways);
        html += listBlock("复习问题", r.review_questions);
        html += listBlock("建议", r.suggestions);
        html += listBlock("结算", r.settlement_advice);
        html += quizHtml(r.quiz);
      }
      html += "</div>";
      $("reviewResult").innerHTML = html;
    }).catch(function (e) {
      $("reviewResult").innerHTML = e.status === 401 ? "" : '<div class="result"><p>' + esc(e.message) + "</p></div>";
    }).then(function () { btn.disabled = false; });
  }
  $("btnRunReview").addEventListener("click", function () {
    runReview(state.mode === "ai" ? $("input").value.trim() : "");
  });
  $("btnQuickWeekReview").addEventListener("click", function () {
    state.review.range = "7d";
    state.review.category = "all";
    Array.prototype.forEach.call($("rvRange").querySelectorAll(".pill"), function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-v") === "7d" ? "true" : "false"); });
    Array.prototype.forEach.call($("rvCat").querySelectorAll(".pill"), function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-v") === "all" ? "true" : "false"); });
    runReview("");
  });
  function isBottomSheetOverlay(overlay) {
    if (!overlay || overlay.id === "gate" || overlay.hidden) return false;
    if (overlay.classList.contains("drawer") && window.matchMedia && window.matchMedia("(min-width: 720px)").matches) return false;
    return true;
  }
  var sheetDrag = { active: false, decided: false, overlay: null, sheet: null, startY: 0, lastY: 0, startAt: 0, fromGrab: false, pointerId: null };
  function sheetPointY(ev) {
    if (ev.touches && ev.touches[0]) return ev.touches[0].clientY;
    if (ev.changedTouches && ev.changedTouches[0]) return ev.changedTouches[0].clientY;
    return ev.clientY;
  }
  function onSheetDragStart(ev) {
    var sheet = ev.target.closest && ev.target.closest(".sheet");
    if (!sheet) return;
    var overlay = sheet.closest(".overlay");
    if (!isBottomSheetOverlay(overlay) || !overlay.classList.contains("show")) return;
    if (ev.target.closest("input, textarea, select, button, a")) return;
    sheetDrag.overlay = overlay;
    sheetDrag.sheet = sheet;
    sheetDrag.startY = sheetPointY(ev);
    sheetDrag.lastY = sheetDrag.startY;
    sheetDrag.startAt = Date.now();
    sheetDrag.fromGrab = !!(ev.target.closest && (ev.target.closest(".grab") || ev.target.closest(".sheet-head")));
    sheetDrag.active = false;
    sheetDrag.decided = false;
    sheetDrag.pointerId = ev.pointerId != null ? ev.pointerId : null;
  }
  function onSheetDragMove(ev) {
    if (!sheetDrag.sheet || !sheetDrag.overlay) return;
    var y = sheetPointY(ev);
    var dy = y - sheetDrag.startY;
    sheetDrag.lastY = y;
    if (!sheetDrag.decided) {
      if (Math.abs(dy) < 8) return;
      var atTop = sheetDrag.sheet.scrollTop <= 0;
      if (dy > 0 && (sheetDrag.fromGrab || atTop)) {
        sheetDrag.active = true;
        sheetDrag.decided = true;
        sheetDrag.sheet.classList.add("is-dragging");
      } else {
        sheetDrag.decided = true;
        sheetDrag.active = false;
        sheetDrag.sheet = null;
        sheetDrag.overlay = null;
        return;
      }
    }
    if (!sheetDrag.active) return;
    if (ev.cancelable) ev.preventDefault();
    var pull = Math.max(0, dy);
    sheetDrag.sheet.style.transform = "translateY(" + pull + "px)";
    sheetDrag.overlay.style.opacity = String(Math.max(0.28, 1 - pull / 420));
  }
  function onSheetDragEnd() {
    if (!sheetDrag.sheet || !sheetDrag.overlay) {
      sheetDrag.active = false;
      sheetDrag.decided = false;
      return;
    }
    var sheet = sheetDrag.sheet;
    var overlay = sheetDrag.overlay;
    var dy = Math.max(0, sheetDrag.lastY - sheetDrag.startY);
    var dt = Math.max(1, Date.now() - sheetDrag.startAt);
    var velocity = dy / dt;
    var dragged = sheetDrag.active;
    var shouldClose = dragged && (dy > 88 || velocity > 0.55);
    if (dragged) {
      suppressOverlayClick = true;
      setTimeout(function () { suppressOverlayClick = false; }, 350);
    }
    sheetDrag.active = false;
    sheetDrag.decided = false;
    sheetDrag.sheet = null;
    sheetDrag.overlay = null;
    if (shouldClose) {
      closeOverlay(overlay.id);
      return;
    }
    sheet.classList.remove("is-dragging");
    sheet.style.transform = "";
    overlay.style.opacity = "";
  }
  document.addEventListener("touchstart", onSheetDragStart, { passive: true });
  document.addEventListener("touchmove", onSheetDragMove, { passive: false });
  document.addEventListener("touchend", onSheetDragEnd);
  document.addEventListener("touchcancel", onSheetDragEnd);
  document.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "touch") return;
    onSheetDragStart(ev);
  });
  document.addEventListener("pointermove", function (ev) {
    if (ev.pointerType === "touch") return;
    if (!sheetDrag.sheet) return;
    onSheetDragMove(ev);
  });
  document.addEventListener("pointerup", function (ev) {
    if (ev.pointerType === "touch") return;
    onSheetDragEnd();
  });
  document.addEventListener("pointercancel", function (ev) {
    if (ev.pointerType === "touch") return;
    onSheetDragEnd();
  });
  window.addEventListener("pagehide", flushDeletesForHide);
  window.addEventListener("beforeunload", flushDeletesForHide);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushDeletesForHide();
  });
  detectAuto();
  state.token = getSavedToken();
  applyHomeTheme();
  render();
  if (!state.token) showGate("");
  else api("/api/auth").then(afterAuth).catch(function (e) { if (e.status !== 401) showLoadError(e); });
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest("[data-list-retry]")) return;
    retryLoad();
  });
})();
</script>
</body>
</html>
`;
