// The page's styles. Every colour is a Kunobi theme token, so the game follows light and dark mode.
// Sea and land are the foreground mixed into the card at low strength; pins and lines use the chart
// colours, each with the player's initial on it, so nothing relies on colour alone.

export const CSS = `
.ww-root {
  --ink: hsl(var(--foreground));
  --soft: hsl(var(--muted-foreground));
  --paper: hsl(var(--card));
  --bg: hsl(var(--background));
  --glass: hsl(var(--foreground) / 0.06);
  --glass-2: hsl(var(--foreground) / 0.11);
  --line: hsl(var(--foreground) / 0.12);
  --shadow: hsl(var(--foreground) / 0.14);
  --brand: hsl(var(--chart-3));
  --good: hsl(var(--success));
  --bad: hsl(var(--destructive));
  --display: Fredoka, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--ink);
}
.ww-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.ww-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 60cqw, 740px);
  display: flex; flex-direction: column; gap: 14px; padding: clamp(14px, 2.4cqw, 30px); box-sizing: border-box;
  background:
    radial-gradient(80% 60% at 0% 0%, hsl(var(--chart-2) / 0.22), transparent 60%),
    radial-gradient(70% 60% at 100% 100%, hsl(var(--chart-3) / 0.20), transparent 60%),
    var(--paper);
  border: 1px solid var(--line); box-shadow: 0 24px 60px var(--shadow);
}
.ww-stage.phone { min-height: 0; }
.ww-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ww-chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; background: var(--glass); border: 1px solid var(--line); font-weight: 700; font-size: 14px; max-width: 100%; }
.ww-chip.brand { color: var(--brand); font-family: var(--display); font-weight: 600; font-size: 16px; }
.ww-chip.brand span { color: var(--ink); }
.ww-kicker { text-transform: uppercase; letter-spacing: .12em; font-weight: 800; font-size: 13px; color: var(--soft); }
.ww-count { font-size: 14px; font-weight: 700; color: var(--soft); }
.ww-status { color: var(--soft); font-weight: 600; }
.ww-status.bad { color: var(--bad); }
.ww-empty { color: var(--soft); font-style: italic; }
.ww-sub { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.ww-sub.center { text-align: center; }

/* Buttons and fields */
.ww-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--brand); color: var(--bg); font: 600 18px var(--display); box-shadow: 0 5px 0 hsl(var(--chart-3) / 0.45); transition: transform .12s, box-shadow .12s; }
.ww-btn:hover { transform: translateY(-2px); }
.ww-btn:active { transform: translateY(3px); box-shadow: 0 1px 0 hsl(var(--chart-3) / 0.45); }
.ww-btn:disabled { opacity: .45; cursor: default; transform: none; }
.ww-btn.big { padding: 16px 30px; font-size: 22px; }
.ww-btn.wide { width: 100%; }
.ww-btn.ghost { background: var(--glass); color: var(--ink); border: 1px solid var(--line); box-shadow: none; font-size: 16px; }
.ww-btn.ghost:hover { background: var(--glass-2); }
.ww-btn:focus-visible, .ww-x:focus-visible, .wm svg:focus-visible, .wm-zoom button:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }
.ww-field { display: flex; gap: 8px; width: 100%; max-width: 420px; }
.ww-field input { flex: 1; min-width: 0; box-sizing: border-box; padding: 13px 16px; border-radius: 14px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: 600 17px Figtree, sans-serif; }
.ww-field input:focus { outline: none; border-color: var(--brand); }
.ww-field.small input { padding: 9px 12px; font-size: 14px; }
.ww-field.small .ww-btn { min-height: 40px; padding: 8px 14px; }
.ww-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: auto; }
.ww-foot.center { justify-content: center; }
.ww-host-bits { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ww-avatar { flex: none; display: inline-grid; place-items: center; border-radius: 999px; background: color-mix(in oklch, var(--c) 86%, hsl(var(--foreground))); color: var(--bg); font-family: var(--display); font-weight: 700; line-height: 1; }
.ww-pill { display: inline-grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 99px; background: var(--brand); color: var(--bg); font: 700 16px var(--display); margin-left: 10px; }
.ww-kind { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px; background: hsl(var(--chart-2) / 0.16); border: 1px solid hsl(var(--chart-2) / 0.45); font-weight: 700; font-size: 14px; }
.ww-tag { display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 99px; background: var(--brand); color: var(--bg); font: 600 12px var(--display); font-style: normal; text-transform: uppercase; letter-spacing: .06em; }
.ww-tag.big { font-size: 16px; padding: 6px 14px; }

/* Lobby */
.ww-lobby { flex: 1; display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; }
@container (max-width: 820px) { .ww-lobby { grid-template-columns: 1fr; } }
.ww-join { display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: clamp(18px, 3cqw, 32px); border-radius: 22px; background: var(--glass); border: 1px solid var(--line); }
.ww-link { font: 700 clamp(22px, 3.4cqw, 38px)/1.1 var(--display); color: var(--brand); word-break: break-all; }
.ww-link.soft { font-size: clamp(18px, 2.4cqw, 26px); color: var(--ink); word-break: normal; }
.ww-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.ww-qr svg { width: clamp(110px, 15cqw, 170px); height: auto; border-radius: 12px; }
.ww-qr-bg { fill: var(--bg); }
.ww-qr-dots { fill: var(--ink); }
.ww-qr figcaption { font: 600 16px/1.3 var(--display); color: var(--soft); }
.ww-title { margin: 10px 0 0; font: 700 clamp(36px, 6cqw, 70px)/1 var(--display); letter-spacing: -.01em; animation: ww-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
.ww-lobby-map { border-radius: 16px; overflow: hidden; opacity: .9; }
.ww-panel { display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.4cqw, 26px); border-radius: 22px; background: var(--paper); border: 1px solid var(--line); }
.ww-panel h2 { margin: 0; display: flex; align-items: center; font: 700 24px var(--display); }
.ww-people { flex: 1; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; min-height: 120px; }
.ww-person { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 6px; border-radius: 99px; background: color-mix(in oklab, var(--c) 16%, transparent); border: 2px solid color-mix(in oklab, var(--c) 55%, transparent); font-weight: 800; font-size: 17px; animation: ww-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.ww-person.me { outline: 3px solid var(--brand); outline-offset: 2px; }
.ww-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 99px; color: var(--soft); }
.ww-x:hover { background: var(--glass-2); color: var(--bad); }
.ww-lobby-extra { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.ww-lobby-extra p { margin: 0; }

/* A round and its reveal */
.ww-play { flex: 1; display: flex; flex-direction: column; gap: 14px; }
.ww-clue { padding: clamp(14px, 2.2cqw, 24px); border-radius: 20px; background: var(--paper); border: 1px solid var(--line); box-shadow: 0 10px 30px var(--shadow); text-align: center; animation: ww-pop .45s cubic-bezier(.2,1.3,.4,1) both; }
.ww-clue-top { display: flex; justify-content: center; align-items: center; gap: 12px; flex-wrap: wrap; }
.ww-clue h2 { margin: 8px 0 0; font: 700 clamp(28px, 4.4cqw, 52px)/1.1 var(--display); text-wrap: balance; }
.ww-hint { margin: 6px auto 0; max-width: 60ch; color: var(--soft); font-size: clamp(16px, 1.8cqw, 20px); font-weight: 600; text-wrap: balance; }
.ww-round { flex: 1; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(260px, 1fr); gap: 16px; align-items: start; }
@container (max-width: 760px) { .ww-round { grid-template-columns: 1fr; } }
.ww-map-frame { border-radius: 18px; overflow: hidden; border: 1px solid var(--line); box-shadow: 0 10px 30px var(--shadow); background: var(--paper); }
.ww-side { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
.ww-side .ww-timer { align-self: center; }
.ww-locked { display: flex; flex-direction: column; align-items: center; color: var(--soft); font-weight: 700; font-size: 14px; text-align: center; }
.ww-locked b { font: 700 44px var(--display); color: var(--ink); line-height: 1; }
.ww-round-map { position: relative; }
.ww-over { position: absolute; left: 12px; bottom: 12px; display: flex; align-items: center; gap: 14px; padding: 10px 16px 10px 10px; border-radius: 18px; background: hsl(var(--card) / 0.92); border: 1px solid var(--line); box-shadow: 0 8px 24px var(--shadow); line-height: normal; }
.ww-over .ww-locked { align-items: flex-start; text-align: left; color: var(--ink); font: 600 20px var(--display); max-width: 16ch; }
.ww-who { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.ww-who li { display: flex; align-items: center; gap: 8px; padding: 5px 12px 5px 5px; border-radius: 99px; background: var(--glass); font-weight: 700; opacity: .6; transition: opacity .3s; }
.ww-who-name { max-width: 14ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ww-who li em { font-style: normal; font-size: 13px; color: var(--soft); }
.ww-who li.in { opacity: 1; }
.ww-who li.in em { color: var(--good); font-weight: 800; }
.ww-answer h2 { margin: 0; font: 700 clamp(24px, 3cqw, 34px)/1.1 var(--display); animation: ww-rise .5s 1.2s both; }
.ww-answer .ww-kicker { animation: ww-rise .5s 1.1s both; }
.ww-best { margin: 0; display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 14px; border: 2px solid var(--c); background: color-mix(in oklab, var(--c) 14%, var(--paper)); font: 600 18px/1.25 var(--display); animation: ww-pop .5s 2.4s cubic-bezier(.2,1.5,.4,1) both; }
.ww-best svg { flex: none; color: var(--c); }
.ww-fact { margin: 0; padding: 10px 14px; border-radius: 14px; background: var(--glass); border: 1px solid var(--line); font-size: 15px; line-height: 1.45; animation: ww-rise .5s 1.4s both; }
.ww-dist, .ww-table { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.ww-dist li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 14px; background: var(--paper); border: 1px solid var(--line); font-size: 15px; animation: ww-slide .45s cubic-bezier(.2,1.2,.4,1) both; }
.ww-dist li.best { border: 2px solid var(--c); background: color-mix(in oklab, var(--c) 14%, var(--paper)); }
.ww-dist li.none { opacity: .6; }
.ww-place { width: 22px; font: 700 18px var(--display); color: var(--soft); text-align: center; }
.ww-name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ww-off { font-weight: 700; color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ww-gain { font-weight: 800; color: var(--good); font-variant-numeric: tabular-nums; }
.ww-timer { position: relative; width: 72px; height: 72px; display: grid; place-items: center; flex: none; }
.ww-timer svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.ww-timer .track { fill: var(--paper); stroke: var(--glass-2); stroke-width: 6; }
.ww-timer .arc { fill: none; stroke: var(--brand); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset .25s linear; }
.ww-timer span { position: relative; font: 700 26px var(--display); }
.ww-timer.urgent .arc { stroke: var(--bad); }
.ww-timer.urgent span { color: var(--bad); }

/* Scoreboard and podium */
.ww-board { flex: 1; display: flex; flex-direction: column; gap: 12px; max-width: 760px; width: 100%; margin: 0 auto; }
.ww-board-title { margin: 6px 0 0; text-align: center; font: 700 clamp(32px, 4.6cqw, 54px) var(--display); animation: ww-pop .5s both; }
.ww-table li { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-radius: 16px; background: var(--paper); border: 1px solid var(--line); box-shadow: 0 6px 18px var(--shadow); font-size: 20px; animation: ww-slide .5s cubic-bezier(.2,1.2,.4,1) both; }
.ww-table li.lead { background: color-mix(in oklab, var(--brand) 14%, var(--paper)); border-color: var(--brand); }
.ww-move { font-weight: 800; font-size: 14px; color: var(--soft); white-space: nowrap; }
.ww-move.up { color: var(--good); }
.ww-move.down { color: var(--bad); }
.ww-score { min-width: 70px; text-align: right; font: 700 24px var(--display); font-variant-numeric: tabular-nums; }
.ww-final { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.ww-winner { margin: 0; font: 700 clamp(42px, 7cqw, 80px)/1 var(--display); color: var(--brand); animation: ww-pop .7s cubic-bezier(.2,1.6,.4,1) both; }
.ww-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 170px)); align-items: end; gap: 12px; margin-top: 12px; }
.ww-step { display: flex; flex-direction: column; align-items: center; gap: 6px; animation: ww-rise .6s cubic-bezier(.2,1.2,.4,1) both; }
.ww-step.p1 { animation-delay: .9s; } .ww-step.p2 { animation-delay: .5s; } .ww-step.p3 { animation-delay: .2s; }
.ww-step-name { font-weight: 800; font-size: 18px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ww-step-score { font: 600 17px var(--display); color: var(--soft); }
.ww-block { width: 100%; display: grid; place-items: start center; padding-top: 10px; border-radius: 14px 14px 4px 4px; background: color-mix(in oklab, var(--c) 70%, hsl(var(--foreground))); color: var(--bg); font: 700 34px var(--display); }
.ww-step.p1 .ww-block { height: 150px; } .ww-step.p2 .ww-block { height: 110px; } .ww-step.p3 .ww-block { height: 80px; }
.ww-rest { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; color: var(--soft); font-weight: 600; }

/* Phone */
.ww-phone { display: flex; flex-direction: column; gap: 10px; }
.ww-phone-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ww-phone .ww-timer { width: 56px; height: 56px; }
.ww-phone .ww-timer span { font-size: 20px; }
.ww-phone-clue { margin: 0; font: 700 clamp(24px, 7cqw, 34px)/1.15 var(--display); text-wrap: balance; }
.ww-phone .ww-hint { margin: 0; font-size: 16px; }
.ww-tip { margin: 0; text-align: center; color: var(--soft); font-weight: 600; font-size: 15px; }
.ww-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 24px 14px; border-radius: 22px; animation: ww-pop .45s cubic-bezier(.2,1.4,.4,1) both; }
.ww-card h1 { margin: 0; font: 700 clamp(28px, 7cqw, 44px)/1.1 var(--display); }
.ww-card p { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.ww-card.locked { background: hsl(var(--chart-2) / 0.14); }
.ww-card.result.good { background: color-mix(in oklab, var(--good) 14%, transparent); }
.ww-card .ww-map-frame { width: 100%; }
.ww-big { font: 700 clamp(40px, 12cqw, 64px) var(--display); color: var(--good); font-variant-numeric: tabular-nums; }

/* Notes under the stage */
.ww-notes { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
.ww-note { margin: 0; color: var(--soft); font-size: 14px; line-height: 1.55; }
.ww-note b { color: var(--ink); }

/* The map */
.wm { position: relative; line-height: 0; }
.wm svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
.wm.live svg { touch-action: none; cursor: crosshair; }
.wm-sea { fill: color-mix(in oklab, hsl(var(--chart-2)) 16%, var(--paper)); }
.wm-inland { stroke: hsl(var(--foreground) / 0.35); }
.wm-grid { fill: none; stroke: hsl(var(--foreground) / 0.08); }
.wm-equator { fill: none; stroke: hsl(var(--foreground) / 0.2); }
.wm-land { fill: color-mix(in oklab, hsl(var(--foreground)) 15%, var(--paper)); stroke: hsl(var(--foreground) / 0.35); stroke-linejoin: round; }
.wm-pin { transform-origin: 0 0; animation: wm-drop .5s cubic-bezier(.2,1.6,.4,1) both; }
.wm-pin-body { stroke: var(--bg); stroke-width: 2.5; filter: drop-shadow(0 2px 2px hsl(var(--foreground) / 0.35)); }
.wm-pin-letter { fill: var(--bg); font: 700 13px var(--display); text-anchor: middle; }
.wm-best { fill: none; stroke-width: 3; stroke-dasharray: 4 3; }
.wm-crown { fill: hsl(var(--foreground)); stroke: var(--bg); stroke-width: 1.5; stroke-linejoin: round; }
.wm-line { stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; animation: wm-draw .8s ease-out forwards; }
.wm-line:not(.best) { opacity: .8; }
.wm-truth { transform-origin: 0 0; animation: wm-land .6s cubic-bezier(.2,1.6,.4,1) both; }
.wm-truth-dot { fill: hsl(var(--foreground)); stroke: var(--bg); stroke-width: 3; }
.wm-truth-star { fill: var(--bg); }
.wm-truth-pulse { fill: none; stroke: hsl(var(--foreground)); stroke-width: 2; transform-origin: 0 0; animation: wm-pulse 1.8s ease-out infinite; }
.wm-km { animation: ww-pop .4s both; }
.wm-km rect { fill: var(--paper); stroke-width: 2; }
.wm-km text { fill: var(--ink); font: 700 12px Figtree, sans-serif; text-anchor: middle; }
.wm-zoom { position: absolute; right: 10px; top: 10px; display: flex; flex-direction: column; gap: 6px; line-height: 1; }
.wm-zoom button { all: unset; cursor: pointer; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 12px; background: var(--paper); border: 1px solid var(--line); box-shadow: 0 4px 12px var(--shadow); color: var(--ink); font: 700 24px var(--display); }
.wm-zoom button:disabled { opacity: .4; cursor: default; }

@keyframes ww-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes ww-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes ww-slide { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
@keyframes wm-drop { from { opacity: 0; transform: translateY(-30px) scale(.6); } to { opacity: 1; transform: none; } }
@keyframes wm-land { from { opacity: 0; transform: scale(2.4); } to { opacity: 1; transform: none; } }
@keyframes wm-draw { to { stroke-dashoffset: 0; } }
@keyframes wm-pulse { from { transform: scale(1); opacity: .8; } to { transform: scale(3.2); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .ww-root *, .ww-root *::before, .ww-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition: none !important; }
}
`
