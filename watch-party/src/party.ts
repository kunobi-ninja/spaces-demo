import * as React from 'react'
import type { WatchPartyPicksStore } from '../types/watch-party-picks.store'

/*
 * What both views share: the match and the party (data/party.json), the picks store and its rows,
 * the prediction game's scoring, dates in the reader's language, the calendar file, the map link
 * and a small synthesized whistle.
 */

export const STORE = 'watch-party-picks'

export type Side = 'home' | 'away'
export type Team = Side | 'neutral'
export type Rsvp = 'yes' | 'maybe' | 'no'

export interface Club { id: Side; name: string; short: string; nickname: string }
export interface Player { id: string; team: Side; name: string; number: number }
export interface Detail { id: string; title: string; text: string }
export interface Party {
  cup: string
  hosts: string
  home: Club
  away: Club
  players: Player[]
  start: string
  /** `start` (doors open) plus `kickoffAfterMinutes` (see `withKickoff`). */
  kickoff: string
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

/** data/party.json: kickoff is minutes after the doors open (`start`), so it moves with the party. */
export type PartyFile = Omit<Party, 'kickoff'> & { kickoffAfterMinutes: number }
export const withKickoff = (file: PartyFile): Party => ({ ...file, kickoff: new Date(new Date(file.start).getTime() + file.kickoffAfterMinutes * 60000).toISOString() })

export interface Pick {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  people: number
  team: Team
  home: number
  away: number
  scorer: string
  snack: string
  at: string
}

export interface Final { home: number; away: number; scorer: string; at: string }

export interface StoreStatus {
  status?: string
  reason?: string
  canEdit?: boolean
  saved?: boolean
  reconnecting?: boolean
  actor?: { kind: string; id: string }
  totals?: Record<string, number>
}

/** The id the "no goals" first-scorer choice is saved as. */
export const NO_GOALS = 'none'

/** The store's rows as picks, oldest first. */
export function picks(data: WatchPartyPicksStore | undefined): Pick[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || firstName(r?.name || ''),
      rsvp: (r?.rsvp ?? 'maybe') as Rsvp,
      people: r?.people ?? 0,
      team: (r?.team ?? 'neutral') as Team,
      home: r?.homeGoals ?? 0,
      away: r?.awayGoals ?? 0,
      scorer: r?.firstScorer ?? '',
      snack: r?.snack ?? '',
      at: r?.at ?? '',
    }))
    .filter((r) => r.first)
    .sort((a, b) => (a.at || '~').localeCompare(b.at || '~'))
}

/** The real result the hosts typed at full time, or undefined before. */
export function finalScore(data: WatchPartyPicksStore | undefined): Final | undefined {
  if (!data || typeof data.finalHome !== 'number' || typeof data.finalAway !== 'number') return undefined
  return { home: data.finalHome, away: data.finalAway, scorer: data.finalScorer ?? '', at: data.finalAt ?? '' }
}

const outcome = (home: number, away: number) => Math.sign(home - away)

/** Points for one pick: 3 for the exact score, 1 for the right winner or a draw. */
export const points = (p: { home: number; away: number }, f: Final) =>
  p.home === f.home && p.away === f.away ? 3 : outcome(p.home, p.away) === outcome(f.home, f.away) ? 1 : 0

export interface Ranked { pick: Pick; points: number; scorer: boolean; rank: number }

/** Every pick ranked by points; the right first scorer breaks a tie. Equal picks share a place. */
export function ranking(list: Pick[], f: Final): Ranked[] {
  const rows = list.map((pick) => ({ pick, points: points(pick, f), scorer: !!f.scorer && pick.scorer === f.scorer, rank: 0 }))
  rows.sort((a, b) => b.points - a.points || Number(b.scorer) - Number(a.scorer) || a.pick.at.localeCompare(b.pick.at))
  rows.forEach((r, i) => {
    const prev = rows[i - 1]
    r.rank = prev && prev.points === r.points && prev.scorer === r.scorer ? prev.rank : i + 1
  })
  return rows
}

/** The first word of a name: what other guests see. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || ''

/** A player by id, for the first-scorer pick. */
export const playerById = (party: Party, id: string) => party.players.find((p) => p.id === id)

/** Days, hours, minutes and seconds from now until `iso` (all zero once it has passed). */
export function countdown(iso: string, now: number) {
  const ms = Math.max(0, new Date(iso).getTime() - now)
  const s = Math.floor(ms / 1000)
  return { done: ms === 0, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 }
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
    'PRODID:-//Kunobi//Watch party//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:watch-party-${stamp(party.start)}@kunobi`,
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
export const directions = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(party.address)}`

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

/** A referee's whistle and a crowd swell, synthesized (no audio file). Off until the guest turns sound on. */
export function useWhistle(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  return React.useCallback(
    (kind: 'whistle' | 'tick' | 'cheer' = 'whistle') => {
      if (!on || typeof window === 'undefined') return
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      ctx.current ??= new Ctx()
      const ac = ctx.current
      const t = ac.currentTime
      if (kind === 'tick') {
        const osc = ac.createOscillator()
        const amp = ac.createGain()
        osc.type = 'square'
        osc.frequency.value = 1320
        amp.gain.setValueAtTime(0.04, t)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
        osc.connect(amp).connect(ac.destination)
        osc.start(t)
        osc.stop(t + 0.06)
        return
      }
      if (kind === 'cheer') {
        const len = 1.6
        const buffer = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate)
        const ch = buffer.getChannelData(0)
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
        const src = ac.createBufferSource()
        src.buffer = buffer
        const band = ac.createBiquadFilter()
        band.type = 'bandpass'
        band.frequency.value = 900
        band.Q.value = 0.7
        const amp = ac.createGain()
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(0.18, t + 0.35)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + len)
        src.connect(band).connect(amp).connect(ac.destination)
        src.start(t)
        return
      }
      // Two short blasts and a long one, a pea whistle's trill (a fast wobble on a high tone).
      ;[[0, 0.14], [0.2, 0.14], [0.42, 0.55]].forEach(([at, len]) => {
        const osc = ac.createOscillator()
        const lfo = ac.createOscillator()
        const depth = ac.createGain()
        const amp = ac.createGain()
        osc.type = 'triangle'
        osc.frequency.value = 2650
        lfo.frequency.value = 38
        depth.gain.value = 140
        lfo.connect(depth).connect(osc.frequency)
        amp.gain.setValueAtTime(0, t + at)
        amp.gain.linearRampToValueAtTime(0.07, t + at + 0.015)
        amp.gain.setValueAtTime(0.07, t + at + len - 0.03)
        amp.gain.linearRampToValueAtTime(0, t + at + len)
        osc.connect(amp).connect(ac.destination)
        osc.start(t + at)
        lfo.start(t + at)
        osc.stop(t + at + len + 0.02)
        lfo.stop(t + at + len + 0.02)
      })
    },
    [on]
  )
}
