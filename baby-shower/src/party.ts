import * as React from 'react'
import type { BabyShowerGuessesStore } from '../types/baby-shower-guesses.store'

/*
 * What both views share: the shower's data (data/party.json), the guesses store and its rows,
 * dates in the reader's language, the guessing window around the due date, the "closest guess"
 * ranking, the calendar file, the map link and a soft music-box chime.
 */

export const STORE = 'baby-shower-guesses'

export interface Detail { id: string; title: string; text: string }
export interface Party {
  parents: string
  baby: string
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  dueDate: string
  guessDays: number
  venue: string
  address: string
  welcome: string
  details: Detail[]
  inviteLink: string
  whatsapp: string
}

export type Rsvp = 'yes' | 'maybe' | 'no'
export type Hair = 'none' | 'little' | 'lots'
export type Diaper = 'none' | 'nb' | 's1' | 's2' | 's3' | 's4'
export const HAIRS: Hair[] = ['none', 'little', 'lots']
export const DIAPERS: Diaper[] = ['nb', 's1', 's2', 's3', 's4']

/** The guessing ranges: weight in grams, length in millimetres. */
export const WEIGHT = { min: 2000, max: 4800, step: 50, start: 3300 }
export const LENGTH = { min: 440, max: 580, step: 5, start: 500 }

export interface Guess {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  people: number
  wish: string
  diaper: Diaper
  date: string
  grams: number
  mm: number
  hair: Hair
  hue: string
  at: string
}

export interface Born { date: string; grams: number; mm: number; hair: Hair | ''; name: string }

export interface StoreStatus {
  status?: string
  reason?: string
  canEdit?: boolean
  saved?: boolean
  reconnecting?: boolean
  actor?: { kind: string; id: string }
  totals?: Record<string, number>
}

/** The store's rows as guesses, oldest first (the order the balloons went up). */
export function guesses(data: BabyShowerGuessesStore | undefined): Guess[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || firstName(r?.name || ''),
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      people: r?.people ?? 0,
      wish: r?.wish ?? '',
      diaper: (r?.diaper ?? 'none') as Diaper,
      date: r?.date ?? '',
      grams: r?.grams ?? 0,
      mm: r?.mm ?? 0,
      hair: (r?.hair ?? 'little') as Hair,
      hue: r?.hue ?? 'blush',
      at: r?.at ?? '',
    }))
    .filter((g) => g.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/** The baby's real numbers once the parents enter them, or undefined before. */
export function born(data: BabyShowerGuessesStore | undefined): Born | undefined {
  if (!data?.bornDate || !data.bornGrams) return undefined
  return { date: data.bornDate, grams: data.bornGrams, mm: data.bornMm ?? 0, hair: (data.bornHair ?? '') as Hair | '', name: data.bornName ?? '' }
}

/** The first word of a name: what other guests see. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

/** Days between two `YYYY-MM-DD` dates (b − a). */
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
/** `YYYY-MM-DD` plus `n` days. */
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** Every day a guest may pick: the due date ± `guessDays`. */
export const guessWindow = (party: Party) => Array.from({ length: party.guessDays * 2 + 1 }, (_, i) => addDays(party.dueDate, i - party.guessDays))

export interface Ranked { guess: Guess; days: number; grams: number; mm: number | null; hair: boolean | null; score: number }

/**
 * Who came closest. One day off counts the same as 100 g or 1 cm off; a wrong hair guess adds two.
 * Length and hair count only once the parents entered them.
 */
export function rank(list: Guess[], real: Born): Ranked[] {
  return list
    .filter((g) => g.date && g.grams)
    .map((g) => {
      const days = dayDiff(real.date, g.date)
      const grams = g.grams - real.grams
      const mm = real.mm ? g.mm - real.mm : null
      const hair = real.hair ? g.hair === real.hair : null
      const score = Math.abs(days) + Math.abs(grams) / 100 + (mm === null ? 0 : Math.abs(mm) / 10) + (hair === false ? 2 : 0)
      return { guess: g, days, grams, mm, hair, score }
    })
    .sort((a, b) => a.score - b.score || a.guess.at.localeCompare(b.guess.at))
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

/** "Saturday, March 6" in the reader's language, at the party's place. */
export const longDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
export const shortDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { day: 'numeric', month: 'long' }).format(new Date(iso))
export const time = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

/** A calendar day (`YYYY-MM-DD`, no time zone) in the reader's language. */
export const dayLabel = (day: string, locale: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => {
  const date = new Date(`${day}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? '' : fmt(locale, 'UTC', options).format(date)
}

/** 3350 g → "3.35 kg"; 505 mm → "50.5 cm", in the reader's number format. */
export const kg = (grams: number, locale: string) => `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(grams / 1000)} kg`
export const cm = (mm: number, locale: string) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mm / 10)} cm`

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A calendar file for the shower, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Baby shower//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:baby-shower-${stamp(party.start)}@kunobi`,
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

/** The same shower as a Google Calendar link, for phones without a calendar app that opens .ics files. */
export const googleCalendar = (party: Party, title: string, description: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(party.start)}/${stamp(party.end)}&ctz=${encodeURIComponent(party.timeZone)}&location=${encodeURIComponent(`${party.venue}, ${party.address}`)}&details=${encodeURIComponent(description)}`

/** Directions to the venue in the phone's maps app. */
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

/** A music-box chime synthesized in the browser (no audio file). Off until the guest turns sound on. */
export function useChime(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  return React.useCallback(
    (note = 0, length = 0.8) => {
      if (!on || typeof window === 'undefined') return
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      ctx.current ??= new Ctx()
      const ac = ctx.current
      // A lullaby's major scale, an octave up: a music box.
      const scale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16]
      const freq = 698.46 * Math.pow(2, scale[Math.abs(note) % scale.length] / 12)
      const t = ac.currentTime
      for (const [mult, gain] of [[1, 0.1], [3, 0.018], [4.2, 0.008]] as const) {
        const osc = ac.createOscillator()
        const amp = ac.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq * mult
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(gain, t + 0.005)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + length / mult)
        osc.connect(amp).connect(ac.destination)
        osc.start(t)
        osc.stop(t + length + 0.05)
      }
    },
    [on]
  )
}

export interface LiveEvent { key: string; id: string; first: string; kind: 'joined' | 'yes' | 'changed' }

/**
 * What changed in the guest list while the page was open: new guests, new "yes" replies and
 * changed guesses, found by comparing each update of the store with the one before. The first
 * loaded list is the baseline, so opening the page never replays old replies. `fresh` holds the
 * ids that just arrived, so the sky can float their balloons in.
 */
export function useLiveFeed(list: Guess[], ready: boolean, selfId?: string) {
  const prev = React.useRef<Map<string, Guess> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<string[]>([])
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  React.useEffect(() => {
    if (!ready) return
    const next = new Map(list.map((g) => [g.id, g]))
    const before = prev.current
    prev.current = next
    if (!before) return
    const found: LiveEvent[] = []
    for (const g of list) {
      if (g.id === selfId) continue
      const b = before.get(g.id)
      const kind = !b ? (g.rsvp === 'yes' ? 'yes' : 'joined') : b.rsvp !== g.rsvp && g.rsvp === 'yes' ? 'yes' : b.date !== g.date || b.grams !== g.grams || b.hue !== g.hue ? 'changed' : null
      if (kind) found.push({ key: `${g.id}:${g.at}:${kind}`, id: g.id, first: g.first, kind })
    }
    if (!found.length) return
    setEvents((list) => [...found, ...list.filter((e) => !found.some((f) => f.key === e.key))].slice(0, 3))
    setFresh((ids) => [...ids, ...found.filter((e) => e.kind !== 'changed').map((e) => e.id)])
    timers.current.push(setTimeout(() => setEvents((list) => list.filter((e) => !found.some((f) => f.key === e.key))), 6500))
    timers.current.push(setTimeout(() => setFresh((ids) => ids.filter((id) => !found.some((f) => f.id === id))), 2600))
  }, [list, ready, selfId])
  return { events, fresh }
}

/** The first `n` first names of the guests who said yes, newest first: what the cover shows. */
export const yesFaces = (list: Guess[], n = 4) => list.filter((g) => g.rsvp === 'yes').slice().reverse().slice(0, n)
