import * as React from 'react'

/*
 * The shower's art, drawn in SVG: a satin bow, a watercolor sky with clouds and pearls, a
 * hot-air balloon carrying a bundle, party balloons for the guesses, a baby scale and little
 * faces for the hair guess. Every colour is a `--bs-*` variable mixed once from the Kunobi
 * theme's tokens (`ART_CSS`), so the watercolor follows light and dark mode.
 */

/** The balloon tints a guest can pick, as stored, and the variable that paints each. */
export const HUES = ['blush', 'sky', 'butter', 'lilac', 'mint'] as const
export type Hue = (typeof HUES)[number]
export const hueVar = (hue?: string | null) => `var(--bs-hue-${HUES.includes(hue as Hue) ? hue : 'blush'})`

export const ART_CSS = `
/* A watercolor baby shower: powder sky, satin pink, pearl and butter, a plum ink for text.
   Pinyon Script for the parents' names, Cormorant Garamond for headings, Nunito Sans to read. */
.bs {
  --bs-card: hsl(var(--card));
  --bs-ink: color-mix(in oklab, hsl(var(--foreground)) 84%, hsl(var(--chart-6)));
  --bs-soft: color-mix(in oklab, hsl(var(--muted-foreground)) 82%, hsl(var(--chart-6)));
  --bs-pearl: color-mix(in oklab, hsl(var(--card)) 94%, hsl(var(--chart-6)));
  --bs-pearl-shade: color-mix(in oklab, hsl(var(--chart-6)) 16%, hsl(var(--card)));
  --bs-sky-top: color-mix(in oklab, hsl(var(--info)) 26%, hsl(var(--card)));
  --bs-sky: color-mix(in oklab, hsl(var(--info)) 13%, hsl(var(--card)));
  --bs-sky-low: color-mix(in oklab, hsl(var(--chart-7)) 12%, hsl(var(--card)));
  --bs-wash: color-mix(in oklab, hsl(var(--chart-7)) 9%, hsl(var(--card)));
  --bs-cloud: hsl(var(--card));
  --bs-satin: color-mix(in oklab, hsl(var(--chart-7)) 58%, hsl(var(--card)));
  --bs-satin-light: color-mix(in oklab, hsl(var(--chart-7)) 30%, hsl(var(--card)));
  --bs-satin-deep: color-mix(in oklab, hsl(var(--chart-7)) 72%, hsl(var(--foreground)));
  --bs-gold: color-mix(in oklab, hsl(var(--warning)) 62%, hsl(var(--card)));
  --bs-line: color-mix(in oklab, hsl(var(--chart-6)) 14%, hsl(var(--card)));
  --bs-accent: color-mix(in oklab, hsl(var(--chart-7)) 64%, hsl(var(--foreground)));
  --bs-on-accent: hsl(var(--card));
  --bs-hue-blush: color-mix(in oklab, hsl(var(--chart-7)) 42%, hsl(var(--card)));
  --bs-hue-sky: color-mix(in oklab, hsl(var(--info)) 38%, hsl(var(--card)));
  --bs-hue-butter: color-mix(in oklab, hsl(var(--warning)) 42%, hsl(var(--card)));
  --bs-hue-lilac: color-mix(in oklab, hsl(var(--chart-6)) 40%, hsl(var(--card)));
  --bs-hue-mint: color-mix(in oklab, hsl(var(--success)) 34%, hsl(var(--card)));
  --bs-script: 'Pinyon Script', 'Snell Roundhand', cursive;
  --bs-display: 'Cormorant Garamond', Garamond, Georgia, serif;
  --bs-text: 'Nunito Sans', 'Avenir Next', system-ui, sans-serif;
  --bs-ease: cubic-bezier(.22, 1, .36, 1);
}
.dark .bs {
  --bs-ink: hsl(var(--foreground));
  --bs-soft: hsl(var(--muted-foreground));
  --bs-pearl: color-mix(in oklab, hsl(var(--card)) 90%, hsl(var(--chart-6)));
  --bs-sky-top: color-mix(in oklab, hsl(var(--info)) 22%, hsl(var(--card)));
  --bs-sky: color-mix(in oklab, hsl(var(--info)) 11%, hsl(var(--card)));
  --bs-cloud: color-mix(in oklab, hsl(var(--foreground)) 16%, hsl(var(--card)));
  --bs-accent: color-mix(in oklab, hsl(var(--chart-7)) 70%, hsl(var(--foreground)));
  --bs-on-accent: hsl(var(--background));
  --bs-satin-deep: color-mix(in oklab, hsl(var(--chart-7)) 60%, hsl(var(--card)));
}
@keyframes bs-bob { 0%, 100% { transform: translate(-50%, -100%) translateY(0) rotate(-2deg) } 50% { transform: translate(-50%, -100%) translateY(-7px) rotate(2deg) } }
@keyframes bs-drift { from { transform: translateX(-6%) } to { transform: translateX(6%) } }
@keyframes bs-float { 0%, 100% { transform: translateY(0) rotate(-1.5deg) } 50% { transform: translateY(-10px) rotate(1.5deg) } }
@keyframes bs-rise { from { transform: translate(-50%, 80%) scale(.7); opacity: .4 } to { transform: translate(-50%, -100%); opacity: 1 } }
@media (prefers-reduced-motion: reduce) { .bs *, .bs *::before, .bs *::after { animation: none !important; transition-duration: .01ms !important } }
`

/** Satin and pearl gradients, shared by every drawing on the page. */
export function WatercolorDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bs-satin-v" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--bs-satin-deep)" />
          <stop offset=".35" stopColor="var(--bs-satin)" />
          <stop offset=".55" stopColor="var(--bs-satin-light)" />
          <stop offset="1" stopColor="var(--bs-satin)" />
        </linearGradient>
        <linearGradient id="bs-satin-h" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--bs-satin-deep)" />
          <stop offset=".35" stopColor="var(--bs-satin)" />
          <stop offset=".55" stopColor="var(--bs-satin-light)" />
          <stop offset="1" stopColor="var(--bs-satin)" />
        </linearGradient>
        <radialGradient id="bs-pearl" cx=".35" cy=".32" r=".75">
          <stop offset="0" stopColor="var(--bs-cloud)" />
          <stop offset=".55" stopColor="var(--bs-pearl)" />
          <stop offset="1" stopColor="var(--bs-pearl-shade)" />
        </radialGradient>
        <radialGradient id="bs-shine" cx=".3" cy=".28" r=".5">
          <stop offset="0" stopColor="var(--bs-cloud)" stopOpacity=".95" />
          <stop offset="1" stopColor="var(--bs-cloud)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
}

/** A satin bow; `pull` (0 tied … 1 untied) shrinks the loops and slides the tails away. */
export function Bow({ pull = 0, size = 220 }: { pull?: number; size?: number }) {
  const p = Math.max(0, Math.min(1, pull))
  const loop = 'M0 0 C -26 -44 -96 -52 -92 -8 C -88 30 -34 24 0 0 Z'
  const fold = 'M0 0 C -24 -26 -62 -30 -66 -10 C -50 -14 -24 -8 0 0 Z'
  const tail = 'M-4 8 C -16 40 -28 70 -46 104 L -30 98 L -22 112 C -10 78 -2 44 8 10 Z'
  return (
    <svg viewBox="-110 -80 220 200" width={size} height={size * (200 / 220)} aria-hidden="true" style={{ overflow: 'visible' }}>
      <g style={{ transform: `translate(${-p * 28}px, ${p * 70}px) rotate(${p * -18}deg)`, opacity: 1 - p * 0.9 }}>
        <path d={tail} fill="url(#bs-satin-v)" />
      </g>
      <g style={{ transform: `translate(${p * 28}px, ${p * 70}px) rotate(${p * 18}deg) scale(-1, 1)`, opacity: 1 - p * 0.9 }}>
        <path d={tail} fill="url(#bs-satin-v)" />
      </g>
      <g style={{ transform: `rotate(${-p * 50}deg) scale(${1 - p * 0.85})` }}>
        <path d={loop} fill="url(#bs-satin-h)" />
        <path d={fold} fill="var(--bs-satin-deep)" opacity=".28" />
        <path d="M-80 -20 C -70 -36 -46 -38 -30 -24" stroke="var(--bs-cloud)" strokeOpacity=".55" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <g style={{ transform: `rotate(${p * 50}deg) scale(${-(1 - p * 0.85)}, ${1 - p * 0.85})` }}>
        <path d={loop} fill="url(#bs-satin-h)" />
        <path d={fold} fill="var(--bs-satin-deep)" opacity=".28" />
        <path d="M-80 -20 C -70 -36 -46 -38 -30 -24" stroke="var(--bs-cloud)" strokeOpacity=".55" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <g style={{ transform: `scale(${1 - p * 0.7})` }}>
        <rect x="-15" y="-16" width="30" height="32" rx="10" fill="url(#bs-satin-v)" />
        <path d="M-9 -12 C -4 -4 -4 4 -9 12" stroke="var(--bs-satin-deep)" strokeOpacity=".35" strokeWidth="2" fill="none" />
        <circle cx="0" cy="0" r="5" fill="url(#bs-pearl)" />
      </g>
    </svg>
  )
}

/** A row of pearls hanging in a curve from `x1` to `x2`, sagging `sag`. */
export function Pearls({ x1, x2, y, sag, n = 17, r = 4.2 }: { x1: number; x2: number; y: number; sag: number; n?: number; r?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1)
        const x = x1 + (x2 - x1) * t
        const yy = y + sag * 4 * t * (1 - t)
        return <circle key={i} cx={x} cy={yy} r={r * (i % 4 === 0 ? 1.25 : 1)} fill="url(#bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth=".6" />
      })}
    </g>
  )
}

/** A soft watercolor cloud: a pale bleed behind a brighter body, no live filters (cheap to animate). */
export function Cloud({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  const body = (
    <>
      <ellipse cx="0" cy="0" rx="46" ry="16" />
      <circle cx="-16" cy="-10" r="18" />
      <circle cx="12" cy="-14" r="22" />
      <circle cx="32" cy="-4" r="13" />
    </>
  )
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="var(--bs-cloud)">
      <g transform="translate(-3 3) scale(1.12)" opacity=".35">{body}</g>
      <g opacity=".9">{body}</g>
      <ellipse cx="-4" cy="-18" rx="14" ry="5" opacity=".6" />
    </g>
  )
}

/** The hot-air balloon: pearl and blush stripes, a satin bow, ropes and a basket with a bundle. */
export function HotAirBalloon({ size = 170 }: { size?: number }) {
  const stripes = [-48, -28, -9, 9, 28]
  return (
    <svg viewBox="-70 -80 140 210" width={size} height={size * 1.5} aria-hidden="true">
      <defs>
        <clipPath id="bs-env">
          <path d="M0 -76 C 44 -76 66 -44 62 -12 C 58 18 30 42 16 62 L -16 62 C -30 42 -58 18 -62 -12 C -66 -44 -44 -76 0 -76 Z" />
        </clipPath>
      </defs>
      <path d="M0 -76 C 46 -78 70 -44 65 -10 C 60 20 30 44 16 64 L -16 64 C -30 44 -60 20 -65 -10 C -70 -44 -46 -78 0 -76 Z" fill="var(--bs-satin-light)" opacity=".45" />
      <g>
        <path d="M0 -76 C 44 -76 66 -44 62 -12 C 58 18 30 42 16 62 L -16 62 C -30 42 -58 18 -62 -12 C -66 -44 -44 -76 0 -76 Z" fill="var(--bs-pearl)" />
        <g clipPath="url(#bs-env)">
          {stripes.map((x, i) => (
            <path key={x} d={`M${x} -80 C ${x * 1.35} -30 ${x * 1.2} 20 ${x * 0.28} 70 L ${x * 0.28 + 10} 70 C ${x * 1.2 + 14} 20 ${x * 1.35 + 16} -30 ${x + 12} -80 Z`} fill={i % 2 ? 'var(--bs-hue-sky)' : 'var(--bs-satin)'} opacity=".85" />
          ))}
        </g>
      </g>
      <path d="M-40 -50 C -30 -66 -12 -72 2 -72" stroke="var(--bs-cloud)" strokeOpacity=".7" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Pearls x1={-50} x2={50} y={6} sag={14} n={13} r={2.6} />
      <g transform="translate(0 64) scale(.24)"><Bow /></g>
      <path d="M-15 62 L -12 96 M15 62 L 12 96 M-4 62 L -6 96 M4 62 L 6 96" stroke="var(--bs-soft)" strokeWidth="1.1" opacity=".7" />
      <path d="M-17 94 L 17 94 L 14 120 C 6 124 -6 124 -14 120 Z" fill="var(--bs-gold)" />
      <path d="M-15 102 H 15 M-14 110 H 14" stroke="var(--bs-satin-deep)" strokeOpacity=".35" strokeWidth="1.2" />
      {/* The bundle peeking out */}
      <ellipse cx="0" cy="90" rx="11" ry="7" fill="var(--bs-hue-sky)" />
      <circle cx="0" cy="84" r="7" fill="var(--bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth=".8" />
      <path d="M-3 84 q 1.4 1.2 2.6 0 M1 84 q 1.4 1.2 2.6 0" stroke="var(--bs-ink)" strokeWidth=".9" fill="none" strokeLinecap="round" />
      <circle cx="-4" cy="86.5" r="1.4" fill="var(--bs-satin)" opacity=".7" />
      <circle cx="4" cy="86.5" r="1.4" fill="var(--bs-satin)" opacity=".7" />
    </svg>
  )
}

/** A party balloon in a guest's tint, with its string. */
export function Balloon({ hue, size = 46, mine = false }: { hue: string; size?: number; mine?: boolean }) {
  return (
    <svg viewBox="-24 -30 48 92" width={size} height={size * (92 / 48)} aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M0 28 C -4 38 5 44 0 52 C -4 58 3 60 1 62" stroke="var(--bs-soft)" strokeWidth="1" fill="none" opacity=".75" />
      <path d="M0 -28 C 15 -28 22 -16 22 -4 C 22 12 9 24 0 26 C -9 24 -22 12 -22 -4 C -22 -16 -15 -28 0 -28 Z" fill={hueVar(hue)} />
      <path d="M-14 12 C -6 22 6 22 14 12 C 8 24 -8 24 -14 12 Z" fill="var(--bs-ink)" opacity=".08" />
      <path d="M-4 25 L 4 25 L 2 29 L -2 29 Z" fill={hueVar(hue)} />
      <ellipse cx="-8" cy="-12" rx="6" ry="9" fill="url(#bs-shine)" transform="rotate(20 -8 -12)" />
      {mine && <path d="M0 -28 C 15 -28 22 -16 22 -4 C 22 12 9 24 0 26 C -9 24 -22 12 -22 -4 C -22 -16 -15 -28 0 -28 Z" fill="none" stroke="var(--bs-accent)" strokeWidth="2" strokeDasharray="3 3" />}
    </svg>
  )
}

/** A tiny bundle: the real baby's marker in the guessing sky. */
export function Stork({ size = 54 }: { size?: number }) {
  return (
    <svg viewBox="-30 -30 60 60" width={size} height={size} aria-hidden="true">
      <circle r="27" fill="var(--bs-gold)" opacity=".18" /><circle r="21" fill="var(--bs-gold)" opacity=".22" />
      <path d="M0 -20 L 5 -6 L 20 -6 L 8 3 L 12 18 L 0 9 L -12 18 L -8 3 L -20 -6 L -5 -6 Z" fill="var(--bs-gold)" stroke="var(--bs-satin-deep)" strokeOpacity=".4" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  )
}

/** A baby's face for the hair guess: none, a little curl, or lots. */
export function BabyHead({ hair, size = 52 }: { hair: 'none' | 'little' | 'lots'; size?: number }) {
  return (
    <svg viewBox="-30 -32 60 60" width={size} height={size} aria-hidden="true">
      <circle r="22" fill="var(--bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth="1.5" />
      <circle cx="-23" cy="2" r="4" fill="var(--bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth="1.5" />
      <circle cx="23" cy="2" r="4" fill="var(--bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth="1.5" />
      <path d="M-10 2 q 3.5 3 7 0 M3 2 q 3.5 3 7 0" stroke="var(--bs-ink)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="-12" cy="9" r="3.4" fill="var(--bs-satin)" opacity=".55" />
      <circle cx="12" cy="9" r="3.4" fill="var(--bs-satin)" opacity=".55" />
      <path d="M-3 13 q 3 2.4 6 0" stroke="var(--bs-ink)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {hair === 'little' && <path d="M0 -21 C 6 -30 12 -22 5 -19 C 1 -17 -1 -21 3 -23" stroke="var(--bs-soft)" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
      {hair === 'lots' && (
        <path d="M-21 -6 C -24 -22 -10 -32 2 -29 C 16 -31 26 -18 21 -6 C 16 -14 12 -18 6 -16 C 2 -22 -6 -22 -8 -15 C -14 -18 -18 -12 -21 -6 Z" fill="var(--bs-soft)" opacity=".85" />
      )}
      {hair === 'none' && <path d="M-6 -17 q 6 -4 12 0" stroke="var(--bs-cloud)" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".9" />}
    </svg>
  )
}

/** A vintage baby scale whose needle points at `grams` between `min` and `max`. */
export function Scale({ grams, min, max, size = 150 }: { grams: number; min: number; max: number; size?: number }) {
  const k = Math.max(0, Math.min(1, (grams - min) / (max - min)))
  const angle = -120 + 240 * k
  const ticks = Array.from({ length: 13 }, (_, i) => -120 + i * 20)
  return (
    <svg viewBox="-70 -78 140 140" width={size} height={size} aria-hidden="true">
      <path d="M-58 -62 C -40 -74 40 -74 58 -62 C 50 -54 -50 -54 -58 -62 Z" fill="var(--bs-hue-sky)" />
      <rect x="-6" y="-58" width="12" height="16" fill="var(--bs-pearl-shade)" />
      <circle r="44" cy="4" fill="var(--bs-satin-light)" />
      <circle r="36" cy="4" fill="var(--bs-pearl)" stroke="var(--bs-pearl-shade)" strokeWidth="1.5" />
      {ticks.map((a, i) => (
        <line key={a} x1="0" y1={-31} x2="0" y2={i % 3 === 0 ? -24 : -27} stroke="var(--bs-soft)" strokeWidth={i % 3 === 0 ? 1.8 : 1} transform={`translate(0 4) rotate(${a})`} />
      ))}
      <g style={{ transform: `translate(0px, 4px) rotate(${angle}deg)`, transition: 'transform .35s var(--bs-ease)' }}>
        <path d="M-2 4 L 0 -28 L 2 4 Z" fill="var(--bs-accent)" />
        <circle r="4" fill="var(--bs-accent)" />
      </g>
      <path d="M-30 46 L -40 58 M30 46 L 40 58" stroke="var(--bs-soft)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** Small line icons for the details, drawn in the page's ink. */
export function Icon({ name, size = 22 }: { name: 'calendar' | 'pin' | 'cup' | 'dress' | 'gift' | 'clock' | 'chat' | 'copy'; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    pin: <><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
    cup: <><path d="M4 9h12v4.5A5.5 5.5 0 0 1 10.5 19h-1A5.5 5.5 0 0 1 4 13.5V9Z" /><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" /></>,
    dress: <><path d="M9 3l-1 4 2.2 2-5.2 11h14L13.8 9 16 7l-1-4" /><path d="M9 3c1 1.3 5 1.3 6 0" /></>,
    gift: <><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9Zm0 0c2-4 6-4 6-1.5S14 9 12 9Z" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
    chat: <><path d="M4 18.5V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8l-4 2.5Z" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}
