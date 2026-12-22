import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { WeddingBookletRsvpStore } from '../types/wedding-booklet-rsvp.store'

/*
 * What both views share: the wedding's data (data/party.json), the replies store and its rows,
 * dates in the reader's language, the calendar file with every event, the map link and a soft
 * synthesized page rustle.
 */

export const STORE = 'wedding-booklet-rsvp'

export interface Chapter { id: string; year: string; title: string; text: string }
export interface Moment { id: string; title: string; start: string; end: string; place: string; text: string }
/** A moment in data/party.json: it starts minutes after the wedding's `start` and lasts `minutes`, so it moves with the date. */
export type MomentFile = Omit<Moment, 'start' | 'end'> & { startsAfterMinutes: number; minutes: number }
export interface Note { id: string; title: string; text: string }
export interface Stay { id: string; name: string; distance: string; text: string }
export interface Party {
  partnerA: string
  partnerB: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  story: Chapter[]
  events: Moment[]
  travel: Note[]
  stays: Stay[]
  dressCode: string
  dressText: string
  dressTips: string[]
  details: Note[]
  inviteLink: string
  whatsapp: string
}

export type PartyFile = Omit<Party, 'events'> & { events: MomentFile[] }
const after = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60000).toISOString()
export const withMoments = (file: PartyFile): Party => ({
  ...file,
  events: file.events.map(({ startsAfterMinutes, minutes, ...e }) => ({ ...e, start: after(file.start, startsAfterMinutes), end: after(file.start, startsAfterMinutes + minutes) })),
})

/** The events a guest says yes or no to, in the order of the weekend. The party follows the dinner. */
export const EVENTS = ['ceremony', 'dinner', 'brunch'] as const
export type EventId = (typeof EVENTS)[number]
export const MENUS = ['meat', 'fish', 'veg'] as const
export type Menu = (typeof MENUS)[number]
export type YesNo = 'yes' | 'no'

export type Row = WeddingBookletRsvpStore['guests'][string]
export interface Reply {
  id: string
  name: string
  first: string
  rsvp: YesNo
  ceremony: YesNo
  dinner: YesNo
  brunch: YesNo
  people: number
  menu: Menu
  plusOne: string
  plusMenu: Menu
  allergy: string
  song: string
  message: string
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
 * The replies store and its status. Both views read it through these two hooks; a preview page can
 * wrap them in `StoreOverride` to draw the invitation with sample rows where no store loads.
 */
export const StoreOverride = React.createContext<{ data: WeddingBookletRsvpStore; status: StoreStatus } | null>(null)
/** Shows the sample rows in the reader's language (the page's `t.data('rsvp', …)`); rows guests write stay as written. */
export const LocalizeRsvp = React.createContext<((live: WeddingBookletRsvpStore) => WeddingBookletRsvpStore) | null>(null)

export function useRsvp() {
  const live = useStore(STORE) as WeddingBookletRsvpStore | undefined
  const localize = React.useContext(LocalizeRsvp)
  const data = React.useContext(StoreOverride)?.data ?? live
  return React.useMemo(() => (data && localize ? localize(data) : data), [data, localize])
}
export function useRsvpStatus() {
  const live = (useStoreStatus(STORE) ?? {}) as StoreStatus
  return React.useContext(StoreOverride)?.status ?? live
}

/** Something another guest just did, seen by comparing the rows between two updates. */
export interface LiveEvent { key: string; id: string; first: string; kind: 'yes' | 'no' | 'changed'; at: number }

const signature = (r: Reply) => `${r.rsvp}|${r.ceremony}|${r.dinner}|${r.brunch}`

/**
 * What changed in other guests' replies while the page is open, newest first. The first load is
 * the baseline and makes no events; each later update is compared with the one before. Nothing
 * here is invented: no update, no event.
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

/**
 * Whether one-off entrance animations may run: only in a visible window that allows motion. In a
 * hidden window (a preview capture) every element simply stays at rest, fully drawn.
 */
export function useArmed(reduced: boolean) {
  const [armed] = React.useState(() => typeof document !== 'undefined' && document.visibilityState === 'visible')
  return armed && !reduced
}

const yn = (v: unknown): YesNo => (v === 'yes' ? 'yes' : 'no')
const menu = (v: unknown): Menu => (MENUS.includes(v as Menu) ? (v as Menu) : 'meat')

/** The store's rows as replies, oldest first. Other guests' rows carry only first name and attendance. */
export function replies(data: WeddingBookletRsvpStore | undefined): Reply[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => {
      const rsvp = yn(r?.rsvp)
      const plusOne = r?.plusOne ?? ''
      return {
        id,
        name: r?.name || r?.first || '',
        first: r?.first || firstName(r?.name || ''),
        rsvp,
        ceremony: yn(r?.ceremony),
        dinner: yn(r?.dinner),
        brunch: yn(r?.brunch),
        people: r?.people ?? (rsvp === 'yes' ? (plusOne ? 2 : 1) : 0),
        menu: menu(r?.menu),
        plusOne,
        plusMenu: menu(r?.plusMenu),
        allergy: r?.allergy ?? '',
        song: r?.song ?? '',
        message: r?.message ?? '',
        at: r?.at ?? '',
      }
    })
    .filter((r) => r.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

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

const fmt = (locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options })
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}

/** "Saturday, March 20" in the reader's language, at the wedding's place. */
export const longDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
export const shortDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { day: 'numeric', month: 'long' }).format(new Date(iso))
export const weekday = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { weekday: 'long' }).format(new Date(iso))
export const time = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const dayParts = (iso: string, locale: string, timeZone: string) => ({
  day: fmt(locale, timeZone, { day: 'numeric' }).format(new Date(iso)),
  month: fmt(locale, timeZone, { month: 'long' }).format(new Date(iso)),
  year: fmt(locale, timeZone, { year: 'numeric' }).format(new Date(iso)),
})

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** One calendar file with every moment of the weekend, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: (event: Moment) => string) {
  const events = party.events.flatMap((e) => [
    'BEGIN:VEVENT',
    `UID:wedding-booklet-${e.id}-${stamp(e.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(e.end)}`,
    `SUMMARY:${escapeIcs(title(e))}`,
    `LOCATION:${escapeIcs(`${party.venue}, ${party.address}`)}`,
    `DESCRIPTION:${escapeIcs(`${e.place}. ${e.text}`)}`,
    'END:VEVENT',
  ])
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kunobi//Wedding booklet//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events, 'END:VCALENDAR'].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}

/** The wedding day as a Google Calendar link, for phones without a calendar app that opens .ics files. */
export const googleCalendar = (party: Party, title: string, description: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(party.start)}/${stamp(party.end)}&ctz=${encodeURIComponent(party.timeZone)}&location=${encodeURIComponent(`${party.venue}, ${party.address}`)}&details=${encodeURIComponent(description)}`

/** Directions to the estancia in the phone's maps app. */
export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${party.venue}, ${party.address}`)}`

/** A WhatsApp link: to the couple's number when the data has one, else to any chat the person picks. */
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
 * Paper sounds, synthesized (no audio file): `rustle()` for a page turn, `crack()` for the wax
 * seal. Silent until the guest turns sound on.
 */
export function usePaperSound(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  const noise = React.useCallback(
    (length: number, freq: number, gain: number, q = 0.8) => {
      if (!on || typeof window === 'undefined') return
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      ctx.current ??= new Ctx()
      const ac = ctx.current
      const frames = Math.floor(ac.sampleRate * length)
      const buffer = ac.createBuffer(1, frames, ac.sampleRate)
      const ch = buffer.getChannelData(0)
      for (let i = 0; i < frames; i++) {
        const k = i / frames
        // A rough, uneven envelope, like paper sliding over paper.
        ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(k * 37))
      }
      const src = ac.createBufferSource()
      src.buffer = buffer
      const filter = ac.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = freq
      filter.Q.value = q
      const amp = ac.createGain()
      amp.gain.value = gain
      src.connect(filter).connect(amp).connect(ac.destination)
      src.start()
    },
    [on]
  )
  return React.useMemo(
    () => ({
      rustle: () => noise(0.42, 2400, 0.5),
      crack: () => {
        noise(0.07, 900, 1.2, 1.4)
        setTimeout(() => noise(0.05, 1400, 0.8, 1.4), 70)
      },
    }),
    [noise]
  )
}
