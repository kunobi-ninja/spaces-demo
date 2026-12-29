import * as React from 'react'

/*
 * The hero's art and the helpers both pages share: the palette (every colour a Kunobi theme token
 * or a mix of them), the lightning-star emblem, the night skyline, the helmeted kid hero, the
 * comic bursts, the guests' hero avatars and the power icons. All original drawings.
 */

export const STORE = 'superhero-birthday-team'

export type Coming = 'yes' | 'maybe' | 'no'
export type Power = 'flight' | 'speed' | 'strength' | 'invisible' | 'shield' | 'freeze' | 'stretch' | 'kindness'
export type Suit = 'ruby' | 'ocean' | 'lime' | 'gold' | 'violet' | 'sunset'

export const POWERS: Power[] = ['flight', 'speed', 'strength', 'invisible', 'shield', 'freeze', 'stretch', 'kindness']
export const SUITS: Suit[] = ['ruby', 'ocean', 'lime', 'gold', 'violet', 'sunset']

export interface Party {
  kid: string
  heroTitle: string
  age: number
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  invited: number
  venue: { name: string; address: string; mapQuery: string }
  city: string
  emblem: string
  catchphrase: string
  dressCode: string
  mission: string
  bring: string
}

export interface Hero {
  name?: string | null
  first?: string | null
  coming?: Coming | null
  adults?: number | null
  kids?: number | null
  veg?: number | null
  glutenFree?: number | null
  allergy?: string | null
  heroName?: string | null
  power?: Power | null
  suit?: Suit | null
  message?: string | null
  at?: string | null
}

/**
 * The palette. Comic art is "printed": ink is the theme's overlay (dark in both modes) on a warm
 * paper mixed from the overlay's text colour, so the panels read like a comic in light and dark.
 * The page around them (cards, forms) follows the theme's surfaces.
 */
export const PALETTE = `
.sh-root {
  --inv-ink: hsl(var(--overlay));
  --inv-paper: color-mix(in oklab, hsl(var(--overlay-foreground)) 90%, hsl(var(--warning)));
  --inv-paper-2: color-mix(in oklab, hsl(var(--overlay-foreground)) 78%, hsl(var(--warning)));
  --inv-night: color-mix(in oklab, hsl(var(--overlay)) 74%, hsl(var(--info)));
  --inv-night-2: color-mix(in oklab, hsl(var(--overlay)) 52%, hsl(var(--highlight)));
  --inv-window: color-mix(in oklab, hsl(var(--warning)) 70%, hsl(var(--overlay-foreground)));
  --inv-star: hsl(var(--overlay-foreground));
  --inv-gold: hsl(var(--warning));
  --inv-on-gold: hsl(var(--warning-foreground));
  --inv-suit: hsl(var(--highlight));
  --inv-suit-dark: color-mix(in oklab, hsl(var(--highlight)) 70%, hsl(var(--overlay)));
  --inv-cape: hsl(var(--orange-accent));
  --inv-cape-dark: color-mix(in oklab, hsl(var(--orange-accent)) 70%, hsl(var(--overlay)));
  --inv-pow: hsl(var(--destructive));
  --inv-on-pow: hsl(var(--destructive-foreground));
  --inv-sky: hsl(var(--info));
  --inv-light: hsl(var(--overlay-foreground));
  --inv-dot: color-mix(in oklab, hsl(var(--overlay)) 16%, transparent);
  --inv-dot-light: color-mix(in oklab, hsl(var(--overlay-foreground)) 14%, transparent);
  --inv-suit-ruby: hsl(var(--destructive));
  --inv-suit-ocean: hsl(var(--info));
  --inv-suit-lime: hsl(var(--success));
  --inv-suit-gold: hsl(var(--warning));
  --inv-suit-violet: hsl(var(--highlight));
  --inv-suit-sunset: hsl(var(--orange-accent));
  --inv-ui-accent: hsl(var(--highlight));
  --inv-ui-accent-fg: hsl(var(--highlight-foreground));
  font-family: 'Fredoka', ui-rounded, system-ui, sans-serif;
  color: hsl(var(--foreground));
}
.sh-halftone { background-image: radial-gradient(var(--inv-dot) 1.3px, transparent 1.6px); background-size: 9px 9px; }
.sh-halftone-light { background-image: radial-gradient(var(--inv-dot-light) 1.2px, transparent 1.5px); background-size: 8px 8px; }
.sh-comic-type { font-weight: 700; text-transform: uppercase; letter-spacing: .02em; line-height: .95; }
`

/** Five points with a lightning bolt through the middle: the birthday hero's emblem. */
export const STAR = 'M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z'
export const BOLT = 'M56 22 L38 54 L50 54 L42 80 L64 44 L52 44 L60 22 Z'

export function Emblem({ size = 48, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={STAR} fill="var(--inv-gold)" stroke="var(--inv-ink)" strokeWidth="5" strokeLinejoin="round" />
      <path d={BOLT} fill="var(--inv-pow)" stroke="var(--inv-ink)" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  )
}

/** Rows of buildings with lit windows, fixed so every render draws the same city. */
const BUILDINGS = [
  { x: 0, w: 46, h: 92 }, { x: 44, w: 34, h: 128 }, { x: 76, w: 52, h: 78 }, { x: 126, w: 30, h: 150 },
  { x: 154, w: 58, h: 104 }, { x: 210, w: 36, h: 136 }, { x: 244, w: 50, h: 88 }, { x: 292, w: 40, h: 118 },
  { x: 330, w: 54, h: 96 }, { x: 382, w: 38, h: 140 },
]

export function Skyline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 420 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {BUILDINGS.map((b, i) => {
        const top = 200 - b.h
        const windows = []
        for (let y = top + 12; y < 192; y += 16) {
          for (let x = b.x + 7; x < b.x + b.w - 8; x += 11) {
            const lit = ((x * 7 + y * 13 + i * 5) % 9) < 4
            if (lit) windows.push(<rect key={`${x}-${y}`} className="sh-window" style={{ animationDelay: `${((x + y) % 23) / 6}s` }} x={x} y={y} width="5" height="7" rx="1" fill="var(--inv-window)" />)
          }
        }
        return (
          <g key={i}>
            <rect x={b.x} y={top} width={b.w} height={b.h} fill="var(--inv-night)" stroke="var(--inv-ink)" strokeWidth="3" />
            {i % 3 === 1 && <rect x={b.x + b.w / 2 - 2} y={top - 16} width="4" height="16" fill="var(--inv-ink)" />}
            {windows}
          </g>
        )
      })}
    </svg>
  )
}

/** The birthday hero: a kid in a round helmet with a visor, a cape and the emblem on the chest. */
export function KidHero({ className, pose = 'fly' }: { className?: string; pose?: 'fly' | 'stand' }) {
  const fly = pose === 'fly'
  return (
    <svg className={className} viewBox="0 0 200 230" aria-hidden="true">
      <g strokeLinejoin="round" strokeLinecap="round" stroke="var(--inv-ink)" strokeWidth="5">
        <path className="sh-cape" d={fly ? 'M70 92 C 40 120, 18 170, 6 214 C 50 204, 90 214, 120 196 C 132 160, 132 120, 128 92 Z' : 'M68 92 C 50 140, 44 186, 40 220 C 80 210, 120 210, 160 220 C 156 186, 150 140, 132 92 Z'} fill="var(--inv-cape)" />
        {/* legs */}
        <path d={fly ? 'M86 166 L70 214' : 'M84 168 L80 214'} strokeWidth="20" stroke="var(--inv-ink)" />
        <path d={fly ? 'M86 166 L70 214' : 'M84 168 L80 214'} strokeWidth="11" stroke="var(--inv-suit)" />
        <path d={fly ? 'M112 166 L130 206' : 'M116 168 L120 214'} strokeWidth="20" stroke="var(--inv-ink)" />
        <path d={fly ? 'M112 166 L130 206' : 'M116 168 L120 214'} strokeWidth="11" stroke="var(--inv-suit)" />
        <ellipse cx={fly ? 68 : 78} cy={fly ? 216 : 216} rx="13" ry="8" fill="var(--inv-gold)" />
        <ellipse cx={fly ? 134 : 122} cy={fly ? 208 : 216} rx="13" ry="8" fill="var(--inv-gold)" />
        {/* body */}
        <rect x="72" y="92" width="56" height="80" rx="22" fill="var(--inv-suit)" />
        <rect x="72" y="150" width="56" height="11" rx="4" fill="var(--inv-gold)" />
        {/* arms: one fist up when flying */}
        <path d={fly ? 'M124 104 L150 66 L160 30' : 'M126 106 L150 132 L162 110'} strokeWidth="19" stroke="var(--inv-ink)" fill="none" />
        <path d={fly ? 'M124 104 L150 66 L160 30' : 'M126 106 L150 132 L162 110'} strokeWidth="10" stroke="var(--inv-suit)" fill="none" />
        <circle cx={fly ? 161 : 163} cy={fly ? 26 : 106} r="11" fill="var(--inv-gold)" />
        <path d="M76 106 L52 132 L40 112" strokeWidth="19" stroke="var(--inv-ink)" fill="none" />
        <path d="M76 106 L52 132 L40 112" strokeWidth="10" stroke="var(--inv-suit)" fill="none" />
        <circle cx="39" cy="108" r="11" fill="var(--inv-gold)" />
      </g>
      <g transform="translate(75 104) scale(.5)">
        <path d={STAR} fill="var(--inv-gold)" stroke="var(--inv-ink)" strokeWidth="7" strokeLinejoin="round" />
        <path d={BOLT} fill="var(--inv-pow)" stroke="var(--inv-ink)" strokeWidth="5" strokeLinejoin="round" />
      </g>
      {/* helmet and visor */}
      <g stroke="var(--inv-ink)" strokeWidth="5" strokeLinejoin="round">
        <circle cx="100" cy="56" r="40" fill="var(--inv-suit)" />
        <path d="M66 58 C 70 40, 130 40, 134 58 C 132 78, 68 78, 66 58 Z" fill="var(--inv-night)" />
        <path d="M92 10 L100 -2 L108 10" fill="var(--inv-gold)" />
      </g>
      <g className="sh-eyes">
        <ellipse cx="86" cy="60" rx="9" ry="10" fill="var(--inv-light)" />
        <ellipse cx="114" cy="60" rx="9" ry="10" fill="var(--inv-light)" />
        <circle cx="88" cy="62" r="4" fill="var(--inv-ink)" />
        <circle cx="116" cy="62" r="4" fill="var(--inv-ink)" />
        <circle cx="90" cy="58" r="1.6" fill="var(--inv-light)" />
        <circle cx="118" cy="58" r="1.6" fill="var(--inv-light)" />
      </g>
      <path d="M90 84 Q 100 92 110 84" fill="none" stroke="var(--inv-ink)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

/** A jagged comic burst with a word in it ("KAPOW!"). */
export function Burst({ word, className, tone = 'pow', points = 14 }: { word: string; className?: string; tone?: 'pow' | 'gold'; points?: number }) {
  const path = React.useMemo(() => {
    const pts = []
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? 30 + ((i * 7) % 5) : 48 - ((i * 3) % 4)
      const a = (i / (points * 2)) * Math.PI * 2
      pts.push(`${(50 + Math.cos(a) * r * 1.25).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`)
    }
    return `M${pts.join(' L')} Z`
  }, [points])
  return (
    <svg className={className} viewBox="-12 -2 124 104" role="img" aria-label={word}>
      <path d={path} fill={tone === 'pow' ? 'var(--inv-pow)' : 'var(--inv-gold)'} stroke="var(--inv-ink)" strokeWidth="3.5" strokeLinejoin="round" />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="sh-comic-type" fontSize={word.length > 6 ? 17 : 21} fill={tone === 'pow' ? 'var(--inv-gold)' : 'var(--inv-pow)'} stroke="var(--inv-ink)" strokeWidth="1.2" paintOrder="stroke" transform="rotate(-8 50 50)">{word}</text>
    </svg>
  )
}

/** Simple stroke icons for each party power. */
export function PowerIcon({ power, size = 22 }: { power?: Power | null; size?: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  let body: React.ReactNode
  switch (power) {
    case 'flight': body = <path {...common} d="M3 14 C 8 6, 15 5, 21 4 C 19 9, 16 14, 9 15 M7 14 L4 20 M11 15 L10 20" />; break
    case 'speed': body = <><path {...common} d="M3 8 H10 M2 12 H8 M3 16 H10" /><path {...common} d="M13 5 L21 12 L13 19 Z" /></>; break
    case 'strength': body = <><path {...common} d="M7 12 H17" /><rect {...common} x="3" y="8" width="4" height="8" rx="1" /><rect {...common} x="17" y="8" width="4" height="8" rx="1" /></>; break
    case 'invisible': body = <><path {...common} strokeDasharray="2 3" d="M2 12 C 6 5, 18 5, 22 12 C 18 19, 6 19, 2 12 Z" /><circle {...common} cx="12" cy="12" r="2.5" /></>; break
    case 'shield': body = <path {...common} d="M12 3 L20 6 V12 C 20 17, 16 20, 12 21 C 8 20, 4 17, 4 12 V6 Z" />; break
    case 'freeze': body = <path {...common} d="M12 2 V22 M3.5 7 L20.5 17 M20.5 7 L3.5 17 M9 3.5 L12 6 L15 3.5 M9 20.5 L12 18 L15 20.5" />; break
    case 'stretch': body = <path {...common} d="M3 12 L6 6 L9 18 L12 6 L15 18 L18 6 L21 12" />; break
    case 'kindness': body = <path {...common} d="M12 20 C 5 15, 2 11, 4 7 C 6 3.5, 10 4, 12 7.5 C 14 4, 18 3.5, 20 7 C 22 11, 19 15, 12 20 Z" />; break
    default: body = <path {...common} d="M12 3 L14.5 9.5 L21 10 L16 14 L17.5 21 L12 17 L6.5 21 L8 14 L3 10 L9.5 9.5 Z" />
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{body}</svg>
}

/** A guest's hero badge: a round mask in their suit colour with their power inside. */
export function HeroAvatar({ hero, size = 52, className }: { hero: Hero; size?: number; className?: string }) {
  const suit = hero.suit ?? 'violet'
  return (
    <span className={`sh-avatar ${className ?? ''}`} style={{ width: size, height: size, '--suit': `var(--inv-suit-${suit})` } as React.CSSProperties}>
      <PowerIcon power={hero.power} size={Math.round(size * 0.5)} />
    </span>
  )
}

export const AVATAR_CSS = `
.sh-avatar { display: inline-grid; place-items: center; flex: none; border-radius: 50%; background: var(--suit); color: var(--inv-light); border: 3px solid var(--inv-ink); box-shadow: 3px 3px 0 var(--inv-ink); background-image: radial-gradient(color-mix(in oklab, hsl(var(--overlay-foreground)) 22%, transparent) 1.1px, transparent 1.4px); background-size: 6px 6px; }
.sh-avatar svg { filter: drop-shadow(1px 1px 0 var(--inv-ink)); }
`

/* ---------- time, calendar and maps ---------- */

export const firstName = (name?: string | null) => (name ?? '').trim().split(/\s+/)[0] ?? ''

/** Days, hours and minutes until `iso`, refreshed every 20 seconds. */
export function useCountdown(iso: string) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 20000)
    return () => clearInterval(id)
  }, [])
  const ms = Math.max(0, new Date(iso).getTime() - now)
  return { done: ms === 0, days: Math.floor(ms / 86400000), hours: Math.floor(ms / 3600000) % 24, minutes: Math.floor(ms / 60000) % 60 }
}

export const formatDay = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone }).format(new Date(iso))
export const formatTime = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(iso))
export const formatShort = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone }).format(new Date(iso))

const utcStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** An .ics file for the party as a data URL, and a Google Calendar link for the same event. */
export function calendarLinks(party: Party, title: string, details: string) {
  const where = `${party.venue.name}, ${party.venue.address}`
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kunobi//Hero party//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${utcStamp(party.start)}-${party.kid.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@kunobi.party`,
    `DTSTAMP:${utcStamp(new Date().toISOString())}`,
    `DTSTART:${utcStamp(party.start)}`,
    `DTEND:${utcStamp(party.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(where)}`,
    `DESCRIPTION:${escapeIcs(details)}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${escapeIcs(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return {
    ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`,
    google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${utcStamp(party.start)}/${utcStamp(party.end)}&location=${encodeURIComponent(where)}&details=${encodeURIComponent(details)}`,
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(party.venue.mapQuery || party.venue.address)}`,
  }
}

/** True for anyone who asked the system for less motion. */
export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
    if (!query) return
    setReduced(query.matches)
    const change = () => setReduced(query.matches)
    query.addEventListener?.('change', change)
    return () => query.removeEventListener?.('change', change)
  }, [])
  return reduced
}

/** Small synthesized comic sounds ("pow", "zing"), off until the guest turns them on. */
export function useComicSound() {
  const ctx = React.useRef<AudioContext | null>(null)
  const [on, setOn] = React.useState(false)
  React.useEffect(() => () => { ctx.current?.close().catch(() => {}) }, [])
  const toggle = () => {
    if (!on && !ctx.current) {
      const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext
      if (Ctor) ctx.current = new Ctor()
    }
    ctx.current?.resume?.().catch(() => {})
    setOn(!on)
  }
  const play = React.useCallback((kind: 'pow' | 'zing') => {
    const ac = ctx.current
    if (!on || !ac) return
    const t = ac.currentTime
    const gain = ac.createGain()
    gain.connect(ac.destination)
    if (kind === 'pow') {
      const buffer = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
      const noise = ac.createBufferSource()
      noise.buffer = buffer
      const thump = ac.createOscillator()
      thump.frequency.setValueAtTime(160, t)
      thump.frequency.exponentialRampToValueAtTime(40, t + 0.2)
      gain.gain.setValueAtTime(0.35, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
      noise.connect(gain)
      thump.connect(gain)
      noise.start(t)
      thump.start(t)
      thump.stop(t + 0.3)
    } else {
      const osc = ac.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(520, t)
      osc.frequency.exponentialRampToValueAtTime(1560, t + 0.25)
      gain.gain.setValueAtTime(0.18, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
      osc.connect(gain)
      osc.start(t)
      osc.stop(t + 0.42)
    }
  }, [on])
  return { on, toggle, play }
}

export function SoundButton({ on, toggle, labelOn, labelOff }: { on: boolean; toggle: () => void; labelOn: string; labelOff: string }) {
  return (
    <button type="button" className="sh-sound" aria-pressed={on} onClick={toggle} title={on ? labelOn : labelOff}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" />
        {on ? <path d="M16 9 C 17.5 10.5, 17.5 13.5, 16 15 M19 6.5 C 22 9.5, 22 14.5, 19 17.5" /> : <path d="M17 9 L22 15 M22 9 L17 15" />}
      </svg>
      <span>{on ? labelOn : labelOff}</span>
    </button>
  )
}
