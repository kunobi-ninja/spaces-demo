import * as React from 'react'

/*
 * The asado's art, drawn in SVG: the brick parrilla with its embers, flames, smoke and sparks under a
 * night sky and a string of lights, a woven fan, and the chalk doodles of the "who brings what" board.
 * The invitation is a chalkboard and kraft paper whatever the app's theme, so it keeps its own palette
 * (`ART_CSS`); the hosts' dashboard uses the theme's tokens instead.
 */

export const ART_CSS = `
.as {
  /* A slate chalkboard with soft chalk, kraft paper, a red gingham tablecloth and the fire's oranges. */
  --as-board: #26332d;
  --as-board-deep: #1b2521;
  --as-board-line: #3b4a43;
  --as-chalk: #f1ece0;
  --as-chalk-soft: #c9c8bb;
  --as-chalk-dim: #8f998f;
  --as-chalk-yellow: #f2d377;
  --as-chalk-pink: #eea6a0;
  --as-chalk-blue: #a9d1dc;
  --as-chalk-green: #b8dba0;
  --as-ember: #f47b33;
  --as-ember-hot: #ffc24a;
  --as-ember-deep: #c2401d;
  --as-coal: #2b2522;
  --as-coal-edge: #463b35;
  --as-kraft: #d2ab78;
  --as-kraft-light: #e2c497;
  --as-kraft-dark: #9c7546;
  --as-ink: #3a2a1b;
  --as-ink-soft: #6b5237;
  --as-cloth: #b8382d;
  --as-cloth-light: #f4ead8;
  --as-wood: #7a5232;
  --as-wood-dark: #553821;
  --as-brick: #9a4a32;
  --as-brick-dark: #6e3222;
  --as-night: #151c26;
  --as-night-2: #1d2733;
  --as-night-3: #263243;
  --as-bulb: #ffe3a3;
  --as-smoke: #b9bec4;
  --as-display: 'Cabin Sketch', 'Chalkboard SE', 'Comic Sans MS', cursive;
  --as-hand: 'Caveat', 'Bradley Hand', cursive;
  --as-text: 'Atkinson Hyperlegible', 'Avenir Next', system-ui, sans-serif;
  --as-ease: cubic-bezier(.22, 1, .36, 1);
}
.as-chalkboard {
  background:
    radial-gradient(120% 80% at 20% 10%, rgba(255,255,255,.06), transparent 60%),
    radial-gradient(90% 70% at 85% 90%, rgba(255,255,255,.05), transparent 60%),
    radial-gradient(40% 20% at 60% 40%, rgba(255,255,255,.035), transparent 70%),
    var(--as-board);
  color: var(--as-chalk);
}
.as-kraft {
  background:
    radial-gradient(60% 40% at 30% 20%, rgba(255,255,255,.18), transparent 70%),
    radial-gradient(50% 50% at 80% 80%, rgba(80,50,20,.12), transparent 70%),
    repeating-linear-gradient(97deg, rgba(90,60,30,.05) 0 2px, transparent 2px 7px),
    var(--as-kraft);
  color: var(--as-ink);
}
.as-cloth {
  background-color: var(--as-cloth-light);
  background-image:
    linear-gradient(90deg, color-mix(in srgb, var(--as-cloth) 55%, transparent) 50%, transparent 50%),
    linear-gradient(color-mix(in srgb, var(--as-cloth) 55%, transparent) 50%, transparent 50%);
  background-size: 44px 44px;
}
.as-scene { display: block; width: 100%; height: auto; overflow: visible; }
.as-scene .bulb-glow { opacity: calc(var(--lit, 0) * .9); }
.as-scene .bulb-on { opacity: var(--lit, 0); }
.as-scene .glow { opacity: calc(var(--heat, 0) * 1); }
.as-scene .coal-hot { opacity: calc(var(--heat, 0) * var(--k, 1)); animation: as-pulse var(--d, 2.4s) ease-in-out infinite; }
.as-scene .flames { transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(calc(.05 + var(--heat, 0) * .95)) scaleX(calc(.6 + var(--heat, 0) * .4)); opacity: calc(var(--heat, 0) * 1.4 - .1); }
.as-scene .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: as-flicker var(--d, .9s) ease-in-out infinite alternate; }
.as-scene .smoke { opacity: calc(.55 - var(--heat, 0) * .45); }
.as-scene .smoke circle { animation: as-smoke 6s linear infinite; transform-box: fill-box; transform-origin: center; }
.as-scene .spark { opacity: 0; }
.as-scene.is-hot .spark { animation: as-spark var(--d, 1.6s) ease-out infinite; animation-delay: var(--delay, 0s); }
.as-scene .sky-warm { opacity: calc(var(--lit, 0) * .55 + var(--heat, 0) * .25); }
.as-scene .sizzle { opacity: calc(var(--lit, 0)); }
.as-scene .sizzle path { animation: as-steam 2.2s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.as-fan { transform-box: fill-box; transform-origin: 85% 95%; transition: transform .25s var(--as-ease); }
.as-scene.is-fanning .as-fan { animation: as-fan .32s ease-in-out infinite alternate; }
.as-scene.is-idle .as-fan { animation: as-fan-idle 2.6s ease-in-out infinite; }
@keyframes as-fan-idle { 0%, 70%, 100% { transform: rotate(0); } 78% { transform: rotate(-12deg); } 86% { transform: rotate(10deg); } 93% { transform: rotate(-4deg); } }
@keyframes as-pulse { 0%, 100% { fill-opacity: 1; } 50% { fill-opacity: .6; } }
@keyframes as-flicker { 0% { transform: scale(1, 1) skewX(0); } 50% { transform: scale(.92, 1.08) skewX(3deg); } 100% { transform: scale(1.05, .9) skewX(-3deg); } }
@keyframes as-smoke { 0% { transform: translate(0, 0) scale(.6); opacity: 0; } 15% { opacity: .9; } 100% { transform: translate(var(--dx, 20px), -150px) scale(2.2); opacity: 0; } }
@keyframes as-spark { 0% { transform: translate(0, 0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translate(var(--dx, 10px), -120px); opacity: 0; } }
@keyframes as-steam { 0%, 100% { transform: translateY(0); opacity: .2; } 50% { transform: translateY(-6px); opacity: .8; } }
@keyframes as-fan { from { transform: rotate(-14deg); } to { transform: rotate(16deg); } }
@media (prefers-reduced-motion: reduce) {
  .as-scene .flame, .as-scene .coal-hot, .as-scene .smoke circle, .as-scene .sizzle path, .as-scene.is-fanning .as-fan, .as-scene.is-idle .as-fan { animation: none; }
  .as-scene.is-hot .spark { animation: none; opacity: 0; }
}
`

/** Points along the string of lights: two gentle dips between three posts. */
const LIGHTS = (() => {
  const seg = (p0: number[], c: number[], p1: number[], n: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n
      const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0]
      const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]
      return [x, y]
    })
  return [...seg([-10, 34], [85, 96], [180, 46], 7), ...seg([180, 46], [275, 96], [370, 34], 7)]
})()
const BULB_TINTS = ['var(--as-bulb)', 'var(--as-chalk-pink)', 'var(--as-chalk-yellow)', 'var(--as-chalk-blue)']

/** A string of lights along the top of a scene, which glow with `--lit`. */
export function StringLights({ width = 360 }: { width?: number }) {
  const sx = width / 360
  // Soft halos are radial gradients, not blur filters: filters on moving or cropped SVG repaint
  // badly on phones and in hidden windows.
  const id = React.useId().replace(/:/g, '')
  return (
    <g transform={`scale(${sx} 1)`} aria-hidden="true">
      <defs>
        {BULB_TINTS.map((tint, k) => (
          <radialGradient key={k} id={`${id}-halo${k}`}>
            <stop offset="0" style={{ stopColor: tint, stopOpacity: 0.7 }} />
            <stop offset="1" style={{ stopColor: tint, stopOpacity: 0 }} />
          </radialGradient>
        ))}
      </defs>
      <path d="M-10 34 Q 85 96 180 46 Q 275 96 370 34" fill="none" stroke="var(--as-night-3)" strokeWidth="1.6" />
      {LIGHTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y + 4})`}>
          <circle className="bulb-glow" r="16" fill={`url(#${id}-halo${i % BULB_TINTS.length})`} />
          <rect x="-1.6" y="-5" width="3.2" height="4" fill="var(--as-night-3)" />
          <ellipse cy="3" rx="3.6" ry="5" fill="var(--as-night-3)" />
          <ellipse className="bulb-on" cy="3" rx="3.6" ry="5" fill={BULB_TINTS[i % BULB_TINTS.length]} />
        </g>
      ))}
    </g>
  )
}

const COALS: [number, number, number, number][] = [
  // x, y, size, glow strength
  [108, 300, 9, 0.9], [124, 304, 8, 0.6], [140, 299, 10, 1], [157, 305, 7, 0.7], [172, 300, 10, 1], [190, 304, 8, 0.8],
  [206, 299, 10, 1], [222, 305, 7, 0.6], [238, 300, 9, 0.9], [252, 304, 7, 0.5], [116, 292, 7, 0.8], [150, 291, 8, 0.9],
  [182, 292, 7, 1], [214, 291, 8, 0.8], [244, 292, 7, 0.7],
]
const FLAMES: [number, number, number][] = [
  // x, height, delay
  [122, 42, 0], [150, 58, 0.2], [180, 70, 0.1], [210, 56, 0.3], [238, 40, 0.15],
]
const SPARKS = Array.from({ length: 9 }, (_, i) => ({ x: 120 + ((i * 47) % 130), dx: ((i * 29) % 40) - 20, d: 1.2 + (i % 4) * 0.35, delay: (i * 0.27) % 1.6 }))

const flame = (x: number, h: number) => `M${x - 11} 300 C ${x - 14} ${300 - h * 0.45}, ${x - 2} ${300 - h * 0.6}, ${x} ${300 - h} C ${x + 3} ${300 - h * 0.62}, ${x + 15} ${300 - h * 0.45}, ${x + 11} 300 Z`

/**
 * The parrilla at night. Its fire follows the CSS variable `--heat` (0 to 1) and the lights `--lit`,
 * both set on an ancestor, so the opener can drive them every frame without re-rendering.
 */
export function GrillScene({ fanning, idle, hot, className = '', showFan = true, viewBox = '0 0 360 400', fit, id = 'as' }: { fanning?: boolean; idle?: boolean; hot?: boolean; className?: string; showFan?: boolean; viewBox?: string; fit?: string; id?: string }) {
  return (
    <svg className={`as-scene ${fanning ? 'is-fanning' : ''} ${idle ? 'is-idle' : ''} ${hot ? 'is-hot' : ''} ${className}`} viewBox={viewBox} preserveAspectRatio={fit} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--as-night)' }} />
          <stop offset="1" style={{ stopColor: 'var(--as-night-2)' }} />
        </linearGradient>
        <radialGradient id={`${id}-warm`} cx=".5" cy=".75" r=".7">
          <stop offset="0" style={{ stopColor: 'var(--as-ember)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--as-ember)', stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx=".5" cy=".5" r=".5">
          <stop offset="0" style={{ stopColor: 'var(--as-ember-hot)', stopOpacity: 0.95 }} />
          <stop offset=".45" style={{ stopColor: 'var(--as-ember)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--as-ember-deep)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--as-ember-deep)' }} />
          <stop offset=".45" style={{ stopColor: 'var(--as-ember)' }} />
          <stop offset="1" style={{ stopColor: 'var(--as-ember-hot)' }} />
        </linearGradient>
        <radialGradient id={`${id}-puff`}>
          <stop offset="0" style={{ stopColor: 'var(--as-smoke)', stopOpacity: 0.8 }} />
          <stop offset="1" style={{ stopColor: 'var(--as-smoke)', stopOpacity: 0 }} />
        </radialGradient>
        <pattern id={`${id}-bricks`} width="36" height="18" patternUnits="userSpaceOnUse">
          <rect width="36" height="18" style={{ fill: 'var(--as-brick)' }} />
          <path d="M0 .5H36M0 9.5H36M18 0V9M0 9V18M36 9V18" style={{ stroke: 'var(--as-brick-dark)' }} strokeWidth="1.4" fill="none" />
        </pattern>
      </defs>

      <rect width="360" height="400" fill={`url(#${id}-sky)`} />
      <rect className="sky-warm" width="360" height="400" fill={`url(#${id}-warm)`} />
      {[[40, 70, 1.2], [300, 110, 1], [250, 150, 1.4], [70, 160, 0.9], [330, 190, 1.1], [150, 120, 0.8], [20, 220, 1]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="var(--as-chalk)" opacity=".55" />
      ))}
      {/* The quinta: a dark tree and the line of the hills. */}
      <path d="M0 262 C 60 244, 120 254, 180 246 S 300 240, 360 254 V400 H0Z" fill="var(--as-night-2)" />
      <path d="M0 252 C 16 232, 8 196, 30 186 C 26 164, 56 150, 72 166 C 92 158, 104 182, 94 198 C 108 214, 92 240, 70 236 L 66 262 H 52 L 50 240 C 30 246, 4 262, 0 252Z" fill="var(--as-night-3)" opacity=".8" />
      <StringLights />

      {/* Smoke from the smoldering coals: thicker before the fire takes. */}
      <g className="smoke">
        {[[170, 250, 0, 10], [196, 246, 2, -14], [184, 252, 4, 24]].map(([x, y, delay, dx], i) => (
          <circle key={i} cx={x} cy={y} r="24" fill={`url(#${id}-puff)`} style={{ animationDelay: `${delay}s`, '--dx': `${dx}px` } as React.CSSProperties} />
        ))}
      </g>

      {/* The parrilla: a brick base, the fire box, the coals and the grate with the food. */}
      <rect x="62" y="262" width="236" height="128" rx="4" fill={`url(#${id}-bricks)`} />
      <rect x="62" y="262" width="236" height="10" fill="var(--as-brick-dark)" />
      <rect x="86" y="276" width="188" height="40" rx="3" fill="var(--as-board-deep)" />
      <ellipse className="glow" cx="180" cy="296" rx="120" ry="52" fill={`url(#${id}-glow)`} />
      {COALS.map(([x, y, s, k], i) => (
        <g key={i}>
          <path d={`M${x - s} ${y} q ${s * 0.3} ${-s * 0.9} ${s} ${-s * 0.8} q ${s * 0.9} ${s * 0.1} ${s} ${s * 0.7} q ${-s * 0.4} ${s * 0.6} ${-s} ${s * 0.5} q ${-s * 0.8} ${-s * 0.1} ${-s} ${-s * 0.4}Z`} fill="var(--as-coal)" stroke="var(--as-coal-edge)" strokeWidth="1" />
          <path className="coal-hot" style={{ '--k': k, '--d': `${1.8 + (i % 5) * 0.4}s` } as React.CSSProperties} d={`M${x - s * 0.6} ${y - s * 0.1} q ${s * 0.3} ${-s * 0.6} ${s * 0.6} ${-s * 0.5} q ${s * 0.6} ${s * 0.1} ${s * 0.6} ${s * 0.45} q ${-s * 0.3} ${s * 0.35} ${-s * 0.6} ${s * 0.3}Z`} fill="var(--as-ember)" />
        </g>
      ))}
      <g className="flames">
        {FLAMES.map(([x, h, delay], i) => (
          <g key={i} className="flame" style={{ animationDelay: `${delay}s`, '--d': `${0.7 + (i % 3) * 0.18}s` } as React.CSSProperties}>
            <path d={flame(x, h)} fill={`url(#${id}-flame)`} opacity=".92" />
            <path d={flame(x, h * 0.5)} fill="var(--as-ember-hot)" opacity=".8" transform={`translate(0 -2)`} />
          </g>
        ))}
      </g>
      {SPARKS.map((s, i) => (
        <circle key={i} className="spark" cx={s.x} cy={262} r="1.6" fill="var(--as-ember-hot)" style={{ '--dx': `${s.dx}px`, '--d': `${s.d}s`, '--delay': `${s.delay}s` } as React.CSSProperties} />
      ))}

      {/* The grate, its legs and what is on it. */}
      <g stroke="var(--as-chalk-dim)" strokeLinecap="round">
        <path d="M80 262 H280" strokeWidth="3" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${92 + i * 16} 256 V 266`} strokeWidth="1.4" />)}
        <path d="M80 262 V 252 M280 262 V 252" strokeWidth="2.4" />
      </g>
      <g>
        <rect x="104" y="244" width="46" height="13" rx="6.5" fill="var(--as-brick-dark)" transform="rotate(-4 127 250)" />
        <path d="M110 247 h34" stroke="var(--as-ember-deep)" strokeWidth="1.4" opacity=".5" transform="rotate(-4 127 250)" />
        <rect x="112" y="234" width="42" height="12" rx="6" fill="var(--as-brick)" transform="rotate(5 133 240)" />
        <path d="M168 258 C 168 240, 196 232, 222 238 C 246 243, 254 256, 246 260 Z" fill="var(--as-brick-dark)" />
        <path d="M178 254 C 186 244, 214 240, 236 250" fill="none" stroke="var(--as-chalk-soft)" strokeWidth="2" opacity=".45" />
        <path d="M254 258 c 0 -12 22 -12 22 0 Z" fill="var(--as-chalk-yellow)" opacity=".85" />
        <path d="M256 256 l 6 -7 M262 257 l 6 -8" stroke="var(--as-ember-deep)" strokeWidth="1.2" opacity=".6" />
      </g>
      <g className="sizzle" stroke="var(--as-chalk)" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <path d="M128 226 c -4 -6 4 -10 0 -16" style={{ animationDelay: '0s' }} />
        <path d="M200 226 c -4 -6 4 -10 0 -16" style={{ animationDelay: '.6s' }} />
        <path d="M218 222 c -4 -6 4 -10 0 -16" style={{ animationDelay: '1.2s' }} />
      </g>

      {showFan && (
        <g className="as-fan">
          {/* A woven straw fan, the asador's best friend. */}
          <path d="M280 370 L 318 400" stroke="var(--as-wood-dark)" strokeWidth="6" strokeLinecap="round" />
          <rect x="248" y="318" width="64" height="58" rx="10" fill="var(--as-kraft)" stroke="var(--as-kraft-dark)" strokeWidth="2" transform="rotate(-18 280 347)" />
          <g transform="rotate(-18 280 347)" stroke="var(--as-kraft-dark)" strokeWidth="1.3" opacity=".75">
            {Array.from({ length: 6 }, (_, i) => <path key={`a${i}`} d={`M${254 + i * 10} 322 V 372`} />)}
            {Array.from({ length: 5 }, (_, i) => <path key={`b${i}`} d={`M252 ${328 + i * 10} H 308`} />)}
          </g>
        </g>
      )}
    </svg>
  )
}

/** The chalk doodle for a slot of the "who brings what" board; any slot without one gets a star. */
export function SlotIcon({ id, size = 40 }: { id: string; size?: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const body: Record<string, React.ReactNode> = {
    meat: (
      <g {...common}>
        <path d="M7 22c0-8 8-13 17-12 7 1 10 6 9 11-1 7-9 10-16 10-6 0-10-3-10-9z" />
        <circle cx="25" cy="19" r="3.2" />
        <path d="M11 24c3 2 7 2 9 0M14 16c2-1 4-1 6 0" opacity=".7" />
      </g>
    ),
    sausages: (
      <g {...common}>
        <path d="M5 27c3-9 13-13 21-9" strokeWidth="6.5" />
        <path d="M5 27c3-9 13-13 21-9" stroke="var(--as-board)" strokeWidth="2.4" />
        <path d="M17 33c5-6 13-7 18-3" strokeWidth="6.5" />
        <path d="M17 33c5-6 13-7 18-3" stroke="var(--as-board)" strokeWidth="2.4" />
        <path d="M27 17l2-2M36 29l2-1" />
      </g>
    ),
    salads: (
      <g {...common}>
        <path d="M5 20h30c0 8-6 13-15 13S5 28 5 20z" />
        <path d="M11 20c0-5 4-8 8-8M19 20c1-5 5-8 10-6M14 14c2-3 6-4 8-2" />
        <circle cx="26" cy="18" r="1.6" />
      </g>
    ),
    bread: (
      <g {...common}>
        <path d="M6 29c0-10 6-16 14-16s14 6 14 16z" />
        <path d="M13 21l3 4M19 18l3 4M25 20l3 4" />
      </g>
    ),
    drinks: (
      <g {...common}>
        <path d="M17 5h6v7l3 4v19H14V16l3-4z" />
        <path d="M14 21h12M14 28h12" opacity=".7" />
        <path d="M30 14v18c0 2 2 3 4 3" opacity=".7" />
      </g>
    ),
    ice: (
      <g {...common}>
        <path d="M8 15l12-6 12 6v12l-12 6-12-6zM8 15l12 6 12-6M20 21v12" />
        <path d="M14 13l3 1" opacity=".6" />
      </g>
    ),
    charcoal: (
      <g {...common}>
        <path d="M9 11h22l2 24H7z" />
        <path d="M9 11c3-3 19-3 22 0" />
        <path d="M14 22c1-3 4-3 5 0s-4 3-5 0zM21 27c1-3 4-3 5 0s-4 3-5 0z" />
      </g>
    ),
    dessert: (
      <g {...common}>
        <path d="M6 29l28-10v12H6z" />
        <path d="M6 29v-6l28-10v6" />
        <circle cx="27" cy="10" r="2.6" />
        <path d="M27 7.5c1-2 3-3 4-3" />
      </g>
    ),
  }
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {body[id] ?? (
        <path {...common} d="M20 6l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z" />
      )}
    </svg>
  )
}

/** A hand-drawn chalk underline, for headings on the board. */
export function ChalkLine({ width = 160, color = 'var(--as-chalk-yellow)' }: { width?: number; color?: string }) {
  return (
    <svg className="as-chalkline" viewBox="0 0 160 10" width={width} height={(width / 160) * 10} aria-hidden="true" preserveAspectRatio="none">
      <path d="M2 6 C 40 2, 80 9, 120 4 S 150 5, 158 3" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
    </svg>
  )
}
