import * as React from 'react'

/*
 * The airport's art, drawn in SVG and CSS: a split-flap departures board, a jet on a dotted flight
 * path over the clouds, a boarding-pass barcode and a passport stamp. The invitation is a printed
 * object with its own palette (sky blues, signal orange, board black, pass paper), declared once
 * here as `--rb-*` variables; only the backdrop around it follows the light or dark theme.
 */

export const ART_CSS = `
.rb {
  --rb-night: #0b2440;
  --rb-sky: #1f6fb2;
  --rb-sky-mid: #5aa2dc;
  --rb-sky-soft: #a9d2f1;
  --rb-sky-pale: #e3f1fb;
  --rb-cloud: #ffffff;
  --rb-orange: #ff5b1a;
  --rb-orange-deep: #c8400b;
  --rb-orange-pale: #ffe3d4;
  --rb-paper: #fffdf8;
  --rb-paper-2: #f4f0e6;
  --rb-ink: #0f2236;
  --rb-soft: #4d6276;
  --rb-line: #cfdeea;
  --rb-board: #0f151d;
  --rb-flap: #1d2631;
  --rb-flap-low: #161e27;
  --rb-flap-ink: #f4efe1;
  --rb-flap-amber: #ffb02e;
  --rb-live: #2fbf71;
  --rb-shadow: #0b244099;
  --rb-wash: color-mix(in oklab, #a9d2f1 55%, hsl(var(--background)));
  --rb-display: 'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif;
  --rb-text: 'Barlow', 'Helvetica Neue', system-ui, sans-serif;
  --rb-mono: 'Space Mono', ui-monospace, Menlo, monospace;
  --rb-ease: cubic-bezier(.22, 1, .36, 1);
}
.dark .rb { --rb-wash: color-mix(in oklab, #0b2440 70%, hsl(var(--background))); }

/* Split-flap board. Letters size to the cell width (a container query), so they never spill out of
   their flaps on a narrow phone; --flap-max caps them on wide screens. */
.rb-board-wrap { container-type: inline-size; min-width: 0; }
.rb-board { --cells: 16; display: grid; gap: 6px; padding: 14px 12px 12px; border-radius: 14px; background: var(--rb-board); box-shadow: inset 0 0 0 1px #ffffff10, inset 0 -18px 30px -24px #000; }
.rb-board-row { display: grid; grid-template-columns: repeat(var(--cells), minmax(0, 1fr)); gap: 2px; }
.rb-board-label { margin: 2px 2px 0; font: 700 10px/1 var(--rb-mono); letter-spacing: .14em; text-transform: uppercase; color: #ffffff70; }
.rb-flap { position: relative; display: grid; place-items: center; aspect-ratio: 5 / 7; border-radius: 3px; overflow: hidden; perspective: 160px; background: linear-gradient(var(--rb-flap) 0 50%, var(--rb-flap-low) 50% 100%); font: 700 min(var(--flap-max, 24px), calc((100cqi - 54px) / var(--cells) * 1.18))/1 var(--rb-mono); color: var(--rb-flap-ink); box-shadow: inset 0 1px 0 #ffffff12; }
.rb-flap::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: #00000099; box-shadow: 0 1px 0 #ffffff0d; }
.rb-flap.is-amber { color: var(--rb-flap-amber); }
.rb-flap.is-orange { color: var(--rb-orange); }
.rb-flap > span { display: block; transform-origin: 50% 50%; backface-visibility: hidden; }
/* Only a spinning letter flips; a landed one is drawn still, so the board always ends readable. */
.rb-flap > span.is-spin { animation: rb-flip 110ms cubic-bezier(.4, 0, .6, 1); }
@keyframes rb-flip { from { transform: rotateX(-88deg); } to { transform: none; } }

/* Barcode, stamp, plane */
.rb-barcode { display: block; width: 100%; height: auto; color: var(--rb-ink); }
.rb-stamp { position: absolute; color: var(--rb-orange); opacity: .9; mix-blend-mode: multiply; pointer-events: none; }
.rb-stamp.is-in { animation: rb-stamp .55s cubic-bezier(.2, 1.6, .4, 1); }
@keyframes rb-stamp { from { transform: scale(2.2) rotate(var(--tilt, -14deg)); } to { transform: scale(1) rotate(var(--tilt, -14deg)); } }
.rb-cloud { animation: rb-drift 26s linear infinite; }
.rb-cloud.slow { animation-duration: 40s; }
@keyframes rb-drift { from { transform: translateX(0); } to { transform: translateX(-60px); } }
@media (prefers-reduced-motion: reduce) {
  .rb-flap > span, .rb-stamp.is-in, .rb-cloud { animation: none; }
}
`

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-/'
const TICK = 42

/** Spreads a seed over the glyphs, so each cell spins its own way. */
const mix = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ b
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return Math.abs(h ^ (h >>> 13))
}

export interface FlapLine { text: string; tone?: 'amber' | 'orange'; label?: string }

/** Pads or trims `text` to `cells` characters, upper case. */
const fit = (text: string, cells: number) => text.toLocaleUpperCase().padEnd(cells, ' ').slice(0, cells)

/**
 * A split-flap board: every cell spins through letters, one after another, until it lands on its
 * line's text. It plays again whenever a line changes. `still` shows the text at once. `size` caps the letters.
 */
export function FlapBoard({ lines, cells = 16, still, onClack, onDone, size, className = '' }: { lines: FlapLine[]; cells?: number; still?: boolean; onClack?: () => void; onDone?: () => void; size?: string; className?: string }) {
  const targets = lines.map((l) => fit(l.text, cells))
  const key = targets.join('|')
  const plan = React.useMemo(
    () => targets.map((row, r) => Array.from(row, (_, i) => ({ begin: r * 5 + i * 0.8, steps: 5 + (mix(r * 31 + i, 7) % 9) }))),
    [key, cells]
  )
  const total = Math.ceil(Math.max(0, ...plan.flat().map((c) => c.begin + c.steps)))
  const [tick, setTick] = React.useState(still ? total : 0)
  const done = React.useRef(onDone)
  done.current = onDone
  const clack = React.useRef(onClack)
  clack.current = onClack

  React.useEffect(() => {
    if (still) {
      setTick(total)
      done.current?.()
      return
    }
    setTick(0)
    // A timer, not animation frames: the board keeps flipping (in bigger steps) in a hidden or
    // throttled frame, and always lands on its text.
    let last = -1
    const t0 = performance.now()
    const id = setInterval(() => {
      const t = Math.min(total, Math.floor((performance.now() - t0) / TICK))
      if (t === last) return
      last = t
      setTick(t)
      if (t % 2 === 0) clack.current?.()
      if (t >= total) {
        clearInterval(id)
        done.current?.()
      }
    }, TICK)
    return () => clearInterval(id)
  }, [key, still, total])

  return (
    <div className="rb-board-wrap">
    <div className={`rb-board ${className}`} style={{ '--cells': cells, ...(size ? { '--flap-max': size } : {}) } as React.CSSProperties}>
      {lines.map((line, r) => (
        <div key={r}>
          {line.label && <p className="rb-board-label">{line.label}</p>}
          <div className="rb-board-row" role="img" aria-label={line.text}>
            {Array.from(targets[r], (target, i) => {
              const { begin, steps } = plan[r][i]
              const ch = tick < begin ? ' ' : tick >= begin + steps ? target : GLYPHS[mix(r * 97 + i, tick) % GLYPHS.length]
              return (
                <span key={i} className={`rb-flap ${line.tone ? `is-${line.tone}` : ''}`} aria-hidden="true">
                  {tick >= begin + steps ? <span key="done">{target === ' ' ? ' ' : target}</span> : <span key={`${ch}${tick}`} className={ch === ' ' ? '' : 'is-spin'}>{ch === ' ' ? ' ' : ch}</span>}
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
    </div>
  )
}

/** A barcode drawn from `text`: the same bars for the same passenger. */
export function Barcode({ text, height = 46 }: { text: string; height?: number }) {
  const bars: { x: number; w: number }[] = []
  let x = 0
  for (let i = 0; i < 54; i++) {
    const h = mix(i * 13 + text.length, [...text].reduce((n, c) => n + c.charCodeAt(0) * (i + 1), 0))
    const w = 1 + (h % 3)
    if (i % 2 === 0) bars.push({ x, w })
    x += w + ((h >> 3) % 2)
  }
  return (
    <svg className="rb-barcode" viewBox={`0 0 ${x} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height={height} fill="currentColor" />)}
    </svg>
  )
}

/** A round passport stamp with `ring` text around it and `big` and `small` lines in the middle. */
export function Stamp({ id, ring, big, small, size = 132, animate, tilt = -14, style, className = '' }: { id: string; ring: string; big: string; small: string; size?: number; animate?: boolean; tilt?: number; style?: React.CSSProperties; className?: string }) {
  return (
    <svg className={`rb-stamp ${animate ? 'is-in' : ''} ${className}`} viewBox="-70 -70 140 140" width={size} height={size} style={{ '--tilt': `${tilt}deg`, transform: `rotate(${tilt}deg)`, ...style } as React.CSSProperties} aria-hidden="true">
      <defs>
        <path id={`${id}-ring`} d="M -48 0 A 48 48 0 1 1 48 0 A 48 48 0 1 1 -48 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle r="64" strokeWidth="4" />
        <circle r="58" strokeWidth="1.5" />
        <circle r="36" strokeWidth="1.5" />
        <text fill="currentColor" stroke="none" fontFamily="var(--rb-mono)" fontWeight="700" fontSize="10.5" letterSpacing="2.4">
          <textPath href={`#${id}-ring`} startOffset="0">{ring}</textPath>
        </text>
        <text y="-4" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="var(--rb-display)" fontWeight="700" fontSize="17" letterSpacing="1">{big}</text>
        <text y="13" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="var(--rb-mono)" fontWeight="700" fontSize="9">{small}</text>
        <path d="M -30 22 h 60" strokeWidth="1.5" />
      </g>
    </svg>
  )
}

/** A jet seen from the side, nose to the right. */
export function Jet({ fill = 'var(--rb-paper)', accent = 'var(--rb-orange)' }: { fill?: string; accent?: string }) {
  return (
    <g>
      <path d="M -30 -2 C -30 -6 -26 -7 -20 -7 L 20 -7 C 27 -7 32 -4 34 -1 C 32 2 27 3 20 3 L -20 3 C -26 3 -30 2 -30 -2 Z" fill={fill} />
      <path d="M -26 -6 L -32 -17 L -25 -17 L -16 -7 Z" fill={accent} />
      <path d="M -4 -2 L -14 14 L -7 14 L 10 -2 Z" fill={fill} opacity=".85" />
      <path d="M -2 -6 L -9 -14 L -4 -14 L 6 -6 Z" fill={fill} opacity=".7" />
      <path d="M 24 -5 C 28 -5 30 -3 31 -2 L 24 -2 Z" fill="var(--rb-night)" opacity=".7" />
      {[-14, -9, -4, 1, 6, 11, 16].map((x) => <circle key={x} cx={x} cy="-3" r="1" fill="var(--rb-night)" opacity=".55" />)}
    </g>
  )
}

function Cloud({ x, y, s = 1, className = 'rb-cloud' }: { x: number; y: number; s?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={className}>
        <path d="M 0 20 C -16 20 -16 4 -2 4 C 0 -8 20 -10 26 0 C 34 -6 48 0 44 10 C 56 10 56 20 44 20 Z" fill="var(--rb-cloud)" opacity=".92" />
      </g>
    </g>
  )
}

/** The sky over the board: clouds and a jet flying a dotted arc from "then" to "now". */
export function Sky({ from, to, still }: { from: string; to: string; still?: boolean }) {
  const path = 'M 40 118 C 120 20 260 20 340 92'
  return (
    <svg className="rb-sky-art" viewBox="0 0 380 150" aria-hidden="true">
      <defs>
        <linearGradient id="rb-sky-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--rb-sky)" />
          <stop offset="1" stopColor="var(--rb-sky-mid)" />
        </linearGradient>
      </defs>
      <rect width="380" height="150" fill="url(#rb-sky-grad)" />
      <circle cx="318" cy="34" r="16" fill="var(--rb-orange-pale)" opacity=".55" />
      <Cloud x={20} y={22} s={0.9} />
      <Cloud x={250} y={96} s={1.2} className="rb-cloud slow" />
      <Cloud x={150} y={112} s={0.7} />
      <path d={path} fill="none" stroke="var(--rb-cloud)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" opacity=".9" />
      <g fontFamily="var(--rb-mono)" fontWeight="700" fill="var(--rb-cloud)">
        <circle cx="40" cy="118" r="4" fill="var(--rb-orange)" />
        <text x="28" y="140" fontSize="13">{from}</text>
        <circle cx="340" cy="92" r="4" fill="var(--rb-orange)" />
        <text x="322" y="114" fontSize="13">{to}</text>
      </g>
      {still ? (
        <g transform="translate(206 38) rotate(8)"><Jet /></g>
      ) : (
        <g>
          <Jet />
          <animateMotion dur="7s" repeatCount="indefinite" rotate="auto" path={path} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1" />
        </g>
      )}
    </svg>
  )
}

/** A little plane glyph for buttons and labels. */
export function PlaneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2Z" fill="currentColor" transform="rotate(90 12 12)" />
    </svg>
  )
}
