import * as React from 'react'

/*
 * Small line icons and the router's eight symbols, drawn in `currentColor`, so they take the colour of the
 * text around them (theme tokens). A status is always an icon and a word, never a colour alone.
 */

export type IconName = 'lock' | 'open' | 'check' | 'cross' | 'bulb' | 'eye' | 'clock' | 'door' | 'sound' | 'mute' | 'pause' | 'undo' | 'user' | 'star' | 'play' | 'stop' | 'plus' | 'pencil' | 'report' | 'race' | 'phone'

const PATHS: Record<IconName, React.ReactNode> = {
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  open: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 7.6-1.8" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  cross: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  bulb: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
    </>
  ),
  door: (
    <>
      <path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21M3.5 21h17" />
      <circle cx="14.5" cy="12.5" r="1" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  pause: <path d="M9 5.5v13M15 5.5v13" />,
  undo: <path d="M9 7L4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  pencil: <path d="M4.5 19.5l1-4.2L15.8 5a2.1 2.1 0 0 1 3 3L8.6 18.4zM14 6.8l3.2 3.2" />,
  report: <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12.5h5M10 16.5h5" />,
  race: <path d="M5 21V4M5 4.5h12l-2.5 4 2.5 4H5" />,
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
}

export function Icon({ name, size = 18, title }: { name: IconName; size?: number; title?: string }) {
  return (
    <svg
      className="nl-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      {PATHS[name]}
    </svg>
  )
}

/** The router's symbols (src/math.ts SYMBOLS), filled shapes so they read at a glance on a phone. */
const GLYPHS: Record<string, React.ReactNode> = {
  rayo: <path d="M13.5 2L5 13.5h6L9.5 22 19 9.5h-6.2z" />,
  estrella: <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />,
  luna: <path d="M15.5 3A9 9 0 1 0 21 16.2 7.5 7.5 0 0 1 15.5 3z" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="4.6" />
      <path
        d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4M4.8 4.8l2.4 2.4M16.8 16.8l2.4 2.4M4.8 19.2l2.4-2.4M16.8 7.2l2.4-2.4"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </>
  ),
  corazon: <path d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21z" />,
  fuego: <path d="M12 22c-4.4 0-7-2.9-7-6.6 0-3.8 3.2-6 3.9-9.9 2 1.3 3 3.2 3.1 5.2 1-.9 1.6-2.2 1.6-3.8 2.8 2 5.4 5.1 5.4 8.5 0 3.7-2.6 6.6-7 6.6z" />,
  gota: <path d="M12 2.5S5 10.4 5 15a7 7 0 0 0 14 0c0-4.6-7-12.5-7-12.5z" />,
  hoja: (
    <>
      <path d="M20.5 3.5S8 2.5 4.6 9.8c-2 4.2.2 8.4 3 9.9 4.9 2.5 11.3-1.3 12.9-16.2z" />
      <path d="M4 21c3.6-5.2 7-8.4 11-11" fill="none" stroke="var(--nl-paper)" strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
}

export function Glyph({ id, size = 28 }: { id: string; size?: number }) {
  return (
    <svg className="nl-glyph" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      {GLYPHS[id] ?? <circle cx="12" cy="12" r="6" />}
    </svg>
  )
}
