import * as React from 'react'

/*
 * Every colour of the page, in one place. The interface uses Kunobi's theme tokens (`--background`,
 * `--foreground`, `--card`, `--chart-*`, …) so it follows light and dark mode. The drawn studio and the
 * characters have their own light and dark sets below (a night set with neon in dark mode, a sunny
 * creator's room in light mode), picked from the theme the page is shown in.
 */

/** CSS variables for the page's styles, from the theme's tokens. */
export const UI_VARS = `
  --nl-ink: hsl(var(--foreground, 0 0% 4%));
  --nl-soft: hsl(var(--muted-foreground, 0 0% 45%));
  --nl-paper: hsl(var(--card, 0 0% 100%));
  --nl-bg: hsl(var(--background, 0 0% 100%));
  --nl-glass: hsl(var(--foreground, 0 0% 4%) / 0.05);
  --nl-glass-2: hsl(var(--foreground, 0 0% 4%) / 0.1);
  --nl-line: hsl(var(--foreground, 0 0% 4%) / 0.13);
  --nl-shadow: hsl(var(--overlay, 0 0% 0%) / 0.22);
  --nl-live: hsl(var(--destructive, 0 74% 46%));
  --nl-good: hsl(var(--success, 142 72% 29%));
  --nl-bad: hsl(var(--destructive, 0 74% 46%));
  --nl-warn: hsl(var(--warning, 38 92% 50%));
  --nl-neon: hsl(var(--pink-accent, 336 84% 60%));
  --nl-neon-2: hsl(var(--info, 217 91% 60%));
  --nl-neon-3: hsl(var(--highlight, 271 91% 65%));
  --nl-brand: color-mix(in oklch, var(--nl-neon) 82%, var(--nl-ink) 18%);
  --nl-on-brand: hsl(var(--overlay-foreground, 0 0% 100%));
  --nl-scrim: hsl(var(--background, 0 0% 100%) / 0.84);
`

/**
 * The team colours: one fixed hue each, far apart on the colour wheel (oklch hue in degrees), so a team is
 * the same colour in light and dark mode and none is mistaken for another. Only lightness and chroma change
 * with the theme. Each has a name people can say ("el equipo naranja"), in data/live.json `colors`.
 */
export const TEAM_COLORS = { rojo: 25, naranja: 62, amarillo: 98, verde: 148, celeste: 215, azul: 262, violeta: 302, rosa: 345 } as const
export type TeamColor = keyof typeof TEAM_COLORS

/** Lightness and chroma per team colour and theme: yellow needs more light to read as yellow. */
const TEAM_TONE: Record<'light' | 'dark', Record<TeamColor, [number, number]>> = {
  light: { rojo: [0.58, 0.2], naranja: [0.68, 0.18], amarillo: [0.8, 0.16], verde: [0.62, 0.17], celeste: [0.7, 0.13], azul: [0.52, 0.2], violeta: [0.56, 0.2], rosa: [0.62, 0.21] },
  dark: { rojo: [0.66, 0.2], naranja: [0.75, 0.17], amarillo: [0.86, 0.16], verde: [0.74, 0.18], celeste: [0.8, 0.12], azul: [0.64, 0.18], violeta: [0.68, 0.18], rosa: [0.72, 0.19] },
}
const teamSet = (theme: 'light' | 'dark') =>
  Object.fromEntries(
    (Object.keys(TEAM_COLORS) as TeamColor[]).map((key) => {
      const [l, c] = TEAM_TONE[theme][key]
      return [key, `oklch(${l} ${c} ${TEAM_COLORS[key]})`]
    }),
  ) as Record<TeamColor, string>

/** A team's colour in this palette, or the outline colour for a key that is not one of TEAM_COLORS. */
export const teamColor = (p: Palette, color: string): string => p.teams[color as TeamColor] ?? p.line

export interface Palette {
  dark: boolean
  /** One per team colour. */
  teams: Record<TeamColor, string>
  /** One per character, in the data's order: their main piece of clothing. */
  chars: string[]
  /** Skin tones, from light to deep. */
  skins: string[]
  /** Hair: black, dark brown, brown, blonde, auburn. */
  hairs: string[]
  denim: string
  pantsDark: string
  pantsLight: string
  shoe: string
  sole: string
  /** Outlines and eyes. */
  line: string
  white: string
  wall: string
  wallLow: string
  foam: string
  foamEdge: string
  floor: string
  floorLine: string
  baseboard: string
  rug: string
  rugEdge: string
  window: string
  windowGlow: string
  windowFrame: string
  /** Distant buildings (night) or clouds (day) in the window. */
  far: string
  farLight: string
  desk: string
  deskTop: string
  metal: string
  metalDark: string
  screen: string
  screenLine: string
  screenGrid: string
  ring: string
  ringGlow: string
  /** LED strips. */
  neonA: string
  neonB: string
  neonC: string
  /** How strong the glow of lights is (0 to 1): bright at night, soft by day. */
  glow: number
  signOff: string
  signOffText: string
  signOn: string
  signOnText: string
  shelf: string
  merch: string[]
  chair: string
  chairAccent: string
  door: string
  doorFrame: string
  keypad: string
  routerBody: string
  ledGreen: string
  ledAmber: string
  phone: string
  phoneScreen: string
  table: string
  camera: string
  lens: string
  plant: string
  pot: string
  shadow: string
  spotRing: string
  lockShut: string
  lockOpen: string
}

const LIGHT: Palette = {
  dark: false,
  teams: teamSet('light'),
  chars: ['#f2546b', '#3d63dd', '#e6a817', '#22a861', '#8b5cf6', '#f97a2b', '#12a3a8', '#d9363e'],
  skins: ['#fde3cf', '#f1c6a2', '#d9a173', '#a8704a', '#6e4630'],
  hairs: ['#1d1a22', '#3b2a22', '#6b4630', '#e5c17a', '#a8452b'],
  denim: '#4d6fa8',
  pantsDark: '#2c2a38',
  pantsLight: '#c8b28d',
  shoe: '#ffffff',
  sole: '#cfd3dc',
  line: '#221d2e',
  white: '#ffffff',
  wall: '#f6f2fb',
  wallLow: '#ebe4f5',
  foam: '#d9d0ee',
  foamEdge: '#c6bbe3',
  floor: '#e7d2b8',
  floorLine: '#d6bd9e',
  baseboard: '#d0c3e2',
  rug: '#cfe8f3',
  rugEdge: '#ff7ac6',
  window: '#bfe5ff',
  windowGlow: '#e9f7ff',
  windowFrame: '#ffffff',
  far: '#ffffff',
  farLight: '#a7d7f7',
  desk: '#3c3650',
  deskTop: '#f4f1f8',
  metal: '#9aa1b3',
  metalDark: '#4b4a5c',
  screen: '#20233a',
  screenLine: '#4ef0c2',
  screenGrid: '#3a3f60',
  ring: '#ffffff',
  ringGlow: '#fff6d6',
  neonA: '#ff58c4',
  neonB: '#36d8ff',
  neonC: '#9b6bff',
  glow: 0.45,
  signOff: '#ece6f5',
  signOffText: '#c9bfdc',
  signOn: '#ff2d55',
  signOnText: '#ffffff',
  shelf: '#ffffff',
  merch: ['#ff58c4', '#36d8ff', '#1d1a22', '#9b6bff', '#ffcf3f'],
  chair: '#2b2838',
  chairAccent: '#ff58c4',
  door: '#5a4f78',
  doorFrame: '#3e3658',
  keypad: '#1f1b2d',
  routerBody: '#ffffff',
  ledGreen: '#20d67b',
  ledAmber: '#ffb020',
  phone: '#1f1b2d',
  phoneScreen: '#7c5cff',
  table: '#ffffff',
  camera: '#25222f',
  lens: '#5b6ad0',
  plant: '#2fa35a',
  pot: '#ffffff',
  shadow: 'rgba(60, 40, 90, 0.18)',
  spotRing: 'rgba(80, 60, 140, 0.35)',
  lockShut: '#ffcf3f',
  lockOpen: '#20b46b',
}

const DARK: Palette = {
  ...LIGHT,
  dark: true,
  teams: teamSet('dark'),
  chars: ['#ff6b81', '#5b80ff', '#ffc53d', '#34d27d', '#a27bff', '#ff9248', '#2cc7cb', '#ff5c63'],
  line: '#0c0a14',
  wall: '#1c1733',
  wallLow: '#141027',
  foam: '#2a2347',
  foamEdge: '#211b3a',
  floor: '#110e20',
  floorLine: '#1b1631',
  baseboard: '#2b2450',
  rug: '#1d1838',
  rugEdge: '#ff4fd8',
  window: '#0d1a3b',
  windowGlow: '#203a7a',
  windowFrame: '#2e2752',
  far: '#152552',
  farLight: '#ffd36b',
  desk: '#0f0c1c',
  deskTop: '#2d2748',
  metal: '#6d6a8a',
  metalDark: '#3a3656',
  screen: '#0b0e22',
  screenLine: '#3ff0c0',
  screenGrid: '#1f2546',
  ring: '#fff4d1',
  ringGlow: '#fff0b8',
  neonA: '#ff4fd8',
  neonB: '#3fe7ff',
  neonC: '#8b5cff',
  glow: 1,
  signOff: '#231d3d',
  signOffText: '#3e3563',
  signOn: '#ff2d55',
  signOnText: '#fff1f4',
  shelf: '#2d2748',
  merch: ['#ff4fd8', '#3fe7ff', '#f6f2fb', '#8b5cff', '#ffcf3f'],
  chair: '#0f0c1c',
  chairAccent: '#ff4fd8',
  door: '#2e2752',
  doorFrame: '#3d3466',
  keypad: '#0c0a14',
  routerBody: '#2d2748',
  phone: '#0c0a14',
  phoneScreen: '#8b5cff',
  table: '#2d2748',
  camera: '#0f0c1c',
  lens: '#3fe7ff',
  plant: '#2c9a58',
  pot: '#2d2748',
  shadow: 'rgba(0, 0, 0, 0.45)',
  spotRing: 'rgba(255, 255, 255, 0.35)',
}

/** Whether the page is shown dark: the theme's background lightness, else the system setting. */
export function readDark(): boolean {
  if (typeof document === 'undefined') return false
  const root = document.documentElement
  if (root.classList.contains('dark')) return true
  const bg = getComputedStyle(root).getPropertyValue('--background').trim()
  const lightness = /([\d.]+)%\s*$/.exec(bg)
  if (lightness) return Number(lightness[1]) < 50
  return !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches
}

/** The palette for the theme the page is shown in, following changes of theme. */
export function usePalette(): Palette {
  const [dark, setDark] = React.useState(readDark)
  React.useEffect(() => {
    const update = () => setDark(readDark())
    const watch = new MutationObserver(update)
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
    mq?.addEventListener?.('change', update)
    return () => {
      watch.disconnect()
      mq?.removeEventListener?.('change', update)
    }
  }, [])
  return dark ? DARK : LIGHT
}
