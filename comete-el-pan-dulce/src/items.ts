import { css, mix, type Palette } from './palette'

/*
 * Everything that falls, in one table: the game spawns, moves, eats and draws them from it, and
 * the legend on the first screen lists them from it. To add a treat, add a row here (and a word
 * for its name in the page's WORDS, under `items`).
 *
 * - `effect`: what eating it does. `treat` adds its points, times the streak multiplier; `coal`
 *   costs a life and breaks the streak; `star` adds its points and doubles every point for
 *   STAR_SECONDS (src/engine.ts). A treat that falls past you breaks the streak.
 * - `points`: what it is worth.
 * - `rarity`: `{ weight }` shares the treats' drops by weight (40 falls about twice as often as
 *   20); `{ chance: [start, end] }` is the share of all drops, growing from the start of the round
 *   to its end; `{ every: [min, max] }` falls once every min to max seconds.
 * - `size`: 1 is a cookie. `fall`: how fast it falls, 1 is normal.
 * - `draw`: its picture, around (0, 0), `r` its radius, in the theme's colours.
 */

export type Rarity = { weight: number } | { chance: [number, number] } | { every: [number, number] }

export interface ItemDef {
  effect: 'treat' | 'coal' | 'star'
  points: number
  rarity: Rarity
  size: number
  fall: number
  draw: (ctx: CanvasRenderingContext2D, r: number, pal: Palette, now: number) => void
}

function starPath(ctx: CanvasRenderingContext2D, r: number, rot: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  ctx.closePath()
}

function dots(ctx: CanvasRenderingContext2D, r: number, spots: [number, number, number][], color: string) {
  ctx.fillStyle = color
  for (const [x, y, s] of spots) {
    ctx.beginPath()
    ctx.arc(x * r, y * r, s * r, 0, Math.PI * 2)
    ctx.fill()
  }
}

export const ITEMS = {
  galletita: {
    effect: 'treat',
    points: 10,
    rarity: { weight: 40 },
    size: 1,
    fall: 1.1,
    draw(ctx, r, pal) {
      ctx.fillStyle = css(pal.cookie)
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = css(mix(pal.cookie, pal.ink, 0.25))
      ctx.lineWidth = r * 0.1
      ctx.stroke()
      dots(ctx, r, [[-0.4, -0.3, 0.13], [0.35, -0.4, 0.11], [0.1, 0.1, 0.14], [-0.3, 0.45, 0.12], [0.5, 0.35, 0.1]], css(mix(pal.cookie, pal.ink, 0.65)))
    },
  },
  turron: {
    effect: 'treat',
    points: 15,
    rarity: { weight: 32 },
    size: 1.1,
    fall: 1,
    draw(ctx, r, pal) {
      const w = r * 2
      const h = r * 1.15
      ctx.fillStyle = css(mix(pal.snow, pal.gold, 0.25))
      ctx.beginPath()
      ctx.roundRect(-w / 2, -h / 2, w, h, r * 0.18)
      ctx.fill()
      // The wafer on top and the almonds inside.
      ctx.fillStyle = css(pal.dough)
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.16)
      ctx.fillRect(-w / 2, h / 2 - h * 0.16, w, h * 0.16)
      ctx.fillStyle = css(pal.crust)
      for (const [x, y] of [[-0.55, 0], [0, 0.08], [0.55, -0.05]]) {
        ctx.beginPath()
        ctx.ellipse(x * r, y * r, r * 0.2, r * 0.12, 0.4, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  },
  panDulce: {
    effect: 'treat',
    points: 25,
    rarity: { weight: 22 },
    size: 1.35,
    fall: 0.9,
    draw(ctx, r, pal) {
      // A dome with its paper band and candied fruit.
      ctx.fillStyle = css(pal.crust)
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.05, r, r * 0.8, 0, Math.PI, 0)
      ctx.lineTo(r, r * 0.35)
      ctx.lineTo(-r, r * 0.35)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = css(pal.dough)
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.1, r * 0.78, r * 0.55, 0, Math.PI, 0)
      ctx.closePath()
      ctx.fill()
      dots(ctx, r, [[-0.45, -0.3, 0.1], [0.05, -0.5, 0.09], [0.45, -0.25, 0.1]], css(pal.red))
      dots(ctx, r, [[-0.15, -0.25, 0.09], [0.3, -0.48, 0.08]], css(pal.green))
      ctx.fillStyle = css(mix(pal.gold, pal.snow, 0.4))
      ctx.fillRect(-r * 1.02, r * 0.2, r * 2.04, r * 0.55)
      ctx.strokeStyle = css(pal.crust, 0.6)
      ctx.lineWidth = r * 0.05
      for (let x = -0.8; x <= 0.81; x += 0.4) {
        ctx.beginPath()
        ctx.moveTo(x * r, r * 0.22)
        ctx.lineTo(x * r, r * 0.73)
        ctx.stroke()
      }
    },
  },
  carbon: {
    effect: 'coal',
    points: 0,
    rarity: { chance: [0.14, 0.32] },
    size: 1,
    fall: 1.05,
    draw(ctx, r, pal, now) {
      const shape = [1, 0.86, 1.06, 0.92, 1, 0.84, 1.08, 0.9]
      ctx.fillStyle = css(pal.coal)
      ctx.beginPath()
      shape.forEach((s, i) => {
        const a = (i / shape.length) * Math.PI * 2
        ctx.lineTo(Math.cos(a) * r * s, Math.sin(a) * r * s * 0.86)
      })
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = css(mix(pal.coal, pal.red, 0.55), 0.9)
      ctx.lineWidth = r * 0.08
      ctx.stroke()
      // A grumpy face, so nobody mistakes it for chocolate.
      const blink = Math.sin(now / 400) > 0.96 ? 0.2 : 1
      ctx.fillStyle = css(pal.red)
      ctx.beginPath()
      ctx.ellipse(-r * 0.3, -r * 0.12, r * 0.12, r * 0.12 * blink, 0, 0, Math.PI * 2)
      ctx.ellipse(r * 0.3, -r * 0.12, r * 0.12, r * 0.12 * blink, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = css(pal.red)
      ctx.lineWidth = r * 0.09
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-r * 0.5, -r * 0.4)
      ctx.lineTo(-r * 0.15, -r * 0.28)
      ctx.moveTo(r * 0.5, -r * 0.4)
      ctx.lineTo(r * 0.15, -r * 0.28)
      ctx.moveTo(-r * 0.3, r * 0.35)
      ctx.quadraticCurveTo(0, r * 0.15, r * 0.3, r * 0.35)
      ctx.stroke()
    },
  },
  estrella: {
    effect: 'star',
    points: 100,
    rarity: { every: [12, 18] },
    size: 1.15,
    fall: 0.85,
    draw(ctx, r, pal, now) {
      ctx.rotate(now / 500)
      ctx.shadowColor = css(pal.gold)
      ctx.shadowBlur = 16 + Math.sin(now / 120) * 6
      ctx.fillStyle = css(pal.gold)
      starPath(ctx, r * 1.1, 0)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = css(mix(pal.gold, pal.snow, 0.55))
      starPath(ctx, r * 0.5, 0)
      ctx.fill()
    },
  },
} satisfies Record<string, ItemDef>

export type Kind = keyof typeof ITEMS
export const KINDS = Object.keys(ITEMS) as Kind[]
export const item = (kind: Kind): ItemDef => ITEMS[kind]
