import * as React from 'react'
import { useStore, useStoreStatus, edit as storeEdit } from 'kunobi'
import type { HousewarmingRsvpStore } from '../types/housewarming-rsvp.store'

/*
 * What both pages share: the party's data (data/party.json), the replies store and its rows,
 * dates in the reader's language, the calendar file, the map link and a few synthesized sounds.
 */

export const STORE = 'housewarming-rsvp'

export type RoomId = 'living' | 'kitchen' | 'balcony' | 'door'
export type WishRoom = 'kitchen' | 'living' | 'balcony' | 'hall'
export interface Room { id: RoomId; text: string }
export interface Wish { id: string; room: WishRoom; name: string; note: string }
export interface Party {
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  street: string
  area: string
  floor: string
  door: string
  buzzer: string
  welcome: string
  rooms: Room[]
  wishlist: Wish[]
  inviteLink: string
  whatsapp: string
}

export const WISH_ROOMS: WishRoom[] = ['kitchen', 'living', 'balcony', 'hall']
export const NOTE_COLORS = ['peach', 'mint', 'lilac', 'sky', 'butter'] as const
export type NoteColor = (typeof NOTE_COLORS)[number]

export type Coming = 'yes' | 'maybe' | 'no'
export interface Reply {
  id: string
  name: string
  first: string
  coming: Coming
  people: number
  gift: string
  plant: boolean
  note: string
  color: NoteColor | ''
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

export type EditResult = { status?: string; reason?: string } | undefined

/** The replies store as one view: its data, its status and how to change it. */
export interface RsvpView {
  data: HousewarmingRsvpStore | undefined
  status: StoreStatus
  edit: (change: (draft: HousewarmingRsvpStore) => void) => Promise<EditResult>
}

const Override = React.createContext<RsvpView | null>(null)
/** Supplies stand-in store data to everything below it: used only by review pages, never by the invitation. */
export const RsvpOverride = Override.Provider

/** The replies store, live. */
export function useRsvp(): RsvpView {
  const override = React.useContext(Override)
  const data = useStore(STORE) as HousewarmingRsvpStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as StoreStatus
  const change = React.useCallback((fn: (draft: HousewarmingRsvpStore) => void) => storeEdit(STORE, fn) as Promise<EditResult>, [])
  return override ?? { data, status, edit: change }
}

/**
 * When a reply arrived, in milliseconds; replies without a time go last. Compared as instants, not
 * as text, so "…Z" and "…-03:00" order correctly (and without `localeCompare`, which hangs Kunobi's
 * review frame).
 */
const moment = (at: string) => {
  const t = Date.parse(at)
  return Number.isFinite(t) ? t : Number.MAX_SAFE_INTEGER
}

/** Something another guest just did, found by comparing the rows between two updates. */
export interface LiveEvent {
  key: string
  id: string
  first: string
  kind: 'joined' | 'gift' | 'note' | 'plant' | 'changed'
  coming: Coming
  gift: string
  at: number
}

/**
 * What changed in the rows while the page was open: new replies, claimed gifts, new notes, plants,
 * changed answers. The first data the page receives is the starting point, never news; `self` (the
 * guest's own row) is left out. Guests see other rows without names, so `first` is often empty:
 * the guest view words its news without names. `fresh` holds the rows that changed while watching.
 */
export function useLiveFeed(all: Reply[], ready: boolean, self?: string) {
  const before = React.useRef<Map<string, Reply> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(() => new Set())
  React.useEffect(() => {
    if (!ready) return
    const prev = before.current
    before.current = new Map(all.map((r) => [r.id, r]))
    if (!prev) return
    const at = Date.now()
    const found: LiveEvent[] = []
    for (const r of all) {
      if (r.id === self) continue
      const old = prev.get(r.id)
      const kind: LiveEvent['kind'] | null = !old
        ? 'joined'
        : r.gift && old.gift !== r.gift
          ? 'gift'
          : r.color && old.color !== r.color
            ? 'note'
            : r.plant && !old.plant
              ? 'plant'
              : old.coming !== r.coming
                ? 'changed'
                : null
      if (kind) found.push({ key: `${r.id}:${at}:${kind}`, id: r.id, first: r.first, kind, coming: r.coming, gift: r.gift, at })
    }
    if (!found.length) return
    setEvents((list) => [...found.reverse(), ...list].slice(0, 8))
    setFresh((set) => new Set([...set, ...found.map((e) => e.id)]))
  }, [all, ready, self])
  return { events, fresh }
}

/** "just now", "5 min ago", for a moment in the last hours. */
export const ago = (at: number, now: number, w: { justNow: string; minutesAgo: (v: { count: number }) => string }) => {
  const min = Math.floor((now - at) / 60000)
  return min < 1 ? w.justNow : w.minutesAgo({ count: min })
}

/** The store's rows as replies, oldest first. Rows other guests see carry no name: keep them, they hold claimed gifts. */
export function replies(data: HousewarmingRsvpStore | undefined): Reply[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || (r?.name || '').split(/\s+/)[0] || '',
      coming: (r?.coming ?? 'maybe') as Coming,
      people: r?.people ?? 0,
      gift: r?.gift ?? '',
      plant: r?.plant === 'yes',
      note: r?.note ?? '',
      color: (r?.color ?? '') as NoteColor | '',
      at: r?.at ?? '',
    }))
    .sort((a, b) => moment(a.at) - moment(b.at))
}

/** The first word of a name. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

/** `{{key}}` in a data text replaced by the party's own fields (the door's buzzer and floor). */
export const fill = (text: string, party: Party) => text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key) => String((party as unknown as Record<string, unknown>)[key] ?? whole))

export const fullAddress = (party: Party) => `${party.street}, ${party.area}`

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
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduced
}

/**
 * True once the page has painted a frame. Entry animations wait for it, so a page opened in a
 * background tab (or any frame that is not painting) shows its content instead of a first frame.
 */
export function useLive() {
  const [live, setLive] = React.useState(false)
  React.useEffect(() => {
    if (typeof requestAnimationFrame === 'undefined') return
    const id = requestAnimationFrame(() => setLive(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return live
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
  weekday: fmt(locale, timeZone, { weekday: 'short' }).format(new Date(iso)),
  day: fmt(locale, timeZone, { day: 'numeric' }).format(new Date(iso)),
  month: fmt(locale, timeZone, { month: 'short' }).format(new Date(iso)),
})

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A calendar file for the party, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Housewarming//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:housewarming-${stamp(party.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(party.start)}`,
    `DTEND:${stamp(party.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(fullAddress(party))}`,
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
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(party.start)}/${stamp(party.end)}&ctz=${encodeURIComponent(party.timeZone)}&location=${encodeURIComponent(fullAddress(party))}&details=${encodeURIComponent(description)}`

export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress(party))}`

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
 * Small synthesized sounds (no audio files), off until the guest turns sound on: the key's click
 * in the lock, the door's soft swing, and a warm chord when the flat opens.
 */
export function useSounds(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  const audio = React.useCallback(() => {
    if (!on || typeof window === 'undefined') return null
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx.current ??= new Ctx()
    return ctx.current
  }, [on])
  const tone = React.useCallback(
    (freq: number, length: number, gain: number, type: OscillatorType = 'sine', delay = 0) => {
      const ac = audio()
      if (!ac) return
      const t = ac.currentTime + delay
      const osc = ac.createOscillator()
      const amp = ac.createGain()
      osc.type = type
      osc.frequency.value = freq
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(gain, t + 0.008)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
      osc.connect(amp).connect(ac.destination)
      osc.start(t)
      osc.stop(t + length + 0.05)
    },
    [audio]
  )
  return React.useMemo(
    () => ({
      click: () => {
        tone(1800, 0.05, 0.08, 'square')
        tone(900, 0.08, 0.06, 'triangle', 0.06)
      },
      tick: () => tone(2400, 0.03, 0.03, 'square'),
      swing: () => {
        const ac = audio()
        if (!ac) return
        const t = ac.currentTime
        const osc = ac.createOscillator()
        const amp = ac.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(180, t)
        osc.frequency.exponentialRampToValueAtTime(120, t + 0.9)
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(0.05, t + 0.1)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 1)
        osc.connect(amp).connect(ac.destination)
        osc.start(t)
        osc.stop(t + 1.05)
      },
      chord: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.4, 0.07, 'sine', i * 0.09)),
      pop: () => tone(660, 0.25, 0.08, 'triangle'),
    }),
    [tone, audio]
  )
}
