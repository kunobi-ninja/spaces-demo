/*
 * The page's look. Every colour comes from the Kunobi theme: the festive art palette (--xmas-*) is
 * defined once below, mapped onto theme tokens, and the rest of the CSS only uses --xmas-*.
 * Red is the theme's destructive colour, green its success, gold its warning. "Light" and "dark"
 * are the theme's background and foreground, swapped in dark mode, so the snow stays white and the
 * night stays dark in both modes.
 */
export const CSS = `
.sl {
  --xmas-light: hsl(var(--background));
  --xmas-dark: hsl(var(--foreground));
  --xmas-red: hsl(var(--destructive));
  --xmas-green: hsl(var(--success));
  --xmas-gold: hsl(var(--warning));
  --xmas-blue: hsl(var(--info, var(--chart-1)));
  --xmas-night: color-mix(in oklab, var(--xmas-dark) 80%, var(--xmas-blue));
  --xmas-horizon: color-mix(in oklab, var(--xmas-dark) 58%, var(--xmas-blue));
  --xmas-snow: var(--xmas-light);
  --xmas-paper: color-mix(in oklab, var(--xmas-light) 92%, var(--xmas-gold));
  --xmas-paper-edge: color-mix(in oklab, var(--xmas-light) 78%, var(--xmas-gold));
  --xmas-ink: color-mix(in oklab, var(--xmas-dark) 88%, var(--xmas-blue));
  --xmas-ink-soft: color-mix(in oklab, var(--xmas-ink) 62%, var(--xmas-paper));
  --xmas-rule: color-mix(in oklab, var(--xmas-blue) 22%, var(--xmas-paper));
  --xmas-skin: color-mix(in oklab, color-mix(in oklab, var(--xmas-light) 82%, var(--xmas-gold)) 90%, var(--xmas-red));
  --xmas-pine: color-mix(in oklab, var(--xmas-green) 55%, var(--xmas-dark));
  --xmas-glow: color-mix(in oklab, var(--xmas-gold) 40%, transparent);
  --xmas-shadow: color-mix(in oklab, var(--xmas-dark) 45%, transparent);
  --hand-kid: Fredoka, 'Comic Sans MS', system-ui, sans-serif;
  --hand-santa: Fraunces, Georgia, serif;
  --ui: Figtree, system-ui, sans-serif;
  position: relative;
  min-height: min(100dvh, 1000px);
  min-height: max(640px, min(100dvh, 1000px));
  overflow: hidden;
  border-radius: 20px;
  isolation: isolate;
  background: linear-gradient(to bottom, var(--xmas-night) 0%, var(--xmas-night) 45%, var(--xmas-horizon) 100%);
  color: var(--xmas-snow);
  font-family: var(--ui);
  -webkit-tap-highlight-color: transparent;
}
.dark .sl {
  --xmas-light: hsl(var(--foreground));
  --xmas-dark: hsl(var(--background));
}
.sl *, .sl *::before, .sl *::after { box-sizing: border-box; }
.sl .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* ── The sky: stars, moon, snow, hills and a little village ── */
.sl-sky { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.sl-star { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: var(--xmas-snow); animation: sl-twinkle var(--tw, 3s) ease-in-out infinite; animation-delay: var(--td, 0s); }
@keyframes sl-twinkle { 0%, 100% { opacity: .25; transform: scale(.8) } 50% { opacity: 1; transform: scale(1.25) } }
.sl-moon { position: absolute; right: 12%; top: 9%; width: clamp(70px, 13vw, 130px); aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle at 38% 36%, var(--xmas-snow) 0 55%, color-mix(in oklab, var(--xmas-snow) 80%, var(--xmas-gold)) 100%);
  box-shadow: 0 0 40px 10px var(--xmas-glow), 0 0 120px 40px color-mix(in oklab, var(--xmas-gold) 18%, transparent); }
.sl-snow { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--xmas-snow); }
.sl-hills { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 34%; min-height: 150px; }
.sl-hills .far { fill: color-mix(in oklab, var(--xmas-snow) 55%, var(--xmas-horizon)); }
.sl-hills .near { fill: var(--xmas-snow); }
.sl-hills .tree { fill: var(--xmas-pine); }
.sl-hills .house { fill: color-mix(in oklab, var(--xmas-red) 55%, var(--xmas-dark)); }
.sl-hills .roof { fill: var(--xmas-snow); }
.sl-hills .win { fill: var(--xmas-gold); animation: sl-flicker 4s ease-in-out infinite; }
.sl-hills .smoke { fill: color-mix(in oklab, var(--xmas-snow) 50%, transparent); }
@keyframes sl-flicker { 0%, 100% { opacity: 1 } 45% { opacity: .82 } 50% { opacity: .95 } }
.sl-sleigh { position: absolute; top: 14%; left: 0; width: clamp(180px, 30vw, 300px); color: var(--xmas-night); animation: sl-fly 14s linear infinite; animation-delay: var(--sd, 1.5s); opacity: 0; }
.sl-sleigh .trail { fill: var(--xmas-gold); }
@keyframes sl-fly {
  0% { transform: translate(-40vw, 18vh) rotate(-8deg); opacity: 0 }
  4% { opacity: 1 }
  40% { transform: translate(110vw, -6vh) rotate(-8deg); opacity: 1 }
  41%, 100% { transform: translate(110vw, -6vh) rotate(-8deg); opacity: 0 }
}

/* ── Shared pieces ── */
.sl-scene { position: relative; min-height: inherit; display: flex; flex-direction: column; align-items: center; padding: 20px 16px 28px; }
.sl-top { position: relative; z-index: 3; align-self: stretch; display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 40px; }
.sl-icon { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; min-width: 38px; padding: 0 12px; border-radius: 999px; font: 600 14px var(--ui); color: var(--xmas-snow); background: color-mix(in oklab, var(--xmas-snow) 14%, transparent); transition: background .2s; }
.sl-icon:hover, .sl-icon:focus-visible { background: color-mix(in oklab, var(--xmas-snow) 26%, transparent); }
.sl-icon:focus-visible, .sl-btn:focus-visible { outline: 2px solid var(--xmas-gold); outline-offset: 3px; }
.sl-btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 52px; padding: 0 26px; border-radius: 999px; font: 700 17px var(--ui); text-align: center; transition: transform .2s, box-shadow .2s, background .2s, opacity .2s; }
.sl-btn.festive { color: var(--xmas-light); background: var(--xmas-red); box-shadow: 0 10px 30px -8px color-mix(in oklab, var(--xmas-red) 80%, transparent), inset 0 -3px 0 color-mix(in oklab, var(--xmas-dark) 25%, transparent); }
.sl-btn.festive:hover:not([aria-disabled=true]) { transform: translateY(-2px) scale(1.02); }
.sl-btn.gold { color: var(--xmas-dark); background: var(--xmas-gold); box-shadow: 0 10px 30px -8px var(--xmas-glow); }
.sl-btn.gold:hover { transform: translateY(-2px) scale(1.02); }
.sl-btn.ghost { color: var(--xmas-snow); box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--xmas-snow) 45%, transparent); }
.sl-btn.ghost:hover { background: color-mix(in oklab, var(--xmas-snow) 12%, transparent); }
.sl-btn[aria-disabled=true] { opacity: .55; cursor: not-allowed; }
.sl-btn svg, .sl-icon svg { width: 20px; height: 20px; flex: none; }

/* ── Title ── */
.sl-hero { position: relative; z-index: 2; margin: auto 0; padding: 6vh 0 18vh; max-width: 640px; text-align: center; display: flex; flex-direction: column; align-items: center; }
.sl-eyebrow { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 14px; padding: 6px 14px; border-radius: 999px; font: 700 13px var(--ui); letter-spacing: .12em; text-transform: uppercase; color: var(--xmas-gold); background: color-mix(in oklab, var(--xmas-gold) 14%, transparent); animation: sl-rise .8s .1s both; }
.sl-h1 { margin: 0; font: 800 clamp(48px, 11vw, 104px)/.95 var(--hand-santa); letter-spacing: -.02em; color: var(--xmas-snow); text-shadow: 0 4px 30px var(--xmas-shadow); animation: sl-rise .9s .25s both; }
.sl-h1 em { display: block; font-style: italic; font-weight: 600; color: var(--xmas-gold); }
.sl-lede { margin: 18px 0 30px; max-width: 30em; font: 400 clamp(16px, 2.2vw, 19px)/1.5 var(--ui); color: color-mix(in oklab, var(--xmas-snow) 82%, transparent); animation: sl-rise .9s .45s both; }
.sl-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; animation: sl-rise .9s .6s both; }
@keyframes sl-rise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }

/* ── Paper (the child's letter and Santa's reply) ── */
.sl-frame { position: relative; z-index: 2; width: min(620px, 100%); padding: 10px; border-radius: 6px;
  background: repeating-linear-gradient(135deg, var(--xmas-red) 0 14px, var(--xmas-paper) 14px 22px, var(--xmas-green) 22px 36px, var(--xmas-paper) 36px 44px);
  box-shadow: 0 30px 60px -20px var(--xmas-shadow), 0 2px 0 color-mix(in oklab, var(--xmas-dark) 10%, transparent); }
.sl-paper { position: relative; padding: 26px 26px 30px 44px; color: var(--xmas-ink); background-color: var(--xmas-paper);
  background-image: linear-gradient(to right, transparent 30px, color-mix(in oklab, var(--xmas-red) 45%, transparent) 30px 31.5px, transparent 31.5px),
    repeating-linear-gradient(to bottom, transparent 0 35px, var(--xmas-rule) 35px 36px);
  background-position: 0 0, 0 14px; }
.sl-dear { margin: 0 0 8px; font: 600 clamp(30px, 6vw, 40px)/1.1 var(--hand-kid); color: var(--xmas-red); }
.sl-line { margin: 14px 0 0; font: 500 19px/36px var(--hand-kid); }
.sl-field { all: unset; box-sizing: border-box; display: inline-block; min-width: 0; padding: 0 4px; border-bottom: 2px dashed color-mix(in oklab, var(--xmas-ink) 35%, transparent); font: 600 21px/34px var(--hand-kid); color: color-mix(in oklab, var(--xmas-blue) 55%, var(--xmas-ink)); caret-color: var(--xmas-red); transition: border-color .2s, background .2s; }
.sl-field::placeholder, .sl-note::placeholder { color: var(--xmas-ink-soft); -webkit-text-fill-color: var(--xmas-ink-soft); opacity: .55; font-weight: 400; }
.sl-field:focus { border-bottom-color: var(--xmas-red); background: color-mix(in oklab, var(--xmas-gold) 12%, transparent); }
.sl-field.name { width: min(13ch, 60%); }
.sl-field.age { width: 2.6em; text-align: center; }
.sl-wishes { list-style: none; margin: 4px 0 0; padding: 0; }
.sl-wish { display: flex; align-items: center; gap: 8px; min-height: 36px; }
.sl-wish .n { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; font: 700 14px var(--ui); color: var(--xmas-light); background: var(--xmas-green); }
.sl-wish .sl-field { flex: 1; }
.sl-x { all: unset; cursor: pointer; flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; color: var(--xmas-ink-soft); }
.sl-x:hover, .sl-x:focus-visible { color: var(--xmas-red); background: color-mix(in oklab, var(--xmas-red) 10%, transparent); }
.sl-add { all: unset; cursor: pointer; margin: 6px 0 0 34px; font: 600 16px/36px var(--hand-kid); color: var(--xmas-green); }
.sl-add:hover, .sl-add:focus-visible { text-decoration: underline; }
.sl-note { display: block; width: 100%; margin-top: 4px; resize: vertical; min-height: 108px; padding: 0 4px; border: 0; outline: 0; background: transparent; font: 600 20px/36px var(--hand-kid); color: color-mix(in oklab, var(--xmas-blue) 55%, var(--xmas-ink)); caret-color: var(--xmas-red); }
.sl-sign { margin: 18px 0 0; text-align: right; font: 600 24px/36px var(--hand-kid); color: var(--xmas-red); }

/* The goodness slider: a candy cane track and a face that changes. */
.sl-good { margin-top: 6px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px 14px; }
.sl-range { -webkit-appearance: none; appearance: none; width: 100%; height: 14px; border-radius: 999px; outline: none; cursor: pointer;
  background: repeating-linear-gradient(135deg, var(--xmas-red) 0 8px, var(--xmas-light) 8px 16px); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--xmas-ink) 20%, transparent); }
.sl-range::-webkit-slider-thumb { -webkit-appearance: none; width: 30px; height: 30px; border-radius: 50%; background: var(--xmas-gold); border: 3px solid var(--xmas-light); box-shadow: 0 2px 8px var(--xmas-shadow); }
.sl-range::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: var(--xmas-gold); border: 3px solid var(--xmas-light); }
.sl-range:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--xmas-red); outline-offset: 2px; }
.sl-face { width: 54px; height: 54px; }
.sl-good-label { grid-column: 1 / -1; font: 600 18px/1.2 var(--hand-kid); color: var(--xmas-red); min-height: 22px; }

/* The drawing pad. */
.sl-pad { margin-top: 8px; border-radius: 10px; background: var(--xmas-light); box-shadow: inset 0 0 0 2px var(--xmas-rule); overflow: hidden; }
.sl-pad canvas { display: block; width: 100%; aspect-ratio: 16 / 9; touch-action: none; cursor: crosshair; }
.sl-pad-tools { display: flex; align-items: center; gap: 8px; padding: 8px; border-top: 2px solid var(--xmas-rule); }
.sl-swatch { all: unset; cursor: pointer; width: 26px; height: 26px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 2px var(--xmas-light), 0 0 0 3px color-mix(in oklab, var(--xmas-ink) 25%, transparent); }
.sl-swatch[aria-pressed=true] { box-shadow: 0 0 0 3px var(--xmas-light), 0 0 0 5px var(--xmas-ink); }
.sl-pad-tools .sl-clear { all: unset; cursor: pointer; margin-left: auto; font: 600 14px var(--ui); color: var(--xmas-ink-soft); padding: 4px 8px; border-radius: 8px; }
.sl-pad-tools .sl-clear:hover { color: var(--xmas-red); }

.sl-send { position: relative; z-index: 2; margin: 22px 0 40px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.sl-hint { font: 500 14px var(--ui); color: color-mix(in oklab, var(--xmas-snow) 75%, transparent); min-height: 18px; text-align: center; }
.sl-write .sl-frame { animation: sl-rise .6s both; }

/* ── Sending: fold, envelope, flight ── */
.sl-flight { position: relative; z-index: 2; flex: 1; align-self: stretch; display: grid; place-items: center; }
.sl-fold { position: absolute; left: 50%; top: 46%; width: min(300px, 70vw); aspect-ratio: 3 / 4; transform: translate(-50%, -50%); perspective: 900px; animation: sl-fold-out .4s 1.5s forwards; }
.sl-fold .part { position: absolute; left: 0; right: 0; height: 33.4%; background: var(--xmas-paper);
  background-image: repeating-linear-gradient(to bottom, transparent 0 13px, var(--xmas-rule) 13px 14px); box-shadow: 0 10px 30px -10px var(--xmas-shadow); backface-visibility: hidden; }
.sl-fold .p1 { top: 0; transform-origin: bottom; animation: sl-fold-top .55s .35s cubic-bezier(.6,0,.3,1) forwards; }
.sl-fold .p2 { top: 33.3%; }
.sl-fold .p3 { bottom: 0; transform-origin: top; animation: sl-fold-bottom .55s .85s cubic-bezier(.6,0,.3,1) forwards; }
.sl-fold .scrib { position: absolute; left: 12%; height: 5px; border-radius: 3px; background: color-mix(in oklab, var(--xmas-blue) 40%, var(--xmas-ink)); opacity: .55; }
@keyframes sl-fold-top { to { transform: rotateX(-178deg); filter: brightness(.9) } }
@keyframes sl-fold-bottom { to { transform: rotateX(178deg); filter: brightness(.9) } }
@keyframes sl-fold-out { to { opacity: 0; transform: translate(-50%, -50%) scale(.9) } }
.sl-env { position: absolute; left: 50%; top: 46%; width: min(300px, 70vw); aspect-ratio: 3 / 2; opacity: 0; transform: translate(-50%, -50%); animation: sl-env-in .35s 1.6s forwards, sl-env-fly 2.6s 2.2s cubic-bezier(.55,0,.35,1) forwards; }
.sl-env svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 12px 18px var(--xmas-shadow)); }
@keyframes sl-env-in { from { opacity: 0; transform: translate(-50%, -50%) scale(.85) } to { opacity: 1; transform: translate(-50%, -50%) scale(1) } }
@keyframes sl-env-fly {
  0% { transform: translate(-50%, -50%) scale(1) rotate(0) }
  20% { transform: translate(-60%, -40%) scale(.95) rotate(-6deg) }
  60% { transform: translate(20%, -170%) scale(.45) rotate(12deg); opacity: 1 }
  100% { transform: translate(110%, -330%) scale(.12) rotate(24deg); opacity: 0 }
}
.sl-trail { position: absolute; inset: 0; pointer-events: none; }
.sl-trail i { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: var(--xmas-gold); box-shadow: 0 0 10px 2px var(--xmas-glow); opacity: 0; animation: sl-spark 1.1s var(--d) ease-out forwards; }
@keyframes sl-spark { 0% { opacity: 0; transform: scale(.3) } 20% { opacity: 1; transform: scale(1.2) } 100% { opacity: 0; transform: scale(.2) translateY(14px) } }
.sl-caption { position: absolute; left: 0; right: 0; bottom: 16%; text-align: center; font: 600 italic clamp(22px, 4.6vw, 32px)/1.2 var(--hand-santa); color: var(--xmas-snow); text-shadow: 0 2px 20px var(--xmas-shadow); }
.sl-caption span { position: absolute; left: 0; right: 0; opacity: 0; animation: sl-cap var(--len) var(--d) both; }
@keyframes sl-cap { 0% { opacity: 0; transform: translateY(10px) } 12%, 85% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(-8px) } }
.sl-caption span.last { animation: sl-cap-last .7s var(--d) both; }
@keyframes sl-cap-last { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
.sl-dots::after { content: ''; animation: sl-dots 1.2s steps(4) infinite; }
@keyframes sl-dots { 0% { content: '' } 25% { content: '.' } 50% { content: '..' } 75% { content: '...' } }

/* ── Santa's reply ── */
.sl-stage { position: relative; z-index: 2; align-self: stretch; flex: 1; display: flex; flex-direction: column; align-items: center; }
.sl-reply-wrap { position: relative; width: min(600px, 100%); perspective: 1400px; }
.sl-arrive { position: absolute; left: 50%; top: 120px; width: min(320px, 78vw); aspect-ratio: 3 / 2; transform: translateX(-50%); animation: sl-arrive 1.3s cubic-bezier(.2,.9,.3,1.1) both, sl-arrive-out .5s 1.7s forwards; z-index: 3; }
.sl-arrive svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 16px 24px var(--xmas-shadow)); }
.sl-arrive .flap { transform-origin: 50% 0; transform-box: fill-box; animation: sl-flap .5s 1.25s forwards; }
.sl-arrive .seal { transform-origin: center; transform-box: fill-box; animation: sl-seal .45s .9s both; }
@keyframes sl-arrive { from { transform: translate(-50%, -110vh) rotate(-14deg) scale(.5) } to { transform: translate(-50%, 0) rotate(0) scale(1) } }
@keyframes sl-arrive-out { to { opacity: 0; transform: translate(-50%, 40px) scale(.9) } }
@keyframes sl-flap { to { transform: scaleY(-1) } }
@keyframes sl-seal { 0% { transform: scale(0) } 70% { transform: scale(1.25) } 100% { transform: scale(1) } }
.sl-reply { transform-origin: 50% 0; animation: sl-unfold 1s 1.9s cubic-bezier(.2,.8,.2,1) both; }
@keyframes sl-unfold { from { opacity: 0; transform: rotateX(-80deg) translateY(30px) scaleY(.4) } to { opacity: 1; transform: none } }
.sl-reply .sl-paper { padding: 22px 22px 34px 44px; }
.sl-reply-head { display: flex; align-items: center; gap: 14px; margin-bottom: 4px; }
.sl-santa { width: 74px; height: 74px; flex: none; }
.sl-place { font: 700 12px var(--ui); letter-spacing: .16em; text-transform: uppercase; color: var(--xmas-green); }
.sl-from { font: 700 italic 22px/1.1 var(--hand-santa); color: var(--xmas-red); }
.sl-say { margin: 0; font: 500 italic clamp(18px, 3.6vw, 21px)/36px var(--hand-santa); color: var(--xmas-ink); }
.sl-say.greet { font-size: clamp(26px, 5.4vw, 32px); font-weight: 700; color: var(--xmas-red); line-height: 44px; }
.sl-say + .sl-say { margin-top: 0; }
.sl-say.gap { margin-top: 14px; }
.sl-wl { list-style: none; margin: 0; padding: 0; }
.sl-wl li { position: relative; padding-left: 30px; font: 500 italic clamp(17px, 3.4vw, 20px)/36px var(--hand-santa); color: var(--xmas-ink); }
.sl-wl li svg { position: absolute; left: 0; top: 8px; width: 20px; height: 20px; color: var(--xmas-gold); }
.sl-wl li b { font-weight: 700; font-style: normal; font-family: var(--hand-kid); color: color-mix(in oklab, var(--xmas-blue) 55%, var(--xmas-ink)); }
.sl-sig { margin-top: 6px; font: 800 italic clamp(44px, 9vw, 58px)/1 var(--hand-santa); color: var(--xmas-red); transform-origin: left; }
.sl-ps { margin-top: 18px !important; color: var(--xmas-ink-soft) !important; }
.sl-polaroid { float: right; width: 42%; margin: 14px -6px 8px 14px; padding: 8px 8px 22px; background: var(--xmas-light); box-shadow: 0 10px 24px -8px var(--xmas-shadow); transform: rotate(4deg); }
.sl-polaroid img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: var(--xmas-light); }
.sl-polaroid::before { content: ''; position: absolute; left: 50%; top: -8px; width: 16px; height: 16px; margin-left: -8px; border-radius: 50%; background: var(--xmas-red); box-shadow: 0 2px 4px var(--xmas-shadow); }
.sl-polaroid { position: relative; }

/* Each line appears at its moment (--d), written from left to right. */
.sl-in { animation: sl-write var(--len, 1.2s) var(--d, 0s) cubic-bezier(.4,0,.2,1) both; }
@keyframes sl-write { from { opacity: 0; clip-path: inset(0 100% 0 0); transform: translateY(6px) } 30% { opacity: 1 } to { opacity: 1; clip-path: inset(0 0 0 0); transform: none } }
.sl-pop { animation: sl-pop .6s var(--d, 0s) cubic-bezier(.3,1.6,.5,1) both; }
@keyframes sl-pop { from { opacity: 0; transform: scale(.3) rotate(-20deg) } to { opacity: 1; transform: none } }
.sl-pin { animation: sl-pin .8s var(--d, 0s) cubic-bezier(.3,1.4,.5,1) both; }
@keyframes sl-pin { from { opacity: 0; transform: translateY(-40px) rotate(-14deg) scale(1.2) } to { opacity: 1; transform: rotate(4deg) } }

/* The NICE LIST stamp. */
.sl-sigrow { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; }
.sl-stamp-wrap { position: relative; flex: none; margin: 10px -8px 0 0; }
.sl-stamp { position: relative; z-index: 4; display: grid; place-items: center; width: clamp(128px, 30vw, 172px); aspect-ratio: 1; border-radius: 50%; color: var(--xmas-gold); transform: rotate(-14deg);
  border: 5px double currentColor; background: radial-gradient(circle, color-mix(in oklab, var(--xmas-gold) 16%, var(--xmas-paper)) 0 60%, color-mix(in oklab, var(--xmas-gold) 8%, var(--xmas-paper)) 100%);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--xmas-gold) 35%, transparent); animation: sl-stamp .5s var(--d) cubic-bezier(.5,0,.6,1.4) both; text-align: center; }
.sl-stamp .in { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 0 10px; }
.sl-stamp .big { font: 900 clamp(20px, 4.6vw, 26px)/1 var(--ui); letter-spacing: .06em; text-transform: uppercase; color: color-mix(in oklab, var(--xmas-gold) 70%, var(--xmas-red)); }
.sl-stamp .check { font: 900 clamp(34px, 7vw, 44px)/1 var(--ui); color: var(--xmas-green); }
.sl-stamp .who { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 800 italic clamp(16px, 3.6vw, 20px)/1.1 var(--hand-santa); color: var(--xmas-red); }
.sl-stamp .yr { font: 700 10px var(--ui); letter-spacing: .2em; color: color-mix(in oklab, var(--xmas-gold) 75%, var(--xmas-dark)); }
@keyframes sl-stamp { 0% { opacity: 0; transform: rotate(-30deg) scale(2.6) } 70% { opacity: 1; transform: rotate(-12deg) scale(.92) } 100% { opacity: 1; transform: rotate(-14deg) scale(1) } }
.sl-shake { animation: sl-shake .4s var(--d) both; }
@keyframes sl-shake { 0%, 100% { transform: none } 30% { transform: translate(2px, 3px) } 60% { transform: translate(-2px, -1px) } }
.sl-burst { position: absolute; left: 50%; top: 50%; z-index: 5; pointer-events: none; }
.sl-burst i { position: absolute; width: 8px; height: 8px; border-radius: 2px; background: var(--c); opacity: 0; animation: sl-confetti 1.3s var(--d) cubic-bezier(.1,.7,.3,1) forwards; }
@keyframes sl-confetti { 0% { opacity: 1; transform: translate(0, 0) rotate(0) } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) } }

.sl-after, .sl-send { padding: 18px 16px; border-radius: 22px; background: color-mix(in oklab, var(--xmas-night) 86%, transparent); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.sl-after { position: relative; z-index: 2; width: min(600px, 100%); margin: 22px 0 40px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; animation: sl-rise .8s var(--d) both; }
.sl-after .row { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.sl-after p { margin: 0; font: 500 15px/1.45 var(--ui); color: color-mix(in oklab, var(--xmas-snow) 80%, transparent); max-width: 34em; }
.sl-after .loop { font: 600 italic 22px/1.25 var(--hand-santa); color: var(--xmas-snow); }
.sl-toast { position: fixed; left: 50%; bottom: 24px; z-index: 10; transform: translateX(-50%); padding: 10px 18px; border-radius: 999px; font: 600 14px var(--ui); color: hsl(var(--popover-foreground, var(--foreground))); background: hsl(var(--popover, var(--card))); box-shadow: 0 10px 30px -10px var(--xmas-shadow); animation: sl-rise .3s both; }
.sl-howto { width: 100%; padding: 16px; border-radius: 14px; text-align: left; background: color-mix(in oklab, var(--xmas-snow) 10%, transparent); }
.sl-howto h3 { margin: 0 0 6px; font: 700 16px var(--ui); color: var(--xmas-snow); }
.sl-howto ol { margin: 0; padding-left: 20px; font: 400 14px/1.55 var(--ui); color: color-mix(in oklab, var(--xmas-snow) 82%, transparent); }

.sl.instant .sl-in, .sl.instant .sl-pop, .sl.instant .sl-pin, .sl.instant .sl-stamp, .sl.instant .sl-reply, .sl.instant .sl-after, .sl.instant .sl-burst i, .sl.instant .sl-shake { animation-delay: 0s !important; animation-duration: .01s !important; }
.sl.instant .sl-arrive { display: none; }

@media (max-width: 520px) {
  .sl-paper { padding: 20px 14px 24px 36px; background-image: linear-gradient(to right, transparent 24px, color-mix(in oklab, var(--xmas-red) 45%, transparent) 24px 25.5px, transparent 25.5px), repeating-linear-gradient(to bottom, transparent 0 35px, var(--xmas-rule) 35px 36px); }
  .sl-reply .sl-paper { padding: 18px 14px 30px 34px; }
  .sl-frame { padding: 7px; }
  .sl-line { font-size: 18px; }
  .sl-santa { width: 60px; height: 60px; }
  .sl-btn { min-height: 50px; padding: 0 20px; font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .sl-sleigh, .sl-star { animation: none; }
  .sl-sleigh { display: none; }
}
`
