// The page's styles. Every colour is a Kunobi theme token (often mixed with the text or page
// colour), so the harbor follows light and dark mode.

export const CSS = `
.hb-root {
  --ink: hsl(var(--foreground)); --soft: hsl(var(--muted-foreground)); --paper: hsl(var(--card)); --bg: hsl(var(--background));
  --glass: hsl(var(--foreground) / 0.06); --line: hsl(var(--foreground) / 0.13); --shadow: hsl(var(--foreground) / 0.14);
  --sea: hsl(var(--chart-2)); --sun: hsl(var(--chart-4)); --brand: hsl(var(--chart-1)); --good: hsl(var(--success)); --bad: hsl(var(--destructive));
  --display: Fredoka, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif; color: var(--ink);
}
.hb-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.hb-stage { position: relative; overflow: hidden; border-radius: 28px; min-height: clamp(540px, 58cqw, 720px); display: flex; flex-direction: column; gap: 14px; padding: clamp(14px, 2.4cqw, 28px); box-sizing: border-box;
  background: radial-gradient(90% 60% at 0% 0%, color-mix(in oklab, var(--sea) 22%, transparent), transparent 60%), radial-gradient(70% 60% at 100% 100%, color-mix(in oklab, var(--sun) 18%, transparent), transparent 60%), var(--paper);
  border: 1px solid var(--line); box-shadow: 0 24px 60px var(--shadow); }
.hb-stage.phone { min-height: 0; }
.hb-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.hb-chip { padding: 7px 14px; border-radius: 99px; background: var(--glass); border: 1px solid var(--line); font-weight: 700; font-size: 14px; }
.hb-chip.brand { font: 600 17px var(--display); color: var(--ink); }
.hb-chip[style] { border-color: color-mix(in oklab, var(--c) 60%, transparent); }
.hb-soft { color: var(--soft); font-weight: 600; margin: 0; }
.hb-soft.bad { color: var(--bad); }
.hb-kicker { font: 600 14px var(--display); letter-spacing: .1em; text-transform: uppercase; color: var(--soft); }

.hb-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 10px 20px; border-radius: 14px; background: color-mix(in oklch, var(--brand) 85%, var(--ink)); color: var(--bg); font: 600 17px var(--display); box-shadow: 0 5px 0 color-mix(in oklab, var(--brand) 55%, var(--ink)); transition: transform .12s; }
.hb-btn:hover { transform: translateY(-2px); }
.hb-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 color-mix(in oklab, var(--brand) 55%, var(--ink)); }
.hb-btn:disabled { opacity: .4; cursor: default; transform: none; }
.hb-btn:focus-visible, .hb-option:focus-visible, .hb-round:focus-visible, .hb-levels button:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.hb-btn.ghost { background: var(--glass); color: var(--ink); border: 1px solid var(--line); box-shadow: none; }
.hb-btn.big { padding: 14px 30px; font-size: 22px; }
.hb-btn.small { min-height: 44px; min-width: 52px; padding: 6px 12px; font-size: 16px; }
.hb-field { display: flex; gap: 8px; flex-wrap: wrap; }
.hb-field input { flex: 1; min-width: 140px; min-height: 48px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: 600 17px Figtree, system-ui, sans-serif; }
.hb-field.small input { min-height: 40px; font-size: 14px; }
.hb-round { all: unset; cursor: pointer; width: 40px; height: 40px; border-radius: 99px; display: grid; place-items: center; background: var(--glass); border: 1px solid var(--line); font: 600 22px var(--display); }
.hb-pill { margin-left: 8px; padding: 2px 10px; border-radius: 99px; background: var(--glass); font-size: 15px; }

/* Lobby */
.hb-lobby { flex: 1; display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; }
@container (max-width: 760px) { .hb-lobby { grid-template-columns: 1fr; } }
.hb-join { display: flex; flex-direction: column; gap: 10px; }
.hb-link { font: 600 clamp(18px, 2.6cqw, 30px) var(--display); word-break: break-all; }
.hb-link.soft { word-break: normal; }
.hb-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.hb-qr svg { width: clamp(110px, 15cqw, 170px); border-radius: 12px; }
.hb-qr-bg { fill: var(--bg); }
.hb-qr-dots { fill: var(--ink); }
.hb-qr figcaption { font: 500 16px var(--display); color: var(--soft); }
.hb-title { margin: 8px 0 0; font: 700 clamp(36px, 6cqw, 68px)/1 var(--display); }
.hb-sub { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.hb-mini { border-radius: 18px; overflow: hidden; border: 1px solid var(--line); }
.hb-panel { display: flex; flex-direction: column; gap: 14px; padding: 20px; border-radius: 22px; background: var(--paper); border: 1px solid var(--line); }
.hb-panel h2, .hb-side h2 { margin: 0; font: 600 20px var(--display); }
.hb-people { flex: 1; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; min-height: 100px; }
.hb-empty { color: var(--soft); }
.hb-person { display: inline-flex; flex-direction: column; padding: 8px 14px; border-radius: 14px; background: color-mix(in oklab, var(--c) 16%, transparent); border: 2px solid color-mix(in oklab, var(--c) 55%, transparent); font: 600 18px var(--display); animation: hb-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.hb-person small { font: 600 12px Figtree, sans-serif; color: var(--soft); }
.hb-go { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.hb-stepper { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; }

/* Building */
.hb-play { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.hb-storm { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; padding: 10px 16px; border-radius: 16px; background: var(--glass); border: 1px solid var(--line); }
.hb-storm-label { font: 600 18px var(--display); }
.hb-storm .hb-bar { flex: 1; min-width: 120px; height: 14px; }
.hb-storm .hb-bar i { background: var(--sea); }
.hb-storm.urgent .hb-bar i { background: var(--bad); }
.hb-time { font: 700 26px var(--display); font-variant-numeric: tabular-nums; }
.hb-storm.urgent .hb-time { color: var(--bad); animation: hb-beat 1s ease-in-out infinite; }
.hb-tools { display: inline-flex; gap: 8px; }
.hb-main { display: grid; grid-template-columns: 1fr 300px; gap: 14px; }
/* With bots there is no phone: the child's sums and coins sit beside the big screen. The board is its
   own container, so the harbor and its piece list stack when the board is narrow. */
.hb-practice { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 360px); gap: 16px; align-items: start; }
@container (max-width: 900px) { .hb-practice { grid-template-columns: 1fr; } }
.hb-board { container-type: inline-size; min-width: 0; display: flex; flex-direction: column; }
.hb-pad { padding: 14px; border-radius: 20px; background: var(--glass); border: 1px solid var(--line); }
.hb-pick { display: flex; flex-direction: column; gap: 8px; }
.hb-pick .hb-levels { justify-content: flex-start; }
@container (max-width: 860px) { .hb-main { grid-template-columns: 1fr; } }
.hb-view { position: relative; border-radius: 20px; overflow: hidden; border: 1px solid var(--line); align-self: start; }
.hb-banner { position: absolute; left: 50%; top: 6%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 18px 26px; border-radius: 20px; background: color-mix(in oklab, var(--paper) 92%, transparent); border: 1px solid var(--line); box-shadow: 0 16px 40px var(--shadow); font: 600 26px var(--display); animation: hb-pop .5s cubic-bezier(.2,1.4,.4,1) both; max-width: 80%; }
.hb-banner b { font-size: clamp(24px, 3.4cqw, 38px); line-height: 1.1; }
.hb-banner span { font: 600 17px Figtree, sans-serif; color: var(--soft); }
.hb-side { display: flex; flex-direction: column; gap: 10px; }
.hb-goal, .hb-pieces, .hb-shop { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.hb-goal li { font-weight: 700; color: var(--soft); }
.hb-goal li.ok { color: var(--ink); }
.hb-goal li.ok span { color: var(--good); }
.hb-goal em { font-style: normal; font-size: 12px; color: var(--good); }
.hb-pieces li, .hb-shop li { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; align-items: center; padding: 8px 10px; border-radius: 12px; background: var(--glass); }
.hb-pieces li.ok, .hb-shop li.ok { background: color-mix(in oklab, var(--good) 14%, transparent); }
.hb-piece-name { font-weight: 700; }
.hb-piece-name small { margin-left: 6px; padding: 1px 7px; border-radius: 99px; border: 1px solid var(--line); font-size: 11px; color: var(--soft); }
.hb-piece-count { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--soft); }
.hb-pieces .hb-bar, .hb-shop .hb-bar { grid-column: 1 / -1; }
.hb-bar { display: block; height: 8px; border-radius: 99px; background: hsl(var(--foreground) / 0.1); overflow: hidden; }
.hb-bar i { display: block; height: 100%; border-radius: inherit; background: var(--sun); transition: width .5s cubic-bezier(.2,.8,.2,1); }
li.ok .hb-bar i { background: var(--good); }
.hb-coin circle { fill: var(--sun); stroke: color-mix(in oklab, var(--sun) 60%, var(--ink)); stroke-width: 1.5; }
.hb-coin path { fill: none; stroke: color-mix(in oklab, var(--sun) 35%, var(--ink)); stroke-width: 1.8; stroke-linecap: round; }
.hb-crew { display: flex; flex-wrap: wrap; gap: 8px; }
.hb-mate { flex: 1 1 200px; display: grid; grid-template-columns: auto 1fr; grid-template-areas: "a n" "a b" "a t"; gap: 2px 10px; align-items: center; padding: 8px 12px; border-radius: 14px; background: var(--glass); border: 1px solid var(--line); }
.hb-avatar { grid-area: a; width: 36px; height: 36px; border-radius: 99px; display: grid; place-items: center; background: var(--c); color: var(--bg); font: 700 17px var(--display); }
.hb-mate-name { grid-area: n; font: 600 16px var(--display); }
.hb-mate-bar { grid-area: b; height: 6px; border-radius: 99px; background: hsl(var(--foreground) / 0.08); overflow: hidden; }
.hb-mate-bar i { display: block; height: 100%; background: var(--c); transition: width .5s; }
.hb-mate-num { grid-area: t; font-size: 13px; font-weight: 600; color: var(--soft); }

/* Phone */
.hb-card { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; padding: 24px 16px; }
.hb-card h1 { margin: 0; font: 700 32px/1.1 var(--display); }
.hb-card p { margin: 0; font-size: 17px; }
.hb-phone { display: flex; flex-direction: column; gap: 12px; }
.hb-wallet { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 16px; background: var(--glass); border: 1px solid var(--line); font-weight: 700; }
.hb-wallet span:first-child { display: inline-flex; align-items: center; gap: 6px; }
.hb-wallet b { font: 700 28px var(--display); }
.hb-quiz { padding: 16px; border-radius: 20px; background: var(--paper); border: 2px solid var(--line); animation: hb-pop .3s cubic-bezier(.2,1.4,.4,1) both; }
.hb-quiz.good { border-color: var(--good); }
.hb-quiz.bad { border-color: var(--bad); }
.hb-sum { margin: 0 0 12px; text-align: center; font: 700 clamp(40px, 12cqw, 64px)/1 var(--display); font-variant-numeric: tabular-nums; }
.hb-options { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.hb-option { all: unset; box-sizing: border-box; cursor: pointer; min-height: 72px; display: grid; place-items: center; border-radius: 16px; background: color-mix(in oklab, var(--sea) 22%, var(--paper)); border: 2px solid color-mix(in oklab, var(--sea) 50%, transparent); font: 700 32px var(--display); font-variant-numeric: tabular-nums; transition: transform .1s; }
.hb-option:active { transform: scale(.96); }
.hb-option:disabled { cursor: default; opacity: .55; }
.hb-option.right { opacity: 1; background: color-mix(in oklab, var(--good) 30%, var(--paper)); border-color: var(--good); }
.hb-option.right::after { content: ' ✓'; }
.hb-option.wrong { opacity: 1; border-style: dashed; border-color: var(--bad); text-decoration: line-through; }
.hb-feedback { margin: 10px 0 0; text-align: center; font: 600 18px var(--display); min-height: 1.4em; }
.hb-h { margin: 6px 0 0; font: 600 20px var(--display); }
.hb-shop li { grid-template-columns: 1fr auto; }
.hb-shop .hb-piece-count { grid-column: 1; grid-row: 2; }
.hb-gives { grid-row: 1 / 3; grid-column: 2; display: flex; gap: 6px; }
.hb-shop .hb-bar { grid-row: 3; }
.hb-levels { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.hb-levels button { all: unset; cursor: pointer; min-height: 48px; padding: 8px 14px; border-radius: 14px; background: var(--glass); border: 2px solid var(--line); font-weight: 700; display: flex; flex-direction: column; align-items: center; }
.hb-levels button small { font-weight: 600; color: var(--soft); }
.hb-levels button.on { border-color: var(--ink); background: var(--paper); }
.hb-levels button.on::before { content: '✓ '; }
.hb-more summary { cursor: pointer; font-weight: 700; color: var(--soft); padding: 8px 0; }

/* Scene */
.hb-scene { display: block; width: 100%; height: auto; }
.hb-sky { fill: color-mix(in oklab, var(--sea) 18%, var(--bg)); }
.hb-sun { fill: var(--sun); transition: opacity 1s; }
.hb-clouds path { fill: color-mix(in oklab, var(--ink) 45%, var(--bg)); }
.hb-clouds { transition: transform 1s linear, opacity 1s; }
.hb-gloom { fill: var(--ink); transition: opacity 1s; }
.hb-land { fill: color-mix(in oklab, var(--sun) 35%, var(--bg)); }
.hb-quay { fill: color-mix(in oklab, var(--soft) 45%, var(--bg)); }
.hb-sea > path:first-child { fill: color-mix(in oklab, var(--sea) 70%, var(--bg)); }
.hb-wave { fill: none; stroke: color-mix(in oklab, var(--sea) 30%, var(--bg)); stroke-width: 3; stroke-linecap: round; animation: hb-wave 6s linear infinite; }
.hb-wave.slow { animation-duration: 9s; opacity: .7; }
.hb-gulls path { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; opacity: .6; }
.hb-stone { fill: color-mix(in oklab, var(--soft) 60%, var(--bg)); }
.hb-line { fill: none; stroke: color-mix(in oklab, var(--ink) 55%, transparent); stroke-width: 1.5; }
.hb-tower { fill: var(--bg); stroke: color-mix(in oklab, var(--ink) 40%, transparent); stroke-width: 1.5; }
.hb-stripe, .hb-awning { fill: color-mix(in oklch, var(--brand) 85%, var(--ink)); }
.hb-awning.alt { fill: var(--bg); }
.hb-roof { fill: color-mix(in oklab, var(--brand) 60%, var(--ink)); }
.hb-lamp { fill: var(--sun); }
.hb-beam { fill: var(--sun); opacity: 0; }
.hb-piece.done .hb-beam { opacity: .35; animation: hb-glow 2.4s ease-in-out infinite; }
.hb-wood { fill: color-mix(in oklab, var(--sun) 45%, var(--ink)); }
.hb-wood.dark, path.hb-wood { fill: color-mix(in oklab, var(--sun) 25%, var(--ink)); stroke: color-mix(in oklab, var(--sun) 25%, var(--ink)); stroke-width: 3; }
.hb-hull { fill: color-mix(in oklch, hsl(var(--chart-3)) 80%, var(--ink)); }
.hb-cabin, .hb-door { fill: var(--bg); stroke: color-mix(in oklab, var(--ink) 40%, transparent); }
.hb-sail { fill: var(--bg); stroke: color-mix(in oklab, var(--ink) 30%, transparent); }
.hb-metal { fill: none; stroke: color-mix(in oklch, hsl(var(--chart-5)) 80%, var(--ink)); stroke-width: 5; stroke-linecap: round; }
.hb-crate { fill: color-mix(in oklab, var(--sun) 60%, var(--ink)); }
.hb-brick { fill: color-mix(in oklch, hsl(var(--chart-1)) 55%, var(--bg)); }
.hb-fish { fill: color-mix(in oklab, var(--sea) 60%, var(--ink)); }
.hb-flag.f0 { fill: hsl(var(--chart-1)); } .hb-flag.f1 { fill: hsl(var(--chart-2)); } .hb-flag.f2 { fill: hsl(var(--chart-4)); } .hb-flag.f3 { fill: hsl(var(--chart-6)); }
.hb-bob { animation: hb-bob 3s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.hb-piece.done { animation: hb-build .7s cubic-bezier(.2,1.5,.4,1) both; transform-box: fill-box; transform-origin: bottom; }
.hb-piece.ghost * { fill: hsl(var(--foreground) / 0.05) !important; stroke: hsl(var(--foreground) / 0.55) !important; stroke-width: 1.5 !important; stroke-dasharray: 5 4; animation: none; }
.hb-piece.ghost .hb-beam { display: none; }
.hb-tag { font: 700 11px Figtree, system-ui, sans-serif; fill: var(--ink); stroke: var(--bg); stroke-width: 3; paint-order: stroke; stroke-linejoin: round; }
.hb-piece.ghost .hb-tag { fill: hsl(var(--foreground) / 0.55) !important; stroke: none !important; }
.hb-scene.won .hb-sun { animation: hb-glow 3s ease-in-out infinite; }

@keyframes hb-pop { from { transform: scale(.85); opacity: 0; } }
.hb-banner { animation-name: hb-banner; }
@keyframes hb-banner { from { transform: translate(-50%, 20px) scale(.9); opacity: 0; } }
@keyframes hb-build { from { transform: scaleY(.2); opacity: 0; } }
@keyframes hb-bob { 50% { transform: translateY(3px) rotate(1deg); } }
@keyframes hb-wave { to { transform: translateX(100px); } }
@keyframes hb-glow { 50% { opacity: .7; } }
@keyframes hb-beat { 50% { transform: scale(1.08); } }
@media (prefers-reduced-motion: reduce) { .hb-root * { animation: none !important; transition: none !important; } }

.hb-notes { display: flex; flex-direction: column; gap: 8px; margin-top: 18px; color: var(--soft); font-size: 15px; }
.hb-notes p { margin: 0; }
.hb-notes b { color: var(--ink); }
.hb-notes code { font-size: 13px; padding: 1px 6px; border-radius: 6px; background: var(--glass); }
`
