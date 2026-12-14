import * as React from 'react'

/*
 * The invitation's print: a risograph look on off-white stock, in three inks. The two team inks
 * come from data/party.json (`--team-a`, `--team-b`, set on the page's root), so a family that
 * renames or recolours the teams re-tints every piece below; the third ink (`--gr-ink`) is the
 * key colour for text. Overlaps multiply, like two passes of a riso drum.
 */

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

/** The big question-mark balloon of the cover, printed in both team inks slightly out of register. */
export function QuestionBalloon({ className = '' }: { className?: string }) {
  const body = 'M0 -118 C 66 -118 104 -70 104 -16 C 104 46 52 98 6 108 L 0 110 L -6 108 C -52 98 -104 46 -104 -16 C -104 -70 -66 -118 0 -118 Z'
  return (
    <svg className={`gr-balloon ${className}`} viewBox="-130 -140 260 360" aria-hidden="true">
      <path className="gr-string" d="M0 122 C 18 150 -20 168 0 196 C 14 214 -6 226 4 236" fill="none" stroke="var(--gr-ink)" strokeWidth="3" strokeLinecap="round" />
      <g className="gr-ink-b" transform="translate(7 5)">
        <path d={body} fill="var(--team-b)" />
      </g>
      <g className="gr-ink-a">
        <path d={body} fill="var(--team-a)" />
        <path d="M-8 110 L 8 110 L 12 124 L -12 124 Z" fill="var(--team-a)" />
      </g>
      <path d="M-62 -66 C -50 -88 -30 -98 -12 -100" fill="none" stroke="var(--gr-stock)" strokeWidth="10" strokeLinecap="round" opacity=".55" />
      <text x="11" y="46" textAnchor="middle" fontFamily="'Bagel Fat One', system-ui" fontSize="190" fill="var(--team-b)" className="gr-ink-b">?</text>
      <text x="4" y="40" textAnchor="middle" fontFamily="'Bagel Fat One', system-ui" fontSize="190" fill="var(--gr-stock)">?</text>
      <circle cx="0" cy="0" r="104" fill="url(#gr-dots)" opacity=".25" />
      <defs>
        <pattern id="gr-dots" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.4" fill="var(--gr-ink)" />
        </pattern>
      </defs>
    </svg>
  )
}

/** A small printed balloon for headers and empty states. */
export function MiniBalloon({ color = 'var(--team-a)', size = 28 }: { color?: string; size?: number }) {
  return (
    <svg viewBox="-16 -18 32 44" width={size} height={size * 1.375} aria-hidden="true" className="gr-mini">
      <path d="M0 -16 C 10 -16 14 -9 14 -2 C 14 8 6 14 0 15 C -6 14 -14 8 -14 -2 C -14 -9 -10 -16 0 -16 Z" fill={color} />
      <path d="M0 15 C 4 19 -4 22 0 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <text x="0" y="5" textAnchor="middle" fontFamily="'Bagel Fat One', system-ui" fontSize="17" fill="var(--gr-stock, #fff)">?</text>
    </svg>
  )
}

const SHAPES = ['dot', 'bar', 'tri', 'squig'] as const

/**
 * Paper confetti. `burst` throws it out from the middle (the reveal), otherwise it rains once over
 * the hero. Mounted only after a tap, so its first frame is never a blank capture.
 */
export function Confetti({ colors, burst = false, count = 36 }: { colors: string[]; burst?: boolean; count?: number }) {
  const pieces = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.3
        const reach = 120 + ((i * 53) % 160)
        return {
          i,
          shape: SHAPES[i % SHAPES.length],
          color: colors[i % colors.length],
          style: {
            '--x': `${(i * 37) % 100}%`,
            '--dx': `${Math.cos(angle) * reach}px`,
            '--dy': `${Math.sin(angle) * reach - 60}px`,
            '--rot': `${((i * 97) % 720) - 360}deg`,
            '--delay': `${burst ? (i % 6) * 0.02 : (i % 9) * 0.18}s`,
            '--dur': `${burst ? 1.3 + (i % 5) * 0.15 : 2.8 + (i % 5) * 0.4}s`,
          } as React.CSSProperties,
        }
      }),
    [colors.join(','), burst, count]
  )
  return (
    <div className={`gr-confetti ${burst ? 'is-burst' : 'is-rain'}`} aria-hidden="true">
      {pieces.map((p) => (
        <i key={p.i} className={`gr-c-${p.shape}`} style={{ ...p.style, color: p.color }} />
      ))}
    </div>
  )
}

/** The tug-of-war: a rope pulled toward the team with more votes, with first names on each side. */
export function TugOfWar({ a, b, labels, emoji, you, empty, votes, fresh = [] }: {
  fresh?: string[]
  a: string[]
  b: string[]
  labels: [string, string]
  emoji: [string, string]
  you?: string
  empty: string
  votes: (n: number) => string
}) {
  const total = a.length + b.length
  // Where the knot sits: 50% is a tie; each vote pulls it toward its side, never off the rope.
  const knot = total ? 50 + ((b.length - a.length) / total) * 38 : 50
  const side = (names: string[], k: 'a' | 'b') => (
    <div className={`gr-tug-side is-${k}`}>
      <p className="gr-tug-team">
        <span aria-hidden="true">{emoji[k === 'a' ? 0 : 1]}</span> {labels[k === 'a' ? 0 : 1]}
      </p>
      <p className="gr-tug-count">{votes(names.length)}</p>
      <ul className="gr-tug-names">
        {names.map((n, i) => (
          <li key={`${n}-${i}`} className={`${you && n === you ? 'is-you' : ''} ${fresh.includes(n) ? 'is-fresh' : ''}`}>{n}</li>
        ))}
      </ul>
    </div>
  )
  return (
    <div className="gr-tug" style={{ '--knot': `${knot}%` } as React.CSSProperties}>
      <div className="gr-tug-rope" role="img" aria-label={`${labels[0]}: ${votes(a.length)}. ${labels[1]}: ${votes(b.length)}.`}>
        <span className="gr-tug-fill is-a" />
        <span className="gr-tug-fill is-b" />
        <svg className="gr-tug-twist" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true">
          <path d={Array.from({ length: 40 }, (_, i) => `M${i * 10} 3 l 8 14`).join(' ')} stroke="var(--gr-ink)" strokeWidth="1.6" opacity=".35" />
        </svg>
        <span className="gr-tug-knot" />
        <span className="gr-tug-mid" />
      </div>
      {total ? (
        <div className="gr-tug-sides">
          {side(a, 'a')}
          {side(b, 'b')}
        </div>
      ) : (
        <p className="gr-tug-empty">{empty}</p>
      )}
    </div>
  )
}

/** A halftone grain over the paper, drawn in SVG noise (no image files). */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.3  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
)}")`

export const ART_CSS = `
.gr {
  --gr-stock: #F4F0E6;
  --gr-stock-deep: #E9E2D1;
  --gr-white: #FFFDF8;
  --gr-ink: #262158;
  --gr-soft: #5B5780;
  --gr-sun: #FFCF3D;
  --gr-grain: ${GRAIN};
  --gr-display: 'Bagel Fat One', 'DM Sans', system-ui, sans-serif;
  --gr-text: 'DM Sans', system-ui, sans-serif;
  --gr-hand: 'Gochi Hand', 'DM Sans', cursive;
  --gr-ease: cubic-bezier(.2, .8, .2, 1);
  --gr-a-wash: color-mix(in oklab, var(--team-a) 16%, var(--gr-stock));
  --gr-b-wash: color-mix(in oklab, var(--team-b) 16%, var(--gr-stock));
  --gr-a-ink: color-mix(in oklab, var(--team-a) 78%, var(--gr-ink));
  --gr-b-ink: color-mix(in oklab, var(--team-b) 78%, var(--gr-ink));
}
.gr-balloon { display: block; overflow: visible; }
.gr-mini { flex: none; overflow: visible; }

.gr-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 5; }
.gr-confetti i { position: absolute; display: block; width: 10px; height: 10px; background: currentColor; mix-blend-mode: multiply; }
.gr-confetti .gr-c-dot { border-radius: 50%; }
.gr-confetti .gr-c-bar { width: 5px; height: 14px; border-radius: 2px; }
.gr-confetti .gr-c-tri { background: none; width: 0; height: 0; border-left: 7px solid transparent; border-right: 7px solid transparent; border-bottom: 12px solid currentColor; }
.gr-confetti .gr-c-squig { width: 16px; height: 6px; background: none; border: 3px solid currentColor; border-color: currentColor transparent transparent; border-radius: 50% 50% 0 0; }
.gr-confetti.is-rain i { left: var(--x); top: -20px; animation: gr-rain var(--dur) cubic-bezier(.4, .1, .7, .6) var(--delay) both; }
.gr-confetti.is-burst i { left: 50%; top: 50%; animation: gr-burst var(--dur) cubic-bezier(.15, .7, .35, 1) var(--delay) both; }
@keyframes gr-rain { from { transform: translateY(0) rotate(0); opacity: 1; } 85% { opacity: 1; } to { transform: translateY(105vh) rotate(var(--rot)); opacity: 0; } }
@keyframes gr-burst { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 140px)) rotate(var(--rot)); opacity: 0; } }

.gr-tug { display: grid; gap: 14px; }
.gr-tug-rope { position: relative; height: 20px; border-radius: 999px; background: var(--gr-stock-deep); overflow: visible; }
.gr-tug-fill { position: absolute; top: 0; bottom: 0; mix-blend-mode: multiply; transition: width .9s var(--gr-ease), left .9s var(--gr-ease); }
.gr-tug-fill.is-a { left: 0; width: var(--knot); background: var(--team-a); border-radius: 999px 0 0 999px; }
.gr-tug-fill.is-b { left: var(--knot); right: 0; background: var(--team-b); border-radius: 0 999px 999px 0; }
.gr-tug-twist { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 999px; }
.gr-tug-mid { position: absolute; left: 50%; top: -8px; bottom: -8px; width: 2px; background: var(--gr-ink); opacity: .35; }
.gr-tug-knot { position: absolute; top: 50%; left: var(--knot); width: 30px; height: 30px; transform: translate(-50%, -50%) rotate(45deg); border-radius: 8px; background: var(--gr-sun); box-shadow: 0 0 0 3px var(--gr-ink); transition: left .9s var(--gr-ease); z-index: 1; }
.gr-tug-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.gr-tug-side.is-b { text-align: right; }
.gr-tug-team { margin: 0; font-family: var(--gr-display); font-size: 22px; line-height: 1.1; }
.gr-tug-side.is-a .gr-tug-team { color: var(--gr-a-ink); }
.gr-tug-side.is-b .gr-tug-team { color: var(--gr-b-ink); }
.gr-tug-count { margin: 2px 0 0; font-size: 14px; font-weight: 700; }
.gr-tug-names { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
.gr-tug-side.is-b .gr-tug-names { justify-content: flex-end; }
.gr-tug-names li { padding: 3px 10px; border-radius: 999px; font-size: 14px; font-weight: 500; }
.gr-tug-side.is-a .gr-tug-names li { background: var(--gr-a-wash); color: var(--gr-a-ink); }
.gr-tug-side.is-b .gr-tug-names li { background: var(--gr-b-wash); color: var(--gr-b-ink); }
.gr-tug-names li.is-fresh { animation: gr-pop-in .7s var(--gr-ease); box-shadow: inset 0 0 0 2px currentColor, 3px 3px 0 var(--gr-sun); }
@keyframes gr-pop-in { 0% { transform: scale(.5) rotate(-8deg) } 60% { transform: scale(1.15) rotate(3deg) } 100% { transform: none } }
.gr-tug-names li.is-you { box-shadow: inset 0 0 0 2px currentColor; font-weight: 700; }
.gr-tug-empty { margin: 0; color: var(--gr-soft); }
@media (prefers-reduced-motion: reduce) {
  .gr-tug-fill, .gr-tug-knot { transition: none; }
  .gr-tug-names li.is-fresh { animation: none; }
  .gr-confetti { display: none; }
}
`
