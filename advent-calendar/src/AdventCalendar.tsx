import * as React from 'react'
import { edit, useStore, useStoreStatus } from 'kunobi'
import type { AdventCalendarDoorsStore } from '../types/advent-calendar-doors.store'

export const STORE = 'advent-calendar-doors'

export type Kind = 'message' | 'challenge' | 'joke' | 'song'
export const KINDS: Kind[] = ['message', 'challenge', 'joke', 'song']
const KIND_ICON: Record<Kind, string> = { message: '💌', challenge: '🎯', joke: '😄', song: '🎵' }

/** One surprise hidden behind a door. A door can hold several. */
export interface Fill {
  id: string
  day: number
  kind: Kind
  text: string
  extra: string
  from: string
  to: string
}

type Shape = 'square' | 'arch' | 'round' | 'door'
interface Slot {
  day: number
  shape: Shape
}
interface House {
  id: string
  roof: 'peak' | 'tall' | 'dome' | 'chimney'
  slots: Slot[]
}

/** The village: four houses, six windows each, the days in a playful order. Round windows and front doors span both columns. */
export const VILLAGE: House[] = [
  { id: 'h1', roof: 'chimney', slots: [{ day: 7, shape: 'round' }, { day: 1, shape: 'square' }, { day: 15, shape: 'square' }, { day: 22, shape: 'arch' }, { day: 4, shape: 'arch' }, { day: 12, shape: 'door' }] },
  { id: 'h2', roof: 'tall', slots: [{ day: 18, shape: 'round' }, { day: 3, shape: 'arch' }, { day: 10, shape: 'arch' }, { day: 20, shape: 'square' }, { day: 6, shape: 'square' }, { day: 24, shape: 'door' }] },
  { id: 'h3', roof: 'dome', slots: [{ day: 9, shape: 'arch' }, { day: 16, shape: 'arch' }, { day: 2, shape: 'square' }, { day: 21, shape: 'square' }, { day: 13, shape: 'round' }, { day: 5, shape: 'door' }] },
  { id: 'h4', roof: 'peak', slots: [{ day: 14, shape: 'round' }, { day: 11, shape: 'square' }, { day: 19, shape: 'square' }, { day: 8, shape: 'arch' }, { day: 23, shape: 'arch' }, { day: 17, shape: 'door' }] },
]

const ORNAMENTS = ['⭐', '🔔', '🍪', '🧦', '⛄', '🦌', '🕯️', '🎁', '🍬', '🧤', '🎄', '❄️']
const ornamentOf = (day: number) => (day * 7) % ORNAMENTS.length

const DAY_MS = 86_400_000
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
/** The last door the real date opens: 0 before December, the day in December, all 24 from Christmas Eve to January. */
export function realDay(now: Date): number {
  if (now.getMonth() === 11) return Math.min(now.getDate(), 24)
  if (now.getMonth() === 0) return 24
  return 0
}
export function daysUntil(now: Date, month: number, date: number): number {
  return Math.round((new Date(now.getFullYear(), month, date).getTime() - midnight(now).getTime()) / DAY_MS)
}

/** Consecutive door days opened, ending today (or yesterday while today's is still closed). */
export function streakOf(opened: Set<number>, day: number): number {
  if (day < 1) return 0
  let d = opened.has(day) ? day : day - 1
  let n = 0
  while (d >= 1 && opened.has(d)) {
    n += 1
    d -= 1
  }
  return n
}

export function toFills(data: AdventCalendarDoorsStore | undefined): Fill[] {
  return Object.entries(data?.doors ?? {})
    .map(([id, r]) => ({ id, day: r.day ?? 0, kind: (r.kind ?? 'message') as Kind, text: r.text ?? '', extra: r.extra ?? '', from: r.from ?? '', to: r.to ?? '' }))
    .filter((f) => f.day >= 1 && f.day <= 24 && f.text.trim())
    .sort((a, b) => Number(a.id.startsWith('visitor:')) - Number(b.id.startsWith('visitor:')) || a.id.localeCompare(b.id))
}

/** Per-viewer memory (opened doors, your name). Lives only in this browser; the page works without it. */
function useLocal<T>(key: string, initial: T): [T, (next: T) => void] {
  const [value, setValue] = React.useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  const set = React.useCallback(
    (next: T) => {
      setValue(next)
      try {
        window.localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Private windows and blocked storage: keep it for this visit only.
      }
    },
    [key],
  )
  return [value, set]
}

/** A small sleigh-bell arpeggio, synthesised. Only plays once the viewer turns sound on. */
function useBells(on: boolean) {
  const ctx = React.useRef<AudioContext | null>(null)
  React.useEffect(() => () => void ctx.current?.close(), [])
  return React.useCallback(
    (notes: number[] = [1318.5, 1568, 1975.5, 2637]) => {
      if (!on) return
      try {
        ctx.current = ctx.current ?? new AudioContext()
        const ac = ctx.current
        void ac.resume()
        notes.forEach((freq, i) => {
          const t = ac.currentTime + i * 0.09
          const osc = ac.createOscillator()
          const gain = ac.createGain()
          osc.type = 'sine'
          osc.frequency.value = freq
          gain.gain.setValueAtTime(0.0001, t)
          gain.gain.exponentialRampToValueAtTime(0.12, t + 0.01)
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
          osc.connect(gain).connect(ac.destination)
          osc.start(t)
          osc.stop(t + 1)
        })
      } catch {
        // No audio here: the page stays silent.
      }
    },
    [on],
  )
}

interface Burst {
  id: number
  x: number
  y: number
}

const SNOW = Array.from({ length: 42 }, (_, i) => ({
  left: (i * 37.3) % 100,
  size: 2 + ((i * 13) % 5),
  delay: -((i * 1.7) % 12),
  duration: 9 + ((i * 7) % 9),
  drift: ((i * 29) % 40) - 20,
}))
const STARS = Array.from({ length: 26 }, (_, i) => ({ left: (i * 41.7 + 7) % 100, top: (i * 23.9 + 3) % 46, delay: (i * 0.37) % 3, big: i % 5 === 0 }))
/** The string of lights: two swags across the sky, y in px for a 60px-high strip. */
const sag = (t: number) => 6 + 36 * Math.abs(Math.sin(2 * Math.PI * t))
const GARLAND_PATH = Array.from({ length: 51 }, (_, i) => `${i ? 'L' : 'M'}${i * 2},${sag(i / 50).toFixed(1)}`).join(' ')
const BULBS = Array.from({ length: 22 }, (_, i) => {
  const t = (i + 0.5) / 22
  return { x: t * 100, y: sag(t) + 1 }
})

export function AdventCalendar({ words: w, localize, locale }: { words: Record<string, any>; localize: (d: AdventCalendarDoorsStore) => AdventCalendarDoorsStore; locale: string }) {
  const live = useStore(STORE) as AdventCalendarDoorsStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as { status?: string; canEdit?: boolean; saved?: boolean; actor?: { kind: string; id: string } }
  const ready = (status.status === 'open' || status.status === 'paused' || status.status === 'revoked') && live !== undefined
  const canEdit = status.status === 'open' && !!status.canEdit && live !== undefined
  const actor = status.status === 'open' ? status.actor : undefined
  const isVisitor = actor?.kind === 'visitor'

  const shown = React.useMemo(() => (ready ? localize(live as AdventCalendarDoorsStore) : undefined), [ready, live, localize])
  const fills = React.useMemo(() => toFills(shown), [shown])
  const byDay = React.useMemo(() => {
    const map = new Map<number, Fill[]>()
    for (const f of fills) map.set(f.day, [...(map.get(f.day) ?? []), f])
    return map
  }, [fills])
  const family = (shown?.family ?? '').trim()

  // The date: real, or a clearly labelled preview so the calendar can be tried before December.
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const [preview, setPreview] = React.useState(false)
  const [previewDay, setPreviewDay] = React.useState(9)
  const today = preview ? previewDay : realDay(now)
  const toChristmas = preview ? 25 - previewDay : daysUntil(now, 11, 25)
  const toFirst = daysUntil(now, 11, 1)

  const [openedReal, setOpenedReal] = useLocal<number[]>('advent-calendar:opened', [])
  const [openedPreview, setOpenedPreview] = useLocal<number[]>('advent-calendar:opened-preview', [])
  const openedList = preview ? openedPreview : openedReal
  const opened = React.useMemo(() => new Set(openedList), [openedList])
  const markOpened = (day: number) => (preview ? setOpenedPreview : setOpenedReal)([...new Set([...openedList, day])])
  const [myName, setMyName] = useLocal<string>('advent-calendar:name', '')
  const [sound, setSound] = useLocal<boolean>('advent-calendar:sound', false)
  const bells = useBells(sound)

  const [opening, setOpening] = React.useState<number | null>(null)
  const [shake, setShake] = React.useState<number | null>(null)
  const [sheet, setSheet] = React.useState<{ day: number; fresh: boolean } | null>(null)
  const [form, setForm] = React.useState<null | { day: number; kind: Kind; text: string; extra: string; to: string; from: string; id: string }>(null)
  const [toast, setToast] = React.useState<string | null>(null)
  const [bursts, setBursts] = React.useState<Burst[]>([])
  const [renaming, setRenaming] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [refused, setRefused] = React.useState(false)

  React.useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const cap = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)
  const dateOf = (day: number) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date(2026, 11, day))

  const burst = (el: Element | null) => {
    const r = el?.getBoundingClientRect()
    const id = Date.now() + Math.random()
    setBursts((list) => [...list, { id, x: r ? r.left + r.width / 2 : window.innerWidth / 2, y: r ? r.top + r.height / 2 : window.innerHeight / 2 }])
    window.setTimeout(() => setBursts((list) => list.filter((b) => b.id !== id)), 1500)
  }

  const press = (day: number, el: HTMLElement) => {
    if (opening !== null) return
    if (day > today) {
      setShake(day)
      window.setTimeout(() => setShake(null), 520)
      const sleeps = preview ? day - previewDay : daysUntil(now, 11, day)
      setToast(`${w.locked({ day, date: dateOf(day) })} ${w.sleeps({ count: Math.max(1, sleeps) })}`)
      return
    }
    if (opened.has(day)) {
      setSheet({ day, fresh: false })
      return
    }
    setOpening(day)
    bells()
    window.setTimeout(() => {
      markOpened(day)
      setOpening(null)
      burst(el)
      setSheet({ day, fresh: true })
    }, 720)
  }

  const send = async (change: (d: AdventCalendarDoorsStore) => void) => {
    setBusy(true)
    try {
      const r: any = await edit(STORE, change as any)
      const ok = !r?.status || ['applied', 'unchanged', 'duplicate'].includes(r.status)
      setRefused(!ok)
      return ok
    } catch {
      setRefused(true)
      return false
    } finally {
      setBusy(false)
    }
  }

  const mine = isVisitor && actor ? fills.find((f) => f.id === actor.id) : undefined
  const emptyDays = Array.from({ length: 24 }, (_, i) => i + 1).filter((d) => !byDay.has(d))

  const startFill = (day?: number) => {
    setSheet(null)
    setRefused(false)
    const firstEmpty = emptyDays.find((d) => d >= Math.max(1, today)) ?? emptyDays[0] ?? 24
    if (mine) setForm({ ...mine, day: day ?? mine.day })
    else setForm({ day: day ?? firstEmpty, kind: 'message', text: '', extra: '', to: '', from: myName, id: '' })
  }

  const submitFill = async () => {
    if (!form || !form.text.trim() || !form.from.trim()) return
    const id = isVisitor && actor ? actor.id : form.id || `f${Date.now().toString(36)}`
    const row = { day: form.day, kind: form.kind, text: form.text.trim(), extra: form.kind === 'joke' || form.kind === 'song' ? form.extra.trim() : '', from: form.from.trim(), to: form.to.trim() }
    setMyName(form.from.trim())
    const ok = await send((d) => {
      d.doors = d.doors ?? {}
      d.doors[id] = row
    })
    if (ok) {
      const day = form.day
      setForm(null)
      bells([1568, 2093, 2637])
      burst(document.querySelector(`[data-day="${day}"]`))
      setToast(w.saved({ day, date: dateOf(day) }))
    }
  }

  const removeFill = async (id: string) => {
    const ok = await send((d) => {
      delete d.doors[id]
    })
    if (ok) setSheet(null)
  }

  const saveFamily = async () => {
    if (renaming === null) return
    const name = renaming.trim()
    if (name && (await send((d) => void (d.family = name)))) setRenaming(null)
  }

  React.useEffect(() => {
    if (!sheet && !form) return undefined
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheet(null)
        setForm(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, form])

  const openedCount = Array.from(opened).filter((d) => d <= today).length
  const streak = streakOf(opened, today)
  const openedToday = today >= 1 && opened.has(today)
  const canRemove = (f: Fill) => canEdit && (!isVisitor || f.id === actor?.id)

  const stateOf = (day: number) => (opening === day ? 'opening' : opened.has(day) && day <= today ? 'opened' : day > today ? 'locked' : day === today ? 'today' : 'ready')

  const sheetFills = sheet ? byDay.get(sheet.day) ?? [] : []

  return (
    <div className="adv">
      <style>{CSS}</style>
      <section className="scene" aria-label={w.sceneLabel}>
        <div className="sky" aria-hidden="true">
          {STARS.map((s, i) => (
            <i key={i} className={s.big ? 'star big' : 'star'} style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s` }} />
          ))}
          <div className="moon" />
        </div>
        <svg className="garland" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path d={GARLAND_PATH} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="bulbs" aria-hidden="true">
          {BULBS.map((b, i) => (
            <i key={i} className={`bulb b${i % 4}`} style={{ left: `${b.x}%`, top: b.y, animationDelay: `${(i % 5) * 0.4}s` }} />
          ))}
        </div>

        <header className="head">
          <div className="eyebrow">{w.eyebrow}</div>
          {renaming === null ? (
            <h1>
              {family ? w.family({ family }) : w.untitled}
              {canEdit && !isVisitor ? (
                <button className="pen" onClick={() => setRenaming(family)} aria-label={w.rename} title={w.rename}>
                  ✎
                </button>
              ) : null}
            </h1>
          ) : (
            <form
              className="rename"
              onSubmit={(e) => {
                e.preventDefault()
                void saveFamily()
              }}
            >
              <label className="sr" htmlFor="adv-family">
                {w.familyLabel}
              </label>
              <input id="adv-family" autoFocus value={renaming} maxLength={40} onChange={(e) => setRenaming(e.target.value)} placeholder={w.familyPlaceholder} />
              <button className="btn gold" disabled={busy || !renaming.trim()}>
                {w.save}
              </button>
              <button type="button" className="btn ghost" onClick={() => setRenaming(null)}>
                {w.cancel}
              </button>
            </form>
          )}
          <p className="sub">
            {toChristmas > 0 ? w.toChristmas({ count: toChristmas }) : w.christmas}
            {!preview && today === 0 && toFirst > 0 ? <span> · {w.notYet({ count: toFirst })}</span> : null}
          </p>
          <div className="controls">
            <button className={preview ? 'pill on' : 'pill'} onClick={() => setPreview(!preview)} aria-pressed={preview}>
              <span className="switch" aria-hidden="true" />
              {w.preview}
            </button>
            <button
              className={sound ? 'pill on' : 'pill'}
              aria-pressed={sound}
              onClick={() => {
                setSound(!sound)
              }}
            >
              <span aria-hidden="true">{sound ? '🔔' : '🔕'}</span>
              {sound ? w.soundOn : w.soundOff}
            </button>
          </div>
          {preview ? (
            <div className="previewbar" role="status">
              <b>{w.previewOn({ date: dateOf(previewDay) })}</b>
              <input type="range" min={1} max={24} value={previewDay} aria-label={w.previewDay} onChange={(e) => setPreviewDay(Number(e.target.value))} />
              <small>{w.previewHint}</small>
            </div>
          ) : today === 0 ? (
            <button className="tryit" onClick={() => setPreview(true)}>
              {w.tryPreview} →
            </button>
          ) : null}
        </header>

        <div className="village">
          {VILLAGE.map((house) => (
            <div key={house.id} className={`house ${house.id} roof-${house.roof}`}>
              <div className="roof" aria-hidden="true">
                <i className="snowcap" />
                {house.roof === 'chimney' ? (
                  <i className="chimney">
                    <b />
                    <b />
                    <b />
                  </i>
                ) : null}
                {house.roof === 'tall' ? <i className="topstar" /> : null}
                {house.roof === 'dome' ? <i className="wreath" /> : null}
              </div>
              <div className="facade">
                {house.slots.map((slot) => {
                  const state = stateOf(slot.day)
                  const has = byDay.has(slot.day)
                  const first = byDay.get(slot.day)?.[0]
                  return (
                    <button
                      key={slot.day}
                      data-day={slot.day}
                      className={`win ${slot.shape} ${state}${shake === slot.day ? ' shake' : ''}${has ? ' filled' : ''}${slot.day === 24 ? ' eve' : ''}`}
                      onClick={(e) => press(slot.day, e.currentTarget)}
                      aria-label={`${w.door({ day: slot.day })}${state === 'locked' ? `, ${w.locked({ day: slot.day, date: dateOf(slot.day) })}` : state === 'today' ? `, ${w.today}` : ''}`}
                    >
                      <span className="inside" aria-hidden="true">
                        {state === 'opened' ? <span className="treat">{has ? KIND_ICON[first!.kind] : ORNAMENTS[ornamentOf(slot.day)]}</span> : null}
                      </span>
                      <span className="shutter l" aria-hidden="true" />
                      <span className="shutter r" aria-hidden="true" />
                      <span className="num" aria-hidden="true">
                        {slot.day}
                      </span>
                      {state === 'today' ? <span className="tag">{w.today}</span> : null}
                      {has && state !== 'opened' ? <span className="bow" aria-hidden="true" /> : null}
                      {slot.day === 24 ? (
                        <span className="ribbon" aria-hidden="true">
                          🎀
                        </span>
                      ) : null}
                      <span className="sill" aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="ground" aria-hidden="true" />
        <div className="snow" aria-hidden="true">
          {SNOW.map((f, i) => (
            <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDelay: `${f.delay}s`, animationDuration: `${f.duration}s`, ['--drift' as string]: `${f.drift}px` }} />
          ))}
        </div>
        {!ready ? <div className="state">{status.status === 'refused' || status.status === 'closed' ? w.unavailable : w.loading}</div> : null}
      </section>

      <section className="panels">
        <article className="panel streak">
          <h2>{w.streakTitle}</h2>
          <div className="big">
            <span className="flame" aria-hidden="true">
              🕯️
            </span>
            <b>{streak}</b>
            <span>{streak > 0 ? w.streak({ count: streak }) : w.noStreak}</span>
          </div>
          <p className={openedToday ? 'todayline ok' : 'todayline'}>{today === 0 ? cap(w.notYet({ count: Math.max(1, toFirst) })) : openedToday ? `✓ ${w.openedToday}` : w.todayWaiting({ day: today })}</p>
          <div className="dots" aria-label={w.openedCount({ count: openedCount })}>
            {Array.from({ length: 24 }, (_, i) => i + 1).map((d) => (
              <i key={d} className={opened.has(d) && d <= today ? 'on' : d === today ? 'now' : d > today ? 'later' : ''} title={String(d)} />
            ))}
          </div>
          <small>{w.openedCount({ count: openedCount })}</small>
        </article>

        <article className="panel fill">
          <h2>{w.fillTitle}</h2>
          <p>{emptyDays.length ? w.empty({ count: emptyDays.length }) : w.allFilled}</p>
          <div className="chips">
            {emptyDays.map((d) => (
              <button key={d} className="chip" disabled={!canEdit} onClick={() => startFill(d)} aria-label={w.fillDoor({ day: d })}>
                {d}
              </button>
            ))}
          </div>
          {canEdit ? (
            <button id="adv-fill" className="btn red" onClick={() => startFill()}>
              {mine ? w.editMine : w.fillCta}
            </button>
          ) : ready ? (
            <p className="muted">{w.readOnly}</p>
          ) : null}
        </article>

        <article className="panel shelf">
          <h2>{w.shelfTitle}</h2>
          <p className="muted">{w.shelfHint}</p>
          <div className="ornaments">
            {Array.from({ length: 24 }, (_, i) => i + 1).map((d) => (
              <span key={d} className={opened.has(d) && d <= today ? 'orn got' : 'orn'} title={opened.has(d) && d <= today ? w.ornamentNames[ornamentOf(d)] : String(d)}>
                {opened.has(d) && d <= today ? ORNAMENTS[ornamentOf(d)] : ''}
              </span>
            ))}
          </div>
        </article>
      </section>

      <aside className="how">
        <b>{w.how}</b>
        <ul>
          {w.prompts.map((p: string) => (
            <li key={p}>
              <code>{p}</code>
            </li>
          ))}
        </ul>
      </aside>

      {sheet ? (
        <div className="veil" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="adv-sheet-title" onClick={(e) => e.stopPropagation()}>
            <button className="x" onClick={() => setSheet(null)} aria-label={w.close}>
              ×
            </button>
            <div className="sheethead">
              <span className="daynum">{sheet.day}</span>
              <div>
                <small>{dateOf(sheet.day)}</small>
                <h3 id="adv-sheet-title">{w.door({ day: sheet.day })}</h3>
              </div>
            </div>
            {sheet.fresh ? (
              <div className="found">
                <span className="ornament">{ORNAMENTS[ornamentOf(sheet.day)]}</span>
                <div>
                  <b>{w.found({ name: w.ornamentNames[ornamentOf(sheet.day)] })}</b>
                  <small>{w.ornamentAdded}</small>
                </div>
              </div>
            ) : null}
            {sheetFills.length ? (
              <div className="fills">
                {sheetFills.length > 1 ? <p className="muted">{w.surprises({ count: sheetFills.length })}</p> : null}
                {sheetFills.map((f) => (
                  <Surprise key={f.id} fill={f} words={w} onCheer={(el) => {
                    burst(el)
                    bells([2093, 2637, 3136])
                  }} onRemove={canRemove(f) ? () => void removeFill(f.id) : undefined} busy={busy} />
                ))}
              </div>
            ) : (
              <div className="emptydoor">
                <p>
                  <b>{w.emptyDoor}</b>
                </p>
                <p className="muted">{w.emptyDoorHint}</p>
              </div>
            )}
            {canEdit ? (
              <button className="btn ghost wide" onClick={() => startFill(sheet.day)}>
                {mine ? w.editMine : sheetFills.length ? w.addAnother : w.fillThis}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {form ? (
        <div className="veil" onClick={() => setForm(null)}>
          <form
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adv-form-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              void submitFill()
            }}
          >
            <button type="button" className="x" onClick={() => setForm(null)} aria-label={w.close}>
              ×
            </button>
            <h3 id="adv-form-title">{w.formTitle}</h3>
            {isVisitor ? <p className="muted">{w.oneVisitor}</p> : null}
            <label className="lbl">{w.formDay}</label>
            <div className="daypick">
              {Array.from({ length: 24 }, (_, i) => i + 1).map((d) => (
                <button type="button" key={d} className={`${form.day === d ? 'on' : ''}${byDay.has(d) ? ' taken' : ''}`} onClick={() => setForm({ ...form, day: d })} aria-pressed={form.day === d} title={byDay.has(d) ? w.taken : w.emptyMark}>
                  {d}
                </button>
              ))}
            </div>
            <label className="lbl">{w.formKind}</label>
            <div className="kinds">
              {KINDS.map((k) => (
                <button type="button" key={k} className={form.kind === k ? 'on' : ''} onClick={() => setForm({ ...form, kind: k })} aria-pressed={form.kind === k}>
                  <span aria-hidden="true">{KIND_ICON[k]}</span>
                  {w.kinds[k]}
                </button>
              ))}
            </div>
            <label className="lbl" htmlFor="adv-text">
              {w.textLabel[form.kind]}
            </label>
            <textarea id="adv-text" autoFocus rows={3} maxLength={180} value={form.text} placeholder={w.textPlaceholder[form.kind]} onChange={(e) => setForm({ ...form, text: e.target.value })} />
            {form.kind === 'joke' || form.kind === 'song' ? (
              <>
                <label className="lbl" htmlFor="adv-extra">
                  {w.extraLabel[form.kind]}
                </label>
                <input id="adv-extra" maxLength={120} value={form.extra} placeholder={w.extraPlaceholder[form.kind]} onChange={(e) => setForm({ ...form, extra: e.target.value })} />
              </>
            ) : null}
            <div className="two">
              <div>
                <label className="lbl" htmlFor="adv-to">
                  {w.toLabel}
                </label>
                <input id="adv-to" maxLength={40} value={form.to} placeholder={w.toPlaceholder} onChange={(e) => setForm({ ...form, to: e.target.value })} />
              </div>
              <div>
                <label className="lbl" htmlFor="adv-from">
                  {w.fromLabel}
                </label>
                <input id="adv-from" maxLength={40} required value={form.from} placeholder={w.fromPlaceholder} onChange={(e) => setForm({ ...form, from: e.target.value })} />
              </div>
            </div>
            {refused ? <p className="error">{w.refused}</p> : null}
            <button className="btn red wide" disabled={busy || !form.text.trim() || !form.from.trim()}>
              {busy ? w.saving : w.submit({ day: form.day })}
            </button>
          </form>
        </div>
      ) : null}

      <div className="bursts" aria-hidden="true">
        {bursts.map((b) => (
          <div key={b.id} className="burst" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: 18 }, (_, i) => (
              <i key={i} className={`p p${i % 4}`} style={{ ['--a' as string]: `${(i / 18) * 360}deg`, ['--d' as string]: `${60 + ((i * 17) % 50)}px` }} />
            ))}
          </div>
        ))}
      </div>
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

function Surprise({ fill, words: w, onCheer, onRemove, busy }: { fill: Fill; words: Record<string, any>; onCheer: (el: Element) => void; onRemove?: () => void; busy: boolean }) {
  const [revealed, setRevealed] = React.useState(false)
  const [accepted, setAccepted] = React.useState(false)
  return (
    <div className={`surprise k-${fill.kind}`}>
      <span className="kind">
        <span aria-hidden="true">{KIND_ICON[fill.kind]}</span> {w.kinds[fill.kind]}
      </span>
      <p className="text">{fill.kind === 'song' ? `“${fill.text}”` : fill.text}</p>
      {fill.kind === 'joke' && fill.extra ? (
        revealed ? (
          <p className="punch">{fill.extra}</p>
        ) : (
          <button
            className="btn gold"
            onClick={(e) => {
              setRevealed(true)
              onCheer(e.currentTarget)
            }}
          >
            {w.revealPunchline}
          </button>
        )
      ) : null}
      {fill.kind === 'song' ? (
        <p className="songnote">
          <span className="notes" aria-hidden="true">
            <i>♪</i>
            <i>♫</i>
            <i>♪</i>
          </span>
          {fill.extra}
        </p>
      ) : null}
      {fill.kind === 'challenge' ? (
        accepted ? (
          <p className="punch">{w.accepted}</p>
        ) : (
          <button
            className="btn green"
            onClick={(e) => {
              setAccepted(true)
              onCheer(e.currentTarget)
            }}
          >
            {w.accept}
          </button>
        )
      ) : null}
      <p className="byline">
        {w.from({ name: fill.from })} · {fill.to ? w.forWhom({ name: fill.to }) : w.everyone}
        {onRemove ? (
          <button className="link" onClick={onRemove} disabled={busy}>
            {w.remove}
          </button>
        ) : null}
      </p>
    </div>
  )
}

const CSS = `
.adv {
  --xmas-red: hsl(var(--destructive));
  --xmas-green: hsl(var(--success));
  --xmas-gold: hsl(var(--warning));
  --xmas-blue: hsl(var(--info));
  --xmas-plum: hsl(var(--chart-6));
  /* The scene is always a snowy night: "light" is the snow, "ink" the sky, whatever the theme. */
  --xmas-light: hsl(var(--background));
  --xmas-ink: hsl(var(--foreground));
  --xmas-sky-top: color-mix(in oklab, var(--xmas-ink) 86%, var(--xmas-blue));
  --xmas-sky-low: color-mix(in oklab, var(--xmas-ink) 62%, var(--xmas-blue));
  --xmas-snow: var(--xmas-light);
  --xmas-snow-shade: color-mix(in oklab, var(--xmas-light) 82%, var(--xmas-blue));
  --xmas-glow: color-mix(in oklab, var(--xmas-gold) 85%, var(--xmas-light));
  width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; box-sizing: border-box; padding: 12px 16px 48px;
  font-family: Figtree, system-ui, sans-serif; color: hsl(var(--foreground)); container-type: inline-size;
}
:root.dark .adv, .dark .adv { --xmas-light: hsl(var(--foreground)); --xmas-ink: hsl(var(--background)); --xmas-sky-top: color-mix(in oklab, var(--xmas-ink) 80%, var(--xmas-blue)); --xmas-sky-low: color-mix(in oklab, var(--xmas-ink) 58%, var(--xmas-blue)); }
.adv *, .adv *::before, .adv *::after { box-sizing: border-box; }
.adv h1, .adv h2, .adv h3 { font-family: Fraunces, Georgia, serif; letter-spacing: -0.01em; }
.adv button { font: inherit; }
.adv .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.adv .scene { position: relative; overflow: hidden; border-radius: 28px; padding: 0 0 0; isolation: isolate;
  background: radial-gradient(120% 70% at 80% 0%, color-mix(in oklab, var(--xmas-blue) 30%, transparent), transparent 60%), linear-gradient(180deg, var(--xmas-sky-top) 0%, var(--xmas-sky-low) 78%, var(--xmas-snow-shade) 100%);
  box-shadow: 0 24px 60px color-mix(in oklab, var(--xmas-ink) 25%, transparent); }
.adv .sky { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.adv .star { position: absolute; width: 2px; height: 2px; border-radius: 9px; background: var(--xmas-light); opacity: .7; animation: adv-twinkle 3s ease-in-out infinite; }
.adv .star.big { width: 3px; height: 3px; box-shadow: 0 0 8px var(--xmas-light); }
.adv .moon { position: absolute; right: 7%; top: 30px; width: clamp(44px, 7cqi, 78px); aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, var(--xmas-light), color-mix(in oklab, var(--xmas-light) 80%, var(--xmas-gold)));
  box-shadow: 0 0 40px 8px color-mix(in oklab, var(--xmas-light) 35%, transparent), 0 0 120px 30px color-mix(in oklab, var(--xmas-light) 12%, transparent); }
.adv .garland { position: absolute; left: 0; right: 0; top: 0; width: 100%; height: 60px; overflow: visible; z-index: 1; pointer-events: none; }
.adv .garland path { fill: none; stroke: color-mix(in oklab, var(--xmas-green) 55%, var(--xmas-ink)); stroke-width: 3; }
.adv .bulbs { position: absolute; left: 0; right: 0; top: 0; height: 60px; z-index: 1; pointer-events: none; }
.adv .bulb { position: absolute; width: 9px; height: 13px; margin-left: -4.5px; border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%; animation: adv-bulb 2.4s ease-in-out infinite; }
.adv .bulb::before { content: ''; position: absolute; left: 2px; top: -3px; width: 5px; height: 4px; border-radius: 1px; background: color-mix(in oklab, var(--xmas-green) 40%, var(--xmas-ink)); }
.adv .bulb.b0 { background: var(--xmas-red); color: var(--xmas-red); } .adv .bulb.b1 { background: var(--xmas-gold); color: var(--xmas-gold); } .adv .bulb.b2 { background: var(--xmas-green); color: var(--xmas-green); } .adv .bulb.b3 { background: var(--xmas-blue); color: var(--xmas-blue); }

.adv .head { position: relative; z-index: 3; padding: 54px 28px 8px; color: var(--xmas-light); text-align: center; }
.adv .eyebrow { font: 700 12px Figtree, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: var(--xmas-glow); }
.adv .head h1 { margin: 6px 0 2px; font-size: clamp(30px, 5.4cqi, 58px); font-weight: 600; line-height: 1.05; text-shadow: 0 2px 24px color-mix(in oklab, var(--xmas-gold) 35%, transparent); }
.adv .pen { all: unset; cursor: pointer; margin-left: 10px; font: 400 .5em Figtree, sans-serif; opacity: .6; vertical-align: middle; padding: 4px 8px; border-radius: 99px; }
.adv .pen:hover, .adv .pen:focus-visible { opacity: 1; background: color-mix(in oklab, var(--xmas-light) 14%, transparent); }
.adv .rename { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 10px 0; }
.adv .rename input { min-width: 0; width: min(320px, 100%); }
.adv .sub { margin: 6px 0 0; font-size: 16px; color: color-mix(in oklab, var(--xmas-light) 82%, transparent); }
.adv .controls { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 14px; }
.adv .pill { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 99px; font: 600 13px Figtree, sans-serif;
  color: var(--xmas-light); background: color-mix(in oklab, var(--xmas-light) 12%, transparent); border: 1px solid color-mix(in oklab, var(--xmas-light) 22%, transparent); }
.adv .pill:hover { background: color-mix(in oklab, var(--xmas-light) 20%, transparent); }
.adv .pill.on { background: var(--xmas-glow); color: var(--xmas-ink); border-color: transparent; }
.adv .pill:focus-visible, .adv .win:focus-visible, .adv .btn:focus-visible, .adv .chip:focus-visible { outline: 3px solid var(--xmas-glow); outline-offset: 3px; }
.adv .switch { width: 26px; height: 15px; border-radius: 99px; background: color-mix(in oklab, var(--xmas-light) 30%, transparent); position: relative; transition: background .2s; }
.adv .switch::after { content: ''; position: absolute; left: 2px; top: 2px; width: 11px; height: 11px; border-radius: 50%; background: var(--xmas-light); transition: transform .2s; }
.adv .pill.on .switch { background: var(--xmas-ink); }
.adv .pill.on .switch::after { transform: translateX(11px); background: var(--xmas-glow); }
.adv .previewbar { margin: 12px auto 0; max-width: 460px; display: grid; gap: 6px; padding: 10px 16px; border-radius: 16px; font-size: 14px;
  background: color-mix(in oklab, var(--xmas-gold) 20%, transparent); border: 1px dashed var(--xmas-glow); }
.adv .previewbar input { width: 100%; accent-color: var(--xmas-gold); }
.adv .previewbar small { color: color-mix(in oklab, var(--xmas-light) 70%, transparent); }
.adv .tryit { all: unset; cursor: pointer; margin-top: 12px; display: inline-block; font: 600 14px Figtree, sans-serif; color: var(--xmas-glow); border-bottom: 1px dashed var(--xmas-glow); }

.adv .village { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: end; gap: 0 clamp(10px, 2.4cqi, 30px); padding: 26px clamp(14px, 4cqi, 56px) 0; }
.adv .house { position: relative; container-type: inline-size; display: flex; flex-direction: column; }
.adv .h1 { --wall: color-mix(in oklab, var(--xmas-red) 72%, var(--xmas-ink)); --roofc: color-mix(in oklab, var(--xmas-red) 40%, var(--xmas-ink)); }
.adv .h2 { --wall: color-mix(in oklab, var(--xmas-green) 58%, var(--xmas-ink)); --roofc: color-mix(in oklab, var(--xmas-green) 34%, var(--xmas-ink)); }
.adv .h3 { --wall: color-mix(in oklab, var(--xmas-gold) 62%, var(--xmas-ink)); --roofc: color-mix(in oklab, var(--xmas-red) 46%, var(--xmas-ink)); }
.adv .h4 { --wall: color-mix(in oklab, var(--xmas-plum) 50%, var(--xmas-ink)); --roofc: color-mix(in oklab, var(--xmas-blue) 36%, var(--xmas-ink)); }
.adv .roof { position: relative; margin: 0 -9%; height: 30cqi; }
.adv .roof::before { content: ''; position: absolute; inset: 0; background: var(--roofc); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
.adv .roof-tall .roof { height: 52cqi; }
.adv .roof-dome .roof { height: 34cqi; margin: 0 -2%; }
.adv .roof-dome .roof::before { clip-path: none; border-radius: 50% 50% 0 0 / 100% 100% 0 0; }
.adv .snowcap { position: absolute; inset: 0; background: var(--xmas-snow); clip-path: polygon(50% 0, 74% 44%, 68% 52%, 61% 46%, 54% 57%, 46% 47%, 38% 56%, 31% 46%, 26% 44%); filter: drop-shadow(0 2px 0 var(--xmas-snow-shade)); }
.adv .roof-dome .snowcap { clip-path: none; border-radius: 50% 50% 0 0 / 100% 100% 0 0; inset: 0 6% 52% 6%; height: auto; }
.adv .chimney { position: absolute; right: 18%; top: 10%; width: 13%; height: 46%; background: color-mix(in oklab, var(--xmas-red) 50%, var(--xmas-ink)); border-top: 5px solid var(--xmas-snow); z-index: -1; }
.adv .chimney b { position: absolute; left: 20%; bottom: 105%; width: 12px; height: 12px; border-radius: 50%; background: color-mix(in oklab, var(--xmas-light) 40%, transparent); animation: adv-smoke 4s ease-out infinite; }
.adv .chimney b:nth-child(2) { animation-delay: 1.3s; } .adv .chimney b:nth-child(3) { animation-delay: 2.6s; }
.adv .topstar { position: absolute; left: 50%; top: -14px; width: 26px; height: 26px; transform: translateX(-50%); background: var(--xmas-gold); clip-path: polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%); filter: drop-shadow(0 0 10px var(--xmas-gold)); animation: adv-glow 2.6s ease-in-out infinite; }
.adv .wreath { position: absolute; left: 50%; bottom: 14%; width: 22%; aspect-ratio: 1; transform: translateX(-50%); border-radius: 50%; border: 5px dotted var(--xmas-green); box-shadow: inset 0 0 0 3px color-mix(in oklab, var(--xmas-green) 70%, var(--xmas-ink)); }
.adv .wreath::after { content: ''; position: absolute; left: 50%; bottom: -6px; width: 10px; height: 8px; transform: translateX(-50%); background: var(--xmas-red); border-radius: 3px; }

.adv .facade { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 9cqi 9cqi; padding: 10cqi 10cqi 0; background: var(--wall);
  background-image: repeating-linear-gradient(0deg, transparent 0 22px, color-mix(in oklab, var(--xmas-ink) 10%, transparent) 22px 23px); box-shadow: inset 0 -30px 40px -20px color-mix(in oklab, var(--xmas-ink) 40%, transparent); }

.adv .win { all: unset; cursor: pointer; position: relative; display: block; aspect-ratio: 1; perspective: 400px; border-radius: 8px; -webkit-tap-highlight-color: transparent; }
.adv .win.arch { aspect-ratio: 3 / 4; border-radius: 999px 999px 6px 6px; }
.adv .win.round { grid-column: span 2; justify-self: center; width: 52%; border-radius: 50%; }
.adv .win.door { grid-column: span 2; justify-self: center; width: 56%; aspect-ratio: 3 / 4.2; border-radius: 999px 999px 0 0; margin-top: 2cqi; }
.adv .inside { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; display: grid; place-items: center;
  background: radial-gradient(circle at 50% 60%, var(--xmas-glow), color-mix(in oklab, var(--xmas-gold) 55%, var(--xmas-ink)) 78%);
  box-shadow: inset 0 0 0 3px color-mix(in oklab, var(--xmas-light) 55%, var(--wall)); }
.adv .treat { font-size: 16cqi; filter: drop-shadow(0 3px 4px color-mix(in oklab, var(--xmas-ink) 40%, transparent)); animation: adv-pop .6s cubic-bezier(.2, 1.6, .4, 1) both; }
.adv .win.door .treat { font-size: 20cqi; }
.adv .shutter { position: absolute; top: 0; bottom: 0; width: 50%; backface-visibility: visible; transition: transform .7s cubic-bezier(.3, 1.3, .5, 1);
  background: linear-gradient(180deg, color-mix(in oklab, var(--wall) 55%, var(--xmas-ink)), color-mix(in oklab, var(--wall) 40%, var(--xmas-ink)));
  box-shadow: inset 0 0 0 2px color-mix(in oklab, var(--xmas-light) 40%, var(--wall)), inset 0 0 0 5px color-mix(in oklab, var(--wall) 50%, var(--xmas-ink)), inset 0 0 0 6px color-mix(in oklab, var(--xmas-light) 18%, transparent); }
.adv .shutter.l { left: 0; transform-origin: left center; border-radius: 8px 0 0 8px; }
.adv .shutter.r { right: 0; transform-origin: right center; border-radius: 0 8px 8px 0; }
.adv .win.arch .shutter.l { border-radius: 999px 0 0 6px / 999px 0 0 6px; }
.adv .win.arch .shutter.r { border-radius: 0 999px 6px 0 / 0 999px 6px 0; }
.adv .win.round .shutter.l { border-radius: 999px 0 0 999px; }
.adv .win.round .shutter.r { border-radius: 0 999px 999px 0; }
.adv .win.door .shutter.l { border-radius: 999px 0 0 0 / 999px 0 0 0; }
.adv .win.door .shutter.r { border-radius: 0 999px 0 0 / 0 999px 0 0; }
.adv .win.opening .shutter.l, .adv .win.opened .shutter.l { transform: rotateY(-112deg); }
.adv .win.opening .shutter.r, .adv .win.opened .shutter.r { transform: rotateY(112deg); }
.adv .win.opened .shutter { transition-duration: 0s; opacity: .85; }
.adv .num { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; font: 600 15cqi/1 Fraunces, Georgia, serif; color: var(--xmas-light); text-shadow: 0 2px 6px color-mix(in oklab, var(--xmas-ink) 50%, transparent); transition: opacity .3s, transform .3s; }
.adv .win.door .num { font-size: 19cqi; }
.adv .win.opening .num, .adv .win.opened .num { opacity: 0; transform: scale(.6); }
.adv .win.opened .num { opacity: 0; }
.adv .win.locked .num { opacity: .62; }
.adv .win.locked .shutter { filter: saturate(.7); }
.adv .win.today { animation: adv-beckon 1.8s ease-in-out infinite; border-radius: inherit; }
.adv .win.today .shutter { background: linear-gradient(180deg, color-mix(in oklab, var(--xmas-gold) 75%, var(--wall)), color-mix(in oklab, var(--xmas-gold) 45%, var(--xmas-ink))); }
.adv .win.ready .num { color: var(--xmas-glow); }
.adv .win.eve .shutter { background: linear-gradient(180deg, color-mix(in oklab, var(--xmas-red) 80%, var(--xmas-ink)), color-mix(in oklab, var(--xmas-red) 55%, var(--xmas-ink))); }
.adv .win.eve .shutter.l { background: linear-gradient(90deg, transparent 80%, var(--xmas-gold) 80%), linear-gradient(180deg, color-mix(in oklab, var(--xmas-red) 80%, var(--xmas-ink)), color-mix(in oklab, var(--xmas-red) 55%, var(--xmas-ink))); }
.adv .win.eve .shutter.r { background: linear-gradient(90deg, var(--xmas-gold) 20%, transparent 20%), linear-gradient(180deg, color-mix(in oklab, var(--xmas-red) 80%, var(--xmas-ink)), color-mix(in oklab, var(--xmas-red) 55%, var(--xmas-ink))); }
.adv .ribbon { position: absolute; left: 50%; top: -6cqi; z-index: 3; transform: translateX(-50%); font-size: 11cqi; line-height: 1; pointer-events: none; filter: drop-shadow(0 2px 3px color-mix(in oklab, var(--xmas-ink) 40%, transparent)); transition: transform .4s, opacity .4s; }
.adv .win.eve.opened .ribbon, .adv .win.eve.opening .ribbon { transform: translate(-50%, -12px) rotate(-20deg); opacity: 0; }
.adv .tag { position: absolute; left: 50%; top: -11px; transform: translateX(-50%); z-index: 3; padding: 2px 8px; border-radius: 99px; background: var(--xmas-red); color: var(--xmas-light); font: 700 11px Figtree, sans-serif; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; box-shadow: 0 2px 8px color-mix(in oklab, var(--xmas-ink) 40%, transparent); }
.adv .bow { position: absolute; right: -3px; top: -3px; width: 12px; height: 12px; border-radius: 50%; background: var(--xmas-gold); z-index: 2; box-shadow: 0 0 0 2px var(--wall), 0 0 10px var(--xmas-gold); }
.adv .sill { position: absolute; left: -6%; right: -6%; bottom: -5px; height: 7px; border-radius: 6px; background: var(--xmas-snow); box-shadow: 0 2px 0 var(--xmas-snow-shade); pointer-events: none; }
.adv .win.round .sill, .adv .win.door .sill { display: none; }
.adv .win.shake { animation: adv-shake .5s; }
.adv .win:hover:not(.locked) .shutter.l { transform: rotateY(-18deg); }
.adv .win:hover:not(.locked) .shutter.r { transform: rotateY(18deg); }
.adv .win.opened:hover .shutter.l, .adv .win.opening:hover .shutter.l { transform: rotateY(-112deg); }
.adv .win.opened:hover .shutter.r, .adv .win.opening:hover .shutter.r { transform: rotateY(112deg); }

.adv .ground { position: relative; z-index: 2; height: 46px; margin-top: -2px; background: radial-gradient(140% 120% at 50% 100%, var(--xmas-snow) 60%, var(--xmas-snow-shade)); border-radius: 50% 50% 0 0 / 30px 30px 0 0; }
.adv .snow { position: absolute; inset: 0; z-index: 4; pointer-events: none; overflow: hidden; }
.adv .snow i { position: absolute; top: -10px; border-radius: 50%; background: var(--xmas-light); opacity: .85; animation: adv-fall linear infinite; }
.adv .state { position: absolute; left: 50%; bottom: 60px; z-index: 5; transform: translateX(-50%); padding: 6px 14px; border-radius: 99px; background: color-mix(in oklab, var(--xmas-ink) 70%, transparent); color: var(--xmas-light); font-size: 13px; }

.adv .panels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 18px; }
.adv .panel { padding: 18px 20px; border-radius: 22px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); }
.adv .panel h2 { margin: 0 0 8px; font-size: 20px; font-weight: 600; }
.adv .panel p { margin: 0 0 10px; }
.adv .muted { color: hsl(var(--muted-foreground)); font-size: 14px; }
.adv .big { display: flex; align-items: baseline; gap: 10px; }
.adv .big b { font: 600 44px/1 Fraunces, Georgia, serif; color: var(--xmas-red); }
.adv .big span:last-child { color: hsl(var(--muted-foreground)); }
.adv .flame { font-size: 26px; }
.adv .todayline { margin: 8px 0 12px !important; font-weight: 600; color: var(--xmas-gold); }
.adv .todayline.ok { color: var(--xmas-green); }
.adv .dots { display: grid; grid-template-columns: repeat(12, 1fr); gap: 5px; margin-bottom: 8px; }
.adv .dots i { aspect-ratio: 1; border-radius: 50%; background: hsl(var(--muted)); }
.adv .dots i.on { background: var(--xmas-green); }
.adv .dots i.now { background: transparent; box-shadow: inset 0 0 0 2px var(--xmas-gold); }
.adv .dots i.later { opacity: .45; }
.adv .panel small { color: hsl(var(--muted-foreground)); }
.adv .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.adv .chip { all: unset; cursor: pointer; min-width: 30px; height: 30px; display: grid; place-items: center; border-radius: 10px; font: 700 13px Figtree, sans-serif; border: 1.5px dashed color-mix(in oklab, var(--xmas-red) 60%, hsl(var(--border))); color: hsl(var(--foreground)); }
.adv .chip:hover:not(:disabled) { background: color-mix(in oklab, var(--xmas-red) 12%, transparent); }
.adv .chip:disabled { cursor: default; opacity: .7; }
.adv .ornaments { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
.adv .orn { aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; background: hsl(var(--muted)); font-size: 18px; }
.adv .orn.got { background: color-mix(in oklab, var(--xmas-gold) 18%, hsl(var(--card))); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--xmas-gold) 50%, transparent); }

.adv .btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 18px; border-radius: 99px; font: 700 14px Figtree, sans-serif; text-align: center; transition: transform .15s, filter .15s; }
.adv .btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
.adv .btn:disabled { opacity: .5; cursor: default; }
.adv .btn.red { background: var(--xmas-red); color: hsl(var(--destructive-foreground)); }
.adv .btn.green { background: var(--xmas-green); color: hsl(var(--background)); }
.adv .btn.gold { background: var(--xmas-gold); color: var(--xmas-ink); }
.adv .btn.ghost { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.adv .btn.wide { display: flex; width: 100%; margin-top: 14px; }
.adv .link { all: unset; cursor: pointer; margin-left: 10px; color: var(--xmas-red); font-weight: 600; }

.adv input, .adv textarea { width: 100%; padding: 10px 12px; border-radius: 12px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); font: 400 15px Figtree, sans-serif; resize: vertical; }
.adv input:focus, .adv textarea:focus { outline: 2px solid var(--xmas-gold); outline-offset: 1px; }
.adv .rename input { background: color-mix(in oklab, var(--xmas-light) 92%, transparent); color: var(--xmas-ink); }

.adv .veil { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px; background: color-mix(in oklab, var(--xmas-ink) 55%, transparent); backdrop-filter: blur(3px); animation: adv-fade .2s ease-out; }
.adv .sheet { position: relative; width: min(460px, 100%); max-height: calc(100vh - 32px); overflow: auto; padding: 22px; border-radius: 26px; background: hsl(var(--card)); color: hsl(var(--card-foreground)); border: 1px solid hsl(var(--border)); box-shadow: 0 30px 80px color-mix(in oklab, var(--xmas-ink) 40%, transparent); animation: adv-rise .45s cubic-bezier(.2, 1.3, .4, 1); }
.adv .sheet h3 { margin: 0; font-size: 24px; font-weight: 600; }
.adv .x { all: unset; cursor: pointer; position: absolute; right: 14px; top: 12px; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; font-size: 22px; color: hsl(var(--muted-foreground)); }
.adv .x:hover { background: hsl(var(--muted)); }
.adv .sheethead { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
.adv .sheethead small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.adv .daynum { width: 54px; height: 54px; flex: none; display: grid; place-items: center; border-radius: 16px; background: var(--xmas-red); color: hsl(var(--destructive-foreground)); font: 600 28px Fraunces, Georgia, serif; }
.adv .found { display: flex; align-items: center; gap: 12px; padding: 10px 14px; margin-bottom: 14px; border-radius: 16px; background: color-mix(in oklab, var(--xmas-gold) 14%, hsl(var(--card))); }
.adv .found small { display: block; color: hsl(var(--muted-foreground)); }
.adv .ornament { font-size: 34px; animation: adv-pop .7s cubic-bezier(.2, 1.8, .4, 1) .1s both; }
.adv .fills { display: grid; gap: 12px; }
.adv .surprise { padding: 16px; border-radius: 18px; border: 1px solid hsl(var(--border)); background: color-mix(in oklab, var(--xmas-green) 5%, hsl(var(--card))); }
.adv .surprise.k-message { background: color-mix(in oklab, var(--xmas-red) 6%, hsl(var(--card))); }
.adv .surprise.k-joke { background: color-mix(in oklab, var(--xmas-gold) 8%, hsl(var(--card))); }
.adv .surprise.k-song { background: color-mix(in oklab, var(--xmas-blue) 7%, hsl(var(--card))); }
.adv .kind { display: inline-flex; gap: 6px; font: 700 12px Figtree, sans-serif; letter-spacing: .06em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.adv .text { margin: 8px 0 12px; font: 500 21px/1.3 Fraunces, Georgia, serif; }
.adv .punch { margin: 0 0 10px; font-weight: 700; font-size: 17px; color: var(--xmas-green); animation: adv-pop .5s cubic-bezier(.2, 1.6, .4, 1) both; }
.adv .songnote { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; color: hsl(var(--muted-foreground)); }
.adv .notes i { display: inline-block; font-style: normal; font-size: 18px; color: var(--xmas-blue); animation: adv-bob 1.2s ease-in-out infinite; }
.adv .notes i:nth-child(2) { animation-delay: .2s; color: var(--xmas-red); } .adv .notes i:nth-child(3) { animation-delay: .4s; color: var(--xmas-green); }
.adv .byline { margin: 4px 0 0; font-size: 14px; color: hsl(var(--muted-foreground)); }
.adv .emptydoor { padding: 18px; border-radius: 18px; border: 1.5px dashed hsl(var(--border)); text-align: center; }
.adv .emptydoor p { margin: 0 0 4px; }
.adv .lbl { display: block; margin: 14px 0 6px; font: 700 13px Figtree, sans-serif; }
.adv .daypick { display: grid; grid-template-columns: repeat(8, 1fr); gap: 5px; }
.adv .daypick button { all: unset; cursor: pointer; height: 32px; display: grid; place-items: center; border-radius: 9px; font: 700 13px Figtree, sans-serif; border: 1.5px dashed color-mix(in oklab, var(--xmas-red) 50%, hsl(var(--border))); }
.adv .daypick button.taken { border-style: solid; border-color: hsl(var(--border)); color: hsl(var(--muted-foreground)); }
.adv .daypick button.on { background: var(--xmas-red); border-color: var(--xmas-red); color: hsl(var(--destructive-foreground)); }
.adv .kinds { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.adv .kinds button { all: unset; cursor: pointer; display: grid; justify-items: center; gap: 2px; padding: 8px 4px; border-radius: 12px; border: 1px solid hsl(var(--border)); font: 600 12px Figtree, sans-serif; text-align: center; }
.adv .kinds button span { font-size: 20px; }
.adv .kinds button.on { border-color: var(--xmas-green); background: color-mix(in oklab, var(--xmas-green) 12%, transparent); box-shadow: inset 0 0 0 1px var(--xmas-green); }
.adv .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.adv .error { margin: 10px 0 0; color: var(--xmas-red); font-weight: 600; }

.adv .how { margin-top: 18px; padding: 14px 18px; border-radius: 18px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); font-size: 14px; }
.adv .how ul { margin: 6px 0 0; padding-left: 18px; }
.adv .how code { font: 600 13px ui-monospace, Menlo, monospace; color: hsl(var(--foreground)); white-space: normal; }

.adv .bursts { position: fixed; inset: 0; pointer-events: none; z-index: 60; }
.adv .burst { position: fixed; width: 0; height: 0; }
.adv .p { position: absolute; left: -4px; top: -4px; width: 8px; height: 8px; border-radius: 2px; animation: adv-burst 1.2s cubic-bezier(.1, .7, .3, 1) forwards; }
.adv .p0 { background: var(--xmas-red); } .adv .p1 { background: var(--xmas-gold); border-radius: 50%; } .adv .p2 { background: var(--xmas-green); } .adv .p3 { background: var(--xmas-light); border-radius: 50%; box-shadow: 0 0 6px var(--xmas-gold); }
.adv .toast { position: fixed; left: 50%; bottom: 24px; z-index: 70; transform: translateX(-50%); max-width: min(520px, calc(100vw - 32px)); padding: 12px 18px; border-radius: 16px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-weight: 600; font-size: 14px; box-shadow: 0 12px 30px color-mix(in oklab, var(--xmas-ink) 30%, transparent); animation: adv-rise .35s ease-out; }

/* After the 'all: unset' buttons, which would reset it. */
.adv .btn, .adv .x, .adv .chip, .adv .pill, .adv .daypick button, .adv .kinds button, .adv .win { box-sizing: border-box; }

@keyframes adv-twinkle { 0%, 100% { opacity: .25; } 50% { opacity: .95; } }
@keyframes adv-bulb { 0%, 100% { opacity: 1; box-shadow: 0 0 10px 2px currentColor; } 50% { opacity: .5; box-shadow: none; } }
@keyframes adv-glow { 0%, 100% { transform: translateX(-50%) scale(1); } 50% { transform: translateX(-50%) scale(1.12); } }
@keyframes adv-smoke { 0% { transform: translate(0, 0) scale(.5); opacity: .7; } 100% { transform: translate(18px, -50px) scale(2.2); opacity: 0; } }
@keyframes adv-fall { 0% { transform: translate(0, -10px); } 100% { transform: translate(var(--drift), 1200px); } }
@keyframes adv-beckon { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--xmas-gold) 0%, transparent); } 50% { box-shadow: 0 0 22px 6px color-mix(in oklab, var(--xmas-gold) 60%, transparent); } }
@keyframes adv-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px) rotate(-2deg); } 40% { transform: translateX(5px) rotate(2deg); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
@keyframes adv-pop { 0% { transform: scale(0) rotate(-20deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
@keyframes adv-fade { from { opacity: 0; } }
@keyframes adv-rise { from { transform: translateY(24px) scale(.97); opacity: 0; } }
@keyframes adv-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes adv-burst { 0% { transform: rotate(var(--a)) translateX(0) scale(1); opacity: 1; } 100% { transform: rotate(var(--a)) translateX(var(--d)) translateY(40px) rotate(240deg) scale(.6); opacity: 0; } }

@container (max-width: 760px) {
  .adv .village { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 20px; padding-top: 18px; }
  .adv .head { padding: 48px 16px 4px; }
  .adv .panels { grid-template-columns: 1fr; }
  .adv .tag { font-size: 10px; padding: 1px 6px; top: -9px; }
  .adv .moon { width: 28px; right: 12px; top: 46px; }
  .adv .eyebrow { font-size: 11px; letter-spacing: .1em; }
}
@media (max-width: 520px) {
  .adv .veil { place-items: end center; padding: 0; }
  .adv .sheet { width: 100%; border-radius: 26px 26px 0 0; max-height: 88vh; }
}
@media (prefers-reduced-motion: reduce) {
  .adv .snow, .adv .chimney b { display: none; }
  .adv .star, .adv .bulb, .adv .topstar, .adv .win.today, .adv .notes i { animation: none; }
  .adv .shutter { transition-duration: .01s; }
}
`
