import * as React from 'react'

/*
 * The drawings: a snowy night (stars, moon, falling snow, hills and a little village), the
 * sleigh, the envelope, Santa's face and the goodness face. All colours come from the --xmas-*
 * palette in styles.ts (through classes or currentColor), so they follow the Kunobi theme.
 */

/** A repeatable random sequence, so the stars sit in the same places on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0
    return s / 4294967296
  }
}

const STARS = (() => {
  const r = seeded(7)
  return Array.from({ length: 54 }, () => ({ x: r() * 100, y: r() * 62, s: 1 + r() * 2.4, tw: 2 + r() * 4, td: -r() * 6 }))
})()

/** Falling snow on a canvas, in the colour the canvas inherits (--xmas-snow). */
function Snow({ density = 1 }: { density?: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const r = seeded(11)
    let w = 0
    let h = 0
    let flakes: { x: number; y: number; r: number; v: number; ph: number }[] = []
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(160, (w * h) / 9000) * density)
      flakes = Array.from({ length: n }, () => ({ x: r() * w, y: r() * h, r: 0.8 + r() * 2.6, v: 18 + r() * 42, ph: r() * 6.28 }))
    }
    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(canvas)
    let raf = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = getComputedStyle(canvas).color
      for (const f of flakes) {
        if (!still) {
          f.y += f.v * dt * (0.6 + f.r / 4)
          f.x += Math.sin(now / 1000 + f.ph) * 12 * dt
          if (f.y > h + 4) { f.y = -4; f.x = r() * w }
        }
        ctx.globalAlpha = 0.35 + f.r / 5
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!still) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro?.disconnect() }
  }, [density])
  return <canvas ref={ref} className="sl-snow" aria-hidden="true" />
}

export function Sleigh({ delay = 1.5 }: { delay?: number }) {
  const reindeer = (x: number, lift: number) => (
    <g transform={`translate(${x} ${lift})`}>
      <ellipse cx="20" cy="40" rx="16" ry="7" />
      <path d="M32 37 L39 26 L45 24 L48 27 L42 30 L37 40 Z" />
      <path d="M42 25 L40 16 M40.8 19 L36.5 15.5 M44 24 L47 15.5 M45.7 18.6 L50 15.5 M6 45 L0 51 M10 46 L8 54 M28 45 L34 51 M31 45 L38 49 M5 38 L1 35" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  )
  return (
    <svg className="sl-sleigh" viewBox="-40 0 280 72" style={{ ['--sd' as string]: `${delay}s` }} aria-hidden="true">
      <g className="trail">
        {[-36, -26, -16, -6].map((x, i) => <circle key={x} cx={x} cy={58 + i * -2} r={1 + i * 0.5} opacity={0.3 + i * 0.18} />)}
      </g>
      <g fill="currentColor">
        <circle cx="38" cy="20" r="6" />
        <path d="M30 34 Q30 24 38 25 Q46 26 46 34 Z" />
        <path d="M14 34 Q8 22 20 20 Q28 22 26 34 Z" />
        <path d="M8 50 Q8 34 22 34 L58 34 L64 26 L68 26 L64 44 Q62 54 48 54 L16 54 Z" />
        <path d="M2 60 L60 60 Q70 60 70 52" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M66 36 L118 42 M66 36 L174 40" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
        {reindeer(110, 2)}
        {reindeer(166, -2)}
      </g>
    </svg>
  )
}

function Hills() {
  const trees = [[60, 168, 1], [110, 160, 0.8], [520, 158, 0.9], [560, 164, 1.1], [905, 150, 0.85], [950, 156, 1], [1130, 160, 0.9]]
  return (
    <svg className="sl-hills" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="far" d="M0 175 Q 200 112 420 152 T 820 142 T 1200 150 V300 H0Z" />
      {trees.map(([x, y, s]) => (
        <path key={x} className="tree" d={`M${x} ${y - 46 * s} L${x + 15 * s} ${y - 14 * s} L${x + 8 * s} ${y - 14 * s} L${x + 19 * s} ${y + 4} L${x - 19 * s} ${y + 4} L${x - 8 * s} ${y - 14 * s} L${x - 15 * s} ${y - 14 * s} Z`} />
      ))}
      <path className="near" d="M0 228 Q 300 176 600 214 T 1200 204 V300 H0Z" />
      <g>
        <circle className="smoke" cx="262" cy="148" r="5" /><circle className="smoke" cx="268" cy="134" r="7" /><circle className="smoke" cx="276" cy="118" r="9" />
        <rect className="house" x="216" y="176" width="70" height="44" rx="2" />
        <path className="roof" d="M206 180 L251 146 L296 180 Z" />
        <rect className="house" x="258" y="150" width="10" height="20" />
        <rect className="win" x="228" y="188" width="14" height="14" rx="2" />
        <rect className="win" x="258" y="188" width="14" height="14" rx="2" />
        <rect className="house" x="356" y="186" width="54" height="34" rx="2" />
        <path className="roof" d="M348 190 L383 162 L418 190 Z" />
        <rect className="win" x="377" y="196" width="12" height="12" rx="2" />
        <circle className="smoke" cx="636" cy="166" r="5" /><circle className="smoke" cx="642" cy="152" r="7" /><circle className="smoke" cx="650" cy="136" r="9" />
        <rect className="house" x="566" y="204" width="84" height="46" rx="2" />
        <path className="roof" d="M554 208 L608 168 L662 208 Z" />
        <rect className="house" x="630" y="172" width="10" height="20" />
        <rect className="win" x="580" y="216" width="16" height="16" rx="2" />
        <rect className="win" x="620" y="216" width="16" height="16" rx="2" />
        <rect className="house" x="780" y="190" width="62" height="34" rx="2" />
        <path className="roof" d="M770 194 L811 164 L852 194 Z" />
        <rect className="win" x="792" y="200" width="12" height="12" rx="2" />
        <rect className="win" x="818" y="200" width="12" height="12" rx="2" />
      </g>
      <path className="tree" d="M1010 112 L1036 158 L1024 158 L1046 194 L1030 194 L1056 232 L964 232 L990 194 L974 194 L996 158 L984 158 Z" />
      <path className="win" d="M1010 98 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1Z" />
    </svg>
  )
}

/** The snowy night behind every scene. */
export function Sky({ sleigh = false, snow = 1 }: { sleigh?: boolean; snow?: number }) {
  return (
    <div className="sl-sky" aria-hidden="true">
      {STARS.map((s, i) => (
        <span key={i} className="sl-star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, ['--tw' as string]: `${s.tw}s`, ['--td' as string]: `${s.td}s` }} />
      ))}
      <div className="sl-moon" />
      {sleigh && <Sleigh />}
      <Hills />
      <Snow density={snow} />
    </div>
  )
}

/** A sealed envelope from (or to) the North Pole. `className="flap"` lets the reply open it. */
export function Envelope({ seal = 'N' }: { seal?: string }) {
  return (
    <svg viewBox="0 0 300 200" aria-hidden="true">
      <rect x="2" y="2" width="296" height="196" rx="8" style={{ fill: 'var(--xmas-paper-edge)' }} />
      <path d="M2 198 L150 104 L298 198" fill="none" style={{ stroke: 'var(--xmas-rule)' }} strokeWidth="3" />
      <g style={{ fill: 'var(--xmas-red)' }}>
        <rect x="244" y="18" width="38" height="46" rx="3" />
      </g>
      <rect x="249" y="23" width="28" height="36" rx="2" style={{ fill: 'var(--xmas-paper)' }} />
      <path d="M263 30 l4 9 -4 3 -4 -3Z M255 48 h16" style={{ fill: 'var(--xmas-green)', stroke: 'var(--xmas-green)' }} strokeWidth="2" />
      <path className="flap" d="M2 6 Q2 2 8 2 L292 2 Q298 2 298 6 L150 118 Z" style={{ fill: 'var(--xmas-paper)', stroke: 'var(--xmas-rule)' }} strokeWidth="2" />
      <g className="seal">
        <circle cx="150" cy="116" r="24" style={{ fill: 'var(--xmas-red)' }} />
        <circle cx="150" cy="116" r="17" fill="none" style={{ stroke: 'var(--xmas-light)' }} strokeOpacity="0.45" strokeWidth="2" />
        <text x="150" y="124" textAnchor="middle" style={{ fill: 'var(--xmas-light)', font: '800 22px Fraunces, Georgia, serif' }}>{seal}</text>
      </g>
    </svg>
  )
}

/** Classic Father Christmas: red hat, white beard, rosy cheeks. */
export function SantaFace({ className = 'sl-santa' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M20 44 Q30 8 66 10 Q86 12 90 30 L84 44 Z" style={{ fill: 'var(--xmas-red)' }} />
      <circle cx="90" cy="32" r="8" style={{ fill: 'var(--xmas-snow)' }} />
      <ellipse cx="50" cy="58" rx="24" ry="19" style={{ fill: 'var(--xmas-skin)' }} />
      <path d="M22 58 Q20 92 50 98 Q80 92 78 58 Q72 74 62 72 Q50 80 38 72 Q28 74 22 58Z" style={{ fill: 'var(--xmas-snow)', stroke: 'var(--xmas-rule)' }} strokeWidth="1.5" />
      <rect x="16" y="38" width="70" height="14" rx="7" style={{ fill: 'var(--xmas-snow)', stroke: 'var(--xmas-rule)' }} strokeWidth="1.5" />
      <circle cx="40" cy="58" r="3" style={{ fill: 'var(--xmas-ink)' }} />
      <circle cx="60" cy="58" r="3" style={{ fill: 'var(--xmas-ink)' }} />
      <circle cx="33" cy="66" r="5" style={{ fill: 'var(--xmas-red)' }} opacity="0.35" />
      <circle cx="67" cy="66" r="5" style={{ fill: 'var(--xmas-red)' }} opacity="0.35" />
      <path d="M50 70 Q40 64 32 72 Q42 76 50 72 Q58 76 68 72 Q60 64 50 70Z" style={{ fill: 'var(--xmas-snow)', stroke: 'var(--xmas-rule)' }} strokeWidth="1.2" />
      <circle cx="50" cy="66" r="4" style={{ fill: 'var(--xmas-red)' }} opacity="0.75" />
    </svg>
  )
}

/** The face beside the goodness slider: cheeky at 0, beaming with a halo at 100. */
export function GoodFace({ value }: { value: number }) {
  const k = value / 100
  const curve = -6 + k * 18
  return (
    <svg className="sl-face" viewBox="0 0 60 60" aria-hidden="true">
      {k >= 0.9 && <ellipse cx="30" cy="6" rx="15" ry="4" fill="none" style={{ stroke: 'var(--xmas-gold)' }} strokeWidth="3" />}
      <circle cx="30" cy="33" r="22" style={{ fill: 'var(--xmas-gold)' }} />
      {k < 0.25 ? (
        <path d="M17 24 L25 27 M43 24 L35 27" style={{ stroke: 'var(--xmas-ink)' }} strokeWidth="2.5" strokeLinecap="round" />
      ) : null}
      <circle cx="22" cy="31" r="3" style={{ fill: 'var(--xmas-ink)' }} />
      <circle cx="38" cy="31" r="3" style={{ fill: 'var(--xmas-ink)' }} />
      {k >= 0.55 && <><circle cx="16" cy="38" r="3.5" style={{ fill: 'var(--xmas-red)' }} opacity="0.4" /><circle cx="44" cy="38" r="3.5" style={{ fill: 'var(--xmas-red)' }} opacity="0.4" /></>}
      <path d={`M19 ${42 - curve / 3} Q30 ${42 + curve} 41 ${42 - curve / 3}`} fill="none" style={{ stroke: 'var(--xmas-ink)' }} strokeWidth="3" strokeLinecap="round" />
      {k < 0.25 && <path d="M30 45 q3 6 6 0" style={{ fill: 'var(--xmas-red)' }} />}
    </svg>
  )
}

export function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z" /></svg>
  )
}

export const Icon = {
  back: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>,
  send: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>,
  letter: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>,
  replay: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>,
  copy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>,
  video: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" /></svg>,
  soundOn: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>,
  soundOff: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M22 9l-6 6M16 9l6 6" /></svg>,
  x: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" /></svg>,
}
