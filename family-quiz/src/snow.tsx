import * as React from 'react'

/*
 * Snow that falls behind the stage, and a burst of paper stars for the winner. Both draw on a
 * canvas with colours read from the page's theme (the `--xmas-*` variables), so they follow
 * light and dark mode.
 */

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  sway: number
  phase: number
}
interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  spin: number
  angle: number
  size: number
  color: string
  star: boolean
}

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The theme colour a CSS variable stands for, as the canvas can paint it. */
const themeColor = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim()

/** Whether the theme is light: the lightness of its `--background` token (an HSL triplet). */
const lightTheme = (el: Element) => {
  const l = parseFloat(getComputedStyle(el).getPropertyValue('--background').trim().split(/\s+/)[2] ?? '')
  return Number.isNaN(l) || l > 50
}

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, el: HTMLCanvasElement) => void) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const drawRef = React.useRef(draw)
  drawRef.current = draw
  React.useEffect(() => {
    const el = ref.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let raf = 0
    let last = performance.now()
    let w = 0
    let h = 0
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = el.clientWidth
      h = el.clientHeight
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      drawRef.current(ctx, w, h, dt, el)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])
  return ref
}

export function Snow({ density = 1 }: { density?: number }) {
  const flakes = React.useRef<Flake[]>([])
  const color = React.useRef({ value: '', alpha: 1, at: 0 })
  const still = React.useMemo(reduced, [])
  // The snow fades in, so it settles on the theme before it shows.
  const born = React.useRef(performance.now())
  const ref = useCanvas((ctx, w, h, dt, el) => {
    const want = Math.round(((w * h) / 9000) * density)
    while (flakes.current.length < want)
      flakes.current.push({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.6, speed: 14 + Math.random() * 34, sway: 8 + Math.random() * 18, phase: Math.random() * 6.28 })
    flakes.current.length = Math.min(flakes.current.length, want)
    // Read the theme twice a second, so a switch to dark mode turns the snow with it.
    const now = performance.now()
    if (now - color.current.at > 500) {
      const light = lightTheme(el)
      const value = themeColor(el, light ? '--xmas-snow-day' : '--xmas-snow-night')
      // Until the theme has reached the page, wait for it rather than paint the canvas default.
      if (!value || !CSS.supports('color', value)) return
      color.current = { value, alpha: light ? 0.45 : 0.85, at: now }
    }
    ctx.fillStyle = color.current.value
    const fade = Math.min(1, Math.max(0, (now - born.current - 1200) / 1500))
    const t = now / 1000
    for (const f of flakes.current) {
      if (!still) {
        f.y += f.speed * dt * (0.6 + f.r / 4)
        if (f.y > h + 4) {
          f.y = -4
          f.x = Math.random() * w
        }
      }
      const x = f.x + Math.sin(t * 0.6 + f.phase) * f.sway
      ctx.globalAlpha = fade * color.current.alpha * (0.35 + f.r / 6)
      ctx.beginPath()
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  })
  return <canvas ref={ref} className="fq-snow" aria-hidden="true" />
}

const PALETTE = ['--xmas-red', '--xmas-green', '--xmas-gold', '--xmas-snow', '--xmas-berry']

function starPath(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.42 : size
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.closePath()
}

/** Paper stars and ribbons that burst from the top each time `burst` changes. */
export function Burst({ burst }: { burst: number }) {
  const pieces = React.useRef<Piece[]>([])
  const pending = React.useRef(0)
  React.useEffect(() => {
    if (burst > 0 && !reduced()) pending.current += 1
  }, [burst])
  const ref = useCanvas((ctx, w, h, dt, el) => {
    const colors = pending.current > 0 ? PALETTE.map((name) => themeColor(el, name)).filter((c) => CSS.supports('color', c)) : []
    if (colors.length > 0) {
      pending.current = 0
      for (let i = 0; i < 160; i++)
        pieces.current.push({
          x: w / 2 + (Math.random() - 0.5) * w * 0.3,
          y: h * 0.32,
          vx: (Math.random() - 0.5) * 760,
          vy: -260 - Math.random() * 520,
          spin: (Math.random() - 0.5) * 10,
          angle: Math.random() * 6.28,
          size: 5 + Math.random() * 7,
          color: colors[i % colors.length],
          star: i % 3 === 0,
        })
    }
    pieces.current = pieces.current.filter((p) => p.y < h + 30)
    for (const p of pieces.current) {
      p.vy += 620 * dt
      p.vx *= 1 - 0.9 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.angle += p.spin * dt
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.fillStyle = p.color
      if (p.star) {
        starPath(ctx, p.size)
        ctx.fill()
      } else ctx.fillRect(-p.size / 2, -p.size / 5, p.size, (p.size * 2) / 5)
      ctx.restore()
    }
  })
  return <canvas ref={ref} className="fq-burst" aria-hidden="true" />
}
