import * as React from 'react'
import type { Side, Team } from './party'

/*
 * The watch party's artwork, drawn in SVG and CSS for this demo: the two made-up clubs' crests,
 * the LED scoreboard, the floodlights and the living room with the big TV. The invitation is a
 * stadium at night in every theme, so its colours are the artwork's own, named once below as
 * `--wp-*` variables; the Organizer uses the app's theme tokens and borrows only the club colours.
 */

export const ART_CSS = `
.wp-art {
  --wp-night: #0f1d33;
  --wp-night-2: #182c4d;
  --wp-night-3: #23406b;
  --wp-board: #0a1428;
  --wp-led: #ffb21e;
  --wp-led-hot: #ffd27a;
  --wp-led-off: #2b2a2a;
  --wp-flood: #f3f8ff;
  --wp-turf: #2f8a55;
  --wp-turf-2: #3a9b62;
  --wp-turf-deep: #1d6240;
  --wp-turf-deep-2: #226d48;
  --wp-home: #17b3a3;
  --wp-home-deep: #0c6f66;
  --wp-away: #e2463b;
  --wp-away-deep: #9b231c;
  --wp-neutral: #ffb21e;
  --wp-neutral-deep: #a66a00;
  --wp-paper: #f6efdf;
  --wp-paper-2: #e9dfc8;
  --wp-ink: #15213a;
  --wp-text: #e9eff9;
  --wp-mute: #a2b3cf;
  --wp-popcorn: #fff3cc;
  --wp-wood: #6b4a35;
  --wp-sofa: #36507d;
  --wp-sofa-2: #2a416a;
  --wp-live: #34d27f;
  --wp-shadow: #050b16b3;
  --wp-led-font: 'Doto', 'Courier New', monospace;
  --wp-display: 'Big Shoulders', 'Arial Narrow', sans-serif;
  --wp-body: 'Barlow', 'Helvetica Neue', system-ui, sans-serif;
  --wp-ease: cubic-bezier(.22, 1, .36, 1);
}
.wp-team-home { --wp-team: var(--wp-home); --wp-team-deep: var(--wp-home-deep); }
.wp-team-away { --wp-team: var(--wp-away); --wp-team-deep: var(--wp-away-deep); }
.wp-team-neutral { --wp-team: var(--wp-neutral); --wp-team-deep: var(--wp-neutral-deep); }

/* LED scoreboard */
.wp-board { position: relative; min-width: 0; box-sizing: border-box; padding: 14px 14px 16px; border-radius: 14px; background: var(--wp-board); background-image: radial-gradient(circle, var(--wp-led-off) 1.1px, transparent 1.5px); background-size: 6px 6px; box-shadow: inset 0 0 0 3px var(--wp-night-3), inset 0 0 0 6px var(--wp-board), 0 30px 60px -30px #000; color: var(--wp-led); font-family: var(--wp-led-font); font-weight: 900; text-transform: uppercase; }
.wp-board::before, .wp-board::after { content: ''; position: absolute; top: 8px; width: 6px; height: 6px; border-radius: 50%; background: var(--wp-night-3); }
.wp-board::before { left: 8px; } .wp-board::after { right: 8px; }
.wp-glow { text-shadow: 0 0 6px color-mix(in oklab, var(--wp-led) 70%, transparent), 0 0 18px color-mix(in oklab, var(--wp-led) 35%, transparent); }
.wp-board-ticker { contain: inline-size; overflow: hidden; margin: 0 4px 10px; padding-bottom: 8px; border-bottom: 2px dotted var(--wp-night-3); white-space: nowrap; font-size: 15px; font-weight: 700; letter-spacing: .04em; }
.wp-board-ticker span { display: inline-block; animation: wp-ticker 30s linear infinite; }
.wp-board-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 6px; }
.wp-board-team { display: flex; align-items: center; gap: 8px; font-size: clamp(22px, 7vw, 34px); }
.wp-board-team.away { justify-content: flex-end; }
.wp-board-team svg { flex: none; width: clamp(30px, 9vw, 44px); height: auto; }
.wp-board-score { display: flex; justify-content: center; padding: 0 4px; }
.wp-board-score .wp-dots { height: clamp(46px, 14vw, 72px); width: auto; }
.wp-board-clock { display: grid; justify-items: center; gap: 4px; margin-top: 12px; }
.wp-board-clock > p { margin: 0; font-size: 15px; letter-spacing: .06em; color: var(--wp-led-hot); }
.wp-cells { display: flex; gap: 8px; }
.wp-cells div { display: grid; justify-items: center; min-width: 58px; padding: 6px 6px 4px; border-radius: 8px; background: color-mix(in oklab, var(--wp-board) 70%, #000); box-shadow: inset 0 0 0 1px var(--wp-night-2); }
.wp-cells .wp-dots { height: clamp(24px, 7vw, 32px); width: auto; }
.wp-cells small { margin-top: 3px; font: 600 11px var(--wp-body); text-transform: none; letter-spacing: .02em; color: var(--wp-mute); }
.wp-board-big { margin: 0; font-size: clamp(30px, 9vw, 44px); letter-spacing: .04em; }

.wp-dots { display: block; overflow: visible; }
.wp-dots .on { fill: var(--wp-led); }
.wp-dots .off { fill: var(--wp-led-off); opacity: .55; }

/* Crests and floodlights */
.wp-crest { display: block; overflow: visible; }
.wp-pylon .wp-bulb { fill: color-mix(in oklab, var(--wp-flood) 22%, var(--wp-night-2)); }
.wp-flicker .wp-pylon .wp-bulb { transition: fill .3s; }
.wp-lit .wp-pylon .wp-bulb { fill: var(--wp-flood); filter: drop-shadow(0 0 3px var(--wp-flood)); }
.wp-beam { opacity: 0; transition: opacity .6s; }
.wp-lit .wp-beam { opacity: 1; }
.wp-lit.wp-flicker .wp-beam { animation: wp-flicker 1s steps(1) both; }
.wp-flicker .wp-pylon:nth-child(2) .wp-bulb { transition-delay: .25s; }

/* Living room */
.wp-room { display: block; width: 100%; height: auto; }
.wp-kernel { animation: wp-pop 2.6s ease-in infinite; transform-box: fill-box; }
.wp-screen-glow { animation: wp-glow 3.2s ease-in-out infinite; }
.wp-ball { animation: wp-ball 4s ease-in-out infinite alternate; }

@keyframes wp-ticker { to { transform: translateX(-50%); } }
@keyframes wp-flicker { 0% { opacity: .2; } 12% { opacity: .9; } 18% { opacity: .1; } 30% { opacity: 1; } 38% { opacity: .5; } 46%, 100% { opacity: 1; } }
@keyframes wp-pop { 0%, 60% { transform: translateY(0); opacity: 0; } 64% { opacity: 1; } 80% { transform: translateY(-16px); opacity: 1; } 100% { transform: translateY(-2px); opacity: 0; } }
@keyframes wp-glow { 0%, 100% { opacity: .35; } 50% { opacity: .6; } }
@keyframes wp-ball { from { transform: translate(0, 0); } to { transform: translate(34px, -10px); } }
@media (prefers-reduced-motion: reduce) {
  .wp-board-ticker span { animation: none; }
  .wp-kernel, .wp-screen-glow, .wp-ball, .wp-lit.wp-flicker .wp-beam { animation: none; }
}
`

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

export const teamClass = (team: Team | string) => `wp-team-${team === 'home' || team === 'away' ? team : 'neutral'}`

const SHIELD = 'M0 -30 C 10 -30 18 -27 24 -24 L 24 2 C 24 16 12 25 0 31 C -12 25 -24 16 -24 2 L -24 -24 C -18 -27 -10 -30 0 -30 Z'

/** A club's crest: the Rovers' lighthouse over the bay, the Foxes' fox head. */
export function Crest({ side, size = 44, className = '' }: { side: Side; size?: number; className?: string }) {
  const home = side === 'home'
  return (
    <svg className={`wp-crest ${className}`} viewBox="-28 -34 56 68" width={size} height={size * 68 / 56} aria-hidden="true">
      <path d={SHIELD} fill={home ? 'var(--wp-home)' : 'var(--wp-away)'} stroke="var(--wp-paper)" strokeWidth="3" />
      <path d={SHIELD} fill="none" stroke={home ? 'var(--wp-home-deep)' : 'var(--wp-away-deep)'} strokeWidth="1.2" transform="scale(.82)" />
      {home ? (
        <g>
          <path d="M-20 -6 L -3 -11 L -3 -7 Z M20 -6 L 3 -11 L 3 -7 Z" fill="var(--wp-led-hot)" opacity=".85" />
          <path d="M-4 14 L -3 -6 L 3 -6 L 4 14 Z" fill="var(--wp-paper)" />
          <path d="M-3.4 4 H 3.4 M -3.2 -1 H 3.2" stroke="var(--wp-away)" strokeWidth="2" />
          <rect x="-3.5" y="-12" width="7" height="6" rx="1" fill="var(--wp-led)" />
          <path d="M-5 -12 L 0 -17 L 5 -12 Z" fill="var(--wp-ink)" />
          <path d="M-18 16 q 4.5 -4 9 0 t 9 0 t 9 0 t 9 0" fill="none" stroke="var(--wp-paper)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-14 22 q 3.5 -3 7 0 t 7 0 t 7 0 t 7 0" fill="none" stroke="var(--wp-paper)" strokeWidth="2" strokeLinecap="round" opacity=".7" />
        </g>
      ) : (
        <g>
          <path d="M-15 -16 L -9 -2 L -16 -1 Z M15 -16 L 9 -2 L 16 -1 Z" fill="var(--wp-paper)" />
          <path d="M-16 -4 L 0 -8 L 16 -4 L 0 20 Z" fill="var(--wp-paper)" />
          <path d="M-16 -4 L 0 -8 L 16 -4 L 7 4 L 0 0 L -7 4 Z" fill="var(--wp-led)" />
          <path d="M-7 4 L 0 0 L 7 4 L 0 20 Z" fill="var(--wp-paper)" />
          <circle cx="-6" cy="-2" r="1.6" fill="var(--wp-ink)" />
          <circle cx="6" cy="-2" r="1.6" fill="var(--wp-ink)" />
          <path d="M-2.4 16 L 2.4 16 L 0 20 Z" fill="var(--wp-ink)" />
        </g>
      )}
    </svg>
  )
}

/** Two floodlight pylons with their beams; `.wp-lit` on a parent switches them on. */
export function Floodlights() {
  const bank = (x: number) => (
    <g className="wp-pylon">
      <path d={`M${x} 60 L ${x - 6} 330 M ${x} 60 L ${x + 6} 330`} stroke="var(--wp-night-3)" strokeWidth="3" />
      <path d={`M${x - 5} 120 L ${x + 5} 150 M ${x + 5} 120 L ${x - 5} 150 M ${x - 5} 180 L ${x + 6} 210 M ${x + 6} 180 L ${x - 5} 210`} stroke="var(--wp-night-3)" strokeWidth="1.5" />
      <rect x={x - 26} y="28" width="52" height="34" rx="3" fill="var(--wp-night-2)" stroke="var(--wp-night-3)" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} className="wp-bulb" cx={x - 18 + (i % 4) * 12} cy={36 + Math.floor(i / 4) * 9} r="3.6" />
      ))}
    </g>
  )
  return (
    <svg className="wp-floods" viewBox="0 0 400 330" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <defs>
        <linearGradient id="wp-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--wp-flood)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--wp-flood)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="wp-beam" d="M40 50 L 70 60 L 330 330 L 120 330 Z" fill="url(#wp-beam)" />
      <path className="wp-beam" d="M360 50 L 330 60 L 70 330 L 280 330 Z" fill="url(#wp-beam)" />
      {bank(48)}
      {bank(352)}
    </svg>
  )
}

/** The living room on match night: bunting, the big TV with the final on, the sofa and the popcorn. */
export function LivingRoom({ home, away, still }: { home: string; away: string; still?: boolean }) {
  const flags = Array.from({ length: 11 }, (_, i) => i)
  return (
    <svg className="wp-room" viewBox="0 0 400 250" role="img" aria-hidden="true">
      <defs>
        <clipPath id="wp-tv"><rect x="96" y="58" width="208" height="118" rx="3" /></clipPath>
        <radialGradient id="wp-tvlight" cx=".5" cy=".3" r=".7">
          <stop offset="0" stopColor="var(--wp-turf-2)" stopOpacity=".7" />
          <stop offset="1" stopColor="var(--wp-night)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="250" fill="var(--wp-night-2)" />
      <rect y="196" width="400" height="54" fill="var(--wp-wood)" />
      <path d="M0 196 H 400" stroke="var(--wp-night)" strokeWidth="3" />
      <ellipse className={still ? '' : 'wp-screen-glow'} cx="200" cy="130" rx="190" ry="120" fill="url(#wp-tvlight)" />
      {/* bunting in both clubs' colours */}
      <path d="M0 18 Q 200 52 400 18" fill="none" stroke="var(--wp-paper-2)" strokeWidth="1.2" />
      {flags.map((i) => {
        const x = 18 + i * 34
        const t = x / 400
        const y = 18 + 4 * 34 * t * (1 - t)
        return <path key={i} d={`M${x - 9} ${y} L ${x + 9} ${y} L ${x} ${y + 17} Z`} fill={i % 2 ? 'var(--wp-away)' : 'var(--wp-home)'} />
      })}
      {/* floor lamp */}
      <path d="M362 196 V 92" stroke="var(--wp-night)" strokeWidth="3" />
      <path d="M346 92 L 378 92 L 370 70 L 354 70 Z" fill="var(--wp-led-hot)" />
      <ellipse cx="362" cy="196" rx="14" ry="3" fill="var(--wp-night)" />
      {/* TV */}
      <rect x="88" y="50" width="224" height="134" rx="8" fill="var(--wp-board)" />
      <g clipPath="url(#wp-tv)">
        <rect x="96" y="58" width="208" height="118" fill="var(--wp-turf)" />
        {[0, 2, 4, 6].map((k) => <rect key={k} x={96 + k * 26} y="58" width="26" height="118" fill="var(--wp-turf-2)" />)}
        <g fill="none" stroke="var(--wp-paper)" strokeOpacity=".75" strokeWidth="1.4">
          <rect x="104" y="66" width="192" height="102" />
          <path d="M200 66 V 168" />
          <circle cx="200" cy="117" r="17" />
          <rect x="104" y="94" width="22" height="46" />
          <rect x="274" y="94" width="22" height="46" />
        </g>
        {[[150, 92], [172, 132], [228, 104], [244, 146], [132, 120]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="3.4" fill="var(--wp-home)" stroke="var(--wp-paper)" strokeWidth="1" />)}
        {[[214, 84], [190, 140], [262, 120], [158, 154], [268, 82]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="3.4" fill="var(--wp-away)" stroke="var(--wp-paper)" strokeWidth="1" />)}
        <circle className={still ? '' : 'wp-ball'} cx="196" cy="114" r="2.6" fill="var(--wp-paper)" />
        <g>
          <rect x="102" y="62" width="74" height="13" rx="2" fill="var(--wp-board)" opacity=".9" />
          <text x="139" y="72" textAnchor="middle" fontFamily="var(--wp-led-font)" fontWeight="900" fontSize="9" fill="var(--wp-led)">{home} 0-0 {away}</text>
        </g>
      </g>
      <rect x="188" y="184" width="24" height="8" fill="var(--wp-board)" />
      <rect x="120" y="190" width="160" height="7" rx="2" fill="var(--wp-night)" />
      {/* sofa from behind, with two fans */}
      <g>
        <circle cx="150" cy="186" r="13" fill="var(--wp-ink)" />
        <path d="M134 202 q 16 -12 32 0" fill="var(--wp-home)" />
        <rect x="136" y="196" width="28" height="7" rx="3" fill="var(--wp-home)" />
        <circle cx="236" cy="184" r="14" fill="var(--wp-ink)" />
        <path d="M219 186 l -6 -6 M253 186 l 6 -6" stroke="var(--wp-ink)" strokeWidth="5" strokeLinecap="round" />
        <rect x="220" y="196" width="32" height="7" rx="3" fill="var(--wp-away)" />
        <path d="M238 197 l 3 12 h 5 l -3 -12 Z" fill="var(--wp-away)" />
      </g>
      <path d="M70 250 V 214 q 0 -14 14 -14 H 316 q 14 0 14 14 V 250 Z" fill="var(--wp-sofa)" />
      <path d="M58 250 V 226 q 0 -10 12 -10 q 12 0 12 10 V 250 Z M318 250 V 226 q 0 -10 12 -10 q 12 0 12 10 V 250 Z" fill="var(--wp-sofa-2)" />
      <path d="M90 214 H 310" stroke="var(--wp-sofa-2)" strokeWidth="2" />
      {/* popcorn bucket on the arm of the sofa */}
      <g transform="translate(330 196)">
        {!still && [[-6, -18, 0], [3, -20, .9], [9, -17, 1.7]].map(([x, y, d], k) => <circle key={k} className="wp-kernel" cx={x} cy={y} r="3" fill="var(--wp-popcorn)" style={{ animationDelay: `${d}s` }} />)}
        <circle cx="-7" cy="-14" r="4.2" fill="var(--wp-popcorn)" />
        <circle cx="0" cy="-16" r="4.6" fill="var(--wp-popcorn)" />
        <circle cx="7" cy="-14" r="4.2" fill="var(--wp-popcorn)" />
        <circle cx="-3" cy="-12" r="4" fill="var(--wp-popcorn)" />
        <circle cx="4" cy="-11" r="4" fill="var(--wp-popcorn)" />
        <path d="M-12 -10 H 12 L 9 18 H -9 Z" fill="var(--wp-paper)" />
        <path d="M-6 -10 H 0 L -1 18 H -6 Z M6 -10 H 12 L 9 18 H 5 Z" fill="var(--wp-away)" />
      </g>
    </svg>
  )
}

/** A popcorn kernel, for small spots of the page (the snack field and the snack list). */
export function Popcorn({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="-4" cy="-2" r="5.2" fill="var(--wp-popcorn)" />
      <circle cx="4" cy="-3" r="5.4" fill="var(--wp-popcorn)" />
      <circle cx="0" cy="4" r="5.4" fill="var(--wp-popcorn)" />
      <path d="M-2 1 q 2 2 4 0" stroke="var(--wp-led)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}

// A 5×7 LED font for the scoreboard's numbers, so every digit is made of real dots.
const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
  '-': ['000', '000', '000', '111', '000', '000', '000'],
}

/** Digits drawn as LED dots, lit and unlit, `height` CSS px tall (two paths, however many digits). */
export function DotText({ text, height = 40, className = '', label }: { text: string; height?: number; className?: string; label?: string }) {
  const chars = [...text].map((c) => GLYPHS[c] ?? GLYPHS['0'])
  const r = 0.36
  const dot = (cx: number, cy: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
  let x = 0
  let on = ''
  let off = ''
  chars.forEach((rows) => {
    rows.forEach((row, y) =>
      [...row].forEach((bit, cx) => {
        if (bit === '1') on += dot(x + cx + 0.5, y + 0.5)
        else off += dot(x + cx + 0.5, y + 0.5)
      })
    )
    x += rows[0].length + 1
  })
  const width = Math.max(1, x - 1)
  return (
    <svg className={`wp-dots ${className}`} viewBox={`0 0 ${width} 7`} height={height} width={(height * width) / 7} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path className="off" d={off} />
      <path className="on" d={on} />
    </svg>
  )
}
