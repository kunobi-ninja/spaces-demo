// The page's styles. Every colour is a Kunobi theme token, so the game follows light and dark mode.
// Filled shapes mix their colour toward the text colour (darker in a light theme, lighter in a dark
// one) and carry the page background as ink, so what is written on them stays readable in both.

export const CSS = `
.ce-root {
  --ink: hsl(var(--foreground));
  --soft: hsl(var(--muted-foreground));
  --paper: hsl(var(--card));
  --bg: hsl(var(--background));
  --glass: hsl(var(--foreground) / 0.06);
  --glass-2: hsl(var(--foreground) / 0.11);
  --line: hsl(var(--foreground) / 0.13);
  --shadow: hsl(var(--foreground) / 0.15);
  --brand: color-mix(in oklch, hsl(var(--chart-3)) 80%, hsl(var(--foreground)));
  --truth: color-mix(in oklch, hsl(var(--chart-1)) 82%, hsl(var(--foreground)));
  --good: hsl(var(--success));
  --bad: hsl(var(--destructive));
  --display: Fredoka, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--ink);
}
.ce-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.ce-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 60cqw, 720px);
  display: flex; flex-direction: column; gap: 16px; padding: clamp(16px, 2.6cqw, 32px); box-sizing: border-box;
  background:
    linear-gradient(180deg, transparent 62%, hsl(var(--chart-3) / 0.10)),
    radial-gradient(70% 60% at 100% 0%, hsl(var(--chart-1) / 0.16), transparent 60%),
    radial-gradient(70% 60% at 0% 100%, hsl(var(--chart-5) / 0.18), transparent 60%),
    var(--paper);
  border: 1px solid var(--line); box-shadow: 0 24px 60px var(--shadow);
}
.ce-stage::before {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .6;
  background-image: linear-gradient(90deg, hsl(var(--foreground) / 0.05) 1px, transparent 1px);
  background-size: 48px 100%;
}
.ce-stage.phone { min-height: 0; max-width: 520px; margin: 0 auto; width: 100%; }
.ce-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; margin: 0; padding: 0; }

/* Header */
.ce-top { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding-right: 120px; min-height: 38px; }
.ce-brand { display: inline-flex; align-items: center; gap: 8px; font: 600 18px var(--display); color: var(--brand); }
.ce-count { font-weight: 700; font-size: 14px; color: var(--soft); padding: 6px 12px; border-radius: 99px; background: var(--glass); border: 1px solid var(--line); }
.ce-me-chip { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; }
.ce-sound { all: unset; position: absolute; top: clamp(16px, 2.6cqw, 32px); right: clamp(16px, 2.6cqw, 32px); cursor: pointer; height: 38px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--glass); border: 1px solid var(--line); font-size: 13px; font-weight: 700; z-index: 2; }
.ce-sound:hover { background: var(--glass-2); }
.ce-sound.on { color: var(--brand); }
@container (max-width: 560px) { .ce-sound span { display: none; } .ce-top { padding-right: 52px; } }

/* Buttons and fields */
.ce-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--brand); color: var(--bg); font: 600 18px var(--display); box-shadow: 0 5px 0 color-mix(in oklab, var(--brand) 60%, hsl(var(--foreground))); transition: transform .12s, box-shadow .12s; }
.ce-btn:hover { transform: translateY(-2px); }
.ce-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 color-mix(in oklab, var(--brand) 60%, hsl(var(--foreground))); }
.ce-btn:disabled { opacity: .45; cursor: default; transform: none; }
.ce-btn.big { min-height: 64px; font-size: 22px; width: 100%; }
.ce-btn.ghost { background: var(--glass); color: var(--ink); border: 1px solid var(--line); box-shadow: none; font-size: 15px; min-height: 40px; padding: 8px 16px; }
.ce-btn:focus-visible, .ce-sound:focus-visible, .ce-x:focus-visible, .ce-step-btn:focus-visible, .ce-slider:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }
.ce-field { display: flex; gap: 8px; width: 100%; max-width: 420px; }
.ce-field input, .ce-typed { flex: 1; min-width: 0; box-sizing: border-box; padding: 12px 16px; border-radius: 14px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: 600 17px Figtree, sans-serif; }
.ce-field input:focus, .ce-typed:focus { outline: none; border-color: var(--brand); }
.ce-field.small input { padding: 8px 12px; font-size: 14px; }
.ce-status { margin: 0; color: var(--soft); font-weight: 600; }
.ce-status.bad { color: var(--bad); }
.ce-empty { color: var(--soft); font-style: italic; margin: 0; }
.ce-kicker { text-transform: uppercase; letter-spacing: .12em; font-weight: 800; font-size: 12px; color: var(--soft); }
.ce-foot { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin-top: auto; }
.ce-foot.center { justify-content: center; }
.ce-avatar { flex: none; display: inline-grid; place-items: center; border-radius: 999px; background: color-mix(in oklch, var(--c) 82%, hsl(var(--foreground))); color: var(--bg); font-family: var(--display); font-weight: 600; line-height: 1; box-shadow: 0 0 0 3px var(--paper), 0 4px 10px var(--shadow); }
.ce-pill { display: inline-grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 99px; background: var(--brand); color: var(--bg); font: 600 16px var(--display); margin-left: 10px; }

/* Lobby */
.ce-lobby { flex: 1; display: grid; grid-template-columns: 1.15fr 1fr; gap: 18px; }
@container (max-width: 820px) { .ce-lobby { grid-template-columns: 1fr; } }
.ce-join { display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: clamp(18px, 3cqw, 34px); border-radius: 22px; background: var(--glass); border: 1px solid var(--line); }
.ce-link { font: 600 clamp(22px, 3.4cqw, 38px)/1.1 var(--display); color: var(--brand); word-break: break-all; }
.ce-link.soft { font-size: clamp(18px, 2.4cqw, 26px); color: var(--ink); word-break: normal; }
.ce-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.ce-qr svg { width: clamp(110px, 15cqw, 170px); height: auto; border-radius: 12px; }
.ce-qr .bg { fill: var(--bg); }
.ce-qr .dots { fill: var(--ink); }
.ce-qr figcaption { font-weight: 600; color: var(--soft); }
.ce-title { margin: 14px 0 0; font: 700 clamp(40px, 7cqw, 84px)/.95 var(--display); letter-spacing: -.02em; animation: ce-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
.ce-sub { margin: 0; color: var(--soft); font-weight: 600; font-size: 18px; }
.ce-how { margin: 4px 0 0; padding-left: 22px; display: grid; gap: 4px; font-size: 16px; }
.ce-how li::marker { font-family: var(--display); color: var(--brand); font-weight: 700; }
.ce-panel { display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.4cqw, 26px); border-radius: 22px; background: var(--paper); border: 1px solid var(--line); }
.ce-panel h2 { margin: 0; display: flex; align-items: center; font: 600 22px var(--display); }
.ce-people { flex: 1; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; min-height: 120px; }
.ce-person { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px 5px 5px; border-radius: 99px; background: color-mix(in oklab, var(--c) 16%, transparent); border: 2px solid color-mix(in oklab, var(--c) 50%, transparent); font-weight: 800; font-size: 16px; animation: ce-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.ce-person.me { outline: 3px solid var(--brand); outline-offset: 2px; }
.ce-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 99px; color: var(--soft); }
.ce-x:hover { background: var(--glass-2); color: var(--bad); }
.ce-panel .ce-foot { justify-content: space-between; }

/* Question and reveal */
.ce-play { flex: 1; display: flex; flex-direction: column; gap: 16px; }
.ce-question { text-align: center; animation: ce-pop .45s cubic-bezier(.2,1.3,.4,1) both; }
.ce-question h2 { margin: 0 auto; max-width: 900px; font: 600 clamp(26px, 3.8cqw, 46px)/1.12 var(--display); text-wrap: balance; }
.ce-question p { margin: 8px 0 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.ce-waiting { display: flex; align-items: center; justify-content: center; gap: 24px; flex-wrap: wrap; }
.ce-locked { display: flex; flex-direction: column; gap: 8px; }
.ce-locked b { font: 600 20px var(--display); }
.ce-locked-row { display: flex; flex-wrap: wrap; gap: 6px; max-width: 600px; }
.ce-locked-one { opacity: .3; filter: grayscale(1); transition: opacity .3s, filter .3s, transform .3s; }
.ce-locked-one.in { opacity: 1; filter: none; animation: ce-bounce .5s cubic-bezier(.2,1.6,.4,1); }

.ce-line { position: relative; margin: 8px clamp(24px, 4cqw, 48px) 0; height: calc(var(--lanes) * 46px + 112px); }
.ce-dots { position: absolute; left: 0; right: 0; bottom: 64px; height: calc(var(--lanes) * 46px); }
.ce-dot { position: absolute; left: var(--x); bottom: calc(var(--row) * 46px); transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; z-index: 1; animation: ce-fall .7s cubic-bezier(.3,1.5,.5,1) var(--d) both; }
.ce-dot::after { content: ''; position: absolute; left: 50%; top: 100%; width: 2px; height: calc(var(--row) * 46px + 6px); background: color-mix(in oklab, var(--c) 60%, transparent); transform: translateX(-50%); }
.ce-dot-star { position: absolute; top: -8px; right: -10px; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 99px; background: var(--good); color: hsl(var(--success-foreground)); border: 2px solid var(--paper); opacity: 0; transform: scale(.3); }
.ce-line.revealed .ce-dot { animation: ce-fall .7s cubic-bezier(.3,1.5,.5,1) var(--d) both, ce-dim .4s ease var(--win) forwards; }
.ce-line.revealed .ce-dot.closest { z-index: 3; animation: ce-fall .7s cubic-bezier(.3,1.5,.5,1) var(--d) both, ce-win .6s cubic-bezier(.2,1.6,.4,1) var(--win) forwards; }
.ce-dot.closest .ce-avatar { box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--good); }
.ce-dot.closest .ce-dot-star { animation: ce-label .4s cubic-bezier(.2,1.6,.4,1) var(--win) forwards; }
.ce-axis { position: absolute; left: 0; right: 0; bottom: 52px; height: 8px; border-radius: 99px; background: linear-gradient(90deg, hsl(var(--chart-5) / .55), hsl(var(--chart-3) / .7), hsl(var(--chart-1) / .55)); }
.ce-tick { position: absolute; left: var(--x); top: 16px; transform: translateX(-50%); font-weight: 700; font-size: 14px; color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ce-tick::before { content: ''; position: absolute; left: 50%; top: -12px; width: 2px; height: 8px; background: var(--line); }
.ce-truth { position: absolute; left: var(--x); top: 0; bottom: 44px; width: 0; z-index: 2; animation: ce-drop .7s cubic-bezier(.3,1.4,.5,1) var(--d) both; }
.ce-truth i { position: absolute; left: -2px; width: 4px; top: 30px; opacity: .85; bottom: 0; border-radius: 4px; background: var(--truth); box-shadow: 0 0 0 3px color-mix(in oklab, var(--truth) 25%, transparent); }
.ce-truth i::after { content: ''; position: absolute; left: 50%; bottom: -8px; width: 16px; height: 16px; border-radius: 99px; transform: translateX(-50%); background: var(--truth); border: 3px solid var(--paper); }
.ce-truth-flag { position: absolute; top: 0; left: 0; transform: translateX(-50%); white-space: nowrap; padding: 4px 14px; border-radius: 10px; background: var(--truth); color: var(--bg); font: 600 18px var(--display); box-shadow: 0 6px 16px var(--shadow); }
.ce-median { position: absolute; left: var(--x); bottom: 0; transform: translateX(-50%); display: flex; align-items: center; gap: 4px; font-weight: 800; font-size: 13px; white-space: nowrap; color: var(--ink); padding: 2px 8px; border-radius: 99px; background: var(--glass-2); animation: ce-rise .5s ease var(--d) both; }
.ce-median b { font-size: 11px; }

.ce-after { display: grid; grid-template-columns: 1fr 1fr 1.4fr; gap: 12px; animation: ce-rise .5s ease var(--d) both; }
@container (max-width: 820px) { .ce-after { grid-template-columns: 1fr; } }
.ce-card { display: flex; flex-direction: column; gap: 4px; padding: 14px 18px; border-radius: 16px; background: var(--glass); border: 1px solid var(--line); }
.ce-card b { font: 600 22px/1.15 var(--display); }
.ce-card em { font-style: normal; color: var(--soft); font-weight: 600; }
.ce-card p { margin: 0; font-size: 16px; line-height: 1.4; }
.ce-card.big { background: color-mix(in oklab, var(--good) 14%, var(--paper)); border-color: color-mix(in oklab, var(--good) 50%, transparent); }

/* Timer */
.ce-timer { position: relative; flex: none; width: 72px; height: 72px; display: grid; place-items: center; }
.ce-timer svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.ce-timer .track { fill: var(--paper); stroke: var(--glass-2); stroke-width: 6; }
.ce-timer .arc { fill: none; stroke: var(--brand); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset .2s linear; }
.ce-timer span { position: relative; font: 600 26px var(--display); }
.ce-timer.urgent .arc { stroke: var(--truth); }
.ce-timer.urgent span { color: var(--truth); animation: ce-beat 1s ease-in-out infinite; }

/* Scoreboard */
.ce-board { flex: 1; display: flex; flex-direction: column; gap: 12px; max-width: 760px; width: 100%; margin: 0 auto; }
.ce-board-title { margin: 4px 0; text-align: center; font: 700 clamp(30px, 4.6cqw, 52px) var(--display); animation: ce-pop .5s both; }
.ce-table { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.ce-table li { display: flex; align-items: center; gap: 12px; padding: 10px 18px; border-radius: 16px; background: var(--paper); border: 1px solid var(--line); box-shadow: 0 6px 18px var(--shadow); font-size: 19px; animation: ce-slide .5s cubic-bezier(.2,1.2,.4,1) both; }
.ce-table li.lead { background: color-mix(in oklab, var(--brand) 14%, var(--paper)); border-color: var(--brand); }
.ce-place { width: 26px; font: 600 22px var(--display); color: var(--soft); }
.ce-name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; font-weight: 800; overflow: hidden; white-space: nowrap; }
.ce-badge { display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px; border-radius: 99px; background: color-mix(in oklab, var(--good) 20%, transparent); color: var(--ink); font: 800 12px Figtree, sans-serif; font-style: normal; }
.ce-badge svg { color: var(--good); }
.ce-move { width: 44px; font-weight: 800; font-size: 14px; color: var(--soft); text-align: right; }
.ce-move.up { color: var(--good); }
.ce-move.down { color: var(--bad); }
.ce-gain { min-width: 64px; text-align: right; font-weight: 800; font-size: 15px; color: var(--soft); }
.ce-score { min-width: 76px; text-align: right; font: 600 24px var(--display); font-variant-numeric: tabular-nums; }

/* Podium */
.ce-final { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.ce-winner { margin: 0; font: 700 clamp(40px, 7cqw, 80px)/1 var(--display); color: var(--brand); animation: ce-pop .7s cubic-bezier(.2,1.6,.4,1) both; }
.ce-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 170px)); align-items: end; gap: 12px; margin-top: 12px; }
.ce-step { display: flex; flex-direction: column; align-items: center; gap: 6px; animation: ce-rise .6s cubic-bezier(.2,1.2,.4,1) both; }
.ce-step.p1 { animation-delay: .9s; } .ce-step.p2 { animation-delay: .5s; } .ce-step.p3 { animation-delay: .2s; }
.ce-step-name { font-weight: 800; font-size: 18px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ce-step-score { font: 600 18px var(--display); color: var(--soft); }
.ce-block { width: 100%; display: grid; place-items: start center; padding-top: 10px; border-radius: 14px 14px 4px 4px; background: color-mix(in oklab, var(--c) 70%, hsl(var(--foreground))); color: var(--bg); font: 700 34px var(--display); }
.ce-step.p1 .ce-block { height: 150px; } .ce-step.p2 .ce-block { height: 110px; } .ce-step.p3 .ce-block { height: 80px; }
.ce-rest { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; color: var(--soft); font-weight: 600; margin: 0; }

/* Phone */
.ce-phone-play { display: flex; flex-direction: column; gap: 14px; }
.ce-phone-top { display: flex; align-items: center; gap: 14px; }
.ce-phone-top h2 { margin: 0; font: 600 clamp(19px, 5cqw, 26px)/1.2 var(--display); text-wrap: balance; }
.ce-big { display: flex; align-items: baseline; justify-content: center; gap: 8px; flex-wrap: wrap; font: 700 clamp(44px, 13cqw, 68px)/1 var(--display); font-variant-numeric: tabular-nums; text-align: center; }
.ce-big small { font: 700 18px Figtree, sans-serif; color: var(--soft); }
.ce-slider { width: 100%; height: 44px; margin: 0; accent-color: var(--brand); cursor: pointer; }
.ce-pad { flex: 1 1 320px; display: flex; align-items: center; gap: 14px; }
.ce-pad .ce-slider { flex: 1; min-width: 120px; }
.ce-pad-value { min-width: 4ch; font: 700 30px/1 var(--display); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ce-pad-value small { margin-left: 6px; font: 700 15px Figtree, sans-serif; color: var(--soft); }
.ce-ends { display: flex; justify-content: space-between; color: var(--soft); font-weight: 700; font-size: 14px; margin-top: -10px; }
.ce-tune { display: flex; gap: 10px; }
.ce-typed { text-align: center; font: 700 22px var(--display); }
.ce-step-btn { all: unset; cursor: pointer; flex: none; width: 60px; height: 56px; border-radius: 14px; display: grid; place-items: center; background: var(--glass); border: 2px solid var(--line); font: 700 30px var(--display); }
.ce-step-btn:hover { background: var(--glass-2); }
.ce-step-btn:disabled { opacity: .35; cursor: default; }
.ce-phone-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 28px 18px; border-radius: 22px; animation: ce-pop .45s cubic-bezier(.2,1.4,.4,1) both; }
.ce-phone-card h1 { margin: 0; font: 700 clamp(28px, 8cqw, 44px)/1.1 var(--display); }
.ce-phone-card p { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.ce-phone-card.good { background: color-mix(in oklab, var(--good) 18%, transparent); }

/* Notes under the stage */
.ce-note { margin: 12px 0 0; color: var(--soft); font-size: 14px; line-height: 1.55; }
.ce-note b { color: var(--ink); }

@keyframes ce-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes ce-bounce { 40% { transform: scale(1.25); } }
@keyframes ce-fall { from { opacity: 0; transform: translate(-50%, -220px) scale(.6); } 70% { opacity: 1; } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes ce-drop { from { opacity: 0; transform: translateY(-120%); } to { opacity: 1; transform: none; } }
@keyframes ce-dim { to { opacity: .5; } }
@keyframes ce-win { from { transform: translate(-50%, 0); } to { transform: translate(-50%, 0) scale(1.18); } }
@keyframes ce-label { to { opacity: 1; transform: none; } }
@keyframes ce-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
@keyframes ce-slide { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: none; } }
@keyframes ce-beat { 50% { transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .ce-root *, .ce-root *::before, .ce-root *::after { animation-duration: .01ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition: none !important; }
}
`
