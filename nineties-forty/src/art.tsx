import * as React from 'react'
import type { Look } from './party'

/*
 * The artwork, all original SVG and CSS: a CRT television on a VCR, a VHS tape with a handwritten
 * label, an audio cassette for the mixtape, a pager, Y2K stickers and the five outfits. The
 * invitation is a night out, so its palette is its own (neon on a dark room) in light and dark mode
 * alike; the Organizer uses the Kunobi theme instead.
 */

export const ART_CSS = `
.nf-art {
  --nf-night: #0e0a22;
  --nf-room: #160f33;
  --nf-deep: #221852;
  --nf-plastic: #2b2740;
  --nf-plastic-hi: #3d3858;
  --nf-plastic-lo: #1a1729;
  --nf-pink: #ff4fbf;
  --nf-cyan: #48f0ff;
  --nf-lime: #d9ff45;
  --nf-orange: #ff9a3c;
  --nf-violet: #9a6bff;
  --nf-blue: #2036e8;
  --nf-paper: #f7f1e3;
  --nf-paper-line: #c9d8f2;
  --nf-ink: #1d1747;
  --nf-marker: #2a2a8f;
  --nf-text: #f6f1ff;
  --nf-soft: #c3b9ea;
  --nf-lcd: #b8d98a;
  --nf-lcd-ink: #1f2d16;
  --nf-display: 'Bungee', 'Space Grotesk', system-ui, sans-serif;
  --nf-osd: 'VT323', ui-monospace, monospace;
  --nf-hand: 'Permanent Marker', 'Space Grotesk', cursive;
  --nf-body: 'Space Grotesk', system-ui, sans-serif;
}
.nf-grain { pointer-events: none; position: absolute; inset: -50%; z-index: 3; opacity: .16; mix-blend-mode: overlay; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>"); animation: nf-grain .5s steps(4) infinite; }
@keyframes nf-grain { 0% { transform: translate(0,0) } 25% { transform: translate(-3%, 2%) } 50% { transform: translate(2%, -3%) } 75% { transform: translate(-1%, -2%) } 100% { transform: translate(3%, 1%) } }
.nf-scan { pointer-events: none; position: absolute; inset: 0; z-index: 4; background: repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 1px, transparent 1px 3px); }
.nf-track { pointer-events: none; position: absolute; left: 0; right: 0; top: 0; height: 16%; z-index: 5; transform: translateY(-130%); background: linear-gradient(180deg, transparent, rgba(255,255,255,.14) 35%, rgba(255,255,255,.04) 50%, rgba(255,255,255,.18) 65%, transparent); animation: nf-track 3.6s linear infinite; }
@keyframes nf-track { 0% { transform: translateY(-130%) } 70% { transform: translateY(700%) } 100% { transform: translateY(700%) } }
.nf-reel { transform-box: fill-box; transform-origin: center; animation: nf-spin 2.4s linear infinite; }
.nf-reel.slow { animation-duration: 4s; }
@keyframes nf-spin { to { transform: rotate(360deg) } }
.nf-sticker { position: absolute; z-index: 6; filter: drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
.nf-wobble { animation: nf-wobble 5s ease-in-out infinite; transform-origin: center; }
@keyframes nf-wobble { 0%,100% { transform: rotate(var(--r, -8deg)) } 50% { transform: rotate(calc(var(--r, -8deg) + 6deg)) translateY(-3px) } }
/* The room: a Memphis-print carpet of squiggles, triangles and dots. */
.nf-memphis { position: absolute; inset: 0; pointer-events: none; opacity: .13; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><path d='M18 40q10-14 20 0t20 0 20 0' stroke='%2348f0ff' stroke-width='5' fill='none' stroke-linecap='round'/><path d='M150 30l22 38h-44z' fill='none' stroke='%23ff4fbf' stroke-width='5' stroke-linejoin='round'/><circle cx='70' cy='150' r='9' fill='%23d9ff45'/><path d='M140 150l30 30M170 150l-30 30' stroke='%23ff9a3c' stroke-width='5' stroke-linecap='round'/><circle cx='196' cy='110' r='4' fill='%23fff'/><circle cx='30' cy='196' r='4' fill='%23fff'/><path d='M96 92h26v26h-26z' fill='none' stroke='%239a6bff' stroke-width='5' transform='rotate(18 109 105)'/></svg>"); background-size: 220px 220px; }
.nf-live { display: inline-flex; align-items: center; gap: 6px; font-family: var(--nf-osd); font-size: 18px; line-height: 1; letter-spacing: .06em; text-transform: uppercase; color: var(--nf-pink); }
.nf-live i { position: relative; width: 9px; height: 9px; border-radius: 50%; background: var(--nf-pink); box-shadow: 0 0 8px var(--nf-pink); }
.nf-live i::after { content: ''; position: absolute; inset: -5px; border-radius: 50%; border: 2px solid var(--nf-pink); animation: nf-ping 1.8s ease-out infinite; }
@keyframes nf-ping { from { transform: scale(.4); opacity: .9 } to { transform: scale(1.4); opacity: 0 } }
@media (prefers-reduced-motion: reduce) {
  .nf-live i::after { animation: none !important; display: none; }
  .nf-grain, .nf-track, .nf-reel, .nf-wobble { animation: none !important; }
  .nf-track { display: none; }
}
`

/** Grain, scanlines and a rolling tracking band, laid over a screen. */
export function Crt({ tracking = true }: { tracking?: boolean }) {
  return (
    <>
      <div className="nf-grain" aria-hidden="true" />
      <div className="nf-scan" aria-hidden="true" />
      {tracking && <div className="nf-track" aria-hidden="true" />}
    </>
  )
}

/** A VHS tape, label up, with the label handwritten in marker. */
export function VhsTape({ label, width = 240 }: { label: string; width?: number }) {
  return (
    <svg viewBox="0 0 240 140" width={width} height={(width * 140) / 240} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="nf-vhs-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2d2a36" />
          <stop offset="1" stopColor="#121117" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="236" height="136" rx="8" fill="url(#nf-vhs-body)" stroke="#000" strokeWidth="2" />
      <rect x="10" y="10" width="220" height="10" rx="3" fill="#3a3646" />
      {/* the window, two reels of tape */}
      <rect x="58" y="80" width="124" height="40" rx="6" fill="#0a0910" stroke="#46414f" strokeWidth="2" />
      <g className="nf-reel slow"><circle cx="88" cy="100" r="15" fill="#3b2a1c" /><circle cx="88" cy="100" r="6" fill="#ddd" /><path d="M88 94v12M82 100h12" stroke="#555" strokeWidth="2" /></g>
      <g className="nf-reel slow"><circle cx="152" cy="100" r="9" fill="#3b2a1c" /><circle cx="152" cy="100" r="6" fill="#ddd" /><path d="M152 94v12M146 100h12" stroke="#555" strokeWidth="2" /></g>
      {/* the label */}
      <g transform="rotate(-1.5 120 48)">
        <rect x="22" y="28" width="196" height="42" rx="3" fill="var(--nf-paper)" />
        <path d="M22 36h196" stroke="var(--nf-pink)" strokeWidth="4" />
        <path d="M30 50h180M30 60h180" stroke="var(--nf-paper-line)" strokeWidth="1" />
        <text x="120" y="61" textAnchor="middle" fontFamily="var(--nf-hand)" fontSize={label.length > 20 ? 15 : 18} fill="var(--nf-marker)">{label}</text>
      </g>
      <rect x="10" y="126" width="18" height="6" rx="1" fill="#3a3646" />
      <rect x="212" y="126" width="18" height="6" rx="1" fill="#3a3646" />
    </svg>
  )
}

/** An audio cassette: the mixtape. Its reels turn while `playing`. */
export function Cassette({ title, side = 'A', playing = true, className }: { title: string; side?: string; playing?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label={title} style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}>
      <defs>
        <linearGradient id="nf-cas-shell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d3cff" stopOpacity=".92" />
          <stop offset=".55" stopColor="#ff4fbf" stopOpacity=".88" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity=".9" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="308" height="188" rx="14" fill="url(#nf-cas-shell)" stroke="#120d2e" strokeWidth="3" />
      <rect x="14" y="14" width="292" height="172" rx="9" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" />
      {/* label */}
      <rect x="30" y="24" width="260" height="112" rx="6" fill="var(--nf-paper)" />
      <rect x="30" y="24" width="260" height="22" rx="6" fill="var(--nf-lime)" />
      <rect x="30" y="38" width="260" height="8" fill="var(--nf-lime)" />
      <text x="44" y="41" fontFamily="var(--nf-display)" fontSize="15" fill="var(--nf-ink)">{side}</text>
      <text x="160" y="72" textAnchor="middle" fontFamily="var(--nf-hand)" fontSize="20" fill="var(--nf-marker)">{title}</text>
      <path d="M44 84h232" stroke="var(--nf-paper-line)" strokeWidth="1.2" />
      {/* the window and reels */}
      <rect x="84" y="90" width="152" height="40" rx="20" fill="#1d1747" />
      <rect x="122" y="98" width="76" height="24" rx="3" fill="#3a2c1f" opacity=".8" />
      {[110, 210].map((cx) => (
        <g key={cx} className={playing ? 'nf-reel' : ''}>
          <circle cx={cx} cy="110" r="17" fill="var(--nf-paper)" />
          <circle cx={cx} cy="110" r="7" fill="#1d1747" />
          {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x={cx - 1.6} y="96" width="3.2" height="6" fill="#1d1747" transform={`rotate(${a} ${cx} 110)`} />)}
        </g>
      ))}
      {/* the head opening */}
      <path d="M70 194 l14 -40 h152 l14 40" fill="#2a1d5e" stroke="#120d2e" strokeWidth="3" />
      {[100, 160, 220].map((x) => <circle key={x} cx={x} cy="176" r="5" fill="#120d2e" />)}
      {[[20, 20], [300, 20], [20, 180], [300, 180]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#120d2e" />)}
    </svg>
  )
}

/** A four-pointed sparkle. */
export const Sparkle = ({ size = 34, color = 'var(--nf-lime)' }: { size?: number; color?: string }) => (
  <svg viewBox="-20 -20 40 40" width={size} height={size} aria-hidden="true"><path d="M0-19C2-6 6-2 19 0 6 2 2 6 0 19-2 6-6 2-19 0-6-2-2-6 0-19Z" fill={color} stroke="#120d2e" strokeWidth="2" strokeLinejoin="round" /></svg>
)

/** A starburst sticker with a number on it. */
export const Burst = ({ text, size = 84 }: { text: string; size?: number }) => {
  const pts = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    const r = i % 2 ? 31 : 40
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`
  }).join(' ')
  return (
    <svg viewBox="-44 -44 88 88" width={size} height={size} aria-hidden="true">
      <polygon points={pts} fill="var(--nf-orange)" stroke="#120d2e" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points={pts} fill="var(--nf-lime)" transform="scale(.8)" />
      <text y="10" textAnchor="middle" fontFamily="var(--nf-display)" fontSize="26" fill="var(--nf-ink)">{text}</text>
    </svg>
  )
}

/** A lightning bolt sticker. */
export const Bolt = ({ size = 46 }: { size?: number }) => (
  <svg viewBox="0 0 40 60" width={size * 0.66} height={size} aria-hidden="true"><path d="M24 2 4 34h14l-4 24 22-34H22l6-22Z" fill="var(--nf-cyan)" stroke="#120d2e" strokeWidth="2.5" strokeLinejoin="round" /></svg>
)

/** A butterfly hair clip, the Y2K kind. */
export const Butterfly = ({ size = 52 }: { size?: number }) => (
  <svg viewBox="-30 -24 60 48" width={size} height={(size * 48) / 60} aria-hidden="true">
    <path d="M0 0C-6-18-26-22-26-8-26 2-12 4 0 0ZM0 0C6-18 26-22 26-8 26 2 12 4 0 0ZM0 2C-4 14-20 20-20 10-20 4-8 2 0 2ZM0 2C4 14 20 20 20 10 20 4 8 2 0 2Z" fill="var(--nf-pink)" stroke="#120d2e" strokeWidth="2" strokeLinejoin="round" />
    <path d="M-17-8a4 4 0 1 0 0.1 0M17-8a4 4 0 1 0 0.1 0" fill="var(--nf-paper)" opacity=".8" />
    <rect x="-2.5" y="-10" width="5" height="22" rx="2.5" fill="var(--nf-violet)" stroke="#120d2e" strokeWidth="1.6" />
  </svg>
)

/** A flame sticker. */
export const Flame = ({ size = 40 }: { size?: number }) => (
  <svg viewBox="-20 -28 40 52" width={size * 0.77} height={size} aria-hidden="true">
    <path d="M0-26C8-14 18-8 16 6 14 18 6 22 0 22-8 22-16 16-16 6-16-4-8-6-6-14-2-8 0-8 0-26Z" fill="var(--nf-orange)" stroke="#120d2e" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M0-6C4 0 8 4 7 10 6 16 2 18 0 18-4 18-7 15-7 10-7 5-3 3 0-6Z" fill="var(--nf-lime)" />
  </svg>
)

/** The five outfits a guest can pick, each a small figure in its look. */
export function LookIcon({ look, size = 64 }: { look: Look; size?: number }) {
  const skin = '#e9b48f'
  const hair = '#3b2417'
  const body: Record<Look, React.ReactNode> = {
    flannel: (
      <>
        <defs>
          <pattern id="nf-plaid-red" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#b4232e" /><path d="M0 2h8M0 6h8" stroke="#1d1747" strokeWidth="1.6" opacity=".7" /><path d="M2 0v8M6 0v8" stroke="#1d1747" strokeWidth="1.6" opacity=".55" />
          </pattern>
        </defs>
        <path d="M14 34c4-6 28-6 32 0l4 26H10Z" fill="url(#nf-plaid-red)" stroke="#120d2e" strokeWidth="2" />
        <path d="M24 34l6 10 6-10" fill="#2b2740" />
        <rect x="18" y="60" width="10" height="16" fill="#3a5bb8" stroke="#120d2e" strokeWidth="2" /><rect x="32" y="60" width="10" height="16" fill="#3a5bb8" stroke="#120d2e" strokeWidth="2" />
      </>
    ),
    neon: (
      <>
        <path d="M14 34c4-6 28-6 32 0l2 24H12Z" fill="#48f0ff" stroke="#120d2e" strokeWidth="2" />
        <path d="M12 46h36" stroke="#ff4fbf" strokeWidth="4" />
        <path d="M16 58h28l-2 18H18Z" fill="#d9ff45" stroke="#120d2e" strokeWidth="2" />
        <path d="M20 22h20" stroke="#ff4fbf" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    denim: (
      <>
        <path d="M14 34c4-6 28-6 32 0l4 26H10Z" fill="#4f7fd1" stroke="#120d2e" strokeWidth="2" />
        <path d="M30 32v28M20 42h6M34 42h6" stroke="#2c4f93" strokeWidth="2" />
        <rect x="18" y="60" width="10" height="16" fill="#3a63b0" stroke="#120d2e" strokeWidth="2" /><rect x="32" y="60" width="10" height="16" fill="#3a63b0" stroke="#120d2e" strokeWidth="2" />
      </>
    ),
    plaid: (
      <>
        <defs>
          <pattern id="nf-plaid-yel" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#f2cf3a" /><path d="M0 4h8" stroke="#1d1747" strokeWidth="1.2" /><path d="M4 0v8" stroke="#1d1747" strokeWidth="1.2" /><path d="M0 1h8M1 0v8" stroke="#fff" strokeWidth=".8" opacity=".7" />
          </pattern>
        </defs>
        <path d="M14 34c4-6 28-6 32 0l2 22H12Z" fill="url(#nf-plaid-yel)" stroke="#120d2e" strokeWidth="2" />
        <path d="M14 56h32l4 12H10Z" fill="url(#nf-plaid-yel)" stroke="#120d2e" strokeWidth="2" />
        <rect x="20" y="68" width="6" height="8" fill="#f7f1e3" /><rect x="34" y="68" width="6" height="8" fill="#f7f1e3" />
      </>
    ),
    tracksuit: (
      <>
        <path d="M14 34c4-6 28-6 32 0l4 26H10Z" fill="#9a6bff" stroke="#120d2e" strokeWidth="2" />
        <path d="M30 32v28" stroke="#f7f1e3" strokeWidth="2" /><path d="M13 40l-3 20M47 40l3 20" stroke="#f7f1e3" strokeWidth="2.5" />
        <rect x="18" y="60" width="10" height="16" fill="#9a6bff" stroke="#120d2e" strokeWidth="2" /><rect x="32" y="60" width="10" height="16" fill="#9a6bff" stroke="#120d2e" strokeWidth="2" />
        <path d="M18 14c0-6 24-6 24 0l4 6H14Z" fill="#ff9a3c" stroke="#120d2e" strokeWidth="2" />
      </>
    ),
  }
  return (
    <svg viewBox="0 0 60 80" width={size * 0.75} height={size} aria-hidden="true" style={{ overflow: 'visible' }}>
      <circle cx="30" cy="20" r="11" fill={skin} stroke="#120d2e" strokeWidth="2" />
      {look !== 'tracksuit' && <path d={look === 'flannel' ? 'M18 22c-2-14 26-16 24 0l2 14c-4-8-6-12-6-16-6 2-14 2-20 2Z' : 'M19 18c0-10 22-10 22 0-6-3-16-3-22 0Z'} fill={hair} />}
      {body[look]}
    </svg>
  )
}

/** A pager with a green LCD screen showing `children`. */
export function Pager({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="nf-pager" aria-label={label}>
      <div className="nf-pager-clip" aria-hidden="true" />
      <div className="nf-pager-lcd">{children}</div>
      <div className="nf-pager-keys" aria-hidden="true"><i /><i /><i /></div>
    </div>
  )
}

export const PAGER_CSS = `
.nf-pager { position: relative; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 12px; padding: 14px 16px 14px 14px; border-radius: 18px 18px 26px 18px; background: linear-gradient(160deg, #3b3654, #1b1829 70%); box-shadow: inset 0 2px 0 rgba(255,255,255,.18), inset 0 -3px 0 rgba(0,0,0,.4), 0 18px 30px -18px #000; }
.nf-pager-clip { position: absolute; right: 26px; top: -8px; width: 46px; height: 10px; border-radius: 4px 4px 0 0; background: #15131f; }
.nf-pager-lcd { min-height: 64px; padding: 8px 12px; border-radius: 8px; background: linear-gradient(180deg, #c6e39a, var(--nf-lcd)); box-shadow: inset 0 2px 6px rgba(0,0,0,.35); color: var(--nf-lcd-ink); font-family: var(--nf-osd); font-size: 26px; line-height: 1; letter-spacing: .02em; text-transform: uppercase; overflow: hidden; }
.nf-pager-keys { display: grid; gap: 6px; }
.nf-pager-keys i { display: block; width: 26px; height: 12px; border-radius: 6px; background: #514b70; box-shadow: inset 0 -2px 0 rgba(0,0,0,.4); }
.nf-pager-keys i:first-child { background: var(--nf-pink); }
`

/** A small line icon for the details: when, where and each party detail. */
export function DetailIcon({ kind, size = 26 }: { kind: string; size?: number }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const shapes: Record<string, React.ReactNode> = {
    when: <><rect x="4" y="6" width="24" height="22" rx="3" {...p} /><path d="M4 13h24M11 3v6M21 3v6" {...p} /><path d="M11 20h4" {...p} /></>,
    where: <><path d="M16 29s-9-8.6-9-15a9 9 0 0 1 18 0c0 6.4-9 15-9 15Z" {...p} /><circle cx="16" cy="14" r="3.4" {...p} /></>,
    wear: <><path d="M16 9a3 3 0 1 1 3-3M16 9v2L4 21h24L16 11" {...p} /></>,
    music: <><rect x="3" y="8" width="26" height="17" rx="2.5" {...p} /><circle cx="11" cy="16" r="3" {...p} /><circle cx="21" cy="16" r="3" {...p} /><path d="M8 25l2-4h12l2 4" {...p} /></>,
    food: <><path d="M16 4 4 27c8 3 16 3 24 0Z" {...p} /><circle cx="14" cy="17" r="1.8" fill="currentColor" /><circle cx="18" cy="22" r="1.8" fill="currentColor" /><circle cx="17" cy="12" r="1.5" fill="currentColor" /></>,
    gifts: <><rect x="5" y="12" width="22" height="16" rx="2" {...p} /><path d="M3 12h26M16 12v16M16 12c-2-6-9-7-9-3s9 3 9 3c2-6 9-7 9-3s-9 3-9 3" {...p} /></>,
  }
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">{shapes[kind] ?? shapes.music}</svg>
}

/** Stickers that burst out of the reply card when it is recorded: decoration over the content, gone when done. */
export function Confetti() {
  const colors = ['var(--nf-pink)', 'var(--nf-cyan)', 'var(--nf-lime)', 'var(--nf-orange)', 'var(--nf-violet)']
  const bits = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.2
    const dist = 120 + (i * 37) % 90
    return { i, x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.8 - 30, r: (i * 47) % 360, c: colors[i % colors.length], shape: i % 3 }
  })
  return (
    <div className="nf-confetti" aria-hidden="true">
      {bits.map((b) => (
        <i key={b.i} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, '--c': b.c, animationDelay: `${(b.i % 4) * 40}ms` } as React.CSSProperties} className={`s${b.shape}`} />
      ))}
    </div>
  )
}

export const CONFETTI_CSS = `
.nf-confetti { position: absolute; left: 50%; top: 40px; width: 0; height: 0; pointer-events: none; z-index: 5; }
.nf-confetti i { position: absolute; left: -6px; top: -6px; width: 12px; height: 12px; background: var(--c); opacity: 0; animation: nf-burst 1.3s cubic-bezier(.15,.7,.3,1) both; }
.nf-confetti i.s0 { border-radius: 50%; }
.nf-confetti i.s1 { width: 6px; height: 18px; border-radius: 3px; }
.nf-confetti i.s2 { clip-path: polygon(50% 0, 100% 100%, 0 100%); }
@keyframes nf-burst { 0% { opacity: 1; transform: translate(0,0) rotate(0) scale(.4) } 70% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1) } }
@media (prefers-reduced-motion: reduce) { .nf-confetti { display: none; } }
`
