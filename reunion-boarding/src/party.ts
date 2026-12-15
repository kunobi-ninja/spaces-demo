import * as React from 'react'
import type { ReunionBoardingVotesStore } from '../types/reunion-boarding-votes.store'

/*
 * What both pages share: the reunion's data (data/party.json), the votes store and its rows, the
 * date poll's tally, dates in the reader's language, the calendar file, map and WhatsApp links.
 */

export const STORE = 'reunion-boarding-votes'

export interface Detail { id: string; title: string; text: string }
export interface Candidate { id: string; start: string; end: string }
export interface Party {
  school: string
  classOf: number
  years: number
  city: string
  flight: string
  hosts: string
  timeZone: string
  voteBy: string
  rsvpBy: string
  dates: Candidate[]
  venue: string
  gate: string
  address: string
  welcome: string
  details: Detail[]
  inviteLink: string
  whatsapp: string
}

/** The store keeps one vote field per candidate date, named after its id. */
export const DATE_FIELDS = ['d1', 'd2', 'd3', 'd4'] as const
export type DateField = (typeof DATE_FIELDS)[number]
export type Vote = 'yes' | 'ifneeded' | 'no'
export type Rsvp = 'yes' | 'maybe' | 'no'
export type Store = ReunionBoardingVotesStore
export interface Guest {
  id: string
  name: string
  first: string
  votes: Partial<Record<string, Vote>>
  rsvp: Rsvp | null
  plusOne: number
  now: string
  memory: string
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
  roles?: string[]
}

/** The candidate dates the store can hold a vote for (at most four). */
export const candidates = (party: Party) => party.dates.filter((d) => (DATE_FIELDS as readonly string[]).includes(d.id))

/** The store's rows as guests, oldest first. */
export function guests(data: Store | undefined): Guest[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || (r?.name || '').split(/\s+/)[0] || '',
      votes: Object.fromEntries(DATE_FIELDS.map((f) => [f, (r?.[f] ?? undefined) as Vote | undefined]).filter(([, v]) => v)),
      rsvp: (r?.rsvp ?? null) as Rsvp | null,
      plusOne: r?.plusOne ?? 0,
      now: r?.now ?? '',
      memory: r?.memory ?? '',
      at: r?.at ?? '',
    }))
    .filter((g) => g.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

export interface Tally { id: string; yes: number; ifneeded: number; no: number; score: number; best: boolean }

/** Each candidate's votes; a yes counts double an "if needed". The best is the highest score, earliest first on a tie. */
export function tally(party: Party, all: Guest[]): Tally[] {
  const rows = candidates(party).map((d) => {
    const count = (v: Vote) => all.filter((g) => g.votes[d.id] === v).length
    const yes = count('yes')
    const ifneeded = count('ifneeded')
    return { id: d.id, yes, ifneeded, no: count('no'), score: yes * 2 + ifneeded, best: false }
  })
  const top = Math.max(0, ...rows.map((r) => r.score))
  const best = rows.find((r) => r.score === top && top > 0)
  if (best) best.best = true
  return rows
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

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = React.useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches)
  React.useEffect(() => {
    const mq = window.matchMedia?.(query)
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
  weekday: fmt(locale, timeZone, { weekday: 'short' }).format(new Date(iso)).replace('.', ''),
  day: fmt(locale, timeZone, { day: '2-digit' }).format(new Date(iso)),
  month: fmt(locale, timeZone, { month: 'short' }).format(new Date(iso)).replace('.', ''),
  year: fmt(locale, timeZone, { year: 'numeric' }).format(new Date(iso)),
})

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

/** Boarding opens half an hour before the party starts. */
export const boardingTime = (iso: string) => new Date(new Date(iso).getTime() - 30 * 60000).toISOString()

/** A stable seat for a guest ("06A"), from their id: same seat on every device. */
export function seatFor(id: string) {
  let h = 2166136261
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const n = Math.abs(h)
  return `${String((n % 24) + 1).padStart(2, '0')}${'ABCDEF'[(n >> 5) % 6]}`
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
const place = (party: Party) => `${party.venue}, ${party.gate}, ${party.address}`

/** A calendar file for the locked date, as a data URL any calendar app opens. */
export function calendarFile(party: Party, date: Candidate, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Reunion boarding//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:reunion-boarding-${stamp(date.start)}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(date.start)}`,
    `DTEND:${stamp(date.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(place(party))}`,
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

export const googleCalendar = (party: Party, date: Candidate, title: string, description: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(date.start)}/${stamp(date.end)}&ctz=${encodeURIComponent(party.timeZone)}&location=${encodeURIComponent(place(party))}&details=${encodeURIComponent(description)}`

export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${party.venue}, ${party.address}`)}`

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

/** The soft clatter of a split-flap board and an airport "ding", synthesized (no audio files). Off until the guest turns sound on. */
export function useSound(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  const get = React.useCallback(() => {
    if (!on || typeof window === 'undefined') return null
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    ctx.current ??= new Ctx()
    return ctx.current
  }, [on])
  const clack = React.useCallback(() => {
    const ac = get()
    if (!ac) return
    const t = ac.currentTime
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.03), ac.sampleRate)
    const ch = buffer.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 4)
    const src = ac.createBufferSource()
    const filter = ac.createBiquadFilter()
    const amp = ac.createGain()
    src.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.value = 2400
    amp.gain.value = 0.18
    src.connect(filter).connect(amp).connect(ac.destination)
    src.start(t)
  }, [get])
  const ding = React.useCallback(() => {
    const ac = get()
    if (!ac) return
    const t = ac.currentTime
    ;[[659.25, 0], [523.25, 0.32]].forEach(([freq, at]) => {
      const osc = ac.createOscillator()
      const amp = ac.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      amp.gain.setValueAtTime(0, t + at)
      amp.gain.linearRampToValueAtTime(0.14, t + at + 0.02)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + at + 1.1)
      osc.connect(amp).connect(ac.destination)
      osc.start(t + at)
      osc.stop(t + at + 1.2)
    })
  }, [get])
  return { clack, ding }
}
