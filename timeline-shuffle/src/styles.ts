// The page's styles. Every colour is a Kunobi theme token, so the game follows light and dark mode.
// Player colours tint borders and backgrounds only; text stays in the theme's foreground for contrast,
// and every state (given, in place, moves, not placed) also has a word and an icon, never colour alone.

export const CSS = `
.ts-root {
  --ts-ink: hsl(var(--foreground));
  --ts-soft: hsl(var(--muted-foreground));
  --ts-paper: hsl(var(--card));
  --ts-bg: hsl(var(--background));
  --ts-glass: hsl(var(--foreground) / 0.05);
  --ts-glass-2: hsl(var(--foreground) / 0.1);
  --ts-line: hsl(var(--foreground) / 0.12);
  --ts-shadow: hsl(var(--foreground) / 0.14);
  --ts-brand: hsl(var(--primary));
  --ts-on-brand: hsl(var(--primary-foreground));
  --ts-rose: hsl(var(--chart-1));
  --ts-gold: hsl(var(--chart-4));
  --ts-good: hsl(var(--success));
  --ts-bad: hsl(var(--destructive));
  --ts-display: Fraunces, Georgia, serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--ts-ink);
}
.ts-wrap { width: min(var(--kunobi-prose-width, 1240px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.ts-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(560px, 58cqw, 760px);
  display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.6cqw, 32px); box-sizing: border-box;
  background:
    radial-gradient(70% 60% at 0% 0%, hsl(var(--chart-1) / 0.16), transparent 65%),
    radial-gradient(70% 60% at 100% 100%, hsl(var(--chart-4) / 0.16), transparent 65%),
    var(--ts-paper);
  border: 1px solid var(--ts-line); box-shadow: 0 24px 60px var(--ts-shadow);
}
.ts-stage::before { content: ''; position: absolute; inset: 12px; z-index: -1; pointer-events: none; border-radius: 20px; border: 1px dashed hsl(var(--foreground) / 0.1); }
.ts-stage.phone { min-height: 0; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.ts-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ts-top-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.ts-chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 999px; background: var(--ts-glass); border: 1px solid var(--ts-line); font-weight: 700; font-size: 14px; }
.ts-chip.brand { font: italic 600 16px var(--ts-display); }
.ts-icon { all: unset; cursor: pointer; height: 40px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--ts-glass); border: 1px solid var(--ts-line); font-size: 13px; font-weight: 600; }
.ts-icon:hover { background: var(--ts-glass-2); }
@container (max-width: 560px) { .ts-label { display: none; } }

.ts-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; padding: 12px 22px; border-radius: 14px; background: var(--ts-brand); color: var(--ts-on-brand); font: 700 17px Figtree, sans-serif; box-shadow: 0 10px 24px var(--ts-shadow); transition: transform .12s; }
.ts-btn:hover { transform: translateY(-2px); }
.ts-btn:active { transform: translateY(1px); }
.ts-btn:disabled { opacity: .45; cursor: default; transform: none; }
.ts-btn.big { padding: 14px 28px; font-size: 19px; }
.ts-btn.ghost { background: var(--ts-glass); color: var(--ts-ink); border: 1px solid var(--ts-line); box-shadow: none; font-size: 15px; }
.ts-btn.small { min-height: 40px; padding: 6px 12px; font-size: 14px; }
.ts-btn.ghost[aria-pressed='true'] { border-color: var(--ts-brand); background: color-mix(in oklab, var(--ts-brand) 14%, transparent); }
.ts-btn:focus-visible, .ts-icon:focus-visible, .ts-x:focus-visible, .ts-gap:focus-visible, .ts-hand-card:focus-visible { outline: 3px solid var(--ts-brand); outline-offset: 3px; }
.ts-field { display: flex; gap: 8px; width: 100%; max-width: 440px; }
.ts-field input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 48px; padding: 12px 16px; border-radius: 14px; border: 2px solid var(--ts-line); background: var(--ts-bg); color: var(--ts-ink); font: 600 17px Figtree, sans-serif; }
.ts-field input:focus { outline: none; border-color: var(--ts-brand); }
.ts-field.small input { min-height: 40px; padding: 8px 12px; font-size: 14px; }
.ts-status { color: var(--ts-soft); font-weight: 600; margin: 0; }
.ts-status.bad { color: var(--ts-bad); }
.ts-empty { color: var(--ts-soft); font-style: italic; }
.ts-kicker { text-transform: uppercase; letter-spacing: .14em; font-weight: 800; font-size: 13px; color: var(--ts-soft); }
.ts-avatar { flex: none; display: inline-grid; place-items: center; border-radius: 999px; background: color-mix(in oklch, var(--c) 80%, hsl(var(--foreground))); color: var(--ts-bg); font-weight: 800; line-height: 1; }
.ts-pill { display: inline-grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 99px; background: var(--ts-brand); color: var(--ts-on-brand); font: 800 16px Figtree, sans-serif; margin-left: 10px; }
.ts-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: auto; }
.ts-foot > :last-child { margin-left: auto; }
.ts-foot.center { justify-content: center; }
.ts-foot.center > :last-child { margin-left: 0; }

/* Lobby */
.ts-lobby { flex: 1; display: grid; grid-template-columns: 1.15fr 1fr; gap: 18px; }
@container (max-width: 820px) { .ts-lobby { grid-template-columns: 1fr; } }
.ts-join { display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: clamp(18px, 3cqw, 34px); border-radius: 22px; background: var(--ts-glass); border: 1px solid var(--ts-line); overflow: hidden; }
.ts-link { font: 700 clamp(20px, 3.2cqw, 34px)/1.15 Figtree, sans-serif; color: var(--ts-ink); word-break: break-all; }
.ts-link.soft { font-size: clamp(18px, 2.2cqw, 24px); word-break: normal; color: var(--ts-soft); }
.ts-qr { margin: 0; display: flex; align-items: center; gap: 14px; }
.ts-qr svg { width: clamp(110px, 15cqw, 170px); height: auto; border-radius: 12px; }
.ts-qr-bg { fill: var(--ts-bg); }
.ts-qr-dots { fill: var(--ts-ink); }
.ts-qr figcaption { font-weight: 600; color: var(--ts-soft); }
.ts-title { margin: 10px 0 0; font: italic 800 clamp(40px, 7cqw, 84px)/1 var(--ts-display); letter-spacing: -.02em; animation: ts-pop .7s cubic-bezier(.2,1.3,.4,1) both; }
.ts-sub { margin: 0; color: var(--ts-soft); font-weight: 600; font-size: 18px; max-width: 46ch; }
.ts-fan { list-style: none; margin: 18px 0 6px; padding: 0; height: 120px; position: relative; }
.ts-fan li { position: absolute; left: calc(50% - 60px); top: 10px; width: 120px; height: 96px; box-sizing: border-box; padding: 10px; border-radius: 14px; background: var(--ts-paper); border: 1px solid var(--ts-line); box-shadow: 0 8px 20px var(--ts-shadow); display: flex; flex-direction: column; gap: 4px; transform: translateX(calc(var(--i) * 70px)) rotate(calc(var(--i) * 7deg)); transform-origin: 50% 160%; animation: ts-deal .8s cubic-bezier(.2,1.2,.4,1) both; animation-delay: calc((var(--i) + 2) * .08s); }
.ts-fan span { font-size: 26px; }
.ts-fan b { font: 600 13px/1.2 var(--ts-display); }
.ts-panel { display: flex; flex-direction: column; gap: 14px; padding: clamp(16px, 2.4cqw, 26px); border-radius: 22px; background: var(--ts-paper); border: 1px solid var(--ts-line); }
.ts-panel h2 { margin: 0; display: flex; align-items: center; font: 700 24px var(--ts-display); }
.ts-people { flex: 1; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; min-height: 110px; }
.ts-person { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 12px; background: color-mix(in oklab, var(--c) 16%, transparent); border: 2px solid color-mix(in oklab, var(--c) 55%, transparent); font-weight: 800; font-size: 17px; animation: ts-pop .4s cubic-bezier(.2,1.5,.4,1) both; }
.ts-person.me { outline: 3px solid var(--ts-brand); outline-offset: 2px; }
.ts-x { all: unset; cursor: pointer; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 99px; color: var(--ts-soft); }
.ts-x:hover { background: var(--ts-glass-2); color: var(--ts-bad); }
.ts-hint { margin: 0; color: var(--ts-soft); font-size: 15px; }
.ts-go { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.ts-panel > .ts-go:last-child { align-items: flex-end; }

/* The timeline */
.ts-play { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.ts-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ts-heading h2 { margin: 0; font: italic 700 clamp(26px, 3.6cqw, 42px)/1.1 var(--ts-display); }
.ts-count { font-weight: 700; color: var(--ts-soft); font-size: 17px; }
.ts-score-chip { padding: 8px 16px; border-radius: 999px; background: color-mix(in oklab, var(--ts-good) 16%, transparent); border: 2px solid var(--ts-good); font-weight: 800; font-size: 18px; animation: ts-pop .5s both; }
.ts-axis { display: flex; align-items: center; gap: 10px; color: var(--ts-soft); font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: .1em; }
.ts-axis i { flex: 1; height: 2px; background: linear-gradient(90deg, var(--ts-line), var(--ts-rose)); position: relative; }
.ts-axis i::after { content: ''; position: absolute; right: -2px; top: -5px; border: 6px solid transparent; border-left: 8px solid var(--ts-rose); border-right: 0; }
.ts-line { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(176px, 100%), 1fr)); gap: 12px; }
.ts-card {
  position: relative; display: flex; flex-direction: column; gap: 6px; padding: 30px 14px 12px; min-height: 176px; box-sizing: border-box; border-radius: 16px;
  background: var(--ts-paper); border: 2px solid color-mix(in oklab, var(--c, var(--ts-line)) 45%, var(--ts-line));
  box-shadow: 0 8px 20px var(--ts-shadow); animation: ts-pop .45s cubic-bezier(.2,1.3,.4,1) both; transition: border-color .4s, box-shadow .4s, opacity .4s;
}
.ts-card.anchor { background: color-mix(in oklab, var(--ts-gold) 12%, var(--ts-paper)); border-style: dashed; border-color: var(--ts-gold); }
.ts-card.right { border-color: var(--ts-good); box-shadow: 0 0 0 4px color-mix(in oklab, var(--ts-good) 26%, transparent), 0 0 34px color-mix(in oklab, var(--ts-good) 45%, transparent); }
.ts-card.wrong, .ts-card.unplaced { border-color: var(--ts-bad); border-style: dashed; }
.ts-n { position: absolute; top: 8px; left: 12px; font: 700 13px Figtree, sans-serif; color: var(--ts-soft); }
.ts-plaque { position: absolute; top: -12px; right: 12px; width: 96px; height: 32px; perspective: 400px; }
.ts-face { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 10px; -webkit-backface-visibility: hidden; backface-visibility: hidden; font: 700 15px Figtree, sans-serif; transition: transform .7s cubic-bezier(.3,1.3,.5,1); box-shadow: 0 4px 10px var(--ts-shadow); }
.ts-face.front { background: var(--ts-ink); color: var(--ts-bg); font: italic 800 18px var(--ts-display); }
.ts-face.back { background: var(--ts-bg); color: var(--ts-ink); border: 2px solid var(--ts-ink); transform: rotateY(180deg); }
.ts-plaque.turned .front { transform: rotateY(-180deg); }
.ts-plaque.turned .back { transform: rotateY(0); }
.ts-card.right .ts-face.back { border-color: var(--ts-good); }
.ts-card.wrong .ts-face.back, .ts-card.unplaced .ts-face.back { border-color: var(--ts-bad); }
.ts-mark { font-size: 30px; line-height: 1; }
.ts-card-title { font: 700 17px/1.2 var(--ts-display); }
.ts-caption { font-size: 13.5px; line-height: 1.4; color: var(--ts-soft); flex: 1; }
.ts-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; min-height: 24px; }
.ts-owner { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 13px; min-width: 0; }
.ts-owner.soft { color: var(--ts-soft); font-style: italic; }
.ts-verdict { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 99px; font-weight: 800; font-size: 12px; animation: ts-pop .4s .3s both; }
.ts-verdict.right { background: var(--ts-good); color: hsl(var(--success-foreground)); }
.ts-verdict.wrong, .ts-verdict.unplaced { background: var(--ts-bad); color: hsl(var(--destructive-foreground)); }
.ts-hands { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.ts-hands li { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; border: 2px solid color-mix(in oklab, var(--c) 45%, transparent); font-weight: 700; font-size: 14px; }
.ts-hands li b { color: var(--ts-soft); }
.ts-hands li.done { background: color-mix(in oklab, var(--c) 14%, transparent); }

/* Credits */
.ts-final { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
.ts-big-score { margin: 0; font: italic 800 clamp(70px, 13cqw, 150px)/1 var(--ts-display); color: var(--ts-rose); animation: ts-pop .8s cubic-bezier(.2,1.6,.4,1) both; }
.ts-big-score small { font-size: .4em; color: var(--ts-soft); margin-left: 8px; }
.ts-fair { margin: 0; color: var(--ts-soft); font-size: 14px; max-width: 56ch; }
.ts-credits { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 640px; }
.ts-credits li { display: flex; align-items: center; gap: 12px; padding: 10px 16px; border-radius: 16px; background: var(--ts-paper); border: 1px solid var(--ts-line); text-align: left; animation: ts-rise .5s cubic-bezier(.2,1.2,.4,1) both; }
.ts-name { flex: 1; font-weight: 800; font-size: 18px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ts-tally { font-weight: 700; color: var(--ts-soft); }
.ts-dots { display: inline-flex; gap: 4px; }
.ts-dots i { width: 12px; height: 12px; border-radius: 99px; border: 2px solid var(--ts-line); box-sizing: border-box; }
.ts-dots i.on { background: var(--ts-good); border-color: var(--ts-good); }

/* Phone */
.ts-phone { display: flex; flex-direction: column; gap: 10px; }
.ts-phone h2 { margin: 6px 0 0; font: italic 700 24px var(--ts-display); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.ts-phone h2 small { font: 600 13px Figtree, sans-serif; color: var(--ts-soft); }
.ts-phone-note { margin: 0; color: var(--ts-soft); font-weight: 600; }
.ts-hand { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.ts-hand-card { all: unset; box-sizing: border-box; cursor: pointer; display: flex; flex-direction: column; gap: 4px; padding: 12px; min-height: 96px; border-radius: 14px; background: var(--ts-bg); border: 2px solid var(--ts-line); box-shadow: 0 6px 14px var(--ts-shadow); transition: transform .15s; }
.ts-hand-card span { font-size: 24px; }
.ts-hand-card b { font: 700 16px/1.2 var(--ts-display); }
.ts-hand-card small { font-size: 12.5px; color: var(--ts-soft); }
.ts-hand-card.picked { border-color: var(--ts-brand); transform: translateY(-4px); box-shadow: 0 0 0 3px color-mix(in oklab, var(--ts-brand) 30%, transparent); }
.ts-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.ts-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--ts-bg); border: 2px solid color-mix(in oklab, var(--c, var(--ts-line)) 40%, var(--ts-line)); }
.ts-row.mine { background: color-mix(in oklab, var(--c) 10%, var(--ts-bg)); }
.ts-row.picked { border-color: var(--ts-brand); border-style: dashed; }
.ts-row-mark { font-size: 22px; }
.ts-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ts-row-text b { font: 700 15px/1.2 var(--ts-display); }
.ts-row-text small { color: var(--ts-soft); font-size: 13px; }
.ts-row-tools { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.ts-gap { all: unset; box-sizing: border-box; cursor: pointer; width: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 12px; border: 2px dashed var(--ts-brand); color: var(--ts-ink); font-weight: 800; background: color-mix(in oklab, var(--ts-brand) 8%, transparent); animation: ts-pop .3s both; }
.ts-gap:hover { background: color-mix(in oklab, var(--ts-brand) 18%, transparent); }
/* Practicing on the big screen: the hand over the timeline, and each gap a whole cell to drop into. */
.ts-pad { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border-radius: 18px; background: var(--ts-glass); border: 1px solid var(--ts-line); }
.ts-pad h2 { margin: 0; font: italic 700 20px var(--ts-display); }
.ts-gap-cell { display: flex; min-height: 176px; }
.ts-gap-cell .ts-gap { min-height: 100%; }
.ts-card .ts-row-tools { width: 100%; justify-content: flex-start; }
.ts-phone-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 28px 18px; animation: ts-pop .45s cubic-bezier(.2,1.4,.4,1) both; }
.ts-phone-card h1 { margin: 0; font: italic 800 clamp(28px, 7cqw, 42px)/1.1 var(--ts-display); }
.ts-phone-card p { margin: 0; color: var(--ts-soft); font-weight: 600; font-size: 17px; }
.ts-mine { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; width: 100%; max-width: 420px; }
.ts-mine li { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; border: 2px solid var(--ts-good); text-align: left; }
.ts-mine li.wrong { border-color: var(--ts-bad); border-style: dashed; }
.ts-mine li > span:not(.sr) { flex: 1; font-weight: 700; }
.ts-mine li b { color: var(--ts-soft); }

.ts-note { margin: 16px 0 0; color: var(--ts-soft); font-size: 14px; line-height: 1.55; }
.ts-note b { color: var(--ts-ink); }

@keyframes ts-pop { from { opacity: 0; transform: scale(.88); } to { opacity: 1; transform: none; } }
@keyframes ts-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
@keyframes ts-deal { from { opacity: 0; transform: translateY(40px) rotate(0); } }
@media (prefers-reduced-motion: reduce) {
  .ts-root *, .ts-root *::before, .ts-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition: none !important; }
}
`
