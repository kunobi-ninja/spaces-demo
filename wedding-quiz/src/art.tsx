import * as React from 'react'

/*
 * The invitation's artwork, drawn in SVG: Juli and Santi as two simple characters, the quiz's
 * answer marks and confetti. The artwork has its own colour-blocked palette (`ART_CSS`, the only
 * place its colours are set), like a printed poster: it looks the same in light and dark mode.
 * The Organizer and the page chrome use the Kunobi theme's tokens instead.
 */

export const ART_CSS = `
.wq {
  --wq-pink: #ff4f9a;
  --wq-cobalt: #2e3bff;
  --wq-orange: #ff8a1e;
  --wq-lemon: #ffe14a;
  --wq-mint: #36d6a0;
  --wq-lilac: #c9b8ff;
  --wq-plum: #2a1245;
  --wq-paper: #fff7fb;
  --wq-white: #ffffff;
  --wq-skin-a: #f2b48c;
  --wq-skin-b: #b97a52;
  --wq-hair-a: #5a2e1e;
  --wq-hair-b: #1e1230;
  --wq-display: 'Archivo Black', 'DM Sans', system-ui, sans-serif;
  --wq-text: 'DM Sans', system-ui, sans-serif;
}
.wq-couple { display: block; overflow: visible; }
.wq-couple .arm-wave { transform-box: view-box; transform-origin: 64px 132px; }
.wq-couple.is-live .arm-wave { animation: wq-wave 1.6s ease-in-out infinite; }
.wq-couple.is-live .bob-a { animation: wq-bob 2.4s ease-in-out infinite; }
.wq-couple.is-live .bob-b { animation: wq-bob 2.4s ease-in-out .3s infinite; }
.wq-couple.is-cheer.is-live .bob-a, .wq-couple.is-cheer.is-live .bob-b { animation: wq-hop .6s cubic-bezier(.3,1.6,.5,1) 2; }
.wq-couple.is-oops.is-live .bob-a, .wq-couple.is-oops.is-live .bob-b { animation: wq-shake .5s ease-in-out 1; }
@keyframes wq-wave { 0%, 100% { transform: rotate(0deg) } 50% { transform: rotate(-22deg) } }
@keyframes wq-bob { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes wq-hop { 0%, 100% { transform: translateY(0) } 45% { transform: translateY(-16px) } }
@keyframes wq-shake { 0%, 100% { transform: translateX(0) } 25% { transform: translateX(-5px) } 75% { transform: translateX(5px) } }

.wq-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.wq-confetti i { position: absolute; top: -24px; width: 10px; height: 16px; border-radius: 3px; opacity: 0; }
.wq-confetti i.round { width: 12px; height: 12px; border-radius: 50%; }
.wq-confetti i.strip { width: 6px; height: 22px; }
.wq-confetti.is-on i { animation: wq-fall var(--dur) cubic-bezier(.25,.6,.5,1) var(--delay) 1 both; }
@keyframes wq-fall {
  0% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg); }
  85% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(var(--dx), 110vh, 0) rotate(var(--spin)); }
}
@media (prefers-reduced-motion: reduce) {
  .wq-couple.is-live .arm-wave, .wq-couple.is-live .bob-a, .wq-couple.is-live .bob-b { animation: none !important; }
  .wq-confetti { display: none; }
}
`

export type Mood = 'wave' | 'cheer' | 'oops' | 'idle'

const STROKE = { stroke: 'var(--wq-plum)', strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

/** Juli (left, in white with a flower crown) and Santi (right, cobalt suit, glasses), holding hands. */
export function Couple({ mood = 'wave', live = true, className = '', title }: { mood?: Mood; live?: boolean; className?: string; title?: string }) {
  const cheer = mood === 'cheer'
  const oops = mood === 'oops'
  const mouth = (x: number, y: number) =>
    cheer ? <path d={`M${x - 11} ${y - 2} Q${x} ${y + 16} ${x + 11} ${y - 2} Z`} fill="var(--wq-plum)" />
      : oops ? <ellipse cx={x} cy={y + 3} rx="5" ry="6" fill="var(--wq-plum)" />
        : <path d={`M${x - 9} ${y} Q${x} ${y + 9} ${x + 9} ${y}`} fill="none" {...STROKE} strokeWidth={3.5} />
  const eyes = (x: number, y: number) =>
    cheer ? (
      <g fill="none" {...STROKE} strokeWidth={3.5}><path d={`M${x - 16} ${y + 2} q5 -7 10 0`} /><path d={`M${x + 6} ${y + 2} q5 -7 10 0`} /></g>
    ) : (
      <g fill="var(--wq-plum)"><ellipse cx={x - 11} cy={y} rx="4" ry={oops ? 5.5 : 4.5} /><ellipse cx={x + 11} cy={y} rx="4" ry={oops ? 5.5 : 4.5} /></g>
    )
  return (
    <svg className={`wq-couple ${live ? 'is-live' : ''} is-${mood} ${className}`} viewBox="0 0 260 236" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* Juli */}
      <g className="bob-a">
        {/* outer arm: waves, or both up to cheer, or hand on head for oops */}
        <g className={mood === 'wave' ? 'arm-wave' : ''}>
          {cheer ? <path d="M64 132 L34 84" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-a)" />
            : oops ? <path d="M64 132 L46 96 L66 58" fill="none" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-a)" />
              : mood === 'wave' ? <path d="M64 132 L38 90" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-a)" />
                : <path d="M64 132 L48 178" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-a)" />}
        </g>
        <path d="M66 120 Q86 110 106 120 L132 226 L40 226 Z" fill="var(--wq-white)" {...STROKE} />
        <path d="M58 176 Q86 186 118 176" fill="none" stroke="var(--wq-pink)" strokeWidth="6" strokeLinecap="round" />
        <path d="M106 134 L128 160" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-a)" />
        <circle cx="86" cy="36" r="24" fill="var(--wq-hair-a)" {...STROKE} />
        <circle cx="54" cy="80" r="14" fill="var(--wq-hair-a)" {...STROKE} />
        <circle cx="118" cy="80" r="14" fill="var(--wq-hair-a)" {...STROKE} />
        <circle cx="86" cy="80" r="34" fill="var(--wq-skin-a)" {...STROKE} />
        <path d="M54 72 Q60 44 86 46 Q112 44 118 72 Q100 58 86 62 Q70 58 54 72 Z" fill="var(--wq-hair-a)" {...STROKE} strokeWidth={3} />
        <g>
          <circle cx="62" cy="52" r="7" fill="var(--wq-pink)" {...STROKE} strokeWidth={3} />
          <circle cx="78" cy="44" r="7" fill="var(--wq-lemon)" {...STROKE} strokeWidth={3} />
          <circle cx="95" cy="44" r="7" fill="var(--wq-mint)" {...STROKE} strokeWidth={3} />
          <circle cx="110" cy="52" r="7" fill="var(--wq-orange)" {...STROKE} strokeWidth={3} />
        </g>
        {eyes(86, 82)}
        <circle cx="64" cy="94" r="6" fill="var(--wq-pink)" opacity=".55" />
        <circle cx="108" cy="94" r="6" fill="var(--wq-pink)" opacity=".55" />
        {mouth(86, 96)}
      </g>
      {/* Santi */}
      <g className="bob-b">
        {cheer ? <path d="M200 134 L228 86" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-b)" />
          : oops ? <path d="M200 134 L216 98 L196 60" fill="none" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-b)" />
            : <path d="M200 134 L214 182" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-b)" />}
        <path d="M152 124 Q176 114 200 124 L212 226 L140 226 Z" fill="var(--wq-cobalt)" {...STROKE} />
        <path d="M164 122 L176 152 L188 122 Z" fill="var(--wq-white)" {...STROKE} strokeWidth={3} />
        <path d="M176 130 L164 122 L164 138 Z M176 130 L188 122 L188 138 Z" fill="var(--wq-orange)" {...STROKE} strokeWidth={3} />
        <path d="M154 138 L132 160" {...STROKE} strokeWidth={12} stroke="var(--wq-skin-b)" />
        <circle cx="176" cy="82" r="34" fill="var(--wq-skin-b)" {...STROKE} />
        <path d="M142 76 Q140 40 172 40 Q200 34 212 64 Q196 52 180 60 Q164 50 150 66 Z" fill="var(--wq-hair-b)" {...STROKE} strokeWidth={3} />
        <g fill="var(--wq-white)" fillOpacity=".35" {...STROKE} strokeWidth={3}>
          <circle cx="164" cy="84" r="11" />
          <circle cx="190" cy="84" r="11" />
          <path d="M175 84 L179 84" fill="none" />
        </g>
        {eyes(177, 84)}
        <path d="M152 104 Q176 128 200 104 Q188 114 176 114 Q164 114 152 104 Z" fill="var(--wq-hair-b)" opacity=".85" />
        {mouth(176, 100)}
      </g>
      {/* hands */}
      <circle cx="130" cy="160" r="9" fill="var(--wq-skin-a)" {...STROKE} strokeWidth={3} />
      {mood !== 'idle' && <path d="M130 136 c-6 -8 -18 -2 -10 8 l10 10 l10 -10 c8 -10 -4 -16 -10 -8 z" fill="var(--wq-pink)" {...STROKE} strokeWidth={3} />}
    </svg>
  )
}

/** The four answer marks: a heart, a star, a flower and a smile, each on its own colour. */
export const MARKS = [
  { color: 'var(--wq-pink)', ink: 'var(--wq-white)' },
  { color: 'var(--wq-cobalt)', ink: 'var(--wq-white)' },
  { color: 'var(--wq-orange)', ink: 'var(--wq-plum)' },
  { color: 'var(--wq-mint)', ink: 'var(--wq-plum)' },
] as const

export function Mark({ i, size = 28 }: { i: number; size?: number }) {
  const c = 'currentColor'
  return (
    <svg viewBox="-16 -16 32 32" width={size} height={size} aria-hidden="true" className="wq-mark">
      {i === 0 && <path d="M0 11 C-14 1 -12 -11 -5 -11 C-2 -11 0 -8 0 -6 C0 -8 2 -11 5 -11 C12 -11 14 1 0 11 Z" fill={c} />}
      {i === 1 && <path d="M0 -13 L3.8 -4.2 L13 -3.6 L6 2.6 L8.2 12 L0 7 L-8.2 12 L-6 2.6 L-13 -3.6 L-3.8 -4.2 Z" fill={c} />}
      {i === 2 && (
        <g fill={c}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-7" rx="5.5" ry="7" transform={`rotate(${a})`} />)}
          <circle r="4" fill="var(--wq-lemon)" />
        </g>
      )}
      {i === 3 && (
        <g>
          <circle r="12.5" fill={c} />
          <circle cx="-4.5" cy="-3" r="2" fill="var(--wq-orange)" />
          <circle cx="4.5" cy="-3" r="2" fill="var(--wq-orange)" />
          <path d="M-6 3 Q0 10 6 3" fill="none" stroke="var(--wq-orange)" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}

const CONFETTI_COLORS = ['var(--wq-pink)', 'var(--wq-cobalt)', 'var(--wq-orange)', 'var(--wq-lemon)', 'var(--wq-mint)', 'var(--wq-lilac)']

/** A one-off burst of confetti; it falls only while `on`. */
export function Confetti({ on, count = 36, seed = 1 }: { on: boolean; count?: number; seed?: number }) {
  const pieces = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n: number) => ((Math.sin((i + 1) * 12.9898 * seed + n * 78.233) * 43758.5453) % 1 + 1) % 1
        return {
          left: `${Math.round(r(1) * 100)}%`,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          shape: i % 3 === 0 ? 'round' : i % 3 === 1 ? 'strip' : '',
          dur: `${(2.4 + r(2) * 2).toFixed(2)}s`,
          delay: `${(r(3) * 0.9).toFixed(2)}s`,
          dx: `${Math.round((r(4) - 0.5) * 160)}px`,
          spin: `${Math.round((r(5) - 0.5) * 1080)}deg`,
        }
      }),
    [count, seed]
  )
  return (
    <div className={`wq-confetti ${on ? 'is-on' : ''}`} aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} className={p.shape} style={{ left: p.left, background: p.color, '--dur': p.dur, '--delay': p.delay, '--dx': p.dx, '--spin': p.spin } as React.CSSProperties} />
      ))}
    </div>
  )
}
