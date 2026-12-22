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
<meta name="theme-color" content="#FAF9F6">
<meta name="format-detection" content="telephone=no">
<meta name="robots" content="noindex, nofollow">
<title>敲敲</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='#FAF9F6'/%3E%3Crect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/%3E%3Ccircle cx='38' cy='32' r='2.6' fill='#FAF9F6'/%3E%3Cpath d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='#FAF9F6'/%3E%3Crect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/%3E%3Ccircle cx='38' cy='32' r='2.6' fill='#FAF9F6'/%3E%3Cpath d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<style>
:root {
  --paper: #FAF9F6;
  --card: #FFFFFF;
  --ink: #2B2825;
  --ink-2: #5F5A54;
  --muted: #948E86;
  --line: #ECE8E1;
  --line-strong: #DDD7CD;
  --accent: #C2623A;
  --accent-ink: #A34E2B;
  --accent-soft: #F8EBE3;
  --danger: #B3402F;
  --expense: #B8612F; --expense-bg: #FBEFE6;
  --article: #8A5A32; --article-bg: #F6EDE4;
  --diary: #7A6248;  --diary-bg: #F3EDE4;
  --english: #9A6B3A; --english-bg: #F8F0E6;
  --c: #2B2825; --cb: #F3F0EB; --c-fade: #B7B1A8; --c-line: #D9D3C9; --c-dot: #A39C93; --c-muted: #7A746D;
  --shadow: 0 1px 2px rgba(43, 40, 37, 0.04), 0 6px 20px rgba(43, 40, 37, 0.05);
  --sh-card: 0 0 0 1px rgba(43,40,37,.025), 0 1px 2px rgba(43,40,37,.04), 0 6px 18px rgba(43,40,37,.055);
  --sh-raise: 0 1px 1px rgba(43,40,37,.06), 0 2px 5px rgba(43,40,37,.07), 0 6px 14px rgba(43,40,37,.06);
  --sh-sel: 0 1px 1px rgba(43,40,37,.16), 0 3px 8px rgba(43,40,37,.18), 0 8px 18px rgba(43,40,37,.08);
  --sh-sheet: 0 -1px 0 rgba(43,40,37,.03), 0 -4px 12px rgba(43,40,37,.06), 0 -18px 44px rgba(43,40,37,.12);
  --radius: 16px;
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
}
body[data-cat="expense"], .overlay.drawer[data-cat="expense"] {
  --c: var(--expense); --cb: var(--expense-bg); --c-fade: #D4A07A; --c-line: #E2C2A8; --c-dot: #C4895C; --c-muted: #8A6A52;
  --sh-sel: 0 1px 1px rgba(92,46,22,.18), 0 3px 8px rgba(184,97,47,.26), 0 8px 18px rgba(184,97,47,.12);
}
body[data-cat="article"], .overlay.drawer[data-cat="article"] {
  --c: var(--article); --cb: var(--article-bg); --c-fade: #C4A07A; --c-line: #E2CDB8; --c-dot: #B88962; --c-muted: #8A6A52;
  --sh-sel: 0 1px 1px rgba(92,46,22,.18), 0 3px 8px rgba(138,90,50,.26), 0 8px 18px rgba(138,90,50,.12);
}
body[data-cat="calendar"] {
  --c: var(--expense); --cb: var(--expense-bg); --c-fade: #D4A07A; --c-line: #E2C2A8; --c-dot: #C4895C; --c-muted: #8A6A52;
  --sh-sel: 0 1px 1px rgba(92,46,22,.18), 0 3px 8px rgba(184,97,47,.26), 0 8px 18px rgba(184,97,47,.12);
}
body[data-cat="diary"], .overlay.drawer[data-cat="diary"] {
  --c: var(--diary); --cb: var(--diary-bg); --c-fade: #C4B09A; --c-line: #DDD0C0; --c-dot: #B39A80; --c-muted: #7A6856;
  --sh-sel: 0 1px 1px rgba(72,52,32,.18), 0 3px 8px rgba(122,98,72,.26), 0 8px 18px rgba(122,98,72,.12);
}
body[data-cat="english"], .overlay.drawer[data-cat="english"] {
  --c: var(--english); --cb: var(--english-bg); --c-fade: #D4B48A; --c-line: #E6D2B4; --c-dot: #C4A06A; --c-muted: #8A6E4A;
  --sh-sel: 0 1px 1px rgba(92,58,22,.18), 0 3px 8px rgba(154,107,58,.26), 0 8px 18px rgba(154,107,58,.12);
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; }
body {
  background: var(--paper); color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 16px; line-height: 1.5; min-height: 100dvh;
}
button, input, textarea, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
[hidden] { display: none !important; }
.app { max-width: 680px; margin: 0 auto; padding: calc(var(--sat) + 14px) 16px calc(var(--sab) + 40px); }
.top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 2px 14px; min-width: 0; }
.brand { display: flex; align-items: center; gap: 9px; font-size: 22px; font-weight: 700; flex: 0 0 auto; }
.brand svg { width: 28px; height: 28px; }
.top-actions { display: flex; align-items: center; gap: 6px; min-width: 0; }
.btn-quiet, .btn-review { white-space: nowrap; }
.btn-quiet, .btn-review {
  display: inline-flex; align-items: center; border-radius: 999px; padding: 8px 12px; font-size: 13px; font-weight: 600;
}
.btn-review { background: var(--ink); color: #fff; }
.btn-quiet { border: 1px solid var(--line-strong); color: var(--ink-2); background: var(--card); }
.btn-quiet[aria-pressed="true"] { background: var(--expense); color: #fff; border-color: var(--expense); }
.icon-btn { width: 38px; height: 38px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; color: var(--ink-2); }
.icon-btn svg { width: 20px; height: 20px; }
.composer { background: var(--card); border: 1px solid rgba(236,232,225,.9); border-radius: var(--radius); padding: 12px 12px 10px 14px; box-shadow: var(--sh-card); }
.composer textarea { width: 100%; border: 0; resize: none; background: transparent; outline: none; min-height: 52px; max-height: 220px; font-size: 16px; }
.composer-row { display: flex; justify-content: flex-end; }
.btn-primary { background: var(--accent); color: #fff; border-radius: 999px; padding: 8px 18px; font-size: 15px; font-weight: 600; box-shadow: 0 1px 2px rgba(150,70,35,.18), 0 4px 10px rgba(194,98,58,.20); }
.btn-primary:disabled { opacity: .45; }
.btn-ghost { border: 1px solid var(--line-strong); border-radius: 999px; padding: 8px 16px; font-size: 15px; color: var(--ink-2); background: var(--card); box-shadow: 0 1px 2px rgba(43,40,37,.04); }
.btn-danger { color: var(--danger); border: 1px solid #EBCFC9; border-radius: 999px; padding: 8px 16px; font-size: 15px; background: #fff; box-shadow: 0 1px 2px rgba(43,40,37,.04); }
.filters { margin-top: 16px; display: flex; flex-direction: column; }
.search { position: relative; }
.search input { width: 100%; border: 1px solid rgba(236,232,225,.9); background: var(--card); border-radius: 14px; padding: 10px 38px 10px 38px; font-size: 15px; outline: none; box-shadow: var(--sh-card); }
.search .s-ico { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted); width: 17px; height: 17px; }
.search .s-clear { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; color: var(--muted); font-size: 18px; }
.nav-l1 { display: flex; gap: 6px; margin-top: 18px; position: relative; z-index: 2; }
.cat-btn { flex: 1 1 0; min-width: 0; text-align: center; border-radius: 999px; padding: 8px 0; font-size: 15.5px; font-weight: 600; color: #857F78; }
.cat-btn[aria-pressed="true"] { background: var(--c); color: #fff; font-weight: 700; font-size: 16px; box-shadow: var(--sh-sel); position: relative; }
.cat-btn[aria-pressed="true"]::after { content: ""; position: absolute; left: 50%; top: 100%; width: 1.5px; height: 17px; margin-left: -.75px; background: linear-gradient(var(--c), var(--c-fade)); z-index: 3; }
body[data-cat="all"] .cat-btn[aria-pressed="true"]::after,
body[data-cat="calendar"] .cat-btn[aria-pressed="true"]::after { display: none; }
.nav-tree { position: relative; padding: 0 2px; }
.nav-l2 { margin-top: 16px; border-top: 1.5px solid var(--c-line); padding: 12px 0 2px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 4px; position: relative; }
.nav-l2::before { content: ""; position: absolute; left: var(--connector-x, 50%); top: -4.5px; width: 7px; height: 7px; margin-left: -3.5px; border-radius: 50%; background: var(--paper); border: 1.5px solid var(--c-dot); box-sizing: border-box; }
.sub-btn { font-size: 13.5px; color: var(--c-muted); padding: 4px 10px; border-radius: 999px; }
.sub-btn[aria-pressed="true"] { background: #fff; color: var(--c); font-weight: 700; box-shadow: var(--sh-raise); }
.nav-status { display: flex; justify-content: flex-end; align-items: center; gap: 16px; margin-top: 18px; padding: 0 4px 10px; }
.status-btn { font-size: 12.5px; color: #A9A39B; padding: 0 0 2px; }
.status-btn[aria-pressed="true"] { color: #5F5A54; font-weight: 650; box-shadow: inset 0 -1.5px 0 #C9C2B8; }
.pills { display: flex; gap: 7px; overflow-x: auto; padding: 2px; scrollbar-width: none; }
.pills::-webkit-scrollbar { display: none; }
.pill { flex: 0 0 auto; border-radius: 999px; padding: 7px 13px; font-size: 14px; font-weight: 500; color: var(--ink-2); border: 1px solid var(--line-strong); }
.pill[aria-pressed="true"] { background: var(--ink); color: #fff; border-color: var(--ink); }
.list { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
.card { background: var(--card); border: 1px solid rgba(236,232,225,.9); border-radius: var(--radius); padding: 13px 15px; box-shadow: var(--sh-card); cursor: pointer; }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.badge { font-size: 12px; font-weight: 600; border-radius: 7px; padding: 2px 7px; }
.badge.expense { color: var(--expense); background: var(--expense-bg); }
.badge.article { color: var(--article); background: var(--article-bg); }
.badge.diary { color: var(--diary); background: var(--diary-bg); }
.badge.english { color: var(--english); background: var(--english-bg); }
.badge.warn { color: #8A5A1E; background: #FBF1DC; }
.time { font-size: 12.5px; color: var(--muted); white-space: nowrap; }
.title { font-size: 16.5px; font-weight: 650; margin-top: 6px; overflow-wrap: anywhere; word-break: break-word; }
.toasts { position: fixed; left: 0; right: 0; top: calc(var(--sat) + 66px); z-index: 80; display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; padding: 0 16px; }
.toast { pointer-events: auto; max-width: 92vw; background: rgba(43,40,37,.92); color: #fff; border-radius: 999px; padding: 10px 18px; font-size: 14.5px; opacity: 0; transform: translateY(-10px); transition: opacity .22s ease, transform .22s ease; }
.toast.show { opacity: 1; transform: none; }
.toast.error { background: rgba(150,52,38,.94); }
.overlay { position: fixed; inset: 0; z-index: 60; background: rgba(43,40,37,.32); display: flex; align-items: flex-end; justify-content: center; opacity: 0; transition: opacity .2s ease; }
.overlay.show { opacity: 1; }
.sheet { background: var(--paper); width: 100%; max-width: 680px; max-height: 92dvh; overflow-y: auto; border-radius: 22px 22px 0 0; padding: 10px 18px calc(var(--sab) + 22px); transform: translateY(24px); transition: transform .24s cubic-bezier(.2,.8,.2,1); }
.overlay.show .sheet { transform: none; }
.overlay.drawer { align-items: flex-end; background: rgba(43,40,37,.28); }
.overlay.drawer .sheet { background: #FDFCFA; padding: 10px 20px calc(var(--sab) + 22px); box-shadow: var(--sh-sheet); }
@media (min-width: 720px) {
  .overlay:not(.drawer) { align-items: center; }
  .overlay:not(.drawer) .sheet { border-radius: 22px; max-height: 86dvh; }
  .overlay.drawer { align-items: stretch; justify-content: flex-end; }
  .overlay.drawer .sheet { max-width: 420px; width: min(420px, 100%); height: 100dvh; max-height: 100dvh; border-radius: 0; transform: translateX(28px); }
  .overlay.drawer.show .sheet { transform: none; }
}
.grab { width: 38px; height: 5px; border-radius: 999px; background: var(--line-strong); margin: 4px auto 10px; }
@media (min-width: 720px) { .overlay.drawer .grab { display: none; } }
.sheet-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.sheet-title { font-size: 19px; font-weight: 700; }
.close { width: 34px; height: 34px; border-radius: 999px; background: #EFEBE4; color: var(--ink-2); font-size: 20px; }
.field { margin-top: 14px; }
.field > label, .field > .label { display: block; font-size: 13.5px; color: var(--muted); margin-bottom: 7px; }
.seg { display: flex; flex-wrap: wrap; gap: 8px; }
.input, .textarea, select.input { width: 100%; border: 1px solid var(--line-strong); background: var(--card); border-radius: 12px; padding: 10px 12px; font-size: 16px; outline: none; }
.textarea { resize: vertical; min-height: 90px; }
.raw { background: #F3F0EB; border-radius: 12px; padding: 12px; font-size: 14px; color: var(--ink-2); white-space: pre-wrap; word-break: break-word; }
.d-label { display: block; font-size: 13px; font-weight: 600; color: #6F6962; }
.d-title-wrap { margin-top: 18px; }
.d-title { display: block; width: 100%; margin-top: 6px; border: 0; border-bottom: 1px solid var(--line); background: transparent; border-radius: 0; padding: 2px 0 14px; font-size: 20.5px; font-weight: 750; line-height: 1.45; color: #23201D; resize: none; overflow: hidden; outline: none; overflow-wrap: anywhere; word-break: break-word; }
.d-raw-wrap { margin-top: 16px; }
.d-raw-wrap .d-label { color: #7A746D; }
.d-raw { display: block; width: 100%; margin-top: 7px; border: 0; border-radius: 14px; padding: 13px 15px; font-size: 14.5px; line-height: 1.8; color: #4A453F; background: #F3F0EB; box-shadow: inset 0 1px 3px rgba(43,40,37,.06), inset 0 0 0 1px rgba(43,40,37,.025); resize: none; overflow: hidden; outline: none; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; }
.d-extra { margin-top: 16px; background: #fff; border-radius: 16px; padding: 14px 16px; box-shadow: var(--sh-card); }
.d-extra .field { margin-top: 12px; }
.d-extra .field:first-child { margin-top: 0; }
.d-extra .input, .d-extra .textarea { border: 0; border-bottom: 1px solid var(--line-strong); border-radius: 0; background: transparent; padding: 6px 0; }
.d-tree { margin-top: 24px; padding: 16px; background: #fff; border-radius: 16px; box-shadow: var(--sh-card); }
.d-cats { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.d-cat { border-radius: 999px; padding: 6px 15px; font-size: 14px; font-weight: 600; color: #6F6962; background: #F4F1EC; }
.d-cat[aria-pressed="true"] { background: var(--c); color: #fff; box-shadow: var(--sh-sel); }
.d-subrow { position: relative; margin: 0 0 0 20px; padding: 16px 0 0 20px; border-left: 1.5px solid var(--c-line); }
.d-subrow .elbow { position: absolute; left: 0; top: 42px; width: 14px; height: 1.5px; background: var(--c-line); }
.d-subrow .d-label { margin-bottom: 6px; color: #7A746D; }
.d-subline { position: relative; display: flex; align-items: center; background: var(--cb); border-radius: 12px; box-shadow: inset 0 0 0 1px rgba(43,40,37,.04); }
.d-subline select { width: 100%; appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--c); font-weight: 650; font-size: 15px; padding: 10px 36px 10px 14px; outline: none; }
.d-subline .chev { position: absolute; right: 14px; color: var(--c); font-size: 18px; line-height: 1; pointer-events: none; }
.d-meta { margin-top: 14px; background: #fff; border-radius: 16px 16px 0 0; padding: 14px 16px 4px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; box-shadow: 0 0 0 1px rgba(43,40,37,.025); }
.d-meta > div { min-width: 0; }
.d-meta .d-label { margin-bottom: 5px; color: #7A746D; font-weight: 550; }
.d-inp { width: 100%; min-width: 0; border: 0; border-bottom: 1px solid var(--line-strong); background: transparent; border-radius: 0; padding: 6px 0; font-size: 16px; outline: none; }
.d-stat { background: #fff; border-radius: 0 0 16px 16px; padding: 12px 16px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 0 0 1px rgba(43,40,37,.025), 0 6px 18px rgba(43,40,37,.055); border-top: 1px solid var(--line); }
.d-stat .d-label { color: #7A746D; font-weight: 550; }
.d-stat .seg { display: flex; flex-wrap: nowrap; gap: 0; background: #F0ECE6; border-radius: 9px; padding: 2px; box-shadow: inset 0 1px 2px rgba(43,40,37,.05); }
.d-st { font-size: 13.5px; color: #7A746D; padding: 5px 14px; border-radius: 7px; }
.d-st[aria-pressed="true"] { background: #fff; color: var(--ink); font-weight: 650; box-shadow: var(--sh-raise); }
.detail-actions { display: flex; justify-content: space-between; gap: 10px; margin-top: 26px; flex-wrap: wrap; }
.detail-actions .right { display: flex; gap: 8px; flex-wrap: wrap; }
.kv { font-size: 14.5px; color: var(--ink-2); margin-top: 4px; overflow-wrap: anywhere; }
.review-go { width: 100%; margin-top: 20px; padding: 12px; }
.loading { display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--ink-2); padding: 40px 0; }
.spinner { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--line-strong); border-top-color: var(--accent); animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.result { margin-top: 22px; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px; }
.result h3 { font-size: 18px; margin: 0 0 8px; }
.result h4 { font-size: 15.5px; margin: 16px 0 6px; }
.result p, .result li { color: var(--ink-2); }
.gate { align-items: center; padding: 16px; }
.gate .sheet { border-radius: 22px; max-width: 380px; padding: 22px 20px 20px; transform: none; }
.gate .btn-primary { width: 100%; margin-top: 14px; padding: 11px; }
.gate-error { color: var(--danger); font-size: 14px; margin-top: 8px; min-height: 20px; }
.settings-row { display: flex; gap: 10px; margin-top: 8px; }
@media (max-width: 400px) {
  .brand { font-size: 20px; gap: 7px; }
  .brand svg { width: 26px; height: 26px; }
  .btn-quiet, .btn-review { padding: 7px 9px; font-size: 12.5px; }
  .icon-btn { width: 34px; height: 34px; }
  .cat-btn { font-size: 14.5px; }
  .cat-btn[aria-pressed="true"] { font-size: 15px; }
}
.trip-bar { margin-top: 14px; display: flex; flex-direction: column; gap: 10px; }
.trip-switch { display: flex; gap: 8px; overflow-x: auto; padding: 2px; scrollbar-width: none; }
.trip-switch::-webkit-scrollbar { display: none; }
.trip-chip { flex: 0 0 auto; border-radius: 999px; padding: 7px 13px; font-size: 14px; font-weight: 600; color: var(--expense); background: var(--expense-bg); }
.trip-chip[aria-pressed="true"] { background: var(--expense); color: #fff; box-shadow: var(--sh-sel); }
.trip-chip.add { display: inline-flex; align-items: center; gap: 6px; color: var(--expense); background: #fff; border: 1px solid var(--line-strong); padding: 7px 12px; }
.trip-chip.add svg { width: 16px; height: 16px; flex: 0 0 auto; }
.trip-modes { display: flex; gap: 8px; }
.trip-mode { border-radius: 999px; padding: 6px 14px; font-size: 14px; font-weight: 650; color: #8A6A52; background: transparent; }
.trip-mode[aria-pressed="true"] { background: #fff; color: var(--expense); box-shadow: var(--sh-raise); }
.trip-card { background: var(--card); border: 1px solid rgba(236,232,225,.9); border-radius: var(--radius); padding: 14px 15px 12px; box-shadow: var(--sh-card); --payer: var(--expense); }
.trip-card.payer-tone-0 { --payer: #C2623A; }
.trip-card.payer-tone-1 { --payer: #8A4B28; }
.trip-card.payer-tone-2 { --payer: #B07A45; }
.trip-card.payer-tone-3 { --payer: #6E4630; }
.trip-card.payer-tone-4 { --payer: #C99262; }
.trip-card[class*="payer-tone-"] { border-left: 4px solid var(--payer); }
.trip-card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.trip-amt { font-size: 22px; font-weight: 750; color: var(--payer, var(--expense)); letter-spacing: -.02em; }
.trip-cat { font-size: 13px; font-weight: 650; color: var(--expense); background: var(--expense-bg); border-radius: 7px; padding: 2px 7px; }
.trip-merchant { margin-top: 4px; font-size: 16.5px; font-weight: 650; }
.trip-time { margin-top: 2px; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.trip-payer { margin-top: 6px; font-size: 13.5px; color: var(--ink-2); display: flex; align-items: center; gap: 7px; }
.payer-mark { width: 22px; height: 22px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 750; color: #fff; background: var(--payer, var(--expense)); }
.trip-parts { margin-top: 4px; font-size: 13px; color: var(--ink-2); }
.avatars { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.avatar { width: 40px; height: 40px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #8A6A52; background: #F4EBE3; border: 2px solid transparent; }
.avatar.on { color: #fff; background: var(--expense); box-shadow: var(--sh-raise); }
.avatar.payer { outline: 2px solid var(--payer, #E2C2A8); outline-offset: 1px; }
.settle-block { background: var(--card); border-radius: var(--radius); padding: 14px 15px; box-shadow: var(--sh-card); }
.settle-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.settle-row:last-child { border-bottom: 0; }
.settle-name { display: flex; align-items: center; gap: 10px; font-weight: 650; }
.settle-net { font-weight: 750; font-variant-numeric: tabular-nums; }
.settle-net.pos { color: #6B4A32; }
.settle-net.neg { color: var(--expense); }
.transfer { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 16px; }
.transfer:last-child { border-bottom: 0; }
.transfer b { font-weight: 750; color: var(--expense); }
.member-row { display: flex; gap: 8px; margin-top: 8px; }
.member-row .input { flex: 1; }
.cal { background: var(--card); border-radius: var(--radius); padding: 12px 12px 10px; box-shadow: var(--sh-card); }
.cal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.cal-title { font-size: 16px; font-weight: 750; }
.cal-nav { width: 34px; height: 34px; border-radius: 999px; background: var(--expense-bg); color: var(--expense); font-size: 20px; line-height: 1; }
.cal-week, .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-week span { text-align: center; font-size: 12px; color: var(--muted); padding: 4px 0; }
.cal-day { min-height: 46px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; color: var(--ink); }
.cal-day.mute { color: #C8C2B8; }
.cal-day.has { background: var(--expense-bg); color: var(--expense); font-weight: 700; }
.cal-day[aria-pressed="true"] { background: var(--expense); color: #fff; box-shadow: var(--sh-sel); }
.cal-num { font-size: 14px; font-weight: 700; line-height: 1.1; }
.cal-sum { font-size: 10px; font-weight: 650; letter-spacing: -.02em; }
.cal-day-list { margin-top: 10px; display: flex; flex-direction: column; gap: 10px; }
.cal-day-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 4px 4px 0; }
.cal-day-head span { font-size: 15px; font-weight: 700; color: var(--ink); }
.cal-day-head b { font-size: 18px; font-weight: 750; color: var(--expense); font-variant-numeric: tabular-nums; }
.expense-card { display: flex; flex-direction: column; gap: 6px; }
.expense-amt, .cal-item-amt, .trip-amt { font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
.expense-amt { font-size: 22px; font-weight: 750; color: var(--expense); line-height: 1.15; }
.expense-name { font-size: 16.5px; font-weight: 650; overflow-wrap: anywhere; word-break: break-word; }
.cal-item { background: var(--card); border: 1px solid rgba(236,232,225,.9); border-radius: var(--radius); padding: 13px 15px; box-shadow: var(--sh-card); cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
.cal-item-amt { font-size: 22px; font-weight: 750; color: var(--expense); line-height: 1.15; }
.cal-item-name { font-size: 16.5px; font-weight: 650; overflow-wrap: anywhere; }
.cal-item-time { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.cal-page-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 4px 0 12px; }
.cal-page-title { font-size: 18px; font-weight: 750; }
.btn-cal { background: var(--expense); color: #fff; }
body[data-page="calendar"] .composer,
body[data-page="calendar"] .filters { display: none; }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 2s; }
  .toast, .overlay, .sheet { transition: none; }
}
</style>
</head>
<body>
<div class="toasts" id="toasts" aria-live="polite"></div>
<main class="app">
  <header class="top">
    <div class="brand">
      <svg viewBox="0 0 64 64" aria-hidden="true"><rect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/><circle cx='38' cy='32' r='2.6' fill='#FAF9F6'/><path d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/></svg>
      <span>敲敲</span>
    </div>
    <div class="top-actions">
      <button class="btn-quiet" id="btnLedgerCal" type="button">记账日历</button>
      <button class="btn-review" id="btnReview" type="button">AI 复盘</button>
      <button class="icon-btn" id="btnSettings" type="button" aria-label="访问口令设置">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
      </button>
    </div>
  </header>
  <section class="composer">
    <textarea id="input" rows="2" placeholder="粘贴文字或写点随想…" aria-label="输入要归档的内容"></textarea>
    <div class="composer-row"><button class="btn-primary" id="btnSend" type="button">归档</button></div>
  </section>
  <section class="filters">
    <div class="search">
      <svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input id="search" type="search" placeholder="搜索" aria-label="搜索" autocomplete="off" enterkeyhint="search">
      <button class="s-clear" id="searchClear" type="button" aria-label="清除搜索" hidden>×</button>
    </div>
    <div class="nav-l1" id="catPills" role="group" aria-label="分类筛选">
      <button class="cat-btn" type="button" data-cat="all" aria-pressed="true">全部</button>
      <button class="cat-btn" type="button" data-cat="expense" aria-pressed="false">记账</button>
      <button class="cat-btn" type="button" data-cat="article" aria-pressed="false">收藏</button>
    </div>
    <div class="nav-tree" id="subTree" hidden>
      <div class="nav-l2" id="subPills" role="group" aria-label="二级分类"></div>
    </div>
    <div class="nav-status" id="statusPills" role="group" aria-label="状态筛选">
      <button class="status-btn" type="button" data-status="all" aria-pressed="true">全部状态</button>
      <button class="status-btn" type="button" data-status="open" aria-pressed="false">未完成</button>
      <button class="status-btn" type="button" data-status="done" aria-pressed="false">已完成</button>
    </div>
    <div class="trip-bar" id="tripBar" hidden>
      <div class="trip-switch" id="tripSwitch" role="group" aria-label="旅行项目"></div>
      <div class="trip-modes" id="tripModes" role="group" aria-label="旅行视图">
        <button class="trip-mode" type="button" data-trip-mode="flow" aria-pressed="true">流水</button>
        <button class="trip-mode" type="button" data-trip-mode="calendar" aria-pressed="false">日历</button>
        <button class="trip-mode" type="button" data-trip-mode="settle" aria-pressed="false">结算</button>
      </div>
    </div>
  </section>
  <section class="list" id="list" aria-live="polite"></section>
  <section class="list" id="tripPanel" hidden aria-live="polite"></section>
  <section id="ledgerCalPage" hidden aria-live="polite">
    <div class="cal-page-bar">
      <button class="btn-quiet" id="btnCalBack" type="button">返回</button>
      <div class="cal-page-title">记账日历</div>
      <span style="width:64px"></span>
    </div>
    <div id="ledgerCalBody"></div>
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
      <button class="btn-primary review-go" id="btnRunReview" type="button">开始复盘</button>
    </div>
    <div id="reviewResult"></div>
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
  </div>
</div>

<div class="overlay gate" id="gate" hidden>
  <form class="sheet" id="gateForm" role="dialog" aria-modal="true" aria-labelledby="gateTitle">
    <div class="sheet-title" id="gateTitle">访问口令</div>
    <input class="input" id="gateInput" type="password" autocomplete="current-password" aria-label="访问口令">
    <div class="gate-error" id="gateError"></div>
    <button class="btn-primary" type="submit" id="gateSubmit">进入</button>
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
  var state = { token: "", page: "list", category: "all", subcategory: "all", status: "all", tag: "", q: "", items: [], pendingAuto: null, projects: [], activeProjectId: "", tripMode: "flow", board: null, calYear: 0, calMonth: 0, calDay: "", pCalYear: 0, pCalMonth: 0, pCalDay: "" };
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
  function toast(msg, type, ms) {
    var el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " error" : "");
    el.textContent = msg;
    $("toasts").appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { el.remove(); }, 260); }, ms || 2400);
  }
  function api(path, options) {
    options = options || {};
    var headers = { "Authorization": "Bearer " + state.token };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.headers) Object.keys(options.headers).forEach(function (k) { headers[k] = options.headers[k]; });
    return fetch(path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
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
    }, function () { throw new Error("网络连接失败，请稍后重试"); });
  }
  function getSavedToken() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function saveToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function showGate(msg) { $("gateError").textContent = msg || ""; openOverlay("gate"); setTimeout(function () { $("gateInput").focus(); }, 80); }
  function hideGate() { $("gateError").textContent = ""; $("gateInput").value = ""; closeOverlay("gate"); }
  $("gateForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var t = $("gateInput").value.trim();
    if (!t) { $("gateError").textContent = "请输入访问口令"; return; }
    var btn = $("gateSubmit"); btn.disabled = true;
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
  function openOverlay(id) {
    var o = $(id); o.hidden = false;
    requestAnimationFrame(function () { o.classList.add("show"); });
    document.body.style.overflow = "hidden";
  }
  function closeOverlay(id) {
    var o = $(id); o.classList.remove("show");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () { o.hidden = true; }, reduce ? 0 : 200);
    var anyOpen = ["detailOverlay", "reviewOverlay", "settingsOverlay", "gate", "tripOverlay"].some(function (x) { return x !== id && !$(x).hidden; });
    if (!anyOpen) document.body.style.overflow = "";
  }
  document.addEventListener("click", function (ev) {
    var c = ev.target.closest("[data-close]");
    if (c) { closeOverlay(c.getAttribute("data-close")); return; }
    if (ev.target.classList && ev.target.classList.contains("overlay") && ev.target.id !== "gate") closeOverlay(ev.target.id);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    ["detailOverlay", "reviewOverlay", "settingsOverlay", "tripOverlay"].forEach(function (id) { if (!$(id).hidden) closeOverlay(id); });
  });
  function queryString() {
    var p = new URLSearchParams();
    if (state.page === "calendar") p.set("category", "expense");
    else if (state.category !== "all") p.set("category", state.category);
    if (state.page !== "calendar") {
      if (state.subcategory !== "all") p.set("subcategory", state.subcategory);
      if (state.status !== "all") p.set("status", state.status);
    }
    if (state.tag) p.set("tag", state.tag);
    else if (state.q) p.set("q", state.q);
    return p.toString();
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
  function loadItems() {
    if (!state.token) return Promise.resolve();
    return api("/api/items?" + queryString()).then(function (data) {
      state.items = data.items || [];
      return loadTrips();
    }).then(function () { render(); }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }
  function cardHtml(item) {
    var pending = item.parse_status && item.parse_status !== "parsed";
    var time = esc(fmtTime((item.data && item.data.occurred_at) || item.due_at || item.created_at));
    if (item.category === "expense") {
      var d = item.data || {};
      var sub = item.subcategory || d.subcategory || "";
      var name = d.merchant || "未命名商户";
      return '<article class="card expense-card" data-id="' + esc(item.id) + '"><div class="expense-amt">' + money(d.amount) + "</div>" +
        '<div class="expense-name">' + esc(name) + (sub ? " · " + esc(sub) : "") + "</div>" +
        '<div class="card-head"><div class="meta">' +
        '<span class="badge expense">记账</span>' +
        (pending ? '<span class="badge warn">待解析</span>' : "") +
        (item.status === "done" ? '<span class="badge">已完成</span>' : "") +
        '</div><span class="time">' + time + "</span></div></article>";
    }
    return '<article class="card" data-id="' + esc(item.id) + '"><div class="card-head"><div class="meta">' +
      '<span class="badge ' + item.category + '">' + esc(BOOK[item.category] || item.category) + "</span>" +
      (pending ? '<span class="badge warn">待解析</span>' : "") +
      (item.status === "done" ? '<span class="badge">已完成</span>' : "") +
      '</div><span class="time">' + time + "</span></div>" +
      '<div class="title">' + esc(item.title || item.raw_text || "") + "</div></article>";
  }
  function applyHomeTheme() {
    document.body.setAttribute("data-page", state.page || "list");
    document.body.setAttribute("data-cat", state.page === "calendar" ? "calendar" : (state.category || "all"));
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
    var box = $("subPills");
    applyHomeTheme();
    if (state.page === "calendar" || state.category === "all") { tree.hidden = true; box.innerHTML = ""; return; }
    var list = (SUBS[state.category] || []).slice();
    if (state.subcategory !== "all" && list.indexOf(state.subcategory) < 0) list.push(state.subcategory);
    tree.hidden = false;
    box.innerHTML = '<button class="sub-btn" type="button" data-sub="all" aria-pressed="' + (state.subcategory === "all" ? "true" : "false") + '">全部</button>' +
      list.map(function (s) {
        return '<button class="sub-btn" type="button" data-sub="' + esc(s) + '" aria-pressed="' + (state.subcategory === s ? "true" : "false") + '">' + esc(s) + "</button>";
      }).join("");
    requestAnimationFrame(placeConnector);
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
    Array.prototype.forEach.call($("tripModes").children, function (b) {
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
      var m = raw.match(/T(\d{2}):(\d{2})/);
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
      var m = raw.match(/^(\d{4}-\d{2}-\d{2})/);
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
    return '<article class="trip-card payer-tone-' + tone + '" data-exp-card="' + esc(exp.id) + '" data-payer="' + esc(exp.payer_id || "") + '"><div class="trip-card-top"><div class="trip-amt">' + moneyCents(exp.amount_cents) + '</div><span class="trip-cat">' + esc(exp.category || "其他") + "</span></div>" +
      '<div class="trip-merchant">' + esc(exp.merchant || "未命名") + "</div>" +
      (showTime && when ? '<div class="trip-time">' + esc(shanghaiHm(when)) + "</div>" : "") +
      '<div class="trip-payer"><span class="payer-mark">' + esc(initialOf(payerName)) + "</span><span>" + esc(payerName) + " 付</span></div>" +
      (parts.length ? '<div class="trip-parts">' + esc(parts.join("、")) + "</div>" : "") +
      '<div class="avatars">' + members.map(function (m) { return avatarBtn(m, !!selected[m.id], m.id === exp.payer_id, exp.id); }).join("") + "</div></article>";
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
    if (state.calDay) html += '<div class="cal-day-head"><span>' + esc(dayLabel(state.calDay)) + "</span><b>" + moneyCents(dayTotal) + "</b></div>";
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
    if (state.pCalDay) html += '<div class="cal-day-head"><span>' + esc(dayLabel(state.pCalDay)) + "</span><b>" + moneyCents(dayRow.total_cents) + "</b></div>";
    html += dayItems.map(function (item) {
      var d = item.data || {};
      return '<article class="cal-item" data-id="' + esc(item.id) + '"><div class="cal-item-amt">' + moneyCents(personalCents(item)) + '</div><div class="cal-item-name">' + esc(d.merchant || item.title || "") + '</div><div class="cal-item-time">' + esc(shanghaiHm(personalWhen(item))) + "</div></article>";
    }).join("");
    html += "</div>";
    return html;
  }
  function renderTripPanel() {
    var panel = $("tripPanel");
    var list = $("list");
    var tripOn = state.category === "expense" && state.activeProjectId && state.board;
    list.hidden = !!tripOn;
    panel.hidden = !tripOn;
    if (!tripOn) { panel.innerHTML = ""; return; }
    var board = state.board;
    var members = (board.project && board.project.members) || [];
    if (state.tripMode === "calendar") {
      panel.innerHTML = renderCalendar(board, members);
      return;
    }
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
  function render() {
    $("searchClear").hidden = !$("search").value;
    applyHomeTheme();
    $("btnLedgerCal").setAttribute("aria-pressed", state.page === "calendar" ? "true" : "false");
    if (state.page === "calendar") {
      $("list").hidden = true;
      $("tripPanel").hidden = true;
      $("tripPanel").innerHTML = "";
      $("ledgerCalPage").hidden = false;
      $("ledgerCalBody").innerHTML = renderPersonalCalendar(state.items);
      return;
    }
    $("ledgerCalPage").hidden = true;
    $("ledgerCalBody").innerHTML = "";
    $("statusPills").hidden = false;
    renderSubPills();
    renderTripSwitch();
    $("list").innerHTML = state.items.map(cardHtml).join("");
    renderTripPanel();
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
    Array.prototype.forEach.call($("catPills").children, function (p) { p.setAttribute("aria-pressed", p === b ? "true" : "false"); });
    loadItems();
  });
  $("subPills").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-sub]"); if (!b) return;
    state.subcategory = b.getAttribute("data-sub");
    loadItems();
  });
  $("statusPills").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-status]"); if (!b) return;
    state.status = b.getAttribute("data-status");
    Array.prototype.forEach.call($("statusPills").children, function (p) { p.setAttribute("aria-pressed", p === b ? "true" : "false"); });
    loadItems();
  });
  var searchTimer = null;
  $("search").addEventListener("input", function () {
    var v = $("search").value.trim();
    $("searchClear").hidden = !v;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (/^[#＃]/.test(v)) { state.tag = v.replace(/^[#＃]+/, ""); state.q = ""; }
      else { state.q = v; state.tag = ""; }
      loadItems();
    }, 260);
  });
  $("searchClear").addEventListener("click", function () { $("search").value = ""; state.q = ""; state.tag = ""; loadItems(); });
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
    var card = ev.target.closest(".card");
    if (card) openDetail(card.getAttribute("data-id"));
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
      api("/api/trip-expenses/" + encodeURIComponent(expId), { method: "PATCH", body: { participant_ids: ids } }).then(function (res) {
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
    var members = $("tripMembers").value.split(/[,，、+\s]+/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (n) { return { name: n }; });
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
    var it = findItem(id);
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
  function renderDetail(item) {
    detailId = item.id;
    detailItem = item;
    applyDetailTheme(item.category);
    var d = item.data || {};
    var subs = (SUBS[item.category] || []).slice();
    if (item.subcategory && subs.indexOf(item.subcategory) < 0) subs.push(item.subcategory);
    var dueVal = item.due_at ? String(item.due_at).slice(0, 16) : "";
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
    if (!detailId) return;
    if (!window.confirm("删除这条记录？")) return;
    api("/api/items/" + encodeURIComponent(detailId), { method: "DELETE" }).then(function () {
      closeOverlay("detailOverlay");
      return loadItems();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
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
    var btn = $("btnSend"); btn.disabled = true; btn.textContent = "归档中…";
    var key = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
    return api("/api/ingest", { method: "POST", body: { text: text, source: source || "web" }, headers: { "Idempotency-Key": key } }).then(function (res) {
      if (source === "web") $("input").value = "";
      autoGrow();
      toast(res.notification || "已归档");
      if (state.page !== "calendar" && state.category !== "expense" && (res.item && res.item.category === "expense") && state.activeProjectId) {
        state.category = "expense";
        Array.prototype.forEach.call($("catPills").children, function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-cat") === "expense" ? "true" : "false"); });
      }
      return loadItems().then(function () { return true; });
    }).catch(function (e) {
      if (e.status === 401) state.pendingAuto = { text: text, source: source };
      else toast(e.message, "error", 3600);
      return false;
    }).then(function (ok) {
      sending = false; btn.disabled = false; btn.textContent = "归档";
      return ok;
    });
  }
  function autoGrow() {
    var t = $("input"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 220) + "px";
  }
  $("input").addEventListener("input", autoGrow);
  $("detailBody").addEventListener("input", function (ev) {
    if (ev.target && (ev.target.id === "dTitle" || ev.target.id === "dRaw" || ev.target.id === "dPolished")) growField(ev.target);
  });
  window.addEventListener("resize", placeConnector);
  $("btnSend").addEventListener("click", function () { ingest($("input").value, "web"); });
  $("input").addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") { ev.preventDefault(); ingest($("input").value, "web"); }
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
    var p = loadItems();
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
  $("btnRunReview").addEventListener("click", function () {
    var btn = $("btnRunReview"); btn.disabled = true;
    $("reviewResult").innerHTML = '<div class="loading"><span class="spinner"></span></div>';
    api("/api/review", { method: "POST", body: { range: state.review.range, category: state.review.category, tag: "" } }).then(function (data) {
      var r = data.result || {};
      var html = '<div class="result"><h3>' + esc(r.title || "复盘") + "</h3>";
      if (r.overview) html += "<p>" + esc(r.overview) + "</p>";
      html += listBlock("重点", r.highlights || r.insights || r.key_takeaways);
      html += listBlock("建议", r.suggestions || r.settlement_advice);
      if (r.quiz) r.quiz.forEach(function (q, i) { html += "<p>" + (i + 1) + ". " + esc(q.question) + "</p>"; });
      html += "</div>";
      $("reviewResult").innerHTML = html;
    }).catch(function (e) {
      $("reviewResult").innerHTML = e.status === 401 ? "" : '<div class="result"><p>' + esc(e.message) + "</p></div>";
    }).then(function () { btn.disabled = false; });
  });
  detectAuto();
  state.token = getSavedToken();
  applyHomeTheme();
  render();
  if (!state.token) showGate("");
  else api("/api/auth").then(afterAuth).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
})();
</script>
</body>
</html>
`;
