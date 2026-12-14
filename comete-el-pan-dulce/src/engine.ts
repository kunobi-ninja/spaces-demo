import type { FaceState } from './camera'
import { item, ITEMS, KINDS, type Kind } from './items'
import { css, mix, readPalette, type Palette, type RGB } from './palette'
import { sfxBounce, sfxChomp, sfxCoal, sfxEnd, sfxStar } from './sound'

/*
 * The game, on one 2D canvas: treats and coal fall over a Christmas table, and a big hungry face
 * at the bottom eats them. With a finger (or the keys) the face follows you and its mouth is always
 * open, so you dodge the coal. With the camera, it is your face: lean to move, open your mouth to
 * eat, and keep it shut when coal comes. A round lasts ROUND seconds or LIVES lumps of coal.
 * Between rounds the table plays by itself behind the menus. React owns the menus; this file owns
 * everything that moves and reports the HUD and the result.
 */

export const ROUND = 50
export const LIVES = 3
/** How long a golden star doubles every point. */
export const STAR_SECONDS = 6
/** Treats in a row for each step of the multiplier, and its top. */
const STREAK_STEP = 5
const MAX_MULT = 4
const READY = 1.3

export type Control = 'finger' | 'camera'
export interface Result {
  score: number
  eaten: number
  bestStreak: number
  stars: number
  reason: 'time' | 'coal'
}
export interface Hud {
  score: number
  streak: number
  mult: number
  lives: number
  left: number
  double: boolean
  faceSeen: boolean
  mouthOpen: boolean
}
export interface EngineWords {
  ready: string
  go: string
  yum: string
  ouch: string
  dodged: string
  double: string
  faster: string
}

interface Falling {
  kind: Kind
  x: number
  y: number
  vx: number
  vy: number
  r: number
  rot: number
  vr: number
  /** Bounced off a closed mouth: it flies away and is no longer eaten. */
  bounced: boolean
  /** Eaten: it leaves on this frame. */
  gone: boolean
}
interface Bit {
  kind: 'crumb' | 'smoke' | 'text' | 'spark'
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: RGB
  text?: string
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const FONT = 'Parkinsans, Figtree, system-ui, sans-serif'

const TIMED = KINDS.filter((k) => 'every' in ITEMS[k].rarity)
const CHANCED = KINDS.filter((k) => 'chance' in ITEMS[k].rarity)
const WEIGHTED = KINDS.filter((k) => 'weight' in ITEMS[k].rarity)
const rarity = (k: Kind) => ITEMS[k].rarity as { weight?: number; chance?: [number, number]; every?: [number, number] }
const nextIn = (k: Kind) => rand(...(rarity(k).every ?? [12, 18]))

export interface EngineOptions {
  canvas: HTMLCanvasElement
  host: HTMLElement
  face: FaceState
  words: EngineWords
  onHud: (hud: Hud) => void
  onEnd: (result: Result) => void
}

/** A Santa hat over a face of radius `r` centred on (x, y), tipped by `tilt`. */
export function drawHat(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, pal: Palette, tilt = 0) {
  ctx.save()
  ctx.translate(x, y - r * 0.62)
  ctx.rotate(tilt - 0.12)
  ctx.fillStyle = css(pal.red)
  ctx.beginPath()
  ctx.moveTo(-r * 0.95, r * 0.1)
  ctx.quadraticCurveTo(-r * 0.5, -r * 1.25, r * 0.55, -r * 1.05)
  ctx.quadraticCurveTo(r * 1.05, -r * 0.9, r * 1.15, -r * 0.35)
  ctx.quadraticCurveTo(r * 0.7, -r * 0.6, r * 0.9, r * 0.1)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = css(mix(pal.red, pal.ink, 0.25))
  ctx.beginPath()
  ctx.moveTo(r * 0.1, -r * 0.95)
  ctx.quadraticCurveTo(r * 0.8, -r * 0.85, r * 1.15, -r * 0.35)
  ctx.quadraticCurveTo(r * 0.6, -r * 0.7, r * 0.1, -r * 0.95)
  ctx.fill()
  ctx.fillStyle = css(pal.snow)
  ctx.beginPath()
  ctx.roundRect(-r * 1.02, -r * 0.08, r * 2.04, r * 0.36, r * 0.18)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(r * 1.15, -r * 0.35, r * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** The player's own face from the camera picture, in a circle of radius `r`, with the hat. Returns false without a face. */
export function drawCameraFace(ctx: CanvasRenderingContext2D, face: FaceState, x: number, y: number, r: number, pal: Palette, open: boolean) {
  const pic = face.picture
  const f = face.face
  if (!pic || !f || !pic.width) return false
  const half = f.size * 0.62
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = css(pal.skin)
  ctx.fill()
  ctx.drawImage(pic, f.x - half, f.y - half * 0.92, half * 2, half * 2, x - r, y - r, r * 2, r * 2)
  ctx.restore()
  ctx.lineWidth = Math.max(3, r * 0.08)
  ctx.strokeStyle = css(open ? pal.gold : pal.snow)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  drawHat(ctx, x, y, r, pal)
  return true
}

export function createEngine({ canvas, host, face, words, onHud, onEnd }: EngineOptions) {
  const ctx = canvas.getContext('2d')!
  const bg = document.createElement('canvas')
  const shot = document.createElement('canvas')
  let pal: Palette = readPalette(host)
  let label = words

  let W = 400
  let H = 700
  let dpr = 1
  let R = 60
  let eaterY = 600

  let mode: 'attract' | 'play' | 'paused' | 'over' = 'attract'
  let control: Control = 'finger'
  let t = 0
  let score = 0
  let streak = 0
  let bestStreak = 0
  let eaten = 0
  let stars = 0
  let lives = LIVES
  let doubleUntil = 0
  let spawnIn = 0
  const timers: Partial<Record<Kind, number>> = Object.fromEntries(TIMED.map((k) => [k, nextIn(k)]))
  let shake = 0
  let flash = 0
  let saidFaster = false
  let shotAmount = -1

  const eater = { x: 200, target: null as number | null, mouth: 1, chew: 0, sad: 0, keys: { left: false, right: false } }
  let falling: Falling[] = []
  let bits: Bit[] = []
  let lastHud = ''

  function resize() {
    const rect = host.getBoundingClientRect()
    W = Math.max(280, rect.width)
    H = Math.max(420, rect.height)
    dpr = Math.min(2, globalThis.devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    R = clamp(Math.min(W * 0.15, H * 0.085), 40, 78)
    eaterY = H - R - Math.max(28, H * 0.06)
    eater.x = clamp(eater.x, R, W - R)
    paintBackground()
  }

  /** The wall, the garland of lights and the tablecloth: drawn once per size and theme. */
  function paintBackground() {
    bg.width = canvas.width
    bg.height = canvas.height
    const b = bg.getContext('2d')!
    b.setTransform(dpr, 0, 0, dpr, 0, 0)
    const g = b.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, css(pal.wallTop))
    g.addColorStop(1, css(pal.wallBottom))
    b.fillStyle = g
    b.fillRect(0, 0, W, H)
    // Wallpaper: faint diamonds.
    b.fillStyle = css(pal.snow, 0.04)
    for (let y = 30; y < H; y += 44)
      for (let x = (y / 44) % 2 ? 22 : 0; x < W + 22; x += 44) {
        b.beginPath()
        b.moveTo(x, y - 7)
        b.lineTo(x + 5, y)
        b.lineTo(x, y + 7)
        b.lineTo(x - 5, y)
        b.fill()
      }
    // The tablecloth, checked, under the eater.
    const top = eaterY + R * 0.55
    const size = Math.max(18, W / 14)
    for (let y = top, row = 0; y < H; y += size, row++)
      for (let x = 0, col = 0; x < W; x += size, col++) {
        b.fillStyle = css((row + col) % 2 ? pal.cloth : pal.clothAlt)
        b.fillRect(x, y, size + 1, size + 1)
      }
    b.fillStyle = css(pal.ink, 0.25)
    b.fillRect(0, top, W, 4)
  }

  function drawLights(now: number) {
    const n = Math.max(6, Math.round(W / 46))
    ctx.strokeStyle = css(mix(pal.green, pal.ink, 0.45))
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i <= n * 4; i++) {
      const x = (i / (n * 4)) * W
      ctx.lineTo(x, 14 + Math.sin((i / (n * 4)) * Math.PI * n) * 7 + 6)
    }
    ctx.stroke()
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * W
      const y = 14 + Math.sin(((i + 0.5) / n) * Math.PI * n) * 7 + 14
      const c = pal.lights[i % pal.lights.length]
      const glow = 0.55 + 0.45 * Math.sin(now / 350 + i * 1.7)
      ctx.fillStyle = css(c, 0.25 * glow)
      ctx.beginPath()
      ctx.arc(x, y, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = css(mix(c, pal.snow, 0.25 * glow))
      ctx.beginPath()
      ctx.ellipse(x, y, 4.5, 6.5, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  function spawn(kind: Kind) {
    const def = item(kind)
    const r = clamp(W * 0.045, 15, 26) * def.size
    const k = mode === 'play' ? clamp(t / ROUND, 0, 1) : 0.2
    const speed = H * (0.26 + 0.24 * k) * def.fall * (mode === 'play' ? 1 : 0.6)
    falling.push({ kind, x: rand(r + 6, W - r - 6), y: -r * 1.5, vx: rand(-14, 14), vy: speed, r, rot: rand(-0.4, 0.4), vr: rand(-1.4, 1.4), bounced: false, gone: false })
  }

  function pickKind(): Kind {
    const k = mode === 'play' ? clamp(t / ROUND, 0, 1) : 0.3
    for (const kind of CHANCED) {
      const [a, b] = rarity(kind).chance!
      if (Math.random() < lerp(a, b, k)) return kind
    }
    const total = WEIGHTED.reduce((s, kind) => s + rarity(kind).weight!, 0)
    let roll = Math.random() * total
    for (const kind of WEIGHTED) if ((roll -= rarity(kind).weight!) <= 0) return kind
    return WEIGHTED[0]
  }

  function pop(x: number, y: number, text: string, color: RGB, size = 22) {
    bits.push({ kind: 'text', x, y, vx: 0, vy: -60, life: 0, max: 0.9, size, color, text })
  }
  function burst(kind: Bit['kind'], x: number, y: number, color: RGB, n: number) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2)
      const s = rand(60, kind === 'smoke' ? 120 : 260)
      bits.push({ kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0, max: rand(0.4, 0.9), size: rand(2, kind === 'smoke' ? 10 : 5), color })
    }
  }

  const mult = () => Math.min(MAX_MULT, 1 + Math.floor(streak / STREAK_STEP))
  const mouthOpen = () => (control === 'camera' && mode === 'play' ? face.seen && face.open : true)

  function eat(f: Falling) {
    const def = item(f.kind)
    const double = t < doubleUntil ? 2 : 1
    eater.chew = 1
    if (def.effect === 'coal') {
      lives--
      streak = 0
      shake = 0.45
      flash = 0.5
      eater.sad = 1.2
      sfxCoal()
      burst('smoke', f.x, f.y, pal.coal, 14)
      pop(f.x, f.y - 20, label.ouch, pal.red, 26)
      if (lives <= 0) end('coal')
      return
    }
    eaten++
    streak++
    bestStreak = Math.max(bestStreak, streak)
    if (def.effect === 'star') {
      stars++
      doubleUntil = t + STAR_SECONDS
      sfxStar()
      burst('spark', f.x, f.y, pal.gold, 24)
      pop(W / 2, H * 0.35, label.double, pal.gold, 34)
    } else sfxChomp(streak)
    const points = def.points * mult() * double
    if (mode === 'play') score += points
    burst('crumb', f.x, f.y, def.effect === 'star' ? pal.gold : pal.crust, 8)
    pop(f.x, f.y - 16, `+${points}`, pal.snow)
    if (streak > 0 && streak % 10 === 0) pop(eater.x, eaterY - R * 2, label.yum, pal.gold, 30)
  }

  function bounce(f: Falling) {
    f.bounced = true
    f.vy = -Math.abs(f.vy) * 0.55
    f.vx = (f.x < eater.x ? -1 : 1) * rand(120, 220)
    f.vr *= 4
    if (item(f.kind).effect === 'coal') pop(f.x, f.y - 20, label.dodged, pal.green, 24)
    else {
      streak = 0
      sfxBounce()
    }
  }

  /** In camera mode, keep the picture of the widest-open mouth of the round for the end card. */
  function keepShot() {
    if (control !== 'camera' || !face.seen || !face.picture || !face.face) return
    if (face.amount <= shotAmount + 0.01) return
    shotAmount = face.amount
    const size = 320
    shot.width = shot.height = size
    const s = shot.getContext('2d')!
    s.clearRect(0, 0, size, size)
    drawCameraFace(s, face, size / 2, size * 0.64, size * 0.3, pal, true)
  }

  function end(reason: Result['reason']) {
    if (mode !== 'play') return
    mode = 'over'
    sfxEnd()
    emitHud(true)
    onEnd({ score, eaten, bestStreak, stars, reason })
  }

  function emitHud(force = false) {
    const hud: Hud = {
      score,
      streak,
      mult: mult(),
      lives,
      left: Math.max(0, ROUND - Math.max(0, t)),
      double: t < doubleUntil,
      faceSeen: control !== 'camera' || face.seen,
      mouthOpen: mouthOpen(),
    }
    const key = `${hud.score}|${hud.streak}|${hud.lives}|${Math.ceil(hud.left * 4)}|${hud.double}|${hud.faceSeen}|${hud.mouthOpen}`
    if (force || key !== lastHud) {
      lastHud = key
      onHud(hud)
    }
  }

  function update(dt: number, now: number) {
    const playing = mode === 'play'
    if (playing) {
      t += dt
      if (t >= ROUND) return end('time')
      if (!saidFaster && t > ROUND * 0.6) {
        saidFaster = true
        pop(W / 2, H * 0.3, label.faster, pal.snow, 30)
      }
    }
    // Where the eater goes.
    if (playing && control === 'camera' && face.seen) eater.target = face.x * W
    else if (eater.keys.left || eater.keys.right) eater.target = eater.x + (eater.keys.right ? 1 : -1) * W * 0.9 * dt * 2
    else if (mode === 'attract') {
      const next = falling.filter((f) => item(f.kind).effect !== 'coal' && !f.bounced).sort((a, b) => b.y - a.y)[0]
      eater.target = next ? next.x : W / 2 + Math.sin(now / 1500) * W * 0.25
    }
    if (eater.target != null) eater.x = lerp(eater.x, clamp(eater.target, R, W - R), clamp(dt * (control === 'camera' ? 10 : 16), 0, 1))
    const open = mouthOpen()
    eater.mouth = lerp(eater.mouth, open ? 1 : 0, clamp(dt * 14, 0, 1))
    eater.chew = Math.max(0, eater.chew - dt * 4)
    eater.sad = Math.max(0, eater.sad - dt)

    // Drops.
    if (playing && t >= 0) {
      spawnIn -= dt
      if (spawnIn <= 0) {
        spawn(pickKind())
        spawnIn = lerp(0.8, 0.4, clamp(t / ROUND, 0, 1)) * rand(0.8, 1.2)
      }
      for (const kind of TIMED) {
        timers[kind]! -= dt
        if (timers[kind]! <= 0) {
          spawn(kind)
          timers[kind] = nextIn(kind)
        }
      }
    } else if (mode === 'attract') {
      spawnIn -= dt
      if (spawnIn <= 0) {
        spawn(pickKind())
        spawnIn = rand(0.7, 1.2)
      }
    }

    const mouthY = eaterY + R * 0.2
    for (const f of falling) {
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.rot += f.vr * dt
      if (f.bounced) f.vy += 900 * dt
      else if (f.x < f.r || f.x > W - f.r) f.vx = -f.vx
      if (!f.bounced && mode !== 'over' && mode !== 'paused' && Math.hypot(f.x - eater.x, f.y - mouthY) < R * 0.85 + f.r * 0.5) {
        if (mode === 'attract' || open) {
          f.gone = true
          if (mode === 'play') eat(f)
          else eater.chew = 1
        } else bounce(f)
      }
    }
    falling = falling.filter((f) => {
      if (f.gone) return false
      if (f.y - f.r > H || f.x < -60 || f.x > W + 60) {
        // A treat that fell past the table breaks the streak.
        if (playing && !f.bounced && item(f.kind).effect !== 'coal') streak = 0
        return false
      }
      return true
    })
    for (const b of bits) {
      b.life += dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.kind !== 'text') b.vy += 500 * dt
    }
    bits = bits.filter((b) => b.life < b.max)
    shake = Math.max(0, shake - dt)
    flash = Math.max(0, flash - dt)
    if (playing) {
      keepShot()
      emitHud()
    }
  }

  function drawCartoonFace(x: number, y: number, r: number) {
    const sad = eater.sad > 0
    ctx.fillStyle = css(pal.skin)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(pal.red, 0.3)
    ctx.beginPath()
    ctx.arc(x - r * 0.55, y + r * 0.12, r * 0.18, 0, Math.PI * 2)
    ctx.arc(x + r * 0.55, y + r * 0.12, r * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = css(pal.ink)
    for (const side of [-1, 1]) {
      ctx.beginPath()
      if (sad) ctx.ellipse(x + side * r * 0.32, y - r * 0.18, r * 0.12, r * 0.04, side * 0.3, 0, Math.PI * 2)
      else ctx.ellipse(x + side * r * 0.32, y - r * 0.2, r * 0.09, r * 0.13, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    // The mouth: wide open, chewing for a moment after each bite.
    const open = eater.mouth * (1 - eater.chew * 0.6)
    const mw = r * 0.52
    const mh = r * (0.08 + 0.38 * open)
    ctx.fillStyle = css(mix(pal.red, pal.ink, 0.6))
    ctx.beginPath()
    ctx.ellipse(x, y + r * 0.38, mw, mh, 0, 0, Math.PI * 2)
    ctx.fill()
    if (open > 0.3) {
      ctx.fillStyle = css(mix(pal.red, pal.snow, 0.3))
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.38 + mh * 0.55, mw * 0.55, mh * 0.35, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = css(pal.snow)
      ctx.fillRect(x - mw * 0.45, y + r * 0.38 - mh, mw * 0.9, mh * 0.25)
    }
    drawHat(ctx, x, y, r, pal, Math.sin(t * 3) * 0.04)
  }

  function draw(now: number) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.save()
    if (shake > 0) ctx.translate(rand(-1, 1) * shake * 14, rand(-1, 1) * shake * 14)
    ctx.drawImage(bg, 0, 0, W, H)
    drawLights(now)

    for (const f of falling) {
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.rot)
      item(f.kind).draw(ctx, f.r, pal, now)
      ctx.restore()
    }

    // The eater, on the table.
    const bob = Math.sin(now / 300) * 2
    ctx.fillStyle = css(pal.ink, 0.25)
    ctx.beginPath()
    ctx.ellipse(eater.x, eaterY + R * 0.98, R * 0.9, R * 0.18, 0, 0, Math.PI * 2)
    ctx.fill()
    const live = control === 'camera' && mode !== 'attract' && drawCameraFace(ctx, face, eater.x, eaterY + bob, R, pal, eater.mouth > 0.5)
    if (!live) drawCartoonFace(eater.x, eaterY + bob, R)

    for (const b of bits) {
      const a = 1 - b.life / b.max
      if (b.kind === 'text') {
        ctx.font = `800 ${b.size}px ${FONT}`
        ctx.textAlign = 'center'
        ctx.lineWidth = 5
        ctx.strokeStyle = css(pal.ink, a * 0.7)
        ctx.strokeText(b.text!, b.x, b.y)
        ctx.fillStyle = css(b.color, a)
        ctx.fillText(b.text!, b.x, b.y)
      } else {
        ctx.fillStyle = css(b.color, b.kind === 'smoke' ? a * 0.5 : a)
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.size * (b.kind === 'smoke' ? 2 - a : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    }

    if (mode === 'play' && t < 0) {
      const word = t < -READY / 2 ? label.ready : label.go
      ctx.font = `800 ${Math.round(clamp(W * 0.12, 34, 64))}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.lineWidth = 8
      ctx.strokeStyle = css(pal.ink, 0.6)
      ctx.strokeText(word, W / 2, H * 0.42)
      ctx.fillStyle = css(pal.gold)
      ctx.fillText(word, W / 2, H * 0.42)
    }
    ctx.restore()
    if (flash > 0) {
      ctx.fillStyle = css(pal.red, flash * 0.35)
      ctx.fillRect(0, 0, W, H)
    }
  }

  let raf = 0
  let last = performance.now()
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (mode !== 'paused') update(dt, now)
    draw(now)
    raf = requestAnimationFrame(frame)
  }

  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()
  raf = requestAnimationFrame(frame)

  return {
    get palette() {
      return pal
    },
    play(how: Control) {
      control = how
      mode = 'play'
      t = -READY
      score = streak = bestStreak = eaten = stars = 0
      lives = LIVES
      doubleUntil = 0
      spawnIn = 0.2
      saidFaster = false
      shotAmount = -1
      falling = []
      bits = []
      eater.x = W / 2
      eater.target = null
      for (const k of TIMED) timers[k] = nextIn(k)
      emitHud(true)
    },
    pause(on: boolean) {
      if (mode === 'play' || mode === 'paused') mode = on ? 'paused' : 'play'
      last = performance.now()
    },
    toMenu() {
      mode = 'attract'
      control = 'finger'
      falling = []
    },
    pointTo(clientX: number) {
      if (mode !== 'play' || control === 'camera') return
      eater.target = clientX - host.getBoundingClientRect().left
    },
    key(dir: 'left' | 'right', down: boolean) {
      eater.keys[dir] = down
    },
    /** The widest-open face of the round as a picture (camera rounds only); it never leaves this device. */
    snapshot(): string | null {
      return shotAmount >= 0 && shot.width ? shot.toDataURL('image/jpeg', 0.85) : null
    },
    setWords(next: EngineWords) {
      label = next
    },
    retheme() {
      pal = readPalette(host)
      paintBackground()
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
    },
  }
}

export type Engine = ReturnType<typeof createEngine>
