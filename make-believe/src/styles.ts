// The page's styles: a parlour game night, with index cards and rubber stamps. Every colour is a
// Kunobi theme token; fills are mixed toward the text colour so the words on them read in light and dark.

export const CSS = `
.mb-root {
  --ink: hsl(var(--foreground));
  --soft: hsl(var(--muted-foreground));
  --paper: hsl(var(--card));
  --bg: hsl(var(--background));
  --glass: hsl(var(--foreground) / 0.06);
  --glass-2: hsl(var(--foreground) / 0.11);
  --line: hsl(var(--foreground) / 0.13);
  --shadow: hsl(var(--foreground) / 0.16);
  --brand: color-mix(in oklch, hsl(var(--chart-5)) 80%, hsl(var(--foreground)));
  --fake: color-mix(in oklch, hsl(var(--destructive)) 88%, hsl(var(--foreground)));
  --true: color-mix(in oklch, hsl(var(--success)) 80%, hsl(var(--foreground)));
  --display: 'Young Serif', Georgia, serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--ink);
}
.mb-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.mb-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 60cqw, 720px);
  display: flex; flex-direction: column; gap: 16px; padding: clamp(16px, 2.6cqw, 32px); box-sizing: border-box;
  background:
    radial-gradient(80% 60% at 0% 0%, hsl(var(--chart-5) / 0.22), transparent 60%),
    radial-gradient(70% 60% at 100% 100%, hsl(var(--chart-3) / 0.18), transparent 60%),
    var(--paper);
  border: 1px solid var(--line); box-shadow: 0 24px 60px var(--shadow);
}
.mb-stage::before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .5; background-image: repeating-linear-gradient(0deg, transparent 0 31px, hsl(var(--foreground) / 0.05) 31px 32px); }
.mb-stage.phone { min-height: 0; }
.mb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.mb-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.mb-top-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.mb-chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; background: var(--glass); border: 1px solid var(--line); font-weight: 700; font-size: 14px; }
.mb-chip.brand { font: 400 16px var(--display); color: var(--brand); }
.mb-count { font-size: 14px; font-weight: 700; color: var(--soft); }
.mb-icon { all: unset; cursor: pointer; height: 36px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--glass); border: 1px solid var(--line); font-size: 13px; font-weight: 600; }
.mb-icon.on { color: var(--brand); }
@container (max-width: 560px) { .mb-label-sm { display: none; } }

.mb-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--brand); color: var(--bg); font: 700 17px Figtree, sans-serif; box-shadow: 0 5px 0 color-mix(in oklab, var(--brand) 60%, hsl(var(--foreground))); transition: transform .12s; }
.mb-btn:hover { transform: translateY(-2px); }
.mb-btn:active { transform: translateY(3px); box-shadow: none; }
.mb-btn:disabled { opacity: .45; cursor: default; transform: none; }
.mb-btn.big { font-size: 19px; padding: 14px 28px; }
.mb-btn.ghost { background: var(--glass); color: var(--ink); border: 1px solid var(--line); box-shadow: none; font-size: 15px; }
.mb-btn:focus-visible, .mb-icon:focus-visible, .mb-x:focus-visible, .mb-choice:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }
.mb-field { display: flex; gap: 8px; width: 100%; max-width: 420px; }
.mb-field input, .mb-textarea { flex: 1; min-width: 0; box-sizing: border-box; padding: 13px 16px; border-radius: 14px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: 600 17px Figtree, sans-serif; }
.mb-textarea { width: 100%; resize: vertical; font-size: 19px; line-height: 1.35; }
.mb-field input:focus, .mb-textarea:focus { outline: none; border-color: var(--brand); }
.mb-field.small input { padding: 9px 12px; font-size: 14px; }
.mb-status { margin: 0; color: var(--soft); font-weight: 600; }
.mb-status.bad { color: var(--fake); }
.mb-status:empty { display: none; }
.mb-empty { color: var(--soft); font-style: italic; }
.mb-kicker { text-transform: uppercase; letter-spacing: .12em; font-weight: 800; font-size: 13px; color: var(--soft); }
.mb-avatar { flex: none; display: inline-grid; place-items: center; border-radius: 999px; background: color-mix(in oklch, var(--c) 80%, hsl(var(--foreground))); color: var(--bg); font-weight: 800; line-height: 1; }
.mb-pill { display: inline-grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 99px; background: var(--brand); color: var(--bg); font: 800 16px Figtree, sans-serif; margin-left: 10px; }
.mb-foot { display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; margin-top: auto; }
.mb-sub { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }

.mb-lobby { flex: 1; display: grid; grid-template-columns: 1.1fr 1fr; gap: 18px; }
@container (max-width: 820px) { .mb-lobby { grid-template-columns: 1fr; } }
.mb-join, .mb-panel { display: flex; flex-direction: column; gap: 12px; padding: clamp(18px, 3cqw, 32px); border-radius: 22px; border: 1px solid var(--line); }
.mb-join { justify-content: center; background: var(--glass); }
.mb-panel { background: var(--paper); }
.mb-panel h2 { margin: 0; display: flex; align-items: center; font: 400 24px var(--display); }
.mb-link { font: 800 clamp(22px, 3.4cqw, 38px)/1.1 Figtree, sans-serif; color: var(--brand); word-break: break-all; }
.mb-link.soft { font-size: clamp(18px, 2.2cqw, 24px); color: var(--ink); word-break: normal; }
.mb-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.mb-qr svg { width: clamp(110px, 16cqw, 180px); height: auto; border-radius: 12px; }
.mb-qr-bg { fill: var(--bg); }
.mb-qr-dots { fill: var(--ink); }
.mb-qr figcaption { font-weight: 600; color: var(--soft); }
.mb-title { margin: 14px 0 0; font: 400 clamp(40px, 7cqw, 84px)/1 var(--display); letter-spacing: -.01em; animation: mb-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
.mb-people { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; }
.mb-panel .mb-people { flex: 1; min-height: 110px; }
.mb-person { display: inline-flex; align-items: center; gap: 7px; padding: 7px 13px; border-radius: 12px; background: color-mix(in oklab, var(--c) 14%, transparent); border: 2px dashed color-mix(in oklab, var(--c) 55%, transparent); font-weight: 700; font-size: 17px; animation: mb-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.mb-person.done { border-style: solid; background: color-mix(in oklab, var(--c) 26%, transparent); }
.mb-person.me { outline: 3px solid var(--brand); outline-offset: 2px; }
.mb-person.pop { animation-duration: .5s; }
.mb-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 99px; color: var(--soft); font-size: 18px; }
.mb-x:hover { background: var(--glass-2); color: var(--fake); }
.mb-go { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }

/* The round */
.mb-play { flex: 1; display: flex; flex-direction: column; gap: 16px; }
.mb-card { position: relative; align-self: center; width: min(760px, 100%); box-sizing: border-box; padding: clamp(18px, 3cqw, 34px); border-radius: 6px 6px 20px 20px; background: var(--bg); border: 1px solid var(--line); border-top: 10px solid var(--brand); box-shadow: 0 14px 34px var(--shadow); text-align: center; transform: rotate(-.6deg); animation: mb-deal .55s cubic-bezier(.2,1.3,.4,1) both; }
.mb-card.small { padding: 14px 20px; transform: none; }
.mb-kind { display: inline-block; padding: 3px 12px; border-radius: 99px; background: var(--glass-2); font-weight: 800; font-size: 13px; letter-spacing: .1em; text-transform: uppercase; color: var(--soft); }
.mb-term { margin: 10px 0 6px; font: 400 clamp(38px, 7cqw, 80px)/1.05 var(--display); color: var(--brand); overflow-wrap: anywhere; }
.mb-card.small .mb-term { font-size: clamp(26px, 4cqw, 40px); margin: 4px 0 2px; }
.mb-prompt { margin: 0; font: 600 clamp(19px, 2.6cqw, 28px)/1.3 Figtree, sans-serif; }
.mb-card.small .mb-prompt { font-size: 18px; }
.mb-hint { margin: 0; text-align: center; font-weight: 700; color: var(--soft); font-size: 18px; }
.mb-progress { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.mb-progress .mb-people { justify-content: center; }

.mb-options { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@container (max-width: 700px) { .mb-options { grid-template-columns: 1fr; } }
.mb-option, .mb-choice { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-radius: 16px; background: var(--bg); border: 2px solid var(--line); font: 600 clamp(17px, 2cqw, 22px)/1.3 Figtree, sans-serif; animation: mb-rise .45s cubic-bezier(.2,1.2,.4,1) both; }
.mb-letter { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--brand); color: var(--bg); font: 400 22px var(--display); }

/* The reveal */
.mb-reveal { flex: 1; display: grid; grid-template-columns: 1.6fr 1fr; gap: 18px; align-items: start; }
@container (max-width: 820px) { .mb-reveal { grid-template-columns: 1fr; } }
.mb-verdict { --tone: var(--fake); position: relative; display: flex; flex-direction: column; gap: 12px; padding: clamp(20px, 3cqw, 32px); border-radius: 20px; background: color-mix(in oklab, var(--tone) 9%, var(--bg)); border: 3px solid var(--tone); animation: mb-flip .6s cubic-bezier(.2,1.2,.4,1) both; }
.mb-verdict.true { --tone: var(--true); }
.mb-stamp { align-self: flex-start; padding: 6px 16px; border: 4px double var(--tone); border-radius: 8px; color: var(--tone); font: 400 clamp(22px, 3cqw, 32px) var(--display); letter-spacing: .14em; text-transform: uppercase; transform: rotate(-6deg); animation: mb-stamp .5s .25s cubic-bezier(.3,1.6,.5,1) both; }
.mb-verdict-text { margin: 0; font: 400 clamp(24px, 3.4cqw, 38px)/1.2 var(--display); }
.mb-by { margin: 0; font-weight: 800; font-size: 19px; }
.mb-fell { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-weight: 700; color: var(--soft); }
.mb-fell em { font-weight: 600; }
.mb-award { font-size: 20px; color: var(--tone); animation: mb-rise .4s 1s both; }
.mb-note { margin: 0; padding-top: 10px; border-top: 1px dashed var(--line); color: var(--soft); font-size: 16px; }
.mb-trail { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.mb-trail li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 10px 14px; border-radius: 12px; background: var(--glass); border: 1px solid var(--line); font-size: 15px; }
.mb-trail li b { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--fake); }
.mb-trail li em { margin-left: auto; color: var(--soft); font-style: normal; font-weight: 700; }
.mb-trail li.truth b { color: var(--true); }
.mb-trail li.now { border: 2px solid var(--brand); }
.mb-trail li.hidden { color: var(--soft); border-style: dashed; background: transparent; }

/* Scoreboard and final */
.mb-board, .mb-final { flex: 1; display: flex; flex-direction: column; gap: 12px; max-width: 760px; width: 100%; margin: 0 auto; text-align: center; }
.mb-board-title { margin: 6px 0 0; font: 400 clamp(32px, 5cqw, 56px) var(--display); animation: mb-pop .5s both; }
.mb-table { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; text-align: left; }
.mb-table li { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-radius: 16px; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 6px 18px var(--shadow); font-size: 20px; animation: mb-rise .5s cubic-bezier(.2,1.2,.4,1) both; }
.mb-table li.lead { border: 2px solid var(--brand); }
.mb-place { width: 28px; font: 400 22px var(--display); color: var(--soft); }
.mb-name { flex: 1; min-width: 0; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mb-move { font-weight: 800; font-size: 14px; color: var(--soft); }
.mb-gain { font-weight: 800; font-size: 15px; color: var(--true); }
.mb-score { min-width: 70px; text-align: right; font: 400 24px var(--display); font-variant-numeric: tabular-nums; }
.mb-winner { margin: 0 0 8px; font: 400 clamp(44px, 8cqw, 88px)/1 var(--display); color: var(--brand); animation: mb-pop .7s cubic-bezier(.2,1.6,.4,1) both; }

/* Phone */
.mb-phone { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.mb-label { margin: 0; font-weight: 800; font-size: 18px; }
.mb-choices { display: flex; flex-direction: column; gap: 10px; }
.mb-choice { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 12px 16px; border-radius: 16px; background: var(--bg); border: 2px solid var(--line); font: 600 18px/1.3 Figtree, sans-serif; cursor: pointer; }
.mb-choice span { flex: 1; }
.mb-choice em { flex: none; display: inline-flex; align-items: center; gap: 4px; font-style: normal; font-weight: 800; font-size: 14px; color: var(--soft); }
.mb-choice:disabled { cursor: default; opacity: .55; }
.mb-choice.chosen { opacity: 1; border: 3px solid var(--brand); }
.mb-choice.chosen em { color: var(--brand); }
.mb-pick { display: flex; }
.mb-pick .mb-choice { flex: 1; font-size: clamp(17px, 2cqw, 22px); }
.mb-pad { flex: 1 1 360px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.mb-pad .mb-textarea { flex: 1 1 260px; width: auto; font-size: 17px; }
.mb-phone-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 28px 18px; border-radius: 22px; animation: mb-pop .45s cubic-bezier(.2,1.4,.4,1) both; }
.mb-phone-card h1 { margin: 0; font: 400 clamp(28px, 7cqw, 42px)/1.15 var(--display); }
.mb-phone-card p { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.mb-phone-card .mb-quote { color: var(--ink); font: 400 22px/1.3 var(--display); }
.mb-phone-card.result.good { background: color-mix(in oklab, var(--true) 16%, transparent); }
.mb-phone-card.result.bad { background: color-mix(in oklab, var(--fake) 12%, transparent); }
.mb-big { font: 400 clamp(40px, 12cqw, 60px) var(--display); }

.mb-notes { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
.mb-note { margin: 0; color: var(--soft); font-size: 14px; line-height: 1.55; }
.mb-note b { color: var(--ink); }

@keyframes mb-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes mb-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
@keyframes mb-deal { from { opacity: 0; transform: translateY(-30px) rotate(-6deg); } }
@keyframes mb-flip { from { opacity: 0; transform: perspective(900px) rotateX(70deg); } to { opacity: 1; transform: none; } }
@keyframes mb-stamp { from { opacity: 0; transform: scale(2.4) rotate(-6deg); } to { opacity: 1; transform: rotate(-6deg); } }
@media (prefers-reduced-motion: reduce) {
  .mb-root *, .mb-root *::before, .mb-root *::after { animation-duration: .01ms !important; animation-delay: 0s !important; transition: none !important; }
}
`
