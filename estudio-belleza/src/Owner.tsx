import * as React from 'react'
import {
  ANY,
  CATEGORIES,
  CODE,
  PHOTOS,
  PLACEHOLDERS,
  type Absence,
  type Entry,
  type Holiday,
  type Pricing,
  type Studio,
  type StoreStatus,
  type Turn,
  absences,
  applyDecision,
  busyOf,
  cardLeft,
  clientBook,
  clock,
  copyText,
  couponUseList,
  couponUses,
  csv,
  tsv,
  dateLabel,
  dayKey,
  dayMonth,
  firstFree,
  giftModeOf,
  holidayAbsences,
  holidays,
  fromKey,
  hasOwnHours,
  isAhead,
  isLive,
  isOpen,
  isSolo,
  ledger,
  markNoShow,
  recordWithdrawal,
  withdrawals,
  memberName,
  mins,
  money,
  newId,
  normCode,
  orphans,
  payLinkOf,
  payOf,
  pesosOf,
  personOfTurn,
  photoOf,
  plus,
  readDecisions,
  readSlots,
  reassign,
  report,
  rows,
  sameRequest,
  save,
  settingsOf,
  staffFor,
  suggestMember,
  teamOf,
  turns,
  turnsInside,
  turnsOf,
  useEscape,
  useNow,
  useSaved,
  weekday,
  weekdayName,
  whatsapp,
  withoutSlot,
} from './model'
import { PriceTag, duration, holidayName, priceLines, totalText, whenText, withWho } from './Client'
import { chime, ready as soundReady, unlock as unlockSound } from './chime'

type W = Record<string, any>
export type Tab = 'agenda' | 'clientas' | 'numeros' | 'servicios' | 'cobros' | 'horarios' | 'estudio' | 'compartir'
export const TABS: Tab[] = ['agenda', 'clientas', 'numeros', 'servicios', 'cobros', 'horarios', 'estudio', 'compartir']
const ICONS: Record<Tab, string> = { agenda: '◷', clientas: '♡', numeros: '▤', servicios: '✧', cobros: '$', horarios: '◴', estudio: '✿', compartir: '↗' }
const keyOf = (t: { owner: string; id: string }) => `${t.owner}|${t.id}`
const SAMPLE = /^ejemplo-/

/** The panel's line inside an open sheet, which covers the one at the top. */
function SheetNotice({ saver, w }: { saver: Saver; w: W }) {
  if (!saver.notice) return null
  return <p className="eb-notice" role="alert">{saver.notice}<button type="button" className="eb-x" onClick={() => saver.setNotice('')} aria-label={w.close}>×</button></p>
}

/** Turns the save answer into the line the panel shows. */
function useSaver(w: W) {
  const [notice, setNotice] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const run = async (fn: (d: Studio) => void, done: string) => {
    if (busy) return false
    setBusy(true)
    const failed = await save(fn, w.errSave)
    setBusy(false)
    setNotice(failed ?? done)
    return !failed
  }
  return { notice, setNotice, busy, run }
}

/** The owner's panel: requests to confirm, services and prices, hours, the studio's page and its link. */
export function Owner({ data, raw, status, w, locale, tab, setTab }: { data: Studio; raw: Studio; status: StoreStatus; w: W; locale: string; tab: Tab; setTab: (t: Tab) => void }) {
  const saver = useSaver(w)
  const writable = status.status === 'open' && !!status.canEdit
  const alert = useNewRequests(raw)
  return (
    <div className="eb-owner">
      <aside className="eb-side">
        <p className="eb-eyebrow">{w.panel}</p>
        {TABS.map((t) => (
          <button key={t} type="button" className="eb-tab" aria-current={tab === t} onClick={() => { setTab(t); saver.setNotice('') }}>
            <span aria-hidden="true">{ICONS[t]}</span>
            {w.tabs[t]}
          </button>
        ))}
      </aside>
      <main className="eb-main">
        <div className="eb-intro">
          <div>
            <p className="eb-eyebrow">{data.name}</p>
            <h1>{w.tabTitles[tab]}</h1>
            <p>{w.tabLines[tab]}</p>
          </div>
          <div className="eb-intro-side">
            <button type="button" className={`eb-sound${alert.sound ? ' is-on' : ''}`} aria-pressed={alert.sound} onClick={alert.toggle}>
              <span aria-hidden="true">{alert.sound ? '♪' : '–'}</span>
              {alert.sound ? (alert.ready ? w.soundOn : w.soundTap) : w.soundOff}
            </button>
            <span className="eb-flower" aria-hidden="true">✿</span>
          </div>
        </div>
        <div aria-live="polite">
          {alert.arrived && (
            <p className="eb-notice is-new">
              <span>{alert.arrived.count > 1 ? w.newRequests({ count: alert.arrived.count }) : w.newRequest({ name: alert.arrived.name || w.someone })}</span>
              <span className="eb-row">
                {tab !== 'agenda' && <button type="button" className="eb-link" onClick={() => { setTab('agenda'); alert.clear() }}>{w.seeRequest}</button>}
                <button type="button" className="eb-x" onClick={alert.clear} aria-label={w.close}>×</button>
              </span>
            </p>
          )}
        </div>
        {!writable && <p className="eb-notice">{w.readOnly}</p>}
        {saver.notice && (
          <p className="eb-notice" role="status">
            {saver.notice}
            <button type="button" className="eb-x" onClick={() => saver.setNotice('')} aria-label={w.close}>×</button>
          </p>
        )}
        {tab === 'agenda' && <Agenda data={data} raw={raw} w={w} locale={locale} saver={saver} writable={writable} setTab={setTab} />}
        {tab === 'clientas' && <Clients raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'numeros' && <Numbers raw={raw} w={w} locale={locale} />}
        {tab === 'cobros' && <Payments raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'servicios' && <Services data={data} raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'horarios' && <Hours raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'estudio' && <StudioEditor raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'compartir' && <Share raw={raw} w={w} saver={saver} writable={writable} />}
      </main>
    </div>
  )
}

type Saver = ReturnType<typeof useSaver>

/**
 * New booking requests while the panel is open: a notice, and a chime when the owner turned sound on
 * (kept on this device). Sound needs a tap first, so a saved «on» waits for the first tap anywhere.
 */
function useNewRequests(raw: Studio) {
  const [sound, setSound] = useSaved<boolean>('sonido', false)
  const [ready, setReady] = React.useState(soundReady)
  const [arrived, setArrived] = React.useState<{ name: string; count: number } | null>(null)
  const open = turns(raw).filter((t) => isOpen(t.state) && isAhead(t))
  const keys = open.map(keyOf)
  const seen = React.useRef<Set<string> | null>(null)
  React.useEffect(() => {
    const before = seen.current
    seen.current = new Set(keys)
    if (!before) return
    const fresh = open.filter((t) => !before.has(keyOf(t)))
    if (!fresh.length) return
    setArrived((a) => ({ name: fresh[fresh.length - 1].name, count: (a?.count ?? 0) + fresh.length }))
    if (sound) chime()
  }, [keys.join(' ')])
  React.useEffect(() => {
    if (!sound || ready) return
    const tap = () => setReady(unlockSound())
    document.addEventListener('pointerdown', tap, { once: true })
    return () => document.removeEventListener('pointerdown', tap)
  }, [sound, ready])
  const toggle = () => {
    if (sound) return setSound(false)
    // This tap is what lets the page play sound: unlock now and play the chime once so the owner hears it.
    setReady(unlockSound())
    chime()
    setSound(true)
  }
  return { sound, ready, toggle, arrived, clear: () => setArrived(null) }
}

/** The words a turn's WhatsApp messages fill in: who, where, when, what and with whom. */
export function turnVars(raw: Studio, t: Turn, w: W, locale: string) {
  const who = memberName(raw, personOfTurn(t))
  const link = payLinkOf(raw.payLink)
  return {
    name: t.name.split(' ')[0] || '',
    studio: raw.name ?? '',
    when: `${dateLabel(t.date, locale)} ${w.at({ time: clock(t.start) })}`,
    time: clock(t.start),
    services: t.services.map((s) => s.name).join(' + '),
    deposit: raw.deposit ?? '',
    with: who ? w.withName({ name: who }) : '',
    total: totalText({ ...t.pricing, total: t.total }, w, locale),
    pay: link ? w.payPart({ link }) : '',
    card: t.state === 'confirmed' && t.cardLeft !== undefined ? (giftModeOf(raw) === 'keep' && t.cardLeft ? w.cardMsgKeep({ left: money(t.cardLeft, locale) }) : w.cardMsgOnce) : '',
  }
}

/** What a gift card does with this turn, for the studio to see before confirming. */
function cardLine(p: Pricing, w: W, locale: string) {
  if (!p.card || !p.coupon) return ''
  if (p.card.mode === 'keep') return w.cardKeepOwner({ code: p.coupon.code, before: money(p.card.before, locale), left: money(p.card.left, locale) })
  return p.card.lost > 0 ? w.cardOnceOwner({ amount: money(p.card.before, locale), price: money(p.coupon.discount, locale) }) : ''
}

/**
 * The owner's word on a holiday, inside an edit: she opens (a normal day), closes (requests waiting
 * that day are answered «no», with the holiday's name), takes a national one off her list or puts it
 * back (unanswered: closed). Her own holidays are taken off by deleting them.
 */
function setHoliday(x: Studio, h: Holiday, change: 'open' | 'closed' | 'remove' | 'restore', w: W) {
  x.holidays ??= {}
  if (change === 'restore' || (change === 'remove' && !h.key)) delete x.holidays[h.date]
  else x.holidays[h.date] = { name: h.key ? '' : h.name, open: change === 'open' || change === 'remove' ? 'yes' : 'no', removed: change === 'remove' ? 'yes' : 'no' }
  const shut = holidayAbsences(x).find((a) => a.from === h.date)
  if (shut) for (const t of turnsInside(x, shut)) if (isOpen(t.state)) applyDecision(x, t, 'declined', { reason: holidayName(h, w), errors: { past: w.errPast, overlap: w.errOverlap, member: w.errMember, gone: w.errGone } })
}

function Agenda({ data, raw, w, locale, saver, writable, setTab }: { data: Studio; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean; setTab: (t: Tab) => void }) {
  const now = useNow()
  const today = dayKey(now)
  const [week, setWeek] = React.useState(0)
  const solo = isSolo(raw)
  const team = teamOf(raw)
  const [who, setWho] = React.useState<string>('all')
  const [assign, setAssign] = React.useState<Record<string, string>>({})
  const all = turns(raw)
  const live = all.filter((t) => isLive(t.state))
  // Only what can still be answered or called off: a time that already passed is in «¿Vinieron?».
  const pending = live.filter((t) => isOpen(t.state) && isAhead(t, now))
  const upcoming = live.filter((t) => t.state === 'confirmed' && isAhead(t, now))
  const start = plus(today, -((weekday(today) + 6) % 7) + week * 7)
  const dates = Array.from({ length: 7 }, (_, i) => plus(start, i))
  const services = rows(raw.services)
  const active = services.filter((s) => s.active === 'yes')
  // A person's week: their confirmed turns, and the requests asked for them or for anyone who does it.
  const forWho = (t: Turn) => who === 'all' || personOfTurn(t) === who || (!personOfTurn(t) && staffFor(raw, t.services.map((s) => s.id)).includes(who))
  const inWeek = live.filter(forWho)
  // On a phone the week scrolls sideways: start it at today, not on Monday.
  const weekRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = weekRef.current
    const day = el?.querySelector<HTMLElement>('.eb-wday.is-today')
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = day ? day.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft : 0
  }, [week])

  const setup = [
    !raw.whatsapp && { text: w.setupWhatsapp, tab: 'estudio' as Tab },
    !payLinkOf(raw.payLink) && { text: w.setupPayLink, tab: 'cobros' as Tab },
    Object.keys(raw.requests ?? {}).some((k) => SAMPLE.test(k)) && { text: w.setupSamples, tab: 'clientas' as Tab },
    !raw.instagram && { text: w.setupInstagram, tab: 'estudio' as Tab },
    services.some((s) => s.active === 'yes' && !s.price) && { text: w.setupPrices, tab: 'servicios' as Tab },
    services.some((s) => s.photo && PLACEHOLDERS.has(s.photo)) && { text: w.setupPhotos, tab: 'servicios' as Tab },
    rows(raw.reviews).some((r) => /ejemplo/i.test(r.name ?? '')) && { text: w.setupReviews, tab: 'estudio' as Tab },
    !raw.clientUrl && { text: w.setupLink, tab: 'compartir' as Tab },
  ].filter(Boolean) as { text: string; tab: Tab }[]

  const memberFor = (t: Turn) => assign[keyOf(t)] ?? suggestMember(raw, t, readDecisions(raw, t.owner).find((a) => a.id === t.id)?.slot)
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember, gone: w.errGone, reused: w.errReused }
  const decide = (t: Turn, state: 'confirmed' | 'declined' | 'cancelled') =>
    saver.run((x) => {
      // Decide only on what the owner saw: a request the client changed meanwhile must be looked at again.
      const fresh = turns(x).find((a) => a.owner === t.owner && a.id === t.id)
      if (!fresh) throw new Error(w.errGone)
      if (!sameRequest(fresh, t)) throw new Error(w.errChanged)
      // The price too: a method, code or sale that changed meanwhile must be looked at again.
      if (state === 'confirmed' && fresh.total !== t.total) throw new Error(w.errPrice)
      applyDecision(x, fresh, state, { member: state === 'confirmed' ? memberFor(t) : undefined, errors })
    }, state === 'confirmed' && !solo ? w.decidedWith({ name: memberName(raw, memberFor(t)) }) : w.decided[state])

  // Blocked times nothing explains, one line per client (or per agenda row), each freed in one go.
  const free = Object.values(
    orphans(raw).filter((o) => o.date >= today).reduce<Record<string, { kind: 'busy' | 'agenda'; key: string; name: string; slots: { date: string; start: number; duration: number }[] }>>((groups, o) => {
      const id = `${o.kind}|${o.key}`
      ;(groups[id] ??= { kind: o.kind, key: o.key, name: o.name, slots: [] }).slots.push(o)
      return groups
    }, {})
  )
  const release = (g: (typeof free)[number]) =>
    saver.run((x) => {
      if (g.kind === 'agenda') {
        if (x.agenda && Object.hasOwn(x.agenda, g.key)) delete x.agenda[g.key]
        return
      }
      const row = Object.hasOwn(x.requests, g.key) ? x.requests[g.key] : undefined
      if (row) row.busy = busyOf(g.slots.reduce((left, slot) => withoutSlot(left, slot), readSlots(row.busy)))
    }, w.released)

  // Tomorrow's confirmed turns, one WhatsApp reminder per client; this device remembers which went.
  const tomorrow = plus(today, 1)
  const remind = upcoming.filter((t) => t.date === tomorrow)
  const [reminded, setReminded] = useSaved<Record<string, string>>('recordados', {})
  const wasReminded = (t: Turn) => !!reminded && Object.hasOwn(reminded, keyOf(t)) && reminded[keyOf(t)] === t.date
  const markReminded = (t: Turn) => setReminded((r) => ({ ...Object.fromEntries(Object.entries(r ?? {}).filter(([, d]) => typeof d === 'string' && d >= today)), [keyOf(t)]: t.date }))
  // The last week's confirmed turns, to mark who did not come.
  const recent = ledger(raw, now)
    .filter((e) => e.state === 'confirmed' && e.past && e.date >= plus(today, -7))
    .reverse()
  // Holidays in the next two months she has not answered yet: closed until she says she opens.
  const asking = holidays(raw, today, plus(today, 60)).filter((h) => !h.removed && h.open === null)
  // Confirmed turns the client called off: the studio takes note, which frees the time (and any code).
  const withdrawn = withdrawals(raw, now)
  const takeNote = (t: { owner: string; id: string }) => saver.run((x) => recordWithdrawal(x, t.owner, t.id, { gone: w.errGone, past: w.errPast }), w.withdrawalNoted)
  const setNoShow = (e: Entry, on: boolean) => saver.run((x) => markNoShow(x, e.owner, e.id, on, { gone: w.errGone, future: w.errFuture }), on ? w.markedNoShow : w.markedCame)

  const message = (t: Turn) => {
    const vars = turnVars(raw, t, w, locale)
    if (t.state === 'confirmed') return t.date === plus(today, 1) ? w.msgReminder(vars) : w.msgConfirmed(vars)
    if (t.state === 'declined') return w.msgDeclined(vars)
    if (t.state === 'cancelled') return w.msgCancelled(vars)
    return w.msgPending(vars)
  }

  const turn = (t: Turn) => {
    const able = staffFor(raw, t.services.map((s) => s.id))
    const person = personOfTurn(t)
    return (
      <article className="eb-turn">
        <div className="eb-turn-time">{clock(t.start)}<small>{clock(t.start + t.duration)}</small></div>
        <div className="eb-turn-info">
          <strong>{t.name || w.someone}</strong>
          <span>{t.services.map((s) => s.name).join(' + ')} · {totalText({ ...t.pricing, total: t.total }, w, locale)}</span>
          {t.state === 'confirmed' ? (t.pay || t.coupon) && <small>{[payOf(raw, t.pay)?.name, t.coupon, t.coupon && t.cardLeft !== undefined && giftModeOf(raw) === 'keep' ? w.cardLeftOwner({ left: money(t.cardLeft, locale) }) : ''].filter(Boolean).join(' · ')}</small> : priceLines(t.pricing, w, locale).length > 0 && <small>{priceLines(t.pricing, w, locale).join(' · ')}</small>}
          {isOpen(t.state) && cardLine(t.pricing, w, locale) && <small className={t.pricing.card?.mode === 'once' ? 'eb-flag' : undefined}>{t.pricing.card?.mode === 'once' ? '⚠ ' : ''}{cardLine(t.pricing, w, locale)}</small>}
          {!solo && <small>{t.state === 'confirmed' ? withWho(raw, person, w) : t.member === ANY || !memberName(raw, t.member) ? w.askedAnyone : w.askedFor({ name: memberName(raw, t.member) })}</small>}
          {t.phone && <small>{t.phone}</small>}
          {t.note && <small className="eb-quote">“{t.note}”</small>}
          <span className={`eb-badge is-${t.state}`}>{w.states[t.state]}</span>
          {t.flags.filter((f) => f !== 'coupon' || isOpen(t.state)).map((f) => <small key={f} className="eb-flag">⚠ {f === 'coupon' && t.pricing.couponProblem ? w.couponProblems[t.pricing.couponProblem]({ code: t.coupon }) : w.flags[f]}</small>)}
        </div>
        <div className="eb-row">
          {isOpen(t.state) && !solo && (
            <label className="eb-assign">
              <span>{w.assign}</span>
              <select value={memberFor(t)} disabled={!writable} onChange={(e) => setAssign({ ...assign, [keyOf(t)]: e.target.value })}>
                {[...team.filter((m) => able.includes(m.id)), ...team.filter((m) => !able.includes(m.id))].map((m) => (
                  <option key={m.id} value={m.id}>{able.includes(m.id) ? m.name : w.notTheirs({ name: m.name })}</option>
                ))}
              </select>
            </label>
          )}
          {isOpen(t.state) && <button type="button" className="eb-btn is-small" disabled={saver.busy || !writable} onClick={() => decide(t, 'confirmed')}>{w.confirm}</button>}
          {isLive(t.state) && <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={() => decide(t, t.state === 'confirmed' ? 'cancelled' : 'declined')}>{t.state === 'confirmed' ? w.cancel : w.decline}</button>}
          {t.phone && <a className="eb-btn is-small is-soft" href={whatsapp(message(t), t.phone)} target="_blank" rel="noreferrer">{t.state === 'confirmed' && t.date === plus(today, 1) ? w.remind : w.tellClient}</a>}
        </div>
      </article>
    )
  }

  return (
    <>
      <div className="eb-stats">
        <div><span>{w.statWeek}</span><strong>{live.filter((t) => dates.includes(t.date)).length}</strong></div>
        <div><span>{w.statPending}</span><strong>{pending.length}</strong></div>
        <div><span>{w.statServices}</span><strong>{active.length}</strong></div>
      </div>
      {setup.length > 0 && (
        <section className="eb-panel eb-setup">
          <h2>{w.setupTitle}</h2>
          <ul>
            {setup.map((s) => (
              <li key={s.text}><span>{s.text}</span><button type="button" className="eb-link" onClick={() => setTab(s.tab)}>{w.setupGo}</button></li>
            ))}
          </ul>
        </section>
      )}
      {asking.length > 0 && (
        <section className="eb-panel">
          <h2>{w.holidayAskTitle} <span className="eb-count">{asking.length}</span></h2>
          <p>{w.holidayAskLine}</p>
          {asking.map((h) => (
            <div key={h.date} className="eb-hours-row">
              <span><strong>{w.holidayAsk({ date: dateLabel(h.date, locale) })}</strong> · {holidayName(h, w)}</span>
              <span className="eb-row">
                <button type="button" className="eb-btn is-small" disabled={saver.busy || !writable} onClick={() => saver.run((x) => setHoliday(x, h, 'open', w), w.holidayOpened({ date: dateLabel(h.date, locale) }))}>{w.holidayYes}</button>
                <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={() => saver.run((x) => setHoliday(x, h, 'closed', w), w.holidayClosedNow({ date: dateLabel(h.date, locale) }))}>{w.holidayNo}</button>
              </span>
            </div>
          ))}
        </section>
      )}
      {withdrawn.length > 0 && (
        <section className="eb-panel eb-conflicts">
          <h2>{w.withdrawnTitle} <span className="eb-count">{withdrawn.length}</span></h2>
          <p>{w.withdrawnLine}</p>
          {withdrawn.map((t) => (
            <div key={keyOf(t)} className="eb-hours-row">
              <span>{dateLabel(t.date, locale, 'short')} · {clock(t.start)} · <strong>{t.name || w.someone}</strong> · {t.names.join(' + ')}</span>
              <button type="button" className="eb-btn is-small" disabled={saver.busy || !writable} onClick={() => takeNote(t)}>{w.takeNote}</button>
            </div>
          ))}
        </section>
      )}
      {remind.length > 0 && (
        <section className="eb-panel">
          <h2>{w.remindTitle} <span className="eb-count">{remind.length}</span></h2>
          <p>{w.remindLine}</p>
          {remind.map((t) => (
            <div key={keyOf(t)} className="eb-hours-row">
              <span>
                <strong>{clock(t.start)}</strong> · {t.name || w.someone} · {t.services.map((s) => s.name).join(' + ')}
                {!solo && memberName(raw, personOfTurn(t)) ? ` · ${memberName(raw, personOfTurn(t))}` : ''}
              </span>
              {t.phone ? (
                <a className={`eb-btn is-small${wasReminded(t) ? ' is-soft' : ''}`} href={whatsapp(w.msgReminder(turnVars(raw, t, w, locale)), t.phone)} target="_blank" rel="noreferrer" onClick={() => markReminded(t)}>
                  {wasReminded(t) ? w.reminded : w.remindOne}
                </a>
              ) : (
                <small className="eb-flag">⚠ {w.noPhone}</small>
              )}
            </div>
          ))}
        </section>
      )}
      <section className="eb-panel">
        <div className="eb-panel-head">
          <div>
            <p className="eb-eyebrow">{w.yourWeek}</p>
            <h2>{dateLabel(dates[0], locale, 'short')} — {dateLabel(dates[6], locale, 'short')}</h2>
          </div>
          <div className="eb-row">
            <button type="button" className="eb-btn is-small is-outline" onClick={() => setWeek(week - 1)} aria-label={w.prevWeek}>←</button>
            <button type="button" className="eb-btn is-small is-outline" onClick={() => setWeek(0)}>{w.today}</button>
            <button type="button" className="eb-btn is-small is-outline" onClick={() => setWeek(week + 1)} aria-label={w.nextWeek}>→</button>
          </div>
        </div>
        {!solo && (
          <div className="eb-filter" role="tablist" aria-label={w.whoFilter}>
            <button type="button" role="tab" aria-selected={who === 'all'} onClick={() => setWho('all')}>{w.everyone}</button>
            {team.map((m) => (
              <button key={m.id} type="button" role="tab" aria-selected={who === m.id} onClick={() => setWho(m.id)}>{m.name}</button>
            ))}
          </div>
        )}
        <div className="eb-week" ref={weekRef}>
          {dates.map((d) => {
            const list = inWeek.filter((t) => t.date === d)
            return (
              <div key={d} className={`eb-wday${d === today ? ' is-today' : ''}`}>
                <div className="eb-wday-head"><small>{weekdayName(weekday(d), locale, 'short')}</small><strong>{fromKey(d).getDate()}</strong></div>
                {list.map((t) => (
                  <div key={keyOf(t)} className={`eb-mini is-${t.state}`}>
                    <strong>{clock(t.start)}</strong>
                    <span>{t.name}</span>
                    {!solo && who === 'all' && <em className="eb-who">{memberName(raw, personOfTurn(t)) || w.anyoneShort}</em>}
                    <small>{t.services.map((s) => s.name).join(' + ')}</small>
                  </div>
                ))}
                {!list.length && <span className="eb-dash">—</span>}
              </div>
            )
          })}
        </div>
      </section>
      <section className="eb-panel">
        <h2>{w.pendingTitle} <span className="eb-count">{pending.length}</span></h2>
        {pending.length ? pending.map((t) => <div key={keyOf(t)}><p className="eb-date">{dateLabel(t.date, locale)}</p>{turn(t)}</div>) : <div className="eb-empty"><span>♡</span><h3>{w.allDone}</h3><p>{w.allDoneLine}</p></div>}
      </section>
      {upcoming.length > 0 && (
        <section className="eb-panel">
          <h2>{w.upcomingTitle} <span className="eb-count">{upcoming.filter(forWho).length}</span></h2>
          {upcoming.filter(forWho).map((t) => <div key={keyOf(t)}><p className="eb-date">{dateLabel(t.date, locale)}</p>{turn(t)}</div>)}
        </section>
      )}
      {recent.length > 0 && (
        <section className="eb-panel">
          <h2>{w.pastTitle}</h2>
          <p>{w.pastLine}</p>
          {recent.map((e) => (
            <div key={keyOf(e)} className="eb-hours-row">
              <span>
                {dateLabel(e.date, locale, 'short')} · {clock(e.start)} · <strong>{e.name || w.someone}</strong> · {e.names.filter(Boolean).join(' + ') || w.serviceGone}
                {e.noShow && <> · <span className="eb-badge is-declined">{w.noShowBadge}</span></>}
              </span>
              <button type="button" className="eb-link" disabled={saver.busy || !writable} onClick={() => setNoShow(e, !e.noShow)}>{e.noShow ? w.cameAfterAll : w.didNotCome}</button>
            </div>
          ))}
        </section>
      )}
      {free.length > 0 && (
        <section className="eb-panel">
          <h2>{w.orphansTitle}</h2>
          <p>{w.orphansLine}</p>
          {free.map((g) => (
            <div key={`${g.kind}|${g.key}`} className="eb-hours-row">
              <span>
                {g.name ? <strong>{g.name}</strong> : null}
                {g.name ? ' · ' : ''}
                {g.slots.length === 1 ? `${dateLabel(g.slots[0].date, locale)} · ${clock(g.slots[0].start)}–${clock(g.slots[0].start + g.slots[0].duration)}` : w.blockedTimes({ count: g.slots.length })}
              </span>
              <button type="button" className="eb-link" disabled={saver.busy || !writable} onClick={() => release(g)}>{w.release}</button>
            </div>
          ))}
        </section>
      )}
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * Services and prices
 * --------------------------------------------------------------------------------------------- */

interface ServiceForm {
  id: string
  name: string
  category: string
  description: string
  duration: string
  price: string
  /** A lower price for turns up to `saleUntil`; '' for none. */
  sale: string
  saleUntil: string
  from: boolean
  photo: string
  active: boolean
  popular: boolean
  /** Who does it; empty for everyone whose kinds include its category. */
  staff: string[]
}

function Services({ data, raw, w, locale, saver, writable }: { data: Studio; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [form, setFormState] = React.useState<ServiceForm | null>(null)
  // Opening a sheet clears an old line, so the one inside it is about this service.
  const setForm = (f: ServiceForm | null) => {
    if (!form && f) saver.setNotice('')
    setFormState(f)
  }
  const closeForm = React.useCallback(() => setFormState(null), [])
  useEscape(!!form, closeForm)
  const list = rows(data.services)
  const team = teamOf(raw)
  const edit = (id: string) => {
    const s = raw.services[id]
    setForm({ id, name: s?.name ?? '', category: s?.category ?? 'masajes', description: s?.description ?? '', duration: s?.duration ? String(s.duration) : '', price: s?.price ? String(Math.round(s.price / 100)) : '', sale: s?.sale ? String(Math.round(s.sale / 100)) : '', saleUntil: s?.saleUntil ?? '', from: s?.from === 'yes', photo: s?.photo ?? '', active: s?.active === 'yes', popular: s?.popular === 'yes', staff: (s?.staff ?? '').split(',').filter((m) => team.some((t) => t.id === m)) })
  }
  const create = () => setForm({ id: newId('svc'), name: '', category: 'masajes', description: '', duration: '60', price: '', sale: '', saleUntil: '', from: false, photo: 'masajes.webp', active: true, popular: false, staff: [] })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    if (form.active && Number(form.duration) < 15) return saver.setNotice(w.errDuration)
    const pesos = pesosOf
    const sale = pesos(form.sale)
    if (sale && sale >= pesos(form.price)) return saver.setNotice(w.errSale)
    if (sale && !form.saleUntil) return saver.setNotice(w.errSaleUntil)
    const ok = await saver.run((x) => {
      x.services[form.id] = {
        name: form.name.trim(),
        category: form.category as never,
        description: form.description.trim(),
        duration: Math.max(0, Math.min(480, Math.round(Number(form.duration) || 0))),
        price: pesos(form.price),
        sale,
        saleUntil: sale ? form.saleUntil : '',
        from: form.from ? 'yes' : 'no',
        photo: form.photo,
        active: form.active ? 'yes' : 'no',
        popular: form.popular ? 'yes' : 'no',
        staff: form.staff.join(','),
      }
    }, w.serviceSaved)
    if (ok) setForm(null)
  }
  const remove = async () => {
    if (!form) return
    const ok = await saver.run((x) => void delete x.services[form.id], w.serviceRemoved)
    if (ok) setForm(null)
  }

  return (
    <>
      <div className="eb-panel-head">
        <p>{w.servicesCount({ count: list.length, active: list.filter((s) => s.active === 'yes').length })}</p>
        <button type="button" className="eb-btn" disabled={!writable} onClick={create}>{w.addService}</button>
      </div>
      {CATEGORIES.map((c) => {
        const inCat = list.filter((s) => s.category === c)
        if (!inCat.length) return null
        return (
          <section key={c} className="eb-cat">
            <h2>{w.cats[c]}</h2>
            <div className="eb-admin-grid">
              {inCat.map((s) => (
                <article key={s.id} className="eb-admin-card">
                  <img src={photoOf(s.photo, s.category)} alt="" />
                  <div>
                    <div className="eb-row is-spread">
                      <h3>{s.name}</h3>
                      <span className={`eb-badge is-${s.active === 'yes' ? 'confirmed' : 'pending'}`}>{s.active === 'yes' ? w.visible : w.hidden}</span>
                    </div>
                    <p className="eb-muted">{duration(s.duration ?? 0, w)}{s.popular === 'yes' ? ` · ${w.popular}` : ''}{team.length > 1 ? ` · ${w.doneBy({ names: staffFor(raw, [s.id]).map((m) => memberName(raw, m)).join(', ') || '—' })}` : ''}</p>
                    <div className="eb-row is-spread">
                      <PriceTag raw={raw} s={s} date={dayKey()} w={w} locale={locale} />
                      <button type="button" className="eb-link" disabled={!writable} onClick={() => edit(s.id)}>{w.edit}</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      })}
      {form && (
        <div className="eb-backdrop" onClick={() => setForm(null)}>
          <form className="eb-sheet eb-form" role="dialog" aria-modal="true" aria-label={w.serviceForm} onSubmit={submit} onClick={(e) => e.stopPropagation()}>
            <div className="eb-panel-head"><h2>{w.serviceForm}</h2><button type="button" className="eb-x" onClick={() => setForm(null)} aria-label={w.close}>×</button></div>
            <label>{w.fName}<input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>{w.fCategory}<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{w.cats[c]}</option>)}</select></label>
            {team.length > 1 && (
              <fieldset className="eb-staff">
                <legend>{w.fStaff}</legend>
                {team.map((m) => (
                  <label key={m.id} className="eb-check">
                    <input type="checkbox" checked={form.staff.includes(m.id)} onChange={(e) => setForm({ ...form, staff: e.target.checked ? [...form.staff, m.id] : form.staff.filter((x) => x !== m.id) })} />
                    {m.name}
                  </label>
                ))}
                <p className="eb-muted">{form.staff.length ? w.fStaffSome : w.fStaffHint({ names: team.filter((m) => !m.categories.length || m.categories.includes(form.category)).map((m) => m.name).join(', ') || '—' })}</p>
              </fieldset>
            )}
            <label>{w.fDescription}<textarea rows={3} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={w.fDescriptionHint} /></label>
            <div className="eb-two">
              <label>{w.fDuration}<input type="number" min={15} max={480} step={15} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></label>
              <label>{w.fPrice}<input inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder={w.askPrice} /></label>
            </div>
            <div className="eb-two">
              <label>{w.fSale} <span className="eb-muted">{w.optional}</span><input inputMode="numeric" value={form.sale} onChange={(e) => setForm({ ...form, sale: e.target.value })} placeholder={w.fSaleHint} /></label>
              <label>{w.fSaleUntil}<input type="date" value={form.saleUntil} min={dayKey()} onChange={(e) => setForm({ ...form, saleUntil: e.target.value })} /></label>
            </div>
            <label className="eb-check"><input type="checkbox" checked={form.from} onChange={(e) => setForm({ ...form, from: e.target.checked })} />{w.fFrom}</label>
            <fieldset className="eb-photos">
              <legend>{w.fPhoto}</legend>
              {Object.keys(PHOTOS).map((p) => (
                <label key={p} className={form.photo === p ? 'is-on' : ''}>
                  <input type="radio" name="photo" value={p} checked={form.photo === p} onChange={() => setForm({ ...form, photo: p })} />
                  <img src={PHOTOS[p]} alt={p} />
                </label>
              ))}
              <p className="eb-muted">{w.fPhotoHint}</p>
            </fieldset>
            <label className="eb-check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />{w.fActive}</label>
            <label className="eb-check"><input type="checkbox" checked={form.popular} onChange={(e) => setForm({ ...form, popular: e.target.checked })} />{w.fPopular}</label>
            <SheetNotice saver={saver} w={w} />
            <button className="eb-btn is-wide" disabled={saver.busy || !writable}>{w.saveService}</button>
            {raw.services[form.id] && <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={remove}>{w.removeService}</button>}
          </form>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * Opening hours, the diary's rules and absences
 * --------------------------------------------------------------------------------------------- */

const DAYS = [1, 2, 3, 4, 5, 6, 0]

function WeekHours({ raw, w, locale, saver, writable, member }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean; member: string }) {
  const list = rows(raw.hours).filter((h) => (member ? h.member === member : !h.member))
  return (
    <>
      {DAYS.map((day) => {
        const today = list.filter((h) => h.weekday === day).sort((a, b) => mins(a.start) - mins(b.start))
        return (
          <div key={day} className="eb-hours-row">
            <strong>{weekdayName(day, locale)}</strong>
            <div>
              {today.map((h) => (
                <span key={h.id} className="eb-chip">
                  {h.start} — {h.end}
                  <button type="button" className="eb-x" disabled={saver.busy || !writable} aria-label={w.removeRange({ day: weekdayName(day, locale) })} onClick={() => saver.run((x) => void delete x.hours[h.id], w.rangeRemoved)}>×</button>
                </span>
              ))}
              {!today.length && <span className="eb-muted">{member ? w.notThatDay : w.closed}</span>}
            </div>
          </div>
        )
      })}
    </>
  )
}

function Hours({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const today = dayKey()
  const solo = isSolo(raw)
  const team = teamOf(raw)
  const rules = settingsOf(raw)
  const [range, setRange] = React.useState({ weekday: 1, start: '10:00', end: '19:00', member: '' })
  const [form, setForm] = React.useState({ buffer: String(rules.buffer), notice: String(rules.notice / 60), maxPerDay: rules.maxPerDay ? String(rules.maxPerDay) : '' })
  const [away, setAway] = React.useState({ from: '', to: '', allDay: true, start: '10:00', end: '14:00', member: '', reason: '' })
  const [shown, setShown] = React.useState<string | null>(null)
  const list = absences(raw).filter((a) => a.to >= today)
  const who = (id: string) => (id ? memberName(raw, id) : w.wholeStudio)
  const span = (a: Absence) =>
    `${a.from === a.to ? dateLabel(a.from, locale) : `${dateLabel(a.from, locale, 'short')} – ${dateLabel(a.to, locale, 'short')}`} · ${a.start === null ? w.allDay : `${clock(a.start)}–${clock(a.end!)}`}${solo ? '' : ` · ${who(a.member)}`}`

  const saveAway = async (e: React.FormEvent) => {
    e.preventDefault()
    const to = away.to || away.from
    if (!away.from || to < away.from) return saver.setNotice(w.errAwayDates)
    if (!away.allDay && !(mins(away.end) > mins(away.start))) return saver.setNotice(w.errRange)
    const id = newId('aus')
    const reason = away.reason.trim().slice(0, 120)
    const ok = await saver.run((x) => {
      x.absences[id] = { from: away.from, to, start: away.allDay ? '' : away.start, end: away.allDay ? '' : away.end, member: solo ? '' : away.member, reason }
      // Requests waiting inside the absence are answered «no» with its reason; confirmed ones wait for a message each.
      const a = absences(x).find((b) => b.id === id)
      if (a) for (const t of turnsInside(x, a)) if (isOpen(t.state)) applyDecision(x, t, 'declined', { reason, errors: { past: w.errPast, overlap: w.errOverlap, member: w.errMember, gone: w.errGone } })
    }, w.awaySaved)
    if (ok) {
      setShown(id)
      setAway({ ...away, from: '', to: '', reason: '' })
    }
  }

  return (
    <>
      <p className="eb-ribbon">{w.hoursRibbon({ from: dateLabel(today, locale, 'short'), to: dateLabel(plus(today, 30), locale, 'short') })}</p>
      <section className="eb-panel">
        <h2>{w.awayTitle}</h2>
        <p>{w.awayLine}</p>
        <form className="eb-away" onSubmit={saveAway}>
          <div className="eb-inline">
            <label>{w.from}<input type="date" min={today} required value={away.from} onChange={(e) => setAway({ ...away, from: e.target.value, to: away.to && away.to < e.target.value ? e.target.value : away.to })} /></label>
            <label>{w.to}<input type="date" min={away.from || today} value={away.to} onChange={(e) => setAway({ ...away, to: e.target.value })} /></label>
            {!solo && (
              <label>{w.who}<select value={away.member} onChange={(e) => setAway({ ...away, member: e.target.value })}>
                <option value="">{w.wholeStudio}</option>
                {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select></label>
            )}
          </div>
          <div className="eb-inline">
            <label className="eb-check"><input type="checkbox" checked={away.allDay} onChange={(e) => setAway({ ...away, allDay: e.target.checked })} />{w.allDay}</label>
            {!away.allDay && <label>{w.fromTime}<input type="time" step={900} value={away.start} onChange={(e) => setAway({ ...away, start: e.target.value })} /></label>}
            {!away.allDay && <label>{w.toTime}<input type="time" step={900} value={away.end} onChange={(e) => setAway({ ...away, end: e.target.value })} /></label>}
          </div>
          <div className="eb-inline">
            <label className="is-wide">{w.awayReason}<input value={away.reason} maxLength={120} placeholder={w.awayReasonHint} onChange={(e) => setAway({ ...away, reason: e.target.value })} /></label>
            <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveAway}</button>
          </div>
        </form>
        {list.map((a) => {
          const inside = turnsInside(raw, a)
          return (
            <div key={a.id} className="eb-hours-row">
              <span>{span(a)}{a.reason ? ` · «${a.reason}»` : ''}</span>
              <span className="eb-row">
                {inside.length > 0 && <button type="button" className="eb-link" onClick={() => setShown(shown === a.id ? null : a.id)}>{w.turnsInside({ count: inside.length })}</button>}
                <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={() => saver.run((x) => void (a.legacy ? delete x.closures[a.id] : delete x.absences[a.id]), w.awayRemoved)}>{w.deleteRow}</button>
              </span>
            </div>
          )
        })}
      </section>
      {shown && list.some((a) => a.id === shown) && <Conflicts raw={raw} absence={list.find((a) => a.id === shown)!} w={w} locale={locale} saver={saver} writable={writable} onClose={() => setShown(null)} />}
      <Holidays raw={raw} w={w} locale={locale} saver={saver} writable={writable} />

      <section className="eb-panel">
        <h2>{w.weekTitle}</h2>
        <p>{solo ? w.weekLine : w.weekLineTeam}</p>
        <WeekHours raw={raw} w={w} locale={locale} saver={saver} writable={writable} member="" />
        {!solo &&
          team.map((m) => (
            <details key={m.id} className="eb-member-hours" open={hasOwnHours(raw, m.id)}>
              <summary>{m.name} · {hasOwnHours(raw, m.id) ? w.ownHours : w.studioHours}</summary>
              {hasOwnHours(raw, m.id) && <WeekHours raw={raw} w={w} locale={locale} saver={saver} writable={writable} member={m.id} />}
            </details>
          ))}
        <form className="eb-inline" onSubmit={(e) => {
          e.preventDefault()
          if (!(mins(range.end) > mins(range.start))) return saver.setNotice(w.errRange)
          saver.run((x) => void (x.hours[newId('h')] = { weekday: range.weekday, start: range.start, end: range.end, member: solo ? '' : range.member }), w.rangeSaved)
        }}>
          {!solo && (
            <label>{w.who}<select value={range.member} onChange={(e) => setRange({ ...range, member: e.target.value })}>
              <option value="">{w.wholeStudio}</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select></label>
          )}
          <label>{w.day}<select value={range.weekday} onChange={(e) => setRange({ ...range, weekday: Number(e.target.value) })}>{DAYS.map((d) => <option key={d} value={d}>{weekdayName(d, locale)}</option>)}</select></label>
          <label>{w.from}<input type="time" step={900} required value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value })} /></label>
          <label>{w.to}<input type="time" step={900} required value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.addRange}</button>
        </form>
      </section>

      <section className="eb-panel">
        <h2>{w.rulesTitle}</h2>
        <p>{w.rulesLine}</p>
        <form className="eb-inline" onSubmit={(e) => {
          e.preventDefault()
          const n = (v: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)))
          saver.run((x) => {
            x.buffer = n(form.buffer, 120)
            x.notice = n(String(Number(form.notice) * 60), 10080)
            x.maxPerDay = n(form.maxPerDay, 50)
          }, w.rulesSaved)
        }}>
          <label>{w.ruleBuffer}<input type="number" min={0} max={120} step={5} value={form.buffer} onChange={(e) => setForm({ ...form, buffer: e.target.value })} /></label>
          <label>{w.ruleNotice}<input type="number" min={0} max={168} step={1} value={form.notice} onChange={(e) => setForm({ ...form, notice: e.target.value })} /></label>
          <label>{solo ? w.ruleMaxSolo : w.ruleMax}<input type="number" min={0} max={50} value={form.maxPerDay} placeholder={w.noLimit} onChange={(e) => setForm({ ...form, maxPerDay: e.target.value })} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveRules}</button>
        </form>
      </section>
    </>
  )
}

/**
 * The holidays of the next twelve months: whether she opens each one, the ones she took off, and her
 * own. Closing a day with turns opens the same list of clients to tell as an absence does.
 */
function Holidays({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const today = dayKey()
  const all = holidays(raw, today, plus(today, 365))
  const list = all.filter((h) => !h.removed)
  const removed = all.filter((h) => h.removed)
  const [form, setForm] = React.useState({ date: '', name: '' })
  const [shown, setShown] = React.useState<string | null>(null)
  // A closed holiday as an absence, with its name as the reason the clients' messages give.
  const closedOn = (date: string) => {
    const a = holidayAbsences(raw).find((b) => b.from === date)
    const h = list.find((b) => b.date === date)
    return a && h ? { ...a, reason: holidayName(h, w) } : undefined
  }
  const answer = async (h: Holiday, change: 'open' | 'closed' | 'remove' | 'restore', done: string) => {
    const ok = await saver.run((x) => setHoliday(x, h, change, w), done)
    if (ok && change === 'closed') setShown(h.date)
  }
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = form.name.trim().slice(0, 80)
    if (!form.date) return saver.setNotice(w.errAwayDates)
    if (!name) return saver.setNotice(w.errHolidayName)
    if (list.some((h) => h.date === form.date)) return saver.setNotice(w.errHolidayTaken)
    const ok = await saver.run((x) => {
      if (holidays(x, form.date, form.date).some((h) => !h.removed)) throw new Error(w.errHolidayTaken)
      setHoliday(x, { date: form.date, key: '', name, open: false, removed: false }, 'closed', w)
    }, w.holidayAdded)
    if (ok) {
      setShown(form.date)
      setForm({ date: '', name: '' })
    }
  }
  const conflict = shown ? closedOn(shown) : undefined
  return (
    <>
      <section className="eb-panel">
        <h2>{w.holidaysTitle}</h2>
        <p>{w.holidaysLine}</p>
        {list.map((h) => {
          const inside = closedOn(h.date) ? turnsInside(raw, closedOn(h.date)!) : []
          return (
            <div key={h.date} className="eb-hours-row">
              <span>
                <strong>{dateLabel(h.date, locale)}</strong> · {holidayName(h, w)} ·{' '}
                <span className={`eb-badge is-${h.open ? 'confirmed' : 'declined'}`}>{h.open ? w.holidayIsOpen : h.open === false ? w.holidayIsClosed : w.holidayUnanswered}</span>
              </span>
              <span className="eb-row">
                {inside.length > 0 && <button type="button" className="eb-link" onClick={() => setShown(shown === h.date ? null : h.date)}>{w.turnsInside({ count: inside.length })}</button>}
                {h.open !== true && <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={() => answer(h, 'open', w.holidayOpened({ date: dateLabel(h.date, locale) }))}>{w.holidayYes}</button>}
                {h.open !== false && <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={() => answer(h, 'closed', w.holidayClosedNow({ date: dateLabel(h.date, locale) }))}>{w.holidayNo}</button>}
                <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={() => answer(h, 'remove', w.holidayRemoved)}>{h.key ? w.holidayRemove : w.deleteRow}</button>
              </span>
            </div>
          )
        })}
        {removed.length > 0 && (
          <p className="eb-muted">
            {w.holidaysRemoved}:{' '}
            {removed.map((h, i) => (
              <React.Fragment key={h.date}>
                {i > 0 && ' · '}
                {dayMonth(h.date, locale)} {holidayName(h, w)}{' '}
                <button type="button" className="eb-link" disabled={saver.busy || !writable} onClick={() => answer(h, 'restore', w.holidayRestored)}>{w.holidayRestore}</button>
              </React.Fragment>
            ))}
          </p>
        )}
        <p className="eb-muted">{w.holidaysMoving}</p>
        <form className="eb-inline" onSubmit={add}>
          <label>{w.holidayDate}<input type="date" min={today} required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label className="is-wide">{w.holidayName}<input required maxLength={80} value={form.name} placeholder={w.holidayNameHint} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.holidayAdd}</button>
        </form>
      </section>
      {conflict && <Conflicts raw={raw} absence={conflict} w={w} locale={locale} saver={saver} writable={writable} onClose={() => setShown(null)} />}
    </>
  )
}

/**
 * The turns an absence falls on, one client at a time: WhatsApp opens one chat per message, so the
 * studio tells each client itself. «Avisar y cancelar» cancels a confirmed turn and opens the message;
 * «Ofrecer otro horario» does the same with the next free time with the same person.
 */
function Conflicts({ raw, absence, w, locale, saver, writable, onClose }: { raw: Studio; absence: Absence; w: W; locale: string; saver: Saver; writable: boolean; onClose: () => void }) {
  const today = dayKey()
  // The turns inside, plus the ones already answered for this absence, so the list does not jump.
  const answered = turns(raw).filter((t) => (t.state === 'declined' || t.state === 'cancelled') && t.date >= absence.from && t.date <= absence.to && t.date >= today && t.reason === absence.reason)
  const list = [...turnsInside(raw, absence), ...answered.filter((t) => !turnsInside(raw, absence).some((a) => a.owner === t.owner && a.id === t.id))].sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember, gone: w.errGone, reused: w.errReused }
  const cancel = (t: Turn) => {
    if (t.state !== 'confirmed' || !writable) return
    void saver.run((x) => {
      const fresh = turns(x).find((a) => a.owner === t.owner && a.id === t.id)
      if (!fresh) throw new Error(w.errGone)
      if (!sameRequest(fresh, t)) throw new Error(w.errChanged)
      if (fresh.state === 'confirmed') applyDecision(x, fresh, 'cancelled', { reason: absence.reason, errors })
    }, w.awayCancelled)
  }
  const reason = absence.reason ? w.reasonPart({ reason: absence.reason }) : ''
  const next = (t: Turn) => {
    const person = personOfTurn(t)
    const ids = t.services.map((s) => s.id)
    return firstFree(raw, ids, t.duration, person || ANY, new Date(), absence.from >= today ? absence.from : today)
  }
  return (
    <section className="eb-panel eb-conflicts" aria-live="polite">
      <div className="eb-panel-head">
        <h2>{list.length ? w.conflictsTitle({ count: list.length }) : w.conflictsNoneTitle}</h2>
        <button type="button" className="eb-x" onClick={onClose} aria-label={w.close}>×</button>
      </div>
      <p>{list.length ? w.conflictsLine : w.conflictsNone}</p>
      {list.map((t) => {
        const vars = { ...turnVars(raw, t, w, locale), reason }
        const offer = next(t)
        const offerText = offer ? w.msgAwayOffer({ ...vars, next: `${dateLabel(offer.date, locale)} ${w.at({ time: clock(offer.start) })}` }) : w.msgAwayCancel(vars)
        return (
          <article key={`${t.owner}|${t.id}`} className="eb-turn">
            <div className="eb-turn-time">{clock(t.start)}<small>{dateLabel(t.date, locale, 'short')}</small></div>
            <div className="eb-turn-info">
              <strong>{t.name || w.someone}</strong>
              <span>{t.services.map((s) => s.name).join(' + ')}{vars.with}</span>
              <span className={`eb-badge is-${t.state}`}>{w.states[t.state]}</span>
              {!t.phone && <small className="eb-flag">⚠ {w.noPhone}</small>}
            </div>
            {t.phone && (
              <div className="eb-row">
                <a className="eb-btn is-small" href={whatsapp(w.msgAwayCancel(vars), t.phone)} target="_blank" rel="noreferrer" onClick={() => cancel(t)}>{t.state === 'confirmed' ? w.tellAndCancel : w.tellClient}</a>
                <a className="eb-btn is-small is-outline" href={whatsapp(offerText, t.phone)} target="_blank" rel="noreferrer" onClick={() => cancel(t)}>{offer ? w.offerOther({ when: whenText(offer.date, offer.start, today, w, locale) }) : w.offerOtherNone}</a>
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------
 * The studio's page: profile, promos, packs, team, reviews, policies, questions
 * --------------------------------------------------------------------------------------------- */

type FieldKind = 'text' | 'long' | 'money' | 'stars' | 'date' | 'kind' | 'cats' | 'percent' | 'int' | 'code' | 'couponKind' | 'yesno' | 'service' | 'services'
interface Field {
  key: string
  kind: FieldKind
  /** The largest number a `percent` or `int` field takes. */
  max?: number
  /** What a new row starts with. */
  initial?: string
  /** Shown only when this holds for the values being edited. */
  when?: (v: Values) => boolean
}
interface ListSpec {
  field: keyof Studio
  title: string
  fields: Field[]
  /** The line under a row's title. */
  summary?: (row: Record<string, unknown> & { id: string }) => string
  /** Why these values cannot be saved (checked again inside the edit), or null. */
  invalid?: (values: Record<string, unknown>, x: Studio, id: string, w: W) => string | null
}
const STUDIO_LISTS: ListSpec[] = [
  {
    field: 'promos',
    title: 'title',
    fields: [{ key: 'title', kind: 'text' }, { key: 'text', kind: 'long' }, { key: 'from', kind: 'date' }, { key: 'until', kind: 'date' }, { key: 'service', kind: 'service' }],
    // A promo that ends before it starts would never show.
    invalid: (v, _x, _id, w) => (!String(v.title ?? '') ? w.errPromoTitle : v.from && v.until && String(v.until) < String(v.from) ? w.errPromoDates : null),
  },
  { field: 'packages', title: 'name', fields: [{ key: 'name', kind: 'text' }, { key: 'kind', kind: 'kind' }, { key: 'description', kind: 'long' }, { key: 'price', kind: 'money' }] },
  { field: 'team', title: 'name', fields: [{ key: 'name', kind: 'text' }, { key: 'role', kind: 'text' }, { key: 'bio', kind: 'long' }, { key: 'categories', kind: 'cats' }] },
  { field: 'reviews', title: 'name', fields: [{ key: 'name', kind: 'text' }, { key: 'service', kind: 'text' }, { key: 'text', kind: 'long' }, { key: 'stars', kind: 'stars' }] },
  { field: 'policies', title: 'title', fields: [{ key: 'title', kind: 'text' }, { key: 'text', kind: 'long' }] },
  { field: 'faqs', title: 'q', fields: [{ key: 'q', kind: 'text' }, { key: 'a', kind: 'long' }] },
]
const PROFILE: Field[] = [
  { key: 'name', kind: 'text' },
  { key: 'tagline', kind: 'text' },
  { key: 'about', kind: 'long' },
  { key: 'whatsapp', kind: 'text' },
  { key: 'instagram', kind: 'text' },
  { key: 'address', kind: 'text' },
  { key: 'area', kind: 'text' },
  { key: 'directions', kind: 'long' },
  { key: 'deposit', kind: 'long' },
]

type Values = Record<string, string>
const toValues = (row: Record<string, unknown> | undefined, fields: Field[]): Values =>
  Object.fromEntries(fields.map((f) => [f.key, !row ? f.initial ?? '' : f.kind === 'money' ? (row[f.key] ? String(Math.round(Number(row[f.key]) / 100)) : '') : row[f.key] == null ? '' : String(row[f.key])]))
const clampNumber = (v: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)))
function fromValue(f: Field, v: string, raw: Studio): unknown {
  switch (f.kind) {
    case 'money':
      return pesosOf(v)
    case 'stars':
      return Math.max(1, Math.min(5, Number(v) || 5))
    case 'kind':
      return v === 'gift' ? 'gift' : 'pack'
    case 'couponKind':
      return v === 'fixed' ? 'fixed' : 'percent'
    case 'yesno':
      return v === 'no' ? 'no' : 'yes'
    case 'percent':
      return clampNumber(v, f.max ?? 100)
    case 'int':
      return clampNumber(v, f.max ?? 10000)
    case 'code':
      return normCode(v)
    case 'service':
      return raw.services && Object.hasOwn(raw.services, v) ? v : ''
    case 'services':
      return listIds(v).filter((id) => raw.services && Object.hasOwn(raw.services, id)).join(',')
    default:
      return v.trim()
  }
}
const listIds = (v: string) => v.split(',').filter(Boolean)
const fromValues = (v: Values, fields: Field[], raw: Studio) => Object.fromEntries(fields.map((f) => [f.key, fromValue(f, v[f.key] ?? '', raw)]))

function Inputs({ fields, values, set, w, group, raw }: { fields: Field[]; values: Values; set: (v: Values) => void; w: W; group: string; raw: Studio }) {
  const services = rows(raw.services).filter((s) => s.name)
  return (
    <>
      {fields.map((f) => {
        if (f.when && !f.when(values)) return null
        const label = w.fields[group]?.[f.key] ?? f.key
        const hint = w.hints[group]?.[f.key]
        const on = (value: string) => set({ ...values, [f.key]: value })
        if (f.kind === 'long') return <label key={f.key}>{label}<textarea rows={3} maxLength={400} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
        if (f.kind === 'stars') return <label key={f.key}>{label}<select value={values[f.key] || '5'} onChange={(e) => on(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
        if (f.kind === 'kind') return <label key={f.key}>{label}<select value={values[f.key] || 'pack'} onChange={(e) => on(e.target.value)}><option value="pack">{w.pack}</option><option value="gift">{w.gift}</option></select></label>
        if (f.kind === 'couponKind') return <label key={f.key}>{label}<select value={values[f.key] || 'percent'} onChange={(e) => on(e.target.value)}><option value="percent">{w.couponPercent}</option><option value="fixed">{w.couponFixed}</option></select></label>
        if (f.kind === 'yesno') return <label key={f.key} className="eb-check"><input type="checkbox" checked={values[f.key] !== 'no'} onChange={(e) => on(e.target.checked ? 'yes' : 'no')} />{label}</label>
        if (f.kind === 'service')
          return (
            <label key={f.key}>{label}
              <select value={values[f.key]} onChange={(e) => on(e.target.value)}>
                <option value="">{w.noService}</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {hint && <span className="eb-muted">{hint}</span>}
            </label>
          )
        if (f.kind === 'cats' || f.kind === 'services') {
          const picked = listIds(values[f.key])
          const options = f.kind === 'cats' ? CATEGORIES.map((c) => ({ id: c as string, name: w.cats[c] as string })) : services.map((s) => ({ id: s.id, name: s.name ?? '' }))
          return (
            <fieldset key={f.key} className="eb-staff">
              <legend>{label}</legend>
              {options.map((o) => (
                <label key={o.id} className="eb-check">
                  <input type="checkbox" checked={picked.includes(o.id)} onChange={(e) => on((e.target.checked ? [...picked, o.id] : picked.filter((x) => x !== o.id)).join(','))} />
                  {o.name}
                </label>
              ))}
              {hint && <p className="eb-muted">{hint}</p>}
            </fieldset>
          )
        }
        if (f.kind === 'date') return <label key={f.key}>{label}<input type="date" value={values[f.key]} onChange={(e) => on(e.target.value)} /></label>
        if (f.kind === 'percent' || f.kind === 'int') return <label key={f.key}>{label}<input type="number" min={0} max={f.max ?? (f.kind === 'percent' ? 100 : 10000)} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
        if (f.kind === 'code') return <label key={f.key}>{label}<input required maxLength={24} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value.toUpperCase())} /></label>
        return <label key={f.key}>{label}<input inputMode={f.kind === 'money' ? 'numeric' : undefined} maxLength={160} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
      })}
    </>
  )
}

/** The studio's lists (promos, packs, codes...): a row per item, each edited in a sheet. */
function Lists({ specs, raw, w, locale, saver, writable, onRemove, extra }: { specs: ListSpec[]; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean; onRemove?: (field: keyof Studio, id: string) => void; extra?: (field: keyof Studio) => React.ReactNode }) {
  const [editing, setEditingState] = React.useState<{ field: keyof Studio; id: string; values: Values } | null>(null)
  const setEditing = (e: typeof editing) => {
    if (!editing && e) saver.setNotice('')
    setEditingState(e)
  }
  const close = React.useCallback(() => setEditingState(null), [])
  useEscape(!!editing, close)
  const remove = onRemove ?? ((field: keyof Studio, id: string) => void saver.run((x) => void delete (x[field] as Record<string, unknown>)[id], w.rowRemoved))
  const spec = editing && specs.find((l) => l.field === editing.field)
  return (
    <>
      {specs.map(({ field, fields, title, summary }) => {
        const list = rows(raw[field] as Record<string, Record<string, unknown>>)
        return (
          <section key={field} className="eb-panel">
            <div className="eb-panel-head">
              <div><h2>{w.lists[field].title}</h2><p>{w.lists[field].line}</p></div>
              <button type="button" className="eb-btn is-small" disabled={!writable} onClick={() => setEditing({ field, id: newId(String(field)), values: toValues(undefined, fields) })}>{w.addRow}</button>
            </div>
            {list.length === 0 && <p className="eb-muted">{w.lists[field].empty}</p>}
            {list.map((r) => (
              <div key={r.id} className="eb-hours-row">
                <span>
                  <strong>{String(r[title] ?? '')}</strong>
                  {field === 'packages' && r.price ? ` · ${money(Number(r.price), locale)}` : ''}
                  {summary && <small className="eb-sub">{summary(r)}</small>}
                </span>
                <span className="eb-row">
                  <button type="button" className="eb-link" disabled={!writable} onClick={() => setEditing({ field, id: r.id, values: toValues(r, fields) })}>{w.edit}</button>
                  <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={() => remove(field, r.id)}>{w.deleteRow}</button>
                </span>
              </div>
            ))}
            {extra?.(field)}
          </section>
        )
      })}
      {editing && spec && (
        <div className="eb-backdrop" onClick={() => setEditing(null)}>
          <form className="eb-sheet eb-form" role="dialog" aria-modal="true" aria-label={w.lists[editing.field].title} onClick={(e) => e.stopPropagation()} onSubmit={async (e) => {
            e.preventDefault()
            const values = fromValues(editing.values, spec.fields, raw)
            const why = spec.invalid?.(values, raw, editing.id, w)
            if (why) return saver.setNotice(why)
            const ok = await saver.run((x) => {
              const again = spec.invalid?.(values, x, editing.id, w)
              if (again) throw new Error(again)
              ;(x[editing.field] as Record<string, unknown>)[editing.id] = values
            }, w.rowSaved)
            if (ok) setEditing(null)
          }}>
            <div className="eb-panel-head"><h2>{w.lists[editing.field].title}</h2><button type="button" className="eb-x" onClick={() => setEditing(null)} aria-label={w.close}>×</button></div>
            <Inputs fields={spec.fields} values={editing.values} set={(values) => setEditing({ ...editing, values })} w={w} group={String(editing.field)} raw={raw} />
            <SheetNotice saver={saver} w={w} />
            <button className="eb-btn is-wide" disabled={saver.busy || !writable}>{w.saveRow}</button>
          </form>
        </div>
      )}
    </>
  )
}

function StudioEditor({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [profile, setProfile] = React.useState<Values>(() => toValues(raw as unknown as Record<string, unknown>, PROFILE))
  const [leaving, setLeaving] = React.useState<string | null>(null)
  const remove = (field: keyof Studio, id: string) => {
    // Someone with turns ahead leaves only once each turn has another person or was called off.
    if (field === 'team' && turnsOf(raw, id).length) return setLeaving(id)
    void saver.run((x) => {
      if (field === 'team') removeMember(x, id, w.errMemberBusy)
      else delete (x[field] as Record<string, unknown>)[id]
    }, w.rowRemoved).then((ok) => ok && setLeaving(null))
  }
  return (
    <>
      <form className="eb-panel eb-form" onSubmit={(e) => {
        e.preventDefault()
        saver.run((x) => void Object.assign(x, fromValues(profile, PROFILE, x)), w.profileSaved)
      }}>
        <h2>{w.profileTitle}</h2>
        <p>{w.profileLine}</p>
        <div className="eb-two"><Inputs fields={PROFILE.slice(0, 2)} values={profile} set={setProfile} w={w} group="profile" raw={raw} /></div>
        <Inputs fields={PROFILE.slice(2, 3)} values={profile} set={setProfile} w={w} group="profile" raw={raw} />
        <div className="eb-two"><Inputs fields={PROFILE.slice(3, 7)} values={profile} set={setProfile} w={w} group="profile" raw={raw} /></div>
        <Inputs fields={PROFILE.slice(7)} values={profile} set={setProfile} w={w} group="profile" raw={raw} />
        <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveProfile}</button>
      </form>
      <Lists
        specs={STUDIO_LISTS}
        raw={raw}
        w={w}
        locale={locale}
        saver={saver}
        writable={writable}
        onRemove={remove}
        extra={(field) => field === 'team' && leaving && Object.hasOwn(raw.team, leaving) && <Leaving raw={raw} member={leaving} w={w} locale={locale} saver={saver} writable={writable} onRemove={() => remove('team', leaving)} onClose={() => setLeaving(null)} />}
      />
    </>
  )
}

/** Takes a person off the team and everything that names her: own hours, absences, «Lo hace» lists. */
function removeMember(x: Studio, id: string, busy: string) {
  if (turnsOf(x, id).length) throw new Error(busy)
  delete x.team[id]
  for (const [k, h] of Object.entries(x.hours ?? {})) if (h?.member === id) delete x.hours[k]
  for (const [k, a] of Object.entries(x.absences ?? {})) if (a?.member === id) delete x.absences[k]
  for (const svc of Object.values(x.services ?? {})) if (svc?.staff) svc.staff = svc.staff.split(',').filter((m) => m && m !== id).join(',')
}

/**
 * A person with turns ahead: each confirmed turn goes to someone else who does it (or is called off),
 * each request asked for her is answered, one WhatsApp message per client; then she can be removed.
 */
function Leaving({ raw, member, w, locale, saver, writable, onRemove, onClose }: { raw: Studio; member: string; w: W; locale: string; saver: Saver; writable: boolean; onRemove: () => void; onClose: () => void }) {
  const name = memberName(raw, member)
  const list = turnsOf(raw, member)
  const [to, setTo] = React.useState<Record<string, string>>({})
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember, gone: w.errGone, reused: w.errReused }
  const act = (t: Turn, fn: (x: Studio, fresh: Turn) => void, done: string) =>
    void saver.run((x) => {
      const fresh = turns(x).find((a) => a.owner === t.owner && a.id === t.id)
      if (!fresh) throw new Error(w.errGone)
      if (!sameRequest(fresh, t)) throw new Error(w.errChanged)
      fn(x, fresh)
    }, done)
  return (
    <section className="eb-panel eb-conflicts" aria-live="polite">
      <div className="eb-panel-head">
        <h2>{list.length ? w.leavingTitle({ name, count: list.length }) : w.leavingDone({ name })}</h2>
        <button type="button" className="eb-x" onClick={onClose} aria-label={w.close}>×</button>
      </div>
      <p>{list.length ? w.leavingLine : w.leavingReady}</p>
      {list.map((t) => {
        const k = `${t.owner}|${t.id}`
        const others = staffFor(raw, t.services.map((s) => s.id)).filter((m) => m && m !== member)
        const next = to[k] ?? others[0] ?? ''
        const vars = turnVars(raw, t, w, locale)
        return (
          <article key={k} className="eb-turn">
            <div className="eb-turn-time">{clock(t.start)}<small>{dateLabel(t.date, locale, 'short')}</small></div>
            <div className="eb-turn-info">
              <strong>{t.name || w.someone}</strong>
              <span>{vars.services}</span>
              <span className={`eb-badge is-${t.state}`}>{w.states[t.state]}</span>
            </div>
            <div className="eb-row">
              {t.state === 'confirmed' && others.length > 0 && (
                <>
                  <label className="eb-assign">
                    <span>{w.moveTo}</span>
                    <select value={next} onChange={(e) => setTo({ ...to, [k]: e.target.value })}>{others.map((m) => <option key={m} value={m}>{memberName(raw, m)}</option>)}</select>
                  </label>
                  <a className="eb-btn is-small" href={whatsapp(w.msgReassigned({ ...vars, person: memberName(raw, next) }), t.phone)} target="_blank" rel="noreferrer" onClick={() => writable && act(t, (x, f) => reassign(x, f, next, errors), w.reassigned({ name: memberName(raw, next) }))}>{w.moveAndTell}</a>
                </>
              )}
              <a className="eb-btn is-small is-outline" href={whatsapp(t.state === 'confirmed' ? w.msgCancelled(vars) : w.msgDeclined(vars), t.phone)} target="_blank" rel="noreferrer" onClick={() => writable && act(t, (x, f) => applyDecision(x, f, t.state === 'confirmed' ? 'cancelled' : 'declined', { errors }), w.decided[t.state === 'confirmed' ? 'cancelled' : 'declined'])}>{t.state === 'confirmed' ? w.tellAndCancel : w.tellAndDecline}</a>
            </div>
          </article>
        )
      })}
      {!list.length && <button type="button" className="eb-btn" disabled={saver.busy || !writable} onClick={onRemove}>{w.removeMember({ name })}</button>}
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------
 * Payments: methods with their discount, codes and gift cards, and the studio's payment link.
 * Kunobi never handles money: the link is the studio's own (Mercado Pago, a bank...).
 * --------------------------------------------------------------------------------------------- */

function Payments({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [link, setLink] = React.useState(raw.payLink ?? '')
  const book = couponUseList(raw)
  const specs: ListSpec[] = [
    {
      field: 'payments',
      title: 'name',
      fields: [{ key: 'name', kind: 'text' }, { key: 'percent', kind: 'percent', max: 50, initial: '0' }],
      summary: (r) => (Number(r.percent) > 0 ? w.payPercent({ percent: Number(r.percent) }) : w.payNoDiscount),
      invalid: (v) => (String(v.name ?? '') ? null : w.errPayName),
    },
    {
      field: 'coupons',
      title: 'code',
      fields: [
        { key: 'code', kind: 'code' },
        { key: 'kind', kind: 'couponKind', initial: 'percent' },
        { key: 'percent', kind: 'percent', max: 100, when: (v) => v.kind !== 'fixed' },
        { key: 'amount', kind: 'money', when: (v) => v.kind === 'fixed' },
        { key: 'until', kind: 'date' },
        // A gift card's limit is its balance (or its one use): «Usos como máximo» is for percent codes.
        { key: 'maxUses', kind: 'int', max: 10000, initial: '0', when: (v) => v.kind !== 'fixed' },
        { key: 'services', kind: 'services' },
        { key: 'active', kind: 'yesno', initial: 'yes' },
        { key: 'note', kind: 'text' },
      ],
      summary: (r) => {
        const code = normCode(r.code)
        const used = couponUses(book, code)
        const max = Number(r.maxUses) || 0
        const left = r.kind === 'fixed' ? cardLeft(raw, code, book) : null
        const amount = money(Number(r.amount) || 0, locale)
        return [
          r.kind === 'fixed' ? amount : `${Number(r.percent) || 0} %`,
          typeof r.until === 'string' && r.until ? w.validUntil({ date: dayMonth(r.until, locale) }) : w.noEnd,
          left === null ? (max ? w.usesOf({ used, max }) : w.uses({ count: used })) : mode === 'once' ? (used ? w.cardUsed : w.cardUnused) : w.cardBalance({ left: money(left, locale), amount }),
          r.active === 'no' ? w.paused : '',
          typeof r.note === 'string' ? r.note : '',
        ]
          .filter(Boolean)
          .join(' · ')
      },
      invalid: (v, x, id) => {
        const code = String(v.code ?? '')
        if (!CODE.test(code)) return w.errCodeFormat
        if (rows(x.coupons).some((c) => c.id !== id && normCode(c.code) === code)) return w.errCodeTaken
        if (v.kind === 'percent' && !(Number(v.percent) > 0)) return w.errCodePercent
        if (v.kind === 'fixed' && !(Number(v.amount) > 0)) return w.errCodeAmount
        return null
      },
    },
  ]
  const valid = payLinkOf(raw.payLink)
  const mode = giftModeOf(raw)
  const setMode = (next: 'keep' | 'once') => next !== mode && saver.run((x) => void (x.giftLeftover = next), w.giftSaved)
  return (
    <>
      <section className="eb-panel">
        <h2>{w.payLinkTitle}</h2>
        <p>{w.payLinkLine}</p>
        <form className="eb-inline" onSubmit={(e) => {
          e.preventDefault()
          const v = link.trim()
          if (v && !payLinkOf(v)) return saver.setNotice(w.errPayLink)
          saver.run((x) => void (x.payLink = v ? payLinkOf(v) : ''), w.payLinkSaved)
        }}>
          <label className="is-wide">{w.payLinkLabel}<input type="url" inputMode="url" value={link} placeholder="https://link.mercadopago.com.ar/…" onChange={(e) => setLink(e.target.value)} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveLink}</button>
        </form>
        {valid ? <p className="eb-muted">{w.payLinkShown} <a href={valid} target="_blank" rel="noreferrer noopener">{w.payLinkTry}</a></p> : <p className="eb-muted">{w.payLinkNone}</p>}
      </section>
      <Lists specs={specs} raw={raw} w={w} locale={locale} saver={saver} writable={writable} />
      <section className="eb-panel">
        <h2>{w.giftTitle}</h2>
        <p>{w.giftLine}</p>
        <div className="eb-pay-list is-wide" role="radiogroup" aria-label={w.giftLine}>
          {(['keep', 'once'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className="eb-person" disabled={saver.busy || !writable} onClick={() => setMode(m)}>
              <span>
                <strong>{m === 'keep' ? w.giftKeep : w.giftOnce}</strong>
                <small>{m === 'keep' ? w.giftKeepLine : w.giftOnceLine}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <p className="eb-ribbon">{w.codesPrivate}</p>
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * The client book: everyone who asked for a turn, with their visits, from the studio's answers
 * --------------------------------------------------------------------------------------------- */

const WEEKS = [4, 6, 8, 12]

function Clients({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const now = useNow()
  const today = dayKey(now)
  const list = clientBook(raw, now)
  const [filter, setFilter] = React.useState<'all' | 'birthday' | 'away'>('all')
  const [saved, setWeeks] = useSaved<number>('semanas', 6)
  const weeks = WEEKS.includes(saved) ? saved : 6
  const [query, setQuery] = React.useState('')
  const month = today.slice(5, 7)
  const isBirthday = (c: { birthday: string }) => c.birthday.startsWith(`${month}-`)
  const isAway = (c: { last: string; next: string }) => !!c.last && c.last <= plus(today, -weeks * 7) && !c.next
  const q = query.trim().toLowerCase()
  const shown = list
    .filter((c) => (filter === 'birthday' ? isBirthday(c) : filter === 'away' ? isAway(c) : true))
    .filter((c) => !q || c.name.toLowerCase().includes(q) || (q.replace(/\D/g, '') && c.phone.replace(/\D/g, '').includes(q.replace(/\D/g, ''))))
  const studio = raw.name ?? ''
  const samples = Object.keys(raw.requests ?? {}).some((k) => SAMPLE.test(k))
  const birthdayText = (b: string) => {
    const [m, d] = b.split('-').map(Number)
    return new Date(2024, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'long' })
  }
  const first = (name: string) => name.replace(/\s*\(.*\)$/, '').split(' ')[0] || ''
  const removeSamples = () =>
    saver.run((x) => {
      for (const k of Object.keys(x.requests ?? {})) if (SAMPLE.test(k)) delete x.requests[k]
      for (const k of Object.keys(x.decisions ?? {})) if (SAMPLE.test(k)) delete x.decisions[k]
    }, w.samplesRemoved)
  return (
    <>
      {samples && (
        <p className="eb-notice">
          <span>{w.samplesLine}</span>
          <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={removeSamples}>{w.samplesRemove}</button>
        </p>
      )}
      <div className="eb-stats">
        <div><span>{w.clientsCount}</span><strong>{list.length}</strong></div>
        <div><span>{w.clientsBirthday}</span><strong>{list.filter(isBirthday).length}</strong></div>
        <div><span>{w.clientsAway({ weeks })}</span><strong>{list.filter(isAway).length}</strong></div>
      </div>
      <section className="eb-panel">
        <div className="eb-inline is-top">
          <label className="is-wide">{w.searchClient}<input type="search" value={query} placeholder={w.searchHint} onChange={(e) => setQuery(e.target.value)} /></label>
          <label>{w.awayFor}<select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>{WEEKS.map((n) => <option key={n} value={n}>{w.weeksN({ count: n })}</option>)}</select></label>
        </div>
        <div className="eb-filter" role="tablist" aria-label={w.clientsFilter}>
          <button type="button" role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>{w.everyone}</button>
          <button type="button" role="tab" aria-selected={filter === 'birthday'} onClick={() => setFilter('birthday')}>{w.filterBirthday}</button>
          <button type="button" role="tab" aria-selected={filter === 'away'} onClick={() => setFilter('away')}>{w.filterAway({ weeks })}</button>
        </div>
        {!shown.length && <div className="eb-empty"><span>♡</span><h3>{list.length ? w.noClientsMatch : w.noClients}</h3><p>{list.length ? '' : w.noClientsLine}</p></div>}
        <div className="eb-clients">
          {shown.map((c) => {
            const vars = { name: first(c.name), studio, link: raw.clientUrl ?? '' }
            return (
              <article key={c.key} className="eb-client-card">
                <div className="eb-client-head">
                  <span className="eb-avatar is-small" aria-hidden="true">{(c.name || '?').slice(0, 1)}</span>
                  <span>
                    <strong>{c.name || w.someone}</strong>
                    <small>{c.phone || w.noPhone}</small>
                    {isBirthday(c) && <span className="eb-badge is-confirmed">{w.birthdayBadge}</span>}
                  </span>
                </div>
                <dl className="eb-facts">
                  <div><dt>{w.factVisits}</dt><dd>{c.visits}</dd></div>
                  <div><dt>{w.factLast}</dt><dd>{c.last ? dateLabel(c.last, locale, 'short') : '—'}</dd></div>
                  <div><dt>{w.factTotal}</dt><dd>{money(c.total, locale)}</dd></div>
                  {c.birthday && <div><dt>{w.factBirthday}</dt><dd>{birthdayText(c.birthday)}</dd></div>}
                  {c.next && <div><dt>{w.factNext}</dt><dd>{dateLabel(c.next, locale, 'short')}</dd></div>}
                  {c.noShows > 0 && <div><dt>{w.factNoShows}</dt><dd>{c.noShows}</dd></div>}
                  {c.cancels > 0 && <div><dt>{w.factCancels}</dt><dd>{c.cancels}</dd></div>}
                </dl>
                {c.phone && (
                  <div className="eb-row">
                    {isBirthday(c) && <a className="eb-btn is-small" href={whatsapp(w.msgBirthday(vars), c.phone)} target="_blank" rel="noreferrer">{w.sendBirthday}</a>}
                    {isAway(c) && <a className="eb-btn is-small" href={whatsapp(w.msgComeBack(vars), c.phone)} target="_blank" rel="noreferrer">{w.sendComeBack}</a>}
                    <a className="eb-btn is-small is-outline" href={whatsapp(w.msgHello(vars), c.phone)} target="_blank" rel="noreferrer">{w.writeClient}</a>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * The numbers: turns, an estimate of what came in, and a CSV for a spreadsheet
 * --------------------------------------------------------------------------------------------- */

type Period = 'month' | 'last' | 'quarter' | 'year'
const PERIODS: Period[] = ['month', 'last', 'quarter', 'year']
function rangeOf(p: Period, today: string): [string, string] {
  const [y, m] = today.split('-').map(Number)
  if (p === 'month') return [dayKey(new Date(y, m - 1, 1)), dayKey(new Date(y, m, 0))]
  if (p === 'last') return [dayKey(new Date(y, m - 2, 1)), dayKey(new Date(y, m - 1, 0))]
  if (p === 'quarter') return [plus(today, -89), today]
  return [`${y}-01-01`, `${y}-12-31`]
}

function Bars({ title, list, label, w, locale }: { title: string; list: { key: string; count: number; total: number }[]; label: (key: string) => string; w: W; locale: string }) {
  const max = Math.max(1, ...list.map((r) => r.total))
  return (
    <section className="eb-panel">
      <h2>{title}</h2>
      {!list.length && <p className="eb-muted">{w.noData}</p>}
      <ul className="eb-bars">
        {list.map((r) => (
          <li key={r.key}>
            <span className="eb-bars-name">{label(r.key)}</span>
            <span className="eb-meter" aria-hidden="true"><i style={{ width: `${Math.round((r.total / max) * 100)}%` }} /></span>
            <span className="eb-bars-value">{money(r.total, locale)} <small>{w.turnsN({ count: r.count })}</small></span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Numbers({ raw, w, locale }: { raw: Studio; w: W; locale: string }) {
  const now = useNow()
  const today = dayKey(now)
  const [period, setPeriod] = React.useState<Period>('month')
  const [copied, setCopied] = React.useState(false)
  const [from, to] = rangeOf(period, today)
  const r = report(raw, from, to, now)
  const solo = isSolo(raw)
  const payName = (id: string) => (id ? payOf(raw, id)?.name ?? w.payGone : w.payNone)
  const table = () => [
    w.csvHead as string[],
    ...r.entries.map((e) => {
      const counts = e.state === 'confirmed' && !e.noShow
      return [e.date, clock(e.start), e.name, e.phone, e.names.join(' + '), memberName(raw, e.member), e.noShow ? w.noShowBadge : w.states[e.state], e.pay ? payName(e.pay) : '', e.coupon, counts ? Math.round(e.total / 100) : '']
    }),
  ]
  const file = () => csv(table(), locale.startsWith('es') ? ';' : ',')
  const download = () => {
    const url = URL.createObjectURL(new Blob([file()], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `turnos-${from}-${to}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return (
    <>
      <div className="eb-panel-head">
        <div className="eb-filter" role="tablist" aria-label={w.periodLabel}>
          {PERIODS.map((p) => <button key={p} type="button" role="tab" aria-selected={period === p} onClick={() => setPeriod(p)}>{w.periods[p]}</button>)}
        </div>
        <p className="eb-muted">{dateLabel(from, locale, 'short')} — {dateLabel(to, locale, 'short')}</p>
      </div>
      <div className="eb-stats is-five">
        <div><span>{w.statRevenue}</span><strong>{money(r.revenue, locale)}</strong></div>
        <div><span>{w.statAverage}</span><strong>{money(r.average, locale)}</strong></div>
        <div><span>{w.statConfirmed}</span><strong>{r.confirmed}</strong></div>
        <div><span>{w.statCancelled}</span><strong>{r.cancelled + r.declined}</strong></div>
        <div><span>{w.statNoShows}</span><strong>{r.noShows}</strong></div>
        <div><span>{w.statWithdrawn}</span><strong>{r.withdrawn}</strong></div>
      </div>
      <p className="eb-ribbon">{w.reportLine}</p>
      <div className="eb-report">
        <Bars title={w.byService} list={r.byService} label={(k) => k} w={w} locale={locale} />
        {!solo && <Bars title={w.byPerson} list={r.byPerson} label={(k) => memberName(raw, k) || w.unassigned} w={w} locale={locale} />}
        <Bars title={w.byPay} list={r.byPay} label={payName} w={w} locale={locale} />
        <Bars title={w.topClients} list={r.top} label={(k) => r.top.find((c) => c.key === k)?.name || w.someone} w={w} locale={locale} />
      </div>
      <section className="eb-panel">
        <h2>{w.exportTitle}</h2>
        <p>{w.exportLine}</p>
        <div className="eb-row">
          <button type="button" className="eb-btn" disabled={!r.entries.length} onClick={download}>{w.exportCsv}</button>
          <button type="button" className="eb-btn is-outline" disabled={!r.entries.length} onClick={async () => setCopied(await copyText(tsv(table())))}>{copied ? w.copied : w.copyCsv}</button>
        </div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * The link clients book from
 * --------------------------------------------------------------------------------------------- */

function Share({ raw, w, saver, writable }: { raw: Studio; w: W; saver: Saver; writable: boolean }) {
  const [url, setUrl] = React.useState(raw.clientUrl ?? '')
  const [copied, setCopied] = React.useState(false)
  const link = raw.clientUrl || w.linkPlaceholder
  const text = w.shareMessage({ studio: raw.name ?? '', link })
  return (
    <>
      <section className="eb-panel eb-share">
        <span className="eb-big" aria-hidden="true">♡</span>
        <h2>{w.shareTitle}</h2>
        <p>{w.shareLine}</p>
        {raw.clientUrl ? <a className="eb-url" href={raw.clientUrl} target="_blank" rel="noreferrer">{raw.clientUrl}</a> : <p className="eb-notice">{w.noLink}</p>}
        <div className="eb-row is-center">
          <button type="button" className="eb-btn is-outline" onClick={async () => setCopied(await copyText(text))}>{copied ? w.copied : w.copyMessage}</button>
          <a className="eb-btn" href={whatsapp(text)} target="_blank" rel="noreferrer">{w.sendWhatsappShare}</a>
        </div>
        <pre className="eb-message">{text}</pre>
      </section>
      <section className="eb-panel">
        <h2>{w.howTitle}</h2>
        <ol className="eb-how">{(w.howSteps as string[]).map((s) => <li key={s}>{s}</li>)}</ol>
        <form className="eb-inline" onSubmit={(e) => { e.preventDefault(); saver.run((x) => void (x.clientUrl = url.trim()), w.linkSaved) }}>
          <label>{w.yourLink}<input type="url" value={url} placeholder="https://kunobi.live/…" onChange={(e) => setUrl(e.target.value)} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveLink}</button>
        </form>
        <p className="eb-muted">{w.phoneTip}</p>
      </section>
    </>
  )
}
