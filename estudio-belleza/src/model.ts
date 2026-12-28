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
export const weekdayName = (day: number, locale: string, style: 'long' | 'short' = 'long') =>
  new Date(2024, 0, 7 + day).toLocaleDateString(locale, { weekday: style })

/* ------------------------------------------------------------------------------------------------
 * Money: a `money` field holds centavos
 * --------------------------------------------------------------------------------------------- */

export function money(cents: number | null | undefined, locale: string) {
  const n = Math.round((cents ?? 0) / 100)
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: 'ARS', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n)
  } catch {
    return `$ ${n}`
  }
}

/* ------------------------------------------------------------------------------------------------
 * Turns: each client keeps their requests in their own row; `busy` (what other clients may read)
 * holds only when they are, without ids, so others never see names, phones, services or answers
 * --------------------------------------------------------------------------------------------- */

export interface Booking {
  id: string
  date: string
  start: number
  duration: number
  services: { id: string; name: string; price: number; from?: boolean }[]
  note?: string
  at?: string
}
/** `changed`: the client edited the request after the studio confirmed or declined it. */
export type State = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'changed'
/** What the owner should look at twice: a request the client wrote can say anything. */
export type Flag = 'unknownService' | 'priceDiffers' | 'tooShort' | 'outsideHours'
export interface Turn extends Booking {
  owner: string
  name: string
  phone: string
  state: State
  /** The price of the services as the studio lists them now, never the one the client wrote. */
  total: number
  flags: Flag[]
}

const MAX_TEXT = 300
const MAX_SERVICES = 8
const text = (v: unknown, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : '')

/** A request as the client wrote it, kept only where every field has the expected shape. */
function readBooking(x: unknown): Booking | null {
  if (!x || typeof x !== 'object') return null
  const s = x as Record<string, unknown>
  if (typeof s.id !== 'string' || !/^[\w-]{1,40}$/.test(s.id)) return null
  if (typeof s.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return null
  if (!Number.isInteger(s.start) || (s.start as number) < 0 || (s.start as number) >= 24 * 60) return null
  if (!Number.isInteger(s.duration) || (s.duration as number) <= 0 || (s.duration as number) > 12 * 60) return null
  const services = (Array.isArray(s.services) ? s.services : []).slice(0, MAX_SERVICES).flatMap((v) => {
    const o = v as Record<string, unknown>
    return o && typeof o.id === 'string' ? [{ id: o.id.slice(0, 80), name: text(o.name, 120), price: Number.isInteger(o.price) ? (o.price as number) : 0, ...(o.from === true ? { from: true } : {}) }] : []
  })
  return { id: s.id, date: s.date, start: s.start as number, duration: s.duration as number, services, ...(s.note ? { note: text(s.note) } : {}), ...(typeof s.at === 'string' ? { at: s.at.slice(0, 40) } : {}) }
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
}
const sameSlot = (a: Slot, b: Slot) => a.date === b.date && a.start === b.start && a.duration === b.duration
function readSlot(x: unknown): Slot | null {
  const s = x as Record<string, unknown>
  if (!s || typeof s !== 'object' || typeof s.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return null
  if (!Number.isInteger(s.start) || (s.start as number) < 0 || (s.start as number) >= 24 * 60) return null
  if (!Number.isInteger(s.duration) || (s.duration as number) <= 0 || (s.duration as number) > 12 * 60) return null
  return { date: s.date, start: s.start as number, duration: s.duration as number }
}
export function readSlots(raw: string | null | undefined): Slot[] {
  try {
    const list = JSON.parse(raw || '[]')
    return Array.isArray(list) ? (list.map(readSlot).filter(Boolean) as Slot[]) : []
  } catch {
    return []
  }
}
export const busyOf = (list: Slot[]) => JSON.stringify(list.map(({ date, start, duration }) => ({ date, start, duration })))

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
  /** The studio's own `agenda` row that blocks a confirmed time for everyone. */
  slot?: string
}
const serviceIds = (b: Booking) => b.services.map((s) => s.id).sort().join(',')
export function readDecisions(d: Studio, owner: string): Decision[] {
  const row = d.decisions && Object.hasOwn(d.decisions, owner) ? d.decisions[owner] : undefined
  try {
    const list = JSON.parse(row?.items || '[]')
    if (!Array.isArray(list)) return []
    return list.filter((x) => {
      const slot = readSlot(x)
      return slot && typeof x.id === 'string' && ['confirmed', 'declined', 'cancelled'].includes(x.state) && typeof x.services === 'string'
    })
  } catch {
    return []
  }
}
export const decisionFor = (b: Booking, state: Decision['state'], slot?: string): Decision => ({ id: b.id, state, date: b.date, start: b.start, duration: b.duration, services: serviceIds(b), ...(slot ? { slot } : {}) })

function stateOf(decisions: Decision[], b: Booking): State {
  const answer = decisions.find((x) => x.id === b.id)
  if (!answer) return 'pending'
  return sameSlot(answer, b) && answer.services === serviceIds(b) ? answer.state : 'changed'
}
export const isLive = (s: State) => s === 'pending' || s === 'confirmed' || s === 'changed'
export const isOpen = (s: State) => s === 'pending' || s === 'changed'

/** What the studio should check: services it does not offer, prices or lengths that differ, times it is closed. */
function check(d: Studio, b: Booking): { total: number; flags: Flag[]; services: Booking['services'] } {
  const flags = new Set<Flag>()
  let total = 0
  let minutes = 0
  const services: Booking['services'] = []
  for (const s of b.services) {
    const listed = d.services && Object.hasOwn(d.services, s.id) ? d.services[s.id] : undefined
    if (!listed) {
      flags.add('unknownService')
      services.push(s)
      continue
    }
    services.push({ id: s.id, name: listed.name ?? s.name, price: listed.price ?? 0 })
    total += listed.price ?? 0
    minutes += listed.duration ?? 0
    if ((listed.price ?? 0) !== s.price) flags.add('priceDiffers')
  }
  if (!b.services.length) flags.add('unknownService')
  if (b.duration < minutes) flags.add('tooShort')
  const open = rows(d.hours).some((h) => h.weekday === weekday(b.date) && mins(h.start) <= b.start && b.start + b.duration <= mins(h.end))
  if (!open || rows(d.closures).some((c) => c.date === b.date)) flags.add('outsideHours')
  return { total, flags: [...flags], services }
}

/** Every request the store lets this viewer read: the owner reads them all, a client only their own. */
export function turns(d: Studio): Turn[] {
  return rows(d.requests)
    .flatMap((r) => {
      const decisions = readDecisions(d, r.id)
      return readList(r.list).map((b) => ({ ...b, owner: r.id, name: text(r.name, 100), phone: text(r.phone, 40), state: stateOf(decisions, b), ...check(d, b) }))
    })
    .sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}
/** A client's unanswered requests, as the slots their row publishes. */
export const pendingSlots = (d: Studio, owner: string, list: Booking[]) => {
  const decisions = readDecisions(d, owner)
  return list.filter((b) => isOpen(stateOf(decisions, b)))
}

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

/**
 * When the studio is taken: the times it confirmed (its own `agenda`, which only it writes), plus
 * each client's unanswered requests, at most a few per client, so no one client can fill the diary.
 */
function taken(d: Studio, now: Date): Slot[] {
  const confirmed = rows(d.agenda).map(readSlot).filter(Boolean) as Slot[]
  return [...confirmed, ...rows(d.requests).flatMap((r) => capped(readSlots(r.busy), now))]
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
    // An agenda row is explained only while the request it confirmed is still there, unchanged.
    for (const x of decisions) if (x.state === 'confirmed' && x.slot && list.some((b) => b.id === x.id && stateOf(decisions, b) === 'confirmed')) slots.add(x.slot)
  }
  for (const a of rows(d.agenda)) {
    const s = readSlot(a)
    if (s && !slots.has(a.id)) out.push({ ...s, kind: 'agenda', key: a.id, name: '' })
  }
  return out.sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
}
/** `slots` without the first one equal to `slot`. */
export const withoutSlot = (slots: Slot[], slot: Slot) => {
  const i = slots.findIndex((s) => sameSlot(s, slot))
  return i < 0 ? slots : [...slots.slice(0, i), ...slots.slice(i + 1)]
}

export const overlap = (a: Slot, b: Slot) => a.date === b.date && a.start < b.start + b.duration && b.start < a.start + a.duration

/** The start times free for `duration` minutes on `date`, within the opening hours. */
export function freeTimes(d: Studio, date: string, duration: number, now = new Date()): number[] {
  const today = dayKey(now)
  if (duration < 15 || date < today || date > plus(today, BOOK_AHEAD_DAYS)) return []
  if (rows(d.closures).some((c) => c.date === date)) return []
  const busy = taken(d, now)
  const out = new Set<number>()
  for (const h of rows(d.hours).filter((h) => h.weekday === weekday(date))) {
    const open = mins(h.start)
    const close = mins(h.end)
    if (!Number.isFinite(open) || !Number.isFinite(close)) continue
    for (let t = open; t + duration <= close; t += STEP) {
      if (fromKey(date, t) <= now) continue
      if (!busy.some((b) => overlap({ date, start: t, duration }, b))) out.add(t)
    }
  }
  return [...out].sort((a, b) => a - b)
}

/** Today's opening hours, as `10:00–19:00`, or null when closed today. */
export function hoursOn(d: Studio, date: string) {
  if (rows(d.closures).some((c) => c.date === date)) return null
  const today = rows(d.hours)
    .filter((h) => h.weekday === weekday(date))
    .sort((a, b) => mins(a.start) - mins(b.start))
  return today.length ? today.map((h) => `${h.start}–${h.end}`).join(' · ') : null
}

/* ------------------------------------------------------------------------------------------------
 * Links
 * --------------------------------------------------------------------------------------------- */

export const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
/** A WhatsApp chat with `number` (any contact when empty) and the message written. */
export const whatsapp = (text: string, number?: string | null) => `https://wa.me/${digits(number)}?text=${encodeURIComponent(text)}`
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
