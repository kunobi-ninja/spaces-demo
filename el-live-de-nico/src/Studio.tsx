import * as React from 'react'
import { Character } from './Character'
import type { LockId } from './math.ts'
import type { Palette } from './palette'

/*
 * Nico's studio, drawn in SVG (1000 × 600): router, ring light, monitor, merch shelf, the raffle phone, the
 * camera and the door to the set, under an LED sign that lights up when the team gets out. Every object people
 * can walk to is a spot; a character stands at its spot's foot point, and tapping a spot walks there (or pings
 * it). Walking is a CSS transition, so a move is one write.
 *
 * Names never cover each other: they are drawn above every character, kept inside the picture, and a name that
 * would touch another one moves to the nearest free line.
 */

export const W = 1000
export const H = 600

export interface Spot {
  /** Where a character stands. */
  x: number
  y: number
  /** What you tap: x, y, width, height. */
  hit: [number, number, number, number]
}

export const START = 'centro'
export const SPOTS: Record<string, Spot> = {
  centro: { x: 540, y: 540, hit: [0, 0, 0, 0] },
  router: { x: 78, y: 440, hit: [45, 186, 140, 94] },
  aro: { x: 290, y: 446, hit: [200, 84, 136, 320] },
  monitor: { x: 408, y: 462, hit: [395, 140, 215, 180] },
  merch: { x: 760, y: 442, hit: [678, 66, 165, 330] },
  puerta: { x: 918, y: 450, hit: [852, 96, 140, 300] },
  celular: { x: 232, y: 530, hit: [118, 398, 100, 130] },
  camara: { x: 742, y: 536, hit: [588, 400, 124, 165] },
}

/** The lock behind each spot; the door (`puerta`) takes the word the six give. */
export const SPOT_LOCK: Record<string, LockId> = { router: 'wifi', aro: 'aro', monitor: 'monitor', merch: 'merch', celular: 'sorteo', camara: 'stats' }

export interface StudioPlayer {
  id: string
  name: string
  ch: number
  /** Where they stand, and their place among those standing there. */
  spot: string
  slot: number
  of: number
  me: boolean
  /** An emoji or a phrase over the character. */
  bubble?: { text: string; emoji: boolean; key: string }
  /** Just arrived: a little hop. */
  hop?: string
}

export interface StudioPing {
  key: string
  spot: string
  color: string
  label: string
}

interface Props {
  p: Palette
  players: StudioPlayer[]
  pings: StudioPing[]
  mySpot: string
  /** Spots with something to do: shown with a soft ring. */
  open: Set<string>
  /** Spots whose lock is open. */
  solved: Set<string>
  /** The team got out: the LED sign and the door light up. */
  live: boolean
  /** The LED sign's text, shown only once `live`: before that it would give the door's word away. */
  sign: string
  /** The scene's label (`scene`) and each spot's name, by spot id. */
  names: Record<string, string>
  onSpot: (id: string) => void
  pingMode: boolean
}

/** A unique id for SVG defs, so two studios on one page keep their own filters. */
const useSvgId = () => React.useId().replace(/[^a-zA-Z0-9_-]/g, '')

const Lock = ({ x, y, p, done }: { x: number; y: number; p: Palette; done: boolean }) => (
  <g transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>
    <circle r={13} style={{ fill: done ? p.lockOpen : p.lockShut, stroke: p.line, strokeWidth: 2 }} />
    {done ? (
      <path d="M-6 0 L-2 5 L6 -5" style={{ fill: 'none', stroke: p.white, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' }} />
    ) : (
      <g style={{ fill: p.line }}>
        <rect x={-6} y={-2} width={12} height={9} rx={2} />
        <path d="M-4 -2 V-5 A4 4 0 0 1 4 -5 V-2" style={{ fill: 'none', stroke: p.line, strokeWidth: 2 }} />
      </g>
    )}
  </g>
)

const LOCK_BADGES: Record<string, [number, number]> = {
  router: [168, 222],
  aro: [330, 96],
  monitor: [604, 150],
  merch: [838, 104],
  celular: [212, 408],
  camara: [618, 404],
  puerta: [972, 120],
}

/** A neon strip: a soft wide glow under a bright thin core. */
function Neon({ d, color, p, glow, width = 4 }: { d: string; color: string; p: Palette; glow: string; width?: number }) {
  return (
    <g style={{ pointerEvents: 'none' }}>
      <path d={d} filter={`url(#${glow})`} style={{ fill: 'none', stroke: color, strokeWidth: width * 2.6, strokeLinecap: 'round', opacity: 0.55 * p.glow }} />
      <path d={d} style={{ fill: 'none', stroke: color, strokeWidth: width, strokeLinecap: 'round' }} />
      <path d={d} style={{ fill: 'none', stroke: p.white, strokeWidth: width * 0.35, strokeLinecap: 'round', opacity: p.dark ? 0.7 : 0.5 }} />
    </g>
  )
}

const hexPath = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(' L')} Z`

function Room({ p, solved, live, sign, ids }: Pick<Props, 'p' | 'solved' | 'live' | 'sign'> & { ids: Record<'glow' | 'wall' | 'floor' | 'ring' | 'beam' | 'screen', string> }) {
  const line = { stroke: p.line, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  const boards = Array.from({ length: 6 }, (_, i) => 395 + i * 38)
  const foam = [0, 1, 2, 3].flatMap((row) => [0, 1].map((col) => [col * 27 + (row % 2) * 13.5, row * 24] as const))
  const graph = [[422, 266], [446, 254], [470, 249], [494, 232], [518, 222], [542, 206], [566, 196], [584, 178]]
  return (
    <g>
      <defs>
        <filter id={ids.glow} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <linearGradient id={ids.wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: p.wall }} />
          <stop offset="1" style={{ stopColor: p.wallLow }} />
        </linearGradient>
        <linearGradient id={ids.floor} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: p.floorLine }} />
          <stop offset="0.25" style={{ stopColor: p.floor }} />
          <stop offset="1" style={{ stopColor: p.floor }} />
        </linearGradient>
        <radialGradient id={ids.ring}>
          <stop offset="0.45" style={{ stopColor: p.ringGlow, stopOpacity: 0.9 * p.glow }} />
          <stop offset="1" style={{ stopColor: p.ringGlow, stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={ids.beam} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: p.windowGlow, stopOpacity: p.dark ? 0.22 : 0.75 }} />
          <stop offset="1" style={{ stopColor: p.windowGlow, stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient id={ids.screen} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: p.neonA }} />
          <stop offset="0.5" style={{ stopColor: p.neonB }} />
          <stop offset="1" style={{ stopColor: p.neonC }} />
        </linearGradient>
      </defs>

      {/* Wall, ceiling strip and floor */}
      <rect x={0} y={0} width={W} height={380} style={{ fill: `url(#${ids.wall})` }} />
      <rect x={0} y={372} width={W} height={H - 372} style={{ fill: `url(#${ids.floor})` }} />
      {boards.map((y) => (
        <path key={y} d={`M0 ${y} H${W}`} style={{ stroke: p.floorLine, strokeWidth: 2 }} />
      ))}
      <rect x={0} y={366} width={W} height={10} style={{ fill: p.baseboard }} />
      <Neon d="M8 10 H992" color={p.neonC} p={p} glow={ids.glow} width={3.5} />

      {/* Window, and the sunlight (or moonlight) it throws on the floor */}
      <g>
        <rect x={30} y={40} width={160} height={165} rx={6} style={{ fill: p.window }} />
        {p.dark ? (
          <g>
            {[[40, 140, 28, 65], [72, 110, 22, 95], [98, 150, 34, 55], [136, 120, 24, 85], [162, 160, 24, 45]].map(([x, y, w, h]) => (
              <rect key={x} x={x} y={y} width={w} height={h} style={{ fill: p.far }} />
            ))}
            {[[46, 150], [58, 170], [78, 122], [84, 150], [104, 162], [118, 180], [142, 132], [150, 160], [168, 172]].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x} y={y} width={5} height={6} style={{ fill: p.farLight }} />
            ))}
            <circle cx={156} cy={72} r={12} style={{ fill: p.ringGlow }} />
          </g>
        ) : (
          <g>
            {[[40, 150, 30, 55], [74, 128, 24, 77], [102, 160, 32, 45], [140, 138, 26, 67]].map(([x, y, w, h]) => (
              <rect key={x} x={x} y={y} width={w} height={h} style={{ fill: p.farLight }} />
            ))}
            <path d="M52 86 Q56 70 72 74 Q80 60 96 70 Q112 68 110 84 Z M120 112 Q124 100 136 102 Q144 94 156 104 Q168 104 164 116 Z" style={{ fill: p.far }} />
          </g>
        )}
        <path d="M110 40 V205 M30 122 H190" style={{ stroke: p.windowFrame, strokeWidth: 5 }} />
        <rect x={30} y={40} width={160} height={165} rx={6} style={{ fill: 'none', stroke: p.windowFrame, strokeWidth: 8 }} />
        <rect x={22} y={203} width={176} height={9} rx={3} style={{ fill: p.windowFrame, ...line, strokeWidth: 2 }} />
        <path d="M34 212 L186 212 L460 600 L140 600 Z" style={{ fill: `url(#${ids.beam})`, pointerEvents: 'none' }} />
      </g>

      {/* Plant in the corner */}
      <g>
        <path d="M50 352 Q30 320 36 292 M50 352 Q52 306 70 288 M50 352 Q74 334 82 312 M50 352 Q24 344 18 324" style={{ fill: 'none', stroke: p.plant, strokeWidth: 9, strokeLinecap: 'round' }} />
        <path d="M30 348 H72 L66 394 H36 Z" style={{ fill: p.pot, ...line }} />
      </g>

      {/* Router on its shelf */}
      <g>
        <rect x={50} y={262} width={124} height={8} rx={2} style={{ fill: p.shelf, ...line, strokeWidth: 2 }} />
        <path d="M84 242 L76 204 M112 242 V198 M140 242 L148 204" style={{ ...line, strokeWidth: 5, stroke: p.metalDark }} />
        <rect x={70} y={236} width={84} height={26} rx={7} style={{ fill: p.routerBody, ...line }} />
        {[84, 98, 112, 126].map((x, i) => (
          <circle key={x} cx={x} cy={249} r={3} className={i === 3 ? 'nl-blink' : undefined} style={{ fill: solved.has('router') || i < 3 ? p.ledGreen : p.ledAmber }} />
        ))}
      </g>

      {/* Ring light on its tripod */}
      <g>
        <circle cx={268} cy={150} r={92} style={{ fill: `url(#${ids.ring})` }} />
        <path d="M268 206 V352 M268 340 L234 404 M268 340 L302 404 M268 340 V400" style={{ ...line, stroke: p.metalDark, strokeWidth: 4.5 }} />
        <circle cx={268} cy={150} r={56} style={{ fill: 'none', stroke: p.line, strokeWidth: 17 }} />
        <circle cx={268} cy={150} r={56} style={{ fill: 'none', stroke: p.ring, strokeWidth: 12 }} />
        <rect x={259} y={134} width={18} height={32} rx={4} style={{ fill: p.phone, ...line, strokeWidth: 2 }} />
        <rect x={262} y={138} width={12} height={22} rx={2} style={{ fill: p.phoneScreen, opacity: 0.85 }} />
      </g>

      {/* Foam panels beside the desk */}
      {[345, 607].map((x0) =>
        foam.map(([dx, dy]) => <path key={`${x0}-${dx}-${dy}`} d={hexPath(x0 + dx + 14, 128 + dy, 14)} style={{ fill: p.foam, stroke: p.foamEdge, strokeWidth: 2 }} />),
      )}

      {/* LED sign */}
      <g>
        {live && <rect x={392} y={28} width={216} height={66} rx={16} filter={`url(#${ids.glow})`} style={{ fill: p.signOn, opacity: 0.8 }} />}
        <rect x={395} y={31} width={210} height={60} rx={14} style={{ fill: live ? p.signOn : p.signOff, ...line }} />
        <circle cx={424} cy={61} r={8} className={live ? 'nl-blink' : undefined} style={{ fill: live ? p.signOnText : p.signOffText }} />
        {live ? (
          <text x={512} y={73} textAnchor="middle" style={{ font: '800 32px "Bricolage Grotesque", Figtree, system-ui, sans-serif', letterSpacing: 2, fill: p.signOnText }}>
            {sign}
          </text>
        ) : (
          // Off, the sign shows only empty bulbs: its words are the door's answer.
          [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={452 + i * 24} cy={61} r={6.5} style={{ fill: 'none', stroke: p.signOffText, strokeWidth: 2.5 }} />)
        )}
      </g>

      {/* Monitor, its glow and the subscribers graph */}
      <g>
        <rect x={392} y={142} width={216} height={156} rx={14} filter={`url(#${ids.glow})`} style={{ fill: p.screenLine, opacity: 0.35 * p.glow }} />
        <rect x={492} y={290} width={16} height={24} style={{ fill: p.metalDark }} />
        <rect x={400} y={150} width={200} height={140} rx={9} style={{ fill: p.desk, ...line }} />
        <rect x={408} y={158} width={184} height={124} rx={4} style={{ fill: p.screen }} />
        {[186, 214, 242, 270].map((y) => (
          <path key={y} d={`M414 ${y} H586`} style={{ stroke: p.screenGrid, strokeWidth: 1.5 }} />
        ))}
        <path d={`M${graph.map(([x, y]) => `${x} ${y}`).join(' L')}`} style={{ fill: 'none', stroke: p.screenLine, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' }} />
        {[graph[2], graph[5]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={5} style={{ fill: p.neonA, stroke: p.screen, strokeWidth: 2 }} />
        ))}
        {solved.has('monitor') && <path d="M574 172 l5 -10 5 10 -5 -3 Z" style={{ fill: p.screenLine }} />}
      </g>

      {/* Desk, keyboard and mic arm */}
      <g>
        <Neon d="M382 330 H618" color={p.neonB} p={p} glow={ids.glow} width={3} />
        <rect x={372} y={322} width={12} height={78} style={{ fill: p.desk }} />
        <rect x={616} y={322} width={12} height={78} style={{ fill: p.desk }} />
        <rect x={360} y={312} width={280} height={13} rx={4} style={{ fill: p.deskTop, ...line }} />
        <rect x={442} y={302} width={116} height={10} rx={3} style={{ fill: p.metalDark, ...line, strokeWidth: 2 }} />
        <rect x={447} y={305} width={106} height={3} rx={1.5} style={{ fill: `url(#${ids.screen})` }} />
        <path d="M630 312 L648 252 L618 232" style={{ ...line, stroke: p.metalDark, strokeWidth: 5 }} />
        <rect x={604} y={214} width={20} height={34} rx={10} transform="rotate(-28 614 231)" style={{ fill: p.metalDark, ...line, strokeWidth: 2 }} />
      </g>

      {/* Merch shelf */}
      <g>
        <path d="M760 62 l-14 22 h12 l-6 20 22 -28 h-13 l8 -14 Z" style={{ fill: 'none', stroke: p.neonA, strokeWidth: 6, opacity: 0.5 * p.glow, strokeLinejoin: 'round' }} filter={`url(#${ids.glow})`} />
        <path d="M760 62 l-14 22 h12 l-6 20 22 -28 h-13 l8 -14 Z" style={{ fill: 'none', stroke: p.neonA, strokeWidth: 3, strokeLinejoin: 'round' }} />
        <rect x={685} y={112} width={150} height={280} rx={4} style={{ fill: p.wallLow, ...line }} />
        {[178, 248, 318, 384].map((y) => (
          <rect key={y} x={685} y={y} width={150} height={8} style={{ fill: p.shelf, ...line, strokeWidth: 2 }} />
        ))}
        {p.merch.slice(0, 3).map((c, i) => (
          <g key={i} transform={`translate(${712 + i * 48} 178)`}>
            <path d="M-17 0 V-30 Q-17 -34 -13 -34 H-5 Q0 -28 5 -34 H13 Q17 -34 17 -30 V0 Z" style={{ fill: c, ...line, strokeWidth: 2 }} />
            <path d="M-17 -16 H17" style={{ stroke: p.line, strokeWidth: 1.5, opacity: 0.5 }} />
          </g>
        ))}
        {[p.merch[3], p.merch[1], p.merch[4]].map((c, i) => (
          <g key={i} transform={`translate(${714 + i * 46} 248)`}>
            <path d="M-15 -2 Q-15 -26 2 -26 Q16 -26 16 -8 L26 -4 Q27 0 20 0 H-15 Z" style={{ fill: c, ...line, strokeWidth: 2 }} />
            <circle cx={1} cy={-26} r={2.5} style={{ fill: p.line }} />
          </g>
        ))}
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${728 + i * 64} 318)`}>
            <rect x={-24} y={-22} width={48} height={22} rx={3} style={{ fill: i ? p.merch[2] : p.merch[0], ...line, strokeWidth: 2 }} />
            <rect x={-20} y={-40} width={40} height={18} rx={3} style={{ fill: i ? p.merch[3] : p.merch[1], ...line, strokeWidth: 2 }} />
          </g>
        ))}
        <rect x={700} y={348} width={44} height={36} rx={3} style={{ fill: p.pantsLight, ...line, strokeWidth: 2 }} />
        <path d="M700 360 H744" style={{ stroke: p.line, strokeWidth: 1.5, opacity: 0.6 }} />
        <rect x={780} y={356} width={26} height={28} rx={5} style={{ fill: p.white, ...line, strokeWidth: 2 }} />
        <path d="M806 364 q10 2 0 12" style={{ fill: 'none', ...line, strokeWidth: 2 }} />
      </g>

      {/* Door to the set */}
      <g>
        {live && <rect x={852} y={112} width={136} height={286} rx={8} filter={`url(#${ids.glow})`} style={{ fill: p.signOn, opacity: 0.6 }} />}
        <rect x={858} y={118} width={124} height={276} rx={6} style={{ fill: p.doorFrame, ...line }} />
        <rect x={868} y={128} width={104} height={266} rx={4} style={{ fill: live ? p.ringGlow : p.door, ...line }} />
        {!live && (
          <g>
            <circle cx={920} cy={182} r={17} style={{ fill: p.window, ...line }} />
            <rect x={948} y={246} width={16} height={24} rx={3} style={{ fill: p.keypad, ...line, strokeWidth: 2 }} />
            {[0, 1, 2].map((r) => [0, 1].map((col) => <circle key={`${r}${col}`} cx={953 + col * 6} cy={252 + r * 6} r={1.6} style={{ fill: p.neonB }} />))}
            <rect x={946} y={282} width={20} height={6} rx={3} style={{ fill: p.metal, ...line, strokeWidth: 1.5 }} />
          </g>
        )}
        <circle cx={920} cy={104} r={7} style={{ fill: live ? p.signOn : p.signOff, ...line, strokeWidth: 2 }} />
      </g>

      {/* Rug with a neon edge */}
      <ellipse cx={500} cy={510} rx={200} ry={46} style={{ fill: p.rug }} />
      <ellipse cx={500} cy={510} rx={200} ry={46} filter={`url(#${ids.glow})`} style={{ fill: 'none', stroke: p.rugEdge, strokeWidth: 8, opacity: 0.5 * p.glow }} />
      <ellipse cx={500} cy={510} rx={200} ry={46} style={{ fill: 'none', stroke: p.rugEdge, strokeWidth: 3 }} />

      {/* Gamer chair */}
      <g>
        <path d="M500 438 V462 M470 470 L500 458 L530 470 M500 458 V474" style={{ ...line, stroke: p.metalDark, strokeWidth: 5 }} />
        {[470, 530, 500].map((x, i) => (
          <circle key={x} cx={x} cy={i === 2 ? 476 : 472} r={5} style={{ fill: p.line }} />
        ))}
        <rect x={494} y={410} width={12} height={30} style={{ fill: p.metalDark }} />
        <path d="M466 410 Q460 340 470 300 Q500 284 530 300 Q540 340 534 410 Z" style={{ fill: p.chair, ...line }} />
        <path d="M482 300 Q484 350 480 408 M518 300 Q516 350 520 408" style={{ fill: 'none', stroke: p.chairAccent, strokeWidth: 6 }} />
        <rect x={484} y={306} width={32} height={14} rx={7} style={{ fill: p.chairAccent, ...line, strokeWidth: 2 }} />
        <rect x={452} y={398} width={96} height={20} rx={9} style={{ fill: p.chair, ...line }} />
        <path d="M454 398 V378 H468 M546 398 V378 H532" style={{ ...line, stroke: p.metalDark, strokeWidth: 5 }} />
      </g>

      {/* Side table with the raffle phone */}
      <g>
        <ellipse cx={168} cy={512} rx={24} ry={6} style={{ fill: p.metalDark }} />
        <path d="M168 460 V512" style={{ ...line, stroke: p.metalDark, strokeWidth: 5 }} />
        <ellipse cx={168} cy={458} rx={44} ry={11} style={{ fill: p.table, ...line }} />
        <rect x={152} y={406} width={34} height={50} rx={6} filter={`url(#${ids.glow})`} style={{ fill: p.phoneScreen, opacity: 0.5 * p.glow }} />
        <path d="M158 456 L164 446 H174 L180 456" style={{ fill: p.metalDark, ...line, strokeWidth: 2 }} />
        <rect x={155} y={408} width={28} height={46} rx={5} style={{ fill: p.phone, ...line, strokeWidth: 2 }} />
        <rect x={158} y={413} width={22} height={34} rx={2} style={{ fill: p.phoneScreen }} />
        <path d="M169 420 l2.6 5.2 5.8.8 -4.2 4 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.2 -4 5.8 -.8 Z" style={{ fill: p.white }} />
      </g>

      {/* Camera on its tripod, facing the desk */}
      <g>
        <path d="M655 452 L615 562 M655 452 L695 562 M655 452 L660 558" style={{ ...line, stroke: p.metalDark, strokeWidth: 4.5 }} />
        <rect x={601} y={424} width={30} height={22} rx={4} style={{ fill: p.camera, ...line, strokeWidth: 2 }} />
        <ellipse cx={601} cy={435} rx={6} ry={11} style={{ fill: p.lens, ...line, strokeWidth: 2 }} />
        <rect x={627} y={416} width={62} height={36} rx={7} style={{ fill: p.camera, ...line }} />
        <rect x={691} y={420} width={14} height={22} rx={2} style={{ fill: p.screen, ...line, strokeWidth: 1.5 }} />
        <circle cx={679} cy={426} r={4} className="nl-blink" style={{ fill: p.signOn }} />
      </g>
    </g>
  )
}

/** A speech bubble whose tail tip is at (0, 0). */
function Bubble({ text, emoji, p }: { text: string; emoji: boolean; p: Palette }) {
  if (emoji)
    return (
      <text y={-2} textAnchor="middle" className="nl-pop" style={{ fontSize: 40 }}>
        {text}
      </text>
    )
  const w = Math.min(240, 22 + text.length * 8.4)
  return (
    <g className="nl-pop">
      <rect x={-w / 2} y={-46} width={w} height={34} rx={12} style={{ fill: p.white, stroke: p.line, strokeWidth: 2 }} />
      <path d="M-6 -13 L0 0 L6 -13 Z" style={{ fill: p.white, stroke: p.line, strokeWidth: 2 }} />
      <rect x={-7} y={-15} width={14} height={4} style={{ fill: p.white }} />
      <text y={-23} textAnchor="middle" style={{ fontSize: 15, fontWeight: 700, fill: p.line }}>
        {text}
      </text>
    </g>
  )
}

/**
 * How much bigger to draw characters, names and bubbles: the scene shrinks with its container, so on a
 * phone they are drawn larger to stay readable.
 */
function useZoom(ref: React.RefObject<SVGSVGElement | null>) {
  const [zoom, setZoom] = React.useState(1)
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const fit = () => setZoom(Math.min(2.2, Math.max(1, 760 / Math.max(1, el.getBoundingClientRect().width))))
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [ref])
  return zoom
}

const NAME_FONT = 'Figtree, system-ui, sans-serif'
let measurer: CanvasRenderingContext2D | null | undefined
/** How wide `text` is drawn at `size` in the names' font; an estimate where there is no canvas. */
function textWidth(text: string, size: number): number {
  if (measurer === undefined) measurer = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (!measurer) return text.length * size * 0.66
  measurer.font = `800 ${size}px ${NAME_FONT}`
  // A little more than measured: the font may still be loading, and the fallback is wider.
  return measurer.measureText(text).width * 1.06
}

interface Label {
  id: string
  x: number
  y: number
  w: number
  h: number
}

/**
 * Moves names so none touches another and all stay inside the picture: each name, top to bottom, keeps its
 * place if it is free, else takes the nearest free place (a line below or above first, then a little aside).
 */
export function spreadLabels(labels: Label[], width = W, height = H, gap = 8): Label[] {
  const placed: Label[] = []
  const hits = (a: Label, b: Label) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap
  const inside = (l: Label) => l.x - l.w / 2 >= 0 && l.x + l.w / 2 <= width && l.y - l.h / 2 >= 0 && l.y + l.h / 2 <= height
  for (const label of [...labels].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const x = Math.min(width - label.w / 2 - 4, Math.max(label.w / 2 + 4, label.x))
    const y = Math.min(height - label.h / 2 - 2, Math.max(label.h / 2 + 2, label.y))
    const moves: [number, number][] = []
    for (let dy = -16; dy <= 16; dy++) for (const dx of [0, -0.5, 0.5, -1, 1]) moves.push([dx, dy])
    moves.sort((a, b) => Math.abs(a[1]) + Math.abs(a[0]) * 1.5 - (Math.abs(b[1]) + Math.abs(b[0]) * 1.5) || b[1] - a[1])
    let best = { ...label, x, y }
    for (const [dx, dy] of moves) {
      const next = { ...label, x: x + dx * (label.w + gap), y: y + dy * (label.h + gap) }
      if (inside(next) && !placed.some((other) => hits(next, other))) {
        best = next
        break
      }
    }
    placed.push(best)
  }
  return placed
}

export function Studio(props: Props) {
  const { p, players, pings, mySpot, open, solved, names, onSpot, pingMode } = props
  const svg = React.useRef<SVGSVGElement>(null)
  const zoom = useZoom(svg)
  const base = useSvgId()
  const ids = { glow: `${base}g`, wall: `${base}w`, floor: `${base}f`, ring: `${base}r`, beam: `${base}b`, screen: `${base}s` }
  const body = 0.86 * Math.min(1.3, zoom)
  const fontSize = 15 * zoom
  const tag = {
    fontSize,
    fontWeight: 800,
    fill: p.dark ? p.white : p.line,
    stroke: p.dark ? p.line : p.white,
    strokeWidth: 4 * zoom,
    paintOrder: 'stroke',
    fontFamily: NAME_FONT,
  } as const
  const raw = players.map((pl) => {
    const s = SPOTS[pl.spot] ?? SPOTS[START]
    // Up to four side by side; more stand in a second row behind.
    const rows = Math.ceil(pl.of / 4)
    const row = Math.floor(pl.slot / 4)
    const inRow = Math.min(4, pl.of - row * 4)
    const col = pl.slot % 4
    // Names are drawn larger on a phone than the bodies, so neighbours stand further apart; a name that
    // still touches its neighbour's is moved by `spreadLabels`.
    const step = Math.max(56 * (body / 0.86), 50 * zoom)
    // A row behind stands half a step aside, between the heads in front, with its names over its heads.
    const back = row < rows - 1
    const shift = rows > 1 && !back && inRow < 4 ? step / 2 : 0
    const x = s.x + (col - (inRow - 1) / 2) * step + shift
    const y = s.y - (rows - 1 - row) * 46 + (col % 2) * 6
    const labelY = back ? y - 120 * body - fontSize * 0.35 : y + 10 + fontSize * 0.65
    return { ...pl, x, y, labelY }
  })
  // A group at the edge of the picture moves inward as a whole, so nobody is pushed onto a neighbour.
  const margin = 24 * body
  const nudge = new Map<string, number>()
  for (const spot of new Set(raw.map((pl) => pl.spot))) {
    const xs = raw.filter((pl) => pl.spot === spot).map((pl) => pl.x)
    const lo = Math.min(...xs)
    const hi = Math.max(...xs)
    nudge.set(spot, lo < margin ? margin - lo : hi > W - margin ? W - margin - hi : 0)
  }
  const placed = raw.map((pl) => ({ ...pl, x: pl.x + (nudge.get(pl.spot) ?? 0) }))
  const labels = spreadLabels(placed.map((pl) => ({ id: pl.id, x: pl.x, y: pl.labelY, w: textWidth(pl.name, fontSize) + tag.strokeWidth, h: fontSize * 1.22 })))
  const labelOf = new Map(labels.map((l) => [l.id, l]))
  const sorted = [...placed].sort((a, b) => a.y - b.y)
  const spots = Object.entries(SPOTS).filter(([id]) => id !== START)
  return (
    <svg ref={svg} className={`nl-scene${pingMode ? ' pinging' : ''}`} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={names.scene}>
      <Room p={p} solved={solved} live={props.live} sign={props.sign} ids={ids} />
      {Object.entries(LOCK_BADGES).map(([id, [x, y]]) => (
        <Lock key={id} x={x} y={y} p={p} done={id === 'puerta' ? props.live : solved.has(id)} />
      ))}
      {spots.map(([id, s]) => (
        <g
          key={id}
          className={`nl-spot${mySpot === id ? ' here' : ''}${open.has(id) ? ' open' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={names[id] ?? id}
          onClick={() => onSpot(id)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSpot(id))}
        >
          <title>{names[id] ?? id}</title>
          <rect x={s.hit[0]} y={s.hit[1]} width={s.hit[2]} height={s.hit[3]} rx={14} />
        </g>
      ))}
      {pings.map((ping) => {
        const s = SPOTS[ping.spot]
        if (!s) return null
        const cx = s.hit[0] + s.hit[2] / 2
        const cy = s.hit[1] + s.hit[3] / 2
        return (
          <g key={ping.key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
            <circle r={30 * zoom} className="nl-ping" style={{ fill: 'none', stroke: ping.color, strokeWidth: 6 }} />
            <circle r={30 * zoom} className="nl-ping late" style={{ fill: 'none', stroke: ping.color, strokeWidth: 4 }} />
            <g transform={`scale(${zoom})`}>
              <path d="M0 -8 C-10 -24 -18 -30 -18 -40 A18 18 0 0 1 18 -40 C18 -30 10 -24 0 -8 Z" style={{ fill: ping.color, stroke: p.line, strokeWidth: 2 }} />
              <circle cy={-40} r={6} style={{ fill: p.white }} />
            </g>
            <text y={30 * zoom} textAnchor="middle" dominantBaseline="middle" style={tag}>
              {ping.label}
            </text>
          </g>
        )
      })}
      {sorted.map((pl) => (
        <g key={pl.id} className="nl-player" style={{ transform: `translate(${pl.x}px, ${pl.y}px)` }}>
          <ellipse rx={24 * body} ry={7 * body} style={{ fill: p.shadow }} />
          {pl.me && <ellipse rx={34 * body} ry={11 * body} style={{ fill: 'none', stroke: p.chars[pl.ch % 8], strokeWidth: 3, strokeDasharray: '6 5' }} />}
          <g key={pl.hop} className="nl-hop">
            <g transform={`scale(${body})`}>
              <Character kind={pl.ch} p={p} />
            </g>
          </g>
          {pl.bubble && (
            <g key={pl.bubble.key} transform={`translate(0 ${-122 * body}) scale(${zoom})`}>
              <Bubble text={pl.bubble.text} emoji={pl.bubble.emoji} p={p} />
            </g>
          )}
        </g>
      ))}
      <g style={{ pointerEvents: 'none' }}>
        {placed.map((pl) => {
          const l = labelOf.get(pl.id)
          if (!l) return null
          // Moves with the same transition as the character, so the name walks along.
          return (
            <g key={pl.id} className="nl-player" style={{ transform: `translate(${l.x}px, ${l.y}px)` }}>
              <text textAnchor="middle" dominantBaseline="central" style={tag}>
                {pl.name}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
