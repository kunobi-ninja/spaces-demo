import { UI_VARS } from './palette'

// The page's styles. Colours come only from the palette's variables (theme tokens), so the page follows
// light and dark mode. The layout follows the page's own width (container queries), not the window's.

export const CSS = `
.nl-root { ${UI_VARS}
  --nl-display: "Bricolage Grotesque", Figtree, system-ui, sans-serif;
  --nl-mono: "Space Mono", ui-monospace, monospace;
  font-family: Figtree, system-ui, sans-serif; color: var(--nl-ink); container: nl / inline-size;
}
.nl-wrap { width: min(1320px, 100%); margin: 0 auto; padding: 14px clamp(10px, 2.4cqw, 28px) 32px; box-sizing: border-box; display: flex; flex-direction: column; gap: clamp(12px, 2cqw, 20px); }
.nl-root button { font: inherit; color: inherit; }
.nl-root h1, .nl-root h2, .nl-root h3 { font-family: var(--nl-display); margin: 0; line-height: 1; }

/* Header: the stream's title card */
.nl-head { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-items: end; }
@container nl (min-width: 860px) { .nl-head { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); column-gap: clamp(20px, 4cqw, 56px); } .nl-head .nl-badges { grid-column: 1 / -1; } }
.nl-badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.nl-live { display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px 5px 9px; border-radius: 8px; font: 700 12px var(--nl-mono); letter-spacing: .08em; text-transform: uppercase; background: var(--nl-glass-2); color: var(--nl-soft); border: 1px solid var(--nl-line); }
.nl-live::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.nl-live.on { background: var(--nl-live); color: var(--nl-on-brand); border-color: transparent; }
.nl-live.on::before { animation: nl-pulse 1s infinite; }
.nl-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 99px; font-size: 13px; font-weight: 700; background: var(--nl-glass); border: 1px solid var(--nl-line); font-variant-numeric: tabular-nums; }
.nl-chip b { font-family: var(--nl-mono); font-weight: 700; }
.nl-chip .nl-eye { width: 8px; height: 8px; border-radius: 50%; background: var(--nl-neon); box-shadow: 0 0 10px var(--nl-neon); }
.nl-title { font-size: clamp(38px, 8.4cqw, 92px); font-weight: 800; letter-spacing: -.03em; }
.nl-title em { font-style: normal; background: linear-gradient(100deg, var(--nl-neon), var(--nl-neon-3) 55%, var(--nl-neon-2)); -webkit-background-clip: text; background-clip: text; color: transparent; padding-right: .04em; }
.nl-tagline { margin: 6px 0 0; font: 700 clamp(16px, 2.2cqw, 22px) var(--nl-display); letter-spacing: -.01em; }
.nl-story { margin: 0; font-size: clamp(14.5px, 1.5cqw, 17px); line-height: 1.5; color: var(--nl-soft); max-width: 62ch; }

/* The studio */
.nl-stagebox { position: relative; border-radius: clamp(16px, 2.4cqw, 26px); overflow: hidden; border: 1px solid color-mix(in oklch, var(--nl-neon) 35%, var(--nl-line)); background: var(--nl-paper);
  box-shadow: 0 0 0 4px color-mix(in oklch, var(--nl-neon) 8%, transparent), 0 22px 60px color-mix(in oklch, var(--nl-neon-3) 22%, var(--nl-shadow)); }
.nl-scene { display: block; width: 100%; height: auto; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.nl-spot { cursor: pointer; outline: none; }
.nl-spot rect { fill: transparent; stroke: transparent; stroke-width: 3; transition: fill .15s, stroke .15s; }
.nl-spot:hover rect, .nl-spot:focus-visible rect { fill: var(--nl-glass-2); stroke: var(--nl-brand); stroke-dasharray: 8 6; }
.nl-spot.open rect { stroke: var(--nl-glass-2); stroke-dasharray: 4 8; }
.nl-spot.here rect { stroke: var(--nl-brand); stroke-dasharray: none; fill: var(--nl-glass); }
.nl-scene.pinging .nl-spot rect { stroke: var(--nl-neon-2); stroke-dasharray: 6 6; }
.nl-player { transition: transform .9s cubic-bezier(.4,.1,.3,1); pointer-events: none; }
.nl-hop { animation: nl-hop .9s ease; }
.nl-pop { animation: nl-pop .35s cubic-bezier(.3,1.6,.5,1); transform-box: fill-box; transform-origin: center bottom; }
.nl-ping { animation: nl-ring 1.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
.nl-ping.late { animation-delay: .6s; }
.nl-blink { animation: nl-pulse 1.4s steps(2, jump-none) infinite; }
.nl-caption { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 14px; border-top: 1px solid var(--nl-line); font-size: 14px; color: var(--nl-soft); font-weight: 600; }
.nl-caption b { color: var(--nl-ink); }
.nl-crew { display: flex; flex-wrap: wrap; gap: 6px; }
.nl-crew span { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 4px; border-radius: 99px; background: var(--nl-glass); border: 1px solid var(--nl-line); font-size: 13px; font-weight: 700; color: var(--nl-ink); }
.nl-crew i { width: 18px; height: 18px; border-radius: 50%; }
.nl-crew small { font-size: 12px; font-weight: 600; color: var(--nl-soft); }

@keyframes nl-hop { 0% { transform: translateY(0) } 25% { transform: translateY(-10px) } 50% { transform: translateY(0) } 75% { transform: translateY(-6px) } 100% { transform: translateY(0) } }
.nl-simbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 14px; padding: 8px 10px 8px 16px; border-radius: 14px; border: 1.5px dashed var(--nl-warn); background: repeating-linear-gradient(-45deg, color-mix(in oklch, var(--nl-warn) 14%, var(--nl-paper)) 0 14px, color-mix(in oklch, var(--nl-warn) 7%, var(--nl-paper)) 14px 28px); }
.nl-simbar > b { font: 800 15px var(--nl-display); letter-spacing: -.01em; margin-right: auto; }
.nl-simbar.practice { padding: 8px 16px; justify-content: center; }
.nl-simbar.practice > b { margin: 0; }
.nl-simspeed { display: inline-flex; padding: 3px; gap: 3px; border-radius: 11px; background: var(--nl-glass-2); }
.nl-simspeed button { min-height: 34px; padding: 0 12px; border: none; border-radius: 8px; background: transparent; color: var(--nl-ink); font-weight: 700; font-size: 14px; cursor: pointer; }
.nl-simspeed button.on { background: var(--nl-paper); box-shadow: 0 1px 4px var(--nl-shadow); }
.nl-simreal { font-size: 13px; font-weight: 700; color: var(--nl-soft); }
.nl-simoffer { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 14px; margin-top: 4px; padding: 14px 16px; border-radius: 16px; border: 1px solid var(--nl-line); background: var(--nl-glass); }
.nl-tablenote { margin: 10px 0 0; font-size: 13px; color: var(--nl-soft); }
.nl-simoffer .nl-small { flex: 1 1 260px; margin: 0; }
@keyframes nl-pop { from { transform: scale(.2); opacity: 0 } to { transform: scale(1); opacity: 1 } }
@keyframes nl-ring { from { transform: scale(.6); opacity: 1 } to { transform: scale(1.8); opacity: 0 } }
@keyframes nl-pulse { 50% { opacity: .35 } }
@media (prefers-reduced-motion: reduce) { .nl-root * { animation: none !important; transition: none !important; } }
`
