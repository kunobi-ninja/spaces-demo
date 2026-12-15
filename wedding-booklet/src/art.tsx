import * as React from 'react'

/*
 * The booklet's art, drawn in SVG as fine ink lines: olive branches (generated along a curve, so
 * each one is a little different), the monogram wreath, the wax seal, the envelope, the estancia,
 * a sketched map and small line icons for the weekend. Lines draw themselves in when a page opens.
 *
 * The invitation is printed matter, so its paper and inks are the artwork's own palette, set once
 * here as `--wb-*` variables (warm paper, olive ink, terracotta wax). Everything around it, the
 * Organizer included, uses the Kunobi theme's tokens.
 */

export const ART_CSS = `
.wb {
  --wb-paper: #f6f0e4;
  --wb-paper-deep: #ece3d1;
  --wb-paper-edge: #ddd1ba;
  --wb-ink: #2f3122;
  --wb-soft: #6c6853;
  --wb-olive: #5b6634;
  --wb-olive-deep: #414a23;
  --wb-sage: #a2a77f;
  --wb-leaf: #e3e2c9;
  --wb-fruit: #4a4f2a;
  --wb-seal: #9a3b26;
  --wb-seal-deep: #6c2615;
  --wb-seal-light: #c0614a;
  --wb-gold: #a8864a;
  --wb-sand: #d9c7a4;
  --wb-sky: #a9bccb;
  --wb-line: #d8ccb4;
  --wb-shadow: #3a3320;
  --wb-night: #232b19;
  --wb-dusk: #36401f;
  --wb-glow: #d8b36a;
  --wb-moon: #efe6cf;
  --wb-display: 'Cormorant Garamond', 'Cormorant', Garamond, 'Times New Roman', serif;
  --wb-text: 'Hanken Grotesk', 'Helvetica Neue', system-ui, sans-serif;
  --wb-ease: cubic-bezier(.22, 1, .36, 1);
}
/* Lines draw themselves in only in a visible window that allows motion (.is-armed); otherwise, and
   once done, every line rests fully drawn. */
.wb.is-armed .wb-draw path.wb-stroke { stroke-dasharray: 1; animation: wb-draw 1.6s var(--wb-ease) backwards; animation-delay: calc(var(--d, 0) * 1ms); }
.wb.is-armed .wb-draw .wb-fill { animation: wb-fade .9s ease backwards; animation-delay: calc(var(--d, 0) * 1ms + 500ms); }
.wb-sway { transform-box: fill-box; transform-origin: 0% 50%; animation: wb-sway 7s ease-in-out infinite alternate; }
@keyframes wb-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes wb-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes wb-sway { from { transform: rotate(-1.2deg); } to { transform: rotate(1.4deg); } }
@media (prefers-reduced-motion: reduce) {
  .wb *, .wb *::before, .wb *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; animation-delay: 0ms !important; transition-duration: .01ms !important; }
}
`

/** A small seeded random, so a branch looks hand-drawn but the same on every render. */
function rand(seed: number) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const LEAF = 'M0 0 C 7 -6.5, 21 -6.5, 30 0 C 21 5.5, 7 5.5, 0 0 Z'
const RIB = 'M2 0 Q 15 -.8 27 0'

interface BranchProps {
  length?: number
  bend?: number
  leaves?: number
  olives?: number
  seed?: number
  delay?: number
  stroke?: string
}

/** One olive branch from (0,0) towards (length,0), bowing up by `bend`, in local coordinates. */
export function Branch({ length = 220, bend = 26, leaves = 9, olives = 3, seed = 1, delay = 0, stroke = 'var(--wb-olive-deep)' }: BranchProps) {
  const r = rand(seed)
  const cx = length * 0.5
  const cy = -bend
  const at = (t: number) => {
    const x = (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * cx + t * t * length
    const y = 2 * (1 - t) * t * cy
    const dx = 2 * (1 - t) * cx + 2 * t * (length - cx)
    const dy = 2 * (1 - t) * cy + 2 * t * (0 - cy)
    return { x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI }
  }
  const stem = `M0 0 Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${length} 0`
  const items = Array.from({ length: leaves }, (_, i) => {
    const t = 0.1 + (0.86 * i) / Math.max(1, leaves - 1)
    const p = at(t)
    const side = i % 2 === 0 ? -1 : 1
    const spread = 34 + r() * 18
    const size = 0.72 + (1 - Math.abs(t - 0.5)) * 0.35 + r() * 0.12
    return { ...p, angle: p.a + side * spread, size, i, t }
  })
  const tip = at(1)
  const fruits = Array.from({ length: olives }, (_, k) => {
    const t = 0.28 + (0.55 * (k + 0.5)) / Math.max(1, olives)
    const p = at(t)
    const side = k % 2 === 0 ? 1 : -1
    return { x: p.x + side * 4, y: p.y + 7 + r() * 3, a: p.a + side * 20, k }
  })
  return (
    <g fill="none" stroke={stroke} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
      <path className="wb-stroke" pathLength={1} d={stem} style={{ '--d': delay } as React.CSSProperties} />
      {items.map((l) => (
        <g key={l.i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.angle.toFixed(1)}) scale(${l.size.toFixed(2)})`}>
          <path className="wb-fill" d={LEAF} fill="var(--wb-leaf)" stroke="none" style={{ '--d': delay + l.t * 700 } as React.CSSProperties} />
          <path className="wb-stroke" pathLength={1} d={LEAF} style={{ '--d': delay + l.t * 700 } as React.CSSProperties} />
          <path className="wb-stroke" pathLength={1} d={RIB} strokeWidth=".6" opacity=".7" style={{ '--d': delay + l.t * 700 + 200 } as React.CSSProperties} />
        </g>
      ))}
      <g transform={`translate(${tip.x} ${tip.y}) rotate(${tip.a}) scale(.7)`}>
        <path className="wb-fill" d={LEAF} fill="var(--wb-leaf)" stroke="none" style={{ '--d': delay + 700 } as React.CSSProperties} />
        <path className="wb-stroke" pathLength={1} d={LEAF} style={{ '--d': delay + 700 } as React.CSSProperties} />
      </g>
      {fruits.map((f) => (
        <g key={f.k} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.a.toFixed(1)})`}>
          <path className="wb-stroke" pathLength={1} d="M0 -7 Q 1 -3.5 0 -1.5" strokeWidth=".8" style={{ '--d': delay + 900 } as React.CSSProperties} />
          <ellipse className="wb-fill" rx="3.4" ry="4.6" cy="2.6" fill="var(--wb-fruit)" stroke="none" style={{ '--d': delay + 900 } as React.CSSProperties} />
          <ellipse className="wb-fill" rx=".9" ry="1.4" cx="-1.1" cy="1.2" fill="var(--wb-paper)" stroke="none" opacity=".55" style={{ '--d': delay + 1000 } as React.CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/** A branch in its own SVG, sized to its box: a page ornament. */
export function Sprig({ className, length = 220, bend = 24, leaves = 9, olives = 3, seed = 1, flip = false, draw = true, label }: BranchProps & { className?: string; flip?: boolean; draw?: boolean; label?: string }) {
  return (
    <svg className={`${className ?? ''} ${draw ? 'wb-draw' : ''}`} viewBox={`-14 ${-bend - 30} ${length + 34} ${bend + 56}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g transform={flip ? `translate(${length} 0) scale(-1 1)` : undefined}>
        <Branch length={length} bend={bend} leaves={leaves} olives={olives} seed={seed} />
      </g>
    </svg>
  )
}

/** The couple's initials inside a wreath of two olive branches. */
export function Monogram({ a, b, className, draw = true }: { a: string; b: string; className?: string; draw?: boolean }) {
  const ia = a.trim().charAt(0).toUpperCase()
  const ib = b.trim().charAt(0).toUpperCase()
  return (
    <svg className={`${className ?? ''} ${draw ? 'wb-draw' : ''}`} viewBox="-120 -120 240 240" role="img" aria-label={`${a} & ${b}`}>
      <g transform="translate(-8 92) rotate(-90)"><Branch length={168} bend={118} leaves={11} olives={2} seed={3} /></g>
      <g transform="scale(-1 1)"><g transform="translate(-8 92) rotate(-90)"><Branch length={168} bend={118} leaves={11} olives={2} seed={7} delay={200} /></g></g>
      <text x="-14" y="10" textAnchor="middle" fontFamily="var(--wb-display)" fontStyle="italic" fontWeight="500" fontSize="70" fill="var(--wb-ink)">{ia}</text>
      <text x="0" y="6" textAnchor="middle" fontFamily="var(--wb-display)" fontStyle="italic" fontSize="26" fill="var(--wb-gold)">&amp;</text>
      <text x="16" y="44" textAnchor="middle" fontFamily="var(--wb-display)" fontStyle="italic" fontWeight="500" fontSize="70" fill="var(--wb-ink)">{ib}</text>
    </svg>
  )
}

/** The wax seal's irregular edge, where the wax spread when it was pressed. */
const sealEdge = (() => {
  const r = rand(11)
  const pts = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2
    const rad = 46 + r() * 6
    return [Math.cos(a) * rad, Math.sin(a) * rad]
  })
  return `M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`
})()

/** A wax seal with the initials pressed in; once `broken`, its two halves come apart. */
export function WaxSeal({ initials, broken }: { initials: string; broken: boolean }) {
  const half = (side: 'l' | 'r') => (
    <g className={`wb-seal-half is-${side}`} clipPath={`url(#wb-seal-${side})`}>
      <path d={sealEdge} fill="var(--wb-seal)" />
      <circle r="36" fill="none" stroke="var(--wb-seal-deep)" strokeWidth="2.5" />
      <circle r="31" fill="none" stroke="var(--wb-seal-light)" strokeWidth=".8" opacity=".7" />
      <g transform="translate(-26 18) rotate(-38) scale(.55)" opacity=".55"><Branch length={30} bend={6} leaves={3} olives={0} seed={5} stroke="var(--wb-seal-deep)" /></g>
      <text y="10" textAnchor="middle" fontFamily="var(--wb-display)" fontStyle="italic" fontWeight="600" fontSize="30" fill="var(--wb-seal-deep)">{initials}</text>
      <path d="M-30 -22 A 38 38 0 0 1 10 -36" stroke="var(--wb-seal-light)" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".5" />
    </g>
  )
  return (
    <svg className={`wb-seal ${broken ? 'is-broken' : ''}`} viewBox="-56 -56 112 112" aria-hidden="true">
      <defs>
        <clipPath id="wb-seal-l"><path d="M-60 -60 L 4 -60 L -3 -18 L 5 6 L -4 30 L 2 60 L -60 60 Z" /></clipPath>
        <clipPath id="wb-seal-r"><path d="M60 -60 L 4 -60 L -3 -18 L 5 6 L -4 30 L 2 60 L 60 60 Z" /></clipPath>
      </defs>
      {half('l')}
      {half('r')}
    </svg>
  )
}

/** Small line icons for the weekend's moments. */
export function MomentIcon({ id }: { id: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg className="wb-icon" viewBox="0 0 40 40" aria-hidden="true">
      {id === 'ceremony' && (
        <g {...common}>
          <circle cx="16" cy="23" r="8.5" />
          <circle cx="25" cy="23" r="8.5" />
          <path d="M14 12.5 L16 9.5 L18 12.5 M23 12.5 L25 9.5 L27 12.5" />
        </g>
      )}
      {id === 'dinner' && (
        <g {...common}>
          <path d="M13 7 h9 c0 8 -1 12 -4.5 12 S13 15 13 7 Z" />
          <path d="M17.5 19 v11 M13.5 31 h8" />
          <path d="M27 7 v24 M24.5 7 v6 a2.5 2.5 0 0 0 5 0 v-6" />
        </g>
      )}
      {id === 'party' && (
        <g {...common}>
          <path d="M15 28 V10 l14 -3 v18" />
          <ellipse cx="12" cy="28" rx="3.6" ry="2.8" />
          <ellipse cx="26" cy="25" rx="3.6" ry="2.8" />
          <path d="M15 14 l14 -3" />
        </g>
      )}
      {id === 'brunch' && (
        <g {...common}>
          <path d="M9 17 h18 v4 a9 9 0 0 1 -18 0 Z" />
          <path d="M27 19 h2.5 a3 3 0 0 1 0 6 H26" />
          <path d="M7 33 h24" />
          <path d="M14 13 q-2 -3 0 -6 M19 13 q-2 -3 0 -6" opacity=".7" />
        </g>
      )}
    </svg>
  )
}

/** The estancia: a long low house with a gallery, two olive trees and the line of the land. */
export function Estancia({ className }: { className?: string }) {
  const s = { className: 'wb-stroke', pathLength: 1 }
  return (
    <svg className={`${className ?? ''} wb-draw`} viewBox="0 0 320 150" aria-hidden="true" fill="none" stroke="var(--wb-ink)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <path {...s} d="M4 132 C 60 128, 120 134, 180 130 S 290 128, 316 131" style={{ '--d': 0 } as React.CSSProperties} />
      <path {...s} d="M84 130 V 84 H 236 V 130" style={{ '--d': 200 } as React.CSSProperties} />
      <path {...s} d="M74 86 L 102 58 H 218 L 246 86" style={{ '--d': 300 } as React.CSSProperties} />
      <path {...s} d="M96 130 V 100 a 10 10 0 0 1 20 0 V 130 M126 130 V 100 a 10 10 0 0 1 20 0 V 130 M174 130 V 100 a 10 10 0 0 1 20 0 V 130 M204 130 V 100 a 10 10 0 0 1 20 0 V 130" strokeWidth=".9" style={{ '--d': 500 } as React.CSSProperties} />
      <path {...s} d="M152 130 V 104 h 16 V 130 M160 104 V 130" strokeWidth=".9" style={{ '--d': 650 } as React.CSSProperties} />
      <path {...s} d="M196 58 V 46 h 10 V 58" style={{ '--d': 700 } as React.CSSProperties} />
      <path {...s} d="M108 72 h 104" strokeWidth=".5" strokeDasharray="2 3" style={{ '--d': 750 } as React.CSSProperties} />
      {/* olive trees: a crooked trunk and a soft, loopy crown */}
      <path {...s} d="M40 131 C 42 118, 36 110, 41 100 M41 106 C 46 102, 50 100, 52 96" style={{ '--d': 400 } as React.CSSProperties} />
      <path {...s} d="M22 98 C 14 92, 18 78, 30 79 C 30 68, 46 64, 52 73 C 62 68, 72 78, 66 88 C 74 94, 66 106, 56 102 C 50 110, 34 108, 30 102 C 24 106, 16 102, 22 98 Z" stroke="var(--wb-olive)" style={{ '--d': 600 } as React.CSSProperties} />
      <path {...s} d="M282 131 C 280 120, 286 114, 280 104" style={{ '--d': 500 } as React.CSSProperties} />
      <path {...s} d="M266 104 C 258 98, 264 86, 274 88 C 276 78, 292 78, 294 88 C 304 88, 306 100, 298 104 C 300 112, 286 114, 280 108 C 274 112, 262 110, 266 104 Z" stroke="var(--wb-olive)" style={{ '--d': 700 } as React.CSSProperties} />
      <path {...s} d="M250 30 q 5 -4 10 0 q 5 -4 10 0 M228 22 q 4 -3 8 0 q 4 -3 8 0" strokeWidth=".8" stroke="var(--wb-soft)" style={{ '--d': 900 } as React.CSSProperties} />
    </svg>
  )
}

/** A sketched map: the town, the road, the gravel track and the estancia. */
export function MapSketch({ town, venue, km }: { town: string; venue: string; km: string }) {
  const s = { className: 'wb-stroke', pathLength: 1 }
  return (
    <svg className="wb-map wb-draw" viewBox="0 0 320 170" role="img" aria-label={`${town} → ${venue}`} fill="none" stroke="var(--wb-ink)" strokeLinecap="round" strokeLinejoin="round">
      <path {...s} d="M10 150 C 70 140, 90 120, 120 110" strokeWidth="2.2" style={{ '--d': 0 } as React.CSSProperties} />
      <path {...s} d="M120 110 C 160 98, 170 70, 210 64 S 262 48, 282 36" strokeWidth="1.2" strokeDasharray="0" style={{ '--d': 300 } as React.CSSProperties} />
      <path d="M120 110 C 160 98, 170 70, 210 64 S 262 48, 282 36" stroke="var(--wb-paper)" strokeWidth="1.4" strokeDasharray="3 5" />
      <g transform="translate(120 110)">
        <circle r="5" fill="var(--wb-paper)" strokeWidth="1.2" />
        <circle r="1.6" fill="var(--wb-ink)" stroke="none" />
      </g>
      <g transform="translate(284 34)">
        <path d="M-9 4 V-4 L0 -11 L9 -4 V4 Z" fill="var(--wb-paper)" strokeWidth="1.2" />
        <path d="M-2.5 4 v-5 h5 v5" strokeWidth=".9" />
      </g>
      <g opacity=".75" stroke="var(--wb-olive)" strokeWidth=".9">
        {[[60, 60], [80, 48], [180, 120], [205, 132], [232, 108], [250, 128], [40, 96]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} c -6 0 -6 -8 0 -8 c 6 0 6 8 0 8 Z M${x} ${y} v 4`} />
        ))}
      </g>
      <path d="M300 150 l 0 -16 M296 140 l 4 -6 l 4 6" stroke="var(--wb-soft)" strokeWidth=".9" />
      <text x="304" y="160" textAnchor="middle" stroke="none" fill="var(--wb-soft)" fontFamily="var(--wb-text)" fontSize="9">N</text>
      <text x="120" y="132" textAnchor="middle" stroke="none" fill="var(--wb-ink)" fontFamily="var(--wb-text)" fontSize="11" fontWeight="500">{town}</text>
      <text x="282" y="62" textAnchor="end" stroke="none" fill="var(--wb-ink)" fontFamily="var(--wb-display)" fontStyle="italic" fontSize="15" fontWeight="600">{venue}</text>
      <text x="200" y="88" textAnchor="middle" stroke="none" fill="var(--wb-soft)" fontFamily="var(--wb-text)" fontSize="9.5">{km}</text>
    </svg>
  )
}

/** Two figures in line: a long dress and a light suit, for the dress code. */
export function DressSketch() {
  const s = { className: 'wb-stroke', pathLength: 1 }
  return (
    <svg className="wb-dress-art wb-draw" viewBox="0 0 200 170" aria-hidden="true" fill="none" stroke="var(--wb-ink)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <path {...s} d="M62 14 c -6 0 -9 5 -9 10 c 0 6 4 10 9 10 s 9 -4 9 -10 c 0 -5 -3 -10 -9 -10 Z" style={{ '--d': 0 } as React.CSSProperties} />
      <path {...s} d="M56 36 c -2 6 -8 8 -10 14 l 4 20 c -10 26 -22 60 -26 92 h 76 c -4 -32 -16 -66 -26 -92 l 4 -20 c -2 -6 -8 -8 -10 -14" style={{ '--d': 200 } as React.CSSProperties} />
      <path {...s} d="M50 70 c 8 4 16 4 24 0" style={{ '--d': 500 } as React.CSSProperties} />
      <path {...s} d="M46 50 c -8 10 -12 22 -12 34 M78 50 c 8 10 12 22 12 34" strokeWidth=".9" style={{ '--d': 600 } as React.CSSProperties} />
      <path {...s} d="M144 12 c -6 0 -9 5 -9 10 c 0 6 4 10 9 10 s 9 -4 9 -10 c 0 -5 -3 -10 -9 -10 Z" style={{ '--d': 300 } as React.CSSProperties} />
      <path {...s} d="M132 36 l 12 -2 l 12 2 l 10 6 l 4 50 h -10 l -2 70 h -12 l -2 -54 l -2 54 h -12 l -2 -70 h -10 l 4 -50 Z" style={{ '--d': 400 } as React.CSSProperties} />
      <path {...s} d="M138 36 l 6 24 l 6 -24 M144 60 v 30" strokeWidth=".9" style={{ '--d': 700 } as React.CSSProperties} />
      <path {...s} d="M140 37 l 4 3 l 4 -3 l -4 -2 Z" fill="var(--wb-olive)" strokeWidth=".8" style={{ '--d': 800 } as React.CSSProperties} />
      <g transform="translate(150 54) rotate(-50) scale(.32)"><Branch length={50} bend={8} leaves={4} olives={1} seed={9} delay={900} /></g>
    </svg>
  )
}
