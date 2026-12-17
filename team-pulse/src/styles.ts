// The page's styles. Every colour is a Kunobi theme token, so the pulse follows light and dark mode.
// Coloured ink (cloud words, bars) is the chart colour mixed toward the text colour, so it stays
// readable on the page in both themes; text never sits on a bar.

export const CSS = `
.tp-root {
  --tp-ink: hsl(var(--foreground));
  --tp-soft: hsl(var(--muted-foreground));
  --tp-paper: hsl(var(--card));
  --tp-bg: hsl(var(--background));
  --tp-glass: hsl(var(--foreground) / 0.05);
  --tp-glass-2: hsl(var(--foreground) / 0.1);
  --tp-line: hsl(var(--foreground) / 0.12);
  --tp-brand: hsl(var(--primary));
  --tp-on-brand: hsl(var(--primary-foreground));
  --tp-bad: hsl(var(--destructive));
  --tp-display: Fraunces, Georgia, serif;
  --tp-round: Fredoka, Figtree, system-ui, sans-serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--tp-ink);
}
.tp-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.tp-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 58cqw, 720px);
  display: flex; flex-direction: column; padding: clamp(16px, 2.6cqw, 34px); box-sizing: border-box;
  background:
    radial-gradient(70% 60% at 100% 0%, hsl(var(--chart-4) / 0.20), transparent 65%),
    radial-gradient(70% 60% at 0% 100%, hsl(var(--chart-1) / 0.16), transparent 65%),
    var(--tp-paper);
  border: 1px solid var(--tp-line);
  box-shadow: 0 24px 60px hsl(var(--foreground) / 0.12);
}
.tp-stage.phone { min-height: 0; max-width: 520px; margin: 0 auto; gap: 14px; }
.tp-screen { flex: 1; display: flex; flex-direction: column; gap: 18px; }

/* Header and progress */
.tp-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.tp-chip { padding: 7px 14px; border-radius: 999px; background: var(--tp-glass); border: 1px solid var(--tp-line); font: 600 15px var(--tp-display); }
.tp-progress { display: flex; gap: 6px; }
.tp-progress i { width: 26px; height: 8px; border-radius: 99px; background: var(--tp-glass-2); transition: background .3s, width .3s; }
.tp-progress i.done { background: hsl(var(--foreground) / 0.35); }
.tp-progress i.on { width: 44px; background: var(--tp-brand); }

/* Buttons and fields */
.tp-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--tp-brand); color: var(--tp-on-brand); font: 700 17px Figtree, sans-serif; transition: transform .12s, opacity .2s; }
.tp-btn:hover { transform: translateY(-1px); }
.tp-btn:active { transform: translateY(1px); }
.tp-btn:disabled { opacity: .45; cursor: default; transform: none; }
.tp-btn.big { padding: 16px 28px; font-size: 20px; width: 100%; }
.tp-btn.ghost { background: var(--tp-glass); color: var(--tp-ink); border: 1px solid var(--tp-line); font-size: 15px; padding: 10px 16px; }
.tp-btn.ghost:hover { background: var(--tp-glass-2); }
.tp-btn.ghost[aria-pressed='true'] { border-color: var(--tp-brand); }
.tp-btn:focus-visible, .tp-choice:focus-visible, .tp-step:focus-visible, .tp-x:focus-visible { outline: 3px solid var(--tp-brand); outline-offset: 3px; }
.tp-field { display: flex; gap: 8px; width: 100%; }
.tp-field input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 52px; padding: 12px 16px; border-radius: 14px; border: 2px solid var(--tp-line); background: var(--tp-bg); color: var(--tp-ink); font: 600 18px Figtree, sans-serif; }
.tp-field input:focus { outline: none; border-color: var(--tp-brand); }
.tp-field.small { max-width: 420px; }
.tp-field.small input { min-height: 40px; padding: 8px 12px; font-size: 14px; }
.tp-status { color: var(--tp-soft); font-weight: 600; margin: 0; }
.tp-status.bad { color: var(--tp-bad); }
.tp-empty { color: var(--tp-soft); font-style: italic; text-align: center; }
.tp-pill { display: inline-grid; place-items: center; min-width: 28px; padding: 2px 10px; border-radius: 99px; background: var(--tp-glass-2); font: 700 14px Figtree, sans-serif; }
.tp-pill.big { font-size: 16px; padding: 6px 14px; }
.tp-kicker { font-weight: 700; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--tp-soft); }
.tp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* Lobby */
.tp-lobby { flex: 1; display: grid; grid-template-columns: 1.1fr 1fr; gap: clamp(18px, 3cqw, 40px); align-items: center; }
@container (max-width: 760px) { .tp-lobby { grid-template-columns: 1fr; } }
.tp-join { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.tp-link { font: 700 clamp(18px, 2.4cqw, 26px) Figtree, sans-serif; word-break: break-all; }
.tp-link.soft { color: var(--tp-soft); font-weight: 600; }
.tp-link.note { word-break: normal; }
.tp-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.tp-qr svg { width: clamp(120px, 16cqw, 180px); border-radius: 12px; }
.tp-qr-bg { fill: hsl(var(--background)); }
.tp-qr-dots { fill: hsl(var(--foreground)); }
.tp-qr figcaption { color: var(--tp-soft); font-weight: 600; max-width: 160px; }
.tp-title { margin: 6px 0 0; font: 800 clamp(34px, 5cqw, 60px)/1.02 var(--tp-display); letter-spacing: -0.02em; }
.tp-sub { margin: 0; font-size: clamp(16px, 1.8cqw, 20px); color: var(--tp-soft); max-width: 34ch; }
.tp-panel { display: flex; flex-direction: column; gap: 12px; padding: 22px; border-radius: 22px; background: var(--tp-glass); border: 1px solid var(--tp-line); }
.tp-panel h2 { margin: 6px 0 0; display: flex; align-items: center; gap: 10px; font: 700 18px Figtree, sans-serif; }
.tp-people { display: flex; flex-wrap: wrap; gap: 8px; min-height: 36px; }
.tp-person { padding: 6px 12px; border-radius: 99px; font-weight: 700; background: var(--tp-bg); border: 2px solid var(--c); animation: tp-pop .4s cubic-bezier(.3,1.6,.6,1) both; }
.tp-agenda { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
.tp-agenda li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 12px; background: var(--tp-bg); }
.tp-agenda span { flex: 1; font-weight: 600; }
.tp-agenda em { font-style: normal; font-size: 13px; color: var(--tp-soft); }
.tp-go { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }

/* A slide */
.tp-slide { flex: 1; display: flex; flex-direction: column; gap: 14px; animation: tp-in .45s ease both; }
.tp-slide-head { display: flex; flex-direction: column; gap: 8px; }
.tp-kind { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; color: var(--tp-soft); }
.tp-prompt { margin: 0; font: 800 clamp(30px, 4.4cqw, 54px)/1.05 var(--tp-display); letter-spacing: -0.02em; }
.tp-flags { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.tp-flag { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px; border: 1.5px dashed hsl(var(--foreground) / 0.4); font-weight: 700; font-size: 14px; }
.tp-flag.wide { margin: 0; justify-content: center; }
.tp-body { flex: 1; display: grid; gap: 18px; }
/* With bots, the host answers here too: their controls sit beside the results, as a phone would. */
.tp-body.with-pad { grid-template-columns: minmax(0, 1fr) minmax(280px, 360px); align-items: start; }
@container (max-width: 760px) { .tp-body.with-pad { grid-template-columns: 1fr; } }
.tp-pad { padding: 16px; border-radius: 20px; background: var(--tp-glass); border: 1px solid var(--tp-line); }
.tp-results { flex: 1; display: grid; align-items: center; min-height: 300px; }
.tp-hint { margin: 0; text-align: center; color: var(--tp-soft); font-weight: 600; }
.tp-curtain { justify-self: center; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 64px; border-radius: 28px; border: 2px dashed var(--tp-line); background: repeating-linear-gradient(-45deg, var(--tp-glass), var(--tp-glass) 12px, transparent 12px, transparent 24px); }
.tp-curtain b { font: 800 88px/1 var(--tp-display); }
.tp-curtain span { color: var(--tp-soft); font-weight: 700; }

/* Word cloud */
.tp-cloud svg { width: 100%; height: auto; max-height: 460px; display: block; overflow: visible; }
.tp-cloud.compact svg { max-height: 220px; }
.tp-cloud g { transition: transform .8s cubic-bezier(.3,1.2,.5,1); }
.tp-cloud text {
  font-family: var(--tp-round); font-weight: 600; text-anchor: middle; dominant-baseline: central;
  fill: color-mix(in oklab, var(--c) 72%, hsl(var(--foreground)));
  transition: font-size .6s ease; transform-box: fill-box; transform-origin: center;
  animation: tp-pop .55s cubic-bezier(.3,1.6,.6,1) both;
}

/* Bars: rows sit on a grid of fixed steps, so a row slides when the ranking changes. */
.tp-bars { --row: 66px; position: relative; margin: 0; padding: 0; list-style: none; height: calc(var(--rows) * var(--row)); }
.tp-bars.compact { --row: 48px; }
.tp-bars li {
  position: absolute; left: 0; right: 0; top: 0; height: calc(var(--row) - 10px);
  transform: translateY(calc(var(--y) * var(--row))); transition: transform .7s cubic-bezier(.3,1.2,.5,1);
  display: grid; grid-template-columns: 40px minmax(120px, 1.1fr) 2fr 9.5em; align-items: center; gap: 14px;
}
.tp-bars.compact li { grid-template-columns: 28px 1fr auto; grid-template-rows: auto 8px; gap: 2px 10px; }
.tp-bars.compact .tp-bar-track { grid-column: 2 / 4; grid-row: 2; height: 8px; }
.tp-bars.compact .tp-badge { grid-row: 1 / 3; width: 28px; height: 28px; font-size: 14px; }
.tp-badge { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--tp-bg); border: 2px solid var(--c); font: 700 18px var(--tp-round); }
.tp-bars li.lead .tp-badge { background: var(--c); color: hsl(var(--background)); }
.tp-bar-label { font-weight: 700; font-size: clamp(15px, 1.7cqw, 20px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tp-bar-track { height: 100%; max-height: 40px; border-radius: 10px; background: var(--tp-glass); overflow: hidden; }
.tp-bar-track i { display: block; height: 100%; border-radius: 10px; background: var(--c); transition: width .7s cubic-bezier(.3,1.2,.5,1); min-width: 4px; }
.tp-bar-num { text-align: right; font-variant-numeric: tabular-nums; color: var(--tp-soft); font-weight: 600; white-space: nowrap; }
.tp-bar-num b { color: var(--tp-ink); font-size: 1.15em; }

/* Summary */
.tp-summary { flex: 1; display: flex; flex-direction: column; gap: 14px; animation: tp-in .45s ease both; }
.tp-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
.tp-card { display: flex; flex-direction: column; gap: 10px; padding: 18px; border-radius: 20px; background: var(--tp-glass); border: 1px solid var(--tp-line); animation: tp-in .5s ease both; }
.tp-card h2 { margin: 0; font: 700 20px/1.15 var(--tp-display); }

/* Host bar */
.tp-hostbar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; padding-top: 12px; border-top: 1px solid var(--tp-line); }
.tp-grow { flex: 1; }

/* Phone */
.tp-phone, .tp-phone-card { display: flex; flex-direction: column; gap: 14px; animation: tp-in .35s ease both; }
.tp-phone-card { align-items: center; text-align: center; padding: 18px 4px; }
.tp-phone-card h1, .tp-join-box h1 { margin: 0; font: 800 28px/1.1 var(--tp-display); }
.tp-phone-card p { margin: 0; color: var(--tp-soft); font-weight: 600; }
.tp-join-box { display: flex; flex-direction: column; gap: 10px; width: 100%; align-items: center; }
.tp-hello { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; background: var(--c); color: hsl(var(--background)); font: 700 32px var(--tp-round); }
.tp-phone-prompt { margin: 0; font: 800 26px/1.12 var(--tp-display); }
.tp-mywords { margin: 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 8px; }
.tp-mywords li { display: inline-flex; align-items: center; gap: 4px; padding: 6px 6px 6px 14px; border-radius: 99px; background: var(--tp-glass-2); font: 600 18px var(--tp-round); animation: tp-pop .4s cubic-bezier(.3,1.6,.6,1) both; }
.tp-x { all: unset; cursor: pointer; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; }
.tp-x:hover { background: var(--tp-glass-2); }
.tp-choices { display: grid; gap: 10px; }
.tp-choice { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 10px 14px; border-radius: 16px; background: var(--tp-bg); border: 2px solid var(--tp-line); font-weight: 700; font-size: 17px; transition: border-color .2s, transform .12s; }
.tp-choice:active { transform: scale(.98); }
.tp-choice.on { border-color: var(--c); box-shadow: 0 0 0 3px color-mix(in oklab, var(--c) 30%, transparent); }
.tp-choice.on .tp-badge { background: var(--c); color: hsl(var(--background)); }
.tp-choice:disabled { cursor: default; opacity: .7; }
.tp-left { display: grid; grid-template-columns: auto 1fr; align-items: baseline; gap: 4px 10px; font-weight: 700; color: var(--tp-soft); }
.tp-left b { font: 800 36px var(--tp-display); color: var(--tp-ink); }
.tp-meter { grid-column: 1 / -1; height: 10px; border-radius: 99px; background: var(--tp-glass-2); overflow: hidden; }
.tp-meter i { display: block; height: 100%; background: var(--tp-brand); transition: width .3s; }
.tp-steppers { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.tp-steppers li { display: grid; grid-template-columns: 1fr 48px 48px 48px; align-items: center; gap: 6px; padding: 6px 6px 6px 14px; border-radius: 16px; background: var(--tp-bg); border: 2px solid var(--tp-line); border-left: 6px solid var(--c); }
.tp-step-label { font-weight: 700; }
.tp-step { all: unset; cursor: pointer; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 12px; background: var(--tp-glass-2); font: 700 24px Figtree, sans-serif; }
.tp-step:disabled { opacity: .35; cursor: default; }
.tp-step-value { text-align: center; font: 700 22px var(--tp-round); font-variant-numeric: tabular-nums; }

/* Notes under the stage */
.tp-notes { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; color: var(--tp-soft); }
@container (max-width: 700px) { .tp-notes { grid-template-columns: 1fr; } }
.tp-notes p { margin: 0; line-height: 1.5; }
.tp-notes p:only-child { grid-column: 1 / -1; }
.tp-notes b { color: var(--tp-ink); }

@keyframes tp-in { from { opacity: 0; transform: translateY(10px); } }
@keyframes tp-pop { from { opacity: 0; transform: scale(.4); } }
@media (prefers-reduced-motion: reduce) { .tp-root * { animation: none !important; transition: none !important; } }
`
