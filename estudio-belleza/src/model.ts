import * as React from 'react'
import * as kunobi from 'kunobi'
import type { EstudioBellezaStore } from '../types/estudio-belleza.store'
import masajes from '../img/masajes.webp'
import unas from '../img/unas.webp'
import faciales from '../img/faciales.webp'
import depilacion from '../img/depilacion.webp'
import pestanas from '../img/pestanas.webp'
import estudio from '../img/estudio.webp'

/*
 * What the client page and the owner's panel share: the store, its rows, dates and turns, prices
 * and WhatsApp links. Everything about the studio (services, prices, hours, team, policies...) is in
 * the estudio-belleza LiveStore, so the owner changes it from the panel, from the phone with the
 * link's Editor password, or by asking their AI.
 */

export const STORE = 'estudio-belleza'
export type Studio = EstudioBellezaStore
export type Category = 'masajes' | 'unas' | 'faciales' | 'depilacion' | 'pestanas'
export const CATEGORIES: Category[] = ['masajes', 'unas', 'faciales', 'depilacion', 'pestanas']

/**
 * The pictures a service row's `photo` may name. A new photo goes in img/ and gets a line here
 * (the page has to import a picture for a service's link preview to carry it).
 */
export const PHOTOS: Record<string, string> = {
  'masajes.webp': masajes,
  'unas.webp': unas,
  'faciales.webp': faciales,
  'depilacion.webp': depilacion,
  'pestanas.webp': pestanas,
  'estudio.webp': estudio,
}
/** The drawings that come with the template: the owner's own photos replace them. */
export const PLACEHOLDERS = new Set(Object.keys(PHOTOS))
export const HERO = estudio
export const photoOf = (photo: string | null | undefined, category: string | null | undefined) =>
  (photo && PHOTOS[photo]) || PHOTOS[`${category}.webp`] || estudio

export interface StoreStatus {
  status?: 'opening' | 'open' | 'paused' | 'revoked' | 'refused' | 'closed'
  reason?: string
  canEdit?: boolean
  saved?: boolean
  reconnecting?: boolean
  actor?: { kind?: string; id?: string }
  roles?: string[]
}

export function useStudio() {
  const data = kunobi.useStore(STORE) as Studio | undefined
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as StoreStatus
  return { data, status }
}

/** Sends one edit; answers the reason when the store did not keep it, or null when it did. */
export async function save(fn: (d: Studio) => void, fallback: string): Promise<string | null> {
  try {
    const r = (await kunobi.edit(STORE, fn as (d: unknown) => void)) as { status?: string; reason?: string }
    return ['applied', 'unchanged', 'duplicate'].includes(r?.status ?? '') ? null : r?.reason || fallback
  } catch (e) {
    return (e as Error)?.message || fallback
  }
}

/** A rows field as a list, in key order (the order the owner's ids give). */
export function rows<T>(o: Record<string, T> | null | undefined): (T & { id: string })[] {
  return Object.entries(o ?? {})
    .filter(([, v]) => v && typeof v === 'object')
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([id, v]) => ({ ...(v as T), id }))
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/* ------------------------------------------------------------------------------------------------
 * Dates and times, in the viewer's own clock (studio and clients are in the same city)
 * --------------------------------------------------------------------------------------------- */

export const BOOK_AHEAD_DAYS = 30
export const STEP = 30

const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (s: string, minutes = 0) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60)
}
export const plus = (s: string, n: number) => {
  const d = fromKey(s)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
export const weekday = (s: string) => fromKey(s).getDay()
export const mins = (t: string | null | undefined) => (t && /^\d{1,2}:\d{2}$/.test(t) ? Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]) : NaN)
export const clock = (n: number) => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`

/** Closes a sheet with the Escape key while it is open. */
export function useEscape(open: boolean, close: () => void) {
  React.useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open, close])
}

export function useNow(ms = 30000) {
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

export function dateLabel(s: string, locale: string, style: 'long' | 'short' = 'long') {
  try {
    return fromKey(s).toLocaleDateString(locale, style === 'long' ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })
  } catch {
    return s
  }
}
/** «30 jun»: a day and month, for dates far enough that the weekday does not help. */
export const dayMonth = (s: string, locale: string) => fromKey(s).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
export const weekdayName = (day: number, locale: string, style: 'long' | 'short' = 'long') =>
  new Date(2024, 0, 7 + day).toLocaleDateString(locale, { weekday: style })

/* ------------------------------------------------------------------------------------------------
 * Money: a `money` field holds centavos
 * --------------------------------------------------------------------------------------------- */

/**
 * Whole pesos as the owner types them («15000», «15.000», «$ 15.000,50»), in centavos: cents after
 * a comma or a point at the end are dropped, never read as more digits.
 */
export const pesosOf = (v: string) => Math.min(MAX_MONEY, Math.max(0, Number(v.replace(/[.,]\d{1,2}\s*$/, '').replace(/\D/g, '')) || 0) * 100)

export function money(cents: number | null | undefined, locale: string) {
  const n = Math.round((cents ?? 0) / 100)
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: 'ARS', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n)
  } catch {
    return `$ ${n}`
  }
}

/* ------------------------------------------------------------------------------------------------
 * The team: who does what, and when
 * --------------------------------------------------------------------------------------------- */

const ID = /^[\w-]{1,40}$/
/** A request's person: a team member's row key, or `any` («Con quien esté libre»). */
export const ANY = 'any'

export interface Member {
  id: string
  name: string
  /** The kinds of service this person does when a service does not name its people; none means all. */
  categories: string[]
}
const listOf = (s: string | null | undefined) =>
  (s ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

export function teamOf(d: Studio): Member[] {
  return rows(d.team)
    .filter((m) => m.name?.trim())
    .map((m) => ({ id: m.id, name: m.name!.trim(), categories: listOf(m.categories).filter((c) => (CATEGORIES as string[]).includes(c)) }))
}
/** With nobody or one person on the team, the studio books as one diary and nobody picks a person. */
export const isSolo = (d: Studio) => teamOf(d).length < 2
export const isMember = (d: Studio, id: unknown): id is string =>
  typeof id === 'string' && ID.test(id) && !!d.team && Object.hasOwn(d.team, id) && !!d.team[id]?.name?.trim()
export const memberName = (d: Studio, id: string | null | undefined) => (isMember(d, id) ? d.team[id].name!.trim() : '')

/** Whether `member` does the service: the service's own people when it names them, else the member's kinds. */
export function does(d: Studio, member: Member, serviceId: string) {
  const s = d.services && Object.hasOwn(d.services, serviceId) ? d.services[serviceId] : undefined
  if (!s) return false
  const staff = listOf(s.staff).filter((id) => isMember(d, id))
  if (staff.length) return staff.includes(member.id)
  return !member.categories.length || member.categories.includes(s.category ?? '')
}
/** The people who do every one of these services (one turn is one person); `['']` when the studio is one diary. */
export function staffFor(d: Studio, serviceIds: string[]): string[] {
  const team = teamOf(d)
  if (team.length < 2) return ['']
  return team.filter((m) => serviceIds.every((id) => does(d, m, id))).map((m) => m.id)
}

/** A member's opening hours on `date`: their own week when they have one, else the studio's. */
function rangesFor(d: Studio, member: string, date: string): [number, number][] {
  const all = rows(d.hours)
  const own = member ? all.filter((h) => h.member === member) : []
  const week = own.length ? own : all.filter((h) => !h.member)
  return week
    .filter((h) => h.weekday === weekday(date))
    .map((h) => [mins(h.start), mins(h.end)] as [number, number])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
    .sort((a, b) => a[0] - b[0])
}
/** Whether the studio (member '') or a member has their own week of hours. */
export const hasOwnHours = (d: Studio, member: string) => rows(d.hours).some((h) => h.member === member)

/* ------------------------------------------------------------------------------------------------
 * Absences: days or hours the studio or one person is out, with the reason clients see
 * --------------------------------------------------------------------------------------------- */

export interface Absence {
  id: string
  from: string
  to: string
  /** Minutes; null both for the whole day. */
  start: number | null
  end: number | null
  /** '' for the whole studio. */
  member: string
  reason: string
  /** A day off saved before absences existed (`closures`). */
  legacy: boolean
  /** A closed national holiday: its key in WORDS.holidayNames (the reason is then empty). */
  holiday?: string
}
const DATE = /^\d{4}-\d{2}-\d{2}$/
/** A real day written the one way: «2027-01-05», never «2027-1-5» or «2026-02-30», so text compares are safe. */
export const isDay = (s: unknown): s is string => typeof s === 'string' && DATE.test(s) && dayKey(fromKey(s)) === s
export function absences(d: Studio): Absence[] {
  const out: Absence[] = []
  for (const a of rows(d.absences)) {
    if (!a.from || !DATE.test(a.from)) continue
    const to = a.to && DATE.test(a.to) && a.to >= a.from ? a.to : a.from
    // An absence for someone no longer on the team means nothing: never let it close the whole studio.
    if (a.member && !isMember(d, a.member)) continue
    const start = mins(a.start)
    const end = mins(a.end)
    const timed = Number.isFinite(start) && Number.isFinite(end) && end > start
    out.push({ id: a.id, from: a.from, to, start: timed ? start : null, end: timed ? end : null, member: a.member ?? '', reason: text(a.reason, 120), legacy: false })
  }
  for (const c of rows(d.closures)) if (c.date && DATE.test(c.date)) out.push({ id: c.id, from: c.date, to: c.date, start: null, end: null, member: '', reason: text(c.note, 120), legacy: true })
  return out.sort((a, b) => a.from.localeCompare(b.from))
}
const hits = (a: Absence, member: string, solo: boolean) => solo || !a.member || a.member === member
/** The absence that covers `member` on `date` (between `start` and `end`, or any part of it). */
function absentAt(list: Absence[], member: string, solo: boolean, date: string, start = 0, end = 24 * 60) {
  return list.find((a) => a.from <= date && date <= a.to && hits(a, member, solo) && (a.start === null || (start < a.end! && a.start < end)))
}
/** Whether an absence (or legacy day off) closes `date` for the whole studio. */
const studioClosed = (list: Absence[], date: string) => list.find((a) => !a.member && a.start === null && a.from <= date && date <= a.to)

/* ------------------------------------------------------------------------------------------------
 * Holidays (feriados): Argentina's national ones come with the template; the owner says whether she
 * opens each one, and adds or takes off holidays by hand. A holiday she has not answered is closed.
 * --------------------------------------------------------------------------------------------- */

/**
 * Argentina's national holidays (feriados inamovibles, trasladables and días no laborables con fines
 * turísticos), each `[date, key]`; the key names it in WORDS.holidayNames.
 *
 * 2026: the official list, https://www.argentina.gob.ar/jefatura/feriados-nacionales-2026 (its data
 * file https://www.argentina.gob.ar/sites/default/files/holidays-2026-es.json), checked 2026-12-29.
 * Left out: optional religious días no laborables and holidays of one province or city only.
 * 2027: not published on 29 Dec 2026 (holidays-2027-es.json answers 404), so only the holidays with a
 * fixed date in Ley 27.399 are here. Carnaval, Viernes Santo and the trasladables (17 jun, 17 ago,
 * 12 oct, 20 nov) move by Easter or by decree each year: the owner adds them by hand once published.
 */
export const NATIONAL_HOLIDAYS: readonly (readonly [string, string])[] = [
  ['2026-01-01', 'newYear'],
  ['2026-02-16', 'carnival'],
  ['2026-02-17', 'carnival'],
  ['2026-03-23', 'tourism'],
  ['2026-03-24', 'memory'],
  ['2026-04-02', 'malvinas'],
  ['2026-04-03', 'goodFriday'],
  ['2026-05-01', 'labour'],
  ['2026-05-25', 'mayRevolution'],
  ['2026-06-15', 'guemes'],
  ['2026-06-20', 'belgrano'],
  ['2026-07-09', 'independence'],
  ['2026-07-10', 'tourism'],
  ['2026-08-17', 'sanMartin'],
  ['2026-10-12', 'diversity'],
  ['2026-11-09', 'popeVisit'],
  ['2026-11-23', 'sovereignty'],
  ['2026-12-07', 'tourism'],
  ['2026-12-08', 'immaculate'],
  ['2026-12-25', 'christmas'],
  ['2027-01-01', 'newYear'],
  ['2027-03-24', 'memory'],
  ['2027-04-02', 'malvinas'],
  ['2027-05-01', 'labour'],
  ['2027-05-25', 'mayRevolution'],
  ['2027-06-20', 'belgrano'],
  ['2027-07-09', 'independence'],
  ['2027-12-08', 'immaculate'],
  ['2027-12-25', 'christmas'],
]

export interface Holiday {
  date: string
  /** The national holiday's key in WORDS.holidayNames; '' for one the owner added. */
  key: string
  /** The name the owner wrote, for one she added. */
  name: string
  /** What the owner answered to «¿Abrís?»; null while she has not answered (closed). */
  open: boolean | null
  /** A national holiday the owner took off her list: a normal day. */
  removed: boolean
}
/**
 * The holidays from `from` to `to` (both included), national and the owner's own, in date order.
 * The owner's answers are `holidays` rows under the day («2027-01-01»): `open` yes or no, `removed`
 * for a national one she took off, and a `name` for one she added.
 */
export function holidays(d: Studio, from = '0000-01-01', to = '9999-12-31'): Holiday[] {
  const saved = d.holidays ?? {}
  const answer = (date: string) => (Object.hasOwn(saved, date) && saved[date] && typeof saved[date] === 'object' ? saved[date] : undefined)
  const out = new Map<string, Holiday>()
  for (const [date, key] of NATIONAL_HOLIDAYS) {
    if (date < from || date > to || out.has(date)) continue
    const a = answer(date)
    out.set(date, { date, key, name: '', open: a?.open === 'yes' ? true : a?.open === 'no' ? false : null, removed: a?.removed === 'yes' })
  }
  for (const [date, a] of Object.entries(saved)) {
    if (!isDay(date) || date < from || date > to || out.has(date) || !a || typeof a !== 'object') continue
    const name = text(a.name, 80).replace(HIDDEN, '').trim()
    if (!name || a.removed === 'yes') continue
    out.set(date, { date, key: '', name, open: a.open === 'yes' ? true : a.open === 'no' ? false : null, removed: false })
  }
  return [...out.values()].sort((a, b) => a.date.localeCompare(b.date))
}
/** Whether a holiday closes the studio: on the list and not answered «sí, abro». */
export const holidayClosed = (h: Holiday) => !h.removed && h.open !== true
/** The holiday closures as studio-wide whole-day absences (their reason is the holiday's own name). */
export function holidayAbsences(d: Studio): Absence[] {
  return holidays(d)
    .filter(holidayClosed)
    .map((h) => ({ id: `feriado:${h.date}`, from: h.date, to: h.date, start: null, end: null, member: '', reason: h.name, legacy: false, holiday: h.key || undefined }))
}
/** Absences and closed holidays: everything that keeps the studio or a person from taking turns. */
export const closedTimes = (d: Studio): Absence[] => [...absences(d), ...holidayAbsences(d)]

/* ------------------------------------------------------------------------------------------------
 * Requests and answers: each client keeps their requests in their own row; `busy` (what other
 * clients may read) holds only when they are and with whom, without ids, so others never see
 * names, phones, services or answers
 * --------------------------------------------------------------------------------------------- */

export interface Booking {
  id: string
  date: string
  start: number
  duration: number
  services: { id: string; name: string; price: number; from?: boolean }[]
  /** The person the client asked for, or `any`. */
  member: string
  note?: string
  at?: string
  /** The payment method the client picked (a `payments` row key). */
  pay?: string
  /** The code or gift card the client typed; only the studio can tell whether it is good. */
  coupon?: string
  /** When the client called it off: the request stays in their row, as «Canceló», and frees its time. */
  cancelledAt?: string
}
/** `changed`: the client edited the request after the studio confirmed or declined it. */
/**
 * `withdrawn`: the client cancelled it themselves («Canceló»).
 * `reused`: it carries the id of a turn the studio confirmed and that already happened, asking for
 * something else; it is never answered and holds no time.
 */
export type State = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'changed' | 'withdrawn' | 'reused'
/** What the owner should look at twice: a request the client wrote can say anything. */
export type Flag = 'unknownService' | 'priceDiffers' | 'tooShort' | 'outsideHours' | 'unqualified' | 'coupon'
export interface Turn extends Booking {
  owner: string
  name: string
  phone: string
  state: State
  /**
   * What the turn costs: the studio's own snapshot once confirmed, else its prices now (sale prices,
   * payment method and code), never the one the client wrote.
   */
  total: number
  pricing: Pricing
  flags: Flag[]
  /** Who the studio gave a confirmed turn to ('' when the studio is one diary or not confirmed). */
  assigned: string
  /** The studio's reason, when it declined or cancelled for an absence. */
  reason: string
  /** A confirmed turn: what its code took off and, for a gift card, the card's balance now. */
  couponOff?: number
  cardLeft?: number
}

const MAX_TEXT = 300
const MAX_SERVICES = 8
const text = (v: unknown, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : '')
/**
 * Marks that turn text around or hide (right-to-left overrides, zero-width spaces): «+54 11 \u202e4321»
 * would show the owner another number than the one WhatsApp opens. Emoji joiners stay.
 */
const HIDDEN = /[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g
/** A name or phone a client wrote, without control characters (tabs, returns) that could break a file, nor hidden marks. */
const plain = (v: unknown, max: number) => text(v, max).replace(HIDDEN, '').replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ')
const personOf = (v: unknown) => (typeof v === 'string' && (v === ANY || ID.test(v)) ? v : ANY)

/** A request as the client wrote it, kept only where every field has the expected shape. */
function readBooking(x: unknown): Booking | null {
  if (!x || typeof x !== 'object') return null
  const s = x as Record<string, unknown>
  if (typeof s.id !== 'string' || !ID.test(s.id)) return null
  if (!isDay(s.date)) return null
  if (!Number.isInteger(s.start) || (s.start as number) < 0 || (s.start as number) >= 24 * 60) return null
  if (!Number.isInteger(s.duration) || (s.duration as number) <= 0 || (s.duration as number) > 12 * 60) return null
  const services = (Array.isArray(s.services) ? s.services : []).slice(0, MAX_SERVICES).flatMap((v) => {
    const o = v as Record<string, unknown>
    return o && typeof o.id === 'string' ? [{ id: o.id.slice(0, 80), name: text(o.name, 120), price: Number.isInteger(o.price) ? (o.price as number) : 0, ...(o.from === true ? { from: true } : {}) }] : []
  })
  const coupon = normCode(s.coupon)
  return {
    id: s.id,
    date: s.date,
    start: s.start as number,
    duration: s.duration as number,
    services,
    member: personOf(s.member),
    ...(s.note ? { note: text(s.note).replace(HIDDEN, '') } : {}),
    ...(typeof s.at === 'string' ? { at: s.at.slice(0, 40) } : {}),
    ...(typeof s.pay === 'string' && ID.test(s.pay) ? { pay: s.pay } : {}),
    ...(CODE.test(coupon) ? { coupon } : {}),
    ...(typeof s.cancelledAt === 'string' && s.cancelledAt ? { cancelledAt: s.cancelledAt.slice(0, 40) } : {}),
  }
}

/** A client's requests, each id once (the first one wins), so a repeated id cannot borrow an answer. */
function readList(raw: string | null | undefined): Booking[] {
  try {
    const list = JSON.parse(raw || '[]')
    if (!Array.isArray(list)) return []
    const seen = new Set<string>()
    return (list.map(readBooking).filter(Boolean) as Booking[]).filter((b) => !seen.has(b.id) && !!seen.add(b.id))
  } catch {
    return []
  }
}
export const parseList = readList

/* The times a client's row tells others are taken: no ids, so nothing links them to the request. */
export interface Slot {
  date: string
  start: number
  duration: number
  /** The person it holds: a member id, `any`, or absent (the studio is one diary). */
  member?: string
  /** For `any`: who could do it, so a free person of another kind is not held up. */
  can?: string[]
}
const sameSlot = (a: Slot, b: Slot) => a.date === b.date && a.start === b.start && a.duration === b.duration
function readSlot(x: unknown): Slot | null {
  const s = x as Record<string, unknown>
  if (!s || typeof s !== 'object' || !isDay(s.date)) return null
  if (!Number.isInteger(s.start) || (s.start as number) < 0 || (s.start as number) >= 24 * 60) return null
  if (!Number.isInteger(s.duration) || (s.duration as number) <= 0 || (s.duration as number) > 12 * 60) return null
  const member = typeof s.member === 'string' && (s.member === ANY || ID.test(s.member)) ? s.member : undefined
  const can = Array.isArray(s.can) ? (s.can.filter((v) => typeof v === 'string' && ID.test(v)).slice(0, 10) as string[]) : undefined
  return { date: s.date, start: s.start as number, duration: s.duration as number, ...(member ? { member } : {}), ...(can?.length ? { can } : {}) }
}
export function readSlots(raw: string | null | undefined): Slot[] {
  try {
    const list = JSON.parse(raw || '[]')
    return Array.isArray(list) ? (list.map(readSlot).filter(Boolean) as Slot[]) : []
  } catch {
    return []
  }
}
export const busyOf = (list: Slot[]) =>
  JSON.stringify(list.map(({ date, start, duration, member, can }) => ({ date, start, duration, ...(member ? { member } : {}), ...(can?.length ? { can } : {}) })))
/** The slot a request publishes: its time and its person, never its id or services. */
export function slotOf(d: Studio, b: Booking): Slot {
  if (isSolo(d)) return { date: b.date, start: b.start, duration: b.duration }
  if (b.member !== ANY) return { date: b.date, start: b.start, duration: b.duration, member: b.member }
  return { date: b.date, start: b.start, duration: b.duration, member: ANY, can: staffFor(d, b.services.map((s) => s.id)) }
}

/** A client's row keeps at most this many requests (the newest), cancelled ones included. */
export const MAX_KEPT = 30
/** A client may hold at most this many unanswered requests, and this many minutes of them. */
export const MAX_PENDING = 3
export const MAX_PENDING_MINUTES = 240

/*
 * The studio's answers: `decisions` has one row per client, under that client's own row key, which
 * the store's rules let only that client (and the studio) read. Each answer keeps exactly what the
 * studio said yes or no to; a request that no longer matches it shows as changed.
 */
export interface Decision {
  id: string
  state: 'confirmed' | 'declined' | 'cancelled'
  date: string
  start: number
  duration: number
  services: string
  /** The person the client asked for when the studio answered. */
  asked?: string
  /** The person the studio gave the turn to. */
  member?: string
  /** Why the studio said no, shown to that client only. */
  reason?: string
  /** The studio's own `agenda` row that blocks a confirmed time for everyone. */
  slot?: string
  /** What the studio charged when it confirmed (centavos), with the method and code it took. */
  total?: number
  pay?: string
  coupon?: string
  /** What the code took off this turn (centavos). */
  couponOff?: number
  /** A gift card's balance now (centavos), kept up to date by the studio so the client sees it. */
  cardLeft?: number
  /** The client did not come to a confirmed turn. */
  noShow?: boolean
}
const serviceIds = (b: Booking) => b.services.map((s) => s.id).sort().join(',')
export function readDecisions(d: Studio, owner: string): Decision[] {
  const row = d.decisions && Object.hasOwn(d.decisions, owner) ? d.decisions[owner] : undefined
  try {
    const list = JSON.parse(row?.items || '[]')
    if (!Array.isArray(list)) return []
    return list.flatMap((x): Decision[] => {
      const slot = readSlot(x)
      if (!slot || typeof x.id !== 'string' || !['confirmed', 'declined', 'cancelled'].includes(x.state) || typeof x.services !== 'string') return []
      return [
        {
          id: x.id,
          state: x.state,
          date: slot.date,
          start: slot.start,
          duration: slot.duration,
          services: x.services,
          ...(typeof x.asked === 'string' ? { asked: x.asked } : {}),
          ...(typeof x.member === 'string' ? { member: x.member } : {}),
          ...(typeof x.reason === 'string' ? { reason: x.reason.slice(0, 200) } : {}),
          ...(typeof x.slot === 'string' ? { slot: x.slot } : {}),
          ...(isMoney(x.total) ? { total: x.total } : {}),
          ...(typeof x.pay === 'string' && ID.test(x.pay) ? { pay: x.pay } : {}),
          ...(typeof x.coupon === 'string' && CODE.test(x.coupon) ? { coupon: x.coupon } : {}),
          ...(isMoney(x.couponOff) ? { couponOff: x.couponOff } : {}),
          ...(isMoney(x.cardLeft) ? { cardLeft: x.cardLeft } : {}),
          ...(x.noShow === true ? { noShow: true } : {}),
        },
      ]
    })
  } catch {
    return []
  }
}
export const decisionFor = (b: Booking, state: Decision['state'], opts: { slot?: string; member?: string; reason?: string; price?: Pricing } = {}): Decision => ({
  id: b.id,
  state,
  date: b.date,
  start: b.start,
  duration: b.duration,
  services: serviceIds(b),
  asked: b.member,
  ...(opts.member ? { member: opts.member } : {}),
  ...(opts.reason ? { reason: opts.reason.slice(0, 200) } : {}),
  ...(opts.slot ? { slot: opts.slot } : {}),
  ...(opts.price ? { total: opts.price.total, ...(opts.price.pay ? { pay: opts.price.pay.id } : {}), ...(opts.price.coupon ? { coupon: opts.price.coupon.code, couponOff: opts.price.coupon.discount } : {}) } : {}),
})

/** Whether two copies of a request ask for the same thing: time, services and person. */
export const sameRequest = (a: Booking, b: Booking) => sameSlot(a, b) && serviceIds(a) === serviceIds(b) && a.member === b.member

/** Whether an answer is for exactly this request: same time, services and asked person. */
const answers = (x: Decision, b: Booking) => sameSlot(x, b) && x.services === serviceIds(b) && (x.asked ?? ANY) === b.member
/** A confirmed answer whose turn already happened: final, never replaced. */
const isPastConfirmed = (x: Decision, now = new Date()) => x.state === 'confirmed' && fromKey(x.date, x.start) <= now

function stateOf(decisions: Decision[], b: Booking, now = new Date()): State {
  // The client's own word that they are not coming wins over any answer: the time is free again.
  if (b.cancelledAt) return 'withdrawn'
  const answer = decisions.find((x) => x.id === b.id)
  if (!answer) return 'pending'
  if (answers(answer, b)) return answer.state
  return isPastConfirmed(answer, now) ? 'reused' : 'changed'
}
export const isLive = (s: State) => s === 'pending' || s === 'confirmed' || s === 'changed'
export const isOpen = (s: State) => s === 'pending' || s === 'changed'
/** Whether a turn has not started yet: an unanswered request whose time passed can no longer be answered. */
export const isAhead = (t: { date: string; start: number }, now = new Date()) => fromKey(t.date, t.start) > now

/** Whether someone who could do the turn works then and is not away (the studio's hours when it is one diary). */
function inHours(d: Studio, b: Booking) {
  const solo = isSolo(d)
  const people = solo ? [''] : b.member !== ANY ? [b.member] : staffFor(d, b.services.map((s) => s.id))
  const away = closedTimes(d)
  return people.some((m) => rangesFor(d, m, b.date).some(([a, z]) => a <= b.start && b.start + b.duration <= z) && !absentAt(away, m, solo, b.date, b.start, b.start + b.duration))
}

/** What the studio should check: services it does not offer, prices or lengths that differ, times it is closed, a person who does not do it. */
function check(d: Studio, b: Booking, uses?: (code: string) => CouponUse[]): { total: number; pricing: Pricing; flags: Flag[]; services: Booking['services'] } {
  const flags = new Set<Flag>()
  let minutes = 0
  const services: Booking['services'] = []
  for (const s of b.services) {
    const listed = d.services && Object.hasOwn(d.services, s.id) ? d.services[s.id] : undefined
    if (!listed) {
      flags.add('unknownService')
      services.push(s)
      continue
    }
    const price = priceOn(d, s.id, b.date).price
    services.push({ id: s.id, name: listed.name ?? s.name, price })
    minutes += listed.duration ?? 0
    if (price !== s.price) flags.add('priceDiffers')
  }
  if (!b.services.length) flags.add('unknownService')
  if (b.duration < minutes) flags.add('tooShort')
  if (!isSolo(d)) {
    const able = staffFor(d, b.services.map((s) => s.id))
    if (b.member === ANY ? !able.length : !isMember(d, b.member) || !able.includes(b.member)) flags.add('unqualified')
  }
  if (!inHours(d, b)) flags.add('outsideHours')
  const pricing = pricingOf(d, b, uses)
  if (pricing.couponProblem) flags.add('coupon')
  return { total: pricing.total, pricing, flags: [...flags], services }
}

/** Every request the store lets this viewer read: the owner reads them all, a client only their own. */
export function turns(d: Studio, now = new Date()): Turn[] {
  const solo = isSolo(d)
  // Code uses come from the studio's own answers, read once and only when some request has a code.
  let used: CouponUse[] | null = null
  const usesOf = (owner: string, id: string) => (code: string) => otherUses((used ??= couponUseList(d, now)), code, owner, id)
  return rows(d.requests)
    .flatMap((r) => {
      const decisions = readDecisions(d, r.id)
      return readList(r.list).map((b) => {
        const state = stateOf(decisions, b)
        const answer = decisions.find((x) => x.id === b.id)
        const assigned = state === 'confirmed' && !solo && isMember(d, answer?.member) ? answer!.member! : ''
        const checked = check(d, b, usesOf(r.id, b.id))
        // A confirmed turn costs what the studio confirmed, whatever the client's row says now.
        const kept = state === 'confirmed' && answer?.total !== undefined
        const total = kept ? answer!.total! : checked.total
        const taken = kept ? { pay: answer!.pay, coupon: answer!.coupon, couponOff: answer!.couponOff, cardLeft: answer!.cardLeft } : {}
        return { ...b, owner: r.id, name: plain(r.name, 100), phone: plain(r.phone, 40), state, assigned, reason: state === 'declined' || state === 'cancelled' ? answer?.reason ?? '' : '', ...checked, total, ...taken }
      })
    })
    .sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}
/** A client's list within MAX_KEPT: the oldest requests that no longer hold a turn go first. */
export function keepNewest(d: Studio, owner: string, list: Booking[]): Booking[] {
  const decisions = readDecisions(d, owner)
  const out = [...list]
  for (let i = 0; out.length > MAX_KEPT && i < out.length; ) {
    if (isLive(stateOf(decisions, out[i]))) i++
    else out.splice(i, 1)
  }
  return out
}
/** A client's unanswered requests. */
export const pendingSlots = (d: Studio, owner: string, list: Booking[], now = new Date()) => {
  const decisions = readDecisions(d, owner)
  return list.filter((b) => isOpen(stateOf(decisions, b)) && isAhead(b, now))
}
/** Who a turn is with: the person the studio gave it, else the one the client asked for ('' for anyone). */
export const personOfTurn = (t: Turn) => t.assigned || (t.member !== ANY ? t.member : '')

/** A row's published slots, as far as they count: future, within the booking window, and capped. */
function capped(slots: Slot[], now: Date) {
  const today = dayKey(now)
  const last = plus(today, BOOK_AHEAD_DAYS)
  const out: Slot[] = []
  let minutes = 0
  for (const s of slots) {
    if (s.date < today || s.date > last) continue
    if (out.length >= MAX_PENDING || minutes + s.duration > MAX_PENDING_MINUTES) break
    out.push(s)
    minutes += s.duration
  }
  return out
}

/** Blocked times nothing explains: a client's slot without a matching open request, or an agenda row no confirmation names. */
export interface Orphan extends Slot {
  kind: 'busy' | 'agenda'
  /** The client's row (busy) or the agenda row (agenda). */
  key: string
  name: string
}
export function orphans(d: Studio): Orphan[] {
  const out: Orphan[] = []
  const slots = new Set<string>()
  for (const r of rows(d.requests)) {
    const list = readList(r.list)
    const decisions = readDecisions(d, r.id)
    const open = list.filter((b) => isOpen(stateOf(decisions, b)))
    for (const s of readSlots(r.busy)) if (!open.some((b) => sameSlot(b, s))) out.push({ ...s, kind: 'busy', key: r.id, name: text(r.name, 100) })
    // An agenda row is explained only while the request it confirmed is still there, unchanged, or the
    // client called it off and the studio still has to take note (listed under «Cancelaron su turno»).
    for (const x of decisions) if (x.state === 'confirmed' && x.slot && list.some((b) => b.id === x.id && (b.cancelledAt ? answers(x, b) : stateOf(decisions, b) === 'confirmed'))) slots.add(x.slot)
  }
  for (const a of rows(d.agenda)) {
    const s = readSlot(a)
    if (s && !slots.has(a.id)) out.push({ ...s, kind: 'agenda', key: a.id, name: '' })
  }
  return out.sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}
/** `slots` without the first one at the same time as `slot`. */
export const withoutSlot = (slots: Slot[], slot: Slot) => {
  const i = slots.findIndex((s) => sameSlot(s, slot))
  return i < 0 ? slots : [...slots.slice(0, i), ...slots.slice(i + 1)]
}

export const overlap = (a: Slot, b: Slot) => a.date === b.date && a.start < b.start + b.duration && b.start < a.start + a.duration

/* ------------------------------------------------------------------------------------------------
 * Free times. A time is free when at least one person who does the services works then, is not
 * away, has no turn there (with the studio's break after each one), and has room left that day.
 * Turns come from the studio's own `agenda` (confirmed, it alone writes it) and from what each
 * client's row publishes, at most a few per client, so no one client can fill a diary.
 * --------------------------------------------------------------------------------------------- */

export const DEFAULT_BUFFER = 10
export const DEFAULT_NOTICE = 120
const clampInt = (v: unknown, min: number, max: number, fallback: number) => (Number.isInteger(v) ? Math.max(min, Math.min(max, v as number)) : fallback)
export const settingsOf = (d: Studio) => ({
  /** Minutes kept free after each turn, to clean up and get ready. */
  buffer: clampInt(d.buffer, 0, 120, DEFAULT_BUFFER),
  /** Minutes from now before the first time a client may ask for. */
  notice: clampInt(d.notice, 0, 7 * 24 * 60, DEFAULT_NOTICE),
  /** Turns per person per day; 0 for no limit. */
  maxPerDay: clampInt(d.maxPerDay, 0, 50, 0),
})

interface Load {
  start: number
  end: number
  /** A turn the studio confirmed (its own `agenda`), the only kind that counts toward the daily limit. */
  confirmed: boolean
}
interface Ctx {
  d: Studio
  now: Date
  solo: boolean
  ids: string[]
  away: Absence[]
  set: ReturnType<typeof settingsOf>
  /** Clients' unanswered requests count too (clients asking); the studio confirming looks at its agenda only. */
  pending: boolean
  /** Applies the minimum notice (clients asking). */
  notice: boolean
  skipAgenda?: string
  days: Map<string, Map<string, Load[]>>
}
function context(d: Studio, now: Date, opts: { pending: boolean; notice: boolean; skipAgenda?: string }): Ctx {
  const solo = isSolo(d)
  return { d, now, solo, ids: solo ? [''] : teamOf(d).map((m) => m.id), away: closedTimes(d), set: settingsOf(d), days: new Map(), ...opts }
}

/** Each person's turns on `date`: fixed ones where they are, then «anyone» ones on the first of their people free then. */
function loadOn(ctx: Ctx, date: string): Map<string, Load[]> {
  const cached = ctx.days.get(date)
  if (cached) return cached
  const { d, solo, ids, set } = ctx
  const confirmed = rows(d.agenda).flatMap((a) => (a.id === ctx.skipAgenda ? [] : ([readSlot(a)].filter(Boolean) as Slot[])))
  // What clients publish counts only where it could be a real request: at least the shortest service, within someone's hours.
  const lengths = rows(d.services).filter((x) => x.active === 'yes' && (x.duration ?? 0) >= 15).map((x) => x.duration!)
  const shortest = lengths.length ? Math.max(15, Math.min(...lengths)) : 15
  const works = (id: string, x: Slot) => rangesFor(d, id, date).some(([a, z]) => a <= x.start && x.start + x.duration <= z)
  const pending = ctx.pending ? rows(d.requests).flatMap((r) => capped(readSlots(r.busy), ctx.now)).filter((x) => x.duration >= shortest) : []
  const load = new Map(ids.map((id) => [id, [] as Load[]]))
  const put = (id: string, x: Slot, isConfirmed: boolean) => load.get(id)!.push({ start: x.start, end: x.start + x.duration + set.buffer, confirmed: isConfirmed })
  const anyone: { slot: Slot; confirmed: boolean }[] = []
  for (const [list, isConfirmed] of [[confirmed, true], [pending, false]] as const) {
    for (const x of list) {
      if (x.date !== date) continue
      if (solo) {
        if (isConfirmed || works('', x)) put('', x, isConfirmed)
      } else if (x.member && x.member !== ANY && load.has(x.member)) {
        if (isConfirmed || works(x.member, x)) put(x.member, x, isConfirmed)
      } else anyone.push({ slot: x, confirmed: isConfirmed })
    }
  }
  for (const { slot: x, confirmed: isConfirmed } of anyone.sort((a, b) => a.slot.start - b.slot.start)) {
    const people = x.can?.filter((id) => load.has(id)) ?? []
    const pool = (people.length ? people : ids).filter((id) => isConfirmed || works(id, x))
    if (!pool.length) continue
    const end = x.start + x.duration + set.buffer
    put(pool.find((id) => !load.get(id)!.some((l) => x.start < l.end && l.start < end)) ?? pool[0], x, isConfirmed)
  }
  ctx.days.set(date, load)
  return load
}

function isFree(ctx: Ctx, member: string, date: string, start: number, duration: number) {
  if (!rangesFor(ctx.d, member, date).some(([a, z]) => a <= start && start + duration <= z)) return false
  if (absentAt(ctx.away, member, ctx.solo, date, start, start + duration)) return false
  const load = loadOn(ctx, date).get(member) ?? []
  if (ctx.set.maxPerDay && load.filter((l) => l.confirmed).length >= ctx.set.maxPerDay) return false
  const end = start + duration + ctx.set.buffer
  return !load.some((l) => start < l.end && l.start < end)
}

export interface Free {
  start: number
  /** Who is free then ('' when the studio is one diary). */
  members: string[]
}
/** The people a client may be booked with: the one they chose when they do the services, else all who do. */
function candidates(d: Studio, serviceIds: string[], choice: string) {
  const able = staffFor(d, serviceIds)
  if (isSolo(d) || choice === ANY) return able
  return able.includes(choice) ? [choice] : []
}
function scan(ctx: Ctx, date: string, serviceIds: string[], duration: number, choice: string) {
  const today = dayKey(ctx.now)
  const free: Free[] = []
  let total = 0
  if (duration < 15 || date < today || date > plus(today, BOOK_AHEAD_DAYS)) return { free, total }
  const people = candidates(ctx.d, serviceIds, choice)
  const starts = new Set<number>()
  for (const m of people) for (const [a, z] of rangesFor(ctx.d, m, date)) for (let t = a; t + duration <= z; t += STEP) starts.add(t)
  const earliest = ctx.now.getTime() + (ctx.notice ? ctx.set.notice * 60000 : 0)
  for (const t of [...starts].sort((a, b) => a - b)) {
    total++
    if (fromKey(date, t).getTime() < earliest) continue
    const members = people.filter((m) => isFree(ctx, m, date, t, duration))
    if (members.length) free.push({ start: t, members })
  }
  return { free, total }
}

/** The start times a client may ask for, `duration` minutes of these services with `choice` (a member or `any`). */
export function freeSlots(d: Studio, date: string, serviceIds: string[], duration: number, choice = ANY, now = new Date()): Free[] {
  return scan(context(d, now, { pending: true, notice: true }), date, serviceIds, duration, choice).free
}
export const freeTimes = (d: Studio, date: string, serviceIds: string[], duration: number, choice = ANY, now = new Date()) =>
  freeSlots(d, date, serviceIds, duration, choice, now).map((f) => f.start)

export type Hint = { kind: 'many' | 'few' | 'full' | 'open' | 'out' } | { kind: 'closed'; reason: string; holiday?: string }
/** How much room a day has for these services, or why it is closed. */
export function dayHints(d: Studio, dates: string[], serviceIds: string[], duration: number, choice = ANY, now = new Date()): Hint[] {
  const ctx = context(d, now, { pending: true, notice: true })
  const today = dayKey(now)
  const people = serviceIds.length ? candidates(d, serviceIds, choice) : ctx.ids
  return dates.map((date): Hint => {
    if (date < today || date > plus(today, BOOK_AHEAD_DAYS)) return { kind: 'out' }
    const shut = studioClosed(ctx.away, date)
    if (shut) return { kind: 'closed', reason: shut.reason, ...(shut.holiday ? { holiday: shut.holiday } : {}) }
    // Nobody does all of these together: the page says so; the days stay neutral.
    if (!people.length) return { kind: 'open' }
    const working = people.filter((m) => rangesFor(d, m, date).length && !absentAt(ctx.away, m, ctx.solo, date))
    if (!working.length) {
      const away = people.length === 1 ? absentAt(ctx.away, people[0], ctx.solo, date) : undefined
      return { kind: 'closed', reason: away?.reason ?? '' }
    }
    if (!serviceIds.length || duration < 15) return { kind: 'open' }
    const { free, total } = scan(ctx, date, serviceIds, duration, choice)
    return { kind: !free.length ? 'full' : free.length * 2 >= total ? 'many' : 'few' }
  })
}

/** The first time free from `from` on, within the booking window. */
export function firstFree(d: Studio, serviceIds: string[], duration: number, choice = ANY, now = new Date(), from = dayKey(now)) {
  const ctx = context(d, now, { pending: true, notice: true })
  const last = plus(dayKey(now), BOOK_AHEAD_DAYS)
  for (let date = from < dayKey(now) ? dayKey(now) : from; date <= last; date = plus(date, 1)) {
    const hit = scan(ctx, date, serviceIds, duration, choice).free[0]
    if (hit) return { date, ...hit }
  }
  return null
}

/** The person to give a request to: the one asked for when free, else the first who does it and is free. */
export function suggestMember(d: Studio, t: Turn, skipAgenda?: string): string {
  if (isSolo(d)) return ''
  const ctx = context(d, new Date(), { pending: false, notice: false, skipAgenda })
  const able = staffFor(d, t.services.map((s) => s.id))
  const order = t.member !== ANY && able.includes(t.member) ? [t.member, ...able.filter((m) => m !== t.member)] : able
  return order.find((m) => isFree(ctx, m, t.date, t.start, t.duration)) ?? order[0] ?? teamOf(d)[0]?.id ?? ''
}

/**
 * Writes the studio's answer to a turn into `x` (inside an edit): the decision the client reads, the
 * `agenda` row that blocks a confirmed time for the person it is with, and the client's slot freed.
 */
export function applyDecision(x: Studio, t: Turn, state: Decision['state'], opts: { member?: string; reason?: string; errors: { past: string; overlap: string; member: string; gone?: string; reused?: string } }) {
  if (t.state === 'withdrawn') throw new Error(opts.errors.gone ?? opts.errors.member)
  const answers = readDecisions(x, t.owner)
  const before = answers.find((a) => a.id === t.id)
  // A turn that already happened stays as the studio answered it: a new request must bring a new id.
  if (t.state === 'reused') throw new Error(opts.errors.reused ?? opts.errors.past)
  if (before && isPastConfirmed(before)) throw new Error(opts.errors.past)
  const solo = isSolo(x)
  const member = solo ? '' : opts.member ?? ''
  if (state === 'confirmed') {
    if (fromKey(t.date, t.start) <= new Date()) throw new Error(opts.errors.past)
    if (!solo && !isMember(x, member)) throw new Error(opts.errors.member)
    const clash = rows(x.agenda).some((a) => {
      const s = readSlot(a)
      return a.id !== before?.slot && s && overlap(s, t) && (solo || a.member === member || !isMember(x, a.member))
    })
    if (clash) throw new Error(opts.errors.overlap)
  }
  // What the studio charges: its own prices, sale prices, methods and codes, read again now.
  const price = state === 'confirmed' ? pricingOf(x, t, (code) => otherUses(couponUseList(x), code, t.owner, t.id)) : undefined
  if (before?.slot && x.agenda && Object.hasOwn(x.agenda, before.slot)) delete x.agenda[before.slot]
  const slot = state === 'confirmed' ? newId('a') : undefined
  if (slot) x.agenda[slot] = { date: t.date, start: t.start, duration: t.duration, member }
  x.decisions[t.owner] = { items: JSON.stringify([...answers.filter((a) => a.id !== t.id), decisionFor(t, state, { slot, member: state === 'confirmed' ? member : undefined, reason: opts.reason, price })]) }
  // Once answered, the request no longer holds the client's own slot.
  const row = Object.hasOwn(x.requests, t.owner) ? x.requests[t.owner] : undefined
  if (row) row.busy = busyOf(withoutSlot(readSlots(row.busy), t))
  // A gift card this turn took from, or gave back to: every client holding it sees its balance now.
  refreshCards(x, [price?.coupon?.code, before?.coupon])
}

/** A member's live future turns: confirmed with her, or asked for her and not answered yet. */
export function turnsOf(d: Studio, member: string, now = new Date()): Turn[] {
  return turns(d).filter((t) => isLive(t.state) && fromKey(t.date, t.start) > now && (t.assigned === member || (isOpen(t.state) && t.member === member)))
}

/** Moves a confirmed turn to another person: the client's answer and the studio's agenda row both name her. */
export function reassign(x: Studio, t: Turn, member: string, errors: { overlap: string; member: string }) {
  if (!isMember(x, member)) throw new Error(errors.member)
  const answers = readDecisions(x, t.owner)
  const before = answers.find((a) => a.id === t.id && a.state === 'confirmed')
  if (!before) throw new Error(errors.member)
  const clash = rows(x.agenda).some((a) => {
    const s = readSlot(a)
    return a.id !== before.slot && s && overlap(s, t) && a.member === member
  })
  if (clash) throw new Error(errors.overlap)
  if (before.slot && Object.hasOwn(x.agenda, before.slot)) x.agenda[before.slot].member = member
  x.decisions[t.owner] = { items: JSON.stringify(answers.map((a) => (a === before ? { ...a, member } : a))) }
}

/** The live turns an absence falls on: whole studio, or the person the turn is with. */
export function turnsInside(d: Studio, a: Absence, now = new Date()): Turn[] {
  const solo = isSolo(d)
  return turns(d).filter((t) => {
    if (!isLive(t.state) || fromKey(t.date, t.start) <= now) return false
    if (t.date < a.from || t.date > a.to) return false
    if (a.start !== null && !(t.start < a.end! && a.start < t.start + t.duration)) return false
    return solo || !a.member || personOfTurn(t) === a.member
  })
}

/** The studio's own hours on `date`, as `10:00–19:00`, or null when it is closed then. */
export function hoursOn(d: Studio, date: string) {
  if (studioClosed(closedTimes(d), date)) return null
  const today = rangesFor(d, '', date)
  return today.length ? today.map(([a, z]) => `${clock(a)}–${clock(z)}`).join(' · ') : null
}

/* ------------------------------------------------------------------------------------------------
 * Prices: sale prices, payment methods and codes. Everything here is read from the studio's own
 * rows; what a client wrote (a price, a discount) never counts. Clients cannot read the codes, so a
 * code waits for the studio, which checks it and keeps the total it confirmed in its answer.
 * --------------------------------------------------------------------------------------------- */

const MAX_MONEY = 1e10
const isMoney = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < MAX_MONEY
const validDate = isDay

/** A service's price for a turn on `date`: its sale price while the sale lasts (turns up to its last day). */
export function priceOn(d: Studio, serviceId: string, date: string): { price: number; list: number; sale: boolean; until: string } {
  const s = d.services && Object.hasOwn(d.services, serviceId) ? d.services[serviceId] : undefined
  const list = Number.isInteger(s?.price) ? Math.max(0, s!.price!) : 0
  const sale = Number.isInteger(s?.sale) ? s!.sale! : 0
  const on = !!s && sale > 0 && sale < list && validDate(s.saleUntil) && date <= s.saleUntil
  return { price: on ? sale : list, list, sale: on, until: on ? s!.saleUntil! : '' }
}

export interface PayMethod {
  id: string
  name: string
  /** Percent off for paying this way, 0 to 50. */
  percent: number
}
export const payMethods = (d: Studio): PayMethod[] =>
  rows(d.payments)
    .filter((p) => p.name?.trim())
    .map((p) => ({ id: p.id, name: p.name!.trim(), percent: clampInt(p.percent, 0, 50, 0) }))
export const payOf = (d: Studio, id: string | null | undefined) => (id ? payMethods(d).find((p) => p.id === id) : undefined)

/** Codes are letters, numbers and dashes; what a client types is read in capitals and without spaces. */
export const CODE = /^[A-Z0-9-]{3,24}$/
export const normCode = (v: unknown) => (typeof v === 'string' ? v.normalize('NFKC').toUpperCase().replace(/\s+/g, '').slice(0, 24) : '')

export interface Coupon {
  id: string
  code: string
  kind: 'percent' | 'fixed'
  percent: number
  /** Centavos off, for a fixed amount (a gift card). */
  amount: number
  /** The last day of a turn it is good for; '' for no end. */
  until: string
  /** 0 for no limit. */
  maxUses: number
  /** The services it takes off from; none for all. */
  services: string[]
  active: boolean
  note: string
}
export function coupons(d: Studio): Coupon[] {
  const seen = new Set<string>()
  return rows(d.coupons).flatMap((c): Coupon[] => {
    const code = normCode(c.code)
    // The first row with a code wins, so a copy cannot change what a code is worth.
    if (!CODE.test(code) || seen.has(code)) return []
    seen.add(code)
    return [
      {
        id: c.id,
        code,
        kind: c.kind === 'fixed' ? 'fixed' : 'percent',
        percent: clampInt(c.percent, 0, 100, 0),
        amount: Number.isInteger(c.amount) ? Math.max(0, Math.min(MAX_MONEY, c.amount!)) : 0,
        until: validDate(c.until) ? c.until : '',
        maxUses: clampInt(c.maxUses, 0, 10000, 0),
        services: listOf(c.services).filter((id) => d.services && Object.hasOwn(d.services, id)),
        active: c.active !== 'no',
        note: text(c.note, 120),
      },
    ]
  })
}
/** `spent`: a gift card with no balance left (or, used once, already used). */
export type CouponProblem = 'unknown' | 'off' | 'expired' | 'used' | 'spent' | 'services'

/*
 * Gift cards (codes of a fixed amount). The owner picks what happens when a card is worth more than
 * the turn: `keep` (the default) keeps the rest for next time; `once` uses the card on one turn and
 * the rest is lost. A card's balance is never stored where a client can write it: it comes from the
 * studio's own confirmed answers (what each one took off), so it cannot go below zero, a second
 * confirmation sees what the first took, and a turn cancelled, refused or marked «No vino» gives its
 * amount back.
 */
export type GiftMode = 'keep' | 'once'
export const giftModeOf = (d: Studio): GiftMode => (d.giftLeftover === 'once' ? 'once' : 'keep')

/** A gift card's state from its uses: how many, and what is left (0 once used, in `once` mode). */
export function cardBalance(c: Pick<Coupon, 'amount'>, uses: Pick<CouponUse, 'off'>[], mode: GiftMode) {
  // An answer saved before `couponOff` existed counts as the whole card: never more balance than real.
  const spent = uses.reduce((n, u) => n + (u.off ?? c.amount), 0)
  const left = mode === 'once' ? (uses.length ? 0 : c.amount) : Math.max(0, c.amount - spent)
  return { used: uses.length, spent, left }
}

export interface Pricing {
  lines: { id: string; name: string; list: number; price: number; sale: boolean; from: boolean }[]
  /** The services at their price for that day (sale prices included). */
  subtotal: number
  /** What the sale prices take off the list prices. */
  saved: number
  coupon?: { code: string; discount: number }
  /**
   * A gift card: what it was worth before this turn (`before`), what is left after it (`left`) and,
   * used once, what is lost (`lost`).
   */
  card?: { mode: GiftMode; amount: number; before: number; left: number; lost: number }
  /** The code the client typed, when the studio's rows say it does not apply. */
  couponProblem?: CouponProblem
  /** The code typed, when the viewer cannot read the codes (a client): the studio checks it. */
  couponPending?: string
  pay?: PayMethod & { discount: number }
  total: number
  /** Some price is «desde» or to ask, so the total may grow. */
  from: boolean
}
const pesos = (cents: number) => Math.round(cents / 100) * 100

/**
 * What a turn costs, from the studio's rows: each service at its price for that day, then the code
 * (on the services it covers), then the payment method's percent on what is left. `uses` counts a
 * code's other uses; without it (a client's view) the code waits for the studio.
 */
export function pricingOf(d: Studio, b: { date: string; services: { id: string }[]; pay?: string; coupon?: string }, uses?: (code: string) => CouponUse[]): Pricing {
  const lines: Pricing['lines'] = []
  for (const s of b.services) {
    const listed = d.services && Object.hasOwn(d.services, s.id) ? d.services[s.id] : undefined
    if (!listed) continue
    const p = priceOn(d, s.id, b.date)
    lines.push({ id: s.id, name: listed.name ?? '', list: p.list, price: p.price, sale: p.sale, from: listed.from === 'yes' || !p.list })
  }
  const subtotal = lines.reduce((n, l) => n + l.price, 0)
  const out: Pricing = { lines, subtotal, saved: lines.reduce((n, l) => n + l.list - l.price, 0), total: subtotal, from: lines.some((l) => l.from) }
  const code = normCode(b.coupon)
  if (code) {
    if (!uses) out.couponPending = code
    else {
      const c = coupons(d).find((x) => x.code === code)
      const covered = c ? lines.filter((l) => !c.services.length || c.services.includes(l.id)).reduce((n, l) => n + l.price, 0) : 0
      const others = uses(code)
      const mode = giftModeOf(d)
      // A gift card's limit is its balance; «Usos como máximo» is for percent codes.
      const card = c?.kind === 'fixed' ? cardBalance(c, others, mode) : undefined
      const problem: CouponProblem | undefined = !c
        ? 'unknown'
        : !c.active
          ? 'off'
          : c.until && b.date > c.until
            ? 'expired'
            : card
              ? !card.left ? 'spent' : !covered ? 'services' : undefined
              : c.maxUses && others.length >= c.maxUses
                ? 'used'
                : !covered
                  ? 'services'
                  : undefined
      if (problem) out.couponProblem = problem
      else {
        const discount = Math.min(covered, card ? card.left : pesos((covered * c!.percent) / 100))
        if (discount > 0) out.coupon = { code, discount }
        if (card) out.card = { mode, amount: c!.amount, before: card.left, left: mode === 'once' ? 0 : card.left - discount, lost: mode === 'once' ? card.left - discount : 0 }
      }
    }
  }
  const left = subtotal - (out.coupon?.discount ?? 0)
  const pay = payOf(d, b.pay)
  if (pay) out.pay = { ...pay, discount: pesos((left * pay.percent) / 100) }
  out.total = Math.max(0, left - (out.pay?.discount ?? 0))
  return out
}

/* ------------------------------------------------------------------------------------------------
 * The studio's book: every answer it gave, past and ahead. A past turn stays as the studio answered
 * it, whatever the client's row says now; a turn ahead counts only while the request still matches.
 * --------------------------------------------------------------------------------------------- */

export interface Entry {
  owner: string
  id: string
  date: string
  start: number
  duration: number
  serviceIds: string[]
  names: string[]
  member: string
  state: Decision['state'] | 'withdrawn'
  total: number
  pay: string
  coupon: string
  noShow: boolean
  past: boolean
  name: string
  phone: string
  birthday: string
}
const BIRTHDAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const birthdayOf = (v: unknown) => (typeof v === 'string' && BIRTHDAY.test(v) ? v : '')

export function ledger(d: Studio, now = new Date()): Entry[] {
  const out: Entry[] = []
  for (const owner of new Set([...Object.keys(d.decisions ?? {}), ...Object.keys(d.requests ?? {})])) {
    const row = d.requests && Object.hasOwn(d.requests, owner) ? d.requests[owner] : undefined
    const decisions = readDecisions(d, owner)
    const list = readList(row?.list)
    const kept = new Set<string>()
    for (const x of decisions) {
      const past = fromKey(x.date, x.start) <= now
      const b = list.find((a) => a.id === x.id)
      if (!past && (!b || stateOf(decisions, b) !== x.state)) continue
      const serviceIds = x.services.split(',').filter(Boolean)
      const names = serviceIds.map((id) => (d.services && Object.hasOwn(d.services, id) ? d.services[id]?.name ?? '' : '') || b?.services.find((s) => s.id === id)?.name || '')
      const total = x.total ?? serviceIds.reduce((n, id) => n + priceOn(d, id, x.date).price, 0)
      kept.add(x.id)
      out.push({ owner, id: x.id, date: x.date, start: x.start, duration: x.duration, serviceIds, names, member: isMember(d, x.member) ? x.member! : '', state: x.state, total, pay: x.pay ?? '', coupon: x.coupon ?? '', noShow: !!x.noShow, past, name: plain(row?.name, 100), phone: plain(row?.phone, 40), birthday: birthdayOf(row?.birthday) })
    }
    // Requests the client called off, unless a past answer already stands for them.
    for (const b of list) {
      if (!b.cancelledAt || kept.has(b.id)) continue
      const answer = decisions.find((x) => x.id === b.id)
      out.push({ owner, id: b.id, date: b.date, start: b.start, duration: b.duration, serviceIds: b.services.map((s) => s.id), names: b.services.map((s) => (d.services && Object.hasOwn(d.services, s.id) ? d.services[s.id]?.name ?? '' : '') || s.name), member: isMember(d, answer?.member) ? answer!.member! : '', state: 'withdrawn', total: pricingOf(d, b).total, pay: b.pay ?? '', coupon: '', noShow: false, past: fromKey(b.date, b.start) <= now, name: plain(row?.name, 100), phone: plain(row?.phone, 40), birthday: birthdayOf(row?.birthday) })
    }
  }
  return out.sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}
/**
 * A code's uses, from the studio's own answers only: every confirmed turn with that code that did not
 * end in «No vino», whatever the client's row says now. A use comes back only when the studio records a
 * cancellation. The turn being looked at is left out, unless it already happened (a past answer stands).
 */
export interface CouponUse {
  owner: string
  id: string
  code: string
  past: boolean
  /** What it took off (centavos); null for an answer saved before the studio kept it. */
  off: number | null
}
export function couponUseList(d: Studio, now = new Date()): CouponUse[] {
  const out: CouponUse[] = []
  for (const owner of Object.keys(d.decisions ?? {}))
    for (const x of readDecisions(d, owner)) if (x.state === 'confirmed' && x.coupon && !x.noShow) out.push({ owner, id: x.id, code: x.coupon, past: fromKey(x.date, x.start) <= now, off: x.couponOff ?? null })
  return out
}
/** A code's uses but the turn being looked at (unless that one already happened). */
export const otherUses = (list: CouponUse[], code: string, owner?: string, id?: string) =>
  list.filter((u) => u.code === code && (u.past || !(u.owner === owner && u.id === id)))
export const couponUses = (list: CouponUse[], code: string, owner?: string, id?: string) => otherUses(list, code, owner, id).length

/** A gift card's balance now, from the studio's answers (null for a code that is not a gift card). */
export function cardLeft(d: Studio, code: string, list = couponUseList(d)) {
  const c = coupons(d).find((x) => x.code === code)
  return c?.kind === 'fixed' ? cardBalance(c, otherUses(list, code), giftModeOf(d)).left : null
}

/**
 * Writes each gift card's balance now into every confirmed answer that used it, the only rows its
 * clients can read (inside the studio's edit, after a change to what the cards took).
 */
export function refreshCards(x: Studio, codes: (string | undefined)[]) {
  const list = couponUseList(x)
  const left = new Map<string, number>()
  for (const code of new Set(codes.filter(Boolean) as string[])) {
    const n = cardLeft(x, code, list)
    if (n !== null) left.set(code, n)
  }
  if (!left.size) return
  for (const owner of Object.keys(x.decisions ?? {})) {
    const items = readDecisions(x, owner)
    if (!items.some((a) => a.coupon && left.has(a.coupon))) continue
    x.decisions[owner] = {
      items: JSON.stringify(
        items.map((a) => {
          if (!a.coupon || !left.has(a.coupon)) return a
          const { cardLeft: _, ...rest } = a
          return a.state === 'confirmed' && !a.noShow ? { ...rest, cardLeft: left.get(a.coupon)! } : rest
        })
      ),
    }
  }
}


/**
 * The studio takes note that a client called off a confirmed turn: the answer becomes «cancelled»,
 * its agenda row goes and, only now, a code it used is free again.
 */
export function recordWithdrawal(x: Studio, owner: string, id: string, errors: { gone: string; past: string }) {
  const list = readDecisions(x, owner)
  const before = list.find((a) => a.id === id && a.state === 'confirmed')
  const row = x.requests && Object.hasOwn(x.requests, owner) ? x.requests[owner] : undefined
  const b = readList(row?.list).find((c) => c.id === id)
  // Only the very request the studio confirmed, called off before its time.
  if (!before || !b?.cancelledAt || !answers(before, b)) throw new Error(errors.gone)
  if (isPastConfirmed(before)) throw new Error(errors.past)
  if (before.slot && x.agenda && Object.hasOwn(x.agenda, before.slot)) delete x.agenda[before.slot]
  x.decisions[owner] = { items: JSON.stringify(list.map((a) => (a === before ? { ...a, state: 'cancelled' as const, slot: undefined } : a))) }
  refreshCards(x, [before.coupon])
}

/** Confirmed turns ahead that the client called off, as the studio confirmed them (its date and time). */
export function withdrawals(d: Studio, now = new Date()) {
  const out: { owner: string; id: string; date: string; start: number; name: string; names: string[] }[] = []
  for (const r of rows(d.requests)) {
    const list = readList(r.list)
    for (const x of readDecisions(d, r.id)) {
      if (x.state !== 'confirmed' || fromKey(x.date, x.start) <= now) continue
      const b = list.find((c) => c.id === x.id)
      if (!b?.cancelledAt || !answers(x, b)) continue
      const names = x.services.split(',').filter(Boolean).map((id) => (d.services && Object.hasOwn(d.services, id) ? d.services[id]?.name ?? '' : '') || b.services.find((s) => s.id === id)?.name || '')
      out.push({ owner: r.id, id: x.id, date: x.date, start: x.start, name: plain(r.name, 100), names })
    }
  }
  return out.sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}

/** Marks a past confirmed turn as «No vino» (or back). */
export function markNoShow(x: Studio, owner: string, id: string, on: boolean, errors: { gone: string; future: string }) {
  const answers = readDecisions(x, owner)
  const before = answers.find((a) => a.id === id && a.state === 'confirmed')
  if (!before) throw new Error(errors.gone)
  if (fromKey(before.date, before.start) > new Date()) throw new Error(errors.future)
  const next = answers.map((a) => {
    if (a !== before) return a
    const { noShow: _, ...rest } = a
    return on ? { ...rest, noShow: true } : rest
  })
  x.decisions[owner] = { items: JSON.stringify(next) }
  refreshCards(x, [before.coupon])
}

/** One client: their rows (one per device) joined by WhatsApp number. */
export interface Client {
  key: string
  name: string
  phone: string
  birthday: string
  visits: number
  noShows: number
  /** Turns the client cancelled themselves. */
  cancels: number
  /** The last day they came; '' if never. */
  last: string
  /** Their next confirmed turn. */
  next: string
  total: number
}
export function clientBook(d: Studio, now = new Date()): Client[] {
  const book = ledger(d, now)
  const byKey = new Map<string, Client>()
  const keyOf = (owner: string, phone: string) => waNumber(phone) || `row:${owner}`
  const get = (owner: string, name: string, phone: string) => {
    const k = keyOf(owner, phone)
    let c = byKey.get(k)
    if (!c) byKey.set(k, (c = { key: k, name: '', phone: '', birthday: '', visits: 0, noShows: 0, cancels: 0, last: '', next: '', total: 0 }))
    if (name) c.name = name
    if (phone) c.phone = phone
    return c
  }
  for (const r of rows(d.requests)) {
    const c = get(r.id, plain(r.name, 100).trim(), plain(r.phone, 40).trim())
    c.birthday = birthdayOf(r.birthday) || c.birthday
  }
  for (const e of book) {
    if (e.state === 'withdrawn') get(e.owner, e.name.trim(), e.phone.trim()).cancels++
    if (e.state !== 'confirmed') continue
    const c = get(e.owner, e.name.trim(), e.phone.trim())
    if (e.past && e.noShow) c.noShows++
    else if (e.past) {
      c.visits++
      c.total += e.total
      if (e.date > c.last) c.last = e.date
    } else if (!c.next || e.date < c.next) c.next = e.date
  }
  return [...byKey.values()].filter((c) => c.name || c.phone).sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name))
}

/** The numbers for turns from `from` to `to` (both days included). */
export function report(d: Studio, from: string, to: string, now = new Date()) {
  const inside = ledger(d, now).filter((e) => e.date >= from && e.date <= to)
  const done = inside.filter((e) => e.state === 'confirmed' && !e.noShow)
  const revenue = done.reduce((n, e) => n + e.total, 0)
  const add = (m: Map<string, { count: number; total: number }>, k: string, total: number) => {
    const v = m.get(k) ?? { count: 0, total: 0 }
    v.count++
    v.total += total
    m.set(k, v)
  }
  const byService = new Map<string, { count: number; total: number }>()
  const byPerson = new Map<string, { count: number; total: number }>()
  const byPay = new Map<string, { count: number; total: number }>()
  const byClient = new Map<string, { count: number; total: number }>()
  for (const e of done) {
    // A turn's total split among its services, in the share of each one's price that day.
    const prices = e.serviceIds.map((id) => priceOn(d, id, e.date).price)
    const sum = prices.reduce((n, p) => n + p, 0)
    e.names.forEach((name, i) => add(byService, name || '—', sum ? Math.round((e.total * prices[i]) / sum) : Math.round(e.total / e.names.length)))
    add(byPerson, e.member, e.total)
    add(byPay, e.pay, e.total)
    add(byClient, waNumber(e.phone) || e.name || e.owner, e.total)
  }
  const sorted = (m: Map<string, { count: number; total: number }>) => [...m.entries()].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.total - a.total || b.count - a.count)
  const names = new Map(done.map((e) => [waNumber(e.phone) || e.name || e.owner, e.name] as const))
  return {
    entries: inside,
    confirmed: done.length,
    cancelled: inside.filter((e) => e.state === 'cancelled').length,
    withdrawn: inside.filter((e) => e.state === 'withdrawn').length,
    declined: inside.filter((e) => e.state === 'declined').length,
    noShows: inside.filter((e) => e.state === 'confirmed' && e.noShow).length,
    revenue,
    average: done.length ? Math.round(revenue / done.length) : 0,
    byService: sorted(byService),
    byPerson: sorted(byPerson),
    byPay: sorted(byPay),
    top: sorted(byClient)
      .slice(0, 5)
      .map((c) => ({ ...c, name: names.get(c.key) ?? '' })),
  }
}

/**
 * A CSV file: each cell quoted, and one that a spreadsheet would read as a formula (= + - @, tab or
 * return first) starts with an apostrophe, so a name a client typed cannot run anything.
 */
export function csv(table: (string | number)[][], sep = ',') {
  const cell = (v: string | number) => `"${safeCell(v).replace(/"/g, '""')}"`
  return `\uFEFF${table.map((r) => r.map(cell).join(sep)).join('\r\n')}\r\n`
}
/** One cell's text: on one line, without control characters, and never read as a formula. */
export function safeCell(v: string | number) {
  const s = String(v).replace(/[\t\r\n]+/g, ' ').replace(HIDDEN, '').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim()
  return /^[=+\-@]/.test(s) ? `'${s}` : s
}
/** The same table as tab-separated text, for pasting into a spreadsheet. */
export const tsv = (table: (string | number)[][]) => `${table.map((r) => r.map((v) => `"${safeCell(v).replace(/"/g, '""')}"`).join('\t')).join('\n')}\n`

/**
 * The studio's payment link, only when it is a plain https address. The template's sample
 * (example.com) is not a link anyone can pay at: clients never see it.
 */
export function payLinkOf(raw: string | null | undefined) {
  try {
    const u = new URL((raw ?? '').trim())
    const sample = /(^|\.)example\.(com|org|net)$/.test(u.hostname)
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') && !sample ? u.href : ''
  } catch {
    return ''
  }
}

/** The promos on now: from their first day (if any) to their last (if any). */
export const promosOn = (d: Studio, today: string) =>
  rows(d.promos).filter((p) => p.title?.trim() && (!validDate(p.from) || p.from <= today) && (!validDate(p.until) || p.until >= today))

/* ------------------------------------------------------------------------------------------------
 * Links
 * --------------------------------------------------------------------------------------------- */

export const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
/**
 * The number as wa.me wants it: country code first. A number written with `+` or `00` keeps its
 * own code; an Argentine one written locally («11 2345 6789», «011 15 2345-6789») gets 54 9.
 */
export function waNumber(raw: string | null | undefined): string {
  const s = (raw ?? '').trim()
  let d = digits(s)
  if (!d) return ''
  if (s.startsWith('+') || d.startsWith('00')) {
    d = d.replace(/^00/, '')
    // Argentine mobiles need the 9 after 54 on WhatsApp.
    return d.startsWith('54') && !d.startsWith('549') && d.length === 12 ? `549${d.slice(2)}` : d
  }
  if (d.startsWith('549')) return d
  if (d.startsWith('54') && d.length === 12) return `549${d.slice(2)}`
  d = d.replace(/^0/, '')
  // «11 15 2345 6789»: the old 15 mobile prefix after the area code goes away.
  const old = d.match(/^(\d{2,4})15(\d{6,8})$/)
  if (old && old[1].length + old[2].length === 10) d = old[1] + old[2]
  return `549${d}`
}
/** A WhatsApp chat with `number` (any contact when empty) and the message written. */
export const whatsapp = (text: string, number?: string | null) => `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(text)}`
export const instagram = (handle: string | null | undefined) => {
  const h = (handle ?? '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '')
  return h ? { handle: `@${h}`, url: `https://instagram.com/${h}` } : null
}
export const mapsLink = (address: string, area?: string | null) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, area].filter(Boolean).join(', '))}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------------------------------------
 * Optional host hooks: older Kunobi builds may lack them, so the page reads them from the module
 * --------------------------------------------------------------------------------------------- */

type LinkItem = { item: string | null; setItem: (key: string | null) => void; linkTo: (key: string) => string | undefined }
const hostLinkItem = (kunobi as { useLinkItem?: () => LinkItem }).useLinkItem
const hostSavedState = (kunobi as { useSavedState?: <T>(key: string, initial: T) => [T, (v: T | ((p: T) => T)) => void] }).useSavedState

export function useLinkItem(): LinkItem {
  const fallback = React.useState<string | null>(null)
  if (hostLinkItem) return hostLinkItem()
  return { item: fallback[0], setItem: fallback[1], linkTo: () => undefined }
}

/** A value kept on the visitor's device (their half-chosen turn), or kept in memory where the host cannot. */
export function useSaved<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const local = React.useState<T>(initial)
  return hostSavedState ? hostSavedState<T>(key, initial) : local
}

export const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
