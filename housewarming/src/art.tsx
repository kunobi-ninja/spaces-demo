import * as React from 'react'
import type { NoteColor, RoomId } from './party'

/*
 * The art: an isometric cut-away of the new flat (kitchen, hall, living room and balcony) drawn
 * from boxes and floor shapes, the front door of the landing with its key, the fridge door where
 * guests leave sticky notes, and small line icons. Every colour is an `--hw-*` variable mapped
 * once onto the Kunobi theme's tokens (`ART_CSS`), so the flat follows light and dark mode
 * (in dark mode it reads as the flat at night).
 */

export const ART_CSS = `
.hw {
  --hw-ink: hsl(var(--foreground));
  --hw-soft: hsl(var(--muted-foreground));
  --hw-paper: hsl(var(--card));
  --hw-page: hsl(var(--background));
  --hw-line: hsl(var(--border));
  --hw-shade: hsl(var(--foreground));
  --hw-accent: color-mix(in oklab, hsl(var(--chart-6)) 58%, hsl(var(--foreground)));
  --hw-on-accent: hsl(var(--card));
  --hw-accent-wash: color-mix(in oklab, hsl(var(--chart-6)) 12%, hsl(var(--card)));
  --hw-sage: color-mix(in oklab, hsl(var(--success)) 30%, hsl(var(--card)));
  --hw-sage-deep: color-mix(in oklab, hsl(var(--success)) 52%, color-mix(in oklab, hsl(var(--foreground)) 30%, hsl(var(--card))));
  --hw-leaf: color-mix(in oklab, hsl(var(--success)) 62%, color-mix(in oklab, hsl(var(--foreground)) 22%, hsl(var(--card))));
  --hw-peach: color-mix(in oklab, hsl(var(--chart-7)) 16%, color-mix(in oklab, hsl(var(--warning)) 26%, hsl(var(--card))));
  --hw-terracotta: color-mix(in oklab, hsl(var(--chart-7)) 30%, color-mix(in oklab, hsl(var(--warning)) 46%, hsl(var(--card))));
  --hw-lilac: color-mix(in oklab, hsl(var(--chart-6)) 28%, hsl(var(--card)));
  --hw-sky: color-mix(in oklab, hsl(var(--info)) 26%, hsl(var(--card)));
  --hw-butter: color-mix(in oklab, hsl(var(--warning)) 34%, hsl(var(--card)));
  --hw-mint: color-mix(in oklab, hsl(var(--success)) 20%, hsl(var(--card)));
  --hw-kraft: color-mix(in oklab, hsl(var(--warning)) 36%, color-mix(in oklab, hsl(var(--foreground)) 16%, hsl(var(--card))));
  --hw-wood: color-mix(in oklab, hsl(var(--warning)) 24%, color-mix(in oklab, hsl(var(--foreground)) 10%, hsl(var(--card))));
  --hw-wood-deep: color-mix(in oklab, hsl(var(--warning)) 34%, color-mix(in oklab, hsl(var(--foreground)) 26%, hsl(var(--card))));
  --hw-floor: color-mix(in oklab, hsl(var(--warning)) 12%, color-mix(in oklab, hsl(var(--foreground)) 5%, hsl(var(--card))));
  --hw-tile-a: color-mix(in oklab, hsl(var(--info)) 6%, hsl(var(--card)));
  --hw-tile-b: color-mix(in oklab, hsl(var(--info)) 14%, hsl(var(--card)));
  --hw-wall: color-mix(in oklab, hsl(var(--chart-7)) 6%, color-mix(in oklab, hsl(var(--warning)) 6%, hsl(var(--card))));
  --hw-wall-b: color-mix(in oklab, hsl(var(--chart-6)) 7%, hsl(var(--card)));
  --hw-slab: color-mix(in oklab, hsl(var(--foreground)) 8%, hsl(var(--card)));
  --hw-glass: color-mix(in oklab, hsl(var(--info)) 40%, hsl(var(--card)));
  --hw-fridge: color-mix(in oklab, hsl(var(--info)) 12%, hsl(var(--card)));
  --hw-bulb: color-mix(in oklab, hsl(var(--warning)) 70%, hsl(var(--card)));
  --hw-glow: hsl(var(--warning));
  --hw-dark: color-mix(in oklab, hsl(var(--foreground)) 70%, hsl(var(--card)));
  --hw-note-peach: var(--hw-peach);
  --hw-note-mint: var(--hw-mint);
  --hw-note-lilac: var(--hw-lilac);
  --hw-note-sky: var(--hw-sky);
  --hw-note-butter: var(--hw-butter);
  --hw-display: 'Bricolage Grotesque', 'Avenir Next', system-ui, sans-serif;
  --hw-text: 'Manrope', 'Avenir Next', system-ui, sans-serif;
  --hw-ease: cubic-bezier(.22, 1, .36, 1);
  --hw-shadow: 0 24px 48px -28px color-mix(in oklab, hsl(var(--foreground)) 45%, transparent);
}
.dark .hw {
  --hw-shade: hsl(var(--background));
  --hw-accent: color-mix(in oklab, hsl(var(--chart-6)) 55%, hsl(var(--foreground)));
  --hw-on-accent: hsl(var(--background));
  --hw-accent-wash: color-mix(in oklab, hsl(var(--chart-6)) 16%, hsl(var(--card)));
  --hw-sage: color-mix(in oklab, hsl(var(--success)) 34%, hsl(var(--card)));
  --hw-leaf: color-mix(in oklab, hsl(var(--success)) 55%, hsl(var(--card)));
  --hw-sage-deep: color-mix(in oklab, hsl(var(--success)) 45%, hsl(var(--card)));
  --hw-peach: color-mix(in oklab, hsl(var(--chart-7)) 24%, color-mix(in oklab, hsl(var(--warning)) 22%, hsl(var(--card))));
  --hw-lilac: color-mix(in oklab, hsl(var(--chart-6)) 34%, hsl(var(--card)));
  --hw-sky: color-mix(in oklab, hsl(var(--info)) 32%, hsl(var(--card)));
  --hw-butter: color-mix(in oklab, hsl(var(--warning)) 34%, hsl(var(--card)));
  --hw-mint: color-mix(in oklab, hsl(var(--success)) 26%, hsl(var(--card)));
  --hw-floor: color-mix(in oklab, hsl(var(--warning)) 12%, color-mix(in oklab, hsl(var(--foreground)) 12%, hsl(var(--card))));
  --hw-wall: color-mix(in oklab, hsl(var(--chart-6)) 10%, color-mix(in oklab, hsl(var(--foreground)) 10%, hsl(var(--card))));
  --hw-wall-b: color-mix(in oklab, hsl(var(--chart-6)) 14%, color-mix(in oklab, hsl(var(--foreground)) 6%, hsl(var(--card))));
  --hw-tile-a: color-mix(in oklab, hsl(var(--info)) 10%, color-mix(in oklab, hsl(var(--foreground)) 10%, hsl(var(--card))));
  --hw-tile-b: color-mix(in oklab, hsl(var(--info)) 18%, color-mix(in oklab, hsl(var(--foreground)) 6%, hsl(var(--card))));
  --hw-slab: color-mix(in oklab, hsl(var(--foreground)) 16%, hsl(var(--card)));
  --hw-fridge: color-mix(in oklab, hsl(var(--info)) 16%, color-mix(in oklab, hsl(var(--foreground)) 16%, hsl(var(--card))));
  --hw-dark: color-mix(in oklab, hsl(var(--background)) 70%, hsl(var(--card)));
  --hw-shadow: 0 24px 48px -28px hsl(var(--background));
}
.hw-iso { display: block; width: 100%; height: auto; overflow: visible; }
.hw-live .hw-iso .hw-drop { animation: hw-drop .7s var(--hw-ease) both; animation-delay: var(--d, 0s); }
.hw-iso .hw-twinkle { animation: hw-twinkle 2.4s ease-in-out infinite; animation-delay: var(--d, 0s); }
.hw-iso .hw-bob { animation: hw-bob 4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; animation-delay: var(--d, 0s); }
.hw-iso .hw-sway { animation: hw-sway 5s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.hw-iso .hw-room-hit { fill: transparent; cursor: pointer; }
.hw-iso .hw-room-on { fill: var(--hw-accent); fill-opacity: .14; stroke: var(--hw-accent); stroke-width: 1.4; stroke-dasharray: 5 4; animation: hw-march 1.2s linear infinite; pointer-events: none; }
.hw-iso .hw-pin { cursor: pointer; outline: none; }
.hw-iso .hw-pin-dot { fill: var(--hw-paper); stroke: var(--hw-accent); stroke-width: 2; transition: fill .25s, transform .3s var(--hw-ease); transform-box: fill-box; transform-origin: center; }
.hw-iso .hw-pin-icon { color: var(--hw-accent); transition: color .25s; }
.hw-iso .hw-pin.is-on .hw-pin-dot { fill: var(--hw-accent); transform: scale(1.12); }
.hw-iso .hw-pin.is-on .hw-pin-icon { color: var(--hw-on-accent); }
.hw-iso .hw-pin:focus-visible .hw-pin-dot { stroke-width: 3.5; }
.hw-iso .hw-pin-ring { fill: none; stroke: var(--hw-accent); stroke-width: 1.5; opacity: 0; transform-box: fill-box; transform-origin: center; animation: hw-ring 2.4s ease-out infinite; animation-delay: var(--d, 0s); }
.hw-iso .hw-pin.is-on .hw-pin-ring { animation: none; }
.hw-iso .hw-pin-label { font: 700 9.5px var(--hw-text); fill: var(--hw-ink); paint-order: stroke; stroke: var(--hw-paper); stroke-width: 3.5px; stroke-linejoin: round; letter-spacing: .02em; }
.hw-still .hw-drop, .hw-still .hw-twinkle, .hw-still .hw-bob, .hw-still .hw-sway, .hw-still .hw-pin-ring, .hw-still .hw-room-on { animation: none !important; }
@keyframes hw-drop { from { transform: translateY(-14px); } to { transform: none; } }
@keyframes hw-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
@keyframes hw-bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-4px) rotate(2deg); } }
@keyframes hw-sway { 0%, 100% { transform: rotate(-1.5deg); } 50% { transform: rotate(1.5deg); } }
@keyframes hw-ring { 0% { opacity: .7; transform: scale(1); } 80%, 100% { opacity: 0; transform: scale(2); } }
@keyframes hw-march { to { stroke-dashoffset: -18; } }
`

/* Isometric projection: x runs to the lower right, y to the lower left, z up. One unit is `U` px. */
const U = 20
const CX = 0.866 * U
const CY = 0.5 * U
type P3 = [number, number, number?]
export const iso = (x: number, y: number, z = 0): [number, number] => [(x - y) * CX, (x + y) * CY - z * U]
const pts = (list: P3[]) => list.map(([x, y, z]) => iso(x, y, z ?? 0).map((n) => n.toFixed(1)).join(',')).join(' ')
/** `c` darkened toward the theme's shade colour by `k` percent. */
const shade = (c: string, k: number) => (k ? `color-mix(in oklab, ${c} ${100 - k}%, var(--hw-shade))` : c)

/** A box from (x, y, z) of size w × d × h: its top and the two faces that look at the viewer. */
function Box({ x, y, z = 0, w, d, h, c, top, shadow, edge = true }: { x: number; y: number; z?: number; w: number; d: number; h: number; c: string; top?: string; shadow?: boolean; edge?: boolean }) {
  const stroke = edge ? shade(c, 28) : 'none'
  return (
    <g>
      {shadow && <polygon points={pts([[x + 0.15, y + 0.1, z], [x + w + 0.35, y + 0.1, z], [x + w + 0.35, y + d + 0.35, z], [x + 0.15, y + d + 0.35, z]])} fill="var(--hw-shade)" opacity=".08" />}
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} style={{ fill: shade(c, 9), stroke }} strokeWidth=".5" strokeLinejoin="round" />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} style={{ fill: shade(c, 20), stroke }} strokeWidth=".5" strokeLinejoin="round" />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} style={{ fill: top ?? c, stroke }} strokeWidth=".5" strokeLinejoin="round" />
    </g>
  )
}

/** A flat shape on the floor (or at height `z`). */
const Floor = ({ p, z = 0, fill, ...rest }: { p: [number, number][]; z?: number; fill: string } & React.SVGProps<SVGPolygonElement>) => <polygon points={pts(p.map(([x, y]) => [x, y, z]))} style={{ fill }} {...rest} />
/** A rectangle on the back wall (the plane y = `y`) or the left wall (x = `x`). */
const OnBack = ({ y = 0, x0, x1, z0, z1, fill, ...rest }: { y?: number; x0: number; x1: number; z0: number; z1: number; fill: string } & React.SVGProps<SVGPolygonElement>) => <polygon points={pts([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]])} style={{ fill }} {...rest} />
const OnLeft = ({ x = 0, y0, y1, z0, z1, fill, ...rest }: { x?: number; y0: number; y1: number; z0: number; z1: number; fill: string } & React.SVGProps<SVGPolygonElement>) => <polygon points={pts([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]])} style={{ fill }} {...rest} />

/** A potted plant: a pot and a few leaves. */
function Plant({ x, y, size = 1, pot = 'var(--hw-terracotta)', tall = false }: { x: number; y: number; size?: number; pot?: string; tall?: boolean }) {
  const s = size
  const [cx, cy] = iso(x + 0.35 * s, y + 0.35 * s, 0.6 * s)
  const leaves = tall
    ? [[-5, -22, 6, 16, -12], [5, -26, 6, 18, 14], [0, -34, 5, 16, 0], [-8, -12, 6, 12, -38], [8, -14, 6, 12, 38]]
    : [[-7, -9, 7, 11, -40], [7, -10, 7, 11, 40], [0, -15, 6, 12, 0], [-3, -6, 6, 9, -70], [4, -6, 6, 9, 70]]
  return (
    <g>
      <Box x={x} y={y} w={0.7 * s} d={0.7 * s} h={0.6 * s} c={pot} shadow />
      <g className="hw-sway">
        {leaves.map(([dx, dy, rx, ry, rot], i) => (
          <ellipse key={i} cx={cx + dx * s} cy={cy + dy * s} rx={rx * s} ry={ry * s} transform={`rotate(${rot} ${cx + dx * s} ${cy + dy * s})`} style={{ fill: i % 2 ? 'var(--hw-leaf)' : 'var(--hw-sage-deep)' }} />
        ))}
      </g>
    </g>
  )
}

/** A string of little lights from `a` to `b`, sagging in the middle. */
function Lights({ a, b, sag = 8, n = 9, still }: { a: P3; b: P3; sag?: number; n?: number; still?: boolean }) {
  const [x0, y0] = iso(a[0], a[1], a[2])
  const [x1, y1] = iso(b[0], b[1], b[2])
  const mx = (x0 + x1) / 2
  const my = (y0 + y1) / 2 + sag * 2
  const at = (t: number) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1]
  return (
    <g>
      <path d={`M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}`} fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth=".6" opacity=".6" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = at((i + 0.5) / n)
        return (
          <g key={i} className={still ? '' : 'hw-twinkle'} style={{ '--d': `${(i % 4) * 0.5}s` } as React.CSSProperties}>
            <circle cx={x} cy={y + 2} r="4.5" fill="var(--hw-glow)" opacity=".22" />
            <circle cx={x} cy={y + 2} r="1.9" style={{ fill: 'var(--hw-bulb)' }} />
          </g>
        )
      })}
    </g>
  )
}

/** A balloon on a string. */
const Balloon = ({ x, y, fill, d }: { x: number; y: number; fill: string; d: number }) => (
  <g className="hw-bob" style={{ '--d': `${d}s` } as React.CSSProperties}>
    <path d={`M${x} ${y + 11} q 3 10 -1 20 q -3 10 1 18`} fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth=".6" opacity=".5" />
    <ellipse cx={x} cy={y} rx="8" ry="10" style={{ fill }} />
    <ellipse cx={x - 3} cy={y - 4} rx="2" ry="3" fill="var(--hw-paper)" opacity=".55" />
    <path d={`M${x - 1.6} ${y + 10} h3.2 l-1.6 2.4 Z`} style={{ fill }} />
  </g>
)

export const ROOM_FLOORS: Record<RoomId, [number, number][]> = {
  kitchen: [[0, 0], [4.9, 0], [4.9, 4.9], [0, 4.9]],
  door: [[0, 5.1], [4.9, 5.1], [4.9, 10], [0, 10]],
  living: [[5.1, 0], [12, 0], [12, 6.9], [5.1, 6.9]],
  balcony: [[5.1, 7.1], [12, 7.1], [12, 10], [5.1, 10]],
}
const PINS: Record<RoomId, P3> = { door: [0.4, 7.8, 3.1], kitchen: [2.6, 2.4, 3.2], living: [8.6, 3.6, 3.2], balcony: [8.4, 8.6, 2.4] }

export interface FlatProps {
  selected?: RoomId | null
  onPick?: (room: RoomId) => void
  labels?: Record<RoomId, string>
  /** Sticky notes on the fridge door, by colour. */
  notes?: NoteColor[]
  still?: boolean
  className?: string
}

/** The isometric cut-away of the flat. With `onPick`, each room (and its pin) is a button. */
export function Flat({ selected, onPick, labels, notes = ['peach', 'mint', 'butter'], still, className = '' }: FlatProps) {
  const drop = (i: number) => (still ? undefined : ({ '--d': `${0.15 + i * 0.06}s` } as React.CSSProperties))
  const dropClass = still ? '' : 'hw-drop'
  const planks = (x0: number, x1: number, y0: number, y1: number, step: number) =>
    Array.from({ length: Math.floor((y1 - y0) / step) - 0 }, (_, i) => y0 + (i + 1) * step).filter((y) => y < y1).map((y) => <polyline key={`${x0}-${y}`} points={pts([[x0, y, 0], [x1, y, 0]])} fill="none" style={{ stroke: 'var(--hw-wood-deep)' }} strokeWidth=".4" opacity=".35" />)
  const stickies: [number, number, number, number][] = [[1.15, 1.45, 1.6, 1.95], [1.55, 1.85, 1.78, 2.1], [1.2, 1.5, 1.08, 1.4], [1.6, 1.9, 1.22, 1.52], [1.3, 1.6, 0.55, 0.85]]
  return (
    <svg className={`hw-iso ${still ? 'hw-still' : ''} ${className}`} viewBox="-188 -96 410 334" role={onPick ? 'group' : 'img'} aria-hidden={onPick ? undefined : true}>
      <defs>
        <radialGradient id="hw-ground" cx="50%" cy="50%" r="50%"><stop offset=".55" stopColor="var(--hw-shade)" stopOpacity=".16" /><stop offset="1" stopColor="var(--hw-shade)" stopOpacity="0" /></radialGradient>
        <radialGradient id="hw-lamp" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="var(--hw-glow)" stopOpacity=".55" /><stop offset="1" stopColor="var(--hw-glow)" stopOpacity="0" /></radialGradient>
      </defs>

      {/* Ground shadow and the slab */}
      <ellipse cx={iso(6, 5)[0]} cy={iso(12, 10)[1] - 70} rx="215" ry="80" fill="url(#hw-ground)" />
      <Box x={0} y={0} z={-0.55} w={12} d={10} h={0.55} c="var(--hw-slab)" edge={false} />

      {/* Floors */}
      {Array.from({ length: 25 }, (_, i) => {
        const tx = i % 5
        const ty = Math.floor(i / 5)
        return <Floor key={i} p={[[tx * 0.98, ty * 0.98], [(tx + 1) * 0.98, ty * 0.98], [(tx + 1) * 0.98, (ty + 1) * 0.98], [tx * 0.98, (ty + 1) * 0.98]]} fill={(tx + ty) % 2 ? 'var(--hw-tile-b)' : 'var(--hw-tile-a)'} />
      })}
      <Floor p={ROOM_FLOORS.door.map(([x, y]) => [x === 4.9 ? 5 : x, y === 5.1 ? 4.9 : y])} fill="var(--hw-floor)" />
      <Floor p={[[4.9, 0], [12, 0], [12, 7], [4.9, 7]]} fill="var(--hw-floor)" />
      {planks(4.9, 12, 0, 7, 0.7)}
      {planks(0, 4.9, 4.9, 10, 0.7)}
      <Floor p={[[5, 7], [12, 7], [12, 10], [5, 10]]} fill="var(--hw-wood)" />
      {Array.from({ length: 13 }, (_, i) => <polyline key={i} points={pts([[5 + (i + 1) * 0.5, 7, 0], [5 + (i + 1) * 0.5, 10, 0]])} fill="none" style={{ stroke: 'var(--hw-wood-deep)' }} strokeWidth=".5" opacity=".45" />)}
      {/* Rug and doormat */}
      <Floor p={[[6.2, 2.1], [11.4, 2.1], [11.4, 5.9], [6.2, 5.9]]} fill="var(--hw-lilac)" />
      <Floor p={[[6.5, 2.4], [11.1, 2.4], [11.1, 5.6], [6.5, 5.6]]} fill="none" style={{ fill: 'none', stroke: 'var(--hw-paper)' }} strokeWidth="1" strokeDasharray="3 3" opacity=".8" />
      <Floor p={[[0.15, 7.05], [1.05, 7.05], [1.05, 8.35], [0.15, 8.35]]} fill="var(--hw-kraft)" />

      {/* Walls: back (y = 0) then left (x = 0) */}
      <Box x={-0.3} y={-0.3} w={12.3} d={0.3} h={3} c="var(--hw-wall)" />
      <Box x={-0.3} y={0} w={0.3} d={10} h={3} c="var(--hw-wall-b)" />
      {/* Windows */}
      <OnBack x0={1.3} x1={3.7} z0={1.45} z1={2.6} fill="var(--hw-sky)" />
      <polyline points={pts([[2.5, 0, 1.45], [2.5, 0, 2.6]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="1.4" />
      <OnBack x0={7.1} x1={10.5} z0={1.25} z1={2.65} fill="var(--hw-sky)" />
      <polyline points={pts([[8.8, 0, 1.25], [8.8, 0, 2.65]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="1.4" />
      <polyline points={pts([[7.1, 0, 1.95], [10.5, 0, 1.95]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="1" />
      {/* Bunting over the living room */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = 5.6 + i * 0.68
        const sag = Math.sin((i / 8) * Math.PI) * 0.18
        const z = 2.88 - sag
        const colors = ['var(--hw-peach)', 'var(--hw-mint)', 'var(--hw-lilac)', 'var(--hw-butter)', 'var(--hw-sky)']
        return <polygon key={i} points={pts([[x, 0, z], [x + 0.5, 0, z], [x + 0.25, 0, z - 0.42]])} style={{ fill: colors[i % colors.length] }} />
      })}
      {/* The front door, coat hooks and a round mirror on the left wall */}
      <OnLeft y0={6.95} y1={8.45} z0={0} z1={2.25} fill="var(--hw-sage-deep)" />
      <OnLeft y0={7.1} y1={8.3} z0={1.25} z1={2.1} fill="var(--hw-sage)" opacity=".6" />
      <circle cx={iso(0, 8.15, 1.05)[0]} cy={iso(0, 8.15, 1.05)[1]} r="1.8" style={{ fill: 'var(--hw-butter)' }} />
      {[5.6, 6.0, 6.4].map((y) => <circle key={y} cx={iso(0, y, 1.85)[0]} cy={iso(0, y, 1.85)[1]} r="1.4" style={{ fill: 'var(--hw-dark)' }} />)}
      <path d={`M${iso(0, 5.95, 1.85)[0]} ${iso(0, 5.95, 1.85)[1]} l -4 4 l 0 16 l 9 5 l 0 -16 Z`} style={{ fill: 'var(--hw-peach)' }} />
      <OnLeft y0={2.9} y1={4.5} z0={1.8} z1={1.9} fill="var(--hw-wood-deep)" />
      {[3.1, 3.5, 3.9, 4.2].map((y, i) => <OnLeft key={y} x={0.02} y0={y} y1={y + 0.25} z0={1.9} z1={2.15 + (i % 2) * 0.1} fill={['var(--hw-butter)', 'var(--hw-mint)', 'var(--hw-peach)', 'var(--hw-sky)'][i]} />)}

      {/* Kitchen */}
      <g className={dropClass} style={drop(0)}>
        <Box x={0} y={0} w={4.8} d={0.9} h={1} c="var(--hw-sage)" shadow />
        <Box x={0} y={0} z={1} w={4.85} d={0.95} h={0.12} c="var(--hw-paper)" />
        {[1.2, 2.4, 3.6].map((x) => <polyline key={x} points={pts([[x, 0.95, 0.08], [x, 0.95, 0.92]])} fill="none" style={{ stroke: 'var(--hw-sage-deep)' }} strokeWidth=".6" />)}
        <Floor p={[[2.6, 0.15], [3.6, 0.15], [3.6, 0.75], [2.6, 0.75]]} z={1.13} fill="var(--hw-tile-b)" />
        <Box x={1} y={0.2} z={1.12} w={0.45} d={0.45} h={0.35} c="var(--hw-peach)" />
      </g>
      <g className={dropClass} style={drop(1)}>
        <Box x={0} y={1.0} w={1.0} d={1.05} h={2.5} c="var(--hw-fridge)" shadow />
        <polyline points={pts([[1, 1.0, 1.75], [1, 2.05, 1.75]])} fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth=".5" opacity=".4" />
        <polyline points={pts([[1, 1.92, 1.95], [1, 1.92, 2.3]])} fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth="1.2" strokeLinecap="round" />
        <polyline points={pts([[1, 1.92, 0.95], [1, 1.92, 1.5]])} fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth="1.2" strokeLinecap="round" />
        {notes.slice(0, stickies.length).map((color, i) => {
          const [y0, y1, z0, z1] = stickies[i]
          return <polygon key={i} points={pts([[1.01, y0, z0], [1.01, y1, z0], [1.01, y1, z1], [1.01, y0, z1]])} style={{ fill: `var(--hw-note-${color})` }} />
        })}
      </g>
      <g className={dropClass} style={drop(2)}>
        {[[2.05, 2.25], [3.85, 2.25], [2.05, 3.5], [3.85, 3.5]].map(([x, y]) => <Box key={`${x}${y}`} x={x} y={y} w={0.1} d={0.1} h={0.8} c="var(--hw-wood-deep)" edge={false} />)}
        <Box x={2} y={2.2} z={0.8} w={2} d={1.45} h={0.1} c="var(--hw-wood)" shadow />
        <ellipse cx={iso(2.65, 2.75, 0.9)[0]} cy={iso(2.65, 2.75, 0.9)[1]} rx="10" ry="5.6" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-kraft)' }} strokeWidth="1.2" />
        {[[-3, -1], [3, 0], [0, 2], [-1, -2.5]].map(([dx, dy], i) => <circle key={i} cx={iso(2.65, 2.75, 0.9)[0] + dx} cy={iso(2.65, 2.75, 0.9)[1] + dy} r="1.2" style={{ fill: 'var(--hw-terracotta)' }} />)}
        <Box x={3.4} y={2.5} z={0.9} w={0.18} d={0.18} h={0.55} c="var(--hw-sage-deep)" />
        <Box x={3.45} y={2.55} z={1.45} w={0.08} d={0.08} h={0.2} c="var(--hw-sage-deep)" />
        <Box x={3.2} y={3.1} z={0.9} w={0.14} d={0.14} h={0.25} c="var(--hw-glass)" />
        <Box x={2.6} y={3.25} z={0.9} w={0.14} d={0.14} h={0.25} c="var(--hw-glass)" />
        <Box x={2.3} y={3.95} w={0.55} d={0.55} h={0.6} c="var(--hw-lilac)" shadow />
        <Box x={3.2} y={3.95} w={0.55} d={0.55} h={0.6} c="var(--hw-peach)" shadow />
      </g>
      {/* Low walls between the rooms */}
      <Box x={4.9} y={0} w={0.2} d={2.4} h={1.1} c="var(--hw-wall)" />
      <Box x={0} y={4.9} w={3.3} d={0.2} h={1.1} c="var(--hw-wall-b)" />

      {/* Living room */}
      <g className={dropClass} style={drop(3)}>
        <Box x={5.3} y={0} w={1.3} d={0.55} h={2.3} c="var(--hw-wood)" shadow />
        {[0.75, 1.5].map((z) => <polyline key={z} points={pts([[5.3, 0.56, z], [6.6, 0.56, z]])} fill="none" style={{ stroke: 'var(--hw-wood-deep)' }} strokeWidth=".8" />)}
        {[[5.4, 0.1, 'var(--hw-peach)'], [5.55, 0.1, 'var(--hw-sky)'], [5.72, 0.12, 'var(--hw-butter)'], [6.0, 0.08, 'var(--hw-lilac)'], [5.45, 0.8, 'var(--hw-mint)'], [5.65, 0.8, 'var(--hw-peach)'], [6.1, 0.8, 'var(--hw-sky)'], [5.5, 1.55, 'var(--hw-lilac)'], [5.9, 1.55, 'var(--hw-butter)']].map(([x, z, c], i) => (
          <OnBack key={i} y={0.57} x0={x as number} x1={(x as number) + 0.14} z0={z as number} z1={(z as number) + 0.55} fill={c as string} />
        ))}
        <Plant x={5.6} y={0.05} size={0.55} pot="var(--hw-paper)" />
      </g>
      <g className={dropClass} style={drop(4)}>
        <Box x={6.9} y={0.15} w={3.8} d={1.3} h={0.55} c="var(--hw-sky)" shadow />
        <Box x={6.9} y={0.15} z={0.55} w={3.8} d={0.42} h={0.7} c="var(--hw-sky)" />
        <Box x={7.5} y={0.6} z={0.55} w={0.85} d={0.25} h={0.5} c="var(--hw-peach)" />
        <Box x={9.2} y={0.6} z={0.55} w={0.85} d={0.25} h={0.5} c="var(--hw-butter)" />
        <Box x={6.9} y={0.15} w={0.35} d={1.3} h={0.95} c="var(--hw-sky)" />
        <Box x={10.35} y={0.15} w={0.35} d={1.3} h={0.95} c="var(--hw-sky)" />
      </g>
      <g className={dropClass} style={drop(5)}>
        <ellipse cx={iso(11.4, 0.8, 2.25)[0]} cy={iso(11.4, 0.8, 2.25)[1]} rx="34" ry="30" fill="url(#hw-lamp)" />
        <Box x={11.36} y={0.76} w={0.08} d={0.08} h={2.0} c="var(--hw-dark)" edge={false} />
        <Box x={11.05} y={0.45} z={2.0} w={0.7} d={0.7} h={0.5} c="var(--hw-butter)" />
        <Box x={10.9} y={3.1} w={0.55} d={0.55} h={1.0} c="var(--hw-dark)" shadow />
        <circle cx={iso(11.45, 3.38, 0.7)[0]} cy={iso(11.45, 3.38, 0.7)[1]} r="3" style={{ fill: 'var(--hw-slab)' }} />
      </g>
      <g className={dropClass} style={drop(6)}>
        <Box x={7.7} y={2.8} w={2.1} d={1.1} h={0.45} c="var(--hw-wood)" shadow />
        <Box x={8.0} y={3.0} z={0.45} w={0.2} d={0.2} h={0.22} c="var(--hw-paper)" />
        <Box x={8.5} y={3.3} z={0.45} w={0.2} d={0.2} h={0.22} c="var(--hw-mint)" />
        <ellipse cx={iso(9.3, 3.25, 0.48)[0]} cy={iso(9.3, 3.25, 0.48)[1]} rx="6" ry="3.4" style={{ fill: 'var(--hw-butter)' }} />
      </g>
      <g className={dropClass} style={drop(7)}>
        <Box x={5.5} y={5.2} w={1.15} d={0.95} h={0.75} c="var(--hw-kraft)" shadow />
        <polygon points={pts([[5.5, 5.2, 0.75], [6.65, 5.2, 0.75], [6.75, 4.85, 1.05], [5.6, 4.85, 1.05]])} style={{ fill: 'var(--hw-kraft)' }} opacity=".8" />
        <polyline points={pts([[6.07, 5.2, 0.76], [6.07, 6.15, 0.76]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="2" opacity=".7" />
        <Plant x={11.05} y={5.5} size={1.15} tall />
      </g>
      {!still ? (
        <g>
          <Balloon x={iso(6.5, 1.6, 3.5)[0]} y={iso(6.5, 1.6, 3.5)[1]} fill="var(--hw-lilac)" d={0} />
          <Balloon x={iso(6.5, 1.6, 3.5)[0] + 13} y={iso(6.5, 1.6, 3.5)[1] + 6} fill="var(--hw-peach)" d={0.7} />
          <Balloon x={iso(6.5, 1.6, 3.5)[0] - 9} y={iso(6.5, 1.6, 3.5)[1] + 9} fill="var(--hw-mint)" d={1.4} />
        </g>
      ) : (
        <g>
          <Balloon x={iso(6.5, 1.6, 3.5)[0]} y={iso(6.5, 1.6, 3.5)[1]} fill="var(--hw-lilac)" d={0} />
          <Balloon x={iso(6.5, 1.6, 3.5)[0] + 13} y={iso(6.5, 1.6, 3.5)[1] + 6} fill="var(--hw-peach)" d={0} />
        </g>
      )}

      {/* Hall */}
      <g className={dropClass} style={drop(8)}>
        <Box x={0.3} y={5.4} w={1.3} d={1.0} h={0.85} c="var(--hw-kraft)" shadow />
        <Box x={0.45} y={5.5} z={0.85} w={1.0} d={0.8} h={0.65} c="var(--hw-kraft)" />
        <polyline points={pts([[0.95, 5.5, 1.51], [0.95, 6.3, 1.51]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="2" opacity=".7" />
        <Box x={2.3} y={8.6} w={1.2} d={1.0} h={0.8} c="var(--hw-kraft)" shadow />
        <polyline points={pts([[2.9, 8.6, 0.81], [2.9, 9.6, 0.81]])} fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="2" opacity=".7" />
        <Plant x={3.9} y={5.5} size={0.9} />
      </g>
      <Box x={4.9} y={7.2} w={0.2} d={2.8} h={1.1} c="var(--hw-wall)" />

      {/* Glass doors to the balcony */}
      <polygon points={pts([[5.1, 7, 0], [12, 7, 0], [12, 7, 2.3], [5.1, 7, 2.3]])} style={{ fill: 'var(--hw-glass)' }} opacity=".22" />
      {[5.1, 8.55, 12].map((x) => <Box key={x} x={x - 0.05} y={6.95} w={0.1} d={0.1} h={2.3} c="var(--hw-paper)" edge={false} />)}
      <Box x={5.05} y={6.95} z={2.3} w={7} d={0.1} h={0.08} c="var(--hw-paper)" edge={false} />

      {/* Balcony */}
      <g className={dropClass} style={drop(9)}>
        <Plant x={11.2} y={7.3} size={0.8} />
        <Box x={8.42} y={8.32} w={0.12} d={0.12} h={0.7} c="var(--hw-dark)" edge={false} />
        <ellipse cx={iso(8.48, 8.38, 0.72)[0]} cy={iso(8.48, 8.38, 0.72)[1]} rx="12" ry="7" style={{ fill: 'var(--hw-paper)', stroke: 'var(--hw-line)' }} strokeWidth=".6" />
        <Box x={8.4} y={8.3} z={0.73} w={0.12} d={0.12} h={0.3} c="var(--hw-glass)" />
        <Box x={7.0} y={8.0} w={0.7} d={0.7} h={0.45} c="var(--hw-sage)" shadow />
        <Box x={7.0} y={8.0} z={0.45} w={0.15} d={0.7} h={0.55} c="var(--hw-sage)" />
        <Box x={9.4} y={8.6} w={0.7} d={0.7} h={0.45} c="var(--hw-peach)" shadow />
        <Box x={9.4} y={8.6} z={0.45} w={0.7} d={0.15} h={0.55} c="var(--hw-peach)" />
        <Plant x={5.4} y={9.0} size={0.75} pot="var(--hw-lilac)" />
      </g>
      {/* Railing */}
      {[7.4, 8.2, 9.0].map((y) => <Box key={y} x={11.92} y={y} w={0.08} d={0.08} h={1.1} c="var(--hw-paper)" edge={false} />)}
      <Box x={11.9} y={7} z={1.1} w={0.12} d={3} h={0.08} c="var(--hw-paper)" />
      {[5.1, 6, 6.9, 7.8, 8.7, 9.6, 10.5, 11.4].map((x) => <Box key={x} x={x} y={9.92} w={0.08} d={0.08} h={1.1} c="var(--hw-paper)" edge={false} />)}
      <Box x={5.05} y={9.9} z={1.1} w={6.97} d={0.12} h={0.08} c="var(--hw-paper)" />
      <polygon points={pts([[5.1, 10, 0.1], [12, 10, 0.1], [12, 10, 1.1], [5.1, 10, 1.1]])} style={{ fill: 'var(--hw-glass)' }} opacity=".18" />
      <polygon points={pts([[12, 7, 0.1], [12, 10, 0.1], [12, 10, 1.1], [12, 7, 1.1]])} style={{ fill: 'var(--hw-glass)' }} opacity=".18" />
      <Lights a={[5.1, 10, 1.25]} b={[12, 10, 1.25]} sag={4} n={10} still={still} />
      <Lights a={[12, 7, 1.25]} b={[12, 10, 1.25]} sag={3} n={5} still={still} />

      {/* Rooms to tap */}
      {onPick && labels && (
        <g>
          {(Object.keys(ROOM_FLOORS) as RoomId[]).map((room) => (
            <polygon key={room} className="hw-room-hit" points={pts(ROOM_FLOORS[room].map(([x, y]) => [x, y, 0]))} onClick={() => onPick(room)} />
          ))}
          {selected && <polygon className="hw-room-on" points={pts(ROOM_FLOORS[selected].map(([x, y]) => [x, y, 0.02]))} />}
          {(Object.keys(PINS) as RoomId[]).map((room, i) => {
            const [px, py] = iso(...(PINS[room] as [number, number, number]))
            const on = selected === room
            return (
              <g
                key={room}
                className={`hw-pin ${on ? 'is-on' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={labels[room]}
                onClick={() => onPick(room)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(room) } }}
                style={{ '--d': `${i * 0.6}s` } as React.CSSProperties}
              >
                <line x1={px} y1={py + 12} x2={px} y2={py + 24} style={{ stroke: 'var(--hw-accent)' }} strokeWidth="1.5" strokeDasharray="2 2" />
                <circle className="hw-pin-ring" cx={px} cy={py} r="12" />
                <circle className="hw-pin-dot" cx={px} cy={py} r="12.5" />
                <g className="hw-pin-icon" transform={`translate(${px - 7} ${py - 7}) scale(.583)`}><Icon name={ROOM_ICON[room]} /></g>
                <text className="hw-pin-label" x={px} y={py - 18} textAnchor="middle">{labels[room]}</text>
              </g>
            )
          })}
        </g>
      )}
    </svg>
  )
}

export const ROOM_ICON: Record<RoomId, IconName> = { living: 'calendar', kitchen: 'food', balcony: 'gift', door: 'key' }

export type IconName = 'calendar' | 'food' | 'gift' | 'key' | 'plant' | 'note' | 'home' | 'pin' | 'people' | 'check' | 'copy' | 'chat' | 'sound' | 'mute' | 'box' | 'lamp'

/** Line icons on a 24-unit grid, drawn with `currentColor`. */
export function Icon({ name }: { name: IconName }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (name) {
    case 'calendar':
      return <g {...p}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></g>
    case 'food':
      return <g {...p}><path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11M16.5 21V3c-2.2 1.2-3 4-3 7.5h3" /></g>
    case 'gift':
      return <g {...p}><rect x="4" y="9" width="16" height="4" rx="1" /><path d="M5.5 13v7h13v-7M12 9v11M12 9c-1.5-4-6-4.5-6-2 0 1.6 3 2 6 2Zm0 0c1.5-4 6-4.5 6-2 0 1.6-3 2-6 2Z" /></g>
    case 'key':
      return <g {...p}><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M21 12v2.5" /></g>
    case 'plant':
      return <g {...p}><path d="M7.5 15h9l-1.2 6h-6.6ZM12 15V9M12 11c0-3.5 2.5-6 6.5-6 0 3.6-2.6 6-6.5 6ZM12 12.5C12 9.6 10 7.5 6 7.5c0 3 2 5 6 5Z" /></g>
    case 'note':
      return <g {...p}><path d="M5 4h14v10.5L13.5 20H5ZM13.5 20v-5.5H19M8.5 9h7M8.5 12.5h4" /></g>
    case 'home':
      return <g {...p}><path d="M4 11 12 4l8 7v9H4ZM10 20v-5h4v5" /></g>
    case 'pin':
      return <g {...p}><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></g>
    case 'people':
      return <g {...p}><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5M16 5.6a3 3 0 0 1 0 5.8M17.5 14.6c1.7.6 2.7 2.2 3 4.9" /></g>
    case 'check':
      return <g {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></g>
    case 'copy':
      return <g {...p}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></g>
    case 'chat':
      return <g {...p}><path d="M5 18.5 6.3 15A7.5 7.5 0 1 1 9 17.7Z" /></g>
    case 'sound':
      return <g {...p}><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></g>
    case 'mute':
      return <g {...p}><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5ZM16 10l4.5 4.5M20.5 10 16 14.5" /></g>
    case 'box':
      return <g {...p}><path d="M4 8.5 12 5l8 3.5v8L12 20l-8-3.5ZM4 8.5 12 12l8-3.5M12 12v8" /></g>
    case 'lamp':
      return <g {...p}><path d="M8 4h8l3 7H5ZM12 11v8M8 20h8" /></g>
  }
}

/** An icon as an inline SVG at `size` px. */
export const Glyph = ({ name, size = 18 }: { name: IconName; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}><Icon name={name} /></svg>
)

/* ---------- The landing and its front door (the cover) ---------- */

/** The landing outside the flat: wall, floor, a plant, a moving box, the doormat and the door frame. */
export function Landing({ buzzer }: { buzzer: string }) {
  return (
    <svg className="hw-landing-art" viewBox="0 0 340 440" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="hw-l-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--hw-wall-b)" /><stop offset="1" stopColor="var(--hw-wall)" /></linearGradient>
        <radialGradient id="hw-l-sconce" cx="50%" cy="0%" r="80%"><stop offset="0" stopColor="var(--hw-glow)" stopOpacity=".35" /><stop offset="1" stopColor="var(--hw-glow)" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="340" height="392" fill="url(#hw-l-wall)" />
      <rect y="392" width="340" height="48" style={{ fill: 'var(--hw-floor)' }} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-20 + i * 46} 440 L${10 + i * 40} 392`} style={{ stroke: 'var(--hw-wood-deep)' }} strokeWidth=".8" opacity=".25" />)}
      <rect y="384" width="340" height="8" style={{ fill: 'var(--hw-paper)' }} />
      {/* Sconce light over the door */}
      <ellipse cx="170" cy="28" rx="140" ry="90" fill="url(#hw-l-sconce)" />
      <rect x="158" y="14" width="24" height="10" rx="5" style={{ fill: 'var(--hw-butter)' }} />
      {/* Door casing */}
      <rect x="78" y="34" width="184" height="354" rx="6" style={{ fill: 'var(--hw-paper)' }} />
      <rect x="84" y="38" width="172" height="350" rx="3" style={{ fill: 'var(--hw-dark)' }} opacity=".18" />
      {/* Doormat */}
      <path d="M104 412 L236 412 L250 436 L90 436 Z" style={{ fill: 'var(--hw-kraft)' }} />
      <text x="170" y="430" textAnchor="middle" style={{ fill: 'var(--hw-wood-deep)', font: '700 13px var(--hw-display)', letterSpacing: '.18em' }}>HELLO</text>
      {/* Plant on the left */}
      <g className="hw-cover-plant">
        <path d="M22 336 h56 l-7 52 h-42 Z" style={{ fill: 'var(--hw-terracotta)' }} />
        <rect x="18" y="330" width="64" height="10" rx="4" style={{ fill: 'var(--hw-terracotta)' }} />
        {[[50, 300, -30, 'var(--hw-sage-deep)'], [40, 270, -55, 'var(--hw-leaf)'], [62, 262, 20, 'var(--hw-sage-deep)'], [58, 300, 40, 'var(--hw-leaf)'], [48, 236, -10, 'var(--hw-leaf)']].map(([x, y, r, c], i) => (
          <g key={i} transform={`rotate(${r} 50 330)`}>
            <path d={`M50 330 Q ${x} ${(y as number) + 20} ${x} ${y}`} fill="none" style={{ stroke: 'var(--hw-sage-deep)' }} strokeWidth="2" />
            <ellipse cx={x as number} cy={y as number} rx="15" ry="22" style={{ fill: c as string }} />
          </g>
        ))}
      </g>
      {/* Moving boxes on the right */}
      <g>
        <rect x="272" y="330" width="62" height="58" rx="3" style={{ fill: 'var(--hw-kraft)' }} />
        <rect x="300" y="330" width="7" height="58" style={{ fill: 'var(--hw-paper)' }} opacity=".6" />
        <rect x="282" y="290" width="46" height="42" rx="3" style={{ fill: 'var(--hw-kraft)' }} />
        <rect x="282" y="290" width="46" height="42" rx="3" style={{ fill: 'var(--hw-shade)' }} opacity=".06" />
        <text x="303" y="364" textAnchor="middle" style={{ fill: 'var(--hw-wood-deep)', font: '700 9px var(--hw-text)', letterSpacing: '.1em' }}>↑ ↑</text>
      </g>
      {/* Key hook on the wall */}
      <rect x="286" y="150" width="30" height="8" rx="4" style={{ fill: 'var(--hw-wood)' }} />
      <circle cx="301" cy="162" r="2.5" style={{ fill: 'var(--hw-dark)' }} />
      {/* Buzzer plate */}
      <rect x="40" y="170" width="24" height="34" rx="4" style={{ fill: 'var(--hw-paper)' }} />
      <circle cx="52" cy="192" r="5" style={{ fill: 'var(--hw-butter)' }} />
      <text x="52" y="183" textAnchor="middle" style={{ fill: 'var(--hw-soft)', font: '700 7px var(--hw-text)' }}>{buzzer}</text>
    </svg>
  )
}

/** The door leaf seen from the landing: panels, a round number plate, peephole, lever and keyhole. */
export function DoorLeaf({ plate }: { plate: string }) {
  return (
    <svg className="hw-leaf-art" viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="200" rx="2" style={{ fill: 'var(--hw-sage-deep)' }} />
      <rect x="12" y="14" width="76" height="76" rx="4" style={{ fill: 'var(--hw-shade)' }} opacity=".08" />
      <rect x="12" y="104" width="76" height="82" rx="4" style={{ fill: 'var(--hw-shade)' }} opacity=".08" />
      <rect x="12" y="14" width="76" height="76" rx="4" fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth=".8" opacity=".35" />
      <rect x="12" y="104" width="76" height="82" rx="4" fill="none" style={{ stroke: 'var(--hw-paper)' }} strokeWidth=".8" opacity=".35" />
      <circle cx="50" cy="40" r="13" style={{ fill: 'var(--hw-butter)' }} />
      <text x="50" y="45" textAnchor="middle" style={{ fill: 'var(--hw-wood-deep)', font: '800 13px var(--hw-display)' }}>{plate}</text>
      <circle cx="50" cy="66" r="2.6" style={{ fill: 'var(--hw-dark)' }} />
      <circle cx="50" cy="66" r="1.1" style={{ fill: 'var(--hw-glass)' }} />
      {/* lever handle and keyhole plate (the keyhole is at 82% × 54%) */}
      <rect x="76" y="94" width="12" height="30" rx="6" style={{ fill: 'var(--hw-butter)' }} />
      <rect x="62" y="98" width="24" height="5" rx="2.5" style={{ fill: 'var(--hw-butter)' }} />
      <circle cx="82" cy="108" r="2.2" style={{ fill: 'var(--hw-dark)' }} />
      <rect x="81.2" y="108" width="1.6" height="4.5" style={{ fill: 'var(--hw-dark)' }} />
    </svg>
  )
}

/** What shows through the open door: the warm living room. */
export function Inside() {
  return (
    <svg className="hw-inside-art" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="hw-in-glow" cx="50%" cy="40%" r="70%"><stop offset="0" stopColor="var(--hw-glow)" stopOpacity=".5" /><stop offset="1" stopColor="var(--hw-glow)" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="100" height="200" style={{ fill: 'var(--hw-wall)' }} />
      <rect y="150" width="100" height="50" style={{ fill: 'var(--hw-floor)' }} />
      <rect x="28" y="50" width="44" height="50" rx="2" style={{ fill: 'var(--hw-sky)' }} />
      <path d="M50 50v50M28 75h44" style={{ stroke: 'var(--hw-paper)' }} strokeWidth="1.5" />
      <rect x="16" y="120" width="68" height="30" rx="6" style={{ fill: 'var(--hw-lilac)' }} />
      <rect x="22" y="112" width="20" height="14" rx="4" style={{ fill: 'var(--hw-peach)' }} />
      <rect x="58" y="112" width="20" height="14" rx="4" style={{ fill: 'var(--hw-butter)' }} />
      {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={10 + i * 13.5} cy={28 + Math.sin((i / 6) * Math.PI) * 8} r="2.2" style={{ fill: 'var(--hw-bulb)' }} />)}
      <path d="M4 26 Q50 44 96 26" fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth=".5" />
      <rect width="100" height="200" fill="url(#hw-in-glow)" />
    </svg>
  )
}

/** The whole key, hanging from its ring (for dragging to the door). */
export const KeyArt = () => (
  <svg viewBox="0 0 40 96" aria-hidden="true">
    <circle cx="20" cy="9" r="7" fill="none" style={{ stroke: 'var(--hw-dark)' }} strokeWidth="2" />
    <rect x="9" y="16" width="22" height="16" rx="5" style={{ fill: 'var(--hw-peach)' }} transform="rotate(-8 20 24)" />
    <circle cx="20" cy="40" r="12" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-wood-deep)' }} strokeWidth="1.2" />
    <circle cx="20" cy="40" r="4" style={{ fill: 'var(--hw-wall)' }} />
    <rect x="17.5" y="51" width="5" height="38" rx="1.5" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-wood-deep)' }} strokeWidth="1.2" />
    <path d="M22.5 70h6v4h-3v4h4v4h-7" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-wood-deep)' }} strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
)

/** The key's bow seen from the front, once it is in the lock (it turns around the keyhole). */
export const KeyHead = () => (
  <svg viewBox="-20 -20 40 40" aria-hidden="true">
    <rect x="-3" y="-4" width="6" height="8" rx="1.5" style={{ fill: 'var(--hw-wood-deep)' }} />
    <ellipse cx="0" cy="-14" rx="11" ry="9" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-wood-deep)' }} strokeWidth="1.4" />
    <ellipse cx="0" cy="-15" rx="3.6" ry="3" style={{ fill: 'var(--hw-sage-deep)' }} />
    <rect x="-2.4" y="-6" width="4.8" height="8" style={{ fill: 'var(--hw-butter)', stroke: 'var(--hw-wood-deep)' }} strokeWidth="1.2" />
  </svg>
)

/* ---------- The fridge door ---------- */

export const noteVar = (color?: string | null) => `var(--hw-note-${color && ['peach', 'mint', 'lilac', 'sky', 'butter'].includes(color) ? color : 'butter'})`
