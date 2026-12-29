import * as React from 'react'
import type { GenderRevealVotesStore } from '../types/gender-reveal-votes.store'

/*
 * What both views share: the party's data (data/party.json), the votes store and its rows,
 * dates in the reader's language, the calendar file, the map link and the clipboard.
 */

export const STORE = 'gender-reveal-votes'

export type TeamId = 'a' | 'b'
export const TEAMS: TeamId[] = ['a', 'b']
export interface Team { label: string; emoji: string; color: string }
export interface Detail { id: string; title: string; text: string }
export interface Party {
  parents: string
  start: string
  end: string
  /** When the answer is revealed: `start` plus `revealAfterMinutes` (see `withReveal`). */
  revealAt: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  teams: Record<TeamId, Team>
  details: Detail[]
  inviteLink: string
  whatsapp: string
}

/** data/party.json: the reveal is minutes after `start`, so it moves with the party. */
export type PartyFile = Omit<Party, 'revealAt'> & { revealAfterMinutes: number }
export const withReveal = (file: PartyFile): Party => ({ ...file, revealAt: new Date(new Date(file.start).getTime() + file.revealAfterMinutes * 60000).toISOString() })

export type Data = GenderRevealVotesStore
export type Rsvp = 'yes' | 'maybe' | 'no'
export const SIGNS = ['cravings', 'belly', 'heartbeat', 'ring', 'dream', 'glow', 'gut'] as const
export type Sign = (typeof SIGNS)[number]

export interface Vote {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  people: number
  team: TeamId | ''
  sign: Sign | ''
  hunch: string
  babyName: string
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
  roles?: string[]
  totals?: Record<string, number>
}

export type EditResult = { status?: string; reason?: string } | undefined
export type Edit = (change: (draft: Data) => void) => Promise<EditResult>

/** The store's rows as votes, oldest first. */
export function votes(data: Data | undefined): Vote[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || (r?.name || '').split(/\s+/)[0] || '',
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      people: r?.people ?? 0,
      team: (r?.team ?? '') as TeamId | '',
      sign: (r?.sign ?? '') as Sign | '',
      hunch: r?.hunch ?? '',
      babyName: r?.babyName ?? '',
      message: r?.message ?? '',
      at: r?.at ?? '',
    }))
    .filter((r) => r.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/**
 * The reveal as the store holds it. Until the parents press "Reveal now", `answer` is "none":
 * see Organizer.tsx for why the real answer is never stored before that moment.
 */
export function reveal(data: Data | undefined): { revealed: boolean; answer: TeamId | null; at: string } {
  const answer = data?.answer === 'a' || data?.answer === 'b' ? data.answer : null
  return { revealed: data?.revealed === 'yes' && !!answer, answer, at: data?.revealedAt ?? '' }
}

/** The first word of a name: what other guests see. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

/** The page's paper tinted by the two teams' colours from data/party.json. */
export const teamVars = (party: Party) =>
  ({ '--team-a': party.teams.a.color, '--team-b': party.teams.b.color }) as React.CSSProperties

/** Time left until `iso`, in whole days, hours and minutes. */
export function countdown(iso: string, now: number) {
  const ms = Math.max(0, new Date(iso).getTime() - now)
  return { done: ms === 0, days: Math.floor(ms / 86400000), hours: Math.floor(ms / 3600000) % 24, minutes: Math.floor(ms / 60000) % 60 }
}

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
    'PRODID:-//Kunobi//Gender reveal//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:gender-reveal-${stamp(party.start)}@kunobi`,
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


export interface LiveEvent { key: string; id: string; first: string; team: TeamId | ''; kind: 'joined' | 'switched' }

/**
 * What changed in the votes while the page was open: new voters and guests who switched teams,
 * found by comparing each update of the store with the one before. The first loaded list is the
 * baseline, so opening the page never replays old votes. `fresh` holds the ids that just arrived,
 * so the tug-of-war can pop their names in.
 */
export function useLiveFeed(list: Vote[], ready: boolean, selfId?: string) {
  const prev = React.useRef<Map<string, Vote> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<string[]>([])
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  React.useEffect(() => {
    if (!ready) return
    const before = prev.current
    prev.current = new Map(list.map((v) => [v.id, v]))
    if (!before) return
    const found: LiveEvent[] = []
    for (const v of list) {
      if (v.id === selfId || !v.team) continue
      const b = before.get(v.id)
      const kind = !b ? 'joined' : b.team !== v.team ? 'switched' : null
      if (kind) found.push({ key: `${v.id}:${v.at}:${kind}`, id: v.id, first: v.first, team: v.team, kind })
    }
    if (!found.length) return
    setEvents((list) => [...found, ...list.filter((e) => !found.some((f) => f.key === e.key))].slice(0, 3))
    setFresh((ids) => [...ids, ...found.map((e) => e.id)])
    timers.current.push(setTimeout(() => setEvents((list) => list.filter((e) => !found.some((f) => f.key === e.key))), 6500))
    timers.current.push(setTimeout(() => setFresh((ids) => ids.filter((id) => !found.some((f) => f.id === id))), 2600))
  }, [list, ready, selfId])
  return { events, fresh }
}
