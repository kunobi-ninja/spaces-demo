import * as React from 'react'
import { edit } from 'kunobi'
import type { AsadoPotluckSignupsStore } from '../types/asado-potluck-signups.store'
import { ART_CSS, ChalkLine, GrillScene, SlotIcon, StringLights } from './art'
import { STORE, ago, calendarFile, claimsBySlot, copyText, dayParts, daysUntil, directions, firstName, googleCalendar, joinBrings, longDate, replies, shortDate, time, useFireSound, useLiveFeed, useNow, useReducedMotion, useSignupsStore, whatsapp } from './party'
import type { LiveEvent, Party, Reply, Rsvp, Slot } from './party'

/*
 * The invitation guests open from a web link. The cover is the quinta at night: the asado's name in
 * chalk, who is already coming, and a parrilla whose embers the guest fans until the fire takes and
 * the string lights come on. Then the when and where, the "who brings what" board where guests
 * claim what they bring, and the reply. Each reply is the guest's own row of the
 * `asado-potluck-signups` store; of the others, the store's rules give only first names, replies and
 * what they bring, which is exactly what the board, the place cards and the live notes show.
 */

type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  adults: number
  kids: number
  veg: number
  brings: string[]
  note: string
}

const EMPTY: Form = { name: '', rsvp: '', adults: 1, kids: 0, veg: 0, brings: [], note: '' }
const fromReply = (r: Reply): Form => ({ name: r.name, rsvp: r.rsvp, adults: Math.max(1, r.adults), kids: r.kids, veg: r.veg, brings: r.brings, note: r.note })
const TINTS = ['var(--as-chalk-yellow)', 'var(--as-chalk-pink)', 'var(--as-chalk-blue)', 'var(--as-chalk-green)']
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

function Counter({ label, value, min = 0, max = 20, onChange, less, more }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string }) {
  return (
    <div className="ap-counter">
      <span>{label}</span>
      <div className="ap-counter-ctrl">
        <button type="button" aria-label={`${less}: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`${more}: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

/** A small pulsing dot that says the names around it update by themselves. */
function LiveDot({ label }: { label: string }) {
  return <span className="ap-live"><i aria-hidden="true" />{label}</span>
}

/** Past this, "how long ago" reads stale next to the live dot, so only the name shows. */
const RECENT_MS = 2 * 24 * 60 * 60 * 1000

/** Who is coming: their first names' initials in chalk, how many people, and who joined last. */
function LiveProof({ rows, people, live, w, locale, now, compact = false }: { rows: Reply[]; people: number; live: boolean; w: W; locale: string; now: number; compact?: boolean }) {
  const latest = rows.filter((r) => r.rsvp !== 'no').sort((a, b) => (b.at || '').localeCompare(a.at || ''))
  return (
    <div className={`ap-proof ${compact ? 'is-compact' : ''}`}>
      {latest.length > 0 && (
        <span className="ap-faces" aria-hidden="true">
          {latest.slice(0, compact ? 3 : 5).map((r, i) => (
            <i key={r.id} style={{ '--tint': TINTS[i % TINTS.length] } as React.CSSProperties}>{r.first.slice(0, 1).toUpperCase()}</i>
          ))}
        </span>
      )}
      <span className="ap-proof-text">
        <b>{people ? w.proofComing({ count: people }) : w.proofEmpty}</b>
        {!compact && latest[0]?.at && <small>{(now - Date.parse(latest[0].at) < RECENT_MS ? w.proofLast({ name: latest[0].first, ago: ago(latest[0].at, now, locale) }) : w.proofLastName({ name: latest[0].first }))}</small>}
      </span>
      {live && <LiveDot label={w.live} />}
    </div>
  )
}

/** The latest thing another guest did while the page was open, chalked on a little slate. */
function LiveToast({ events, party, w }: { events: LiveEvent[]; party: Party; w: W }) {
  const last = events[events.length - 1]
  const titles = (ids: string[]) => ids.map((id) => party.slots.find((s) => s.id === id)?.title ?? id).join(', ')
  return (
    <div className="ap-toast-slot" aria-live="polite">
      {last && (
        <p key={last.key} className="ap-toast as-chalkboard">
          <SlotIcon id={last.slots[0] ?? 'star'} size={30} />
          <span>
            <b>{last.kind === 'new' ? w.toastNew({ name: last.first }) : w.toastBrings({ name: last.first, what: titles(last.slots) })}</b>
            {last.kind === 'new' && last.slots.length > 0 && <small>{w.toastWith({ what: titles(last.slots) })}</small>}
          </span>
        </p>
      )}
    </div>
  )
}

/** The closing card for guests: who made the invitation, and a way to make one. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="ap-made as-kraft">
      <i className="ap-made-hole" aria-hidden="true" />
      <p>{w.madeWith}</p>
      <a className="ap-made-btn" href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** Embers flying up from the stamp when a guest says yes. */
function Embers() {
  return (
    <span className="ap-embers" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} style={{ '--dx': `${((i * 37) % 120) - 60}px`, '--dy': `${-90 - ((i * 53) % 90)}px`, '--delay': `${(i % 5) * 0.06}s` } as React.CSSProperties} />
      ))}
    </span>
  )
}

const ICONS: Record<string, React.ReactNode> = {
  calendar: <><rect x="4" y="6" width="16" height="14" rx="2.5" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></>,
  pin: <><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  pool: <><path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2.5-1.5 4.5-1.5S19 15 21 15M3 19.5c2 0 2-1.5 4.5-1.5s2.5 1.5 4.5 1.5 2.5-1.5 4.5-1.5 2.5 1.5 4.5 1.5" /><path d="M8 12V5.5a2 2 0 0 1 4 0M16 12V5.5a2 2 0 0 0-4 0M8 8.5h8" /></>,
  chairs: <><path d="M7 3.5v9h10M7 12.5 5.5 21M17 12.5l1.5 8.5M7 8h9.5" /><path d="M9.5 16.5h5" /></>,
  parking: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M10 16.5v-9h3a2.8 2.8 0 0 1 0 5.6h-3" /></>,
}
function Icon({ name }: { name: string }) {
  return (
    <svg className="ap-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] ?? <path d="M12 3.5l2.4 5.3 5.6.6-4.2 3.8 1.2 5.6-5-2.9-5 2.9 1.2-5.6L4 9.4l5.6-.6z" />}
    </svg>
  )
}

/** The opener: the quinta at night. Fan the embers until the grill lights up and the lights come on. */
function Cover({ party, w, locale, onOpen, reduced, sound, proof }: { party: Party; w: W; locale: string; onOpen: () => void; reduced: boolean; sound: ReturnType<typeof useFireSound>; proof: React.ReactNode }) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const heat = React.useRef(0)
  const fanning = React.useRef(false)
  const litRef = React.useRef(false)
  const levelRef = React.useRef(0)
  const lastCrackle = React.useRef(0)
  const shown = React.useRef('')
  const [level, setLevel] = React.useState(0)
  const [isFanning, setIsFanning] = React.useState(false)
  const [lit, setLit] = React.useState(false)
  const soundRef = React.useRef(sound)
  soundRef.current = sound

  const light = React.useCallback(() => {
    if (litRef.current) return
    litRef.current = true
    heat.current = 1
    fanning.current = false
    setIsFanning(false)
    // `--heat` and `--lit` reach 1 through the render below, so the lit scene does not depend on
    // animation frames, which a hidden window never runs.
    setLit(true)
    setLevel(10)
    soundRef.current.crackle(1)
  }, [])

  React.useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!litRef.current) {
        // About two and a half seconds of fanning lights it; left alone, the embers cool slowly.
        heat.current = Math.max(0, Math.min(1, heat.current + (fanning.current ? 0.4 : -0.06) * dt))
        if (fanning.current && now - lastCrackle.current > 380) {
          lastCrackle.current = now
          soundRef.current.crackle(heat.current)
        }
        // Written only when it moves: an idle grill leaves the page still.
        const value = (0.06 + heat.current * 0.94).toFixed(3)
        if (value !== shown.current) {
          shown.current = value
          rootRef.current?.style.setProperty('--heat', value)
        }
        const lv = Math.floor(heat.current * 10)
        if (lv !== levelRef.current) {
          levelRef.current = lv
          setLevel(lv)
        }
        if (heat.current >= 1) light()
      }
      if (!litRef.current) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [light])

  const start = () => {
    if (litRef.current) return
    if (reduced) return light()
    fanning.current = true
    // Every press is a wave of the fan: tapping works as well as holding.
    heat.current = Math.min(1, heat.current + 0.12)
    rootRef.current?.style.setProperty('--heat', String(0.06 + heat.current * 0.94))
    levelRef.current = Math.floor(heat.current * 10)
    setLevel(levelRef.current)
    setIsFanning(true)
    soundRef.current.puff()
    if (heat.current >= 1) light()
  }
  const stop = () => {
    fanning.current = false
    setIsFanning(false)
  }
  const fan = {
    onPointerDown: (e: React.PointerEvent) => { try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId) } catch { /* synthetic pointers cannot be captured */ } start() },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
    onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start() } },
    onKeyUp: (e: React.KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') stop() },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }

  const tz = party.timeZone
  return (
    <div className={`ap-cover ${lit ? 'is-lit' : ''}`} ref={rootRef} style={{ '--heat': lit ? 1 : 0.06, '--lit': lit ? 1 : 0 } as React.CSSProperties}>
      <div className="ap-cover-head">
        <p className="ap-from">{w.from({ hosts: party.hosts })}</p>
        <h1 className="ap-cover-title">{party.title}</h1>
        <p className="ap-cover-when"><span className="ap-cap">{longDate(party.start, locale, tz)}</span>, {time(party.start, locale, tz)}</p>
        {proof}
      </div>
      <button type="button" className="ap-fanzone" aria-label={lit ? w.lit : w.fanLabel({ percent: level * 10 })} disabled={lit} {...fan}>
        <GrillScene id="ap-cover" fanning={isFanning} idle={!lit && !isFanning} hot={level >= 3 || lit} fit="xMidYMax slice" />
      </button>
      <div className="ap-sign as-chalkboard">
        {!lit ? (
          <div className="ap-sign-fan">
            <button type="button" className="ap-fan-cta" {...fan}>
              <svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><path d="M20 34c-8 0-12-6-10-12 1-4 5-6 5-11 4 2 5 6 4 9 2-1 3-4 3-6 5 4 8 9 7 13-1 4-4 7-9 7z" fill="currentColor" /></svg>
              {w.fanCta}
            </button>
            <div className="ap-heat" aria-hidden="true"><i /></div>
            <p className="ap-sign-hint" aria-live="polite">{level === 0 ? w.fanHint : level >= 7 ? w.fanAlmost : w.fanMore}</p>
          </div>
        ) : (
          <div className="ap-sign-lit">
            <p className="ap-write ap-write-1">{w.lit}</p>
            <p className="ap-write ap-write-2">{party.venue}</p>
            <button type="button" className="ap-open" onClick={onOpen}>{w.openInvite}</button>
          </div>
        )}
      </div>
      {!lit && <button type="button" className="ap-skip" onClick={onOpen}>{w.skip}</button>}
    </div>
  )
}

/** One slot on the board: its doodle, what to bring, and a spot per person needed. */
function SlotRow({ slot, i, takers, mineState, w, onToggle, disabled, fresh }: { slot: Slot; i: number; takers: Reply[]; mineState: 'saved' | 'picked' | null; w: W; onToggle: () => void; disabled: boolean; fresh: string[] }) {
  const have = takers.length + (mineState ? 1 : 0)
  const free = Math.max(0, slot.need - have)
  const tint = TINTS[i % TINTS.length]
  return (
    <li className={`ap-slot ${free === 0 ? 'is-full' : ''}`} style={{ '--tint': tint } as React.CSSProperties}>
      <span className="ap-slot-icon"><SlotIcon id={slot.id} size={38} /></span>
      <div className="ap-slot-head">
        <h3>{slot.title}</h3>
        <p>{slot.text}</p>
      </div>
      <span className="ap-tally" aria-label={w.spotCount({ have, need: slot.need })}>
        {w.spotCount({ have, need: slot.need })}
      </span>
      <div className="ap-spots">
        {takers.map((r) => (
          <span key={r.id} className={`ap-spot is-taken ${r.rsvp === 'maybe' ? 'is-maybe' : ''} ${fresh.includes(`${r.id}:${slot.id}`) ? 'is-fresh' : ''}`}>{r.first}</span>
        ))}
        {mineState && (
          <button type="button" className={`ap-spot is-mine ${mineState === 'picked' ? 'is-picked' : ''}`} onClick={onToggle} disabled={disabled} aria-label={w.releaseLabel({ slot: slot.title })}>
            {mineState === 'picked' ? w.spotPicked : w.you}
            <span aria-hidden="true">×</span>
          </button>
        )}
        {Array.from({ length: free }, (_, k) =>
          k === 0 && !mineState ? (
            <button key={k} type="button" className="ap-spot is-free" onClick={onToggle} disabled={disabled} aria-label={w.claimLabel({ slot: slot.title })}>
              + {w.spotFree}
            </button>
          ) : (
            <span key={k} className="ap-spot is-empty" aria-hidden="true" />
          )
        )}
      </div>
    </li>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest: boolean }) {
  const { data, status } = useSignupsStore()
  const reduced = useReducedMotion()
  const [soundOn, setSoundOn] = React.useState(false)
  const sound = useFireSound(soundOn)
  const [stage, setStage] = React.useState<'cover' | 'open'>('cover')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [boardNote, setBoardNote] = React.useState('')
  const [rsvpInView, setRsvpInView] = React.useState(false)
  const [justSent, setJustSent] = React.useState(false)
  // The guest's reply as they sent it, shown at once while the store confirms it.
  const [pending, setPending] = React.useState<Reply | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const boardRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const stored = React.useMemo(() => replies(data), [data])
  const saved = actorId ? stored.find((r) => r.id === actorId) : undefined
  const all = React.useMemo(() => (pending ? [...stored.filter((r) => r.id !== pending.id), pending] : stored), [stored, pending])
  const mine = pending ?? saved
  const showForm = !mine || editing
  const feed = useLiveFeed(stored, open, actorId)
  // Saved claims are live on the board; while the guest has not replied (or is changing the reply)
  // the board shows their picks as "You?" until they send it.
  const savedClaims = mine && !editing && mine.rsvp !== 'no'
  const myPicks = savedClaims ? mine.brings : form.brings
  const claims = React.useMemo(() => claimsBySlot(all.filter((r) => r.id !== actorId)), [all, actorId])

  React.useEffect(() => {
    if (pending && saved && saved.at === pending.at && saved.rsvp === pending.rsvp && joinBrings(saved.brings) === joinBrings(pending.brings)) setPending(null)
  }, [pending, saved])

  React.useEffect(() => {
    const el = rsvpRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setRsvpInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const tz = party.timeZone
  const start = party.start
  const when = longDate(start, locale, tz)
  const parts = dayParts(start, locale, tz)
  const hours = w.fromTo({ start: time(start, locale, tz), end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(start, now)
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const setPeople = (key: 'adults' | 'kids', value: number) => setForm((f) => {
    const next = { ...f, [key]: value }
    return { ...next, veg: Math.min(next.veg, next.adults + next.kids) }
  })

  const freeFor = (slot: Slot) => slot.need - (claims[slot.id]?.length ?? 0)
  const missing = party.slots.filter((s) => freeFor(s) - (myPicks.includes(s.id) ? 1 : 0) > 0)
  const coming = all.filter((r) => r.rsvp === 'yes')
  const maybes = all.filter((r) => r.rsvp === 'maybe')
  const totals = pending ? undefined : status.totals
  const people = (totals?.adults ?? coming.reduce((n, r) => n + r.adults, 0)) + (totals?.kids ?? coming.reduce((n, r) => n + r.kids, 0))
  const maybeCount = totals?.maybe ?? maybes.length

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  const flash = (text: string) => {
    setBoardNote(text)
    setTimeout(() => setBoardNote(''), 2200)
  }

  const startEdit = (patch: Partial<Form> = {}) => {
    if (mine) setForm({ ...fromReply(mine), ...patch })
    setEditing(true)
    setJustSent(false)
    setError('')
  }

  const claim = async (slotId: string) => {
    if (savedClaims && mine && actorId) {
      const next = toggle(mine.brings, slotId)
      // The chalk name goes up at once; if the store refuses, it comes off again with the reason.
      const before = pending
      setPending({ ...mine, brings: next })
      const result = (await edit(STORE, (draft: AsadoPotluckSignupsStore) => {
        const row = draft.guests[actorId]
        if (row) row.brings = joinBrings(next)
      })) as { status?: string; reason?: string } | undefined
      if (result?.status === 'applied' || result?.status === 'unchanged') {
        flash(w.claimSaved)
        sound.crackle(0.4)
      } else {
        setPending(before)
        flash(result?.reason || w.notSaved)
      }
      return
    }
    if (mine && !editing && mine.rsvp === 'no') {
      // Someone who said no and now offers to bring something is probably coming after all.
      startEdit({ rsvp: '', brings: [slotId] })
      setTimeout(() => toSection(rsvpRef.current), 60)
      return
    }
    setForm((f) => ({ ...f, brings: toggle(f.brings, slotId) }))
  }

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    const going = form.rsvp !== 'no'
    const brings = going ? form.brings.filter((b) => party.slots.some((s) => s.id === b)) : []
    const row = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as Rsvp,
      adults: going ? form.adults : 0,
      kids: going ? form.kids : 0,
      veg: going ? form.veg : 0,
      brings: joinBrings(brings),
      note: form.note.trim(),
      at: new Date().toISOString(),
    }
    // The reply shows at once; if the store refuses it, the form comes back with the reason.
    setError('')
    setSaving(true)
    setPending({ id, ...row, brings })
    setEditing(false)
    setJustSent(true)
    sound.crackle(1)
    setTimeout(() => toSection(rsvpRef.current), 50)
    const result = (await edit(STORE, (draft: AsadoPotluckSignupsStore) => { draft.guests[id] = row })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setPending(null)
      setJustSent(false)
      setEditing(true)
      setError(result?.reason || w.notSaved)
    }
  }

  const slotTitle = (id: string) => party.slots.find((s) => s.id === id)?.title ?? id
  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.rsvp]],
        ...(mine.rsvp !== 'no' ? ([[w.sumPeople, mine.kids ? w.peopleShort({ adults: mine.adults, kids: mine.kids }) : String(mine.adults)]] as [string, string][]) : []),
        ...(mine.rsvp !== 'no' && mine.veg ? ([[w.sumVeg, String(mine.veg)]] as [string, string][]) : []),
        ...(mine.rsvp !== 'no' ? ([[w.sumBrings, mine.brings.map(slotTitle).join(', ') || w.nothing]] as [string, string][]) : []),
        ...(mine.note ? ([[w.sumNote, mine.note]] as [string, string][]) : []),
      ]
    : []
  const sticky = stage === 'open' && !mine && !rsvpInView

  return (
    <div className={`as ap-inv ${stage === 'cover' ? 'is-cover' : 'as-cloth'}`} ref={rootRef} style={{ '--ap-toast-bottom': sticky ? '92px' : '16px' } as React.CSSProperties}>
      <style>{ART_CSS + CSS}</style>
      <button type="button" className={`ap-sound ${soundOn ? 'is-on' : ''}`} aria-pressed={soundOn} onClick={() => setSoundOn((s) => !s)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {soundOn ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{soundOn ? w.soundOn : w.soundOff}</span>
      </button>
      {stage === 'cover' ? (
        <Cover
          party={party} w={w} locale={locale} reduced={reduced} sound={sound}
          onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }}
          proof={<LiveProof rows={all} people={people} live={open} w={w} locale={locale} now={now} />}
        />
      ) : (
        <div className="ap-column">
          <div className="ap-side">
            <header className="ap-hero as-chalkboard">
              <svg className="ap-hero-lights" viewBox="0 0 360 80" preserveAspectRatio="none" aria-hidden="true" style={{ '--lit': 1 } as React.CSSProperties}>
                <g className="as-scene"><StringLights /></g>
              </svg>
              <p className="ap-hero-host">{w.hostedBy({ hosts: party.hosts })}</p>
              <h1 className="ap-hero-title">{party.title}</h1>
              <div className="ap-hero-date">
                <span className="ap-cap">{parts.weekday}</span>
                <b>{parts.day}</b>
                <span className="ap-cap">{parts.month}</span>
              </div>
              <p className="ap-hero-time">{hours}</p>
              <p className="ap-hero-venue">{party.venue}</p>
              <LiveProof rows={all} people={people} live={open} w={w} locale={locale} now={now} />
              <p className="ap-hero-lead">{party.welcome}</p>
              <p className="ap-hero-everyone">{w.everyone}<ChalkLine width={210} /></p>
              <div className="ap-hero-grill" style={{ '--heat': 1, '--lit': 1 } as React.CSSProperties}>
                <GrillScene id="ap-hero" hot showFan={false} viewBox="56 196 248 128" />
              </div>
            </header>

            <section className="ap-table" aria-labelledby="ap-who">
              <div className="ap-head-row">
                <h2 id="ap-who" className="ap-table-title">{w.whoTitle}</h2>
                {open && <LiveDot label={w.live} />}
              </div>
              <p className="ap-table-line">{w.whoLine}</p>
              <div className="ap-cards">
                {status.status === 'opening' && <p className="ap-card-empty">{w.connectingShort}</p>}
                {open && coming.length + maybes.length === 0 && <p className="ap-card-empty">{w.whoEmpty}</p>}
                {[...coming, ...maybes].map((r, i) => (
                  <span key={r.id} className={`ap-place ${r.rsvp === 'maybe' ? 'is-maybe' : ''} ${r.id === actorId ? 'is-you' : ''} ${feed.fresh.includes(r.id) || (justSent && r.id === actorId) ? 'is-fresh' : ''}`} style={{ '--tilt': `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}>
                    {r.id === actorId ? w.you : r.first}
                    {r.rsvp === 'maybe' && <small>{w.maybeTag}</small>}
                  </span>
                ))}
              </div>
              <div className="ap-stats">
                <div><b>{people}</b><span>{w.people({ count: people })}</span></div>
                <div><b>{maybeCount}</b><span>{w.maybes({ count: maybeCount })}</span></div>
              </div>
            </section>

            <footer className="ap-foot">
              <p>{w.signed({ hosts: party.hosts })}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText, party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {guest && showForm && <MadeWith w={w} />}
              {onUnlock && <button type="button" className="ap-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
          </div>

          <div className="ap-main">
            <section className="ap-ticket as-kraft">
              <i className="ap-tape" aria-hidden="true" />
              {days > 0 ? (
                <p className="ap-countdown"><b>{days}</b> {w.daysToGo({ count: days })}</p>
              ) : (
                <p className="ap-countdown">{days === 0 ? w.today : w.thanksAfter}</p>
              )}
              <div className="ap-when">
                <div className="ap-date" aria-hidden="true">
                  <span className="ap-cap">{parts.month}</span>
                  <b>{parts.day}</b>
                  <span className="ap-cap">{parts.weekday}</span>
                </div>
                <div>
                  <h3>{w.when}</h3>
                  <p className="ap-cap ap-big">{when}</p>
                  <p className="ap-time">{hours}</p>
                </div>
              </div>
              <div className="ap-actions ap-two">
                <a className="ap-link" href={calendarFile(party, party.title, party.welcome)} download="asado.ics"><Icon name="calendar" />{w.addCalendar}</a>
                <a className="ap-link" href={googleCalendar(party, party.title, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
              </div>
              <div className="ap-where">
                <span className="ap-where-ico"><Icon name="pin" /></span>
                <div>
                  <h3>{w.where}</h3>
                  <p className="ap-big">{party.venue}</p>
                  <p className="ap-sub">{party.address}</p>
                </div>
              </div>
              <div className="ap-actions ap-two">
                <a className="ap-link" href={directions(party)} target="_blank" rel="noreferrer"><Icon name="pin" />{w.directions}</a>
                <button type="button" className="ap-link" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
              </div>
              <ul className="ap-house">
                {party.details.map((d) => (
                  <li key={d.id}>
                    <Icon name={d.id} />
                    <div><h3>{d.title}</h3><p>{d.text}</p></div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ap-board as-chalkboard" ref={boardRef} aria-labelledby="ap-board-title">
              <div className="ap-head-row">
                <h2 id="ap-board-title" className="ap-board-title">{w.boardTitle}</h2>
                {open && <LiveDot label={w.live} />}
              </div>
              <ChalkLine width={190} />
              <p className="ap-board-line">{w.boardLine}</p>
              {status.status === 'opening' && <p className="ap-board-note">{w.connectingShort}</p>}
              {missing.length > 0 ? (
                <p className="ap-missing"><b>{w.boardMissing}:</b> {missing.map((s) => s.title).join(', ')}</p>
              ) : (
                <p className="ap-missing is-done">{w.boardFull}</p>
              )}
              <ul className="ap-slots">
                {party.slots.map((slot, i) => (
                  <SlotRow
                    key={slot.id}
                    slot={slot}
                    i={i}
                    w={w}
                    fresh={feed.fresh}
                    takers={claims[slot.id] ?? []}
                    mineState={myPicks.includes(slot.id) ? (savedClaims ? 'saved' : 'picked') : null}
                    disabled={!!savedClaims && (!open || !status.canEdit)}
                    onToggle={() => void claim(slot.id)}
                  />
                ))}
              </ul>
              <p className="ap-board-note" aria-live="polite">
                {boardNote || (!savedClaims && form.brings.length > 0 ? w.picksNote({ count: form.brings.length }) : '')}
              </p>
              {!savedClaims && form.brings.length > 0 && showForm && (
                <button type="button" className="ap-open ap-board-cta" onClick={() => toSection(rsvpRef.current)}>{w.float}</button>
              )}
            </section>

            <section className={`ap-rsvp as-kraft ${showForm ? '' : 'is-done'}`} ref={rsvpRef} id="ap-rsvp">
              <i className="ap-tape" aria-hidden="true" />
              {showForm ? (
                <>
                  <h2 className="ap-h2">{w.rsvpTitle}</h2>
                  <p className="ap-section-line">{w.rsvpLine({ hosts: party.hosts, date: rsvpDate })}</p>
                  {status.status === 'opening' && <p className="ap-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="ap-note">{w.readOnly}</p>}
                  <form className="ap-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <div className="ap-field">
                      <label htmlFor="ap-name">{w.yourName}</label>
                      <input id="ap-name" className="ap-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>
                    <div className="ap-field">
                      <span id="ap-coming">{w.coming}</span>
                      <div className="ap-choice" role="radiogroup" aria-labelledby="ap-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>
                            <svg viewBox="0 0 40 40" aria-hidden="true">
                              {r === 'yes' ? (
                                <path d="M20 34c-8 0-12-6-10-12 1-4 5-6 5-11 4 2 5 6 4 9 2-1 3-4 3-6 5 4 8 9 7 13-1 4-4 7-9 7z" fill="currentColor" />
                              ) : r === 'maybe' ? (
                                <path d="M20 34c-8 0-12-6-10-12 1-4 5-6 5-11 4 2 5 6 4 9 2-1 3-4 3-6 5 4 8 9 7 13-1 4-4 7-9 7z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeDasharray="4 3" />
                              ) : (
                                <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M10 30h20" /><path d="M14 26c1-3 3-3 4 0M21 26c1-3 3-3 4 0" /><path d="M16 18c-2-3 2-5 0-8M24 18c-2-3 2-5 0-8" opacity=".5" /></g>
                              )}
                            </svg>
                            <span>{w.rsvp[r]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {(form.rsvp === 'yes' || form.rsvp === 'maybe') && (
                      <>
                        <div className="ap-group">
                          <span className="ap-label">{w.howMany}</span>
                          <Counter label={w.adults} value={form.adults} min={1} max={30} onChange={(v) => setPeople('adults', v)} less={w.less} more={w.more} />
                          <Counter label={w.kids} value={form.kids} max={30} onChange={(v) => setPeople('kids', v)} less={w.less} more={w.more} />
                          <span className="ap-label">{w.veg} <small>{w.vegLine({ count: form.adults + form.kids })}</small></span>
                          <Counter label={w.veg} value={form.veg} max={form.adults + form.kids} onChange={(v) => set('veg', v)} less={w.less} more={w.more} />
                        </div>
                        <div className="ap-field">
                          <span id="ap-bring">{w.bringTitle}</span>
                          <small>{w.bringLine}</small>
                          <div className="ap-chips" role="group" aria-labelledby="ap-bring">
                            {party.slots.map((slot) => {
                              const on = form.brings.includes(slot.id)
                              const full = !on && freeFor(slot) <= 0
                              return (
                                <button key={slot.id} type="button" className="ap-chip" aria-pressed={on} disabled={full} onClick={() => set('brings', toggle(form.brings, slot.id))}>
                                  <SlotIcon id={slot.id} size={22} />
                                  <span>{slot.title}</span>
                                  {full && <small>{w.full}</small>}
                                </button>
                              )
                            })}
                          </div>
                          {form.brings.length === 0 && <small>{w.bringNone}</small>}
                        </div>
                      </>
                    )}
                    <div className="ap-field">
                      <label htmlFor="ap-note">{w.note} <small>({w.optional})</small></label>
                      <textarea id="ap-note" className="ap-input" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder={w.notePlaceholder} />
                      <small>{w.noteNote({ hosts: party.hosts })}</small>
                    </div>
                    {error && <p className="ap-error" role="alert">{error}</p>}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="ap-primary" onClick={send} disabled={saving}>
                      {saving ? w.saving : form.rsvp === 'no' ? w.sendNo : form.rsvp === 'maybe' ? w.sendMaybe : w.send}
                    </button>
                    {editing && <button type="button" className="ap-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                  </form>
                </>
              ) : (
                mine && (
                  <div className={`ap-done ${justSent ? 'is-fresh' : ''}`}>
                    <div className={`ap-stamp is-${mine.rsvp}`} aria-hidden="true">
                      <SlotIcon id={mine.rsvp === 'no' ? 'dessert' : 'meat'} size={44} />
                      {justSent && !reduced && mine.rsvp !== 'no' && <Embers />}
                    </div>
                    <h2 className="ap-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="ap-section-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${time(start, locale, tz)}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine}</p>
                    <dl className="ap-summary">
                      {summary.map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                    <div className="ap-actions center">
                      {mine.rsvp !== 'no' && <button type="button" className="ap-link is-solid" onClick={() => toSection(boardRef.current)}>{w.seeBoard}</button>}
                      <button type="button" className="ap-link" onClick={() => startEdit()}>{w.change}</button>
                    </div>
                    {guest && <MadeWith w={w} />}
                  </div>
                )
              )}
            </section>
          </div>
        </div>
      )}
      {sticky && (
        <div className="ap-sticky as-chalkboard">
          <LiveProof rows={all} people={people} live={false} w={w} locale={locale} now={now} compact />
          <button type="button" className="ap-sticky-btn" onClick={() => toSection(rsvpRef.current)}>
            <svg viewBox="0 0 40 40" width="20" height="20" aria-hidden="true"><path d="M20 34c-8 0-12-6-10-12 1-4 5-6 5-11 4 2 5 6 4 9 2-1 3-4 3-6 5 4 8 9 7 13-1 4-4 7-9 7z" fill="currentColor" /></svg>
            {w.float}
          </button>
        </div>
      )}
      <LiveToast events={feed.events} party={party} w={w} />
    </div>
  )
}

const CSS = `
.ap-inv { position: relative; min-height: 100vh; padding: clamp(10px, 3vh, 28px) 10px 72px; overflow-x: hidden; font-family: var(--as-text); font-size: 17px; line-height: 1.5; color: var(--as-ink); }
.ap-inv * { box-sizing: border-box; }
.ap-inv button, .ap-inv a, .ap-inv input, .ap-inv textarea { font-family: var(--as-text); }
.ap-inv :focus-visible { outline: 3px solid var(--as-ember); outline-offset: 3px; }
.ap-inv.is-cover { padding: 0; background: var(--as-night); }
.ap-column { display: grid; gap: 18px; width: min(460px, 100%); margin: 0 auto; }
.ap-side, .ap-main { display: contents; }
.ap-hero { order: 1; } .ap-ticket { order: 2; } .ap-board { order: 3; } .ap-rsvp { order: 4; } .ap-table { order: 5; } .ap-foot { order: 6; }
.ap-cap::first-letter { text-transform: uppercase; }
.ap-sound { position: fixed; right: 12px; top: 12px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border: 0; border-radius: 999px; background: var(--as-board); color: var(--as-chalk); font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 8px 20px -10px rgba(0,0,0,.6); }
.ap-sound.is-on { background: var(--as-ember); color: var(--as-board-deep); }

/* The opener: the quinta at night, edge to edge */
.ap-cover { position: relative; display: grid; grid-template-rows: auto minmax(220px, 1fr) auto; min-height: 100vh; min-height: 100svh; background: var(--as-night); color: var(--as-chalk); text-align: center; }
.ap-cover-head { position: relative; z-index: 2; display: grid; justify-items: center; gap: 8px; padding: 54px 18px 0; }
.ap-from { margin: 0; font-family: var(--as-hand); font-size: 24px; font-weight: 500; line-height: 1.1; color: var(--as-chalk-yellow); }
.ap-cover-title { margin: 0; font-family: var(--as-display); font-weight: 700; font-size: clamp(46px, 14vw, 76px); line-height: .95; letter-spacing: .01em; text-wrap: balance; text-shadow: 0 2px 0 rgba(0,0,0,.35); }
.ap-cover-when { margin: 0; font-size: 17px; font-weight: 700; color: var(--as-chalk-soft); }
.ap-cover-head .ap-proof { margin-top: 8px; }
.ap-fanzone { position: relative; display: block; min-height: 0; width: 100%; margin-top: -40px; padding: 0; border: 0; background: none; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
.ap-fanzone:disabled { cursor: default; }
.ap-fanzone svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ap-sign { position: relative; z-index: 2; margin: -8px 12px calc(14px + env(safe-area-inset-bottom)); padding: 18px 18px 16px; border-radius: 10px; border: 7px solid var(--as-wood); box-shadow: inset 0 0 0 2px var(--as-wood-dark), 0 14px 24px -14px rgba(0,0,0,.8); }
.ap-sign-fan { display: grid; justify-items: center; gap: 10px; }
.ap-fan-cta { display: inline-flex; align-items: center; gap: 8px; min-height: 56px; padding: 0 30px; border: 0; border-radius: 999px; background: var(--as-ember); color: var(--as-board-deep); font-size: 18px; font-weight: 700; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 0 0 0 color-mix(in srgb, var(--as-ember) 45%, transparent), 0 10px 20px -10px rgba(0,0,0,.8); }
@media (prefers-reduced-motion: no-preference) { .ap-fan-cta { animation: ap-glow 2s ease-in-out infinite; } }
.ap-fan-cta:active { background: var(--as-ember-hot); transform: translateY(1px); }
.ap-sign-hint { margin: 0; font-family: var(--as-hand); font-size: 22px; line-height: 1.2; color: var(--as-chalk-yellow); }
.ap-heat { width: min(240px, 100%); height: 12px; border-radius: 999px; border: 2px dashed var(--as-chalk-dim); overflow: hidden; }
.ap-heat i { display: block; height: 100%; background: linear-gradient(90deg, var(--as-ember-deep), var(--as-ember), var(--as-ember-hot)); transform-origin: left; transform: scaleX(calc((var(--heat) - .06) / .94)); }
.ap-sign-lit { display: grid; justify-items: center; gap: 2px; }
.ap-sign-lit p { margin: 0; }
.ap-write-1 { font-family: var(--as-display); font-weight: 700; font-size: 32px; line-height: 1.1; color: var(--as-chalk-yellow); }
.ap-write-2 { font-size: 17px; color: var(--as-chalk-soft); }
@media (prefers-reduced-motion: no-preference) {
  .ap-cover.is-lit .ap-write, .ap-cover.is-lit .ap-open { animation: ap-chalk .6s var(--as-ease); }
  .ap-cover.is-lit .ap-write-2 { animation-duration: .8s; }
  .ap-cover.is-lit .ap-open { animation: ap-chalk .9s var(--as-ease), ap-glow 2s 1s ease-in-out infinite; }
}
.ap-open { min-height: 52px; margin-top: 14px; padding: 0 28px; border: 0; border-radius: 999px; background: var(--as-ember); color: var(--as-board-deep); font-size: 18px; font-weight: 700; cursor: pointer; box-shadow: 0 0 0 4px color-mix(in srgb, var(--as-ember) 30%, transparent); }
.ap-open:hover { background: var(--as-ember-hot); }
.ap-skip { position: absolute; top: 10px; left: 8px; z-index: 3; min-height: 44px; padding: 4px 10px; border: 0; background: none; color: var(--as-chalk-soft); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* Live: who is coming, the dot, the toast */
.ap-proof { display: inline-flex; align-items: center; gap: 12px; padding: 8px 14px 8px 10px; border-radius: 999px; background: color-mix(in srgb, var(--as-board-deep) 88%, transparent); color: var(--as-chalk); text-align: left; box-shadow: inset 0 0 0 1.5px var(--as-board-line); }
.ap-proof-text { display: grid; line-height: 1.2; }
.ap-proof { max-width: min(100%, calc(100vw - 24px)); box-sizing: border-box; }
.ap-proof-text { min-width: 0; }
.ap-faces { flex-shrink: 0; }
.ap-proof-text b { font-size: 15px; }
.ap-proof-text small { font-size: 13px; color: var(--as-chalk-soft); }
.ap-proof .ap-live { padding-left: 10px; border-left: 1px solid var(--as-board-line); }
.ap-hero .ap-proof { display: grid; justify-items: center; gap: 8px; padding: 12px 18px; border-radius: 16px; text-align: center; }
.ap-hero .ap-proof .ap-live { padding: 0; border: 0; }
.ap-faces { display: flex; padding-left: 8px; }
.ap-faces i { display: grid; place-items: center; width: 32px; height: 32px; margin-left: -8px; border-radius: 50%; background: var(--as-board); box-shadow: 0 0 0 2px var(--as-board-deep), inset 0 0 0 2px var(--tint); font: 700 20px/1 var(--as-hand); font-style: normal; color: var(--tint); }
.ap-proof.is-compact { padding: 0; background: none; box-shadow: none; gap: 8px; }
.ap-proof.is-compact .ap-faces i { width: 28px; height: 28px; font-size: 17px; }
.ap-proof.is-compact .ap-proof-text b { font-size: 14px; }
.ap-live { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: var(--as-chalk-green); white-space: nowrap; }
.ap-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.ap-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; opacity: .5; }
@media (prefers-reduced-motion: no-preference) { .ap-live i::after { animation: ap-ping 1.8s ease-out infinite; } }
.ap-head-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ap-table .ap-live { color: var(--as-cloth); }
.ap-toast-slot { position: fixed; left: 0; right: 0; bottom: var(--ap-toast-bottom, 16px); z-index: 50; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
.ap-toast { display: flex; align-items: center; gap: 12px; margin: 0; padding: 10px 18px 10px 12px; max-width: 360px; border-radius: 12px; border: 4px solid var(--as-wood); color: var(--as-chalk); box-shadow: 0 18px 30px -14px rgba(0,0,0,.7); }
.ap-toast > svg { flex: none; color: var(--as-chalk-yellow); }
.ap-toast span { display: grid; line-height: 1.25; text-align: left; }
.ap-toast b { font-size: 15px; }
.ap-toast small { font-size: 13px; color: var(--as-chalk-soft); }
@media (prefers-reduced-motion: no-preference) { .ap-toast { animation: ap-toast-in .5s var(--as-ease); } }

/* Hero: the chalkboard sign */
.ap-hero { position: relative; overflow: hidden; padding: 70px 26px 0; border-radius: 14px; border: 9px solid var(--as-wood); box-shadow: inset 0 0 0 2px var(--as-wood-dark), 0 20px 40px -24px rgba(0,0,0,.7); text-align: center; }
.ap-hero .ap-proof { margin-top: 18px; }
.ap-hero-lights { position: absolute; left: 0; top: -8px; width: 100%; height: 70px; overflow: visible; }
.ap-hero-host { margin: 0; font-family: var(--as-hand); font-size: 25px; color: var(--as-chalk-yellow); }
.ap-hero-title { margin: 4px 0 0; font-family: var(--as-display); font-weight: 700; font-size: clamp(44px, 13vw, 60px); line-height: .98; letter-spacing: .01em; }
.ap-hero-date { display: inline-grid; grid-template-columns: auto auto auto; align-items: center; gap: 12px; margin: 22px 0 0; font-family: var(--as-display); font-size: 22px; }
.ap-hero-date b { display: grid; place-items: center; width: 74px; height: 74px; border: 3px solid var(--as-chalk-pink); border-radius: 50%; font-size: 40px; font-weight: 700; color: var(--as-chalk-pink); transform: rotate(-4deg); }
.ap-hero-time { margin: 10px 0 0; font-size: 17px; font-weight: 700; }
.ap-hero-venue { margin: 2px 0 0; font-size: 17px; color: var(--as-chalk-soft); }
.ap-hero-lead { margin: 18px auto 0; max-width: 30ch; font-size: 17px; color: var(--as-chalk-soft); }
.ap-hero-everyone { display: inline-grid; justify-items: center; margin: 20px 0 0; font-family: var(--as-hand); font-weight: 700; font-size: 30px; line-height: 1.1; color: var(--as-chalk-blue); }
.ap-hero-grill { margin: 8px -26px 0; }
.ap-hero-grill svg { display: block; overflow: hidden; }

/* Kraft paper */
.ap-ticket, .ap-rsvp { position: relative; padding: 30px 24px 28px; border-radius: 4px; box-shadow: 0 16px 30px -20px rgba(40,20,0,.75); }
.ap-ticket { transform: rotate(-.6deg); }
.ap-ticket::before, .ap-rsvp::before { content: ''; position: absolute; left: 0; right: 0; top: -7px; height: 8px; background: radial-gradient(circle at 6px 8px, var(--as-kraft) 6px, transparent 6.5px) 0 0 / 12px 8px repeat-x; }
.ap-tape { position: absolute; top: -12px; left: 50%; width: 96px; height: 26px; transform: translateX(-50%) rotate(-3deg); background: color-mix(in srgb, var(--as-cloth-light) 70%, transparent); box-shadow: 0 1px 2px rgba(0,0,0,.15); }
.ap-countdown { margin: 0 0 18px; font-family: var(--as-hand); font-size: 32px; font-weight: 700; line-height: 1.1; color: var(--as-ember-deep); }
.ap-countdown b { font-size: 46px; }
.ap-when { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: center; }
.ap-date { display: grid; justify-items: center; width: 92px; padding: 8px 0 10px; border-radius: 8px; background: var(--as-board); color: var(--as-chalk-soft); line-height: 1; box-shadow: inset 0 0 0 3px var(--as-wood), 0 10px 18px -12px rgba(0,0,0,.8); }
.ap-date span { font-size: 13px; font-weight: 700; }
.ap-date b { margin: 4px 0 2px; font-family: var(--as-display); font-size: 46px; font-weight: 700; color: var(--as-chalk-pink); }
.ap-ticket h3 { margin: 0 0 2px; font-size: 14px; font-weight: 700; color: var(--as-ink-soft); }
.ap-ticket p { margin: 0; }
.ap-big { font-family: var(--as-display); font-size: 24px; font-weight: 700; line-height: 1.1; color: var(--as-ink); }
.ap-time { margin-top: 2px !important; font-size: 17px; font-weight: 700; color: var(--as-ember-deep); }
.ap-where { display: grid; grid-template-columns: 48px 1fr; gap: 14px; align-items: start; margin-top: 22px; padding-top: 20px; border-top: 2px dashed color-mix(in srgb, var(--as-kraft-dark) 55%, transparent); }
.ap-where-ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--as-board); color: var(--as-chalk-yellow); }
.ap-house { display: grid; gap: 14px; margin: 22px 0 0; padding: 20px 0 0; list-style: none; border-top: 2px dashed color-mix(in srgb, var(--as-kraft-dark) 55%, transparent); }
.ap-house li { display: grid; grid-template-columns: 24px 1fr; gap: 14px; align-items: start; }
.ap-house .ap-icon { margin-top: 2px; color: var(--as-ember-deep); }
.ap-house h3 { font-size: 16px; color: var(--as-ink); }
.ap-sub { color: var(--as-ink-soft); }
.ap-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.ap-actions.ap-two { display: grid; grid-template-columns: 1fr 1fr; }
.ap-actions.center { justify-content: center; }
.ap-link { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 46px; padding: 8px 14px; text-align: center; line-height: 1.2; border: 2px solid var(--as-ink); border-radius: 999px; background: transparent; color: var(--as-ink); font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; transition: background .2s, color .2s; }
.ap-link:hover, .ap-link.is-solid { background: var(--as-ink); color: var(--as-kraft-light); }

/* The board */
.ap-board { position: relative; padding: 26px 18px 22px; border-radius: 14px; border: 9px solid var(--as-wood); box-shadow: inset 0 0 0 2px var(--as-wood-dark), 0 20px 40px -24px rgba(0,0,0,.7); }
.ap-board-title { margin: 0; font-family: var(--as-display); font-weight: 700; font-size: 40px; line-height: 1; }
.ap-board-line { margin: 10px 0 0; color: var(--as-chalk-soft); font-size: 16px; }
.ap-missing { margin: 14px 0 0; padding: 10px 14px; border-radius: 10px; border: 2px dashed var(--as-ember); color: var(--as-chalk); font-size: 16px; }
.ap-missing b { color: var(--as-ember-hot); }
.ap-missing.is-done { border-color: var(--as-chalk-green); color: var(--as-chalk-green); }
.ap-slots { display: grid; margin: 14px 0 0; padding: 0; list-style: none; }
.ap-slot { display: grid; grid-template-columns: 44px 1fr auto; grid-template-areas: 'icon head tally' 'spots spots spots'; gap: 4px 10px; align-items: center; padding: 14px 0; border-top: 1px solid var(--as-board-line); }
.ap-slot-icon { grid-area: icon; color: var(--tint); }
.ap-slot-head { grid-area: head; min-width: 0; }
.ap-slot-head h3 { margin: 0; font-family: var(--as-display); font-size: 23px; font-weight: 700; line-height: 1.1; color: var(--tint); }
.ap-slot-head p { margin: 2px 0 0; font-size: 14px; line-height: 1.3; color: var(--as-chalk-soft); }
.ap-tally { grid-area: tally; font-family: var(--as-hand); font-size: 22px; font-weight: 700; color: var(--as-chalk-soft); white-space: nowrap; }
.ap-slot.is-full .ap-tally { color: var(--as-chalk-green); }
.ap-spots { grid-area: spots; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.ap-spot { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; min-width: 76px; padding: 4px 14px; border-radius: 10px; font-family: var(--as-hand); font-size: 23px; font-weight: 700; line-height: 1; }
.ap-spot.is-taken { border: 2px solid color-mix(in srgb, var(--as-chalk) 40%, transparent); color: var(--as-chalk); }
.ap-spot.is-taken.is-maybe { border-style: dashed; color: var(--as-chalk-soft); }
.ap-spot.is-mine { border: 2px solid var(--as-ember); background: color-mix(in srgb, var(--as-ember) 22%, transparent); color: var(--as-ember-hot); cursor: pointer; }
.ap-spot.is-mine.is-picked { border-style: dashed; }
.ap-spot.is-mine span { font-family: var(--as-text); font-size: 18px; opacity: .8; }
.ap-spot.is-free { border: 2px dashed var(--as-chalk-yellow); background: none; color: var(--as-chalk-yellow); font-family: var(--as-text); font-size: 15px; font-weight: 700; cursor: pointer; transition: background .2s; }
.ap-spot.is-free:hover { background: color-mix(in srgb, var(--as-chalk-yellow) 14%, transparent); }
.ap-spot.is-empty { border: 2px dashed var(--as-board-line); min-width: 52px; }
.ap-spot:disabled { opacity: .5; cursor: default; }
.ap-board-note { min-height: 1.4em; margin: 10px 0 0; font-family: var(--as-hand); font-size: 22px; color: var(--as-chalk-yellow); }
.ap-board-cta { margin-top: 4px; }
@media (prefers-reduced-motion: no-preference) { .ap-spot.is-fresh { animation: ap-pop .7s var(--as-ease); } .ap-place.is-fresh { animation: ap-drop .8s var(--as-ease); } }

/* Reply */
.ap-rsvp { transform: rotate(.4deg); }
.ap-h2 { margin: 0; font-family: var(--as-display); font-weight: 700; font-size: 38px; line-height: 1.02; color: var(--as-ink); }
.ap-section-line { margin: 8px 0 0; color: var(--as-ink-soft); }
.ap-form { display: grid; gap: 20px; margin-top: 22px; }
.ap-field { display: grid; gap: 7px; }
.ap-field > span, .ap-field > label, .ap-label { font-size: 16px; font-weight: 700; color: var(--as-ink); }
.ap-field small, .ap-label small { font-size: 14px; font-weight: 400; color: var(--as-ink-soft); }
.ap-input { width: 100%; padding: 13px 15px; border: 2px solid color-mix(in srgb, var(--as-kraft-dark) 60%, transparent); border-radius: 10px; background: var(--as-kraft-light); color: var(--as-ink); font-size: 17px; }
.ap-input::placeholder { color: color-mix(in srgb, var(--as-ink-soft) 70%, transparent); }
.ap-input:focus { outline: none; border-color: var(--as-ink); }
textarea.ap-input { min-height: 88px; resize: vertical; }
.ap-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ap-choice button { display: grid; justify-items: center; gap: 4px; min-height: 76px; padding: 12px 6px; border: 2px solid color-mix(in srgb, var(--as-kraft-dark) 60%, transparent); border-radius: 12px; background: var(--as-kraft-light); color: var(--as-ink); font-size: 15px; font-weight: 700; line-height: 1.2; cursor: pointer; }
.ap-choice svg { width: 30px; height: 30px; color: var(--as-ember-deep); }
.ap-choice button[aria-checked='true'] { background: var(--as-board); border-color: var(--as-board); color: var(--as-chalk); }
.ap-choice button[aria-checked='true'] svg { color: var(--as-ember); }
.ap-group { display: grid; gap: 8px; }
.ap-group .ap-label + .ap-counter { margin-top: 0; }
.ap-group .ap-label:not(:first-child) { margin-top: 10px; }
.ap-counter { display: flex; align-items: center; justify-content: space-between; padding: 7px 7px 7px 15px; border-radius: 12px; background: var(--as-kraft-light); font-weight: 700; }
.ap-counter-ctrl { display: flex; align-items: center; gap: 6px; }
.ap-counter-ctrl button { width: 44px; height: 44px; border: 0; border-radius: 10px; background: var(--as-board); color: var(--as-chalk); font-size: 20px; cursor: pointer; }
.ap-counter-ctrl button:disabled { opacity: .3; cursor: default; }
.ap-counter-ctrl output { min-width: 28px; text-align: center; font-size: 18px; }
.ap-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ap-chip { --as-board: var(--as-kraft-light); display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 7px 14px 7px 10px; border: 2px solid color-mix(in srgb, var(--as-kraft-dark) 60%, transparent); border-radius: 999px; background: var(--as-kraft-light); color: var(--as-ink); font-size: 15px; font-weight: 700; cursor: pointer; }
.ap-chip[aria-pressed='true'] { --as-board: var(--as-board-deep); background: var(--as-board); border-color: var(--as-board); color: var(--as-chalk); }
.ap-chip:disabled { cursor: default; opacity: .6; }
.ap-chip:disabled span { text-decoration: line-through; }
.ap-chip small { font-size: 12px !important; }
.ap-error, .ap-note { margin: 0; padding: 11px 14px; border-radius: 10px; background: var(--as-kraft-light); color: var(--as-ink); font-size: 15px; box-shadow: inset 4px 0 0 var(--as-ember-deep); }
.ap-note { margin-top: 12px; }
.ap-primary { width: 100%; padding: 16px; border: 0; border-radius: 999px; background: var(--as-ember-deep); color: var(--as-cloth-light); font-size: 18px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 20px -12px var(--as-ember-deep); }
.ap-primary:hover { background: var(--as-brick-dark); }
.ap-primary:disabled { opacity: .65; cursor: wait; }
.ap-text-btn { justify-self: center; padding: 8px; border: 0; background: none; color: var(--as-ink); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.ap-done { display: grid; justify-items: center; text-align: center; }
.ap-stamp { position: relative; display: grid; place-items: center; width: 84px; height: 84px; margin-bottom: 14px; border: 3px solid var(--as-ember-deep); border-radius: 50%; color: var(--as-ember-deep); transform: rotate(-10deg); }
@media (prefers-reduced-motion: no-preference) { .ap-done.is-fresh .ap-stamp { animation: ap-stamp .5s cubic-bezier(.3,1.6,.5,1); } }
.ap-embers { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; }
.ap-embers i { position: absolute; left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 50%; background: var(--as-ember-hot); box-shadow: 0 0 6px 1px var(--as-ember); opacity: 0; animation: ap-ember 1.3s var(--delay, 0s) cubic-bezier(.2,.7,.3,1) forwards; }
@keyframes ap-ember { 0% { opacity: 1; transform: translate(0, 0) scale(1.2); } 75% { opacity: .9; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.4); } }
.ap-stamp.is-no { border-color: var(--as-ink-soft); color: var(--as-ink-soft); }
.ap-summary { width: 100%; margin: 22px 0 0; padding: 2px 16px; border-radius: 10px; background: var(--as-kraft-light); text-align: left; }
.ap-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; font-size: 15px; }
.ap-summary div + div { border-top: 2px dashed color-mix(in srgb, var(--as-kraft-dark) 45%, transparent); }
.ap-summary dt { flex: none; color: var(--as-ink-soft); }
.ap-summary dd { margin: 0; text-align: right; font-weight: 700; }
.ap-done .ap-actions { margin-top: 18px; }

/* Around the table: place cards on the tablecloth */
.ap-table { padding: 22px 18px 24px; border-radius: 16px; background: color-mix(in srgb, var(--as-cloth-light) 88%, transparent); box-shadow: 0 16px 30px -22px rgba(60,10,0,.7); }
.ap-table-title { margin: 0; font-family: var(--as-display); font-weight: 700; font-size: 34px; line-height: 1; color: var(--as-cloth); }
.ap-table-line { margin: 6px 0 0; color: var(--as-ink-soft); }
.ap-cards { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.ap-place { display: inline-grid; justify-items: center; padding: 8px 16px 6px; border-radius: 3px; background: var(--as-kraft-light); border-bottom: 4px solid var(--as-kraft-dark); font-family: var(--as-hand); font-size: 25px; font-weight: 700; line-height: 1; color: var(--as-ink); transform: rotate(var(--tilt)); box-shadow: 0 6px 10px -8px rgba(0,0,0,.6); }
.ap-place.is-maybe { background: transparent; border: 2px dashed var(--as-kraft-dark); color: var(--as-ink-soft); }
.ap-place.is-you { background: var(--as-board); color: var(--as-ember-hot); border-bottom-color: var(--as-ember); }
.ap-place small { font-family: var(--as-text); font-size: 12px; font-weight: 700; }
.ap-card-empty { margin: 0; font-family: var(--as-hand); font-size: 24px; color: var(--as-ink-soft); }
.ap-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 18px; }
.ap-stats div { display: grid; padding: 12px 14px; border-radius: 12px; background: var(--as-board); color: var(--as-chalk); }
.ap-stats b { font-family: var(--as-display); font-size: 32px; line-height: 1; }
.ap-stats span { font-size: 14px; color: var(--as-chalk-soft); }
.ap-foot { margin: 0; padding: 16px 20px 8px; border-radius: 14px; background: color-mix(in srgb, var(--as-cloth-light) 88%, transparent); text-align: center; color: var(--as-ink); }
.ap-foot p { margin: 0 0 6px; font-family: var(--as-hand); font-size: 26px; font-weight: 700; }
.ap-foot a { color: var(--as-ink); font-weight: 700; }
.ap-unlock { display: block; margin: 10px auto 0; padding: 6px 10px; border: 0; background: none; color: var(--as-ink-soft); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.ap-sticky { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px calc(12px + env(safe-area-inset-bottom)); border-top: 5px solid var(--as-wood); color: var(--as-chalk); box-shadow: 0 -14px 30px -18px rgba(0,0,0,.7); }
@media (prefers-reduced-motion: no-preference) { .ap-sticky { animation: ap-rise .45s var(--as-ease); } }
.ap-sticky-btn { flex: none; display: inline-flex; align-items: center; gap: 8px; min-height: 52px; padding: 0 24px 0 18px; border: 0; border-radius: 999px; background: var(--as-ember); color: var(--as-board-deep); font-size: 17px; font-weight: 700; cursor: pointer; }

/* Made with Kunobi: a kraft luggage tag, for guests only */
.ap-made { position: relative; display: grid; justify-items: center; gap: 10px; width: min(320px, 100%); margin: 22px auto 6px; padding: 26px 20px 20px; border-radius: 6px 6px 14px 14px; text-align: center; box-shadow: 0 14px 24px -18px rgba(40,20,0,.8); transform: rotate(-1.5deg); }
.ap-made-hole { position: absolute; top: 9px; left: 50%; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--as-cloth-light); box-shadow: inset 0 0 0 2px var(--as-kraft-dark); }
.ap-made p { margin: 0; font-family: var(--as-hand); font-size: 24px; font-weight: 700; line-height: 1.15; color: var(--as-ink); }
.ap-made-btn { display: inline-flex; align-items: center; min-height: 46px; padding: 0 24px; border-radius: 999px; background: var(--as-board); color: var(--as-chalk); font-family: var(--as-text); font-size: 16px; font-weight: 700; text-decoration: none; }
.ap-made-btn:hover { background: var(--as-board-deep); }

@keyframes ap-chalk { from { transform: translateY(10px) rotate(-1.5deg) scale(.96); } to { transform: none; } }
@keyframes ap-rise { from { transform: translateY(100%); } to { transform: none; } }
@keyframes ap-stamp { from { transform: rotate(-10deg) scale(1.7); } to { transform: rotate(-10deg) scale(1); } }
@keyframes ap-glow { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--as-ember) 50%, transparent), 0 10px 20px -10px rgba(0,0,0,.8); } 50% { box-shadow: 0 0 0 12px color-mix(in srgb, var(--as-ember) 0%, transparent), 0 10px 20px -10px rgba(0,0,0,.8); } }
@keyframes ap-ping { from { transform: scale(.5); opacity: .7; } to { transform: scale(1.6); opacity: 0; } }
@keyframes ap-toast-in { from { transform: translateY(24px) rotate(-2deg); } to { transform: none; } }
@keyframes ap-pop { 0% { transform: scale(.3) rotate(-12deg); } 60% { transform: scale(1.12) rotate(3deg); } 100% { transform: none; } }
@keyframes ap-drop { 0% { transform: translateY(-60px) rotate(-14deg); } 65% { transform: translateY(4px) rotate(calc(var(--tilt) + 3deg)); } 100% { transform: rotate(var(--tilt)); } }
@media (min-width: 900px) {
  .ap-cover { grid-template-columns: 1fr minmax(0, 560px) minmax(0, 520px) 1fr; grid-template-rows: 1fr auto 1fr; column-gap: 32px; }
  .ap-fanzone { grid-column: 1 / 3; grid-row: 1 / -1; margin: 0; }
  .ap-fanzone svg { inset: 0 -40px 0 0; width: calc(100% + 40px); }
  .ap-cover-head { grid-column: 3; grid-row: 1; align-self: end; justify-items: start; text-align: left; padding: 40px 0 0; }
  .ap-cover-title { font-size: 84px; }
  .ap-sign { grid-column: 3; grid-row: 2; margin: 22px 0 0; }
  .ap-column { display: grid; grid-template-columns: 440px minmax(0, 1fr); gap: 24px; width: min(1080px, 100%); align-items: start; }
  .ap-side, .ap-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
  .ap-sticky { left: auto; right: 20px; bottom: 20px; border: 5px solid var(--as-wood); border-radius: 999px; padding: 8px 8px 8px 18px; }
}
`
