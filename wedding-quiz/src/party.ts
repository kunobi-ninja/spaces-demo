import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { WeddingQuizAnswersStore } from '../types/wedding-quiz-answers.store'

/*
 * What both pages share: the wedding's facts (data/party.json), the quiz (data/quiz.json), the
 * answers store and its rows, scoring, dates in the reader's language, the calendar file, the map
 * link and a few synthesized blips for the quiz.
 */

export const STORE = 'wedding-quiz-answers'

export interface Detail { id: string; title: string; text: string }
export interface Party {
  partnerA: string
  partnerB: string
  hosts: string
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  venue: string
  address: string
  welcome: string
  dressCode: string
  dressText: string
  details: Detail[]
  inviteLink: string
  whatsapp: string
}

export interface Question { id: string; q: string; options: string[]; correct: number; reveal: string }
export interface Quiz { seconds: number; questions: Question[] }

export type Rsvp = 'yes' | 'maybe' | 'no'
export type Menu = 'meat' | 'fish' | 'veg'
export const MENUS: Menu[] = ['meat', 'fish', 'veg']
export type Row = WeddingQuizAnswersStore['guests'][string]

export interface Reply {
  id: string
  name: string
  first: string
  rsvp: Rsvp | null
  plus: number
  plusName: string
  menu: Menu | null
  plusMenu: Menu | null
  allergy: string
  message: string
  at: string
  score: number | null
  correct: number | null
  answers: Record<string, number>
  playedAt: string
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

/** "met:1,date:-1" (a timeout is -1) as { met: 1, date: -1 }. */
export function parseAnswers(text: string | null | undefined): Record<string, number> {
  const out: Record<string, number> = {}
  for (const part of (text ?? '').split(',')) {
    const [id, pick] = part.split(':')
    if (id && pick !== undefined && !Number.isNaN(Number(pick))) out[id] = Number(pick)
  }
  return out
}
export const writeAnswers = (answers: Record<string, number>) => Object.entries(answers).map(([id, pick]) => `${id}:${pick}`).join(',')

/** The store's rows as replies, oldest first. Other guests' rows carry only first name and score. */
export function replies(data: WeddingQuizAnswersStore | undefined): Reply[] {
  return Object.entries(data?.guests ?? {})
    .map(([id, r]) => ({
      id,
      name: r?.name || r?.first || '',
      first: r?.first || firstName(r?.name || ''),
      rsvp: (r?.rsvp ?? null) as Rsvp | null,
      plus: r?.plus ?? 0,
      plusName: r?.plusName ?? '',
      menu: (r?.menu ?? null) as Menu | null,
      plusMenu: (r?.plusMenu ?? null) as Menu | null,
      allergy: r?.allergy ?? '',
      message: r?.message ?? '',
      at: r?.at ?? '',
      score: typeof r?.score === 'number' ? r.score : null,
      correct: typeof r?.correct === 'number' ? r.correct : null,
      answers: parseAnswers(r?.answers),
      playedAt: r?.playedAt ?? '',
    }))
    .filter((r) => r.first)
    .sort((a, b) => (a.at || a.playedAt || '~').localeCompare(b.at || b.playedAt || '~'))
}

/** Who played, best score first: the leaderboard. */
export const leaderboard = (all: Reply[]) => all.filter((r) => r.score !== null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.correct ?? 0) - (a.correct ?? 0))

/** Points for one answer: 500 for being right, plus up to 500 more for being quick. */
export const BASE = 500
export const points = (right: boolean, leftFraction: number) => (right ? BASE + Math.round(BASE * Math.max(0, Math.min(1, leftFraction))) : 0)

/** The playful title for a number of right answers out of `total`: the key into `w.titles`. */
export function titleKey(correct: number, total: number) {
  const k = total ? correct / total : 0
  if (k >= 0.9) return 'best'
  if (k >= 0.7) return 'inner'
  if (k >= 0.5) return 'chat'
  if (k >= 0.3) return 'plus'
  return 'cake'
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

/**
 * Whether one-off entrance animations may run: only in a visible window that allows motion. In a
 * hidden window (a preview capture) everything simply stays at rest, fully drawn.
 */
export function useArmed(reduced: boolean) {
  const [armed] = React.useState(() => typeof document !== 'undefined' && document.visibilityState === 'visible')
  return armed && !reduced
}

/**
 * The answers store and its status. Both views read it through these two hooks; a preview page can
 * wrap them in `StoreOverride` to draw the invitation with sample rows where no store loads.
 */
export const StoreOverride = React.createContext<{ data: WeddingQuizAnswersStore; status: StoreStatus } | null>(null)
export function useAnswers() {
  const live = useStore(STORE) as WeddingQuizAnswersStore | undefined
  return React.useContext(StoreOverride)?.data ?? live
}
export function useAnswersStatus() {
  const live = (useStoreStatus(STORE) ?? {}) as StoreStatus
  return React.useContext(StoreOverride)?.status ?? live
}

/** Something another guest just did, seen by comparing the rows between two updates. */
export interface LiveEvent { key: string; id: string; first: string; kind: 'joined' | 'played' | Rsvp; score: number; at: number }

/**
 * What changed in other guests' rows while the page is open, newest first. The first load is the
 * baseline and makes no events; each later update is compared with the one before. Guests only
 * read first names and scores, so for them a change is someone joining or playing; the couple also
 * see replies. Nothing here is invented: no update, no event.
 */
export function useLiveFeed(all: Reply[], ready: boolean, self?: string) {
  const before = React.useRef<Map<string, Reply> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  React.useEffect(() => {
    if (!ready) return
    const prev = before.current
    before.current = new Map(all.map((r) => [r.id, r]))
    if (!prev) return
    const now = Date.now()
    const found: LiveEvent[] = []
    for (const r of all) {
      if (r.id === self) continue
      const old = prev.get(r.id)
      const kind: LiveEvent['kind'] | null =
        r.rsvp && r.rsvp !== old?.rsvp ? r.rsvp : r.score !== null && r.score !== (old?.score ?? null) ? 'played' : !old ? 'joined' : null
      if (kind) found.push({ key: `${r.id}:${now}`, id: r.id, first: r.first, kind, score: r.score ?? 0, at: now })
    }
    if (found.length) setEvents((list) => [...found, ...list].slice(0, 12))
  }, [all, ready, self])
  return events
}

/** What another guest just did, in a few words (`w` holds the live* texts). */
export const liveText = (w: Record<string, any>, e: LiveEvent): string =>
  e.kind === 'played' ? w.livePlayed({ name: e.first, score: e.score.toLocaleString() }) : e.kind === 'joined' ? w.liveJoined({ name: e.first }) : e.kind === 'yes' ? w.liveYes({ name: e.first }) : e.kind === 'maybe' ? w.liveMaybe({ name: e.first }) : w.liveNo({ name: e.first })

/** The ids that changed in the last `ms`: they enter with a small animation. */
export const freshIds = (events: LiveEvent[], now: number, ms = 12000) => new Set(events.filter((e) => now - e.at < ms).map((e) => e.id))

const fmt = (locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options })
  } catch {
    return new Intl.DateTimeFormat(undefined, options)
  }
}

/** A sentence-start capital, for dates in languages that write weekdays in lower case. */
export const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

export const longDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
export const shortDate = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { day: 'numeric', month: 'long' }).format(new Date(iso))
export const time = (iso: string, locale: string, timeZone: string) => fmt(locale, timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
/** Day, month and year as two-digit numbers, for the save-the-date tiles. */
export const dateTiles = (iso: string, timeZone: string) => {
  const parts = fmt('en-GB', timeZone, { day: '2-digit', month: '2-digit', year: '2-digit' }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return [get('day'), get('month'), get('year')]
}

/** Whole days (rounded up) from now until `iso`; negative once it has passed. */
export const daysUntil = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / 86400000)

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** A calendar file for the wedding, as a data URL any calendar app opens. */
export function calendarFile(party: Party, title: string, description: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Wedding quiz//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:wedding-quiz-${stamp(party.start)}@kunobi`,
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

/** Game-show blips synthesized in the browser (no audio files). Silent until the guest turns sound on. */
export function useBlips(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  return React.useCallback(
    (kind: 'tap' | 'right' | 'wrong' | 'fanfare' | 'tick') => {
      if (!on || typeof window === 'undefined') return
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      ctx.current ??= new Ctx()
      const ac = ctx.current
      const notes: Record<typeof kind, [number, number, OscillatorType][]> = {
        tap: [[660, 0.06, 'triangle']],
        tick: [[880, 0.03, 'square']],
        right: [[523, 0.1, 'triangle'], [659, 0.1, 'triangle'], [784, 0.22, 'triangle']],
        wrong: [[311, 0.16, 'sawtooth'], [233, 0.3, 'sawtooth']],
        fanfare: [[523, 0.12, 'triangle'], [659, 0.12, 'triangle'], [784, 0.12, 'triangle'], [1047, 0.4, 'triangle']],
      }
      let t = ac.currentTime
      for (const [freq, len, type] of notes[kind]) {
        const osc = ac.createOscillator()
        const amp = ac.createGain()
        osc.type = type
        osc.frequency.value = freq
        amp.gain.setValueAtTime(0, t)
        amp.gain.linearRampToValueAtTime(kind === 'tick' ? 0.03 : 0.08, t + 0.01)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + len)
        osc.connect(amp).connect(ac.destination)
        osc.start(t)
        osc.stop(t + len + 0.05)
        t += len * 0.8
      }
    },
    [on]
  )
}
