// The page's styles. Every colour is a Kunobi theme token, so the race follows light and dark mode.
// A team's colour is `--c` (a chart token); fills mix it toward the text colour, so the words on
// them stay readable in both themes. Teams also carry a name and a symbol, never colour alone.

export const CSS = `
.rt-root {
  --ink: hsl(var(--foreground));
  --soft: hsl(var(--muted-foreground));
  --paper: hsl(var(--card));
  --bg: hsl(var(--background));
  --glass: hsl(var(--foreground) / 0.06);
  --glass-2: hsl(var(--foreground) / 0.11);
  --line: hsl(var(--foreground) / 0.13);
  --shadow: hsl(var(--foreground) / 0.14);
  --brand: hsl(var(--chart-2));
  --good: hsl(var(--success));
  --bad: hsl(var(--destructive));
  --display: Fredoka, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--ink);
}
.rt-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.rt-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 26px; min-height: clamp(540px, 58cqw, 700px);
  display: flex; flex-direction: column; gap: 16px; padding: clamp(16px, 2.6cqw, 30px); box-sizing: border-box;
  background:
    radial-gradient(70% 60% at 100% 0%, hsl(var(--chart-2) / 0.20), transparent 60%),
    radial-gradient(70% 60% at 0% 100%, hsl(var(--chart-4) / 0.18), transparent 60%),
    var(--paper);
  border: 1px solid var(--line); box-shadow: 0 24px 60px var(--shadow);
}
.rt-stage::before {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .6;
  background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px);
  background-size: 44px 44px; mask-image: linear-gradient(to bottom, hsl(0 0% 0% / .5), transparent 70%);
}
.rt-stage.phone { min-height: 0; }

.rt-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.rt-brand { display: inline-flex; align-items: center; gap: 10px; font: 600 22px var(--display); }
.rt-top-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.rt-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; background: var(--glass); border: 1px solid var(--line); font-weight: 700; font-size: 14px; }
.rt-icon { all: unset; cursor: pointer; height: 36px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--glass); border: 1px solid var(--line); font-size: 13px; font-weight: 600; }
.rt-icon:hover { background: var(--glass-2); }

/* A periodic-table tile: the team badges and the clues */
.rt-tile { flex: none; position: relative; display: inline-grid; place-items: center; box-sizing: border-box; border-radius: 10px; font: 600 1em/1 var(--display);
  background: color-mix(in oklch, var(--c, var(--brand)) 82%, hsl(var(--foreground))); color: var(--bg); box-shadow: inset 0 -3px 0 hsl(var(--foreground) / .25); }
.rt-tile small { position: absolute; top: 4px; left: 6px; font: 700 .28em Figtree, sans-serif; opacity: .85; }

/* Buttons and fields */
.rt-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--brand); color: var(--bg); font: 600 18px var(--display); box-shadow: 0 5px 0 hsl(var(--chart-2) / .45); transition: transform .12s; }
.rt-btn:hover { transform: translateY(-2px); }
.rt-btn:active { transform: translateY(3px); }
.rt-btn:disabled { opacity: .45; cursor: default; transform: none; }
.rt-btn.big { font-size: 22px; padding: 16px 30px; }
.rt-btn.ghost { background: var(--glass); color: var(--ink); border: 1px solid var(--line); box-shadow: none; font-size: 15px; min-height: 40px; padding: 8px 14px; }
.rt-btn:focus-visible, .rt-icon:focus-visible, .rt-card:focus-visible, .rt-seg button:focus-visible, .rt-x:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.rt-field { display: flex; gap: 8px; width: 100%; max-width: 420px; }
.rt-field input { flex: 1; min-width: 0; padding: 12px 14px; border-radius: 14px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font: 600 17px Figtree, sans-serif; }
.rt-field input:focus { outline: none; border-color: var(--brand); }
.rt-field.small input { padding: 8px 12px; font-size: 14px; }
.rt-status { margin: 0; color: var(--soft); font-weight: 600; }
.rt-status.bad { color: var(--bad); }
.rt-kicker { text-transform: uppercase; letter-spacing: .12em; font-weight: 800; font-size: 13px; color: var(--soft); }
.rt-settings label .rt-seg { text-transform: none; letter-spacing: 0; }
/* Wraps onto more rows when its options (a long list of decks) are wider than the panel. */
.rt-seg { display: inline-flex; flex-wrap: wrap; gap: 2px; max-width: 100%; box-sizing: border-box; padding: 4px; border-radius: 12px; background: var(--glass); border: 1px solid var(--line); }
.rt-seg button { all: unset; cursor: pointer; padding: 7px 13px; border-radius: 9px; font-weight: 700; font-size: 14px; color: var(--soft); }
.rt-seg button[aria-checked='true'] { background: var(--paper); color: var(--ink); box-shadow: 0 2px 8px var(--shadow); }

/* Lobby */
.rt-lobby { flex: 1; display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 18px; }
@container (max-width: 820px) { .rt-lobby { grid-template-columns: 1fr; } }
.rt-panel { display: flex; flex-direction: column; gap: 12px; padding: clamp(16px, 2.4cqw, 26px); border-radius: 22px; background: var(--glass); border: 1px solid var(--line); }
.rt-link { font: 600 clamp(20px, 3cqw, 34px)/1.15 var(--display); color: var(--brand); word-break: break-all; }
.rt-link.soft { color: var(--ink); word-break: normal; }
/* The practice note is a sentence, not a link: it reads at body size. */
.rt-link.note { font: 600 clamp(18px, 2.2cqw, 24px)/1.3 Figtree, sans-serif; color: var(--soft); }
.rt-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.rt-qr svg { width: clamp(110px, 15cqw, 170px); height: auto; border-radius: 12px; }
.rt-qr-bg { fill: var(--bg); } .rt-qr-dots { fill: var(--ink); }
.rt-qr figcaption { font-weight: 600; color: var(--soft); }
.rt-title { margin: 6px 0 0; font: 700 clamp(36px, 6cqw, 68px)/1 var(--display); letter-spacing: -.01em; }
.rt-how { margin: 0; color: var(--soft); font-size: 16px; line-height: 1.5; }
.rt-settings { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; }
.rt-settings label { max-width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: var(--soft); }
.rt-teams { flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; align-content: start; }
.rt-team { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 16px; background: color-mix(in oklab, var(--c) 12%, var(--paper)); border: 2px solid color-mix(in oklab, var(--c) 50%, transparent); }
.rt-team h3 { margin: 0; display: flex; align-items: center; gap: 8px; font: 600 19px var(--display); }
.rt-names { display: flex; flex-wrap: wrap; gap: 6px; }
.rt-name { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 99px; background: var(--paper); border: 1px solid var(--line); font-weight: 700; font-size: 15px; animation: rt-pop .35s both; }
.rt-name.me { outline: 3px solid var(--ink); outline-offset: 1px; }
.rt-name.away { opacity: .5; }
.rt-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 99px; color: var(--soft); }
.rt-x:hover { color: var(--bad); background: var(--glass-2); }
.rt-empty { color: var(--soft); font-style: italic; }
.rt-go { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }

/* Race lanes */
.rt-race { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.rt-race-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.rt-race-head h2 { margin: 0; font: 600 clamp(22px, 3cqw, 32px) var(--display); }
.rt-lanes { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.rt-lane { position: relative; overflow: hidden; flex: 1; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px 18px; padding: 14px 18px; border-radius: 20px;
  background: color-mix(in oklab, var(--c) 10%, var(--paper)); border: 2px solid color-mix(in oklab, var(--c) 45%, transparent); box-shadow: 0 8px 22px var(--shadow); }
.rt-lane.done { border-color: var(--good); background: color-mix(in oklab, var(--good) 14%, var(--paper)); }
.rt-lane-id { display: flex; align-items: center; gap: 12px; min-width: 0; }
.rt-lane-id h3 { margin: 0; font: 600 22px var(--display); }
.rt-lane-id .rt-names { margin-top: 4px; }
.rt-lane-id .rt-name { font-size: 13px; padding: 2px 8px; }
.rt-track { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 5px; }
.rt-cell { height: clamp(18px, 2.6cqw, 30px); border-radius: 7px; background: var(--glass-2); border: 1px solid var(--line); transition: background .3s; }
.rt-cell.on { background: color-mix(in oklch, var(--c) 82%, hsl(var(--foreground))); border-color: transparent; animation: rt-pop .35s both; }
.rt-lane.done .rt-cell.on { background: var(--good); }
.rt-lane-meta { display: flex; justify-content: space-between; gap: 10px; font-size: 14px; font-weight: 700; color: var(--soft); margin-top: 6px; }
.rt-clue-mini { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 800; color: var(--soft); text-transform: uppercase; letter-spacing: .08em; }
.rt-clue-mini .rt-tile { text-transform: none; letter-spacing: 0; }
.rt-miss { color: var(--bad); }
.rt-lane.missed { border-color: color-mix(in oklab, var(--bad) 60%, transparent); }
.rt-clue-text { margin: 0; max-width: 180px; text-align: center; font: 600 15px/1.2 var(--display); color: var(--ink); text-transform: none; letter-spacing: 0; }
.rt-score { font: 700 clamp(30px, 4.2cqw, 48px)/1 var(--display); font-variant-numeric: tabular-nums; text-align: right; }
.rt-score small { font-size: .45em; color: var(--soft); }
.rt-flash { position: absolute; inset: 0; pointer-events: none; display: grid; place-items: center; background: color-mix(in oklab, var(--bad) 30%, transparent); color: var(--bad); font: 700 clamp(26px, 4cqw, 44px) var(--display); animation: rt-flash 2.2s ease-out both; }
.rt-flash span { padding: 4px 18px; border-radius: 14px; background: var(--paper); border: 2px solid var(--bad); }

/* Final */
.rt-final { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
.rt-winner { margin: 0; display: flex; align-items: center; gap: 16px; font: 700 clamp(40px, 7cqw, 78px)/1 var(--display); animation: rt-pop .7s cubic-bezier(.2,1.6,.4,1) both; }
.rt-standing { list-style: none; margin: 0; padding: 0; width: min(640px, 100%); display: flex; flex-direction: column; gap: 8px; }
.rt-standing li { display: grid; grid-template-columns: 28px auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 10px 16px; border-radius: 14px; background: var(--paper); border: 1px solid var(--line); font-weight: 700; text-align: left; animation: rt-rise .5s both; }
.rt-standing b { font: 700 20px var(--display); color: var(--soft); }

/* Phone */
.rt-phone { flex: 1; display: flex; flex-direction: column; gap: 14px; }
.rt-phone-head { display: flex; align-items: center; gap: 10px; }
.rt-phone-head h2 { margin: 0; font: 600 20px var(--display); flex: 1; min-width: 0; }
.rt-clue { align-self: center; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.rt-clue-word { margin: 0; font: 600 clamp(22px, 6cqw, 32px)/1.2 var(--display); text-wrap: balance; }
.rt-talk { margin: 0; text-align: center; font-weight: 700; color: var(--soft); }
.rt-hand { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.rt-card { all: unset; box-sizing: border-box; cursor: pointer; min-height: 96px; padding: 14px; border-radius: 18px; display: grid; place-items: center; text-align: center; background: var(--paper); border: 3px solid color-mix(in oklab, var(--c) 60%, transparent); box-shadow: 0 6px 0 color-mix(in oklab, var(--c) 40%, transparent); font: 600 clamp(18px, 5cqw, 24px)/1.15 var(--display); animation: rt-pop .3s both; transition: transform .1s; }
.rt-card:active { transform: translateY(4px); box-shadow: none; }
.rt-card:disabled { opacity: .5; cursor: default; }
.rt-card-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; padding: 24px 16px; border-radius: 22px; flex: 1; animation: rt-pop .4s both; }
.rt-card-card h1 { margin: 0; font: 700 clamp(28px, 8cqw, 42px)/1.1 var(--display); }
.rt-card-card p { margin: 0; color: var(--soft); font-weight: 600; font-size: 17px; }
.rt-card-card.good { background: color-mix(in oklab, var(--good) 20%, transparent); }
.rt-card-card.bad { background: color-mix(in oklab, var(--bad) 16%, transparent); }
.rt-toast { text-align: center; padding: 10px 14px; border-radius: 14px; font-weight: 800; font-size: 17px; animation: rt-pop .3s both; }
.rt-toast.good { background: color-mix(in oklab, var(--good) 22%, transparent); }
.rt-toast.bad { background: color-mix(in oklab, var(--bad) 18%, transparent); }

/* Practicing: the visitor's clue, what their bot teammates say, and their cards, under the lanes */
.rt-pad { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.4fr); align-items: center; gap: 14px 20px; padding: 14px 18px; border-radius: 20px;
  background: color-mix(in oklab, var(--c) 8%, var(--paper)); border: 2px dashed color-mix(in oklab, var(--c) 55%, transparent); }
@container (max-width: 820px) { .rt-pad { grid-template-columns: auto minmax(0, 1fr); } .rt-hand.pad { grid-column: 1 / -1; } }
.rt-pad-clue { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; animation: rt-pop .3s both; }
.rt-pad-clue .rt-clue-text { font-size: 18px; }
.rt-pad-talk { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.rt-pad .rt-talk { text-align: left; }
.rt-talk.yours { color: var(--ink); }
.rt-mates { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.rt-mates li { display: inline-flex; align-items: baseline; gap: 6px; padding: 6px 12px; border-radius: 14px 14px 14px 4px; background: var(--paper); border: 1px solid var(--line); font-weight: 600; animation: rt-pop .3s both; }
.rt-mates li.thinking { color: var(--soft); }
.rt-mates li.mine { border: 2px solid var(--good); background: color-mix(in oklab, var(--good) 16%, var(--paper)); }
.rt-hand.pad { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
.rt-hand.pad .rt-card { min-height: 72px; font-size: 19px; }

@media (max-width: 480px) { .rt-wrap { padding: 8px 8px 24px; } .rt-stage { border-radius: 20px; } }
@keyframes rt-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes rt-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes rt-flash { 0% { opacity: 0; } 8% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .rt-root *, .rt-root *::before, .rt-root *::after { animation-duration: .01ms !important; transition: none !important; }
  .rt-flash { animation: none; opacity: 0; }
}
`
