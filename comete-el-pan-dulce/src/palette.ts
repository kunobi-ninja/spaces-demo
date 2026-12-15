/*
 * The game's colours, all read from the Kunobi theme when the page opens and again when the theme
 * changes: each token is resolved by the browser and mixed here, so nothing is hard-coded and the
 * kitchen follows the light and dark themes.
 */

export type RGB = [number, number, number]

export interface Palette {
  dark: boolean
  ink: RGB
  snow: RGB
  red: RGB
  green: RGB
  gold: RGB
  blue: RGB
  /** The wall behind the table, top to bottom. */
  wallTop: RGB
  wallBottom: RGB
  /** The tablecloth's two checks. */
  cloth: RGB
  clothAlt: RGB
  dough: RGB
  crust: RGB
  cookie: RGB
  coal: RGB
  /** Chocolate, and the lighter brown of its squares' edges. */
  choc: RGB
  chocLight: RGB
  /** The pan dulce's paper band. */
  paper: RGB
  skin: RGB
  lights: RGB[]
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const css = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha})`
const lum = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255

/** Resolves a CSS colour (with theme variables) to numbers, through an element in the page. */
function resolver(host: HTMLElement) {
  const probe = document.createElement('span')
  probe.style.display = 'none'
  host.appendChild(probe)
  const cnv = document.createElement('canvas')
  cnv.width = cnv.height = 1
  const ctx = cnv.getContext('2d', { willReadFrequently: true })!
  /*
   * Themes write their tokens either as bare HSL numbers or as whole colours, so each token is
   * tried both ways. The probe's background is transparent unless the value is a colour, which is
   * how a token the theme lacks falls through to the next one.
   */
  const read = (tokens: string[], fallback: RGB): RGB => {
    for (const token of tokens) {
      for (const value of [`hsl(var(${token}))`, `var(${token})`]) {
        probe.style.backgroundColor = ''
        probe.style.backgroundColor = value
        const color = getComputedStyle(probe).backgroundColor
        if (!color) continue
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        const d = ctx.getImageData(0, 0, 1, 1).data
        if (d[3] !== 0) return [d[0], d[1], d[2]]
      }
    }
    return fallback
  }
  return { read, done: () => probe.remove() }
}

export function readPalette(host: HTMLElement): Palette {
  const { read, done } = resolver(host)
  const bg = read(['--background'], [250, 250, 250])
  const fg = read(['--foreground'], [10, 10, 10])
  const red = read(['--destructive'], fg)
  const green = read(['--success'], fg)
  // Amber and orange from the status tokens: chart colours change hue from theme to theme.
  const gold = read(['--warning', '--chart-4'], fg)
  const orange = read(['--orange-accent', '--warning'], gold)
  const blue = read(['--info'], fg)
  done()
  const dark = lum(bg) < 0.5
  const ink = dark ? bg : fg
  const snow = dark ? fg : bg
  return {
    dark,
    ink,
    snow,
    red,
    green,
    gold,
    blue,
    // A warm kitchen at night: deep red-brown at the top, candle-lit near the table.
    wallTop: mix(red, ink, dark ? 0.72 : 0.6),
    wallBottom: mix(mix(red, orange, 0.35), ink, dark ? 0.5 : 0.32),
    cloth: mix(red, snow, 0.08),
    clothAlt: mix(snow, gold, 0.1),
    dough: mix(gold, snow, 0.5),
    crust: mix(mix(orange, red, 0.2), ink, 0.35),
    cookie: mix(mix(gold, orange, 0.5), ink, 0.12),
    choc: mix(mix(orange, red, 0.3), ink, 0.68),
    chocLight: mix(mix(orange, red, 0.3), ink, 0.5),
    paper: mix(snow, gold, 0.12),
    coal: mix(ink, snow, dark ? 0.08 : 0.12),
    skin: mix(gold, snow, 0.72),
    lights: [red, gold, green, blue],
  }
}
