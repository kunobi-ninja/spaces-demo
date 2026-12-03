/** Dates, calendar files and map links for the party in data/party.json. */

export const STORE = 'cat-dollhouse-birthday-rsvp'
export const VISIT_ROOMS = ['kitchen', 'music', 'garden', 'bedroom'] as const
export type VisitRoom = (typeof VISIT_ROOMS)[number]
export type Coming = 'yes' | 'maybe' | 'no'

export interface Kitten {
  id: string
  name: string
  room: string
  job: string
  line: string
  visit: boolean
}

export interface Party {
  child: string
  age: number
  from: string
  house: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  place: string
  address: string
  mapQuery: string
  invited: number
  contact: string
  treats: string
  dressCode: string
  games: string
  bring: string
  kittens: Kitten[]
}

export interface Guest {
  name?: string | null
  first?: string | null
  coming?: Coming | null
  adults?: number | null
  kids?: number | null
  veg?: number | null
  gf?: number | null
  allergy?: string | null
  room?: VisitRoom | null
  message?: string | null
  at?: string | null
}

const DAY = 86400000

/** Whole days from `now` until `iso` (0 on the day, negative after it), counted in the party's time zone. */
export function daysUntil(iso: string, timeZone: string, now = Date.now()): number {
  const day = (t: number) => {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t).split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((day(new Date(iso).getTime()) - day(now)) / DAY)
}

export const fmtDay = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone }).format(new Date(iso))

export const fmtShortDay = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone }).format(new Date(iso))

export const fmtTime = (iso: string, locale: string, timeZone: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(iso))

/** The party's start hour and minute on its own clock, for the clock room's hands. */
export function clockHands(iso: string, timeZone: string): { h: number; m: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(new Date(iso))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return { h: get('hour'), m: get('minute') }
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A one-event calendar file as a data URL: every phone and computer calendar opens it. */
export function calendarFile(party: Party, title: string, details: string): string {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Whisker House invitation//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${stamp(party.start)}-${party.child.toLowerCase().replace(/\W+/g, '')}@kunobi`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(party.start)}`,
    `DTEND:${stamp(party.end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(`${party.place}, ${party.address}`)}`,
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

/** Directions to the party: opens the maps app on a phone, Google Maps in a browser. */
export const directionsUrl = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(party.mapQuery || party.address)}`

/** The rows of the store as a list, newest reply last. */
export function guestList(rows: Record<string, Guest> | undefined | null): Array<Guest & { id: string }> {
  return Object.entries(rows ?? {})
    .map(([id, g]) => ({ id, ...g }))
    .sort((a, b) => String(a.at ?? '').localeCompare(String(b.at ?? '')))
}
