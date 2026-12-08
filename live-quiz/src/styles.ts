// The page's styles. Every colour is a Kunobi theme token, so the quiz follows light and dark mode.
// A tile's ink is the page background and its fill is the tile colour mixed toward the text colour:
// darker in a light theme, lighter in a dark one, so the words on it stay readable in both.

export const CSS = `
.lq-root {
  --lq-ink: hsl(var(--foreground));
  --lq-soft: hsl(var(--muted-foreground));
  --lq-paper: hsl(var(--card));
  --lq-bg: hsl(var(--background));
  --lq-glass: hsl(var(--foreground) / 0.06);
  --lq-glass-2: hsl(var(--foreground) / 0.11);
  --lq-line: hsl(var(--foreground) / 0.12);
  --lq-shadow: hsl(var(--foreground) / 0.16);
  --lq-brand: hsl(var(--chart-6));
  --lq-hot: hsl(var(--chart-1));
  --lq-good: hsl(var(--success));
  --lq-bad: hsl(var(--destructive));
  --lq-display: Parkinsans, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--lq-ink);
}
.lq-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.lq-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 60cqw, 720px);
  display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.6cqw, 32px); box-sizing: border-box;
  background:
    radial-gradient(90% 70% at 0% 0%, hsl(var(--chart-6) / 0.30), transparent 60%),
    radial-gradient(80% 70% at 100% 100%, hsl(var(--chart-2) / 0.24), transparent 60%),
    radial-gradient(50% 40% at 90% 0%, hsl(var(--chart-1) / 0.18), transparent 60%),
    var(--lq-paper);
  border: 1px solid var(--lq-line);
  box-shadow: 0 24px 60px var(--lq-shadow);
}
.lq-stage::before {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .5;
  background-image: radial-gradient(hsl(var(--foreground) / 0.08) 1.2px, transparent 1.4px);
  background-size: 22px 22px;
}
.lq-stage.phone { min-height: 0; }

/* Header */
.lq-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lq-top-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.lq-chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; background: var(--lq-glass); border: 1px solid var(--lq-line); font-weight: 700; font-size: 14px; max-width: 100%; }
.lq-chip > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lq-chip.brand { color: var(--lq-brand); font-family: var(--lq-display); }
.lq-chip.brand span { color: var(--lq-ink); }
.lq-count { font-size: 14px; font-weight: 700; color: var(--lq-soft); }
.lq-icon { all: unset; cursor: pointer; height: 36px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--lq-glass); border: 1px solid var(--lq-line); font-size: 13px; font-weight: 600; }
.lq-icon:hover { background: var(--lq-glass-2); }
.lq-icon.on { color: var(--lq-brand); }
@container (max-width: 560px) { .lq-label { display: none; } }

/* Buttons and fields */
.lq-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 22px; border-radius: 14px; background: var(--lq-brand); color: var(--lq-bg); font: 800 17px var(--lq-display); box-shadow: 0 6px 0 hsl(var(--chart-6) / 0.45), 0 14px 28px hsl(var(--chart-6) / 0.3); transition: transform .12s, box-shadow .12s; }
.lq-btn:hover { transform: translateY(-2px); }
.lq-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 hsl(var(--chart-6) / 0.45); }
.lq-btn:disabled { opacity: .45; cursor: default; transform: none; }
.lq-btn.big { padding: 17px 30px; font-size: 21px; }
.lq-btn.ghost { background: var(--lq-glass); color: var(--lq-ink); border: 1px solid var(--lq-line); box-shadow: none; font-size: 15px; padding: 10px 16px; }
.lq-btn.ghost:hover { background: var(--lq-glass-2); }
.lq-btn:focus-visible, .lq-tile:focus-visible, .lq-icon:focus-visible, .lq-x:focus-visible, .lq-toggle button:focus-visible { outline: 3px solid var(--lq-brand); outline-offset: 3px; }
.lq-field { display: flex; gap: 8px; width: 100%; max-width: 420px; }
.lq-field input { flex: 1; min-width: 0; box-sizing: border-box; padding: 13px 16px; border-radius: 14px; border: 2px solid var(--lq-line); background: var(--lq-bg); color: var(--lq-ink); font: 600 17px Figtree, sans-serif; }
.lq-field input:focus { outline: none; border-color: var(--lq-brand); }
.lq-field.small input { padding: 9px 12px; font-size: 14px; }
.lq-status { color: var(--lq-soft); font-weight: 600; }
.lq-status.bad { color: var(--lq-bad); }
.lq-empty { color: var(--lq-soft); font-style: italic; }
.lq-kicker { text-transform: uppercase; letter-spacing: .12em; font-weight: 800; font-size: 13px; color: var(--lq-soft); }
.lq-avatar { flex: none; display: inline-grid; place-items: center; border-radius: 999px; background: color-mix(in oklch, var(--c) 86%, hsl(var(--foreground))); color: var(--lq-bg); font-family: var(--lq-display); font-weight: 800; line-height: 1; box-shadow: 0 0 0 3px color-mix(in oklab, var(--c) 30%, transparent); }
.lq-pill { display: inline-grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 99px; background: var(--lq-brand); color: var(--lq-bg); font: 800 16px var(--lq-display); margin-left: 10px; }

/* Lobby */
.lq-lobby { flex: 1; display: grid; grid-template-columns: 1.1fr 1fr; gap: 18px; align-items: stretch; }
@container (max-width: 820px) { .lq-lobby { grid-template-columns: 1fr; } }
.lq-join { display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: clamp(18px, 3cqw, 34px); border-radius: 22px; background: var(--lq-glass); border: 1px solid var(--lq-line); }
.lq-link { font: 800 clamp(22px, 3.6cqw, 40px)/1.1 var(--lq-display); color: var(--lq-brand); word-break: break-all; }
.lq-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.lq-qr svg { width: clamp(110px, 16cqw, 180px); height: auto; border-radius: 12px; }
.lq-qr-bg { fill: var(--lq-bg); }
.lq-qr-dots { fill: var(--lq-ink); }
.lq-qr figcaption { font: 600 clamp(14px, 1.6cqw, 18px)/1.3 var(--lq-display); color: var(--lq-soft); }
.lq-link.soft { font-size: clamp(18px, 2.4cqw, 26px); color: var(--lq-ink); word-break: normal; }
.lq-title { margin: 18px 0 0; font: 800 clamp(34px, 6cqw, 72px)/1 var(--lq-display); letter-spacing: -.02em; animation: lq-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
.lq-sub { margin: 0; color: var(--lq-soft); font-weight: 600; font-size: 17px; }
.lq-panel { display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.4cqw, 26px); border-radius: 22px; background: var(--lq-paper); border: 1px solid var(--lq-line); }
.lq-panel h2 { margin: 0; display: flex; align-items: center; font: 800 22px var(--lq-display); }
.lq-people { flex: 1; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; min-height: 120px; }
.lq-person { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 12px; background: color-mix(in oklab, var(--c) 18%, transparent); border: 2px solid color-mix(in oklab, var(--c) 55%, transparent); font-weight: 800; font-size: 17px; animation: lq-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.lq-person.me { outline: 3px solid var(--lq-brand); outline-offset: 2px; }
.lq-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 99px; color: var(--lq-soft); }
.lq-x:hover { background: var(--lq-glass-2); color: var(--lq-bad); }
.lq-go { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.lq-toggle { display: inline-flex; padding: 4px; border-radius: 12px; background: var(--lq-glass); border: 1px solid var(--lq-line); }
.lq-toggle button { all: unset; cursor: pointer; padding: 8px 14px; border-radius: 9px; font-weight: 700; font-size: 14px; color: var(--lq-soft); }
.lq-toggle button.on { background: var(--lq-paper); color: var(--lq-ink); box-shadow: 0 2px 8px var(--lq-shadow); }

/* Question */
.lq-play { flex: 1; display: flex; flex-direction: column; gap: 14px; }
.lq-question { padding: clamp(16px, 2.6cqw, 28px); border-radius: 20px; background: var(--lq-paper); border: 1px solid var(--lq-line); box-shadow: 0 10px 30px var(--lq-shadow); text-align: center; animation: lq-pop .45s cubic-bezier(.2,1.3,.4,1) both; }
.lq-question h2 { margin: 0; font: 800 clamp(24px, 3.6cqw, 42px)/1.15 var(--lq-display); text-wrap: balance; }
.lq-ready { align-self: center; display: flex; flex-direction: column; align-items: center; gap: 14px; margin: auto; font: 800 22px var(--lq-display); color: var(--lq-soft); }
.lq-ready i { display: block; width: min(320px, 60cqw); height: 10px; border-radius: 99px; background: var(--lq-glass-2); position: relative; overflow: hidden; }
.lq-ready i::after { content: ''; position: absolute; inset: 0; background: var(--lq-brand); transform-origin: left; animation: lq-fill linear both; animation-duration: inherit; }
.lq-meter { display: flex; align-items: center; justify-content: space-between; }
.lq-answers { display: flex; flex-direction: column; align-items: center; font-weight: 700; color: var(--lq-soft); font-size: 13px; text-transform: uppercase; letter-spacing: .08em; }
.lq-answers b { font: 800 34px var(--lq-display); color: var(--lq-ink); letter-spacing: 0; }
.lq-timer { position: relative; width: 72px; height: 72px; display: grid; place-items: center; }
.lq-timer svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.lq-timer .track { fill: var(--lq-paper); stroke: var(--lq-glass-2); stroke-width: 6; }
.lq-timer .arc { fill: none; stroke: var(--lq-brand); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset .1s linear; }
.lq-timer span { position: relative; font: 800 26px var(--lq-display); }
.lq-timer.urgent .arc { stroke: var(--lq-hot); }
.lq-timer.urgent span { color: var(--lq-hot); animation: lq-beat 1s ease-in-out infinite; }

.lq-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; flex: 1; }
.lq-tile {
  all: unset; box-sizing: border-box; position: relative; display: flex; align-items: center; gap: 14px; min-height: 92px; padding: 18px 20px; border-radius: 18px; overflow: hidden;
  --fill: color-mix(in oklch, var(--t) 86%, hsl(var(--foreground)));
  background: var(--fill); color: var(--lq-bg); text-shadow: 0 1px 2px hsl(var(--foreground) / 0.3);
  box-shadow: 0 6px 0 color-mix(in oklab, var(--fill) 70%, hsl(var(--foreground))), 0 14px 26px var(--lq-shadow);
  font: 800 clamp(17px, 2.2cqw, 26px)/1.2 var(--lq-display);
  animation: lq-grow .4s cubic-bezier(.2,1.4,.4,1) backwards; transition: transform .12s, opacity .25s, filter .25s;
}
.lq-tile.open { cursor: pointer; }
.lq-tile.open:hover { transform: translateY(-3px); }
.lq-tile.open:active { transform: translateY(4px); box-shadow: 0 2px 0 color-mix(in oklab, var(--fill) 70%, hsl(var(--foreground))); }
.lq-tile.dim { opacity: .32; filter: saturate(.4); }
.lq-tile.chosen { outline: 4px solid var(--lq-ink); outline-offset: 3px; }
.lq-tile.right { outline: 5px solid var(--lq-good); outline-offset: 3px; }
.lq-shape { flex: none; filter: drop-shadow(0 2px 0 hsl(var(--foreground) / 0.25)); }
.lq-letter { flex: none; font-size: 14px; opacity: .75; }
.lq-tile-text { flex: 1; min-width: 0; }
.lq-tile-count { flex: none; font-size: 26px; }
.lq-bar { position: absolute; left: 0; bottom: 0; height: 8px; background: var(--lq-bg); opacity: .7; transform-origin: left; animation: lq-fill .8s cubic-bezier(.2,.8,.2,1) both; }
.lq-check { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 99px; background: var(--lq-good); color: hsl(var(--success-foreground)); }
.lq-fact { padding: 12px 16px; border-radius: 14px; background: var(--lq-glass); border: 1px solid var(--lq-line); font-size: 16px; animation: lq-rise .4s .2s both; }
.lq-fact span { display: block; font-weight: 800; color: var(--lq-brand); font-size: 13px; text-transform: uppercase; letter-spacing: .1em; margin-bottom: 2px; }
.lq-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lq-foot.center { justify-content: center; }

/* Scoreboard */
.lq-board { flex: 1; display: flex; flex-direction: column; gap: 14px; max-width: 760px; width: 100%; margin: 0 auto; }
.lq-board-title { margin: 6px 0 4px; text-align: center; font: 800 clamp(30px, 4.6cqw, 52px) var(--lq-display); animation: lq-pop .5s both; }
.lq-table { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.lq-table li { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-radius: 16px; background: var(--lq-paper); border: 1px solid var(--lq-line); box-shadow: 0 6px 18px var(--lq-shadow); font-size: 20px; animation: lq-slide .5s cubic-bezier(.2,1.2,.4,1) both; }
.lq-table li.lead { background: color-mix(in oklab, var(--lq-brand) 16%, var(--lq-paper)); border-color: var(--lq-brand); }
.lq-place { width: 28px; font: 800 22px var(--lq-display); color: var(--lq-soft); }
.lq-name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lq-streak { display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px; border-radius: 99px; background: color-mix(in oklab, var(--lq-hot) 20%, transparent); color: var(--lq-hot); font: 800 13px Figtree, sans-serif; font-style: normal; }
.lq-move { width: 44px; font-weight: 800; font-size: 14px; color: var(--lq-soft); text-align: right; }
.lq-move.up { color: var(--lq-good); }
.lq-move.down { color: var(--lq-bad); }
.lq-gain { font-weight: 800; font-size: 15px; color: var(--lq-good); }
.lq-score { min-width: 70px; text-align: right; font: 800 24px var(--lq-display); font-variant-numeric: tabular-nums; }
.lq-more { margin: 0; text-align: center; color: var(--lq-soft); font-weight: 600; }

/* Podium */
.lq-final { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.lq-winner { margin: 0; font: 800 clamp(40px, 7cqw, 80px)/1 var(--lq-display); color: var(--lq-brand); animation: lq-pop .7s cubic-bezier(.2,1.6,.4,1) both; }
.lq-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 170px)); align-items: end; gap: 12px; margin-top: 12px; }
.lq-step { display: flex; flex-direction: column; align-items: center; gap: 6px; animation: lq-rise .6s cubic-bezier(.2,1.2,.4,1) both; }
.lq-step.p1 { animation-delay: .9s; } .lq-step.p2 { animation-delay: .5s; } .lq-step.p3 { animation-delay: .2s; }
.lq-step-name { font-weight: 800; font-size: 18px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lq-step-score { font: 800 18px var(--lq-display); color: var(--lq-soft); }
.lq-block { width: 100%; display: grid; place-items: start center; padding-top: 10px; border-radius: 14px 14px 4px 4px; background: color-mix(in oklab, var(--c) 70%, hsl(var(--foreground))); color: var(--lq-bg); font: 800 34px var(--lq-display); }
.lq-step.p1 .lq-block { height: 150px; } .lq-step.p2 .lq-block { height: 110px; } .lq-step.p3 .lq-block { height: 80px; }
.lq-rest { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; color: var(--lq-soft); font-weight: 600; }

/* Phone */
.lq-phone-play { flex: 1; display: flex; flex-direction: column; gap: 14px; }
.lq-phone-play .lq-timer { align-self: center; }
.lq-phone-play .lq-tiles { grid-template-columns: 1fr 1fr; }
.lq-phone-play .lq-tile { min-height: 120px; flex-direction: column; justify-content: center; text-align: center; font-size: 18px; }
.lq-phone-q { text-align: center; }
.lq-phone-q h2 { margin: 6px 0 0; font: 800 clamp(20px, 5cqw, 30px)/1.2 var(--lq-display); text-wrap: balance; }
.lq-phone-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 28px 18px; border-radius: 22px; animation: lq-pop .45s cubic-bezier(.2,1.4,.4,1) both; }
.lq-phone-card h1 { margin: 0; font: 800 clamp(28px, 7cqw, 44px)/1.1 var(--lq-display); }
.lq-phone-card p { margin: 0; color: var(--lq-soft); font-weight: 600; font-size: 17px; }
.lq-phone-card.locked { color: color-mix(in oklch, var(--t) 86%, hsl(var(--foreground))); }
.lq-phone-card.locked h1 { color: var(--lq-ink); }
.lq-phone-card.result.good { background: color-mix(in oklab, var(--lq-good) 22%, transparent); }
.lq-phone-card.result.bad { background: color-mix(in oklab, var(--lq-bad) 18%, transparent); }
.lq-big { font: 800 clamp(40px, 12cqw, 64px) var(--lq-display); font-variant-numeric: tabular-nums; }

/* Notes under the stage */
.lq-notes { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
.lq-note { margin: 0; color: var(--lq-soft); font-size: 14px; line-height: 1.55; }
.lq-note b { color: var(--lq-ink); }
.lq-note code { font-size: 13px; }
.lq-prompt { display: inline-block; margin: 4px 6px 0 0; padding: 3px 10px; border-radius: 99px; background: var(--lq-glass); border: 1px solid var(--lq-line); color: var(--lq-ink); }

@keyframes lq-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes lq-grow { from { transform: scale(.85); } }
@keyframes lq-rise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
@keyframes lq-slide { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: none; } }
@keyframes lq-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes lq-beat { 50% { transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .lq-root *, .lq-root *::before, .lq-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition: none !important; }
}
`
