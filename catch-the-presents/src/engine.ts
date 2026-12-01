import { css, mix, readPalette, type Palette, type RGB } from './palette'
import { sfxCatch, sfxCoal, sfxEnd, sfxStar } from './sound'

/*
 * The game itself, on one 2D canvas: a sleigh patrols the sky dropping presents, coal and the odd
 * golden star; the elf at the bottom catches them in a sack. A round lasts ROUND seconds (or three
 * lumps of coal) and gets faster as it goes. Between rounds the scene plays itself behind the menus.
 * React owns the menus; this file owns everything that moves, and reports the HUD and the result.
 */

export const ROUND = 75
export const LIVES = 3
const READY = 1.4
const POINTS = { small: 50, medium: 25, big: 10, star: 100 } as const
const POWER_TIME = { big: 8, slow: 6 } as const

type Kind = 'small' | 'medium' | 'big' | 'coal' | 'star'
export type Mode = 'attract' | 'play' | 'paused' | 'over'
export type Power = 'big' | 'slow'

export interface Result {
  score: number
  caught: number
  bestCombo: number
  stars: number
  reason: 'time' | 'coal'
}
export interface Hud {
  score: number
  combo: number
  mult: number
  lives: number
  left: number
  power: Power | null
  powerLeft: number
}
export interface EngineWords {
  ready: string
  go: string
  bigSack: string
  slowMo: string
  ouch: string
  faster: string
}

interface Item {
  kind: Kind
  x: number
  y: number
  vx: number
  vy: number
  r: number
  rot: number
  vr: number
  color: RGB
  ribbon: RGB
  shape: number[]
}
interface Particle {
  kind: 'confetti' | 'spark' | 'dust' | 'puff' | 'text'
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  rot: number
  color: RGB
  text?: string
}
interface Flake {
  x: number
  y: number
  r: number
  s: number
  ph: number
  near: boolean
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const FONT = 'Fredoka, Figtree, system-ui, sans-serif'

export interface EngineOptions {
  canvas: HTMLCanvasElement
  host: HTMLElement
  hat: string
  words: EngineWords
  onHud: (hud: Hud) => void
  onEnd: (result: Result) => void
}

export function createEngine({ canvas, host, hat, words, onHud, onEnd }: EngineOptions) {
  const ctx = canvas.getContext('2d')!
  const bg = document.createElement('canvas')
  let pal: Palette = readPalette(host)
  let hatKey = hat
  let label = words

  // Sizes, in CSS pixels; set by resize().
  let W = 800
  let H = 600
  let dpr = 1
  let groundY = 540
  let elfH = 100
  let unit = 18

  let mode: Mode = 'attract'
  let t = 0
  let score = 0
  let combo = 0
  let bestCombo = 0
  let caught = 0
  let stars = 0
  let lives = LIVES
  let power: Power | null = null
  let powerUntil = 0
  let spawnIn = 0
  let starIn = 12
  let shake = 0
  let flash = 0
  let flashColor: RGB = pal.red
  let saidFaster = false
  let lastMult = 1
  let lean = 0

  const elf = { x: 400, vx: 0, target: null as number | null, squash: 1, sad: 0, sack: 1, walk: 0 }
  const sleigh = { x: 200, dir: 1, speed: 160 }
  let items: Item[] = []
  let parts: Particle[] = []
  let flakes: Flake[] = []
  const keys = new Set<string>()

  /* ---------- sizes and the painted background ---------- */

  function resize() {
    const r = host.getBoundingClientRect()
    W = Math.max(200, r.width)
    H = Math.max(240, r.height)
    dpr = Math.min(2, globalThis.devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    groundY = H - clamp(H * 0.09, 34, 70)
    elfH = clamp(H * 0.17, 74, 130)
    unit = clamp(Math.min(H * 0.028, W * 0.045), 12, 22)
    sleigh.speed = clamp(W * 0.22, 110, 260)
    elf.x = clamp(elf.x, 0, W) || W / 2
    const count = Math.round(clamp((W * H) / 9000, 40, 140))
    flakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: i % 3 === 0 ? rand(1.8, 3.2) : rand(0.8, 1.8),
      s: rand(18, 46),
      ph: Math.random() * 6.28,
      near: i % 3 === 0,
    }))
    paintBackground()
  }

  /** A seeded random, so the village looks the same after every repaint. */
  function seeded(seed: number) {
    let s = seed
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  }

  function paintBackground() {
    bg.width = canvas.width
    bg.height = canvas.height
    const g = bg.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const rnd = seeded(7)

    const sky = g.createLinearGradient(0, 0, 0, H * 0.8)
    sky.addColorStop(0, css(pal.skyTop))
    sky.addColorStop(1, css(pal.skyBottom))
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)

    // Stars twinkle in the frame loop; here, the moon and its halo.
    const mx = W * 0.8
    const my = H * 0.17
    const mr = clamp(H * 0.055, 22, 48)
    const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4)
    halo.addColorStop(0, css(pal.moon, pal.dark ? 0.35 : 0.25))
    halo.addColorStop(1, css(pal.moon, 0))
    g.fillStyle = halo
    g.fillRect(0, 0, W, H)
    g.fillStyle = css(pal.moon, pal.dark ? 1 : 0.85)
    g.beginPath()
    g.arc(mx, my, mr, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = css(mix(pal.moon, pal.skyTop, 0.18))
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.25, 0.13], [0.1, -0.4, 0.09]]) {
      g.beginPath()
      g.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, Math.PI * 2)
      g.fill()
    }

    // Two rows of snowy hills.
    const hills = (base: number, amp: number, tint: number, seed: number) => {
      g.fillStyle = css(mix(pal.snow, pal.skyBottom, tint))
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, base + Math.sin(x / (W * 0.13) + seed) * amp + Math.sin(x / (W * 0.05) + seed * 2) * amp * 0.3)
      g.lineTo(W, H)
      g.fill()
    }
    hills(H * 0.66, H * 0.03, 0.62, 1)
    hills(H * 0.73, H * 0.025, 0.42, 4)

    // The village: little houses with lit windows, and pine trees.
    const street = H * 0.82
    let x = -20
    while (x < W + 40) {
      if (rnd() < 0.3) {
        tree(g, x + 14, street, clamp(H * 0.09, 30, 70) * rand(0.8, 1.15))
        x += 34
        continue
      }
      const w = clamp(W * 0.09, 46, 96) * (0.8 + rnd() * 0.45)
      const h = w * (0.55 + rnd() * 0.35)
      house(g, x, street, w, h, rnd)
      x += w + 6 + rnd() * 16
    }
    g.fillStyle = css(mix(pal.snow, pal.skyBottom, 0.25))
    g.fillRect(0, street, W, H - street)

    // The roof the elf runs on: tiles under a thick layer of snow.
    g.fillStyle = css(pal.roof)
    g.fillRect(0, groundY, W, H - groundY)
    g.strokeStyle = css(mix(pal.roof, pal.ink, 0.35))
    g.lineWidth = 1.5
    for (let row = 0, y = groundY + 12; y < H; y += 12, row++) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
      for (let tx = (row % 2) * 12; tx < W; tx += 24) {
        g.beginPath()
        g.moveTo(tx, y - 12)
        g.lineTo(tx, y)
        g.stroke()
      }
    }
    g.fillStyle = css(pal.snow)
    g.beginPath()
    g.moveTo(0, groundY + 10)
    for (let sx = 0; sx <= W + 16; sx += 16) g.quadraticCurveTo(sx + 8, groundY + 14 + rnd() * 6, sx + 16, groundY + 8)
    g.lineTo(W, groundY - 6)
    g.lineTo(0, groundY - 6)
    g.fill()
    g.fillStyle = css(mix(pal.snow, pal.blue, 0.12))
    g.fillRect(0, groundY - 6, W, 3)
  }

  function tree(g: CanvasRenderingContext2D, x: number, base: number, h: number) {
    g.fillStyle = css(mix(pal.green, pal.ink, pal.dark ? 0.55 : 0.4))
    for (let i = 0; i < 3; i++) {
      const y = base - h * (0.25 + i * 0.25)
      const w = h * (0.42 - i * 0.1)
      g.beginPath()
      g.moveTo(x, y - h * 0.32)
      g.lineTo(x + w, y + h * 0.05)
      g.lineTo(x - w, y + h * 0.05)
      g.fill()
    }
    g.fillStyle = css(pal.snow, 0.9)
    for (let i = 0; i < 3; i++) {
      const y = base - h * (0.25 + i * 0.25)
      g.beginPath()
      g.moveTo(x, y - h * 0.32)
      g.lineTo(x + h * 0.08, y - h * 0.2)
      g.lineTo(x - h * 0.08, y - h * 0.2)
      g.fill()
    }
  }

  function house(g: CanvasRenderingContext2D, x: number, base: number, w: number, h: number, rnd: () => number) {
    const wall = mix(pal.wood, pal.skyBottom, pal.dark ? 0.35 : 0.2)
    g.fillStyle = css(wall)
    g.fillRect(x, base - h, w, h)
    // Roof and its snow.
    g.fillStyle = css(mix(pal.roof, pal.skyBottom, 0.25))
    g.beginPath()
    g.moveTo(x - 6, base - h)
    g.lineTo(x + w / 2, base - h - w * 0.42)
    g.lineTo(x + w + 6, base - h)
    g.fill()
    g.fillStyle = css(pal.snow)
    g.beginPath()
    g.moveTo(x - 7, base - h + 1)
    g.lineTo(x + w / 2, base - h - w * 0.42 - 3)
    g.lineTo(x + w + 7, base - h + 1)
    g.lineTo(x + w + 2, base - h + 5)
    g.lineTo(x + w / 2, base - h - w * 0.42 + 6)
    g.lineTo(x - 2, base - h + 5)
    g.fill()
    // Lit windows with a glow.
    const ww = w * 0.2
    for (const fx of [0.2, 0.6]) {
      const wx = x + w * fx
      const wy = base - h * 0.68
      const lit = rnd() < 0.8
      if (lit) {
        const glow = g.createRadialGradient(wx + ww / 2, wy + ww / 2, 1, wx + ww / 2, wy + ww / 2, ww * 2)
        glow.addColorStop(0, css(pal.gold, 0.45))
        glow.addColorStop(1, css(pal.gold, 0))
        g.fillStyle = glow
        g.fillRect(wx - ww * 2, wy - ww * 2, ww * 5, ww * 5)
      }
      g.fillStyle = lit ? css(mix(pal.gold, pal.snow, 0.3)) : css(mix(wall, pal.ink, 0.4))
      g.fillRect(wx, wy, ww, ww)
      g.fillStyle = css(mix(wall, pal.ink, 0.3))
      g.fillRect(wx + ww / 2 - 0.75, wy, 1.5, ww)
      g.fillRect(wx, wy + ww / 2 - 0.75, ww, 1.5)
    }
    // A door with a wreath.
    g.fillStyle = css(mix(pal.wood, pal.ink, 0.4))
    g.fillRect(x + w * 0.42, base - h * 0.42, w * 0.16, h * 0.42)
    g.strokeStyle = css(pal.green)
    g.lineWidth = 2
    g.beginPath()
    g.arc(x + w * 0.5, base - h * 0.3, w * 0.045, 0, Math.PI * 2)
    g.stroke()
  }

  /* ---------- the moving parts ---------- */

  function reset() {
    t = -READY
    score = combo = bestCombo = caught = stars = 0
    lives = LIVES
    power = null
    powerUntil = 0
    spawnIn = 0
    starIn = rand(9, 13)
    items = []
    saidFaster = false
    lastMult = 1
    elf.x = W / 2
    elf.target = null
    elf.sad = 0
  }

  const progress = () => (mode === 'play' || mode === 'paused' ? clamp(t / ROUND, 0, 1) : 0.15)
  const sackWidth = () => elfH * 0.68 * elf.sack
  const mouthY = () => groundY - elfH * 0.98

  function spawn() {
    const k = progress()
    const roll = Math.random()
    const coalP = lerp(0.12, 0.3, k)
    let kind: Kind
    if (mode === 'play' && starIn <= 0 && !power) {
      kind = 'star'
      starIn = rand(11, 16)
    } else if (roll < coalP) kind = 'coal'
    else {
      const r = Math.random()
      kind = r < 0.27 ? 'small' : r < 0.72 ? 'medium' : 'big'
    }
    const r = unit * { small: 0.78, medium: 1, big: 1.35, coal: 0.92, star: 1.05 }[kind]
    const color = pick(pal.gifts)
    const ribbonOptions = [pal.gold, pal.snow, pal.red].filter((c) => c !== color)
    items.push({
      kind,
      x: clamp(sleigh.x - sleigh.dir * unit * 2, r + 4, W - r - 4),
      y: sleighY() + unit,
      vx: sleigh.dir * rand(10, 40),
      vy: 20,
      r,
      rot: rand(-0.4, 0.4),
      vr: rand(-1.6, 1.6),
      color,
      ribbon: pick(ribbonOptions),
      shape: Array.from({ length: 8 }, () => rand(0.78, 1.12)),
    })
  }

  const sleighY = () => H * 0.14 + Math.sin(performance.now() / 600) * H * 0.015

  function burst(x: number, y: number, n: number, kind: Particle['kind'], colors: RGB[], speed = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const v = rand(0.3, 1) * speed
      parts.push({
        kind,
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (kind === 'confetti' ? speed * 0.6 : 0),
        life: 0,
        max: kind === 'dust' ? rand(0.5, 0.9) : rand(0.6, 1.2),
        size: kind === 'dust' ? rand(4, 9) : kind === 'spark' ? rand(2, 4.5) : rand(4, 8),
        rot: Math.random() * 6,
        color: pick(colors),
      })
    }
    if (parts.length > 420) parts.splice(0, parts.length - 420)
  }

  function say(text: string, x: number, y: number, color: RGB, size: number) {
    parts.push({ kind: 'text', x, y, vx: 0, vy: -70, life: 0, max: 1.1, size, rot: 0, color, text })
  }

  function hit(it: Item) {
    if (it.kind === 'coal') {
      if (mode === 'play') {
        lives -= 1
        combo = 0
        lastMult = 1
        elf.sad = 0.9
        shake = 16
        flash = 0.35
        flashColor = pal.red
        sfxCoal()
        say(label.ouch, it.x, mouthY() - 20, pal.red, unit * 1.3)
      }
      burst(it.x, mouthY(), 18, 'dust', [pal.coal, mix(pal.coal, pal.snow, 0.3)], 140)
      return
    }
    elf.squash = 0.82
    if (it.kind === 'star') {
      const p: Power = Math.random() < 0.5 ? 'big' : 'slow'
      if (mode === 'play') {
        power = p
        powerUntil = t + POWER_TIME[p]
        stars += 1
        score += POINTS.star
        flash = 0.25
        flashColor = pal.gold
        sfxStar()
        say(p === 'big' ? label.bigSack : label.slowMo, W / 2, H * 0.42, pal.gold, unit * 2)
      }
      burst(it.x, mouthY(), 40, 'spark', [pal.gold, pal.snow, mix(pal.gold, pal.snow, 0.5)], 360)
      return
    }
    burst(it.x, mouthY(), 16 + (it.kind === 'small' ? 10 : 0), 'confetti', [it.color, it.ribbon, pal.gold], 220)
    if (mode !== 'play') return
    combo += 1
    caught += 1
    bestCombo = Math.max(bestCombo, combo)
    const mult = Math.min(5, 1 + Math.floor(combo / 5))
    const gained = POINTS[it.kind as 'small' | 'medium' | 'big'] * mult
    score += gained
    sfxCatch(combo)
    say(`+${gained}`, it.x, mouthY() - 14, mult > 1 ? pal.gold : pal.snow, unit * (it.kind === 'small' ? 1.25 : 1.05))
    if (mult > lastMult) {
      lastMult = mult
      say(`×${mult}`, W / 2, H * 0.36, pal.gold, unit * 3)
      burst(W / 2, H * 0.36, 30, 'spark', [pal.gold, pal.snow], 300)
      shake = Math.max(shake, 5)
    }
  }

  function miss(it: Item) {
    if (it.kind === 'coal' || it.kind === 'star') {
      burst(it.x, groundY, 6, 'puff', [pal.snow], 70)
      return
    }
    burst(it.x, groundY, 10, 'puff', [pal.snow, mix(pal.snow, pal.blue, 0.2)], 110)
    if (mode === 'play') {
      combo = 0
      lastMult = 1
    }
  }

  function end(reason: Result['reason']) {
    mode = 'over'
    power = null
    for (const it of items) burst(it.x, it.y, 6, 'puff', [pal.snow], 80)
    items = []
    for (let i = 0; i < 5; i++) burst(rand(W * 0.2, W * 0.8), rand(H * 0.2, H * 0.5), 26, 'confetti', [...pal.gifts, pal.gold], 320)
    sfxEnd()
    onEnd({ score, caught, bestCombo, stars, reason })
  }

  function step(dt: number, now: number) {
    const playing = mode === 'play'
    if (mode === 'paused') return
    if (playing) t += dt
    const k = progress()
    const slow = playing && power === 'slow' ? 0.5 : 1
    const idt = dt * slow

    if (playing && power && t >= powerUntil) power = null
    elf.sack += ((power === 'big' ? 1.7 : 1) - elf.sack) * Math.min(1, dt * 8)

    // The sleigh patrols the sky, a little faster as the round goes on.
    const sp = sleigh.speed * lerp(1, 1.7, k)
    sleigh.x += sleigh.dir * sp * idt
    const edge = unit * 5
    if (sleigh.x > W - edge && sleigh.dir > 0) sleigh.dir = -1
    if (sleigh.x < edge && sleigh.dir < 0) sleigh.dir = 1
    if (Math.random() < idt * 0.25 * k) sleigh.dir *= -1

    // Dropping things.
    const dropping = mode === 'attract' || (playing && t > 0)
    if (dropping) {
      spawnIn -= idt
      if (playing) starIn -= idt
      if (spawnIn <= 0) {
        spawn()
        spawnIn = mode === 'attract' ? 1.05 : lerp(0.95, 0.34, k) * rand(0.75, 1.2)
      }
    }
    if (playing && !saidFaster && k >= 0.5) {
      saidFaster = true
      say(label.faster, W / 2, H * 0.4, pal.snow, unit * 2)
    }

    // The elf: keys push it, a finger or pointer leads it, the menus let it play by itself.
    const maxV = clamp(W * 1.15, 420, 1100)
    let dir = 0
    if (keys.has('left')) dir -= 1
    if (keys.has('right')) dir += 1
    const prevX = elf.x
    if (mode === 'attract' || mode === 'over') {
      const goal = items.filter((i) => i.kind !== 'coal').sort((a, b) => b.y - a.y)[0]
      const tx = goal ? goal.x : W / 2 + Math.sin(now / 1400) * W * 0.25
      elf.x += clamp(tx - elf.x, -maxV * 0.5 * dt, maxV * 0.5 * dt)
    } else if (dir) {
      elf.target = null
      elf.vx += (dir * maxV - elf.vx) * Math.min(1, dt * 12)
      elf.x += elf.vx * dt
    } else if (elf.target !== null) {
      elf.vx = 0
      elf.x += (elf.target - elf.x) * Math.min(1, dt * 16)
    } else {
      elf.vx *= Math.pow(0.0005, dt)
      elf.x += elf.vx * dt
    }
    const half = sackWidth() / 2
    elf.x = clamp(elf.x, half, W - half)
    const moved = (elf.x - prevX) / Math.max(dt, 0.001)
    elf.walk += Math.abs(moved) * dt * 0.05
    elf.squash += (1 - elf.squash) * Math.min(1, dt * 10)
    elf.sad = Math.max(0, elf.sad - dt)
    lean = lean + (clamp(moved / maxV, -1, 1) - lean) * Math.min(1, dt * 10)

    // Falling, catching, missing.
    const mY = mouthY()
    const fall = H * lerp(0.27, 0.72, k)
    const keep: Item[] = []
    for (const it of items) {
      const target = fall * { small: 1.12, medium: 1, big: 0.9, coal: 1.02, star: 0.82 }[it.kind]
      it.vy += (target - it.vy) * Math.min(1, idt * 2.5)
      it.vx *= Math.pow(0.6, idt)
      const py = it.y
      it.y += it.vy * idt
      it.x = clamp(it.x + (it.vx + Math.sin(now / 500 + it.r) * 14) * idt, it.r, W - it.r)
      it.rot += it.vr * idt
      if (py + it.r * 0.4 < mY && it.y + it.r * 0.4 >= mY && Math.abs(it.x - elf.x) < half * 0.92 + it.r * 0.45) {
        hit(it)
        continue
      }
      if (it.y - it.r > groundY) {
        miss(it)
        continue
      }
      keep.push(it)
    }
    items = keep

    for (const p of parts) {
      p.life += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind === 'confetti') {
        p.vy += 520 * dt
        p.vx *= Math.pow(0.4, dt)
        p.rot += dt * 8
      } else if (p.kind === 'spark') {
        p.vx *= Math.pow(0.05, dt)
        p.vy = p.vy * Math.pow(0.05, dt) + 30 * dt
      } else if (p.kind === 'dust' || p.kind === 'puff') {
        p.vx *= Math.pow(0.08, dt)
        p.vy = p.vy * Math.pow(0.08, dt) - 20 * dt
        p.size += dt * 14
      } else p.vy *= Math.pow(0.3, dt)
    }
    parts = parts.filter((p) => p.life < p.max)

    for (const f of flakes) {
      f.y += f.s * (f.near ? 1.6 : 1) * dt
      f.x += Math.sin(now / 1300 + f.ph) * (f.near ? 18 : 10) * dt
      if (f.y > H + 4) {
        f.y = -4
        f.x = Math.random() * W
      }
      if (f.x < -4) f.x = W + 4
      if (f.x > W + 4) f.x = -4
    }

    shake = Math.max(0, shake - dt * 40)
    flash = Math.max(0, flash - dt)

    if (playing && (t >= ROUND || lives <= 0)) end(lives <= 0 ? 'coal' : 'time')
  }
  /* ---------- drawing ---------- */

  function drawSleigh(now: number) {
    const x = sleigh.x
    const y = sleighY()
    const u = unit * 0.9
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sleigh.dir, 1)
    ctx.rotate(Math.sin(now / 300) * 0.04)
    // Two reindeer ahead, harnessed with a gold line.
    const deer = mix(pal.wood, pal.gold, 0.25)
    ctx.strokeStyle = css(pal.gold)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(u * 2, -u * 0.6)
    ctx.lineTo(u * 7.5, -u * 1.1)
    ctx.stroke()
    for (const [dx, ph] of [[u * 4.6, 0], [u * 7.6, 1.4]] as const) {
      const gallop = Math.sin(now / 120 + ph)
      ctx.save()
      ctx.translate(dx, -u * 0.9 + gallop * u * 0.2)
      ctx.fillStyle = css(deer)
      ctx.beginPath()
      ctx.ellipse(0, 0, u * 1.2, u * 0.55, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = css(deer)
      ctx.lineWidth = u * 0.28
      ctx.lineCap = 'round'
      for (const [lx, sw] of [[-0.8, 1], [-0.5, -1], [0.6, -1], [0.9, 1]]) {
        ctx.beginPath()
        ctx.moveTo(lx * u, u * 0.3)
        ctx.lineTo(lx * u + gallop * sw * u * 0.4, u * 1.1)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.moveTo(u * 0.9, -u * 0.2)
      ctx.lineTo(u * 1.4, -u * 1)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(u * 1.65, -u * 1.05, u * 0.48, u * 0.32, 0.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = css(mix(pal.wood, pal.snow, 0.35))
      ctx.lineWidth = u * 0.14
      ctx.beginPath()
      ctx.moveTo(u * 1.4, -u * 1.3)
      ctx.lineTo(u * 1.1, -u * 2)
      ctx.moveTo(u * 1.25, -u * 1.65)
      ctx.lineTo(u * 0.8, -u * 1.85)
      ctx.stroke()
      if (ph > 1) {
        ctx.fillStyle = css(pal.red)
        ctx.shadowColor = css(pal.red)
        ctx.shadowBlur = 10
        ctx.beginPath()
        ctx.arc(u * 2.1, -u * 1, u * 0.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
      ctx.restore()
    }
    // The sleigh with its pile of presents and a round driver.
    ctx.fillStyle = css(pal.gifts[1] ?? pal.green)
    ctx.fillRect(-u * 1.6, -u * 1.9, u * 1.2, u * 1)
    ctx.fillStyle = css(pal.gifts[2] ?? pal.blue)
    ctx.fillRect(-u * 0.7, -u * 2.3, u * 1.1, u * 1.4)
    ctx.fillStyle = css(pal.red)
    ctx.beginPath()
    ctx.arc(u * 0.9, -u * 1.5, u * 0.75, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(pal.skin)
    ctx.beginPath()
    ctx.arc(u * 1, -u * 2.35, u * 0.42, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(pal.snow)
    ctx.beginPath()
    ctx.arc(u * 1.15, -u * 2.1, u * 0.35, 0, Math.PI)
    ctx.fill()
    ctx.fillStyle = css(pal.red)
    ctx.beginPath()
    ctx.moveTo(u * 0.55, -u * 2.55)
    ctx.lineTo(u * 1.45, -u * 2.55)
    ctx.lineTo(u * 0.6, -u * 3.3)
    ctx.fill()
    ctx.fillStyle = css(pal.red)
    ctx.beginPath()
    ctx.moveTo(-u * 2.4, -u * 1.1)
    ctx.lineTo(u * 2, -u * 1.1)
    ctx.quadraticCurveTo(u * 2.3, u * 0.2, u * 1.4, u * 0.3)
    ctx.lineTo(-u * 1.8, u * 0.3)
    ctx.quadraticCurveTo(-u * 2.6, 0, -u * 2.4, -u * 1.1)
    ctx.fill()
    ctx.strokeStyle = css(pal.gold)
    ctx.lineWidth = u * 0.22
    ctx.beginPath()
    ctx.moveTo(-u * 2.3, -u * 0.9)
    ctx.lineTo(u * 1.9, -u * 0.9)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-u * 2.6, u * 0.75)
    ctx.lineTo(u * 2.2, u * 0.75)
    ctx.quadraticCurveTo(u * 3, u * 0.75, u * 2.8, 0)
    ctx.stroke()
    ctx.restore()
  }

  function star(x: number, y: number, r: number, rot: number) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5 - Math.PI / 2
      const rr = i % 2 ? r * 0.45 : r
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
    }
    ctx.closePath()
  }

  function drawItem(it: Item, now: number) {
    ctx.save()
    ctx.translate(it.x, it.y)
    ctx.rotate(it.rot)
    const r = it.r
    if (it.kind === 'coal') {
      ctx.fillStyle = css(pal.coal)
      ctx.beginPath()
      it.shape.forEach((s, i) => {
        const a = (i / it.shape.length) * Math.PI * 2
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
    } else if (it.kind === 'star') {
      ctx.rotate(-it.rot + now / 400)
      ctx.shadowColor = css(pal.gold)
      ctx.shadowBlur = 18 + Math.sin(now / 120) * 6
      ctx.fillStyle = css(pal.gold)
      star(0, 0, r * 1.15, 0)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = css(mix(pal.gold, pal.snow, 0.55))
      star(-r * 0.12, -r * 0.12, r * 0.5, 0)
      ctx.fill()
    } else {
      const w = r * 2
      const h = it.kind === 'big' ? r * 1.7 : r * 1.9
      ctx.fillStyle = css(it.color)
      ctx.beginPath()
      ctx.roundRect(-w / 2, -h / 2, w, h, r * 0.18)
      ctx.fill()
      ctx.fillStyle = css(mix(it.color, pal.ink, 0.22))
      ctx.fillRect(w * 0.18, -h / 2 + 2, w * 0.32 - 2, h - 4)
      ctx.fillStyle = css(it.ribbon)
      ctx.fillRect(-w * 0.09, -h / 2, w * 0.18, h)
      ctx.fillRect(-w / 2, -h * 0.09, w, h * 0.18)
      // Bow.
      ctx.beginPath()
      ctx.ellipse(-r * 0.38, -h / 2 - r * 0.18, r * 0.38, r * 0.22, -0.5, 0, Math.PI * 2)
      ctx.ellipse(r * 0.38, -h / 2 - r * 0.18, r * 0.38, r * 0.22, 0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = css(mix(it.ribbon, pal.ink, 0.2))
      ctx.beginPath()
      ctx.arc(0, -h / 2 - r * 0.12, r * 0.14, 0, Math.PI * 2)
      ctx.fill()
      if (it.kind === 'small') {
        ctx.fillStyle = css(pal.snow, 0.85)
        star(-w * 0.28, h * 0.25, r * 0.2, now / 300)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  function drawElf(now: number) {
    const hatColor = pal.hats[hatKey] ?? pal.red
    const u = elfH / 130
    const x = elf.x
    const y = groundY + 2
    const step = Math.sin(elf.walk * 2.4)
    const moving = Math.min(1, Math.abs(lean) * 3)

    ctx.fillStyle = css(pal.ink, 0.22)
    ctx.beginPath()
    ctx.ellipse(x, y, 30 * u * elf.sack, 6 * u, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1 / Math.sqrt(elf.squash), elf.squash)
    ctx.rotate(lean * 0.1)
    if (elf.sad > 0) ctx.translate(Math.sin(now / 25) * 2, 0)

    // Legs and curly boots.
    const leg = mix(pal.green, pal.ink, 0.45)
    for (const s of [-1, 1]) {
      const lift = s * step * moving * 5 * u
      ctx.fillStyle = css(leg)
      ctx.fillRect(s * 9 * u - 4 * u, -28 * u - Math.min(0, lift), 8 * u, 26 * u)
      ctx.fillStyle = css(mix(pal.red, pal.ink, 0.3))
      ctx.beginPath()
      ctx.ellipse(s * 11 * u, -3 * u - Math.max(0, lift), 9 * u, 5 * u, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = css(pal.gold)
      ctx.beginPath()
      ctx.arc(s * 20 * u, -7 * u - Math.max(0, lift), 2.4 * u, 0, Math.PI * 2)
      ctx.fill()
    }

    // Tunic, fur hem and belt.
    ctx.fillStyle = css(pal.green)
    ctx.beginPath()
    ctx.moveTo(-22 * u, -24 * u)
    ctx.lineTo(22 * u, -24 * u)
    ctx.lineTo(14 * u, -62 * u)
    ctx.lineTo(-14 * u, -62 * u)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = css(pal.snow)
    ctx.beginPath()
    ctx.roundRect(-23 * u, -30 * u, 46 * u, 8 * u, 4 * u)
    ctx.fill()
    ctx.fillStyle = css(mix(pal.wood, pal.ink, 0.3))
    ctx.fillRect(-17 * u, -46 * u, 34 * u, 6 * u)
    ctx.strokeStyle = css(pal.gold)
    ctx.lineWidth = 2 * u
    ctx.strokeRect(-4 * u, -47 * u, 8 * u, 8 * u)

    // Arms up, holding the sack over the head.
    const sw = sackWidth()
    const handY = -104 * u
    ctx.strokeStyle = css(pal.green)
    ctx.lineWidth = 7 * u
    ctx.lineCap = 'round'
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * 12 * u, -58 * u)
      ctx.quadraticCurveTo(s * 24 * u, -76 * u, s * (sw / 2 - 4 * u), handY)
      ctx.stroke()
    }

    // Head, ears, face.
    const hy = -74 * u
    ctx.fillStyle = css(pal.skin)
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * 11 * u, hy - 3 * u)
      ctx.lineTo(s * 25 * u, hy - 12 * u)
      ctx.lineTo(s * 12 * u, hy + 5 * u)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(0, hy, 14 * u, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(pal.red, 0.3)
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(s * 8 * u, hy + 4 * u, 3.4 * u, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = css(pal.ink)
    ctx.strokeStyle = css(pal.ink)
    ctx.lineWidth = 2 * u
    const blink = Math.sin(now / 1700) > 0.985
    for (const s of [-1, 1]) {
      if (elf.sad > 0) {
        ctx.beginPath()
        ctx.moveTo(s * 5 * u - 2.5 * u, hy - 3 * u)
        ctx.lineTo(s * 5 * u + 2.5 * u, hy + 1 * u)
        ctx.moveTo(s * 5 * u + 2.5 * u, hy - 3 * u)
        ctx.lineTo(s * 5 * u - 2.5 * u, hy + 1 * u)
        ctx.stroke()
      } else if (blink) {
        ctx.fillRect(s * 5 * u - 2.5 * u, hy - 1.5 * u, 5 * u, 1.4 * u)
      } else {
        ctx.beginPath()
        ctx.arc(s * 5 * u + lean * 1.5 * u, hy - 1 * u, 2.3 * u, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.beginPath()
    if (elf.sad > 0) ctx.arc(0, hy + 9 * u, 4 * u, Math.PI * 1.15, Math.PI * 1.85)
    else ctx.arc(0, hy + 3 * u, 5 * u, Math.PI * 0.15, Math.PI * 0.85)
    ctx.stroke()

    // The floppy hat, its tip swinging against the run.
    const sway = -lean * 10 * u + Math.sin(now / 400) * 2 * u
    ctx.fillStyle = css(hatColor)
    ctx.beginPath()
    ctx.moveTo(-15 * u, hy - 6 * u)
    ctx.quadraticCurveTo(-6 * u, hy - 30 * u, 8 * u + sway, hy - 26 * u)
    ctx.quadraticCurveTo(22 * u + sway, hy - 22 * u, 24 * u + sway, hy - 8 * u)
    ctx.quadraticCurveTo(14 * u, hy - 16 * u, 15 * u, hy - 6 * u)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = css(pal.snow)
    ctx.beginPath()
    ctx.roundRect(-16 * u, hy - 10 * u, 32 * u, 6 * u, 3 * u)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(24 * u + sway, hy - 7 * u, 4.2 * u, 0, Math.PI * 2)
    ctx.fill()

    // The sack: an open bowl, its mouth where things land.
    const my = -128 * u
    const sackCol = power === 'big' ? mix(pal.sack, pal.gold, 0.35) : pal.sack
    if (power === 'big') {
      ctx.shadowColor = css(pal.gold)
      ctx.shadowBlur = 16
    }
    ctx.fillStyle = css(sackCol)
    ctx.beginPath()
    ctx.moveTo(-sw / 2, my)
    ctx.bezierCurveTo(-sw / 2 - 4 * u, my + sw * 0.5, sw / 2 + 4 * u, my + sw * 0.5, sw / 2, my)
    ctx.closePath()
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = css(mix(sackCol, pal.ink, 0.15))
    ctx.beginPath()
    ctx.ellipse(sw * 0.12, my + sw * 0.2, sw * 0.18, sw * 0.08, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(mix(sackCol, pal.ink, 0.55))
    ctx.beginPath()
    ctx.ellipse(0, my, sw / 2, sw * 0.1, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = css(mix(sackCol, pal.snow, 0.3))
    ctx.lineWidth = 3 * u
    ctx.stroke()
    ctx.fillStyle = css(pal.skin)
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(s * (sw / 2 - 4 * u), handY, 4.5 * u, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function drawParticles() {
    for (const p of parts) {
      const a = 1 - p.life / p.max
      if (p.kind === 'text') {
        const pop = Math.min(1, p.life * 8)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(0.6 + pop * 0.4 + (1 - pop) * 0.6, 0.6 + pop * 0.4 + (1 - pop) * 0.6)
        ctx.font = `700 ${Math.round(p.size)}px ${FONT}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        ctx.lineWidth = Math.max(3, p.size * 0.18)
        ctx.strokeStyle = css(pal.ink, a * 0.75)
        ctx.strokeText(p.text!, 0, 0)
        ctx.fillStyle = css(p.color, a)
        ctx.fillText(p.text!, 0, 0)
        ctx.restore()
        continue
      }
      ctx.fillStyle = css(p.color, p.kind === 'dust' || p.kind === 'puff' ? a * 0.6 : a)
      if (p.kind === 'confetti') {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, (p.size / 2) * Math.abs(Math.cos(p.rot * 1.7)) + 1)
        ctx.restore()
      } else if (p.kind === 'spark') {
        star(p.x, p.y, p.size * 1.6, p.rot)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  function draw(now: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(bg, 0, 0)
    const sx = shake ? rand(-shake, shake) : 0
    const sy = shake ? rand(-shake, shake) : 0
    ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr)

    // Twinkling stars in the sky.
    if (pal.dark) {
      for (let i = 0; i < 40; i++) {
        const x = ((i * 137.5) % 100) / 100 * W
        const y = ((i * 71.3) % 55) / 100 * H
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(now / 900 + i))
        ctx.fillStyle = css(pal.snow, tw * 0.8)
        ctx.fillRect(x, y, 1.6, 1.6)
      }
    }
    for (const f of flakes) {
      if (f.near) continue
      ctx.fillStyle = css(pal.snow, 0.7)
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    drawSleigh(now)
    for (const it of items) drawItem(it, now)
    drawElf(now)
    drawParticles()
    for (const f of flakes) {
      if (!f.near) continue
      ctx.fillStyle = css(pal.snow, 0.9)
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // "Ready… Go!" at the start of a round.
    if ((mode === 'play' || mode === 'paused') && t < 0.6) {
      const text = t < 0 ? label.ready : label.go
      const k = t < 0 ? (t + READY) / READY : t / 0.6
      ctx.save()
      ctx.translate(W / 2, H * 0.45)
      const s = t < 0 ? 1 + Math.sin(k * Math.PI * 2) * 0.04 : 1 + k * 0.5
      ctx.scale(s, s)
      ctx.font = `700 ${Math.round(unit * 3.4)}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.lineWidth = unit * 0.5
      const a = t < 0 ? 1 : 1 - k
      ctx.strokeStyle = css(pal.ink, a * 0.8)
      ctx.strokeText(text, 0, 0)
      ctx.fillStyle = css(t < 0 ? pal.snow : pal.gold, a)
      ctx.fillText(text, 0, 0)
      ctx.restore()
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (power === 'slow') {
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75)
      v.addColorStop(0, css(pal.blue, 0))
      v.addColorStop(1, css(pal.blue, 0.35))
      ctx.fillStyle = v
      ctx.fillRect(0, 0, W, H)
    }
    if (flash > 0) {
      ctx.fillStyle = css(flashColor, flash * 0.6)
      ctx.fillRect(0, 0, W, H)
    }
  }

  /* ---------- the loop ---------- */

  let last = performance.now()
  let raf = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let hudAt = 0
  let alive = true
  // A hidden frame gets no animation frames, so keep going on a slow timer there.
  const next = () => {
    if (!alive) return
    if (document.hidden) timer = setTimeout(() => frame(performance.now()), 100)
    else raf = requestAnimationFrame(frame)
  }
  function frame(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    step(dt, now)
    draw(now)
    if (now - hudAt > 50 && (mode === 'play' || mode === 'paused')) {
      hudAt = now
      onHud({
        score,
        combo,
        mult: Math.min(5, 1 + Math.floor(combo / 5)),
        lives,
        left: Math.max(0, ROUND - Math.max(0, t)),
        power,
        powerLeft: power ? clamp((powerUntil - t) / POWER_TIME[power], 0, 1) : 0,
      })
    }
    next()
  }

  const watch = new ResizeObserver(resize)
  watch.observe(host)
  resize()
  frame(performance.now())

  return {
    play() {
      reset()
      mode = 'play'
    },
    pause(on: boolean) {
      if (mode === 'play' && on) mode = 'paused'
      else if (mode === 'paused' && !on) mode = 'play'
    },
    toMenu() {
      mode = 'attract'
      items = []
      power = null
    },
    get mode() {
      return mode
    },
    get palette() {
      return pal
    },
    setHat(h: string) {
      hatKey = h
      elf.squash = 0.85
      burst(elf.x, mouthY() + elfH * 0.3, 14, 'spark', [pal.hats[h] ?? pal.gold, pal.snow], 200)
    },
    setWords(w: EngineWords) {
      label = w
    },
    retheme() {
      pal = readPalette(host)
      paintBackground()
    },
    key(name: 'left' | 'right', down: boolean) {
      if (down) keys.add(name)
      else keys.delete(name)
    },
    pointTo(clientX: number | null) {
      if (clientX === null) return
      const r = host.getBoundingClientRect()
      elf.target = clamp(clientX - r.left, 0, W)
    },
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      watch.disconnect()
    },
  }
}

export type Engine = ReturnType<typeof createEngine>
