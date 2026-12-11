import * as React from 'react'
import { LAND, SEAS } from './land'
import type { Guess } from './game'

/*
 * The world as one inline SVG, in an equirectangular projection: x is longitude, y is latitude,
 * one map unit per degree. Nothing is fetched. On a phone the map pans (drag), zooms (buttons, + and -)
 * and takes a pin (tap, or the arrow keys); on the big screen it shows the pins, the true spot and a
 * line from each pin to it.
 */

const TOP = 84
const BOTTOM = -58
const W = 360
const H = TOP - BOTTOM
const MAX_ZOOM = 8

const toX = (lon: number) => lon + 180
const toY = (lat: number) => TOP - lat
const shape = (corners: string) =>
  'M' +
  corners
    .split(' ')
    .map((c) => {
      const [lon, lat] = c.split(',').map(Number)
      return `${toX(lon)} ${toY(lat)}`
    })
    .join('L') +
  'Z'
const LAND_PATH = LAND.map(shape).join('')
const SEA_PATH = SEAS.map(shape).join('')
const GRID = [
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => `M${toX(lon)} 0V${H}`),
  ...[60, 30, -30].map((lat) => `M0 ${toY(lat)}H${W}`),
].join('')

export interface MapPin extends Guess {
  id: string
  /** A theme colour for the pin. */
  tone: string
  /** One letter on the pin's head: the player's initial. */
  letter: string
  /** Kilometres off, drawn on the line to the true spot. */
  km?: number
  /** The closest pin of the round: drawn with a ring and a crown. */
  best?: boolean
}

interface View {
  k: number
  cx: number
  cy: number
}

/** Keeps the view on the world. A frame taller than the world shows sea above and below it. */
const clampView = ({ k, cx, cy }: View, aspect: number): View => {
  const z = Math.min(MAX_ZOOM, Math.max(1, k))
  const w = W / z / 2
  const h = w / aspect
  return { k: z, cx: Math.min(W - w, Math.max(w, cx)), cy: 2 * h >= H ? H / 2 : Math.min(H - h, Math.max(h, cy)) }
}

/** The closest view that keeps every point in the frame, with room around them for the pins. */
const fitView = (points: Guess[], aspect: number): View => {
  if (points.length === 0) return clampView({ k: 1, cx: W / 2, cy: H / 2 }, aspect)
  const xs = points.map((p) => toX(p.lon))
  const ys = points.map((p) => toY(p.lat))
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const bw = Math.max(x1 - x0, 24) * 1.4
  const bh = Math.max(y1 - y0, 14) * 1.4 + 8
  const k = Math.min(6, W / bw, W / (bh * aspect))
  // A little lower than the middle: pins stand up from their points.
  return clampView({ k, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 - 2 / k }, aspect)
}

const round2 = (n: number) => Math.round(n * 100) / 100

function useWidth(ref: React.RefObject<HTMLElement | null>, fallback: number) {
  const [width, setWidth] = React.useState(fallback)
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => e.contentRect.width > 0 && setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return width
}

/** A pin with its tip on (0, 0), in screen pixels. */
function Pin({ pin, delay }: { pin: MapPin; delay: number }) {
  return (
    <g className="wm-pin" style={{ animationDelay: `${delay}s` }}>
      {pin.best && <circle cx="0" cy="-20" r="18" className="wm-best" style={{ stroke: pin.tone }} />}
      <path d="M0 0C-3-7-12-11-12-20a12 12 0 1 1 24 0C12-11 3-7 0 0Z" style={{ fill: pin.tone }} className="wm-pin-body" />
      <text x="0" y="-15.5" className="wm-pin-letter">{pin.letter}</text>
      {pin.best && <path d="M-8-41l4 5 4-7 4 7 4-5-2 10h-12z" className="wm-crown" />}
    </g>
  )
}

export function WorldMap({
  pins = [],
  truth,
  onPick,
  draft,
  draftTone,
  draftLetter = '',
  label,
  zoomIn,
  zoomOut,
  formatKm,
  fallbackWidth = 900,
  aspect = W / H,
  fit,
  pinSize = 1,
}: {
  pins?: MapPin[]
  /** The true spot: shown last, with a line from every pin to it. */
  truth?: Guess
  /** Given on a phone while placing a pin. */
  onPick?: (g: Guess) => void
  draft?: Guess | null
  draftTone?: string
  draftLetter?: string
  label: string
  zoomIn?: string
  zoomOut?: string
  formatKm?: (km: number) => string
  /** The width assumed before the map is measured (and where it never is, like a static render). */
  fallbackWidth?: number
  /** Width over height of the frame. */
  aspect?: number
  /** Points the first view frames (the whole world without them). */
  fit?: Guess[]
  /** Bigger pins for the big screen. */
  pinSize?: number
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const width = useWidth(box, fallbackWidth)
  const [view, setView] = React.useState<View>(() => fitView(fit ?? [], aspect))
  const drag = React.useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null)
  const vbW = W / view.k
  const vb = { w: vbW, h: vbW / aspect, x: view.cx - vbW / 2, y: view.cy - vbW / aspect / 2 }
  /** Map units per screen pixel: keeps pins and labels the same size at every zoom. */
  const u = vb.w / width
  const pu = u * pinSize
  const interactive = !!onPick
  const clipId = `wm-clip-${React.useId().replace(/[^a-zA-Z0-9-]/g, '')}`

  const zoom = (factor: number, at?: { x: number; y: number }) =>
    setView((v) => clampView({ k: v.k * factor, cx: at?.x ?? v.cx, cy: at?.y ?? v.cy }, aspect))
  const pick = (x: number, y: number) => {
    onPick?.({ lat: round2(Math.max(BOTTOM, Math.min(TOP, TOP - y))), lon: round2(Math.max(-180, Math.min(180, x - 180))) })
    // The first pin zooms in around it, so it is easy to fine-tune.
    if (view.k < 2) zoom(3 / view.k, { x, y })
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (!interactive) return
    svg.current?.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, view, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true
    const scale = W / d.view.k / (svg.current?.getBoundingClientRect().width || width)
    setView(clampView({ ...d.view, cx: d.view.cx - dx * scale, cy: d.view.cy - dy * scale }, aspect))
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d || d.moved || !svg.current) return
    const r = svg.current.getBoundingClientRect()
    pick(vb.x + ((e.clientX - r.left) / r.width) * vb.w, vb.y + ((e.clientY - r.top) / r.height) * vb.h)
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!interactive) return
    if (e.key === '+' || e.key === '=') return zoom(2)
    if (e.key === '-') return zoom(0.5)
    const step = 4 / view.k
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    const x = (draft ? toX(draft.lon) : view.cx) + move[0]
    const y = (draft ? toY(draft.lat) : view.cy) + move[1]
    onPick?.({ lat: round2(Math.max(BOTTOM, Math.min(TOP, TOP - y))), lon: round2(Math.max(-180, Math.min(180, x - 180))) })
    setView((v) => clampView({ ...v, cx: x, cy: y }, aspect))
  }

  const tx = truth ? toX(truth.lon) : 0
  const ty = truth ? toY(truth.lat) : 0
  const truthDelay = 0.5 + pins.length * 0.14
  /** The line from a pin to the truth, the short way round: across the date line it is two pieces. */
  const segments = (p: MapPin) => {
    const px = toX(p.lon)
    const py = toY(p.lat)
    const dx = tx - px
    if (Math.abs(dx) <= W / 2) return [[px, py, tx, ty]]
    const shift = dx > 0 ? -W : W
    return [
      [px, py, tx + shift, ty],
      [px - shift, py, tx, ty],
    ]
  }

  return (
    <div className={`wm${interactive ? ' live' : ''}`} ref={box}>
      <svg
        ref={svg}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        role={interactive ? 'application' : 'img'}
        aria-label={label}
        tabIndex={interactive ? 0 : undefined}
        style={{ aspectRatio: String(aspect) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKeyDown}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width={W} height={H} />
          </clipPath>
        </defs>
        <rect x="0" y={-H} width={W} height={3 * H} className="wm-sea" />
        <path d={GRID} className="wm-grid" strokeWidth={u} />
        <path d={`M0 ${toY(0)}H${W}`} className="wm-equator" strokeWidth={1.5 * u} strokeDasharray={`${4 * u} ${4 * u}`} />
        <path d={LAND_PATH} className="wm-land" strokeWidth={1.2 * u} />
        <path d={SEA_PATH} className="wm-sea wm-inland" strokeWidth={1.2 * u} />

        <g clipPath={`url(#${clipId})`}>
          {truth &&
            pins.map((p, i) =>
              segments(p).map(([x1, y1, x2, y2], j) => (
                <line
                  key={`${p.id}.${j}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  pathLength={1}
                  className={`wm-line${p.best ? ' best' : ''}`}
                  style={{ stroke: p.tone, strokeWidth: (p.best ? 4 : 2.5) * u, animationDelay: `${truthDelay + 0.35 + i * 0.08}s` }}
                />
              )),
            )}
        </g>

        {pins.map((p, i) => (
          <g key={p.id} transform={`translate(${toX(p.lon)} ${toY(p.lat)}) scale(${pu})`}>
            <Pin pin={p} delay={i * 0.14} />
          </g>
        ))}

        {draft && (
          <g transform={`translate(${toX(draft.lon)} ${toY(draft.lat)}) scale(${pu})`}>
            <Pin pin={{ ...draft, id: 'draft', tone: draftTone ?? 'hsl(var(--primary))', letter: draftLetter }} delay={0} />
          </g>
        )}

        {truth && (
          <g transform={`translate(${tx} ${ty}) scale(${pu})`}>
            <g className="wm-truth" style={{ animationDelay: `${truthDelay}s` }}>
              <circle r="10" className="wm-truth-pulse" />
              <circle r="13" className="wm-truth-dot" />
              <path d="M0-8l2.4 5 5.4.6-4 3.7 1.1 5.4L0 4l-4.9 2.7L-3.8 1.3l-4-3.7 5.4-.6z" className="wm-truth-star" />
            </g>
          </g>
        )}

        {truth &&
          formatKm &&
          pins
            .filter((p) => {
              // Only lines long enough on screen to hold their label.
              const [x1, y1, x2, y2] = segments(p)[0]
              return p.km !== undefined && Math.hypot(x2 - x1, y2 - y1) / u > 110
            })
            .map((p, i) => {
              const [x1, y1, x2, y2] = segments(p)[0]
              const text = formatKm(p.km as number)
              const w = text.length * 7.4 + 14
              return (
                <g key={p.id} transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) scale(${u})`}>
                  <g className="wm-km" style={{ animationDelay: `${truthDelay + 0.9 + i * 0.08}s` }}>
                    <rect x={-w / 2} y="-11" width={w} height="22" rx="11" style={{ stroke: p.tone }} />
                    <text y="4.5">{text}</text>
                  </g>
                </g>
              )
            })}
      </svg>
      {interactive && (
        <div className="wm-zoom">
          <button type="button" onClick={() => zoom(2)} disabled={view.k >= MAX_ZOOM} aria-label={zoomIn} title={zoomIn}>
            +
          </button>
          <button type="button" onClick={() => zoom(0.5)} disabled={view.k <= 1} aria-label={zoomOut} title={zoomOut}>
            −
          </button>
        </div>
      )}
    </div>
  )
}
