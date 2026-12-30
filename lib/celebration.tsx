import * as React from 'react'
import * as kunobi from 'kunobi'

/*
 * What every big-event invitation shares: the event's data shape, the replies store and its rows,
 * the reply form, the host's live dashboard, and the shell that shows guests the invitation and
 * the hosts both. Each invitation brings only its own design (the part guests see first) and
 * styles the form through CSS variables:
 *
 *   --cel-accent   buttons, chosen options      --cel-ink     text
 *   --cel-paper    the form's background        --cel-line    borders
 *   --cel-display  the display font             --cel-body    the body font
 *   --cel-radius   corners of fields and buttons
 *
 * The dashboard is drawn with the Kunobi theme's tokens (light and dark) and takes only
 * --cel-accent from the invitation. Words come from the page's own WORDS (`rsvp`, `org`, `app`),
 * so they are translated with the rest of the page.
 *
 * Every store built on this has the same fields: a row per reply in `guests` and a row per
 * invitation sent in `invited` (see wedding-garden's store.json for the shape and its rules).
 */

type W = Record<string, any>

export type YesNo = 'yes' | 'no'

export interface Moment { id: string; title: string; start: string; end: string; place: string; address?: string; text: string }
export interface MenuOption { id: string; label: string }
/** Who a reply counts: one guest and maybe a plus-one (weddings, quinceañeras), or a family with adults and children. */
export type PartyKind = 'plusOne' | 'family'
export interface Ask {
  party: PartyKind
  /** The most adults and children one family reply can bring (`family`). */
  maxAdults?: number
  maxKids?: number
  menu: boolean
  song: boolean
  allergy: boolean
  /** One yes-or-no question of the event's own, such as joining the waltz. */
  extra?: { question: string; yes: string; no: string; tally: string }
}
export interface Celebration {
  kind: 'wedding' | 'quince' | 'communion'
  /** Who invites, as guests read it: "Clara & Tomás", "Sofía", "Mateo". */
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  moments: Moment[]
  menus: MenuOption[]
  ask: Ask
  inviteLink: string
  whatsapp: string
  /** The hosts' photo for the invitation's cover (a path in the space, such as assets/foto.jpg); without it the design's own art shows. */
  photo?: string
  /** The hashtag guests share their photos with, without the #. */
  hashtag?: string
  /** The invitation's music: an audio file in the space (assets/cancion.mp3), or one of the built-in tunes (MELODIES). */
  music?: string
}

export interface Reply {
  id: string
  name: string
  first: string
  rsvp: YesNo
  going: string[]
  adults: number
  kids: number
  people: number
  menu: string
  plusOne: string
  plusMenu: string
  extra: YesNo | ''
  allergy: string
  song: string
  message: string
  at: string
}

type RowIn = Partial<Record<keyof Reply, unknown>>
export interface CelebrationStore {
  guests: Record<string, RowIn>
  invited: Record<string, { name?: string | null; group?: string | null }>
}

export interface StoreStatus {
  status?: string
  reason?: string
  canEdit?: boolean
  actor?: { kind?: string; id?: string }
  totals?: Record<string, number>
  roles?: string[]
}

const yn = (v: unknown): YesNo => (v === 'yes' ? 'yes' : 'no')
const int = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : fallback)
const text = (v: unknown) => (typeof v === 'string' ? v : '')

/** The first word of a name: what other guests see. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** The store's rows as replies, oldest first. Other guests' rows carry only first name, reply and moments. */
export function replies(data: CelebrationStore | undefined): Reply[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => {
      const rsvp = yn(r?.rsvp)
      const plusOne = text(r?.plusOne)
      const adults = int(r?.adults, rsvp === 'yes' ? (plusOne ? 2 : 1) : 0)
      const kids = int(r?.kids)
      return {
        id,
        name: text(r?.name) || text(r?.first),
        first: text(r?.first) || firstName(text(r?.name)),
        rsvp,
        going: text(r?.going).split(',').map((s) => s.trim()).filter(Boolean),
        adults,
        kids,
        people: int(r?.people, rsvp === 'yes' ? adults + kids : 0),
        menu: text(r?.menu),
        plusOne,
        plusMenu: text(r?.plusMenu),
        extra: r?.extra === 'yes' || r?.extra === 'no' ? (r.extra as YesNo) : '',
        allergy: text(r?.allergy),
        song: text(r?.song),
        message: text(r?.message),
        at: text(r?.at),
      } satisfies Reply
    })
    .filter((r) => r.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/** Something another guest just did, seen by comparing the rows between two updates. */
export interface LiveEvent { key: string; id: string; first: string; kind: 'yes' | 'no' | 'changed'; at: number }
const signature = (r: Reply) => `${r.rsvp}|${r.going.join(',')}|${r.people}`

/**
 * What changed in other guests' replies while the page is open, newest first. The first load is the
 * baseline and makes no events; nothing here is invented: no update, no event.
 */
export function useLiveFeed(all: Reply[], ready: boolean, self?: string) {
  const before = React.useRef<Map<string, string> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  React.useEffect(() => {
    if (!ready) return
    const prev = before.current
    before.current = new Map(all.map((r) => [r.id, signature(r)]))
    if (!prev) return
    const now = Date.now()
    const found: LiveEvent[] = []
    for (const r of all) {
      if (r.id === self) continue
      const old = prev.get(r.id)
      if (old === signature(r)) continue
      const kind = old && old.startsWith(`${r.rsvp}|`) ? 'changed' : r.rsvp
      found.push({ key: `${r.id}:${now}`, id: r.id, first: r.first, kind, at: now })
    }
    if (found.length) setEvents((list) => [...found, ...list].slice(0, 12))
  }, [all, ready, self])
  return events
}

/** The ids that changed in the last `ms`: they enter with a small animation. */
export const freshIds = (events: LiveEvent[], now: number, ms = 12000) => new Set(events.filter((e) => now - e.at < ms).map((e) => e.id))

/** Shows the sample rows in the reader's language (the page's `t.data('rsvp', …)`); rows guests write stay as written. */
type Localize = (live: CelebrationStore) => CelebrationStore
const Ctx = React.createContext<{ store: string; localize?: Localize } | null>(null)

/** The replies store, its status and what both views derive from them. */
export function useCelebration() {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error('useCelebration needs a CelebrationApp around it')
  const raw = kunobi.useStore(ctx.store) as CelebrationStore | undefined
  const status = (kunobi.useStoreStatus(ctx.store) ?? {}) as StoreStatus
  const data = React.useMemo(() => (raw && ctx.localize ? ctx.localize(raw) : raw), [raw, ctx.localize])
  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => ({ name: r?.name ?? '', group: r?.group ?? '' })).filter((r) => r.name), [data])
  const events = useLiveFeed(all, open && !!data, actorId)
  return { store: ctx.store, data, status, open, actorId, all, invited, events }
}

/* ------------------------------------------------------------------------------------------------
 * Dates, links and small helpers
 * --------------------------------------------------------------------------------------------- */

const fmt = (locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options })
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}
export const longDate = (iso: string, locale: string, tz: string) => fmt(locale, tz, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
export const shortDate = (iso: string, locale: string, tz: string) => fmt(locale, tz, { day: 'numeric', month: 'long' }).format(new Date(iso))
export const time = (iso: string, locale: string, tz: string) => fmt(locale, tz, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const dateParts = (iso: string, locale: string, tz: string) => ({
  weekday: fmt(locale, tz, { weekday: 'long' }).format(new Date(iso)),
  day: fmt(locale, tz, { day: 'numeric' }).format(new Date(iso)),
  month: fmt(locale, tz, { month: 'long' }).format(new Date(iso)),
  monthShort: fmt(locale, tz, { month: 'short' }).format(new Date(iso)).replace('.', ''),
  year: fmt(locale, tz, { year: 'numeric' }).format(new Date(iso)),
})
/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)
/** Days, hours and minutes left until `iso` (zeros once it has passed). */
export function countdown(iso: string, now: number) {
  const ms = Math.max(0, new Date(iso).getTime() - now)
  return { days: Math.floor(ms / 86400000), hours: Math.floor(ms / 3600000) % 24, minutes: Math.floor(ms / 60000) % 60, seconds: Math.floor(ms / 1000) % 60 }
}

/** The current time, ticking every `ms`. */
export function useNow(ms = 30000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** Whether the reader asked for less motion. */
export function useReducedMotion() {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  const [reduced, setReduced] = React.useState(() => !!query?.matches)
  React.useEffect(() => {
    if (!query) return
    const on = () => setReduced(query.matches)
    query.addEventListener?.('change', on)
    return () => query.removeEventListener?.('change', on)
  }, [query])
  return reduced
}

/** Whether one-off entrance animations may run: only in a visible window that allows motion. */
export function useArmed() {
  const reduced = useReducedMotion()
  const [visible] = React.useState(() => typeof document !== 'undefined' && document.visibilityState === 'visible')
  return visible && !reduced
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** One calendar file with every moment, as a data URL any calendar app opens. */
export function calendarFile(c: Celebration, title: string) {
  const events = c.moments.flatMap((m) => [
    'BEGIN:VEVENT',
    `UID:${c.kind}-${m.id}-${stamp(m.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(m.start)}`,
    `DTEND:${stamp(m.end)}`,
    `SUMMARY:${escapeIcs(`${title}: ${m.title}`)}`,
    `LOCATION:${escapeIcs(m.address ? `${m.place}, ${m.address}` : `${c.venue}, ${c.address}`)}`,
    `DESCRIPTION:${escapeIcs(m.text)}`,
    'END:VEVENT',
  ])
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kunobi//Invitation//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events, 'END:VCALENDAR'].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}

/** Directions to a place in the phone's maps app. */
export const directions = (place: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`
/** A WhatsApp link: to the hosts' number when the data has one, else to any chat the person picks. */
export const whatsapp = (message: string, number = '') => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`

/** Copies `text`, falling back to a hidden text box where the clipboard API is not allowed. */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    try {
      const box = document.createElement('textarea')
      box.value = value
      box.setAttribute('readonly', '')
      box.style.position = 'fixed'
      box.style.opacity = '0'
      document.body.appendChild(box)
      box.select()
      const ok = document.execCommand('copy')
      box.remove()
      return ok
    } catch {
      return false
    }
  }
}

function useCopied() {
  const [copied, setCopied] = React.useState('')
  const copy = async (key: string, value: string) => {
    if (await copyText(value)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }
  return [copied, copy] as const
}

/* ------------------------------------------------------------------------------------------------
 * What families ask for on top of the design: music, their photo, a hashtag for the guests'
 * photos and a way to ask them something
 * --------------------------------------------------------------------------------------------- */

type Voice = 'bell' | 'pluck' | 'keys' | 'pad' | 'bass'

/** A built-in tune: a loop of chords played as an arpeggio over a bass, written for these invitations. */
interface Melody {
  bpm: number
  /** Steps in one bar. */
  steps: number
  /** One chord per bar, as MIDI notes from low to high. */
  chords: number[][]
  /** For each step, which chord tone the lead plays (counting up past the top an octave higher); -1 rests. */
  arp: number[]
  lead: Voice
  /** Octaves the lead sits above the chord. */
  lift: number
  /** Steps where the bass plays the chord's root, two octaves down. */
  bass: number[]
  /** Steps where the whole chord sounds on `keys`. */
  stabs?: number[]
  /** A held chord under the bar. */
  pad?: boolean
  volume?: number
}

export const MELODIES: Record<string, Melody> = {
  // A music box waltz under the trees: C, A minor, F, G.
  romance: { bpm: 84, steps: 6, chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], arp: [0, 1, 2, 3, 2, 1], lead: 'bell', lift: 1, bass: [0], pad: true },
  // Warm plucked guitar at sunset: D, B minor, G, A.
  sunset: { bpm: 92, steps: 8, chords: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], arp: [0, 2, 1, 2, 3, 2, 1, 2], lead: 'pluck', lift: 0, bass: [0, 4], pad: true },
  // A soft groove for the record: A minor 7, D 9, F major 7, E 7.
  groove: { bpm: 108, steps: 8, chords: [[57, 60, 64, 67], [54, 57, 60, 64], [53, 57, 60, 64], [52, 56, 59, 62]], arp: [-1, -1, 4, -1, 3, -1, 2, 1], lead: 'pluck', lift: 0, bass: [0, 3, 4, 6], stabs: [2, 5] },
  // A ballroom waltz: E flat, C minor, A flat, B flat, oom-pah-pah.
  waltz: { bpm: 108, steps: 3, chords: [[63, 67, 70], [60, 63, 67], [56, 60, 63], [58, 62, 65]], arp: [2, 3, 4], lead: 'bell', lift: 1, bass: [0], stabs: [1, 2], pad: true },
  // A night-club arpeggio: F minor, D flat, A flat, E flat.
  pulse: { bpm: 116, steps: 16, chords: [[53, 56, 60], [49, 53, 56], [56, 60, 63], [51, 55, 58]], arp: [0, 1, 2, 3, 2, 1, 4, 3, 0, 1, 2, 3, 5, 4, 3, 2], lead: 'pluck', lift: 1, bass: [0, 4, 8, 12], pad: true, volume: 0.8 },
  // Bright pop: A, E, F sharp minor, D.
  pop: { bpm: 104, steps: 8, chords: [[57, 61, 64], [56, 59, 64], [54, 57, 61], [54, 57, 62]], arp: [0, 1, 2, 1, 3, 2, 4, 2], lead: 'pluck', lift: 1, bass: [0, 3, 4], stabs: [2, 6] },
  // A slow hymn: F, D minor, B flat, C.
  hymn: { bpm: 64, steps: 4, chords: [[57, 60, 65], [57, 62, 65], [58, 62, 65], [55, 60, 64]], arp: [0, 2, 1, 3], lead: 'bell', lift: 1, bass: [0], pad: true },
  // A lullaby on a music box, in six: G, E minor, C, D.
  lullaby: { bpm: 72, steps: 6, chords: [[55, 59, 62], [55, 59, 64], [55, 60, 64], [54, 57, 62]], arp: [0, 2, 1, 3, 2, 4], lead: 'bell', lift: 1, bass: [0] },
  // Calm piano: D, A, B minor, G.
  calm: { bpm: 70, steps: 8, chords: [[62, 66, 69], [61, 64, 69], [59, 62, 66], [59, 62, 67]], arp: [0, -1, 2, -1, 1, -1, 3, -1], lead: 'keys', lift: 0, bass: [0], pad: true },
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Plays a built-in tune with Web Audio until stopped: a step scheduler a little ahead of the clock. */
function playMelody(m: Melody) {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC()
  const master = ctx.createGain()
  master.gain.setValueAtTime(0, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.22 * (m.volume ?? 1), ctx.currentTime + 1.6)
  const comp = ctx.createDynamicsCompressor()
  master.connect(comp).connect(ctx.destination)
  // A small hall: stereo noise fading out over two seconds.
  const verb = ctx.createConvolver()
  const len = Math.floor(ctx.sampleRate * 2.2)
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  }
  verb.buffer = ir
  const wet = ctx.createGain()
  wet.gain.value = 0.32
  verb.connect(wet).connect(master)
  const out = (node: AudioNode) => { node.connect(master); node.connect(verb) }

  const note = (voice: Voice, midi: number, at: number, length: number, level = 1) => {
    const g = ctx.createGain()
    const f = hz(midi)
    const osc = (type: OscillatorType, freq: number, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune; return o }
    let oscs: OscillatorNode[] = []
    let tail = at + length
    if (voice === 'bell') {
      const a = osc('sine', f), b = osc('sine', f * 3.01), bg = ctx.createGain()
      bg.gain.setValueAtTime(0.18, at); bg.gain.exponentialRampToValueAtTime(0.001, at + 0.6)
      a.connect(g); b.connect(bg).connect(g); oscs = [a, b]
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.16 * level, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, at + 1.8)
      tail = at + 1.9
    } else if (voice === 'pluck' || voice === 'keys') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'
      lp.frequency.setValueAtTime(voice === 'pluck' ? 3200 : 2000, at); lp.frequency.exponentialRampToValueAtTime(500, at + 0.5)
      const a = osc('triangle', f, -5), b = osc(voice === 'pluck' ? 'sawtooth' : 'triangle', f, 5)
      const bg = ctx.createGain(); bg.gain.value = voice === 'pluck' ? 0.25 : 0.6
      a.connect(lp); b.connect(bg).connect(lp); lp.connect(g); oscs = [a, b]
      const decay = voice === 'pluck' ? 0.7 : 1.1
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.13 * level, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, at + decay)
      tail = at + decay + 0.05
    } else if (voice === 'pad') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900
      const a = osc('sawtooth', f, -8), b = osc('sawtooth', f, 8)
      a.connect(lp); b.connect(lp); lp.connect(g); oscs = [a, b]
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.022 * level, at + 0.7); g.gain.setValueAtTime(0.022 * level, at + length); g.gain.linearRampToValueAtTime(0.0001, at + length + 0.9)
      tail = at + length + 1
    } else {
      const a = osc('sine', f), b = osc('triangle', f), bg = ctx.createGain(); bg.gain.value = 0.35
      a.connect(g); b.connect(bg).connect(g); oscs = [a, b]
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.22 * level, at + 0.01); g.gain.exponentialRampToValueAtTime(0.001, at + Math.min(length, 0.9))
      tail = at + Math.min(length, 0.9) + 0.05
    }
    out(g)
    for (const o of oscs) { o.start(at); o.stop(tail) }
  }

  const step = 60 / m.bpm / (m.steps % 3 === 0 ? m.steps / 3 : m.steps / 4)
  let next = ctx.currentTime + 0.1
  let i = 0
  const tick = () => {
    while (next < ctx.currentTime + 0.15) {
      const bar = Math.floor(i / m.steps) % m.chords.length
      const loop = Math.floor(i / (m.steps * m.chords.length))
      const s = i % m.steps
      const chord = m.chords[bar]
      if (s === 0 && m.pad) for (const n of chord) note('pad', n, next, step * m.steps)
      if (m.bass.includes(s)) note('bass', chord[0] - (s === 0 ? 24 : 12) - (chord[0] > 56 ? 12 : 0), next, step * 2)
      if (m.stabs?.includes(s)) for (const n of chord) note('keys', n, next, step, 0.6)
      const k = m.arp[s]
      if (k >= 0) {
        const lift = m.lift + (loop % 2 === 1 && m.lead === 'bell' ? 1 : 0)
        note(m.lead, chord[k % chord.length] + 12 * (Math.floor(k / chord.length) + lift), next, step, s === 0 ? 1 : 0.8)
      }
      next += step
      i++
    }
  }
  tick()
  const timer = window.setInterval(tick, 25)
  return {
    stop() {
      window.clearInterval(timer)
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5)
      window.setTimeout(() => void ctx.close(), 700)
    },
  }
}

const MUSIC_CUE = 'celebration:music'

/** Starts the invitation's music from a guest's own tap (opening the envelope, pulling the record). */
export const startMusic = () => window.dispatchEvent(new Event(MUSIC_CUE))

/** The tune each kind of event gets when the data names none. */
const DEFAULT_MUSIC: Record<Celebration['kind'], string> = { wedding: 'romance', quince: 'waltz', communion: 'hymn' }

/**
 * The music button: guests start the invitation's music with a tap (browsers allow no sound
 * before one), and it pauses when they leave the tab. A file in the space plays as it is; a
 * built-in tune is played live. Until the first tap it shows its label.
 */
export function MusicButton({ c, w }: { c: Celebration; w: W }) {
  const [playing, setPlaying] = React.useState(false)
  const [touched, setTouched] = React.useState(false)
  const player = React.useRef<{ stop(): void } | null>(null)
  const audio = React.useRef<HTMLAudioElement | null>(null)
  const source = c.music || DEFAULT_MUSIC[c.kind]
  const melody = MELODIES[source]

  const stop = React.useCallback(() => {
    player.current?.stop()
    player.current = null
    audio.current?.pause()
    setPlaying(false)
  }, [])
  const start = () => {
    if (melody) {
      try { player.current = playMelody(melody) } catch { return }
    } else {
      audio.current ??= Object.assign(new Audio(source), { loop: true, volume: 0.6 })
      void audio.current.play().catch(() => setPlaying(false))
    }
    setPlaying(true)
  }
  const startRef = React.useRef(start)
  startRef.current = start
  React.useEffect(() => {
    const cue = () => { setTouched(true); if (!player.current && !(audio.current && !audio.current.paused)) startRef.current() }
    window.addEventListener(MUSIC_CUE, cue)
    return () => window.removeEventListener(MUSIC_CUE, cue)
  }, [])
  React.useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') stop() }
    document.addEventListener('visibilitychange', away)
    return () => { document.removeEventListener('visibilitychange', away); stop() }
  }, [stop])
  if (!source) return null
  return (
    <button
      type="button"
      className={`cel-music ${playing ? 'is-on' : ''} ${touched ? '' : 'is-new'}`}
      aria-pressed={playing}
      aria-label={playing ? w.musicOff : w.musicOn}
      onClick={() => { setTouched(true); if (playing) stop(); else start() }}
    >
      <span className="cel-music-icon" aria-hidden="true">
        {playing ? <><i /><i /><i /><i /></> : (
          <svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 18.5a3 3 0 1 1-2-2.83V5l12-2v12.5a3 3 0 1 1-2-2.83V6.3l-8 1.33z" fill="currentColor" /></svg>
        )}
      </span>
      {!touched && <span className="cel-music-label">{w.musicOn}</span>}
    </button>
  )
}

/** The hosts' photo when the data has one; the design's own art otherwise. */
export function Portrait({ c, w, className = '', children }: { c: Celebration; w: W; className?: string; children?: React.ReactNode }) {
  if (!c.photo) return <>{children}</>
  return <img className={`cel-photo ${className}`} src={c.photo} alt={w.app.photoAlt({ name: c.hosts })} loading="eager" decoding="async" />
}

/** "Share your photos": the event's hashtag, to copy. Nothing when the data has none. */
export function PhotoTag({ c, w, className = '' }: { c: Celebration; w: W; className?: string }) {
  const [copied, copy] = useCopied()
  if (!c.hashtag) return null
  const tag = `#${c.hashtag.replace(/^#/, '')}`
  return (
    <section className={`cel-tag ${className}`}>
      <svg className="cel-tag-icon" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="6" y="12" width="36" height="28" rx="6" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M17 12l3-5h8l3 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="24" cy="26" r="8" fill="none" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <p className="cel-tag-kicker">{w.app.tagKicker}</p>
      <p className="cel-tag-name" style={{ '--len': tag.length } as React.CSSProperties}>{tag}</p>
      <p className="cel-tag-line">{w.app.tagLine}</p>
      <button type="button" className="cel-tag-copy" onClick={() => copy('tag', tag)}>{copied ? w.app.copied : w.app.copyTag}</button>
    </section>
  )
}

/** A quiet link to write to the hosts on WhatsApp. Nothing when the data has no number. */
export function AskHosts({ c, w, className = '' }: { c: Celebration; w: W; className?: string }) {
  if (!c.whatsapp) return null
  return (
    <a className={`cel-ask ${className}`} href={whatsapp(w.app.askMessage({ name: c.hosts }), c.whatsapp)} target="_blank" rel="noreferrer">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M8.8 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.7 2.6l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .9-.6 1.7-1.6 1.8-1.5.1-3.5-.8-5-2.4-1.3-1.4-2.1-3.1-1.9-4.2z" fill="currentColor" /></svg>
      {w.app.ask}
    </a>
  )
}

/** A short burst of confetti in the invitation's colours when a guest says yes. */
function Burst() {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <div className="cel-burst" aria-hidden="true">
      {Array.from({ length: 46 }, (_, i) => {
        const a = (i * 137.5) % 360
        const d = 120 + ((i * 53) % 220)
        return <i key={i} style={{ '--x': `${Math.cos((a * Math.PI) / 180) * d}px`, '--y': `${Math.sin((a * Math.PI) / 180) * d - 120}px`, '--r': `${(i * 77) % 540}deg`, '--h': `${(i % 5) * 22 - 44}deg`, animationDelay: `${(i % 7) * 18}ms` } as React.CSSProperties} />
      })}
    </div>
  )
}

const EXTRAS_CSS = `
.cel-music { position: fixed; right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 60; display: inline-flex; align-items: center; gap: 10px; height: 52px; min-width: 52px; padding: 0 16px; border: 0; border-radius: 999px; background: var(--cel-accent, #333); color: var(--cel-on-accent, #fff); font: 600 15px var(--cel-body, system-ui, sans-serif); box-shadow: 0 10px 28px -10px rgb(0 0 0 / .55), 0 0 0 4px color-mix(in oklab, var(--cel-accent, #333) 22%, transparent); cursor: pointer; transition: padding .3s, transform .2s; }
.cel-music:not(.is-new) { padding: 0; justify-content: center; width: 52px; }
@media (max-width: 600px) { .cel-music { padding: 0; justify-content: center; width: 52px; } .cel-music-label { display: none; } }
.cel-music:active { transform: scale(.94); }
.cel-music:focus-visible { outline: 3px solid var(--cel-ink, #000); outline-offset: 3px; }
.cel-music-icon { display: inline-flex; align-items: flex-end; justify-content: center; gap: 3px; width: 20px; height: 20px; }
.cel-music-icon i { width: 3px; height: 100%; border-radius: 2px; background: currentColor; transform-origin: bottom; animation: cel-eq 0.9s ease-in-out infinite alternate; }
.cel-music-icon i:nth-child(2) { animation-delay: -.3s; } .cel-music-icon i:nth-child(3) { animation-delay: -.6s; } .cel-music-icon i:nth-child(4) { animation-delay: -.15s; }
@keyframes cel-eq { from { transform: scaleY(.25); } to { transform: scaleY(1); } }
.cel-music.is-new::after { content: ''; position: absolute; inset: -6px; border-radius: inherit; border: 2px solid var(--cel-accent, #333); opacity: 0; animation: cel-ring 2.4s ease-out 1.2s infinite; pointer-events: none; }
@keyframes cel-ring { 0% { opacity: .7; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.25); } }
.cel-photo { display: block; width: 100%; height: 100%; object-fit: cover; }
.cel-tag { display: grid; justify-items: center; gap: 6px; max-width: 520px; margin: 0 auto; padding: clamp(28px, 6vw, 44px) 24px; border: 1px solid var(--cel-line, rgb(0 0 0 / .15)); border-radius: var(--cel-radius-card, 18px); color: var(--cel-ink, inherit); text-align: center; font-family: var(--cel-body, inherit); }
.cel-tag-icon { width: 40px; color: var(--cel-accent, currentColor); }
.cel-tag-kicker { margin: 4px 0 0; font-size: 12px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: var(--cel-accent, currentColor); }
.cel-tag-name { max-width: 100%; margin: 0; font-family: var(--cel-display, inherit); font-size: max(20px, min(44px, calc(min(100vw, 560px) * 1.45 / var(--len, 14)))); line-height: 1.15; overflow-wrap: break-word; }
.cel-tag-line { max-width: 34ch; margin: 0; font-size: 16px; line-height: 1.5; opacity: .8; }
.cel-tag-copy { margin-top: 10px; min-height: 44px; padding: 8px 22px; border: 1px solid var(--cel-accent, currentColor); border-radius: var(--cel-radius-btn, 999px); background: transparent; color: var(--cel-accent, currentColor); font: 600 15px var(--cel-body, inherit); cursor: pointer; }
.cel-ask { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: inherit; font: 500 15px var(--cel-body, inherit); text-decoration: underline; text-underline-offset: 4px; }
.cel-burst { position: fixed; left: 50%; top: 55%; z-index: 70; width: 0; height: 0; pointer-events: none; }
.cel-burst i { position: absolute; width: 9px; height: 14px; border-radius: 2px; background: color-mix(in oklch, var(--cel-accent, #e33) 85%, white); filter: hue-rotate(var(--h)); opacity: 0; animation: cel-pop 1.7s cubic-bezier(.15,.7,.3,1) forwards; }
.cel-burst i:nth-child(3n) { width: 8px; height: 8px; border-radius: 50%; background: #f4c95d; filter: none; }
.cel-burst i:nth-child(4n) { background: color-mix(in oklch, var(--cel-accent, #e33) 40%, white); }
@keyframes cel-pop { 0% { opacity: 1; transform: translate(0, 0) rotate(0); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), calc(var(--y) + 260px)) rotate(var(--r)); } }
@media (prefers-reduced-motion: reduce) { .cel-music-icon i, .cel-music.is-new::after { animation: none; } }
`

/* ------------------------------------------------------------------------------------------------
 * The shell: guests get the invitation, hosts get the dashboard too
 * --------------------------------------------------------------------------------------------- */

export interface InvitationProps {
  c: Celebration
  w: W
  locale: string
  /** Opens the link's unlock dialog for the hosts (on the web link, while still a guest). */
  onUnlock?: () => void
}

/**
 * One page, two views. Guests on the web link get the invitation. The hosts get the dashboard too:
 * in Kunobi (where the link's roles do not apply, so `roles` is absent) and on the link once they
 * unlock its `editor` role. The store's rules decide what each may read and write; this only picks
 * what to show.
 */
export function CelebrationApp({ store, c, w, locale, localize, Invitation, theme }: { store: string; c: Celebration; w: W; locale: string; localize?: Localize; Invitation: React.ComponentType<InvitationProps>; theme?: React.CSSProperties }) {
  const status = (kunobi.useStoreStatus(store) ?? {}) as StoreStatus
  const roles = status.roles
  const owner = !roles && status.status === 'open' && !!status.canEdit && status.actor?.kind !== 'visitor'
  const hosts = owner || !!roles?.includes('editor')
  const [view, setView] = React.useState<'invite' | 'organizer'>(roles?.includes('editor') ? 'organizer' : 'invite')
  const wasEditor = React.useRef(!!roles?.includes('editor'))
  React.useEffect(() => {
    const editor = !!roles?.includes('editor')
    if (editor && !wasEditor.current) setView('organizer')
    if (!editor && roles) setView('invite')
    wasEditor.current = editor
  }, [roles?.join(',')])
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  const unlock = roles && !roles.includes('editor') && requestRole ? () => void requestRole('editor') : undefined
  const value = React.useMemo(() => ({ store, localize }), [store, localize])
  return (
    <Ctx.Provider value={value}>
      <div className="cel-app" style={theme}>
        <style>{SHELL_CSS}</style>
        {hosts && (
          <nav className="cel-viewbar" aria-label={w.app.views}>
            <div role="tablist">
              <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.app.invite}</button>
              <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.app.organizer}</button>
            </div>
          </nav>
        )}
        {hosts && view === 'organizer' ? <Organizer c={c} w={w.org} locale={locale} /> : (
          <div className="cel-invite">
            <style>{EXTRAS_CSS}</style>
            <Invitation c={c} w={w} locale={locale} onUnlock={unlock} />
            <MusicButton c={c} w={w.app} />
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}

const SHELL_CSS = `
.cel-app { min-height: 100vh; }
.cel-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'Hanken Grotesk', system-ui, sans-serif; }
.cel-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.cel-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 500 15px 'Hanken Grotesk', system-ui, sans-serif; cursor: pointer; }
.cel-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`

/* ------------------------------------------------------------------------------------------------
 * The reply form
 * --------------------------------------------------------------------------------------------- */

interface Form {
  name: string
  rsvp: YesNo | ''
  going: string[]
  adults: number
  kids: number
  menu: string
  bringing: boolean
  plusOne: string
  plusMenu: string
  extra: YesNo | ''
  allergy: string
  song: string
  message: string
}

const emptyForm = (c: Celebration): Form => ({
  name: '',
  rsvp: '',
  going: c.moments.map((m) => m.id),
  adults: 1,
  kids: 0,
  menu: '',
  bringing: false,
  plusOne: '',
  plusMenu: c.menus[0]?.id ?? '',
  extra: '',
  allergy: '',
  song: '',
  message: '',
})
const fromReply = (c: Celebration, r: Reply): Form => ({
  name: r.name,
  rsvp: r.rsvp,
  going: r.rsvp === 'yes' ? r.going : c.moments.map((m) => m.id),
  adults: Math.max(1, r.adults),
  kids: r.kids,
  menu: r.menu,
  bringing: !!r.plusOne,
  plusOne: r.plusOne,
  plusMenu: r.plusMenu || c.menus[0]?.id || '',
  extra: r.extra,
  allergy: r.allergy,
  song: r.song,
  message: r.message,
})

/** The guest's own reply: the row the store holds for them, or the one they just sent. */
export function useMyReply() {
  const cel = useCelebration()
  const [optimistic, setOptimistic] = React.useState<Reply | null>(null)
  const mine = optimistic ?? (cel.actorId ? cel.all.find((r) => r.id === cel.actorId) : undefined)
  return { ...cel, mine, setOptimistic }
}

/**
 * The reply, as a card the invitation places where it wants. It asks only what the event's `ask`
 * names, shows a thank-you with the reply once sent, and lets the guest change it.
 */
export function RsvpForm({ c, w, locale, className = '', onSent }: { c: Celebration; w: W; locale: string; className?: string; onSent?: () => void }) {
  const cel = useMyReply()
  const { mine, status } = cel
  const [form, setForm] = React.useState<Form>(() => emptyForm(c))
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  /** Counts the yeses sent here, to play the confetti once for each. */
  const [burst, setBurst] = React.useState(0)
  const id = React.useId()
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const r = w.rsvp
  const ask = c.ask
  const family = ask.party === 'family'
  const yes = form.rsvp === 'yes'
  const several = c.moments.length > 1
  const rsvpDate = shortDate(c.rsvpBy, locale, c.timeZone)
  const menuName = (m: string) => c.menus.find((x) => x.id === m)?.label ?? m
  const momentName = (m: string) => c.moments.find((x) => x.id === m)?.title ?? m

  const send = async () => {
    if (!form.name.trim()) return setError(r.errName)
    if (!form.rsvp) return setError(r.errRsvp)
    if (yes && several && !form.going.length) return setError(r.errMoments)
    if (yes && ask.menu && !form.menu) return setError(r.errMenu)
    if (yes && !family && form.bringing && !form.plusOne.trim()) return setError(r.errPlusOne)
    if (status.status !== 'open') return setError(r.connecting)
    const actor = status.actor?.id
    if (!status.canEdit || !actor) return setError(r.readOnly)
    setError('')
    setSaving(true)
    const plus = yes && !family && form.bringing ? form.plusOne.trim() : ''
    const adults = yes ? (family ? form.adults : plus ? 2 : 1) : 0
    const kids = yes && family ? form.kids : 0
    const row = {
      name: form.name.trim(),
      first: family ? form.name.trim() : firstName(form.name),
      rsvp: form.rsvp as YesNo,
      going: yes ? (several ? form.going : c.moments.map((m) => m.id)).join(',') : '',
      adults,
      kids,
      people: adults + kids,
      menu: yes && ask.menu ? form.menu : '',
      plusOne: plus,
      plusMenu: plus && ask.menu ? form.plusMenu : '',
      // A choice left blank is null: the store takes only yes or no.
      extra: yes && ask.extra ? form.extra || 'no' : null,
      allergy: yes ? form.allergy.trim() : '',
      song: yes ? form.song.trim() : '',
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    cel.setOptimistic(replies({ guests: { [actor]: row }, invited: {} })[0] ?? null)
    if (yes) setBurst((b) => b + 1)
    setEditing(false)
    onSent?.()
    const result = (await kunobi.edit(cel.store, (draft: CelebrationStore) => {
      draft.guests[actor] = row
    })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    cel.setOptimistic(null)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setEditing(true)
      setError(result?.reason || r.notSaved)
    }
  }

  if (mine && !editing) {
    return (
      <div className={`cel-form cel-thanks ${className}`} role="status">
        {burst > 0 && <Burst key={burst} />}
        <p className="cel-kicker">{mine.rsvp === 'yes' ? r.thanksYesKicker : r.thanksNoKicker}</p>
        <h3>{mine.rsvp === 'yes' ? r.thanksYes({ name: mine.first }) : r.thanksNo({ name: mine.first })}</h3>
        <dl>
          {mine.rsvp === 'yes' && several && <div><dt>{r.sumMoments}</dt><dd>{mine.going.map(momentName).join(' · ')}</dd></div>}
          {mine.rsvp === 'yes' && <div><dt>{r.sumPeople}</dt><dd>{family ? r.familyLine({ adults: mine.adults, kids: mine.kids }) : mine.plusOne ? r.withPlus({ name: mine.plusOne }) : r.justYou}</dd></div>}
          {mine.rsvp === 'yes' && mine.menu && <div><dt>{r.sumMenu}</dt><dd>{menuName(mine.menu)}{mine.plusOne && mine.plusMenu ? ` · ${menuName(mine.plusMenu)}` : ''}</dd></div>}
          {mine.extra && ask.extra && <div><dt>{ask.extra.question}</dt><dd>{mine.extra === 'yes' ? ask.extra.yes : ask.extra.no}</dd></div>}
          {mine.allergy && <div><dt>{r.sumAllergy}</dt><dd>{mine.allergy}</dd></div>}
          {mine.song && <div><dt>{r.sumSong}</dt><dd>{mine.song}</dd></div>}
          {mine.message && <div><dt>{r.sumMessage}</dt><dd>{mine.message}</dd></div>}
        </dl>
        <button type="button" className="cel-btn ghost" onClick={() => { setForm(fromReply(c, mine)); setEditing(true) }} disabled={saving}>{r.change}</button>
        <style>{FORM_CSS}</style>
      </div>
    )
  }

  const choice = (name: string, value: string, current: string, label: React.ReactNode, onPick: () => void) => (
    <button type="button" role="radio" aria-checked={current === value} className="cel-choice" onClick={onPick} key={value} data-name={name}>
      {label}
    </button>
  )
  const stepper = (label: string, value: number, min: number, maxN: number, onChange: (n: number) => void) => (
    <div className="cel-stepper">
      <span>{label}</span>
      <button type="button" aria-label={r.less({ what: label })} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>−</button>
      <b aria-live="polite">{value}</b>
      <button type="button" aria-label={r.more({ what: label })} onClick={() => onChange(Math.min(maxN, value + 1))} disabled={value >= maxN}>+</button>
    </div>
  )

  return (
    <form className={`cel-form ${className}`} onSubmit={(e) => { e.preventDefault(); void send() }} noValidate>
      <p className="cel-kicker">{r.kicker}</p>
      <h3>{r.title}</h3>
      <p className="cel-by">{r.replyBy({ date: rsvpDate })}</p>
      <label className="cel-field">
        <span>{family ? r.familyName : r.yourName}</span>
        <input id={`${id}-name`} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={family ? r.familyPlaceholder : r.namePlaceholder} />
      </label>
      <div className="cel-field">
        <span id={`${id}-rsvp`}>{r.willYou}</span>
        <div className="cel-choices" role="radiogroup" aria-labelledby={`${id}-rsvp`}>
          {choice('rsvp', 'yes', form.rsvp, r.yes, () => set('rsvp', 'yes'))}
          {choice('rsvp', 'no', form.rsvp, r.no, () => set('rsvp', 'no'))}
        </div>
      </div>
      {yes && (
        <>
          {several && (
            <div className="cel-field">
              <span>{r.which}</span>
              <div className="cel-checks">
                {c.moments.map((m) => (
                  <label key={m.id} className="cel-check">
                    <input type="checkbox" checked={form.going.includes(m.id)} onChange={(e) => set('going', e.target.checked ? [...form.going, m.id] : form.going.filter((g) => g !== m.id))} />
                    <span><b>{m.title}</b><small>{time(m.start, locale, c.timeZone)} · {m.place}</small></span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {family ? (
            <div className="cel-field">
              <span>{r.howMany}</span>
              <div className="cel-steppers">
                {stepper(r.adults, form.adults, 1, ask.maxAdults ?? 6, (n) => set('adults', n))}
                {stepper(r.kids, form.kids, 0, ask.maxKids ?? 6, (n) => set('kids', n))}
              </div>
            </div>
          ) : null}
          {ask.menu && (
            <div className="cel-field">
              <span id={`${id}-menu`}>{family ? r.menuFamily : r.menu}</span>
              <div className="cel-choices" role="radiogroup" aria-labelledby={`${id}-menu`}>
                {c.menus.map((m) => choice('menu', m.id, form.menu, m.label, () => set('menu', m.id)))}
              </div>
              {family && form.kids > 0 && <small className="cel-note">{r.kidsMenu}</small>}
            </div>
          )}
          {!family && (
            <div className="cel-field">
              <label className="cel-toggle">
                <input type="checkbox" checked={form.bringing} onChange={(e) => set('bringing', e.target.checked)} />
                <span>{r.bringing}</span>
              </label>
              {form.bringing && (
                <div className="cel-plus">
                  <input value={form.plusOne} onChange={(e) => set('plusOne', e.target.value)} placeholder={r.plusPlaceholder} aria-label={r.plusName} />
                  {ask.menu && (
                    <div className="cel-choices small" role="radiogroup" aria-label={r.plusMenu}>
                      {c.menus.map((m) => choice('plusMenu', m.id, form.plusMenu, m.label, () => set('plusMenu', m.id)))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {ask.extra && (
            <div className="cel-field">
              <span id={`${id}-extra`}>{ask.extra.question}</span>
              <div className="cel-choices" role="radiogroup" aria-labelledby={`${id}-extra`}>
                {choice('extra', 'yes', form.extra, ask.extra.yes, () => set('extra', 'yes'))}
                {choice('extra', 'no', form.extra, ask.extra.no, () => set('extra', 'no'))}
              </div>
            </div>
          )}
          {ask.allergy && (
            <label className="cel-field">
              <span>{r.allergy}</span>
              <input value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={r.allergyPlaceholder} />
            </label>
          )}
          {ask.song && (
            <label className="cel-field">
              <span>{r.song}</span>
              <input value={form.song} onChange={(e) => set('song', e.target.value)} placeholder={r.songPlaceholder} />
            </label>
          )}
        </>
      )}
      {form.rsvp && (
        <label className="cel-field">
          <span>{r.message}</span>
          <textarea value={form.message} onChange={(e) => set('message', e.target.value)} rows={3} placeholder={r.messagePlaceholder} />
        </label>
      )}
      {error && <p className="cel-error" role="alert">{error}</p>}
      <button type="submit" className="cel-btn" disabled={saving}>{saving ? r.sending : mine ? r.save : r.send}</button>
      <p className="cel-private">{r.private}</p>
      <style>{FORM_CSS}</style>
    </form>
  )
}

const FORM_CSS = `
.cel-form { --a: var(--cel-accent, #6b4f3a); --ink: var(--cel-ink, #2b2420); --line: var(--cel-line, color-mix(in oklab, var(--ink) 18%, transparent)); display: grid; gap: 16px; padding: clamp(20px, 4vw, 32px); border-radius: var(--cel-radius-card, 18px); background: var(--cel-paper, #fffdf8); color: var(--ink); font-family: var(--cel-body, system-ui, sans-serif); font-size: 16px; line-height: 1.45; text-align: left; box-sizing: border-box; }
.cel-form * { box-sizing: border-box; }
.cel-form h3 { margin: 0; font-family: var(--cel-display, Georgia, serif); font-size: clamp(26px, 4vw, 34px); font-weight: 500; line-height: 1.1; }
.cel-kicker { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--a); }
.cel-by { margin: -8px 0 0; font-size: 14px; opacity: .7; }
.cel-field { display: grid; gap: 8px; }
.cel-field > span { font-size: 14px; font-weight: 600; }
.cel-form input:not([type='checkbox']), .cel-form textarea { width: 100%; min-height: 46px; padding: 10px 14px; border: 1px solid var(--line); border-radius: var(--cel-radius, 12px); background: color-mix(in oklab, var(--cel-paper, #fff) 70%, white); color: var(--ink); font: inherit; }
.cel-form textarea { resize: vertical; }
.cel-form input:focus-visible, .cel-form textarea:focus-visible, .cel-form button:focus-visible { outline: 2px solid var(--a); outline-offset: 2px; }
.cel-choices { display: flex; flex-wrap: wrap; gap: 8px; }
.cel-choice { min-height: 44px; padding: 8px 18px; border: 1px solid var(--line); border-radius: var(--cel-radius, 12px); background: transparent; color: var(--ink); font: inherit; font-weight: 500; cursor: pointer; transition: background .2s, color .2s, border-color .2s; }
.cel-choice[aria-checked='true'] { border-color: var(--a); background: var(--a); color: var(--cel-on-accent, #fff); }
.cel-choices.small .cel-choice { min-height: 40px; padding: 6px 14px; font-size: 14px; }
.cel-checks { display: grid; gap: 8px; }
.cel-check { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border: 1px solid var(--line); border-radius: var(--cel-radius, 12px); cursor: pointer; }
.cel-check input, .cel-toggle input { width: 20px; height: 20px; accent-color: var(--a); }
.cel-check span { display: grid; }
.cel-check small { font-size: 13px; opacity: .7; }
.cel-toggle { display: flex; align-items: center; gap: 10px; font-weight: 600; cursor: pointer; }
.cel-plus { display: grid; gap: 8px; }
.cel-steppers { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; }
.cel-stepper { display: grid; grid-template-columns: 1fr 40px 34px 40px; align-items: center; gap: 6px; padding: 6px 6px 6px 14px; border: 1px solid var(--line); border-radius: var(--cel-radius, 12px); }
.cel-stepper button { width: 40px; height: 40px; border: 0; border-radius: 50%; background: color-mix(in oklab, var(--a) 14%, transparent); color: var(--a); font-size: 20px; cursor: pointer; }
.cel-stepper button:disabled { opacity: .35; cursor: default; }
.cel-stepper b { text-align: center; font-size: 18px; }
.cel-note { font-size: 13px; opacity: .75; }
.cel-error { margin: 0; padding: 10px 14px; border-radius: var(--cel-radius, 12px); background: color-mix(in oklab, #c0392b 12%, transparent); color: #8e2a1f; font-size: 14px; }
.cel-btn { justify-self: start; min-height: 48px; padding: 10px 26px; border: 1px solid var(--a); border-radius: var(--cel-radius-btn, 999px); background: var(--a); color: var(--cel-on-accent, #fff); font: inherit; font-weight: 600; letter-spacing: .02em; cursor: pointer; }
.cel-btn.ghost { background: transparent; color: var(--a); }
.cel-btn:disabled { opacity: .6; cursor: default; }
.cel-private { margin: 0; font-size: 12px; opacity: .6; }
.cel-thanks dl { display: grid; gap: 10px; margin: 0; }
.cel-thanks dl div { display: grid; grid-template-columns: minmax(110px, 160px) 1fr; gap: 12px; padding-top: 10px; border-top: 1px solid var(--line); }
.cel-thanks dt { font-size: 13px; font-weight: 600; opacity: .7; }
.cel-thanks dd { margin: 0; }
@media (max-width: 520px) { .cel-thanks dl div { grid-template-columns: 1fr; gap: 2px; } }
`

/** The first names of everyone coming, for the invitation's "who's coming" part. */
export function useComing() {
  const cel = useMyReply()
  const coming = cel.all.filter((r) => r.rsvp === 'yes')
  const now = useNow(5000)
  const fresh = freshIds(cel.events, now)
  const people = coming.reduce((n, r) => n + r.people, 0)
  return { ...cel, coming, people, fresh, latest: cel.events[0] && now - cel.events[0].at < 120000 ? cel.events[0] : undefined }
}

/* ------------------------------------------------------------------------------------------------
 * The hosts' dashboard
 * --------------------------------------------------------------------------------------------- */

type Filter = 'all' | 'yes' | 'no' | 'none'

/** Whether reply `r` answers for the invited name `name` (same name, accents and case aside). */
const answers = (r: Reply, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

export function Organizer({ c, w, locale }: { c: Celebration; w: W; locale: string }) {
  const { data, status, all, invited, events } = useCelebration()
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [search, setSearch] = React.useState('')
  const [open, setOpen] = React.useState<Record<string, boolean>>({})
  const shown = <T,>(key: string, list: T[], n: number) => (open[key] ? list : list.slice(0, n))
  const more = (key: string, list: unknown[], n: number) =>
    list.length > n && (
      <button type="button" className="oz-more" aria-expanded={!!open[key]} onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}>
        {open[key] ? w.showLess : w.showMore({ count: list.length - n })}
      </button>
    )
  const [copied, copy] = useCopied()
  const fresh = freshIds(events, Date.now())
  const recent = events.slice(0, 2)
  const tz = c.timeZone
  const family = c.ask.party === 'family'
  const menuName = (m: string) => c.menus.find((x) => x.id === m)?.label ?? m

  const yes = all.filter((r) => r.rsvp === 'yes')
  const no = all.filter((r) => r.rsvp === 'no')
  const waiting = invited.filter((i) => !all.some((r) => answers(r, i.name)))
  const people = yes.reduce((n, r) => n + r.people, 0)
  const kids = yes.reduce((n, r) => n + r.kids, 0)
  const lastPeople = React.useRef(people)
  const [gain, setGain] = React.useState<{ n: number; key: number } | null>(null)
  React.useEffect(() => {
    const before = lastPeople.current
    lastPeople.current = people
    if (people > before && events.length) setGain({ n: people - before, key: Date.now() })
  }, [people])
  React.useEffect(() => {
    if (!gain) return
    const t = setTimeout(() => setGain(null), 2600)
    return () => clearTimeout(t)
  }, [gain])
  const plusOnes = yes.filter((r) => r.plusOne)
  const moments = c.moments.map((m) => ({ ...m, n: yes.filter((r) => r.going.includes(m.id)).reduce((n, r) => n + r.people, 0) }))
  const menus = Object.fromEntries(c.menus.map((m) => [m.id, 0])) as Record<string, number>
  for (const r of yes) {
    if (r.menu && r.menu in menus) menus[r.menu] += family ? r.adults : 1
    if (r.plusOne && r.plusMenu in menus) menus[r.plusMenu] += 1
  }
  const plates = Object.values(menus).reduce((n, v) => n + v, 0) + (family ? kids : 0)
  const allergies = yes.filter((r) => r.allergy)
  const songs = yes.filter((r) => r.song)
  const extraYes = c.ask.extra ? yes.filter((r) => r.extra === 'yes') : []
  const messages = all.filter((r) => r.message).slice().reverse()

  const eventDays = daysUntil(c.start, now)
  const rsvpDays = daysUntil(c.rsvpBy, now)
  const date = longDate(c.start, locale, tz)
  const rsvpDate = shortDate(c.rsvpBy, locale, tz)
  const link = c.inviteLink.trim()
  const shareText = w.shareMessage({ hosts: c.hosts, date: `${date}, ${time(c.start, locale, tz)}`, venue: c.venue, link: link || w.linkPlaceholder, rsvp: rsvpDate })
  const nudge = (name: string) => w.nudgeMessage({ name: firstName(name), hosts: c.hosts, rsvp: rsvpDate, link: link || w.linkPlaceholder })
  const songList = songs.map((r, i) => `${i + 1}. ${r.song} (${r.first})`).join('\n')
  const catererText = [
    w.catererHead({ hosts: c.hosts, date, count: plates }),
    ...c.menus.map((m) => `${m.label}: ${menus[m.id]}`),
    ...(family && kids ? [`${w.kidsMenu}: ${kids}`] : []),
    ...(allergies.length ? ['', `${w.allergiesTitle}:`, ...allergies.map((r) => `- ${r.name}: ${r.allergy}`)] : []),
  ].join('\n')
  const replied = all.length
  const invitedCount = Math.max(invited.length, replied + waiting.length)
  const ring = invitedCount ? Math.min(100, (replied / invitedCount) * 100) : 0
  const donut = (() => {
    let at = 0
    const parts = [...c.menus.map((m, i) => ({ id: m.id, n: menus[m.id], i })), ...(family && kids ? [{ id: 'kids', n: kids, i: c.menus.length }] : [])]
    return parts.map((p) => {
      const share = plates ? (p.n / plates) * 100 : 0
      const seg = { ...p, share, at }
      at += share
      return seg
    })
  })()

  const rows: { key: string; name: string; group?: string; reply?: Reply }[] = [
    ...all.slice().sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')).map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.map((i) => ({ key: `wait:${i.name}`, name: i.name, group: i.group })),
  ]
    .filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply : row.reply?.rsvp === filter))
    .filter((row) => !search.trim() || normalize(row.name).includes(normalize(search)))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.yes, yes.length],
    ['no', w.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [Filter | 'extra', number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), family ? w.tileFamily({ adults: people - kids, kids }) : w.tilePeople({ count: people })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
    family ? ['extra', kids, w.tileKids({ count: kids }), ''] : c.ask.extra ? ['extra', extraYes.length, c.ask.extra.tally, ''] : ['extra', plusOnes.length, w.tilePlus({ count: plusOnes.length }), ''],
  ]
  const max = Math.max(1, people)
  // Each moment's mark in the guest list: its initial, or its first letters when two share one.
  const pips = React.useMemo(() => {
    const marks: Record<string, string> = {}
    for (const m of c.moments) {
      let n = 1
      while (n < m.title.length && c.moments.some((o) => o.id !== m.id && o.title.slice(0, n).toLowerCase() === m.title.slice(0, n).toLowerCase())) n++
      marks[m.id] = m.title.slice(0, n)
    }
    return marks
  }, [c.moments])
  const pip = (m: Moment) => pips[m.id] ?? m.title.slice(0, 1)

  return (
    <div className="oz">
      <style>{ORGANIZER_CSS}</style>
      <header className="oz-head">
        <div className="oz-head-title">
          <p className="oz-kicker">{w.kicker}</p>
          <h1>{w.title({ hosts: c.hosts })}</h1>
          <p className="oz-sub">{date} · {time(c.start, locale, tz)} · {c.venue}</p>
          {status.status === 'open' && (
            <p className="oz-live" role="status" aria-live="polite"><i className="oz-dot" aria-hidden="true" /><b>{w.live}</b></p>
          )}
          {recent.length > 0 && (
            <ul className="oz-feed" aria-label={w.live}>
              {recent.map((e) => {
                const r = all.find((x) => x.id === e.id)
                const detail = r?.rsvp === 'yes' ? [family ? w.familyLine({ adults: r.adults, kids: r.kids }) : w.people({ count: r.people }), r.menu ? menuName(r.menu) : ''].filter(Boolean).join(' · ') : ''
                return (
                  <li key={e.key} className={`is-${e.kind}`}>
                    <i aria-hidden="true">{e.first.slice(0, 1)}</i>
                    <span>
                      <b>{e.kind === 'yes' ? w.liveYes({ name: e.first }) : e.kind === 'no' ? w.liveNo({ name: e.first }) : w.liveChanged({ name: e.first })}</b>
                      {detail && <small>{detail}</small>}
                    </span>
                    <em>{w.justNow}</em>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="oz-hero">
          <div className="oz-hero-main">
            <b key={people} className={gain ? 'is-bump' : ''}>{people}</b>
            {gain && <em key={gain.key} className="oz-gain" aria-hidden="true">+{gain.n}</em>}
            <span>{w.heroPeople({ count: people })}</span>
            <small>{family ? w.heroFamily({ count: yes.length, kids }) : w.heroLine({ count: yes.length })}</small>
          </div>
          <div className="oz-hero-ring">
            <svg viewBox="0 0 100 100" role="img" aria-label={w.heroReplied({ count: replied, total: invitedCount })}>
              <circle cx="50" cy="50" r="42" className="oz-ring-track" />
              <circle cx="50" cy="50" r="42" className="oz-ring-fill" pathLength={100} strokeDasharray={`${ring} 100`} />
            </svg>
            <span><b>{replied}</b><small>/ {invitedCount}</small></span>
            <em>{w.heroRepliedShort}</em>
          </div>
          <div className="oz-hero-days">
            <div><b>{Math.max(0, eventDays)}</b><span>{eventDays > 0 ? w.toEvent({ count: eventDays }) : w.eventToday}</span></div>
            <div><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span><small>{w.rsvpBy({ date: rsvpDate })}</small></div>
          </div>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}
      {!data && status.status === 'open' && <p className="oz-status">{w.connecting}</p>}

      <section className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => {
          const filterable = key !== 'extra'
          return (
            <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} disabled={!filterable} onClick={() => filterable && setFilter(filter === key ? 'all' : (key as Filter))}>
              <b>{n}</b>
              <span>{label}</span>
              {sub && <small>{sub}</small>}
            </button>
          )
        })}
      </section>

      <div className="oz-grid">
        {moments.length > 1 && (
          <section className="oz-card">
            <h2>{w.momentsTitle}</h2>
            <p className="oz-line">{w.momentsLine}</p>
            <ul className="oz-bars">
              {moments.map((m) => (
                <li key={m.id}>
                  <span className="oz-bar-label"><i aria-hidden="true">{pip(m)}</i>{m.title}</span>
                  <span className="oz-bar"><i style={{ width: `${(m.n / max) * 100}%` }} /></span>
                  <b>{m.n}</b>
                </li>
              ))}
            </ul>
          </section>
        )}

        {c.ask.menu && (
          <section className="oz-card">
            <div className="oz-card-head">
              <div>
                <h2>{w.menuTitle}</h2>
                <p className="oz-line">{w.menuLine({ count: plates })}</p>
              </div>
              {plates > 0 && <button type="button" className="oz-btn ghost small" onClick={() => copy('caterer', catererText)}>{copied === 'caterer' ? w.copied : w.copyCaterer}</button>}
            </div>
            <div className="oz-menu-body">
              <svg className="oz-donut" viewBox="0 0 100 100" role="img" aria-label={donut.map((d) => `${d.id === 'kids' ? w.kidsMenu : menuName(d.id)}: ${d.n}`).join(', ')}>
                <circle cx="50" cy="50" r="38" className="oz-ring-track" />
                {donut.map((d) => d.share > 0 && <circle key={d.id} cx="50" cy="50" r="38" className={`oz-donut-seg c${d.i}`} pathLength={100} strokeDasharray={`${Math.max(0, d.share - 1.2)} 100`} strokeDashoffset={-d.at} />)}
                <text x="50" y="52" textAnchor="middle" className="oz-donut-n">{plates}</text>
                <text x="50" y="66" textAnchor="middle" className="oz-donut-l">{w.plates}</text>
              </svg>
              <div className="oz-menus">
                {donut.map((d) => (
                  <div key={d.id} className={`c${d.i}`}><i aria-hidden="true" /><b>{d.n}</b><span>{d.id === 'kids' ? w.kidsMenu : menuName(d.id)}</span></div>
                ))}
              </div>
            </div>
            {c.ask.allergy && (
              <>
                <h3 className="oz-h3">{w.allergiesTitle}</h3>
                {allergies.length ? (
                  <ul className="oz-allergies">{shown('allergies', allergies, 3).map((r) => <li key={r.id}><b>{r.name}</b>{r.allergy}</li>)}</ul>
                ) : (
                  <p className="oz-muted">{w.noAllergies}</p>
                )}
                {more('allergies', allergies, 3)}
              </>
            )}
          </section>
        )}

        {c.ask.extra && (
          <section className="oz-card">
            <h2>{c.ask.extra.tally}</h2>
            <p className="oz-line">{c.ask.extra.question}</p>
            {extraYes.length ? (
              <ul className="oz-chips">{shown('extra', extraYes, 18).map((r) => <li key={r.id} className={fresh.has(r.id) ? 'is-fresh' : ''}>{r.name}</li>)}</ul>
            ) : (
              <p className="oz-muted">{w.noExtra}</p>
            )}
            {more('extra', extraYes, 18)}
          </section>
        )}

        {!family && (
          <section className="oz-card">
            <h2>{w.plusTitle}</h2>
            <p className="oz-line">{w.plusLine}</p>
            {plusOnes.length ? (
              <ul className="oz-list-plain">
                {shown('plus', plusOnes, 6).map((r) => (
                  <li key={r.id}><b>{r.plusOne}</b><span>{w.withGuest({ name: r.name })}{r.plusMenu ? ` · ${menuName(r.plusMenu)}` : ''}</span></li>
                ))}
              </ul>
            ) : (
              <p className="oz-muted">{w.noPlus}</p>
            )}
            {more('plus', plusOnes, 6)}
          </section>
        )}

        {c.ask.song && (
          <section className="oz-card">
            <div className="oz-card-head">
              <div>
                <h2>{w.songsTitle}</h2>
                <p className="oz-line">{w.songsLine}</p>
              </div>
              {songs.length > 0 && <button type="button" className="oz-btn ghost small" onClick={() => copy('songs', songList)}>{copied === 'songs' ? w.copied : w.copySongs}</button>}
            </div>
            {songs.length ? (
              <ol className="oz-songs">{shown('songs', songs, 6).map((r) => <li key={r.id}><b>{r.song}</b><span>{r.first}</span></li>)}</ol>
            ) : (
              <p className="oz-muted">{w.noSongs}</p>
            )}
            {more('songs', songs, 6)}
          </section>
        )}
      </div>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={8} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
              <a className="oz-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="oz-hint">{w.noLink}</p>}
          </div>
          <details className="oz-how" open>
            <summary>{w.howTitle}</summary>
            <ol>{(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}</ol>
            <p className="oz-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>

      <section className="oz-card oz-guests">
        <div className="oz-card-head">
          <h2>{w.guestsTitle}</h2>
          <input className="oz-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={w.searchGuests} aria-label={w.searchGuests} />
          <div className="oz-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="oz-table" role="table">
          <div className="oz-tr oz-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{c.moments.length > 1 ? w.colMoments : w.colPeople}</span>
            <span role="columnheader">{w.colDetails}</span>
            <span role="columnheader">{w.colMessage}</span>
          </div>
          {shown('rows', rows, 12).map(({ key, name, group, reply }) => (
            <div key={key} className={`oz-tr ${reply ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-fresh' : ''}`} role="row">
              <span role="cell" className="oz-who">
                <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : group || w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`oz-chip is-${reply.rsvp}`}>{reply.rsvp === 'yes' ? w.yes : w.no}</em> : <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="oz-pips">
                {reply?.rsvp !== 'yes' ? '—' : c.moments.length > 1 ? c.moments.map((m) => <em key={m.id} className={reply.going.includes(m.id) ? 'on' : ''} title={m.title}>{pip(m)}</em>) : <b className="oz-small">{family ? w.familyLine({ adults: reply.adults, kids: reply.kids }) : w.people({ count: reply.people })}</b>}
              </span>
              <span role="cell" className="oz-small">
                {reply?.rsvp === 'yes'
                  ? [reply.menu ? menuName(reply.menu) : '', reply.plusOne ? `+ ${reply.plusOne}${reply.plusMenu ? ` (${menuName(reply.plusMenu)})` : ''}` : '', family && c.moments.length > 1 ? w.familyLine({ adults: reply.adults, kids: reply.kids }) : '', reply.extra === 'yes' && c.ask.extra ? c.ask.extra.yes : '', reply.allergy].filter(Boolean).join(' · ') || '—'
                  : '—'}
              </span>
              <span role="cell" className="oz-msg">{reply?.message || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
        {more('rows', rows, 12)}
      </section>

      <section className="oz-wall">
        <h2>{w.wallTitle}</h2>
        <p className="oz-line">{w.wallLine}</p>
        {messages.length ? (
          <div className="oz-notes">
            {shown('notes', messages, 6).map((r) => (
              <figure key={r.id} className="oz-note"><blockquote>{r.message}</blockquote><figcaption>{r.name}</figcaption></figure>
            ))}
          </div>
        ) : (
          <p className="oz-muted">{w.noMessages}</p>
        )}
        {more('notes', messages, 6)}
      </section>
    </div>
  )
}

const ORGANIZER_CSS = `
.oz {
  --oz-accent: color-mix(in oklab, var(--cel-accent, hsl(var(--success))) 80%, hsl(var(--foreground)));
  --oz-accent-soft: color-mix(in oklab, var(--cel-accent, hsl(var(--success))) 14%, hsl(var(--card)));
  --oz-warm: color-mix(in oklab, hsl(var(--warning)) 14%, hsl(var(--card)));
  --oz-display: var(--cel-display, Georgia, serif);
  width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 56px; box-sizing: border-box;
  font-family: 'Hanken Grotesk', system-ui, sans-serif; font-size: 15px; line-height: 1.5; color: hsl(var(--foreground)); background: hsl(var(--background));
  font-variant-numeric: lining-nums;
}
.oz * { box-sizing: border-box; }
.oz h1, .oz h2 { font-family: var(--oz-display); font-weight: 600; color: hsl(var(--foreground)); }
.oz h2 { margin: 0; font-size: 24px; line-height: 1.15; }
.oz button, .oz a, .oz textarea, .oz input { font-family: inherit; }
.oz :focus-visible { outline: 2px solid var(--oz-accent); outline-offset: 2px; }
.oz-head { position: relative; overflow: hidden; display: grid; gap: 24px; padding: 28px; border: 1px solid hsl(var(--border)); border-radius: 20px; background: hsl(var(--card)); }
.oz-head-title { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 24px; align-items: start; }
.oz-head-title > :not(.oz-feed) { grid-column: 1; }
.oz-kicker { margin: 0; font-size: 13px; font-weight: 600; color: var(--oz-accent); }
.oz-head h1 { margin: 6px 0 2px; font-size: clamp(32px, 4.2vw, 50px); line-height: 1.04; }
.oz-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.oz-sub::first-letter { text-transform: uppercase; }
.oz-live { display: flex; align-items: center; gap: 8px; margin: 12px 0 0; font-size: 14px; }
.oz-live b { font-weight: 600; color: var(--oz-accent); }
.oz-dot { position: relative; width: 8px; height: 8px; border-radius: 50%; background: hsl(var(--success)); }
.oz-dot::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 1.5px solid hsl(var(--success)); animation: oz-ring 2.2s ease-out infinite; }
.oz-feed { grid-column: 2; grid-row: 1 / span 4; align-self: center; width: 320px; display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.oz-feed li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--card) / .94); box-shadow: 0 8px 24px hsl(var(--foreground) / .08); animation: oz-in .5s cubic-bezier(.2, .9, .3, 1.2); }
.oz-feed li:nth-child(2) { opacity: .8; }
.oz-feed i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--oz-accent-soft); color: var(--oz-accent); font: 600 16px var(--oz-display); font-style: normal; }
.oz-feed li.is-no i { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-feed span { display: grid; min-width: 0; }
.oz-feed b { overflow: hidden; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.oz-feed small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-feed em { font-size: 11px; font-style: normal; color: var(--oz-accent); }
.oz-hero { display: grid; grid-template-columns: minmax(0, 1.2fr) auto minmax(0, 1.4fr); gap: 14px; align-items: stretch; }
.oz-hero > div { border-radius: 16px; background: hsl(var(--muted)); padding: 16px 18px; }
.oz-hero-main { position: relative; display: grid; align-content: center; }
.oz-hero-main b { margin-bottom: 6px; font-family: var(--oz-display); font-size: clamp(60px, 8.5vw, 92px); font-weight: 600; line-height: .9; color: var(--oz-accent); }
.oz-hero-main b.is-bump { animation: oz-bump .7s cubic-bezier(.2, .9, .3, 1.4); transform-origin: left bottom; }
.oz-hero-main span { font-size: 16px; font-weight: 600; }
.oz-hero-main small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-gain { position: absolute; top: 14px; left: 150px; padding: 4px 10px; border-radius: 999px; background: hsl(var(--success)); color: hsl(var(--background)); font: 600 15px 'Hanken Grotesk', system-ui, sans-serif; font-style: normal; animation: oz-gain 2.6s ease forwards; }
.oz-hero-ring { position: relative; display: grid; justify-items: center; align-content: center; gap: 4px; min-width: 150px; }
.oz-hero-ring svg { width: 104px; height: 104px; transform: rotate(-90deg); }
.oz-hero-ring > span { position: absolute; top: 16px; height: 104px; display: grid; place-content: center; text-align: center; line-height: 1; }
.oz-hero-ring > span b { font-family: var(--oz-display); font-size: 32px; font-weight: 600; }
.oz-hero-ring > span small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-hero-ring em { font-style: normal; font-size: 13px; font-weight: 600; }
.oz-ring-track { fill: none; stroke: hsl(var(--border)); stroke-width: 9; }
.oz-ring-fill { fill: none; stroke: var(--oz-accent); stroke-width: 9; stroke-linecap: round; transition: stroke-dasharray .6s cubic-bezier(.22,1,.36,1); }
.oz-hero-days { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 !important; background: none !important; }
.oz-hero-days div { display: grid; align-content: center; padding: 14px 16px; border-radius: 16px; background: hsl(var(--muted)); }
.oz-hero-days b { font-family: var(--oz-display); font-size: 42px; font-weight: 600; line-height: 1; }
.oz-hero-days span { font-size: 13px; font-weight: 600; }
.oz-hero-days small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 14px; }
.oz-tile { display: grid; justify-items: start; align-content: start; gap: 2px; padding: 16px 18px; border: 1px solid hsl(var(--border)); border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; transition: border-color .2s; }
.oz-tile:disabled { cursor: default; }
.oz-tile.on { border-color: var(--oz-accent); box-shadow: inset 0 0 0 1px var(--oz-accent); }
.oz-tile b { font-family: var(--oz-display); font-size: 42px; font-weight: 600; line-height: 1; color: var(--oz-accent); }
.oz-tile.is-no b, .oz-tile.is-none b { color: hsl(var(--muted-foreground)); }
.oz-tile span { font-weight: 600; }
.oz-tile small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 14px; margin-top: 14px; }
.oz-card { padding: 22px; border: 1px solid hsl(var(--border)); border-radius: 18px; background: hsl(var(--card)); }
.oz-card-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.oz-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.oz-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.oz-h3 { margin: 18px 0 0; font-size: 12px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-bars { display: grid; gap: 12px; margin: 18px 0 0; padding: 0; list-style: none; }
.oz-bars li { display: grid; grid-template-columns: 170px 1fr 44px; align-items: center; gap: 12px; }
.oz-bar-label { display: flex; align-items: center; gap: 8px; font-weight: 600; }
.oz-bar-label i { display: grid; place-items: center; flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--oz-accent-soft); color: var(--oz-accent); font: 700 13px var(--oz-display); font-style: normal; }
.oz-bar { height: 12px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.oz-bar i { display: block; height: 100%; border-radius: inherit; background: var(--oz-accent); transition: width .6s cubic-bezier(.22,1,.36,1); }
.oz-bars b { font-family: var(--oz-display); font-size: 24px; font-weight: 600; text-align: right; }
.oz-menu-body { display: grid; grid-template-columns: 132px 1fr; gap: 18px; align-items: center; margin-top: 16px; }
.oz-donut { width: 132px; height: 132px; }
.oz-donut circle { fill: none; stroke-width: 14; }
.oz-donut-seg { stroke: var(--c); transform: rotate(-90deg); transform-origin: 50% 50%; transition: stroke-dasharray .6s cubic-bezier(.22,1,.36,1); }
.oz-donut-n { font-family: var(--oz-display); font-size: 26px; font-weight: 600; fill: hsl(var(--foreground)); }
.oz-donut-l { font-size: 9px; font-weight: 600; fill: hsl(var(--muted-foreground)); }
.oz-menus { display: grid; gap: 6px; }
.oz-menus div { display: grid; grid-template-columns: 12px 44px 1fr; align-items: center; gap: 10px; padding: 6px 12px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-menus i { width: 12px; height: 12px; border-radius: 4px; background: var(--c); }
.oz-menus b { font-family: var(--oz-display); font-size: 28px; font-weight: 600; line-height: 1.05; color: var(--c); }
.oz-menus span { font-size: 14px; font-weight: 600; }
.oz .c0 { --c: var(--oz-accent); }
.oz .c1 { --c: color-mix(in oklab, hsl(var(--chart-2)) 70%, hsl(var(--foreground))); }
.oz .c2 { --c: color-mix(in oklab, hsl(var(--chart-4, var(--warning))) 75%, hsl(var(--foreground))); }
.oz .c3 { --c: color-mix(in oklab, hsl(var(--destructive)) 55%, hsl(var(--foreground))); }
.oz .c4 { --c: hsl(var(--muted-foreground)); }
.oz-allergies { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.oz-allergies li { display: grid; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); box-shadow: inset 3px 0 0 hsl(var(--warning)); }
.oz-allergies b { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 0; padding: 0; list-style: none; }
.oz-chips li { padding: 5px 12px; border-radius: 999px; background: var(--oz-accent-soft); color: var(--oz-accent); font-size: 14px; font-weight: 600; }
.oz-chips li.is-fresh { animation: oz-flash 2.4s ease; }
.oz-list-plain { display: grid; margin: 12px 0 0; padding: 0; list-style: none; }
.oz-list-plain li { display: grid; padding: 10px 0; border-top: 1px solid hsl(var(--border)); }
.oz-list-plain li:first-child { border-top: 0; }
.oz-list-plain span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-songs { margin: 12px 0 0; padding: 0; list-style: none; counter-reset: song; display: grid; }
.oz-songs li { counter-increment: song; display: grid; grid-template-columns: 30px 1fr auto; align-items: baseline; gap: 8px; padding: 9px 0; border-top: 1px solid hsl(var(--border)); }
.oz-songs li:first-child { border-top: 0; }
.oz-songs li::before { content: counter(song, decimal-leading-zero); font-family: var(--oz-display); font-style: italic; color: var(--oz-accent); }
.oz-songs span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-share { margin-top: 14px; }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 9px 18px; border: 1px solid var(--oz-accent); border-radius: 999px; background: var(--oz-accent); color: hsl(var(--background)); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: var(--oz-accent); }
.oz-btn.small { min-height: 40px; padding: 6px 14px; font-size: 13px; }
.oz-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); font-size: 14px; }
.oz-how { margin-top: 14px; }
.oz-how summary { cursor: pointer; font-weight: 600; color: var(--oz-accent); }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.oz-guests { margin-top: 14px; }
.oz-guests .oz-card-head { align-items: center; }
.oz-search { flex: 1 1 200px; max-width: 280px; min-height: 40px; margin-left: auto; padding: 6px 14px; border: 1px solid hsl(var(--border)); border-radius: 999px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 14px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { min-height: 40px; padding: 6px 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 600; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: var(--oz-accent); color: hsl(var(--background)); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 14px; }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.3fr) 120px 110px minmax(140px, 1.2fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.oz-th { border-top: 0; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.oz-tr.is-fresh { animation: oz-flash 2.4s ease; border-radius: 10px; }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; font-style: normal; font-family: var(--oz-display); font-weight: 700; font-size: 16px; background: var(--oz-accent-soft); color: var(--oz-accent); }
.oz-tr.is-waiting .oz-who i { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 600; text-decoration: none; }
.oz-chip.is-yes { background: var(--oz-accent); color: hsl(var(--background)); }
.oz-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px var(--oz-accent); color: var(--oz-accent); }
.oz-pips { display: flex; gap: 4px; color: hsl(var(--muted-foreground)); }
.oz-pips em { min-width: 24px; padding: 0 5px; height: 24px; display: grid; place-items: center; border-radius: 999px; font-style: normal; font-size: 12px; font-weight: 700; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); opacity: .55; }
.oz-pips em.on { background: var(--oz-accent-soft); color: var(--oz-accent); opacity: 1; box-shadow: inset 0 0 0 1px var(--oz-accent); }
.oz-small { font-size: 14px; }
.oz-pips .oz-small { color: hsl(var(--foreground)); font-weight: 500; }
.oz-msg { font-size: 14px; color: hsl(var(--muted-foreground)); font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.oz-empty { padding: 12px 4px; }
.oz-more { justify-self: start; margin-top: 10px; padding: 6px 2px; border: 0; background: none; color: var(--oz-accent); font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.oz-wall { margin-top: 28px; }
.oz-wall h2 { font-size: 30px; }
.oz-notes { columns: 3 260px; column-gap: 14px; margin-top: 16px; }
.oz-note { break-inside: avoid; margin: 0 0 14px; padding: 20px 20px 16px; border: 1px solid hsl(var(--border)); border-radius: 4px 16px 16px 4px; background: hsl(var(--card)); box-shadow: inset 3px 0 0 var(--oz-accent-soft); }
.oz-note blockquote { margin: 0; font-family: var(--oz-display); font-style: italic; font-size: 19px; line-height: 1.35; }
.oz-note figcaption { margin-top: 10px; font-size: 13px; font-weight: 600; color: var(--oz-accent); }
@keyframes oz-flash { from { background: color-mix(in oklab, hsl(var(--success)) 22%, transparent); } }
@keyframes oz-ring { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.7); opacity: 0; } }
@keyframes oz-in { from { opacity: 0; transform: translateY(-10px) scale(.96); } }
@keyframes oz-bump { 40% { transform: scale(1.12); } }
@keyframes oz-gain { 0% { opacity: 0; transform: translateY(8px); } 12%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-10px); } }
@media (prefers-reduced-motion: reduce) { .oz *, .oz *::after { animation: none !important; transition: none !important; } }
@media (max-width: 860px) {
  .oz-head-title { grid-template-columns: minmax(0, 1fr); }
  .oz-feed { grid-column: 1; grid-row: auto; width: auto; margin-top: 12px; }
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-tiles { grid-template-columns: repeat(2, 1fr); }
  .oz-bars li { grid-template-columns: 1fr 34px; }
  .oz-bar { grid-column: 1 / -1; grid-row: 2; }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'pips pips' 'menu menu' 'msg msg'; gap: 4px 12px; padding: 12px 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3) { grid-area: pips; padding-left: 42px; }
  .oz-tr > :nth-child(4) { grid-area: menu; padding-left: 42px; }
  .oz-tr > :nth-child(5) { grid-area: msg; padding-left: 42px; }
  .oz-tr .oz-msg:empty { display: none; }
  .oz-head { padding: 22px 18px; }
  .oz-hero { grid-template-columns: 1fr auto; }
  .oz-hero-days { grid-column: 1 / -1; }
  .oz-hero-ring { min-width: 128px; }
  .oz-menu-body { grid-template-columns: 112px 1fr; }
  .oz-donut { width: 112px; height: 112px; }
}
`
