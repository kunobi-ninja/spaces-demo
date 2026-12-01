/*
 * The page's look. Every colour comes from the Kunobi theme: the festive palette (--xmas-*) is
 * defined once below, mapped onto theme tokens (red = destructive, green = success, gold = warning,
 * blue = info), and the rest of the CSS only uses --xmas-*. "Light" and "dark" are the theme's
 * background and foreground, swapped in dark mode, so the card's night stays dark and its snow
 * stays white in both modes. The editor around the card uses the theme tokens as they are.
 */
export const CSS = `
.xc {
  --xmas-light: hsl(var(--background));
  --xmas-dark: hsl(var(--foreground));
  --xmas-red: hsl(var(--destructive));
  --xmas-green: hsl(var(--success));
  --xmas-gold: hsl(var(--warning));
  --xmas-blue: hsl(var(--info));
  --xmas-snow: var(--xmas-light);
  --xmas-pine: color-mix(in oklab, var(--xmas-green) 58%, var(--xmas-dark));
  --xmas-pine-deep: color-mix(in oklab, var(--xmas-green) 32%, var(--xmas-dark));
  --xmas-paper: color-mix(in oklab, var(--xmas-light) 94%, var(--xmas-gold));
  --xmas-ink: color-mix(in oklab, var(--xmas-dark) 90%, var(--xmas-blue));
  --xmas-shadow: color-mix(in oklab, var(--xmas-dark) 55%, transparent);
  --serif: Fraunces, Georgia, serif;
  --ui: Figtree, system-ui, sans-serif;
  font-family: var(--ui);
  color: hsl(var(--foreground));
}
.dark .xc { --xmas-light: hsl(var(--foreground)); --xmas-dark: hsl(var(--background)); }
.xc *, .xc *::before, .xc *::after { box-sizing: border-box; }

/* ── Styles: each sets the card's sky, glow and lettering ── */
.xc-card[data-style='snow-globe'], .xc-chip[data-style='snow-globe'] {
  --sky-top: color-mix(in oklab, var(--xmas-dark) 80%, var(--xmas-blue));
  --sky-bottom: color-mix(in oklab, var(--xmas-dark) 52%, var(--xmas-blue));
  --glow: color-mix(in oklab, var(--xmas-blue) 45%, transparent);
  --letter: var(--xmas-snow);
  --accent: color-mix(in oklab, var(--xmas-blue) 40%, var(--xmas-snow));
}
.xc-card[data-style='fireplace'], .xc-chip[data-style='fireplace'] {
  --sky-top: color-mix(in oklab, var(--xmas-dark) 82%, var(--xmas-red));
  --sky-bottom: color-mix(in oklab, var(--xmas-dark) 50%, var(--xmas-red));
  --glow: color-mix(in oklab, var(--xmas-gold) 55%, transparent);
  --letter: color-mix(in oklab, var(--xmas-snow) 80%, var(--xmas-gold));
  --accent: var(--xmas-gold);
}
.xc-card[data-style='gold-night'], .xc-chip[data-style='gold-night'] {
  --sky-top: color-mix(in oklab, var(--xmas-dark) 94%, var(--xmas-blue));
  --sky-bottom: color-mix(in oklab, var(--xmas-dark) 78%, var(--xmas-gold));
  --glow: color-mix(in oklab, var(--xmas-gold) 38%, transparent);
  --letter: var(--xmas-gold);
  --accent: var(--xmas-gold);
}

/* ── Layout: the editor beside the card on desktop, under it on a phone ── */
.xc-wrap { display: grid; gap: 28px; grid-template-columns: minmax(0, 1fr); align-items: start; }
@media (min-width: 860px) { .xc-wrap { grid-template-columns: minmax(300px, 400px) minmax(0, 1fr); } }
.xc-stagecol { display: flex; flex-direction: column; align-items: center; gap: 12px; position: sticky; top: 16px; }
@media (max-width: 859px) { .xc-stagecol { position: static; } }
.xc-hero { margin: 0 0 18px; }
.xc-eyebrow { font: 700 12px/1 var(--ui); letter-spacing: .16em; text-transform: uppercase; color: hsl(var(--destructive)); margin: 0 0 10px; }
.xc-h1 { font: italic 600 clamp(34px, 6vw, 56px)/1.02 var(--serif); margin: 0; letter-spacing: -.01em; }
.xc-h1 em { font-style: italic; color: hsl(var(--success)); }
.xc-lead { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 16px; line-height: 1.5; max-width: 52ch; }

/* ── The card: a 9:16 stage measured in its own width (cqw) ── */
.xc-card {
  position: relative; width: min(100%, 400px); aspect-ratio: 9 / 16; container-type: inline-size;
  border-radius: 22px; overflow: hidden; isolation: isolate;
  background: linear-gradient(to bottom, var(--sky-top), var(--sky-bottom));
  box-shadow: 0 24px 60px -24px var(--xmas-shadow), 0 0 0 1px hsl(var(--border));
  color: var(--letter);
}
.xc-glow { position: absolute; inset: auto -20% -10% -20%; height: 70%; background: radial-gradient(closest-side, var(--glow), transparent); z-index: -1; }
.xc-card[data-style='fireplace'] .xc-glow { animation: xc-flicker 1.6s ease-in-out infinite alternate; }
.xc-globe { position: absolute; inset: 8cqw 4cqw 30cqw; border-radius: 50%; border: .6cqw solid color-mix(in oklab, var(--xmas-snow) 22%, transparent);
  background: radial-gradient(circle at 28% 20%, color-mix(in oklab, var(--xmas-snow) 9%, transparent) 0 6%, transparent 18%); pointer-events: none; }
.xc-ground { position: absolute; left: -10%; right: -10%; bottom: -50cqw; height: 78cqw; border-radius: 50% 50% 0 0 / 22cqw 22cqw 0 0;
  background: linear-gradient(to bottom, var(--xmas-snow), color-mix(in oklab, var(--xmas-snow) 80%, var(--xmas-blue))); }

.xc-world { position: absolute; inset: 0; z-index: 1; animation: xc-pull 1.4s cubic-bezier(.6,0,.2,1) forwards; }
.xc-flake { position: absolute; top: -4cqw; border-radius: 50%; background: var(--xmas-snow); opacity: .85; animation: xc-fall linear infinite; will-change: transform; }

.xc-title { position: absolute; left: 6cqw; right: 6cqw; top: 9cqw; text-align: center; z-index: 3; }
.xc-greet { font: 700 3.6cqw/1.2 var(--ui); letter-spacing: .28em; text-transform: uppercase; color: var(--accent); opacity: 0; animation: xc-rise .9s .3s cubic-bezier(.2,.8,.2,1) forwards; }
.xc-family { margin-top: 2cqw; font: italic 600 11.5cqw/1 var(--serif); letter-spacing: -.01em; text-wrap: balance; overflow-wrap: anywhere;
  text-shadow: 0 .6cqw 3cqw var(--xmas-shadow); clip-path: inset(0 100% 0 0); animation: xc-write 1.6s 1s cubic-bezier(.6,0,.2,1) forwards; }
.xc-family.long { font-size: 9cqw; }
.xc-rule { margin: 3cqw auto 0; width: 30cqw; height: .5cqw; border-radius: 1cqw; background: var(--accent); transform: scaleX(0); animation: xc-grow-x .8s 2.4s ease-out forwards; }

.xc-tree { position: absolute; left: 50%; bottom: 22cqw; width: 84cqw; transform: translateX(-50%); transform-origin: 50% 100%; z-index: 1; }
.xc-tree svg { display: block; width: 100%; height: auto; overflow: visible; }
.xc-tree .tier { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(0); animation: xc-pop .7s cubic-bezier(.3,1.6,.5,1) forwards; }
.xc-tree .trunk { fill: color-mix(in oklab, var(--xmas-red) 30%, var(--xmas-dark)); }
.xc-tree .pine { fill: var(--xmas-pine); }
.xc-tree .pine2 { fill: var(--xmas-pine-deep); }
.xc-tree .light { opacity: 0; animation: xc-twinkle 1.4s ease-in-out infinite alternate; }
.xc-tree .star { transform-box: fill-box; transform-origin: 50% 50%; transform: scale(0) rotate(-90deg); fill: var(--xmas-gold); animation: xc-star 1s cubic-bezier(.3,1.6,.5,1) forwards; }
.xc-tree .burst { transform-box: fill-box; transform-origin: 50% 50%; opacity: 0; fill: var(--xmas-gold); animation: xc-burst 1.6s ease-out forwards; }

.xc-photo { position: absolute; z-index: 2; transform-origin: 50% 0; animation: xc-land .5s cubic-bezier(.3,1.6,.5,1) both; }
/* The photo shown big in the middle, then flying to where it hangs (its slot); it vanishes as the hanging one lands. */
.xc-hero { position: absolute; z-index: 4; opacity: 0; transform-origin: 50% 50%; animation-name: xc-hero; animation-timing-function: linear; animation-fill-mode: backwards; pointer-events: none; }
.xc-hero .xc-polaroid { box-shadow: 0 3cqw 6cqw -1cqw var(--xmas-shadow); }
/* The montage: every photo fills the screen for a beat, with a flash on each cut. */
.xc-montage { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
.xc-dim { position: absolute; inset: 0; opacity: 0; background: color-mix(in oklab, var(--xmas-dark) 70%, transparent); animation: xc-dim linear backwards; }
.xc-shot { position: absolute; left: 36cqw; width: 28cqw; top: calc(99.5cqw - 20.25cqw); opacity: 0; transform-origin: 50% 50%; animation-name: xc-shot; animation-timing-function: linear; animation-fill-mode: backwards; }
.xc-flash { position: absolute; inset: 0; opacity: 0; background: var(--xmas-snow); animation: xc-flash .28s ease-out; }
.xc-photo .swing { transform-origin: 50% 0; animation: xc-swing 3.2s ease-in-out infinite alternate; }
.xc-photo .string { position: absolute; left: 50%; top: -14cqw; width: .35cqw; height: 15cqw; transform: translateX(-50%); background: color-mix(in oklab, var(--accent) 80%, transparent); }
.xc-photo .bow { position: absolute; left: 50%; top: -2.4cqw; width: 5cqw; height: 3cqw; transform: translateX(-50%); background: var(--xmas-red); border-radius: 40%; z-index: 1; }
.xc-polaroid { background: var(--xmas-paper); padding: 1.6cqw 1.6cqw 0; border-radius: .6cqw; box-shadow: 0 2cqw 4cqw -1cqw var(--xmas-shadow); }
.xc-polaroid img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: .3cqw; background: color-mix(in oklab, var(--xmas-dark) 10%, var(--xmas-paper)); }
.xc-polaroid figcaption { font: italic 500 2.9cqw/1.15 var(--serif); color: var(--xmas-ink); text-align: center; padding: 1.4cqw .6cqw 1.8cqw; min-height: 6.4cqw; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.xc-wish { position: absolute; left: 5cqw; right: 5cqw; bottom: 5cqw; z-index: 4; text-align: center; opacity: 0; animation: xc-rise 1.2s cubic-bezier(.2,.8,.2,1) forwards; }
.xc-wish p { margin: 0; display: inline-block; padding: 2.6cqw 5cqw; border-radius: 3cqw; background: color-mix(in oklab, color-mix(in oklab, var(--sky-top) 70%, var(--xmas-dark)) 90%, transparent);
  backdrop-filter: blur(2px); font: italic 600 6.4cqw/1.12 var(--serif); color: var(--letter); text-wrap: balance;
  box-shadow: 0 0 0 .4cqw color-mix(in oklab, var(--accent) 50%, transparent); }
.xc-wish .shine { background: linear-gradient(100deg, var(--letter) 40%, var(--xmas-snow) 50%, var(--letter) 60%) 0 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: xc-shine 2.6s 1s ease-in-out infinite; }

.xc-card.paused * { animation-play-state: paused !important; }
.xc-progress { position: absolute; left: 4cqw; right: 4cqw; top: 3cqw; height: .7cqw; border-radius: 1cqw; background: color-mix(in oklab, var(--xmas-snow) 22%, transparent); z-index: 6; overflow: hidden; }
.xc-progress i { display: block; height: 100%; background: var(--xmas-snow); transform-origin: 0 50%; transform: scaleX(0); animation: xc-grow-x linear forwards; }

@keyframes xc-fall { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(var(--drift), 190cqw, 0); } }
@keyframes xc-pull { to { transform: scale(var(--pull)); } }
@keyframes xc-rise { from { opacity: 0; transform: translateY(4cqw); } to { opacity: 1; transform: none; } }
@keyframes xc-write { to { clip-path: inset(0 -10% 0 0); } }
@keyframes xc-grow-x { to { transform: scaleX(1); } }
@keyframes xc-pop { to { transform: scale(1); } }
@keyframes xc-twinkle { from { opacity: .25; } to { opacity: 1; } }
@keyframes xc-star { to { transform: scale(1) rotate(0deg); } }
@keyframes xc-burst { 0% { opacity: 0; transform: scale(.2); } 25% { opacity: .9; } 100% { opacity: 0; transform: scale(3); } }
@keyframes xc-land { from { transform: rotate(var(--tilt)) scale(1.12); opacity: 0; } 1% { opacity: 1; } to { transform: rotate(var(--tilt)); opacity: 1; } }
@keyframes xc-hero {
  0% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(calc(var(--k) * .35)) rotate(-14deg); animation-timing-function: cubic-bezier(.3,1.6,.5,1); }
  16% { opacity: 1; transform: translate(var(--dx), var(--dy)) scale(var(--k)) rotate(-3deg); }
  58% { opacity: 1; transform: translate(var(--dx), var(--dy)) scale(calc(var(--k) * 1.04)) rotate(-2deg); animation-timing-function: cubic-bezier(.6,0,.3,1); }
  100% { opacity: 1; transform: translate(0, 0) scale(1) rotate(var(--tilt)); }
}
@keyframes xc-shot {
  0% { opacity: 0; transform: scale(3.4) rotate(var(--tilt)); animation-timing-function: cubic-bezier(.2,.9,.3,1); }
  14% { opacity: 1; transform: scale(2.6) rotate(var(--tilt)); }
  100% { opacity: 1; transform: scale(2.45) rotate(var(--tilt)); }
}
@keyframes xc-dim { 0% { opacity: 0; } 8%, 92% { opacity: 1; } 100% { opacity: 0; } }
@keyframes xc-flash { from { opacity: .75; } to { opacity: 0; } }
@keyframes xc-swing { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
@keyframes xc-shine { 0%, 30% { background-position: 100% 0; } 70%, 100% { background-position: 0 0; } }
@keyframes xc-flicker { from { opacity: .75; transform: scale(1); } to { opacity: 1; transform: scale(1.06); } }
@media (prefers-reduced-motion: reduce) { .xc-card * { animation-duration: 1ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; } .xc-flake { display: none; } }

/* ── Controls under the card ── */
.xc-bar { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.xc-btn { appearance: none; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); font: 600 14px/1 var(--ui);
  padding: 10px 14px; border-radius: 999px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; min-height: 40px; }
.xc-btn:hover { background: hsl(var(--muted)); }
.xc-btn:focus-visible, .xc-chip:focus-visible, .xc-input:focus-visible, .xc-slot:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 2px; }
.xc-btn.primary { background: hsl(var(--destructive)); color: hsl(var(--destructive-foreground)); border-color: transparent; }
.xc-btn.primary:hover { background: hsl(var(--destructive) / .88); }
.xc-btn[aria-pressed='true'] { background: hsl(var(--success)); color: hsl(var(--success-foreground)); border-color: transparent; }

/* ── The editor ── */
.xc-panel { display: grid; gap: 22px; }
.xc-step { display: grid; gap: 10px; }
.xc-label { display: flex; align-items: baseline; gap: 10px; font: 700 15px/1.2 var(--ui); }
.xc-label b { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: hsl(var(--destructive)); color: hsl(var(--destructive-foreground)); font-size: 13px; flex: none; }
.xc-hint { color: hsl(var(--muted-foreground)); font-size: 13px; line-height: 1.45; margin: 0; }
.xc-input { width: 100%; font: 500 16px/1.3 var(--ui); padding: 12px 14px; border-radius: 12px; border: 1px solid hsl(var(--input)); background: hsl(var(--background)); color: hsl(var(--foreground)); }
.xc-row { display: grid; gap: 10px; grid-template-columns: 1fr; }
@media (min-width: 520px) { .xc-row { grid-template-columns: 2fr 3fr; } }
.xc-chips { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.xc-chip { appearance: none; text-align: left; border: 1.5px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); border-radius: 14px; padding: 10px; cursor: pointer; display: grid; gap: 8px; font: 600 14px/1.2 var(--ui); min-width: 0; }
.xc-chip small { font-weight: 500; color: hsl(var(--muted-foreground)); font-size: 12px; }
.xc-chip[aria-checked='true'] { border-color: hsl(var(--destructive)); box-shadow: 0 0 0 2px hsl(var(--destructive) / .25); }
.xc-swatch { display: block; height: 34px; border-radius: 9px; background: linear-gradient(to bottom, var(--sky-top), var(--sky-bottom)); position: relative; overflow: hidden; }
.xc-swatch::after { content: ''; position: absolute; left: 50%; bottom: -6px; width: 22px; height: 30px; transform: translateX(-50%); background: var(--xmas-pine); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
.xc-swatch::before { content: ''; position: absolute; right: 8px; top: 7px; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); box-shadow: -14px 10px 0 -1px var(--accent), -28px 2px 0 -2px var(--accent); }
.xc-photos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.xc-slot { position: relative; border-radius: 12px; overflow: hidden; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); display: grid; }
.xc-slot img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; display: block; }
.xc-slot input.cap { border: 0; border-top: 1px solid hsl(var(--border)); background: transparent; color: hsl(var(--foreground)); font: italic 500 13px/1.2 var(--serif); padding: 8px; width: 100%; text-align: center; }
.xc-slot .tools { position: absolute; bottom: 42px; right: 6px; display: flex; gap: 4px; }
.xc-icon { appearance: none; width: 30px; height: 30px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer; background: hsl(var(--background) / .9); color: hsl(var(--foreground)); box-shadow: 0 1px 4px hsl(var(--foreground) / .2); }
.xc-icon svg { width: 16px; height: 16px; }
.xc-slot .tag { position: absolute; left: 6px; top: 6px; font: 700 10px/1 var(--ui); letter-spacing: .06em; text-transform: uppercase; padding: 4px 6px; border-radius: 6px; background: hsl(var(--background) / .9); color: hsl(var(--muted-foreground)); }
.xc-add { min-height: 120px; border: 1.5px dashed hsl(var(--border)); border-radius: 12px; background: transparent; color: hsl(var(--muted-foreground)); display: grid; place-items: center; align-content: center; gap: 6px; cursor: pointer; font: 600 13px/1.2 var(--ui); padding: 10px; text-align: center; }
.xc-add:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.xc-add svg { width: 26px; height: 26px; }
.xc-note { font-size: 13px; color: hsl(var(--muted-foreground)); margin: 0; }
.xc-note.warn { color: hsl(var(--destructive)); }
.xc-share { border-radius: 16px; padding: 16px; background: hsl(var(--muted)); display: grid; gap: 8px; }
.xc-share li + li { margin-top: 4px; }
.xc-share a { color: hsl(var(--destructive)); font-weight: 600; }
.xc-share h3 { margin: 0; font: 700 15px/1.2 var(--ui); }
.xc-share ol { list-style: decimal; margin: 0; padding-left: 20px; color: hsl(var(--muted-foreground)); font-size: 14px; line-height: 1.55; }
.xc .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`
