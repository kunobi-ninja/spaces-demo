import { css, mix, type Palette, type RGB } from './palette'

/*
 * Everything the sleigh drops, in one table: the engine spawns, moves, catches and draws them from
 * it, and the legend under the Play button lists them from it. To add an item, add a row here.
 *
 * - `caught`: what catching it does. `points` adds its points, times the streak; `coal` costs a
 *   heart and breaks the streak; `power` adds its points and starts a power-up (big sack or slow
 *   motion). Missing a `points` item breaks the streak.
 * - `points`: the score it gives when caught.
 * - `rarity`: how often it falls. `{ weight }` shares the presents' drops by weight (a weight of 45
 *   falls about twice as often as one of 25); `{ chance: [start, end] }` is the share of all drops,
 *   growing from the start of a round to its end; `{ every: [min, max] }` falls once every min to max
 *   seconds of play (a power-up only while no other is on).
 * - `size`: how big it is, 1 being a medium present. `fall`: how fast it falls, 1 being normal.
 * - `legend`: the word the legend shows beside it (a key of the page's WORDS); without one, the
 *   legend shows its points.
 * - `draw`: its picture, drawn around (0, 0) with radius `look.r` in the theme's colours.
 */

/** One falling thing as drawn: its radius, its colours and the random jitter of its outline. */
export interface Look {
  r: number
  rot: number
  color: RGB
  ribbon: RGB
  shape: number[]
}

export type Rarity = { weight: number } | { chance: [number, number] } | { every: [number, number] }

export interface ItemDef {
  caught: 'points' | 'coal' | 'power'
  points: number
  rarity: Rarity
  size: number
  fall: number
  legend?: string
  draw: (ctx: CanvasRenderingContext2D, look: Look, pal: Palette, now: number) => void
}

/** A five-pointed star's path, centred on (x, y). */
export function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
}

/** A wrapped present with a ribbon and a bow; `tall` is its height in radii, `sparkle` adds a little star. */
const present =
  (tall: number, sparkle = false): ItemDef['draw'] =>
  (ctx, { r, color, ribbon }, pal, now) => {
    const w = r * 2
    const h = r * tall
    ctx.fillStyle = css(color)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, r * 0.18)
    ctx.fill()
    ctx.fillStyle = css(mix(color, pal.ink, 0.22))
    ctx.fillRect(w * 0.18, -h / 2 + 2, w * 0.32 - 2, h - 4)
    ctx.fillStyle = css(ribbon)
    ctx.fillRect(-w * 0.09, -h / 2, w * 0.18, h)
    ctx.fillRect(-w / 2, -h * 0.09, w, h * 0.18)
    // Bow.
    ctx.beginPath()
    ctx.ellipse(-r * 0.38, -h / 2 - r * 0.18, r * 0.38, r * 0.22, -0.5, 0, Math.PI * 2)
    ctx.ellipse(r * 0.38, -h / 2 - r * 0.18, r * 0.38, r * 0.22, 0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(mix(ribbon, pal.ink, 0.2))
    ctx.beginPath()
    ctx.arc(0, -h / 2 - r * 0.12, r * 0.14, 0, Math.PI * 2)
    ctx.fill()
    if (sparkle) {
      ctx.fillStyle = css(pal.snow, 0.85)
      starPath(ctx, -w * 0.28, h * 0.25, r * 0.2, now / 300)
      ctx.fill()
    }
  }

export const ITEMS = {
  small: { caught: 'points', points: 50, rarity: { weight: 27 }, size: 0.78, fall: 1.12, draw: present(1.9, true) },
  medium: { caught: 'points', points: 25, rarity: { weight: 45 }, size: 1, fall: 1, draw: present(1.9) },
  big: { caught: 'points', points: 10, rarity: { weight: 28 }, size: 1.35, fall: 0.9, draw: present(1.7) },
  coal: {
    caught: 'coal',
    points: 0,
    rarity: { chance: [0.12, 0.3] },
    size: 0.92,
    fall: 1.02,
    legend: 'coal',
    draw(ctx, { r, shape }, pal) {
      ctx.fillStyle = css(pal.coal)
      ctx.beginPath()
      shape.forEach((s, i) => {
        const a = (i / shape.length) * Math.PI * 2
        ctx.lineTo(Math.cos(a) * r * s, Math.sin(a) * r * s * 0.85)
      })
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = css(mix(pal.coal, pal.red, 0.5), 0.8)
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = css(mix(pal.coal, pal.snow, 0.35))
      for (const [dx, dy] of [[-0.3, -0.25], [0.25, 0.1], [-0.05, 0.35]]) {
        ctx.beginPath()
        ctx.arc(dx * r, dy * r, r * 0.09, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  },
  star: {
    caught: 'power',
    points: 100,
    rarity: { every: [11, 16] },
    size: 1.05,
    fall: 0.82,
    legend: 'star',
    draw(ctx, { r, rot }, pal, now) {
      ctx.rotate(-rot + now / 400)
      ctx.shadowColor = css(pal.gold)
      ctx.shadowBlur = 18 + Math.sin(now / 120) * 6
      ctx.fillStyle = css(pal.gold)
      starPath(ctx, 0, 0, r * 1.15, 0)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = css(mix(pal.gold, pal.snow, 0.55))
      starPath(ctx, -r * 0.12, -r * 0.12, r * 0.5, 0)
      ctx.fill()
    },
  },
} satisfies Record<string, ItemDef>

export type Kind = keyof typeof ITEMS
export const KINDS = Object.keys(ITEMS) as Kind[]
export const item = (kind: Kind): ItemDef => ITEMS[kind]
