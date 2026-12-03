import * as React from 'react'
import type { DaisyBirthdayRepliesStore } from '../types/daisy-birthday-replies.store'

/*
 * What both pages share: the party's data (data/party.json), the replies store and its rows,
 * dates in the reader's language, the calendar file, the map link and a soft chime.
 */

export const STORE = 'daisy-birthday-replies'

export interface Detail { id: string; title: string; text: string }
export interface Party {
  baby: string
  age: number
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  details: Detail[]
  inviteLink: string
  whatsapp: string
}

export type Rsvp = 'yes' | 'maybe' | 'no'
export type Row = DaisyBirthdayRepliesStore['guests'][string]
export interface Reply {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  adults: number
  kids: number
  veg: number
  gf: number
  allergy: string
  message: string
  hue: string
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

/** The store's rows as replies, oldest first (the order they were planted). */
export function replies(data: DaisyBirthdayRepliesStore | undefined): Reply[] {
  const rows = Object.entries(data?.guests ?? {})
  return rows
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || (r?.name || '').split(/\s+/)[0] || '',
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      adults: r?.adults ?? 0,
      kids: r?.kids ?? 0,
      veg: r?.veg ?? 0,
      gf: r?.gf ?? 0,
      allergy: r?.allergy ?? '',
      message: r?.message ?? '',
      hue: r?.hue ?? 'white',
      at: r?.at ?? '',
    }))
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

const fmt = (locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options })
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}

/** "Saturday, January 23" in the reader's language, at the party's place. */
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

/** A calendar file for the party, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Daisy birthday//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:daisy-birthday-${stamp(party.start)}@kunobi`,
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

/** The same party as a Google Calendar link, for phones without a calendar app that opens .ics files. */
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

/** A soft, synthesized chime (no audio file): `note` steps up a pentatonic scale. Off until the guest turns sound on. */
export function useChime(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  return React.useCallback(
    (note = 0, length = 0.6) => {
      if (!on || typeof window === 'undefined') return
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      ctx.current ??= new Ctx()
      const ac = ctx.current
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
      const freq = 523.25 * Math.pow(2, scale[Math.abs(note) % scale.length] / 12)
      const t = ac.currentTime
      for (const [mult, gain] of [[1, 0.12], [2, 0.03]] as const) {
        const osc = ac.createOscillator()
        const amp = ac.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq * mult
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(gain, t + 0.01)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
        osc.connect(amp).connect(ac.destination)
        osc.start(t)
        osc.stop(t + length + 0.05)
      }
    },
    [on]
  )
}
