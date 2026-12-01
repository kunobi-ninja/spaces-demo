/*
 * The game's colours, all read from the Kunobi theme at runtime: each token is resolved by the
 * browser (getComputedStyle), turned into numbers once, and mixed here. Nothing is hard-coded, so
 * the scene follows the light and dark themes. `readPalette` runs again when the theme changes.
 */

export type RGB = [number, number, number]

/** The hat colours an elf can pick, as theme token names (stored as is in the leaderboard). */
export const HATS = ['destructive', 'success', 'info', 'warning', 'chart-4', 'chart-1'] as const
export type Hat = string

/** A theme token as a CSS colour, with a fallback for themes that lack the higher chart colours. */
export const tokenCss = (token: string) => (/^chart-[6-9]$/.test(token) ? `hsl(var(--${token}, var(--chart-1)))` : `hsl(var(--${token}))`)

export interface Palette {
  dark: boolean
  ink: RGB
  snow: RGB
  skyTop: RGB
  skyBottom: RGB
  moon: RGB
  red: RGB
  green: RGB
  gold: RGB
  blue: RGB
  gifts: RGB[]
  coal: RGB
  sack: RGB
  skin: RGB
  wood: RGB
  roof: RGB
  hats: Record<string, RGB>
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const css = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha})`
const lum = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255

/** Resolves CSS colours (with theme variables) to numbers, through `host` (an element in the page). */
function resolver(host: HTMLElement) {
  const probe = document.createElement('span')
  probe.style.display = 'none'
  host.appendChild(probe)
  const cnv = document.createElement('canvas')
  cnv.width = cnv.height = 1
  const ctx = cnv.getContext('2d', { willReadFrequently: true })!
  const read = (value: string, fallback: RGB): RGB => {
    probe.style.color = ''
    probe.style.color = value
    const computed = getComputedStyle(probe).color
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = computed
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    return d[3] === 0 ? fallback : [d[0], d[1], d[2]]
  }
  return { read, done: () => probe.remove() }
}

export function readPalette(host: HTMLElement): Palette {
  const { read, done } = resolver(host)
  const bg = read('hsl(var(--background))', [250, 250, 250])
  const fg = read('hsl(var(--foreground))', [10, 10, 10])
  const t = (name: string, fallback: RGB) => read(tokenCss(name), fallback)
  const red = t('destructive', fg)
  const green = t('success', fg)
  const gold = t('warning', fg)
  const blue = t('info', fg)
  const charts = [1, 2, 3, 4, 5].map((n) => t(`chart-${n}`, gold))
  const hats: Record<string, RGB> = {}
  for (const h of HATS) hats[h] = t(h, red)
  done()

  const dark = lum(bg) < 0.5
  const ink = dark ? bg : fg
  const snow = dark ? fg : bg
  return {
    dark,
    ink,
    snow,
    // A deep winter sky in both themes: night in dark mode, a blue dusk in light mode.
    skyTop: mix(blue, ink, dark ? 0.78 : 0.55),
    skyBottom: dark ? mix(blue, ink, 0.45) : mix(blue, snow, 0.35),
    moon: mix(gold, snow, 0.7),
    red,
    green,
    gold,
    blue,
    gifts: [red, green, blue, ...charts, mix(red, snow, 0.35)].filter((c) => Math.abs(lum(c) - lum(snow)) > 0.12),
    coal: mix(ink, snow, dark ? 0.08 : 0.14),
    sack: mix(gold, ink, 0.55),
    skin: mix(gold, snow, 0.72),
    wood: mix(gold, ink, 0.68),
    roof: mix(red, ink, dark ? 0.45 : 0.3),
    hats,
  }
}
