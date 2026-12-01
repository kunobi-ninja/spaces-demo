import * as React from 'react'

/*
 * The garden's art, drawn in SVG: daisies, butterflies, a bee, the hero scene and the shared
 * garden where each confirmed guest is a flower. Every colour is an `--inv-*` variable mapped
 * once onto the Kunobi theme's tokens (`ART_CSS`), so the garden follows light and dark mode.
 */

/** The petal tints a guest can pick for their daisy, as stored, and the variable that paints each. */
export const HUES = ['white', 'butter', 'blush', 'lilac', 'sky'] as const
export type Hue = (typeof HUES)[number]
export const hueVar = (hue?: string | null) => `var(--inv-hue-${HUES.includes(hue as Hue) ? hue : 'white'})`

export const ART_CSS = `
/* The look of a daisy garden: white petals, butter and pollen yellows, a deep stem green on a pale
   blossom pink, Young Serif for display and Jost for text. Each colour is built from theme tokens. */
.dz {
  --inv-ink: color-mix(in oklab, hsl(var(--foreground)) 86%, hsl(var(--success)));
  --inv-soft: color-mix(in oklab, hsl(var(--muted-foreground)) 85%, hsl(var(--success)));
  --inv-paper: hsl(var(--card));
  --inv-page: hsl(var(--background));
  /* The pale pink behind the card, the reply section and the family's panels. */
  --inv-wash: color-mix(in oklab, hsl(var(--chart-7)) 13%, hsl(var(--card)));
  --inv-line: color-mix(in oklab, hsl(var(--success)) 10%, hsl(var(--card)));
  --inv-stem: color-mix(in oklab, color-mix(in oklab, hsl(var(--success)) 62%, hsl(var(--foreground))) 78%, hsl(var(--muted-foreground)));
  --inv-leaf: var(--inv-stem);
  --inv-leaf-dark: color-mix(in oklab, color-mix(in oklab, hsl(var(--success)) 50%, hsl(var(--foreground))) 82%, hsl(var(--muted-foreground)));
  --inv-on-leaf: hsl(var(--card));
  --inv-meadow-far: color-mix(in oklab, hsl(var(--success)) 9%, hsl(var(--card)));
  --inv-meadow: color-mix(in oklab, hsl(var(--success)) 18%, hsl(var(--card)));
  --inv-meadow-near: color-mix(in oklab, hsl(var(--success)) 30%, hsl(var(--card)));
  --inv-sky-top: color-mix(in oklab, hsl(var(--success)) 6%, hsl(var(--card)));
  --inv-sky: color-mix(in oklab, hsl(var(--warning)) 10%, hsl(var(--card)));
  --inv-sun: color-mix(in oklab, hsl(var(--warning)) 70%, hsl(var(--card)));
  --inv-pollen: color-mix(in oklab, hsl(var(--warning)) 82%, hsl(var(--card)));
  --inv-pollen-deep: color-mix(in oklab, hsl(var(--warning)) 78%, hsl(var(--foreground)));
  --inv-yolk: color-mix(in oklab, hsl(var(--warning)) 72%, hsl(var(--foreground)));
  /* Yellow from --warning: chart colours change hue between themes (one theme's chart-4 is blue). */
  --inv-butter: color-mix(in oklab, hsl(var(--warning)) 34%, hsl(var(--card)));
  --inv-cloud: hsl(var(--card));
  --inv-petal: hsl(var(--card));
  --inv-petal-edge: color-mix(in oklab, hsl(var(--success)) 16%, hsl(var(--card)));
  --inv-petal-shade: color-mix(in oklab, hsl(var(--success)) 10%, hsl(var(--card)));
  --inv-wing-a: color-mix(in oklab, hsl(var(--chart-7)) 70%, hsl(var(--card)));
  --inv-wing-b: color-mix(in oklab, hsl(var(--chart-6)) 65%, hsl(var(--card)));
  --inv-bee: hsl(var(--warning));
  --inv-bee-band: var(--inv-ink);
  --inv-block-ink: var(--inv-leaf-dark);
  --inv-hue-white: var(--inv-petal);
  --inv-hue-butter: color-mix(in oklab, hsl(var(--warning)) 45%, hsl(var(--card)));
  --inv-hue-blush: color-mix(in oklab, hsl(var(--chart-7)) 38%, hsl(var(--card)));
  --inv-hue-lilac: color-mix(in oklab, hsl(var(--chart-6)) 38%, hsl(var(--card)));
  --inv-hue-sky: color-mix(in oklab, hsl(var(--chart-2)) 35%, hsl(var(--card)));
  --inv-shadow: var(--inv-stem);
  --inv-display: 'Young Serif', Georgia, serif;
  --inv-text: 'Jost', 'Avenir Next', system-ui, sans-serif;
  --inv-ease: cubic-bezier(.22, 1, .36, 1);
}
.dark .dz {
  --inv-ink: hsl(var(--foreground));
  --inv-soft: hsl(var(--muted-foreground));
  --inv-stem: color-mix(in oklab, hsl(var(--success)) 70%, hsl(var(--foreground)));
  --inv-leaf: color-mix(in oklab, hsl(var(--success)) 55%, hsl(var(--foreground)));
  --inv-leaf-dark: color-mix(in oklab, hsl(var(--success)) 45%, hsl(var(--foreground)));
  --inv-on-leaf: hsl(var(--background));
  --inv-line: color-mix(in oklab, hsl(var(--success)) 14%, hsl(var(--card)));
  --inv-wash: color-mix(in oklab, hsl(var(--chart-7)) 16%, hsl(var(--card)));
  --inv-meadow-far: color-mix(in oklab, hsl(var(--success)) 14%, hsl(var(--card)));
  --inv-meadow: color-mix(in oklab, hsl(var(--success)) 22%, hsl(var(--card)));
  --inv-meadow-near: color-mix(in oklab, hsl(var(--success)) 32%, hsl(var(--card)));
  --inv-sky-top: color-mix(in oklab, hsl(var(--chart-3)) 30%, hsl(var(--card)));
  --inv-sky: color-mix(in oklab, hsl(var(--chart-6)) 12%, hsl(var(--card)));
  --inv-butter: color-mix(in oklab, hsl(var(--warning)) 16%, hsl(var(--card)));
  --inv-petal: color-mix(in oklab, hsl(var(--foreground)) 94%, hsl(var(--warning)));
  --inv-petal-edge: color-mix(in oklab, hsl(var(--foreground)) 70%, hsl(var(--success)));
  --inv-petal-shade: color-mix(in oklab, hsl(var(--foreground)) 80%, hsl(var(--success)));
  --inv-cloud: color-mix(in oklab, hsl(var(--foreground)) 22%, hsl(var(--card)));
  --inv-bee-band: hsl(var(--background));
  --inv-block-ink: hsl(var(--background));
  --inv-hue-butter: color-mix(in oklab, hsl(var(--warning)) 80%, hsl(var(--foreground)));
  --inv-hue-blush: color-mix(in oklab, hsl(var(--chart-7)) 55%, hsl(var(--foreground)));
  --inv-hue-lilac: color-mix(in oklab, hsl(var(--chart-6)) 55%, hsl(var(--foreground)));
  --inv-hue-sky: color-mix(in oklab, hsl(var(--chart-2)) 50%, hsl(var(--foreground)));
}
/* Pastel yellow. Themes have no yellow token: --warning is amber, and amber lightened reads as peach.
   Where the browser can derive colours, turn the theme's light amber a little towards yellow. */
@supports (color: oklch(from red l c h)) {
  .dz {
    --inv-butter: oklch(from color-mix(in oklab, hsl(var(--warning)) 36%, hsl(var(--card))) calc(l + 0.02) calc(c * 1.7) calc(h + 24));
    --inv-hue-butter: oklch(from color-mix(in oklab, hsl(var(--warning)) 48%, hsl(var(--card))) calc(l + 0.01) calc(c * 1.5) calc(h + 24));
  }
  .dark .dz {
    --inv-butter: oklch(from color-mix(in oklab, hsl(var(--warning)) 16%, hsl(var(--card))) l calc(c * 1.4) calc(h + 24));
    --inv-hue-butter: oklch(from color-mix(in oklab, hsl(var(--warning)) 80%, hsl(var(--foreground))) l c calc(h + 24));
  }
}
.dz-flap { transform-box: fill-box; transform-origin: 100% 50%; animation: dz-flap .32s ease-in-out infinite alternate; }
.dz-flap.r { transform-origin: 0% 50%; }
.dz-drift { animation: dz-drift 26s linear infinite; }
.dz-drift.slow { animation-duration: 40s; animation-delay: -12s; }
.dz-spin { transform-box: fill-box; transform-origin: center; animation: dz-spin 60s linear infinite; }
.dz-sway { transform-box: fill-box; transform-origin: 50% 100%; animation: dz-sway 5s ease-in-out infinite alternate; }
.dz-bob { animation: dz-bob 3.2s ease-in-out infinite alternate; }
.dz-sprout { transform-box: fill-box; transform-origin: 50% 100%; animation: dz-sprout 1.1s var(--inv-ease) both; }
.dz-pop { transform-box: fill-box; transform-origin: center; animation: dz-pop .7s var(--inv-ease) both; }
.dz-mine-ring { transform-box: fill-box; transform-origin: center; animation: dz-ring 2.4s ease-out infinite; }
@keyframes dz-flap { from { transform: scaleX(1); } to { transform: scaleX(.25); } }
@keyframes dz-drift { from { transform: translateX(-140px); } to { transform: translateX(560px); } }
@keyframes dz-spin { to { transform: rotate(360deg); } }
@keyframes dz-sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
@keyframes dz-bob { from { transform: translateY(-4px); } to { transform: translateY(5px); } }
@keyframes dz-sprout { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes dz-pop { 0% { transform: scale(0) rotate(-40deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
@keyframes dz-ring { 0% { transform: scale(.7); opacity: .9; } 100% { transform: scale(1.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .dz *, .dz *::before, .dz *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; animation-delay: 0ms !important; transition-duration: .01ms !important; }
}
`

/** Whether the reader asked for less motion. */
export function useReducedMotion() {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  const [reduced, setReduced] = React.useState(() => !!query?.matches)
  React.useEffect(() => {
    if (!query) return
    const on = () => setReduced(query.matches)
    query.addEventListener?.('change', on)
    return () => query.removeEventListener?.('change', on)
  }, [query])
  return reduced
}

/** One daisy petal, pointing up from the centre, in a -60..60 box. */
export const PETAL = 'M-4 -13 C -8.6 -26, -9.6 -46, -5.2 -54 Q 0 -59.5 5.2 -54 C 9.6 -46, 8.6 -26, 4 -13 Z'

/** The big daisy's petals: a slightly irregular ring, with where each one falls when plucked. */
export const PETALS = Array.from({ length: 21 }, (_, i) => ({
  i,
  angle: (i * 360) / 21 + (((i * 53) % 5) - 2) * 1.8,
  len: 0.86 + (((i * 37) % 7) / 6) * 0.14,
  dx: (((i * 47) % 9) - 4) * 16,
  spin: (((i * 31) % 7) - 3) * 70,
  ox: Math.sin((((i * 360) / 21) * Math.PI) / 180) * 160,
  oy: -Math.cos((((i * 360) / 21) * Math.PI) / 180) * 160,
}))

const SEEDS = Array.from({ length: 120 }, (_, i) => {
  const r = 1.18 * Math.sqrt(i + 0.5)
  const a = i * 2.39996
  return [Math.cos(a) * r, Math.sin(a) * r]
})

/** The gradients the big daisy uses; `id` keeps two daisies on one page apart. */
export function DaisyDefs({ id, fill = 'var(--inv-petal)' }: { id: string; fill?: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-petal`} x1="0" y1="-13" x2="0" y2="-58" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="var(--inv-petal-shade)" />
        <stop offset=".35" stopColor={fill} />
      </linearGradient>
      <radialGradient id={`${id}-disc`}>
        <stop offset="0" stopColor="var(--inv-pollen)" />
        <stop offset="1" stopColor="var(--inv-pollen-deep)" />
      </radialGradient>
    </defs>
  )
}

export function Petal({ id, angle, len }: { id: string; angle: number; len: number }) {
  return (
    <g transform={`rotate(${angle}) scale(1 ${len})`}>
      <path d={PETAL} fill={`url(#${id}-petal)`} stroke="var(--inv-petal-edge)" strokeWidth=".5" vectorEffect="non-scaling-stroke" />
      <path d="M0 -17 L0 -49" stroke="var(--inv-petal-edge)" strokeWidth=".6" vectorEffect="non-scaling-stroke" opacity=".7" />
    </g>
  )
}

export function DaisyCenter({ id, className }: { id: string; className?: string }) {
  return (
    <g className={className}>
      <circle r="14" fill={`url(#${id}-disc)`} />
      {SEEDS.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r=".62" fill="var(--inv-yolk)" opacity=".55" />
      ))}
    </g>
  )
}

/** A whole big daisy (all petals), for decoration and the confirmation. */
export function Daisy({ id, size = 120, fill, className, grow }: { id: string; size?: number; fill?: string; className?: string; grow?: boolean }) {
  return (
    <svg className={className} width={size} height={size} viewBox="-60 -60 120 120" aria-hidden="true" style={{ overflow: 'visible' }}>
      <DaisyDefs id={id} fill={fill} />
      {PETALS.map((p) => (
        <g key={p.i} className={grow ? 'dz-pop' : undefined} style={grow ? { animationDelay: `${200 + p.i * 45}ms` } : undefined}>
          <Petal id={id} angle={p.angle} len={p.len} />
        </g>
      ))}
      <DaisyCenter id={id} className={grow ? 'dz-pop' : undefined} />
    </svg>
  )
}

/** A small daisy head (12 petals) centred on 0,0 with radius ~r, for gardens and icons. */
export function MiniDaisy({ r = 10, fill = 'var(--inv-petal)', open = true }: { r?: number; fill?: string; open?: boolean }) {
  if (!open) {
    // A bud: closed petals peeking out of green sepals.
    return (
      <g>
        <ellipse cx="0" cy={-r * 0.2} rx={r * 0.42} ry={r * 0.7} fill={fill} stroke="var(--inv-petal-edge)" strokeWidth=".6" />
        <path d={`M${-r * 0.5} ${r * 0.1} Q 0 ${r * 0.9} ${r * 0.5} ${r * 0.1} Q 0 ${r * 0.35} ${-r * 0.5} ${r * 0.1} Z`} fill="var(--inv-stem)" />
      </g>
    )
  }
  return (
    <g>
      {Array.from({ length: 12 }, (_, k) => (
        <ellipse key={k} cx="0" cy={-r * 0.58} rx={r * 0.2} ry={r * 0.48} transform={`rotate(${k * 30})`} fill={fill} stroke="var(--inv-petal-edge)" strokeWidth=".5" />
      ))}
      <circle r={r * 0.3} fill="var(--inv-pollen)" />
      <circle r={r * 0.3} fill="none" stroke="var(--inv-pollen-deep)" strokeWidth=".6" opacity=".6" />
    </g>
  )
}

/** A butterfly at x,y, flapping; `hue` picks its wings. */
export function Butterfly({ x, y, scale = 1, wing = 'var(--inv-wing-a)', delay = 0 }: { x: number; y: number; scale?: number; wing?: string; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="dz-bob" style={{ animationDelay: `${delay}s` }}>
        <g className="dz-flap" style={{ animationDelay: `${delay}s` }}>
          <path d="M0 0 C -10 -14, -22 -10, -16 0 C -22 8, -10 14, 0 2 Z" fill={wing} opacity=".92" />
          <circle cx="-11" cy="-4" r="2.2" fill="var(--inv-paper)" opacity=".7" />
        </g>
        <g className="dz-flap r" style={{ animationDelay: `${delay}s` }}>
          <path d="M0 0 C 10 -14, 22 -10, 16 0 C 22 8, 10 14, 0 2 Z" fill={wing} opacity=".92" />
          <circle cx="11" cy="-4" r="2.2" fill="var(--inv-paper)" opacity=".7" />
        </g>
        <rect x="-1.2" y="-6" width="2.4" height="12" rx="1.2" fill="var(--inv-ink)" />
        <path d="M0 -6 q -3 -5 -5 -6 M0 -6 q 3 -5 5 -6" stroke="var(--inv-ink)" strokeWidth=".7" fill="none" />
      </g>
    </g>
  )
}

/** A round little bee; it follows `path` unless the reader asked for less motion. */
export function Bee({ path, x = 0, y = 0, dur = 14, still }: { path: string; x?: number; y?: number; dur?: number; still?: boolean }) {
  const body = (
    <g>
      <ellipse cx="-2" cy="-7" rx="5" ry="4" fill="var(--inv-cloud)" opacity=".85" className="dz-flap" />
      <ellipse cx="3" cy="-7" rx="5" ry="4" fill="var(--inv-cloud)" opacity=".85" className="dz-flap r" />
      <ellipse cx="0" cy="0" rx="8" ry="6" fill="var(--inv-bee)" />
      <path d="M-2.5 -5.6 v11.2 M2.5 -5.6 v11.2" stroke="var(--inv-bee-band)" strokeWidth="2" />
      <circle cx="6.5" cy="-1" r="1" fill="var(--inv-bee-band)" />
    </g>
  )
  if (still) return <g transform={`translate(${x} ${y})`}>{body}</g>
  return (
    <g>
      {body}
      <animateMotion dur={`${dur}s`} repeatCount="indefinite" rotate="auto" path={path} />
    </g>
  )
}

export interface Plant {
  id: string
  first: string
  rsvp: 'yes' | 'maybe' | 'no'
  hue?: string | null
  mine?: boolean
}

/** Where the n-th of `total` flowers grows: three depths, spread along the ground. */
function slot(i: number, total: number) {
  const rows = 3
  const row = i % rows
  const perRow = Math.max(1, Math.ceil(total / rows))
  const col = Math.floor(i / rows)
  const jitter = (((i * 37) % 11) - 5) * 2.4
  const x = 24 + ((col + 0.5 + (row === 1 ? 0.33 : row === 2 ? -0.2 : 0)) / perRow) * 352 + jitter
  const ground = [150, 172, 196][row]
  const scale = [0.95, 1.1, 1.28][row]
  return { x: Math.max(18, Math.min(382, x)), ground, scale, row }
}

/**
 * The shared garden: one daisy per family coming (in the tint they picked), a bud for each maybe.
 * The reader's own flower wears a ring. `planting` replays the growing animation for theirs.
 */
export function Garden({ plants, youLabel, still }: { plants: Plant[]; youLabel: string; still?: boolean }) {
  const shown = plants.filter((p) => p.rsvp !== 'no')
  const placed = shown.map((p, i) => ({ p, ...slot(i, shown.length) })).sort((a, b) => a.row - b.row)
  return (
    <svg className="dz-garden" viewBox="0 36 400 184" role="img" aria-label={shown.map((p) => p.first).filter(Boolean).join(', ') || undefined}>
      <defs>
        <linearGradient id="dz-garden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--inv-sky-top)" />
          <stop offset="1" stopColor="var(--inv-butter)" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" rx="0" fill="url(#dz-garden-sky)" />
      <path d="M0 132 C 90 112, 190 126, 270 120 S 370 112, 400 120 V220 H0 Z" fill="var(--inv-meadow-far)" />
      <path d="M0 160 C 100 146, 200 160, 300 152 S 380 150, 400 156 V220 H0 Z" fill="var(--inv-meadow)" />
      <path d="M0 190 C 90 182, 210 194, 300 186 S 380 186, 400 190 V220 H0 Z" fill="var(--inv-meadow-near)" />
      {placed.map(({ p, x, ground, scale }, k) => {
        const h = 34 + ((p.id.length * 7 + k * 5) % 14)
        return (
          <g key={p.id} transform={`translate(${x} ${ground}) scale(${scale})`}>
            {p.first ? <title>{p.first}</title> : null}
            <g className="dz-sprout" style={{ animationDelay: `${(p.mine ? 0.2 : 0.05 * k).toFixed(2)}s` }}>
              <path d={`M0 0 C 2 ${-h * 0.4}, -2 ${-h * 0.7}, 0 ${-h}`} stroke="var(--inv-stem)" strokeWidth="2" fill="none" />
              <path d={`M0 ${-h * 0.35} q 9 -6 13 -2 q -6 6 -13 2 Z`} fill="var(--inv-stem)" />
            </g>
            <g transform={`translate(0 ${-h})`}>
              <g className="dz-pop" style={{ animationDelay: `${(p.mine ? 0.9 : 0.05 * k + 0.5).toFixed(2)}s` }}>
                {p.mine && <circle r="17" fill="none" stroke="var(--inv-pollen)" strokeWidth="2" className={still ? undefined : 'dz-mine-ring'} />}
                <MiniDaisy r={p.rsvp === 'yes' ? 12 : 10} open={p.rsvp === 'yes'} fill={hueVar(p.hue)} />
              </g>
              {p.mine && (
                <text y="-20" textAnchor="middle" fontFamily="var(--inv-text)" fontWeight="600" fontSize="11" fill="var(--inv-leaf)">{youLabel}</text>
              )}
            </g>
          </g>
        )
      })}
      <Butterfly x={60} y={66} scale={0.7} wing="var(--inv-wing-b)" delay={0.3} />
      <Butterfly x={330} y={58} scale={0.6} wing="var(--inv-wing-a)" delay={1.1} />
      <Bee still={still} x={220} y={70} dur={18} path="M30 70 C 120 20, 220 110, 300 50 S 390 90, 320 110 S 90 120, 30 70 Z" />
    </svg>
  )
}
