import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { CafeBrunchOrdersStore } from '../types/cafe-brunch-orders.store'

/*
 * What both pages share: the brunch's data (data/party.json), the orders store and its rows,
 * dates in the reader's language, the calendar file, the map link and the printer's sounds.
 */

export const STORE = 'cafe-brunch-orders'

export const DRINKS = ['espresso', 'flatwhite', 'cappuccino', 'matcha', 'chai', 'juice'] as const
export const MILKS = ['whole', 'oat', 'none'] as const
export const PASTRIES = ['croissant', 'cinnamon', 'banana', 'scone', 'toast'] as const
export type Drink = (typeof DRINKS)[number]
export type Milk = (typeof MILKS)[number]
export type Pastry = (typeof PASTRIES)[number]

/** Drinks that take no milk: the order form skips the milk question for them. */
export const NO_MILK: Drink[] = ['espresso', 'juice']

export interface Detail { id: string; title: string; text: string }
export interface MenuItem { id: string; name: string; note: string; source?: 'bake' | 'order' }
export interface Party {
  host: string
  hosts: string
  cafe: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  details: Detail[]
  drinks: MenuItem[]
  pastries: MenuItem[]
  inviteLink: string
  whatsapp: string
}

export type Rsvp = 'yes' | 'maybe' | 'no'
export interface Order {
  id: string
  name: string
  cup: string
  rsvp: Rsvp
  drink: Drink
  milk: Milk
  pastry: Pastry
  diet: string
  friends: number
  note: string
  at: string
}

export interface StoreStatus {
  status?: string
  reason?: string
  canEdit?: boolean
  saved?: boolean
  reconnecting?: boolean
  actor?: { kind: string; id: string }
  totals?: Record<string, number>
}

/**
 * The orders store and its status. Both pages read it only through here; a mock page may wrap
 * them in `PreviewStore` to show data-driven screens where the LiveStore does not load.
 */
export const PreviewStore = React.createContext<{ data?: CafeBrunchOrdersStore; status: StoreStatus & { roles?: string[] } } | null>(null)
export function useOrdersStore() {
  const preview = React.useContext(PreviewStore)
  const data = useStore(STORE) as CafeBrunchOrdersStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as StoreStatus & { roles?: string[] }
  return preview ?? { data, status }
}

/** Something another guest just did, found by comparing the rows between two updates. */
export interface LiveEvent { key: number; id: string; cup: string; drink: Drink; kind: 'new' | 'change' }

/**
 * What changed on the rail since the page opened: an event for each order that appears or
 * changes while it is open (never the reader's own, never a "can't come"), and the ids of the
 * tickets that just arrived so they can drop onto the rail. The first rows seen once the store
 * is `ready` are the starting point, not news.
 */
export function useLiveFeed(rows: Order[], ready: boolean, mineId?: string) {
  const before = React.useRef<Map<string, string> | null>(null)
  const seq = React.useRef(0)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<string[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // A layout effect, so a ticket that just arrived is first painted already marked as fresh.
  React.useLayoutEffect(() => {
    if (!ready) return
    const next = new Map(rows.map((r) => [r.id, [r.cup, r.rsvp, r.drink, r.milk, r.pastry].join('|')]))
    const prev = before.current
    before.current = next
    if (!prev) return
    const news: LiveEvent[] = []
    for (const r of rows) {
      if (r.id === mineId || r.rsvp === 'no') continue
      const was = prev.get(r.id)
      if (was === next.get(r.id)) continue
      news.push({ key: ++seq.current, id: r.id, cup: r.cup, drink: r.drink, kind: was === undefined ? 'new' : 'change' })
    }
    if (!news.length) return
    const ids = news.filter((e) => e.kind === 'new').map((e) => e.id)
    const keys = news.map((e) => e.key)
    setEvents((list) => [...list, ...news].slice(-3))
    setFresh((list) => [...list, ...ids])
    timers.current.push(setTimeout(() => setEvents((list) => list.filter((e) => !keys.includes(e.key))), 5200))
    timers.current.push(setTimeout(() => setFresh((list) => list.filter((id) => !ids.includes(id))), 1800))
  }, [rows, ready, mineId])
  return { events, fresh }
}

/** "2 days ago", "in a moment": how long ago `iso` was, in the reader's language. */
export function ago(iso: string, now: number, locale: string) {
  const s = Math.round((new Date(iso).getTime() - now) / 1000)
  if (!Number.isFinite(s)) return ''
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const abs = Math.abs(s)
  if (abs < 60) return rtf.format(0, 'second')
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  return rtf.format(Math.round(s / 86400), 'day')
}

/** The first word of a name. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

/** The store's rows as orders, oldest first: the order they reached the rail. */
export function orders(data: CafeBrunchOrdersStore | undefined): Order[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.cup || '',
      cup: r?.cup || firstName(r?.name || ''),
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      drink: (r?.drink ?? 'flatwhite') as Drink,
      milk: (r?.milk ?? 'none') as Milk,
      pastry: (r?.pastry ?? 'croissant') as Pastry,
      diet: r?.diet ?? '',
      friends: r?.friends ?? 0,
      note: r?.note ?? '',
      at: r?.at ?? '',
    }))
    .filter((r) => r.cup)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/** A ticket number that stays the same for a row: its place on the rail, from 41. */
export const ticketNo = (index: number) => String(41 + index).padStart(3, '0')

/** The menu item with `id`, or a stand-in so a renamed menu never breaks a ticket. */
export const menuItem = (list: MenuItem[], id: string): MenuItem => list.find((m) => m.id === id) ?? { id, name: id, note: '' }

/** The current time, ticking every `ms`. */
export function useNow(ms = 30000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  React.useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const q = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(q.matches)
    q.addEventListener?.('change', on)
    return () => q.removeEventListener?.('change', on)
  }, [])
  return reduced
}

const fmt = (locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options })
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}

export const longDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
export const shortDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { day: 'numeric', month: 'long' }).format(new Date(iso))
export const numericDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso))
export const time = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const dayParts = (iso: string, locale: string, timeZone: string) => ({
  weekday: fmt(locale, timeZone, { weekday: 'long' }).format(new Date(iso)),
  day: fmt(locale, timeZone, { day: 'numeric' }).format(new Date(iso)),
  month: fmt(locale, timeZone, { month: 'long' }).format(new Date(iso)),
})

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;')

/** A calendar file for the brunch, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Cafe brunch//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:cafe-brunch-${stamp(party.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(party.start)}`,
    `DTEND:${stamp(party.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(`${party.venue}, ${party.address}`)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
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

export const googleCalendar = (party: Party, title: string, description: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(party.start)}/${stamp(party.end)}&ctz=${encodeURIComponent(party.timeZone)}&location=${encodeURIComponent(`${party.venue}, ${party.address}`)}&details=${encodeURIComponent(description)}`

export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(party.address)}`

export const whatsapp = (text: string, number = '') => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const box = document.createElement('textarea')
      box.value = text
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

/**
 * The counter's sounds, synthesized (no audio files) and off until the guest turns them on:
 * `print` is the thermal printer's buzz for `seconds`, `tear` a paper rip, `ding` the bell on the counter.
 */
export function useCounterSounds(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  const audio = React.useCallback(() => {
    if (!on || typeof window === 'undefined') return null
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx.current ??= new Ctx()
    return ctx.current
  }, [on])
  const noise = (ac: AudioContext, seconds: number) => {
    const buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * seconds)), ac.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
    const src = ac.createBufferSource()
    src.buffer = buf
    return src
  }
  const print = React.useCallback((seconds = 1.6) => {
    const ac = audio()
    if (!ac) return
    const t = ac.currentTime
    const src = noise(ac, seconds)
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2400
    band.Q.value = 3
    const amp = ac.createGain()
    // The stepper motor's rattle: the gain stutters ~38 times a second.
    amp.gain.setValueAtTime(0, t)
    for (let k = 0; k < seconds * 38; k++) {
      const at = t + k / 38
      amp.gain.setValueAtTime(0.05, at)
      amp.gain.setValueAtTime(0.012, at + 0.012)
    }
    amp.gain.setValueAtTime(0, t + seconds)
    src.connect(band).connect(amp).connect(ac.destination)
    src.start(t)
    src.stop(t + seconds + 0.05)
  }, [audio])
  const tear = React.useCallback(() => {
    const ac = audio()
    if (!ac) return
    const t = ac.currentTime
    const src = noise(ac, 0.35)
    const hp = ac.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1800
    const amp = ac.createGain()
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(0.12, t + 0.04)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
    src.connect(hp).connect(amp).connect(ac.destination)
    src.start(t)
  }, [audio])
  const ding = React.useCallback(() => {
    const ac = audio()
    if (!ac) return
    const t = ac.currentTime
    for (const [freq, gain] of [[1760, 0.09], [2637, 0.03], [4186, 0.012]] as const) {
      const osc = ac.createOscillator()
      const amp = ac.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(gain, t + 0.005)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
      osc.connect(amp).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 1.7)
    }
  }, [audio])
  return { print, tear, ding }
}
