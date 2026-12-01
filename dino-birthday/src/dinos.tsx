import * as React from 'react'

/** The dinosaurs a guest can pick. The ids are stored in the replies store; their names are page words. */
export const DINO_KINDS = ['trex', 'triceratops', 'stegosaurus', 'brachiosaurus', 'pterodactyl', 'ankylosaurus'] as const
export type DinoKind = (typeof DINO_KINDS)[number]

export const STORE = 'dino-birthday-replies'

export type Answer = 'yes' | 'maybe' | 'no'
export interface Reply {
  /** First name only: what other guests see. */
  first: string | null
  /** Full name: only the guest and the organizer see it. */
  name: string | null
  answer: Answer | null
  adults: number | null
  kids: number | null
  dino: DinoKind | null
  vegetarian: number | null
  glutenFree: number | null
  allergy: string | null
  message: string | null
  at: string | null
}

export interface Party {
  child: string
  age: number
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  place: { name: string; address: string; hint: string }
  invitedFamilies: number
  dress: string
  bring: string
  activities: string[]
  babyName: string
}

/** Every color of the theme's art, mapped once onto the Kunobi theme tokens (light and dark follow the theme). */
export const THEME_CSS = `
.dn {
  --inv-ink: hsl(var(--foreground));
  --inv-soft-ink: hsl(var(--muted-foreground));
  --inv-paper: hsl(var(--card));
  --inv-page: hsl(var(--background));
  --inv-line: hsl(var(--border));
  --inv-jungle: hsl(var(--success));
  --inv-jungle-deep: color-mix(in oklab, hsl(var(--success)) 72%, hsl(var(--foreground)));
  --inv-leaf: color-mix(in oklab, hsl(var(--success)) 55%, hsl(var(--card)));
  --inv-moss: color-mix(in oklab, hsl(var(--success)) 18%, hsl(var(--background)));
  --inv-sand: color-mix(in oklab, hsl(var(--chart-5)) 22%, hsl(var(--card)));
  --inv-map: color-mix(in oklab, hsl(var(--chart-5)) 12%, hsl(var(--card)));
  --inv-water: color-mix(in oklab, hsl(var(--chart-2)) 55%, hsl(var(--card)));
  --inv-lava: hsl(var(--chart-3));
  --inv-ember: hsl(var(--chart-5));
  --inv-rock: color-mix(in oklab, hsl(var(--muted-foreground)) 65%, hsl(var(--card)));
  --inv-rock-deep: color-mix(in oklab, hsl(var(--muted-foreground)) 60%, hsl(var(--foreground)));
  --inv-egg: color-mix(in oklab, hsl(var(--chart-5)) 20%, hsl(var(--card)));
  --inv-egg-spot: color-mix(in oklab, hsl(var(--success)) 45%, hsl(var(--card)));
  --inv-horn: color-mix(in oklab, hsl(var(--chart-5)) 30%, hsl(var(--card)));
  --inv-eye: hsl(var(--card));
  --inv-blush: color-mix(in oklab, hsl(var(--chart-8)) 40%, hsl(var(--card)));
  --inv-cta: hsl(var(--primary));
  --inv-cta-ink: hsl(var(--primary-foreground));
  --inv-pip: color-mix(in oklab, hsl(var(--success)) 80%, hsl(var(--card)));
  --inv-trex: hsl(var(--chart-7));
  --inv-triceratops: hsl(var(--chart-3));
  --inv-stegosaurus: hsl(var(--chart-4));
  --inv-brachiosaurus: hsl(var(--chart-2));
  --inv-pterodactyl: hsl(var(--chart-6));
  --inv-ankylosaurus: hsl(var(--chart-1));
  color: var(--inv-ink);
  font-family: Fredoka, 'Figtree', system-ui, sans-serif;
}
.dn svg text { font-family: Fredoka, system-ui, sans-serif; }
.dn-dino { overflow: visible; display: block; }
.dn-dino .dn-leg { transform-box: fill-box; transform-origin: 50% 8%; }
.dn-dino .dn-wing { transform-box: fill-box; }
.dn-dino.is-moving .dn-leg-a { animation: dn-step .42s ease-in-out infinite alternate; }
.dn-dino.is-moving .dn-leg-b { animation: dn-step .42s ease-in-out infinite alternate-reverse; }
.dn-dino.is-moving .dn-body { animation: dn-bob .21s ease-in-out infinite alternate; }
.dn-dino.is-moving .dn-wing-a { transform-origin: 100% 60%; animation: dn-flap .5s ease-in-out infinite alternate; }
.dn-dino.is-moving .dn-wing-b { transform-origin: 0% 60%; animation: dn-flap .5s ease-in-out infinite alternate; }
.dn-dino.is-moving .dn-fly { animation: dn-hover 1s ease-in-out infinite alternate; }
@keyframes dn-step { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } }
@keyframes dn-bob { from { transform: translateY(0); } to { transform: translateY(-2px); } }
@keyframes dn-flap { from { transform: scaleY(1); } to { transform: scaleY(.35); } }
@keyframes dn-hover { from { transform: translateY(-4px); } to { transform: translateY(5px); } }
@media (prefers-reduced-motion: reduce) {
  .dn *, .dn *::before, .dn *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; animation-delay: 0ms !important; transition-duration: .01ms !important; }
}
`

const Eye = ({ x, y, r = 4.4 }: { x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="var(--inv-eye)" />
    <circle cx={x + r * 0.25} cy={y + r * 0.05} r={r * 0.55} fill="var(--inv-ink)" />
    <circle cx={x + r * 0.45} cy={y - r * 0.25} r={r * 0.2} fill="var(--inv-eye)" />
  </g>
)
const Cheek = ({ x, y }: { x: number; y: number }) => <ellipse cx={x} cy={y} rx="3.4" ry="2.1" fill="var(--inv-blush)" />
const Smile = ({ d }: { d: string }) => <path d={d} fill="none" stroke="var(--inv-ink)" strokeWidth="1.8" strokeLinecap="round" />
const Leg = ({ x, y, h, w = 11, back = false, side }: { x: number; y: number; h: number; w?: number; back?: boolean; side: 'a' | 'b' }) => (
  <g className={`dn-leg dn-leg-${side}`}>
    <rect x={x} y={y} width={w} height={h} rx={w / 2.4} fill={back ? 'var(--d-shade)' : 'var(--d-skin)'} />
    <ellipse cx={x + w / 2 + 2} cy={y + h - 1} rx={w / 2 + 2.5} ry="3.6" fill={back ? 'var(--d-shade)' : 'var(--d-skin)'} />
  </g>
)

function Trex() {
  return (
    <>
      <Leg x={40} y={70} h={24} w={12} back side="b" />
      <g className="dn-body">
        <path d="M36 56 C22 56 10 50 2 38 C6 58 20 70 40 74 Z" fill="var(--d-skin)" />
        <path d="M27 51 L31 43 L36 49 L40 40 L45 47 L49 38 L54 45 Z" fill="var(--d-shade)" />
        <ellipse cx="52" cy="62" rx="22" ry="19" fill="var(--d-skin)" />
        <ellipse cx="60" cy="67" rx="12" ry="12" fill="var(--d-belly)" />
        <path d="M60 50 C62 40 66 32 74 30 L84 44 C76 48 72 54 70 62 Z" fill="var(--d-skin)" />
        <path d="M64 22 C64 12 74 7 88 7 C102 7 111 13 111 23 C111 34 102 40 88 40 C76 40 64 34 64 22 Z" fill="var(--d-skin)" />
        <Smile d="M88 31 Q98 36 106 29" />
        <circle cx="104" cy="16" r="1.3" fill="var(--inv-ink)" />
        <Eye x={82} y={19} />
        <Cheek x={93} y={28} />
        <path d="M70 58 q9 0 10 7" fill="none" stroke="var(--d-skin)" strokeWidth="5" strokeLinecap="round" />
      </g>
      <Leg x={56} y={72} h={22} w={12} side="a" />
    </>
  )
}

function Triceratops() {
  return (
    <>
      <Leg x={34} y={66} h={26} back side="a" />
      <Leg x={72} y={66} h={26} back side="b" />
      <g className="dn-body">
        <path d="M26 54 C14 56 6 54 1 48 C6 64 18 68 30 68 Z" fill="var(--d-skin)" />
        <ellipse cx="50" cy="58" rx="28" ry="18" fill="var(--d-skin)" />
        <ellipse cx="52" cy="67" rx="19" ry="7" fill="var(--d-belly)" />
        <circle cx="83" cy="44" r="17" fill="var(--d-shade)" />
        {[[-60, 15], [-25, 15], [10, 15], [45, 15], [-95, 15]].map(([a], i) => (
          <circle key={i} cx={83 + Math.cos((a * Math.PI) / 180) * 13} cy={44 + Math.sin((a * Math.PI) / 180) * 13} r="2.4" fill="var(--d-belly)" />
        ))}
        <path d="M78 46 L84 28 L83 48 Z" fill="var(--inv-horn)" />
        <path d="M86 46 L97 27 L92 48 Z" fill="var(--inv-horn)" />
        <ellipse cx="92" cy="56" rx="15" ry="11" fill="var(--d-skin)" />
        <path d="M100 50 L106 41 L105 53 Z" fill="var(--inv-horn)" />
        <path d="M104 54 Q115 58 106 65 Z" fill="var(--d-shade)" />
        <Eye x={92} y={52} r={3.8} />
        <Cheek x={97} y={60} />
        <Smile d="M95 63 Q100 65 104 62" />
      </g>
      <Leg x={26} y={68} h={24} side="b" />
      <Leg x={64} y={68} h={24} side="a" />
    </>
  )
}

function Stegosaurus() {
  const plates = [[22, 50], [33, 40], [46, 34], [59, 34], [71, 40], [81, 48]]
  return (
    <>
      <Leg x={28} y={64} h={28} back side="a" />
      <Leg x={70} y={64} h={28} back side="b" />
      <g className="dn-body">
        {plates.map(([x, y], i) => <path key={i} d={`M${x} ${y - 13} L${x + 7} ${y} L${x} ${y + 5} L${x - 7} ${y} Z`} fill="var(--d-shade)" />)}
        <path d="M8 52 L3 43 L12 55 Z M14 55 L11 45 L18 57 Z" fill="var(--d-shade)" />
        <path d="M20 62 C12 60 6 56 2 50 C4 64 12 70 24 72 Z" fill="var(--d-skin)" />
        <path d="M14 66 C18 42 40 36 56 38 C74 40 88 50 92 64 C80 74 30 76 14 66 Z" fill="var(--d-skin)" />
        <path d="M22 68 C40 74 70 74 86 66 C70 70 40 71 22 68 Z" fill="var(--d-belly)" />
        <path d="M86 56 C92 58 96 60 98 62 L94 70 C90 68 88 67 84 66 Z" fill="var(--d-skin)" />
        <ellipse cx="101" cy="64" rx="11" ry="8" fill="var(--d-skin)" />
        <Eye x={103} y={61} r={3.4} />
        <Cheek x={106} y={67} />
        <Smile d="M104 68 Q108 69 111 66" />
      </g>
      <Leg x={20} y={66} h={26} side="b" />
      <Leg x={62} y={66} h={26} side="a" />
    </>
  )
}

function Brachiosaurus() {
  return (
    <>
      <Leg x={30} y={68} h={25} back side="a" />
      <Leg x={60} y={68} h={25} back side="b" />
      <g className="dn-body">
        <path d="M22 62 C10 64 4 70 0 80 C10 74 18 72 26 72 Z" fill="var(--d-skin)" />
        <ellipse cx="46" cy="64" rx="26" ry="16" fill="var(--d-skin)" />
        <ellipse cx="48" cy="71" rx="18" ry="6" fill="var(--d-belly)" />
        <circle cx="36" cy="58" r="3" fill="var(--d-shade)" />
        <circle cx="46" cy="54" r="2.2" fill="var(--d-shade)" />
        <circle cx="52" cy="61" r="2.6" fill="var(--d-shade)" />
        <path d="M58 56 C64 40 72 22 82 14 L94 18 C86 28 78 44 72 66 Z" fill="var(--d-skin)" />
        <ellipse cx="87" cy="8" rx="6" ry="4.5" fill="var(--d-skin)" />
        <ellipse cx="93" cy="14" rx="13" ry="8.5" fill="var(--d-skin)" />
        <Eye x={92} y={11} r={3.4} />
        <Cheek x={99} y={17} />
        <Smile d="M97 19 Q101 20 104 17" />
      </g>
      <Leg x={22} y={70} h={23} side="b" />
      <Leg x={52} y={70} h={23} side="a" />
    </>
  )
}

function Pterodactyl() {
  return (
    <g className="dn-fly">
      <path className="dn-wing dn-wing-b" d="M60 44 L108 22 C102 40 86 52 62 55 Z" fill="var(--d-shade)" />
      <g className="dn-body">
        <path d="M58 70 l-3 6 M62 70 l3 6" stroke="var(--d-shade)" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="58" cy="54" rx="10" ry="15" fill="var(--d-skin)" />
        <ellipse cx="59" cy="58" rx="6" ry="9" fill="var(--d-belly)" />
        <path d="M58 30 L42 20 L60 37 Z" fill="var(--d-shade)" />
        <ellipse cx="64" cy="35" rx="9" ry="8" fill="var(--d-skin)" />
        <path d="M70 33 L92 39 L70 41 Z" fill="var(--inv-horn)" />
        <Eye x={65} y={33} r={3.2} />
        <Cheek x={68} y={39} />
      </g>
      <path className="dn-wing dn-wing-a" d="M54 46 L6 30 C14 46 30 56 52 58 Z" fill="var(--d-skin)" />
    </g>
  )
}

function Ankylosaurus() {
  return (
    <>
      <Leg x={26} y={66} h={26} w={13} back side="a" />
      <Leg x={70} y={66} h={26} w={13} back side="b" />
      <g className="dn-body">
        <path d="M16 64 C10 64 7 63 5 62 L5 67 C8 70 12 71 18 71 Z" fill="var(--d-skin)" />
        <ellipse cx="5" cy="64" rx="6.5" ry="5.5" fill="var(--d-shade)" />
        <path d="M12 70 C14 48 34 40 54 40 C74 40 92 50 96 70 Z" fill="var(--d-skin)" />
        {[[26, 56], [38, 48], [52, 45], [66, 48], [78, 56], [32, 63], [46, 57], [60, 57], [72, 63]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.4" fill="var(--d-shade)" />
        ))}
        <rect x="14" y="66" width="82" height="7" rx="3.5" fill="var(--d-belly)" />
        <ellipse cx="101" cy="66" rx="11" ry="8" fill="var(--d-skin)" />
        <Eye x={103} y={63} r={3.4} />
        <Cheek x={106} y={69} />
        <Smile d="M104 70 Q108 71 111 68" />
      </g>
      <Leg x={18} y={68} h={24} w={13} side="b" />
      <Leg x={62} y={68} h={24} w={13} side="a" />
    </>
  )
}

const SHAPES: Record<DinoKind, () => React.ReactElement> = {
  trex: Trex,
  triceratops: Triceratops,
  stegosaurus: Stegosaurus,
  brachiosaurus: Brachiosaurus,
  pterodactyl: Pterodactyl,
  ankylosaurus: Ankylosaurus,
}

/** One of the party's original, chunky dinosaurs, facing right. `moving` makes it walk (or fly). */
export function Dino({ kind, moving = false, color, size, className = '', label, ...rest }: { kind: DinoKind; moving?: boolean; color?: string; size?: number; className?: string; label?: string } & Omit<React.SVGProps<SVGSVGElement>, 'color'>) {
  const Shape = SHAPES[kind] ?? Trex
  const skin = color ?? `var(--inv-${kind})`
  const style = {
    '--d-skin': skin,
    '--d-shade': `color-mix(in oklab, ${skin} 70%, var(--inv-ink))`,
    '--d-belly': `color-mix(in oklab, ${skin} 30%, var(--inv-paper))`,
    width: size,
  } as React.CSSProperties
  return (
    <svg className={`dn-dino ${moving ? 'is-moving' : ''} ${className}`} viewBox="0 0 116 100" style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest}>
      <Shape />
    </svg>
  )
}

export const firstName = (name: string | null | undefined) => (name ?? '').trim().split(/\s+/)[0] ?? ''

export const DAY = 86400000
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / DAY)

/** Ticks every `ms` so countdowns stay right. */
export function useNow(ms = 60000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export const mapsUrl = (party: Party) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${party.place.name}, ${party.place.address}`)}`

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A calendar file (.ics) for the party, as a data URL a link can download. */
export function icsUrl(party: Party, title: string, details: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Dino birthday//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:dino-birthday-${stamp(party.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(party.start)}`,
    `DTEND:${stamp(party.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(`${party.place.name}, ${party.place.address}`)}`,
    `DESCRIPTION:${escapeIcs(details)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}

export const googleCalendarUrl = (party: Party, title: string, details: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(party.start)}/${stamp(party.end)}&location=${encodeURIComponent(`${party.place.name}, ${party.place.address}`)}&details=${encodeURIComponent(details)}`

/** Date and time words for the party in the reader's language, in the party's own time zone. */
export function partyDates(party: Party, locale: string) {
  const tz = { timeZone: party.timeZone }
  const day = new Intl.DateTimeFormat(locale, { ...tz, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(party.start))
  const time = new Intl.DateTimeFormat(locale, { ...tz, hour: 'numeric', minute: '2-digit' })
  const deadline = new Intl.DateTimeFormat(locale, { ...tz, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(party.rsvpBy))
  return { day, from: time.format(new Date(party.start)), to: time.format(new Date(party.end)), deadline }
}
