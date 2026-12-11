import * as React from 'react'

/*
 * The harbor, drawn in SVG. Each piece the data knows by id (wall, lighthouse, dock, boat, crane,
 * warehouse, market, flags) has a drawing; until it is finished it shows as a dashed outline that
 * firms up as coins come in. A piece with another id gets a market stall with its name on a sign,
 * set on the sea wall's promenade in the next free spot, so any piece added in the data shows too.
 * Every colour is a theme class in styles.ts, so the scene follows light and dark mode.
 */

type Draw = () => React.ReactNode

const DRAWINGS: Record<string, Draw> = {
  wall: () => (
    <>
      <path className="hb-stone" d="M300 262 Q520 238 700 250 L700 282 Q520 270 300 292 Z" />
      {[330, 380, 430, 480, 530, 580, 630, 680].map((x) => (
        <path key={x} className="hb-line" d={`M${x} ${258 - (x - 300) * 0.02} v${26 - (x - 300) * 0.012}`} />
      ))}
      <path className="hb-line" d="M300 277 Q520 254 700 266" />
    </>
  ),
  lighthouse: () => (
    <>
      <path className="hb-stone" d="M690 252 h40 v14 h-40z" />
      <path className="hb-tower" d="M696 252 L702 150 H718 L724 252 Z" />
      <path className="hb-stripe" d="M698.6 214 L700.4 188 H719.6 L721.4 214 Z" />
      <rect className="hb-roof" x="698" y="136" width="24" height="16" rx="3" />
      <circle className="hb-lamp" cx="710" cy="144" r="5" />
      <path className="hb-roof" d="M696 136 L710 122 L724 136 Z" />
      <g className="hb-beam"><path d="M715 144 L800 122 L800 166 Z" /></g>
    </>
  ),
  dock: () => (
    <>
      <rect className="hb-wood" x="250" y="282" width="170" height="10" rx="2" />
      {[262, 300, 338, 376, 410].map((x) => (
        <rect key={x} className="hb-wood dark" x={x} y="290" width="6" height="26" />
      ))}
    </>
  ),
  boat: () => (
    <g className="hb-bob">
      <path className="hb-hull" d="M430 298 H520 L508 318 H442 Z" />
      <rect className="hb-cabin" x="456" y="282" width="26" height="16" rx="3" />
      <path className="hb-wood dark" d="M492 298 V252" />
      <path className="hb-sail" d="M494 254 L520 290 H494 Z" />
    </g>
  ),
  crane: () => (
    <>
      <path className="hb-metal" d="M206 280 V170 M222 280 V170 M206 180 L222 196 M222 210 L206 226 M206 240 L222 256" />
      <path className="hb-metal" d="M196 172 H300 M214 172 L240 150 L300 172" />
      <path className="hb-line" d="M292 172 V226" />
      <rect className="hb-crate" x="282" y="226" width="20" height="16" rx="2" />
      <rect className="hb-cabin" x="200" y="176" width="28" height="18" rx="3" />
    </>
  ),
  warehouse: () => (
    <>
      <rect className="hb-brick" x="28" y="214" width="110" height="68" rx="3" />
      <path className="hb-roof" d="M20 216 L83 180 L146 216 Z" />
      <rect className="hb-door" x="66" y="242" width="34" height="40" rx="2" />
      <path className="hb-line" d="M66 242 L100 282 M100 242 L66 282" />
    </>
  ),
  market: () => (
    <>
      <rect className="hb-wood" x="146" y="250" width="52" height="32" rx="2" />
      <path className="hb-awning" d="M140 250 L150 232 H194 L204 250 Z" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} className="hb-awning alt" d={`M${150 + i * 11} 232 h5.5 L${145 + i * 15 + 5} 250 h-7 Z`} />
      ))}
      <path className="hb-fish" d="M156 266 q8 -6 16 0 q-8 6 -16 0z M176 266 q8 -6 16 0 q-8 6 -16 0z" />
    </>
  ),
  flags: () => (
    <>
      <path className="hb-line" d="M84 182 Q150 214 214 174" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 98 + i * 19
        const y = 188 + Math.sin((i / 5) * Math.PI) * 14
        return <path key={i} className={`hb-flag f${i % 4}`} d={`M${x} ${y} h12 l-6 12 Z`} />
      })}
    </>
  ),
}

/** Where stalls for pieces without a drawing stand: the middle of their base, on the sea wall. */
const STALL_SPOTS = [
  { x: 545, y: 246 },
  { x: 625, y: 246 },
  { x: 345, y: 257 },
  { x: 425, y: 251 },
]
/** How much higher each further round of stalls stands, once every spot on the wall is taken. */
const STALL_STACK = 58
const MAX_SIGN = 12

/** A stall for a piece the scene has no drawing for: a stand under a striped awning, its name on a sign. */
function Stall({ name, index }: { name: string; index: number }) {
  const spot = STALL_SPOTS[index % STALL_SPOTS.length]
  const x = spot.x
  const y = spot.y - Math.floor(index / STALL_SPOTS.length) * STALL_STACK
  const sign = name.length > MAX_SIGN ? `${name.slice(0, MAX_SIGN - 1).trimEnd()}…` : name
  return (
    <>
      <rect className="hb-crate" x={x - 18} y={y - 18} width="36" height="18" rx="2" />
      <path className="hb-line" d={`M${x - 15} ${y - 18} V${y - 26} M${x + 15} ${y - 18} V${y - 26}`} />
      <path className="hb-awning" d={`M${x - 22} ${y - 26} L${x - 16} ${y - 36} H${x + 16} L${x + 22} ${y - 26} Z`} />
      {[0, 1, 2].map((i) => (
        <path key={i} className="hb-awning alt" d={`M${x - 11 + i * 9} ${y - 36} h4.5 L${x - 13 + i * 11 + 4} ${y - 26} h-6 Z`} />
      ))}
      <text className="hb-tag" x={x} y={y - 40} textAnchor="middle">
        {sign}
      </text>
    </>
  )
}

export interface SceneProps {
  pieces: { id: string; name: string }[]
  /** Coins in each piece over its cost, 0 to 1. */
  progress: Record<string, number>
  /** How close the storm is, 0 (calm) to 1 (here). */
  storm: number
  /** Once the game is over: true when the harbor made it. */
  outcome?: boolean
  label: string
}

export function HarborScene({ pieces, progress, storm, outcome, label }: SceneProps) {
  const over = outcome !== undefined
  const cloud = over ? (outcome ? 0 : 0.35) : storm
  const stalls = pieces.filter((p) => !DRAWINGS[p.id]).map((p) => p.id)
  return (
    <svg className={`hb-scene${over ? (outcome ? ' won' : ' passed') : ''}`} viewBox="0 0 800 400" role="img" aria-label={label}>
      <rect className="hb-sky" width="800" height="400" />
      <circle className="hb-sun" cx="120" cy="80" r="36" style={{ opacity: 1 - cloud * 0.8 }} />
      <g className="hb-clouds" style={{ opacity: 0.25 + cloud * 0.75, transform: `translateX(${(1 - cloud) * 260}px)` }}>
        <path d="M520 90 q20 -40 60 -20 q30 -30 70 0 q40 -5 40 30 q0 25 -30 25 h-130 q-30 0 -10 -35z" />
        <path d="M640 150 q15 -28 45 -14 q25 -22 55 0 q30 0 30 24 q0 18 -24 18 h-100 q-24 0 -6 -28z" />
        <path d="M380 60 q12 -24 38 -12 q20 -18 44 0 q24 0 24 20 q0 14 -20 14 h-82 q-20 0 -4 -22z" />
      </g>
      <rect className="hb-gloom" width="800" height="400" style={{ opacity: cloud * 0.35 }} />
      <path className="hb-land" d="M0 220 Q90 200 160 230 L250 280 V400 H0 Z" />
      <path className="hb-quay" d="M0 282 H260 V300 H0 Z" />
      <g className="hb-sea">
        <path d="M0 296 Q50 288 100 296 T200 296 T300 296 T400 296 T500 296 T600 296 T700 296 T800 296 V400 H0Z" transform="translate(0 6)" />
        <path className="hb-wave" d="M-100 316 Q-50 308 0 316 T100 316 T200 316 T300 316 T400 316 T500 316 T600 316 T700 316 T800 316 T900 316" />
        <path className="hb-wave slow" d="M-100 350 Q-50 342 0 350 T100 350 T200 350 T300 350 T400 350 T500 350 T600 350 T700 350 T800 350 T900 350" />
      </g>
      {pieces.map((p) => {
        const draw: Draw = DRAWINGS[p.id] ?? (() => <Stall name={p.name} index={stalls.indexOf(p.id)} />)
        const k = Math.max(0, Math.min(1, progress[p.id] ?? 0))
        const done = k >= 1
        return (
          <g key={p.id} className={`hb-piece${done ? ' done' : ' ghost'}`} style={done ? undefined : { opacity: 0.35 + k * 0.45 }}>
            <title>{p.name}</title>
            {draw()}
          </g>
        )
      })}
      <g className="hb-gulls" aria-hidden="true">
        <path d="M300 110 q8 -8 16 0 q8 -8 16 0" />
        <path d="M350 130 q6 -6 12 0 q6 -6 12 0" />
      </g>
    </svg>
  )
}
