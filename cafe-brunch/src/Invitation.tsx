import * as React from 'react'
import { edit } from 'kunobi'
import type { CafeBrunchOrdersStore } from '../types/cafe-brunch-orders.store'
import { LiveDot, LiveToast, RAIL_CSS, Ticket } from './Rail'
import { ART_CSS, Bean, DRINK_COLOR, DrinkIcon, MilkIcon, PaperCup, PastryIcon, Stamp, SteamingCup } from './art'
import { DRINKS, MILKS, NO_MILK, PASTRIES, STORE, ago, calendarFile, copyText, dayParts, daysUntil, directions, firstName, googleCalendar, longDate, menuItem, numericDate, orders, shortDate, ticketNo, time, useCounterSounds, useLiveFeed, useNow, useOrdersStore, useReducedMotion, whatsapp } from './party'
import type { Drink, Milk, Order, Party, Pastry, Rsvp } from './party'

/*
 * The invitation guests open from a web link. The cover is the café itself: an awning, the
 * letterboard with the event, who has already ordered, and a little thermal printer on the
 * counter that prints the invitation as a receipt; the guest tears it off and the café opens:
 * the details, and the counter where replying is placing an order (a drink, a milk, a pastry, a
 * name on the cup). Each order is the guest's own row of the `cafe-brunch-orders` store and hangs
 * as a ticket on the order rail; other guests' orders drop onto it live while the page is open.
 * Of the others, the store's rules give only the cup name and the order.
 */

type W = Record<string, any>
type Sounds = ReturnType<typeof useCounterSounds>

interface Form {
  name: string
  cup: string
  rsvp: Rsvp | ''
  drink: Drink | ''
  milk: Milk
  pastry: Pastry | ''
  friends: number
  diet: string
  note: string
}

const EMPTY: Form = { name: '', cup: '', rsvp: '', drink: '', milk: 'whole', pastry: '', friends: 0, diet: '', note: '' }
const fromOrder = (o: Order): Form => ({ name: o.name, cup: o.cup, rsvp: o.rsvp, drink: o.drink, milk: o.milk, pastry: o.pastry, friends: o.friends, diet: o.diet, note: o.note })

/** The receipt the printer prints: the invitation as a café ticket. */
function Receipt({ party, w, locale, number }: { party: Party; w: W; locale: string; number: string }) {
  const tz = party.timeZone
  const lines = w.receiptItems as string[]
  return (
    <div className="cf-receipt">
      <p className="cf-r-shop">{party.cafe}</p>
      <p className="cf-r-sub">{w.receiptKicker}</p>
      <p className="cf-r-addr">{party.address}</p>
      <hr />
      <p className="cf-r-row"><span>{numericDate(party.start, locale, tz)}</span><span>{time(party.start, locale, tz)}</span></p>
      <p className="cf-r-row"><span>{w.receiptOrder}</span><span>#{number}</span></p>
      <p className="cf-r-row"><span>{w.receiptTable}</span><span>{w.receiptYou}</span></p>
      <hr />
      {lines.map((line, i) => (
        <p key={i} className="cf-r-row"><span>1 × {line}</span><span>{w.receiptFree}</span></p>
      ))}
      <hr />
      <p className="cf-r-row cf-r-total"><span>{w.receiptTotal}</span><span>{w.receiptOnHouse}</span></p>
      <p className="cf-r-note">{w.receiptReply({ date: shortDate(party.rsvpBy, locale, tz) })}</p>
      <div className="cf-r-bars" aria-hidden="true">
        {Array.from({ length: 38 }, (_, i) => <i key={i} style={{ width: `${1 + ((i * 7) % 4)}px` }} />)}
      </div>
      <p className="cf-r-thanks">{w.receiptThanks({ host: party.host })}</p>
      <p className="cf-r-tear" aria-hidden="true"><span>✂</span> {w.tearLine}</p>
    </div>
  )
}

/** The opener: the café's front, and a thermal printer on the counter that prints the invitation. */
function PrinterOpener({ party, w, locale, onOpen, sounds, reduced, sign }: { party: Party; w: W; locale: string; onOpen: () => void; sounds: Sounds; reduced: boolean; sign: React.ReactNode }) {
  const [stage, setStage] = React.useState<'idle' | 'printing' | 'printed' | 'torn'>('idle')
  const [height, setHeight] = React.useState(0)
  const paperRef = React.useRef<HTMLDivElement>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const drag = React.useRef<{ x: number; y: number } | null>(null)
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const print = () => {
    if (stage !== 'idle') return
    const full = paperRef.current?.offsetHeight ?? 520
    const seconds = reduced ? 0.01 : 2.8
    setStage('printing')
    sounds.print(seconds)
    const t0 = Date.now()
    // Thermal printers feed in small steps: the paper advances line by line, not smoothly. A
    // timer, not animation frames, so it also finishes in a tab the guest has switched away from.
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / (seconds * 1000))
      setHeight((Math.round(k * 48) / 48) * full)
      if (k < 1) timers.current.push(setTimeout(tick, 55))
      else setStage('printed')
    }
    tick()
  }
  const tear = () => {
    if (stage !== 'printed') return
    sounds.tear()
    setStage('torn')
    timers.current.push(setTimeout(onOpen, reduced ? 150 : 1100))
  }
  const onPointerDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY } }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 36) { drag.current = null; tear() }
  }

  return (
    <div className={`cf-opener is-${stage}`}>
      <div className="cf-awning" aria-hidden="true" />
      <div className="cf-op-sign">{sign}</div>
      <div className="cf-op-stage">
        <div className="cf-printer-unit">
          <div className="cf-paper-wrap" style={{ height: stage === 'idle' ? 0 : stage === 'printing' ? height : undefined }}>
            <div
              ref={paperRef}
              className="cf-paper"
              role={stage === 'printed' ? 'button' : undefined}
              tabIndex={stage === 'printed' ? 0 : -1}
              aria-label={stage === 'printed' ? w.tearLabel : undefined}
              onClick={tear}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tear() } }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => { drag.current = null }}
            >
              <Receipt party={party} w={w} locale={locale} number="042" />
            </div>
          </div>
          <div className="cf-printer">
            <div className="cf-printer-slot" />
            <div className="cf-printer-face">
              <span className={`cf-led ${stage === 'printing' ? 'is-busy' : ''}`} />
              <span className="cf-printer-brand">{party.cafe}</span>
              <button type="button" className="cf-printer-btn" onClick={print} disabled={stage !== 'idle'} aria-label={w.printLabel}>
                <span />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="cf-op-counter">
        <div className="cf-op-hint" aria-live="polite">
          {stage === 'idle' && <button type="button" className="cf-op-cta" onClick={print}>{w.printCta}</button>}
          {stage === 'printing' && <p>{w.printing}</p>}
          {stage === 'printed' && <button type="button" className="cf-op-cta" onClick={tear}>{w.tearCta}</button>}
        </div>
        <button type="button" className="cf-skip" onClick={onOpen}>{w.skip}</button>
      </div>
    </div>
  )
}

/** The café's letterboard: cream plastic letters pressed into dark felt. */
function Letterboard({ lines, className = '' }: { lines: string[]; className?: string }) {
  return (
    <div className={`cf-board ${className}`} role="img" aria-label={lines.join(' ')}>
      {lines.map((line, i) => (
        <p key={i} aria-hidden="true">
          {line.toUpperCase().split(/\s+/).map((word, j) => (
            <span key={j} className="cf-word">
              {Array.from(word).map((ch, k) => (
                <span key={k} style={{ '--r': `${(((i * 13 + j * 5 + k * 7) % 5) - 2) * 0.7}deg`, '--y': `${(((i * 5 + j + k * 3) % 3) - 1) * 0.8}px` } as React.CSSProperties}>{ch}</span>
              ))}
            </span>
          ))}
        </p>
      ))}
    </div>
  )
}

/** Past this, "how long ago" reads stale next to the live dot, so only the name shows. */
const RECENT_MS = 2 * 24 * 60 * 60 * 1000

/** Who has already ordered: their cups' initials, how many are coming and the latest order. */
function LiveProof({ rows, coming, live, w, locale, now, compact = false }: { rows: Order[]; coming: number; live: boolean; w: W; locale: string; now: number; compact?: boolean }) {
  const latest = rows.filter((r) => r.rsvp !== 'no').sort((a, b) => (b.at || '').localeCompare(a.at || ''))
  return (
    <div className={`cf-proof ${compact ? 'is-compact' : ''}`}>
      {latest.length > 0 && (
        <span className="cf-faces" aria-hidden="true">
          {latest.slice(0, 5).map((r) => (
            <i key={r.id} style={{ '--sleeve': DRINK_COLOR[r.drink] } as React.CSSProperties}>{r.cup.slice(0, 1).toUpperCase()}</i>
          ))}
        </span>
      )}
      <span className="cf-proof-text">
        <b>{coming ? w.proofComing({ count: coming }) : w.proofEmpty}</b>
        {!compact && latest[0]?.at && <small>{(now - Date.parse(latest[0].at) < RECENT_MS ? w.proofLast({ name: latest[0].cup, ago: ago(latest[0].at, now, locale) }) : w.proofLastName({ name: latest[0].cup }))}</small>}
      </span>
      {live && <LiveDot label={w.live} />}
    </div>
  )
}

/** The closing card for guests: who made the invitation, and a way to make one. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="cf-made">
      <Bean size={20} className="cf-made-bean" />
      <p>{w.madeWith}</p>
      <a className="cf-made-btn" href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** Coffee beans and sugar cubes flying out of the stamp when an order is placed. */
function Burst() {
  return (
    <span className="cf-burst" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + 0.3
        const r = 90 + (i % 3) * 34
        return <i key={i} className={i % 3 === 0 ? 'sugar' : ''} style={{ '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r - 30}px`, '--rot': `${(i * 67) % 360}deg` } as React.CSSProperties} />
      })}
    </span>
  )
}

const ICONS: Record<string, React.ReactNode> = {
  calendar: <><rect x="4" y="6" width="16" height="14" rx="2.5" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></>,
  pin: <><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  door: <><path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21M3.5 21h17" /><circle cx="14.5" cy="12.5" r=".9" fill="currentColor" /></>,
  wear: <><path d="M8.5 3.5 4 6l1.8 4.2L8 9.4V20h8V9.4l2.2.8L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0Z" /></>,
  bring: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2" /><path d="M12 3.5a8.5 8.5 0 0 1 6 2.5" /></>,
}
function Icon({ name }: { name: string }) {
  return (
    <svg className="cf-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] ?? ICONS.bring}
    </svg>
  )
}

function Counter({ label, value, min = 0, max = 6, onChange, less, more }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string }) {
  return (
    <div className="cf-counter">
      <span>{label}</span>
      <div className="cf-counter-ctrl">
        <button type="button" aria-label={`${less}: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`${more}: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest: boolean }) {
  const { data, status } = useOrdersStore()
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const sounds = useCounterSounds(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>('cover')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [cupTouched, setCupTouched] = React.useState(false)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [justPlaced, setJustPlaced] = React.useState(false)
  // The guest's order as they sent it, shown at once while the counter confirms it.
  const [pending, setPending] = React.useState<Order | null>(null)
  const [orderInView, setOrderInView] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const orderRef = React.useRef<HTMLElement>(null)
  const railRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const stored = React.useMemo(() => orders(data), [data])
  const saved = actorId ? stored.find((r) => r.id === actorId) : undefined
  const all = React.useMemo(() => (pending ? [...stored.filter((r) => r.id !== pending.id), pending] : stored), [stored, pending])
  const mine = pending ?? saved
  const showForm = !mine || editing
  const feed = useLiveFeed(stored, open, actorId)

  React.useEffect(() => {
    if (pending && saved && saved.at === pending.at) setPending(null)
  }, [pending, saved])

  React.useEffect(() => {
    const el = orderRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setOrderInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const startTime = time(party.start, locale, tz)
  const hours = w.fromTo({ start: startTime, end: time(party.end, locale, tz) })
  const day = dayParts(party.start, locale, tz)
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(party.start, now)
  const calTitle = w.calendarTitle({ host: party.host })
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const setName = (name: string) => setForm((f) => ({ ...f, name, cup: cupTouched ? f.cup : firstName(name) }))
  const setDrink = (drink: Drink) => setForm((f) => ({ ...f, drink, milk: NO_MILK.includes(drink) ? 'none' : f.milk === 'none' ? 'whole' : f.milk }))
  const going = form.rsvp === 'yes' || form.rsvp === 'maybe'

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (going && !form.drink) return setError(w.errDrink)
    if (going && !form.pastry) return setError(w.errPastry)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    const row = {
      name: form.name.trim(),
      cup: (form.cup.trim() || firstName(form.name)).slice(0, 14),
      rsvp: form.rsvp as Rsvp,
      drink: (form.drink || 'flatwhite') as Drink,
      milk: NO_MILK.includes(form.drink as Drink) ? 'none' : form.milk,
      pastry: (form.pastry || 'croissant') as Pastry,
      friends: going ? form.friends : 0,
      diet: going ? form.diet.trim() : '',
      note: form.note.trim(),
      at: new Date().toISOString(),
    } satisfies Omit<Order, 'id'>
    // The ticket prints at once; if the counter refuses it, the form comes back with the reason.
    setError('')
    setSaving(true)
    setPending({ id, ...row })
    setEditing(false)
    setJustPlaced(true)
    sounds.print(0.9)
    setTimeout(() => sounds.ding(), 950)
    setTimeout(() => toSection(orderRef.current), 50)
    const result = (await edit(STORE, (draft: CafeBrunchOrdersStore) => { draft.guests[id] = row })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setPending(null)
      setJustPlaced(false)
      setEditing(true)
      setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) { setForm(fromOrder(mine)); setCupTouched(true) }
    setEditing(true)
    setJustPlaced(false)
  }

  const hanging = all.filter((r) => r.rsvp !== 'no')
  const numberOf = (o: Order) => ticketNo(all.findIndex((r) => r.id === o.id))
  const counted = (key: 'coming' | 'maybe' | 'friends', fallback: number) => (pending ? fallback : status.totals?.[key] ?? fallback)
  const coming = counted('coming', all.filter((r) => r.rsvp === 'yes').length)
  const maybes = counted('maybe', all.filter((r) => r.rsvp === 'maybe').length)
  const friends = counted('friends', all.filter((r) => r.rsvp === 'yes').reduce((n, r) => n + r.friends, 0))
  const board = (w.board as string[]).map((line) => line.replace('{{host}}', party.host))
  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.rsvp]],
        ...(mine.rsvp !== 'no'
          ? ([
              [w.sumDrink, `${menuItem(party.drinks, mine.drink).name}${NO_MILK.includes(mine.drink) || mine.milk === 'none' ? '' : `, ${w.milkShort[mine.milk]}`}`],
              [w.sumPastry, menuItem(party.pastries, mine.pastry).name],
              ...(mine.friends ? [[w.sumFriends, String(mine.friends)]] : []),
              ...(mine.diet ? [[w.sumDiet, mine.diet]] : []),
            ] as [string, string][])
          : []),
        ...(mine.note ? ([[w.sumNote, mine.note]] as [string, string][]) : []),
      ]
    : []
  const sticky = stage === 'open' && !mine && !orderInView

  return (
    <div className="cf cf-inv" ref={rootRef} style={{ '--cf-toast-bottom': sticky ? '92px' : '16px' } as React.CSSProperties}>
      <style>{ART_CSS + RAIL_CSS + CSS}</style>
      <button type="button" className={`cf-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>

      {stage === 'cover' ? (
        <PrinterOpener
          party={party} w={w} locale={locale} sounds={sounds} reduced={reduced}
          onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }}
          sign={
            <>
              <p className="cf-op-from">{w.from({ host: party.hosts })}</p>
              <Letterboard lines={board} className="is-cover" />
              <p className="cf-op-when">{when}, {startTime}</p>
              <LiveProof rows={all} coming={coming} live={open} w={w} locale={locale} now={now} />
            </>
          }
        />
      ) : (
        <div className="cf-col">
          <header className="cf-hero">
            <Letterboard lines={board} />
            <div className="cf-hero-cup">
              <SteamingCup size={150} />
              {days > 0 && <Stamp className="cf-hero-stamp" text={w.stampDoors} sub={w.stampDays({ count: days })} size={104} />}
            </div>
            <p className="cf-hero-when">{when}<br />{hours}</p>
            <LiveProof rows={all} coming={coming} live={open} w={w} locale={locale} now={now} />
            <p className="cf-lead">{party.welcome}</p>
            {days <= 0 && <p className="cf-today">{days === 0 ? w.today : w.thanksAfter}</p>}
          </header>

          <section className="cf-card cf-info">
            <h2 className="cf-h2">{w.infoTitle}</h2>
            <div className="cf-when">
              <div className="cf-date" aria-hidden="true">
                <span>{day.month}</span>
                <b>{day.day}</b>
                <span>{day.weekday}</span>
              </div>
              <div className="cf-when-text">
                <h3>{w.when}</h3>
                <p className="cf-cap cf-big">{when}</p>
                <p className="cf-time">{hours}</p>
              </div>
            </div>
            <div className="cf-actions cf-two">
              <a className="cf-link" href={calendarFile(party, calTitle, party.welcome)} download="cafe-brunch.ics"><Icon name="calendar" />{w.addCalendar}</a>
              <a className="cf-link" href={googleCalendar(party, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
            </div>
            <div className="cf-where">
              <span className="cf-where-ico"><Icon name="pin" /></span>
              <div>
                <h3>{w.where}</h3>
                <p className="cf-big">{party.venue}</p>
                <p className="cf-sub">{party.address}</p>
              </div>
            </div>
            <div className="cf-actions cf-two">
              <a className="cf-link" href={directions(party)} target="_blank" rel="noreferrer"><Icon name="pin" />{w.directions}</a>
              <button type="button" className="cf-link" onClick={async () => { if (await copyText(party.address)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
            </div>
            <ul className="cf-house">
              {party.details.map((d) => (
                <li key={d.id}>
                  <Icon name={d.id} />
                  <div><h3>{d.title}</h3><p>{d.text}</p></div>
                </li>
              ))}
            </ul>
          </section>

          <section className={`cf-order ${showForm ? '' : 'is-done'}`} ref={orderRef} id="cf-order">
            {showForm ? (
              <>
                <h2 className="cf-h2 on-wall">{w.orderTitle}</h2>
                <p className="cf-section-line">{w.orderLine({ date: rsvpDate })}</p>
                {status.status === 'opening' && <p className="cf-note">{w.connectingShort}</p>}
                {open && status.canEdit === false && <p className="cf-note">{w.readOnly}</p>}
                <form className="cf-form" onSubmit={(e) => e.preventDefault()} noValidate>
                  <div className="cf-cupline">
                    <PaperCup name={form.cup || firstName(form.name)} drink={form.drink} size={104} className="cf-cup-preview" />
                    <div className="cf-cup-fields">
                      <div className="cf-field">
                        <label htmlFor="cf-name">{w.yourName}</label>
                        <input id="cf-name" className="cf-input" value={form.name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      </div>
                      <div className="cf-field">
                        <label htmlFor="cf-cup">{w.cupName}</label>
                        <input id="cf-cup" className="cf-input cf-hand-input" maxLength={14} value={form.cup} onChange={(e) => { setCupTouched(true); set('cup', e.target.value) }} placeholder={w.cupPlaceholder} />
                        <small>{w.cupNote}</small>
                      </div>
                    </div>
                  </div>

                  <div className="cf-field">
                    <span id="cf-coming">{w.coming}</span>
                    <div className="cf-choice" role="radiogroup" aria-labelledby="cf-coming">
                      {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                        <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>{w.rsvp[r]}</button>
                      ))}
                    </div>
                  </div>

                  {going && (
                    <div className="cf-menu-pick">
                      <div className="cf-menu">
                        <h3 id="cf-drinks">{w.drinksTitle}</h3>
                        <div role="radiogroup" aria-labelledby="cf-drinks">
                          {DRINKS.map((id) => {
                            const item = menuItem(party.drinks, id)
                            return (
                              <button key={id} type="button" role="radio" aria-checked={form.drink === id} className="cf-menu-row" onClick={() => setDrink(id)}>
                                <DrinkIcon drink={id} size={36} />
                                <span><b>{item.name}</b><small>{item.note}</small></span>
                                <i aria-hidden="true" />
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {form.drink && !NO_MILK.includes(form.drink) && (
                        <div className="cf-field">
                          <span id="cf-milk">{w.milkTitle}</span>
                          <div className="cf-pills" role="radiogroup" aria-labelledby="cf-milk">
                            {MILKS.map((m) => (
                              <button key={m} type="button" role="radio" aria-checked={form.milk === m} onClick={() => set('milk', m)}>
                                <MilkIcon milk={m} size={24} />{w.milk[m]}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="cf-menu">
                        <h3 id="cf-pastries">{w.pastriesTitle}</h3>
                        <div role="radiogroup" aria-labelledby="cf-pastries">
                          {PASTRIES.map((id) => {
                            const item = menuItem(party.pastries, id)
                            return (
                              <button key={id} type="button" role="radio" aria-checked={form.pastry === id} className="cf-menu-row" onClick={() => set('pastry', id)}>
                                <PastryIcon pastry={id} size={36} />
                                <span><b>{item.name}</b><small>{item.note}</small></span>
                                <i aria-hidden="true" />
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <Counter label={w.friends} value={form.friends} onChange={(v) => set('friends', v)} less={w.less} more={w.more} />
                      {form.friends > 0 && <p className="cf-hint">{w.friendsHint}</p>}
                      <div className="cf-field">
                        <label htmlFor="cf-diet">{w.diet} <small>({w.optional})</small></label>
                        <input id="cf-diet" className="cf-input" value={form.diet} onChange={(e) => set('diet', e.target.value)} placeholder={w.dietPlaceholder} />
                      </div>
                    </div>
                  )}

                  <div className="cf-field">
                    <label htmlFor="cf-note">{w.note({ host: party.host })} <small>({w.optional})</small></label>
                    <textarea id="cf-note" className="cf-input" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder={w.notePlaceholder} />
                    <small>{w.noteNote}</small>
                  </div>
                  {error && <p className="cf-error" role="alert">{error}</p>}
                  {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                  <button type="button" className="cf-primary" onClick={send} disabled={saving}>
                    {saving ? w.saving : form.rsvp === 'no' ? w.sendNo : w.place}
                  </button>
                  {editing && <button type="button" className="cf-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                </form>
              </>
            ) : (
              mine && (
                <div className={`cf-done ${justPlaced ? 'is-fresh' : ''}`}>
                  <div className="cf-done-ticket">
                    <p className="cf-r-shop">{party.cafe}</p>
                    <p className="cf-r-row"><span>{w.receiptOrder}</span><span>#{numberOf(mine)}</span></p>
                    <hr />
                    <p className="cf-done-cup">{mine.cup}</p>
                    <dl className="cf-summary">
                      {summary.map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                    <Stamp className="cf-done-stamp" text={mine.rsvp === 'no' ? w.stampNo : mine.rsvp === 'maybe' ? w.stampMaybe : w.stampYes} sub={shortDate(party.start, locale, tz)} size={96} color={mine.rsvp === 'yes' ? 'var(--cf-terra)' : mine.rsvp === 'maybe' ? 'var(--cf-sage)' : 'var(--cf-soft)'} />
                    {justPlaced && !reduced && mine.rsvp !== 'no' && <Burst />}
                  </div>
                  <h2 className="cf-h2 on-wall">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.cup }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.cup }) : w.thanksNo({ name: mine.cup })}</h2>
                  <p className="cf-section-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${startTime}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine({ host: party.host })}</p>
                  <div className="cf-actions center">
                    {mine.rsvp !== 'no' && <button type="button" className="cf-link solid" onClick={() => toSection(railRef.current)}>{w.seeRail}</button>}
                    <button type="button" className="cf-link" onClick={startEdit}>{w.change}</button>
                  </div>
                  {guest && <MadeWith w={w} />}
                </div>
              )
            )}
          </section>

          <section className="cf-rail-section" ref={railRef}>
            <div className="cf-rail-head">
              <h2 className="cf-h2 on-wall">{w.railTitle}</h2>
              {open && <LiveDot label={w.live} />}
            </div>
            <p className="cf-section-line">{w.railLine}</p>
            <div className="cf-rail">
              <div className="cf-wire" aria-hidden="true" />
              {status.status === 'opening' && !hanging.length ? (
                <p className="cf-rail-empty">{w.connectingShort}</p>
              ) : hanging.length ? (
                <ul className="cf-tickets" aria-label={w.railTitle}>
                  {hanging.map((o) => (
                    <Ticket key={o.id} order={o} number={numberOf(o)} party={party} w={w} mine={o.id === mine?.id} fresh={(justPlaced && o.id === mine?.id) || feed.fresh.includes(o.id)} />
                  ))}
                </ul>
              ) : (
                <p className="cf-rail-empty">{w.railEmpty}</p>
              )}
            </div>
            <div className="cf-stats">
              <div><b>{coming}</b><span>{w.cups({ count: coming })}</span></div>
              <div><b>{maybes}</b><span>{w.maybes({ count: maybes })}</span></div>
              <div><b>{friends}</b><span>{w.tagAlong({ count: friends })}</span></div>
            </div>
          </section>

          <footer className="cf-foot">
            <p className="cf-sign">{w.signed({ hosts: party.hosts })}</p>
            {party.whatsapp && <a href={whatsapp(w.questionText({ host: party.host }), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
            {guest && showForm && <MadeWith w={w} />}
            {onUnlock && <button type="button" className="cf-unlock" onClick={onUnlock}>{w.unlock}</button>}
          </footer>
        </div>
      )}
      {sticky && (
        <div className="cf-sticky">
          <LiveProof rows={all} coming={coming} live={false} w={w} locale={locale} now={now} compact />
          <button type="button" className="cf-sticky-btn" onClick={() => toSection(orderRef.current)}>
            <DrinkIcon drink="flatwhite" size={24} />
            {w.orderTitle}
          </button>
        </div>
      )}
      <LiveToast events={feed.events} party={party} w={w} />
    </div>
  )
}

const CSS = `
.cf-inv { position: relative; min-height: 100vh; padding: 0 0 64px; background: var(--cf-wall); background-image: radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--cf-on-wall) 7%, transparent) 1px, transparent 1.5px); background-size: 18px 18px; color: var(--cf-ink); font-family: var(--cf-text); font-size: 17px; line-height: 1.5; overflow-x: hidden; }
.cf-inv * { box-sizing: border-box; }
.cf-inv button, .cf-inv a, .cf-inv input, .cf-inv textarea { font-family: var(--cf-text); }
.cf-inv :focus-visible { outline: 3px solid var(--cf-terra); outline-offset: 3px; }
.cf-sound { position: fixed; right: 12px; top: 8px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border: 0; border-radius: 999px; background: var(--cf-paper); color: var(--cf-soft); font-size: 13px; font-weight: 500; cursor: pointer; box-shadow: 0 8px 20px -10px rgb(59 37 25 / .5), 0 0 0 1px var(--cf-line); }
.cf-sound.is-on { background: var(--cf-espresso); color: var(--cf-crema); }

/* Opener: the café front. Awning, letterboard and who has ordered; the printer on the counter. */
.cf-opener { position: relative; min-height: 100vh; min-height: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto 1fr auto; text-align: center; background: radial-gradient(120% 70% at 50% 30%, var(--cf-wall) 40%, var(--cf-wall-2)); }
.cf-awning { position: relative; height: 54px; background: repeating-linear-gradient(90deg, var(--cf-terra) 0 30px, var(--cf-paper) 30px 60px); -webkit-mask: radial-gradient(circle at 15px 39px, #000 15px, transparent 15.5px) 0 0 / 30px 100% repeat-x, linear-gradient(#000, #000) 0 0 / 100% 40px no-repeat; mask: radial-gradient(circle at 15px 39px, #000 15px, transparent 15.5px) 0 0 / 30px 100% repeat-x, linear-gradient(#000, #000) 0 0 / 100% 40px no-repeat; filter: drop-shadow(0 6px 6px rgb(30 18 10 / .25)); }
.cf-op-sign { display: grid; justify-items: center; gap: 14px; padding: 8px 16px 0; }
.cf-op-from { margin: 0; font-family: var(--cf-display); font-size: 18px; font-style: italic; color: var(--cf-on-wall); }
.cf-board.is-cover { width: 100%; max-width: 460px; }
.cf-board.is-cover p { font-size: clamp(22px, 7.4vw, 36px); }
.cf-board.is-cover p:nth-child(2) { font-size: clamp(30px, 10.2vw, 54px); }
.cf-op-when { margin: 0; font-family: var(--cf-display); font-size: 21px; font-weight: 600; color: var(--cf-on-wall); }
.cf-op-when::first-letter { text-transform: uppercase; }
.cf-op-stage { position: relative; z-index: 3; display: grid; align-items: end; justify-items: center; min-height: 170px; padding-top: 16px; }
.cf-printer-unit { position: relative; }
.cf-paper-wrap { position: absolute; left: 50%; bottom: calc(100% - 14px); width: 300px; margin-left: -150px; overflow: hidden; display: flex; align-items: flex-end; z-index: 1; }
.cf-opener.is-idle .cf-paper-wrap { height: 0; }
.cf-paper { position: relative; width: 100%; flex: none; align-self: flex-start; cursor: default; touch-action: none; -webkit-tap-highlight-color: transparent; }
.cf-opener.is-printed .cf-paper { cursor: grab; }
.cf-opener.is-printed .cf-paper-wrap, .cf-opener.is-torn .cf-paper-wrap { overflow: visible; }
.cf-opener.is-printed .cf-paper { transform-origin: 50% 100%; }
.cf-opener.is-torn .cf-paper { animation: cf-tear 1.1s var(--cf-ease) forwards; transform-origin: 30% 100%; }
.cf-opener.is-torn .cf-op-hint, .cf-opener.is-torn .cf-skip { opacity: 0; transition: opacity .2s; }
.cf-op-counter { position: relative; z-index: 2; margin-top: -30px; padding: 44px 16px calc(26px + env(safe-area-inset-bottom)); background: linear-gradient(180deg, var(--cf-counter-top) 0 16px, var(--cf-counter) 16px); box-shadow: inset 0 2px 0 rgb(255 255 255 / .14); }
.cf-op-counter::after { content: ''; position: absolute; inset: 16px 0 0; background: repeating-linear-gradient(90deg, transparent 0 46px, rgb(0 0 0 / .08) 46px 48px); pointer-events: none; }
.cf-op-counter > * { position: relative; z-index: 1; }

/* Who has ordered: cup initials, the count, the latest order */
.cf-proof { display: inline-flex; align-items: center; gap: 12px; padding: 8px 14px 8px 8px; border-radius: 999px; background: var(--cf-paper); color: var(--cf-ink); text-align: left; box-shadow: 0 0 0 1px var(--cf-paper-edge), 0 10px 20px -14px rgb(30 18 10 / .6); }
.cf-proof-text { display: grid; line-height: 1.2; }
.cf-proof { max-width: min(100%, calc(100vw - 24px)); box-sizing: border-box; }
.cf-proof-text { min-width: 0; }
.cf-faces { flex-shrink: 0; }
.cf-proof-text b { font-size: 15px; }
.cf-proof-text small { font-size: 13px; color: var(--cf-soft); }
.cf-proof .cf-live { padding-left: 10px; border-left: 1px solid var(--cf-line); }
.cf-faces { display: flex; padding-left: 8px; }
.cf-faces i { display: grid; place-items: center; width: 32px; height: 32px; margin-left: -8px; border-radius: 50%; background: var(--cf-paper); box-shadow: 0 0 0 2px var(--cf-paper), inset 0 0 0 3px var(--sleeve); font: 700 19px/1 var(--cf-hand); font-style: normal; color: var(--cf-terra-deep); }
.cf-proof.is-compact { padding: 0; background: none; box-shadow: none; gap: 8px; }
.cf-proof.is-compact .cf-faces i { width: 28px; height: 28px; font-size: 16px; }
.cf-proof.is-compact .cf-proof-text b { font-size: 14px; }

.cf-receipt { padding: 22px 22px 10px; background: var(--cf-paper); color: var(--cf-ink); font-family: var(--cf-mono); font-size: 14px; line-height: 1.45; text-align: left; box-shadow: 0 1px 0 var(--cf-paper-edge), 0 18px 30px -24px rgb(59 37 25 / .6); background-image: linear-gradient(90deg, rgb(0 0 0 / .025), transparent 12%, transparent 88%, rgb(0 0 0 / .025)); }
.cf-receipt hr, .cf-done-ticket hr { border: 0; border-top: 1.5px dashed color-mix(in oklab, var(--cf-ink) 40%, transparent); margin: 10px 0; }
.cf-r-shop { margin: 0; font-family: var(--cf-display); font-size: 26px; font-weight: 600; line-height: 1.1; text-align: center; color: var(--cf-espresso); }
.cf-r-sub { margin: 2px 0 0; text-align: center; font-family: var(--cf-hand); font-size: 22px; color: var(--cf-terra); }
.cf-r-addr { margin: 2px 0 0; text-align: center; font-size: 12px; color: var(--cf-soft); }
.cf-r-row { display: flex; justify-content: space-between; gap: 12px; margin: 0; }
.cf-r-row span:last-child { text-align: right; }
.cf-r-total { font-weight: 700; font-size: 15px; }
.cf-r-note { margin: 10px 0 0; text-align: center; font-size: 13px; }
.cf-r-bars { display: flex; justify-content: center; gap: 2px; height: 38px; margin: 12px 0 4px; }
.cf-r-bars i { background: var(--cf-ink); }
.cf-r-thanks { margin: 4px 0 0; text-align: center; font-size: 13px; }
.cf-r-tear { margin: 14px -22px 0; padding: 8px 0 12px; text-align: center; font-size: 12px; color: var(--cf-soft); border-top: 2px dashed color-mix(in oklab, var(--cf-terra) 70%, transparent); }
.cf-r-tear span { color: var(--cf-terra); font-size: 15px; }

.cf-printer { position: relative; z-index: 2; width: 270px; height: 120px; border-radius: 26px 26px 14px 14px; background: linear-gradient(180deg, #efe6d8, #ddd0bd); box-shadow: inset 0 -6px 0 #cbbba4, inset 0 2px 0 #fff8ec, 0 20px 24px -16px rgb(30 18 10 / .7); }
.cf-printer-slot { position: absolute; left: 22px; right: 22px; top: 10px; height: 10px; border-radius: 6px; background: var(--cf-espresso); box-shadow: inset 0 3px 3px rgb(0 0 0 / .5); }
.cf-printer-face { position: absolute; left: 18px; right: 18px; bottom: 18px; display: flex; align-items: center; gap: 12px; }
.cf-printer-brand { flex: 1; text-align: left; font-family: var(--cf-display); font-style: italic; font-size: 15px; color: var(--cf-roast); }
.cf-led { width: 9px; height: 9px; border-radius: 50%; background: #7fae63; box-shadow: 0 0 6px #9fd27f; }
.cf-led.is-busy { background: var(--cf-orange); box-shadow: 0 0 8px var(--cf-orange); animation: cf-blink .25s steps(2) infinite; }
.cf-printer-btn { width: 50px; height: 50px; padding: 0; border: 0; border-radius: 50%; background: #cbbba4; cursor: pointer; box-shadow: inset 0 2px 0 #fff3e2; }
.cf-printer-btn span { display: block; width: 36px; height: 36px; margin: 7px; border-radius: 50%; background: var(--cf-terra); box-shadow: inset 0 -4px 0 var(--cf-terra-deep), 0 2px 0 #b8a78e; transition: transform .1s; }
@media (prefers-reduced-motion: no-preference) { .cf-printer-btn:not(:disabled) span { animation: cf-pulse 1.8s ease-in-out infinite; } .cf-opener.is-printed .cf-paper { animation: cf-flutter 2.4s ease-in-out infinite; } }
.cf-printer-btn:active span, .cf-printer-btn:disabled span { transform: translateY(2px); box-shadow: inset 0 -2px 0 var(--cf-terra-deep); }
.cf-printer-btn:disabled { cursor: default; }
.cf-op-hint { min-height: 58px; display: grid; place-items: center; }
.cf-op-hint p { margin: 0; font-family: var(--cf-hand); font-size: 28px; color: var(--cf-letter); }
.cf-op-cta { min-height: 56px; padding: 0 34px; border: 0; border-radius: 999px; background: var(--cf-paper); color: var(--cf-espresso); font-size: 18px; font-weight: 700; cursor: pointer; box-shadow: inset 0 -3px 0 var(--cf-paper-edge), 0 12px 24px -10px rgb(20 10 5 / .7); }
@media (prefers-reduced-motion: no-preference) { .cf-op-cta { animation: cf-nudge 2.6s ease-in-out infinite; } }
.cf-skip { position: absolute; right: 8px; bottom: calc(30px + env(safe-area-inset-bottom)); min-height: 44px; padding: 4px 10px; border: 0; background: none; color: var(--cf-letter); font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* The open invitation */
.cf-col { width: min(520px, 100%); margin: 0 auto; padding: 0 14px; }
.cf-hero { position: relative; padding: 36px 0 8px; text-align: center; }
.cf-board { position: relative; padding: 22px 14px; border-radius: 10px; background: var(--cf-felt); background-image: repeating-linear-gradient(180deg, transparent 0 9px, var(--cf-felt-groove) 9px 11px); border: 10px solid var(--cf-counter-top); box-shadow: inset 0 0 0 2px rgb(0 0 0 / .3), 0 24px 40px -26px rgb(30 18 10 / .9); }
.cf-board p { margin: 0; display: flex; justify-content: center; flex-wrap: wrap; column-gap: .42em; font-family: var(--cf-text); font-weight: 700; font-size: clamp(20px, 6.6vw, 34px); line-height: 1.32; letter-spacing: .04em; color: var(--cf-letter); text-shadow: 0 1.5px 0 rgb(0 0 0 / .45); }
.cf-board p:nth-child(2) { font-size: clamp(26px, 8.6vw, 46px); }
.cf-word { display: inline-flex; white-space: nowrap; }
.cf-word span { display: inline-block; transform: translateY(var(--y)) rotate(var(--r)); }
.cf-hero-cup { position: relative; display: flex; justify-content: center; margin-top: -6px; }
.cf-hero-cup > svg:first-child { margin-top: 10px; }
.cf-hero-stamp { position: absolute; right: 4%; top: 22px; transform: rotate(12deg); }
.cf-hero-when { margin: 6px 0 0; font-family: var(--cf-display); font-size: 26px; font-weight: 600; line-height: 1.2; color: var(--cf-on-wall); }
.cf-hero-when::first-letter, .cf-cap::first-letter { text-transform: uppercase; }
.cf-hero .cf-proof { margin-top: 16px; }
.cf-lead { margin: 18px auto 0; max-width: 34ch; font-size: 18px; color: var(--cf-on-wall); }
.cf-today { margin: 14px 0 0; font-family: var(--cf-hand); font-size: 28px; color: var(--cf-terra); }

.cf-card { position: relative; margin-top: 30px; padding: 28px 24px; border-radius: 4px; background: var(--cf-paper); box-shadow: 0 0 0 1px var(--cf-paper-edge), 0 14px 26px -18px rgb(59 37 25 / .5); }
.cf-h2 { margin: 0; font-family: var(--cf-display); font-weight: 600; font-size: 34px; line-height: 1.05; color: var(--cf-espresso); }
.cf-h2.on-wall { color: var(--cf-on-wall); }
.cf-when { display: grid; grid-template-columns: auto 1fr; gap: 18px; align-items: center; margin-top: 18px; }
.cf-date { display: grid; justify-items: center; width: 92px; padding: 8px 0 10px; border-radius: 6px; background: var(--cf-espresso); color: var(--cf-crema); line-height: 1; box-shadow: 0 10px 18px -12px rgb(30 18 10 / .8); }
.cf-date span { font-size: 13px; font-weight: 600; }
.cf-date span:first-child::first-letter, .cf-date span:last-child::first-letter { text-transform: uppercase; }
.cf-date b { margin: 4px 0 2px; font-family: var(--cf-display); font-size: 48px; font-weight: 600; color: var(--cf-paper); }
.cf-info h3 { margin: 0 0 2px; font-size: 14px; font-weight: 600; color: var(--cf-soft); }
.cf-info p { margin: 0; }
.cf-big { font-family: var(--cf-display); font-size: 22px; font-weight: 600; line-height: 1.2; color: var(--cf-espresso); }
.cf-time { margin-top: 2px !important; font-size: 18px; font-weight: 600; color: var(--cf-terra-deep); }
.cf-where { display: grid; grid-template-columns: 48px 1fr; gap: 14px; align-items: start; margin-top: 22px; padding-top: 20px; border-top: 1.5px dashed var(--cf-line); }
.cf-where-ico { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--cf-terra-soft); color: var(--cf-terra-deep); }
.cf-house { display: grid; gap: 14px; margin: 22px 0 0; padding: 20px 0 0; list-style: none; border-top: 1.5px dashed var(--cf-line); }
.cf-house li { display: grid; grid-template-columns: 24px 1fr; gap: 14px; align-items: start; }
.cf-house .cf-icon { margin-top: 2px; color: var(--cf-terra); }
.cf-house h3 { color: var(--cf-espresso); font-size: 16px; font-weight: 700; }
.cf-sub { color: var(--cf-soft); }
.cf-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.cf-actions.cf-two { display: grid; grid-template-columns: 1fr 1fr; }
.cf-actions.center { justify-content: center; }
.cf-link { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 46px; padding: 8px 14px; text-align: center; line-height: 1.2; border-radius: 999px; border: 1.5px solid var(--cf-espresso); background: transparent; color: var(--cf-espresso); font-size: 15px; font-weight: 600; text-decoration: none; cursor: pointer; transition: background .2s, color .2s; }
.cf-link:hover, .cf-link.solid { background: var(--cf-espresso); color: var(--cf-crema); }

/* Order at the counter */
.cf-order { margin-top: 44px; }
.cf-section-line { margin: 8px 0 0; color: var(--cf-on-wall-soft); }
.cf-form { display: grid; gap: 22px; margin-top: 20px; padding: 24px 20px; border-radius: 4px; background: var(--cf-paper); box-shadow: 0 0 0 1px var(--cf-paper-edge), 0 14px 26px -18px rgb(59 37 25 / .5); }
.cf-cupline { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: start; }
.cf-cup-preview { margin-top: 4px; }
.cf-cup-fields { display: grid; gap: 14px; min-width: 0; }
.cf-field { display: grid; gap: 7px; }
.cf-field > span, .cf-field > label { font-size: 15px; font-weight: 700; color: var(--cf-espresso); }
.cf-field small { font-weight: 400; font-size: 13px; color: var(--cf-soft); }
.cf-input { width: 100%; min-width: 0; padding: 12px 14px; border-radius: 10px; border: 1.5px solid var(--cf-line); background: #fff; font-size: 17px; color: var(--cf-ink); transition: border-color .2s; }
.cf-input::placeholder { color: color-mix(in oklab, var(--cf-soft) 70%, transparent); }
.cf-input:focus { outline: none; border-color: var(--cf-terra); }
.cf-hand-input { font-family: var(--cf-hand) !important; font-size: 24px; font-weight: 700; padding: 6px 14px; color: var(--cf-terra-deep); }
textarea.cf-input { min-height: 88px; resize: vertical; }
.cf-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cf-choice button, .cf-pills button { padding: 12px 6px; border-radius: 10px; border: 1.5px solid var(--cf-line); background: #fff; color: var(--cf-ink); font-size: 15px; font-weight: 600; line-height: 1.2; cursor: pointer; transition: background .2s, color .2s, border-color .2s; }
.cf-choice button[aria-checked='true'] { background: var(--cf-espresso); border-color: var(--cf-espresso); color: var(--cf-crema); }
.cf-menu-pick { display: grid; gap: 22px; }
.cf-menu h3 { margin: 0 0 6px; font-family: var(--cf-display); font-size: 24px; font-weight: 600; color: var(--cf-espresso); border-bottom: 2px solid var(--cf-espresso); padding-bottom: 4px; }
.cf-menu-row { width: 100%; display: grid; grid-template-columns: 40px 1fr 22px; align-items: center; gap: 12px; padding: 10px 8px; border: 0; border-bottom: 1.5px dotted var(--cf-line); background: transparent; color: var(--cf-ink); text-align: left; cursor: pointer; border-radius: 8px; transition: background .2s; }
.cf-menu-row span { display: grid; }
.cf-menu-row b { font-family: var(--cf-display); font-size: 18px; font-weight: 600; }
.cf-menu-row small { font-size: 14px; color: var(--cf-soft); }
.cf-menu-row i { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--cf-line); }
.cf-menu-row:hover { background: color-mix(in oklab, var(--cf-crema) 30%, transparent); }
.cf-menu-row[aria-checked='true'] { background: color-mix(in oklab, var(--cf-terra-soft) 45%, transparent); }
.cf-menu-row[aria-checked='true'] i { border-color: var(--cf-terra); background: radial-gradient(circle, var(--cf-terra) 0 5px, transparent 5.5px); }
.cf-pills { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cf-pills button { display: inline-flex; flex-direction: column; align-items: center; gap: 4px; }
.cf-pills button[aria-checked='true'] { border-color: var(--cf-terra); background: color-mix(in oklab, var(--cf-terra-soft) 45%, #fff); }
.cf-counter { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 8px 8px 14px; border-radius: 10px; border: 1.5px solid var(--cf-line); background: #fff; font-weight: 700; color: var(--cf-espresso); font-size: 15px; }
.cf-counter-ctrl { display: flex; align-items: center; gap: 6px; }
.cf-counter-ctrl button { width: 38px; height: 38px; border: 0; border-radius: 8px; background: color-mix(in oklab, var(--cf-crema) 55%, #fff); color: var(--cf-espresso); font-size: 20px; cursor: pointer; }
.cf-counter-ctrl button:disabled { opacity: .35; cursor: default; }
.cf-counter-ctrl output { min-width: 26px; text-align: center; font-family: var(--cf-display); font-size: 19px; }
.cf-hint { margin: -12px 0 0; font-size: 14px; color: var(--cf-soft); }
.cf-error, .cf-note { margin: 0; padding: 12px 14px; border-radius: 8px; background: color-mix(in oklab, var(--cf-terra-soft) 45%, #fff); color: var(--cf-terra-deep); font-size: 15px; }
.cf-note { margin-top: 14px; }
.cf-primary { width: 100%; padding: 17px; border: 0; border-radius: 999px; background: var(--cf-terra); color: #fff; font-size: 18px; font-weight: 700; cursor: pointer; box-shadow: inset 0 -3px 0 var(--cf-terra-deep); transition: background .2s; }
.cf-primary:hover { background: var(--cf-terra-deep); }
.cf-primary:disabled { opacity: .65; cursor: wait; }
.cf-text-btn { justify-self: center; padding: 8px; border: 0; background: none; color: var(--cf-espresso); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* Order placed: a ticket printed at the counter */
.cf-done { display: grid; justify-items: center; text-align: center; }
.cf-done-ticket { position: relative; overflow: visible; width: min(320px, 100%); padding: 20px 22px 70px; background: var(--cf-paper); font-family: var(--cf-mono); font-size: 14px; text-align: left; box-shadow: 0 20px 40px -28px rgb(59 37 25 / .8); transform: rotate(-1.5deg); -webkit-mask: radial-gradient(circle at 8px 100%, transparent 7px, #000 7.5px) -8px 0 / 16px 100% repeat-x; mask: radial-gradient(circle at 8px 100%, transparent 7px, #000 7.5px) -8px 0 / 16px 100% repeat-x; }
@media (prefers-reduced-motion: no-preference) { .cf-done.is-fresh .cf-done-ticket { animation: cf-print-in .9s steps(10); } .cf-done.is-fresh .cf-done-stamp { animation: cf-stamp .45s .8s cubic-bezier(.3,1.6,.5,1) backwards; } }
.cf-done-cup { margin: 4px 0 6px; font-family: var(--cf-hand); font-size: 40px; font-weight: 700; line-height: 1; text-align: center; color: var(--cf-terra-deep); }
.cf-summary { margin: 0; }
.cf-summary div { display: flex; justify-content: space-between; gap: 14px; padding: 4px 0; }
.cf-summary dt { flex: none; color: var(--cf-soft); }
.cf-summary dd { margin: 0; text-align: right; }
.cf-done-stamp { position: absolute; right: 14px; bottom: 0; transform: rotate(-14deg); }
.cf-done .cf-h2 { margin-top: 28px; }
.cf-done .cf-section-line { max-width: 32ch; }
.cf-done .cf-actions { margin-top: 18px; }
.cf-order.is-done .cf-link { border-color: var(--cf-on-wall); color: var(--cf-on-wall); }
.cf-order.is-done .cf-link.solid, .cf-order.is-done .cf-link:hover { background: var(--cf-on-wall); color: var(--cf-wall); }

.cf-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 6px; }
.cf-stats div { display: grid; gap: 2px; padding: 12px; border-radius: 4px; background: var(--cf-paper); box-shadow: 0 0 0 1px var(--cf-paper-edge); }
.cf-stats b { font-family: var(--cf-display); font-weight: 600; font-size: 30px; line-height: 1.05; color: var(--cf-terra-deep); }
.cf-stats span { font-size: 13px; line-height: 1.25; color: var(--cf-soft); }
.cf-foot { margin: 48px 0 0; text-align: center; font-size: 15px; color: var(--cf-on-wall-soft); }
.cf-sign { margin: 0 0 6px; font-family: var(--cf-hand); font-size: 30px; color: var(--cf-on-wall); }
.cf-foot a { color: var(--cf-on-wall); font-weight: 600; }
.cf-unlock { display: block; margin: 14px auto 0; padding: 6px 10px; border: 0; background: none; color: var(--cf-on-wall-soft); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.cf-sticky { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px calc(12px + env(safe-area-inset-bottom)); background: var(--cf-paper); color: var(--cf-ink); box-shadow: 0 -1px 0 var(--cf-paper-edge), 0 -14px 30px -18px rgb(30 18 10 / .55); }
@media (prefers-reduced-motion: no-preference) { .cf-sticky { animation: cf-rise .45s var(--cf-ease); } }
.cf-sticky .cf-proof { min-width: 0; flex: 1 1 auto; }
.cf-sticky .cf-proof-text b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 430px) {
  .cf-sticky .cf-proof-text { display: none; }
  .cf-sticky-btn { padding: 0 18px 0 14px; font-size: 16px; }
  .cf-actions.cf-two { grid-template-columns: 1fr; }
}
.cf-sticky-btn { flex: none; display: inline-flex; align-items: center; gap: 8px; min-height: 52px; padding: 0 22px 0 16px; border: 0; border-radius: 999px; background: var(--cf-terra); color: #fff; font-size: 17px; font-weight: 700; cursor: pointer; box-shadow: inset 0 -3px 0 var(--cf-terra-deep); }
.cf-rail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }

/* Made with Kunobi: a till stub, for guests only */
.cf-made { position: relative; display: grid; justify-items: center; gap: 10px; width: min(340px, 100%); margin: 34px auto 0; padding: 22px 20px 20px; background: var(--cf-paper); color: var(--cf-ink); text-align: center; border-top: 2px dashed color-mix(in oklab, var(--cf-terra) 60%, transparent); box-shadow: 0 16px 28px -22px rgb(30 18 10 / .7); }
.cf-made p { margin: 0; font-family: var(--cf-mono); font-size: 14px; line-height: 1.4; }
.cf-made-bean { position: absolute; top: -12px; left: 50%; margin-left: -10px; padding: 0 4px; background: var(--cf-wall); box-sizing: content-box; }
.cf-made-btn { display: inline-flex; align-items: center; min-height: 46px; padding: 0 24px; border-radius: 999px; background: var(--cf-espresso); color: var(--cf-crema); font-weight: 700; font-size: 16px; text-decoration: none; }
.cf-made-btn:hover { background: var(--cf-terra-deep); }

/* Beans and sugar flying from the stamp */
.cf-burst { position: absolute; right: 62px; bottom: 48px; width: 0; height: 0; pointer-events: none; }
.cf-burst i { position: absolute; left: -5px; top: -7px; width: 10px; height: 14px; border-radius: 50%; background: var(--cf-roast); box-shadow: inset -2px 0 0 var(--cf-espresso); opacity: 0; animation: cf-burst 1.1s .85s cubic-bezier(.15,.7,.3,1) forwards; }
.cf-burst i.sugar { width: 10px; height: 10px; border-radius: 2px; background: #fff; box-shadow: 0 0 0 1px var(--cf-line); }
@keyframes cf-burst { 0% { opacity: 1; transform: translate(0, 0) rotate(0) scale(.4); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(1); } }

@media (min-width: 900px) {
  .cf-opener { grid-template-columns: 1fr minmax(0, 560px) minmax(0, 460px) 1fr; grid-template-rows: auto 1fr auto; column-gap: 40px; }
  .cf-awning { grid-column: 1 / -1; height: 64px; }
  .cf-op-sign { grid-column: 2; grid-row: 2; align-self: center; justify-items: start; text-align: left; padding: 24px 0 40px; }
  .cf-op-from { font-size: 22px; }
  .cf-board.is-cover { max-width: none; }
  .cf-board.is-cover p { justify-content: flex-start; font-size: 38px; }
  .cf-board.is-cover p:nth-child(2) { font-size: 58px; }
  .cf-op-when { font-size: 26px; }
  .cf-op-stage { grid-column: 3; grid-row: 2; padding-bottom: 0; }
  .cf-op-counter { grid-column: 1 / -1; grid-row: 3; }
  .cf-col { width: min(1040px, 100%); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 48px; padding: 0 32px; }
  .cf-hero { grid-column: 1; grid-row: 1 / span 2; align-self: start; position: sticky; top: 0; }
  .cf-info { grid-column: 2; }
  .cf-order { grid-column: 2; }
  .cf-rail-section, .cf-foot { grid-column: 1 / -1; }
  .cf-rail { margin: 20px 0 0; }
  .cf-sticky { left: auto; right: 20px; bottom: 20px; border-radius: 999px; padding: 8px 8px 8px 18px; }
}

@keyframes cf-flutter { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-.8deg); } }
@keyframes cf-tear { 0% { transform: rotate(0); } 18% { transform: translate(-4px, 6px) rotate(-3deg); } 100% { transform: translate(-30px, -120vh) rotate(-14deg); } }
@keyframes cf-blink { to { opacity: .3; } }
@keyframes cf-pulse { 0%, 100% { box-shadow: inset 0 -4px 0 var(--cf-terra-deep), 0 0 0 0 rgb(181 82 58 / .5); } 50% { box-shadow: inset 0 -4px 0 var(--cf-terra-deep), 0 0 0 8px rgb(181 82 58 / 0); } }
@keyframes cf-rise { from { transform: translateY(100%); } to { transform: none; } }
@keyframes cf-nudge { 0%, 84%, 100% { transform: none; } 88% { transform: rotate(-2.5deg) scale(1.03); } 92% { transform: rotate(2.5deg) scale(1.03); } 96% { transform: rotate(-1deg); } }
@keyframes cf-print-in { from { transform: translateY(-40px) rotate(-1.5deg); } to { transform: rotate(-1.5deg); } }
@keyframes cf-stamp { from { transform: rotate(-14deg) scale(1.8); } to { transform: rotate(-14deg) scale(1); } }
`
