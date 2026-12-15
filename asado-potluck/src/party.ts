import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { AsadoPotluckSignupsStore } from '../types/asado-potluck-signups.store'

/*
 * What both pages share: the asado's data (data/party.json), the sign-ups store and its rows, who
 * brings what, the meat sum, dates in the reader's language, the calendar file, the map link and a
 * crackle of embers synthesized in the browser.
 */

export const STORE = 'asado-potluck-signups'

export interface Detail { id: string; title: string; text: string }
/** One thing to bring: `need` people each bring one; `kg` is the meat one of them brings. */
export interface Slot { id: string; title: string; text: string; need: number; kg?: number }
export interface Party {
  title: string
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  details: Detail[]
  slots: Slot[]
  meat: { slot: string; perAdultGrams: number; perKidGrams: number }
  inviteLink: string
  whatsapp: string
}

export type Rsvp = 'yes' | 'maybe' | 'no'
export interface Reply {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  adults: number
  kids: number
  veg: number
  brings: string[]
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
 * The sign-ups store and its status. Both pages read it only through here; a mock page may wrap
 * them in `PreviewStore` to show data-driven screens where the LiveStore does not load.
 */
export const PreviewStore = React.createContext<{ data?: AsadoPotluckSignupsStore; status: StoreStatus & { roles?: string[] } } | null>(null)
export function useSignupsStore() {
  const preview = React.useContext(PreviewStore)
  const data = useStore(STORE) as AsadoPotluckSignupsStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as StoreStatus & { roles?: string[] }
  return preview ?? { data, status }
}

/** Something another guest just did, found by comparing the rows between two updates. */
export interface LiveEvent { key: number; id: string; first: string; kind: 'new' | 'brings'; slots: string[] }

/**
 * What changed since the page opened: an event when another guest says yes or maybe, or claims
 * something new on the board (never the reader's own row), and the `row` and `row:slot` keys that
 * just arrived so their place card and chalk names can pop in. The first rows seen once the store
 * is `ready` are the starting point, not news.
 */
export function useLiveFeed(rows: Reply[], ready: boolean, mineId?: string) {
  const before = React.useRef<Map<string, Reply> | null>(null)
  const seq = React.useRef(0)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<string[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // A layout effect, so a ticket that just arrived is first painted already marked as fresh.
  React.useLayoutEffect(() => {
    if (!ready) return
    const prev = before.current
    before.current = new Map(rows.map((r) => [r.id, r]))
    if (!prev) return
    const news: LiveEvent[] = []
    const keys: string[] = []
    for (const r of rows) {
      if (r.id === mineId || r.rsvp === 'no') continue
      const was = prev.get(r.id)
      const wasIn = was && was.rsvp !== 'no'
      const added = r.brings.filter((b) => !wasIn || !was.brings.includes(b))
      if (!wasIn) {
        news.push({ key: ++seq.current, id: r.id, first: r.first, kind: 'new', slots: r.brings })
        keys.push(r.id)
      } else if (added.length) news.push({ key: ++seq.current, id: r.id, first: r.first, kind: 'brings', slots: added })
      keys.push(...added.map((b) => `${r.id}:${b}`))
    }
    if (!news.length) return
    const ids = news.map((e) => e.key)
    setEvents((list) => [...list, ...news].slice(-3))
    setFresh((list) => [...list, ...keys])
    timers.current.push(setTimeout(() => setEvents((list) => list.filter((e) => !ids.includes(e.key))), 5200))
    timers.current.push(setTimeout(() => setFresh((list) => list.filter((k) => !keys.includes(k))), 1800))
  }, [rows, ready, mineId])
  return { events, fresh }
}

/** "2 days ago", "now": how long ago `iso` was, in the reader's language. */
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

/** "meat,ice" → ['meat', 'ice']: a guest's claims as the store keeps them. */
export const parseBrings = (value: string | null | undefined) => (value ?? '').split(',').map((s) => s.trim()).filter(Boolean)
export const joinBrings = (ids: string[]) => Array.from(new Set(ids)).join(',')

/** The store's rows as replies, oldest first. Other guests' rows carry only first name, reply and claims. */
export function replies(data: AsadoPotluckSignupsStore | undefined): Reply[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || firstName(r?.name || ''),
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      adults: r?.adults ?? 0,
      kids: r?.kids ?? 0,
      veg: r?.veg ?? 0,
      brings: parseBrings(r?.brings),
      note: r?.note ?? '',
      at: r?.at ?? '',
    }))
    .filter((r) => r.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/** Who has claimed each slot: first names in the order they signed up. A "no" frees what it claimed. */
export function claimsBySlot(all: Reply[]) {
  const out: Record<string, Reply[]> = {}
  for (const r of all) {
    if (r.rsvp === 'no') continue
    for (const id of r.brings) (out[id] ??= []).push(r)
  }
  return out
}

/** The meat the asado needs (grams) for these people, and what the claims bring. */
export function meatSum(party: Party, people: { adults: number; kids: number; veg: number }, claimed: number) {
  const meaters = Math.max(0, people.adults + people.kids - people.veg)
  // Vegetarians are taken from the grown-ups first: a vegetarian child is rarer.
  const vegAdults = Math.min(people.veg, people.adults)
  const vegKids = Math.min(people.veg - vegAdults, people.kids)
  const grams = (people.adults - vegAdults) * party.meat.perAdultGrams + (people.kids - vegKids) * party.meat.perKidGrams
  const slot = party.slots.find((s) => s.id === party.meat.slot)
  const promised = claimed * (slot?.kg ?? 0) * 1000
  return { meaters, grams, promised, missing: Math.max(0, grams - promised) }
}

/** 9200 → "9.2" (kilos, one decimal at most) in the reader's language. */
export const kilos = (grams: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(grams / 1000)

/** The first word of a name: what other guests see. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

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
  const [reduced, setReduced] = React.useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  React.useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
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
export const time = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const dayParts = (iso: string, locale: string, timeZone: string) => ({
  weekday: fmt(locale, timeZone, { weekday: 'long' }).format(new Date(iso)),
  day: fmt(locale, timeZone, { day: 'numeric' }).format(new Date(iso)),
  month: fmt(locale, timeZone, { month: 'long' }).format(new Date(iso)),
})

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A calendar file for the asado, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Asado potluck//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:asado-potluck-${stamp(party.start)}@kunobi`,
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

export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${party.venue}, ${party.address}`)}`

/** A WhatsApp link: to the host's number when the party has one, else to any chat the person picks. */
export const whatsapp = (text: string, number = '') => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

/** Copies `text`, falling back to a hidden text box where the clipboard API is not allowed. */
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
 * The fire's sounds, synthesized (no audio file) and off until the guest turns sound on: `puff` is
 * a short breath of air from the fan, `crackle` a few pops of embers, louder as the fire grows.
 */
export function useFireSound(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  const audio = React.useCallback(() => {
    if (!on || typeof window === 'undefined') return null
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx.current ??= new Ctx()
    if (ctx.current.state === 'suspended') void ctx.current.resume()
    return ctx.current
  }, [on])
  const noise = (ac: AudioContext, seconds: number) => {
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ac.createBufferSource()
    src.buffer = buffer
    return src
  }
  const puff = React.useCallback(() => {
    const ac = audio()
    if (!ac) return
    const t = ac.currentTime
    const src = noise(ac, 0.4)
    const filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(500, t)
    filter.frequency.exponentialRampToValueAtTime(1400, t + 0.3)
    const amp = ac.createGain()
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(0.12, t + 0.06)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.38)
    src.connect(filter).connect(amp).connect(ac.destination)
    src.start(t)
  }, [audio])
  const crackle = React.useCallback(
    (heat = 0.5) => {
      const ac = audio()
      if (!ac) return
      const pops = 2 + Math.round(heat * 5)
      for (let i = 0; i < pops; i++) {
        const t = ac.currentTime + Math.random() * 0.35
        const src = noise(ac, 0.03)
        const filter = ac.createBiquadFilter()
        filter.type = 'highpass'
        filter.frequency.value = 1800 + Math.random() * 2500
        const amp = ac.createGain()
        amp.gain.setValueAtTime(0.05 + heat * 0.12, t)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
        src.connect(filter).connect(amp).connect(ac.destination)
        src.start(t)
      }
    },
    [audio]
  )
  return { puff, crackle }
}
