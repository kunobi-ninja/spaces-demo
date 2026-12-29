import * as React from 'react'
import {
  ANY,
  CATEGORIES,
  PHOTOS,
  PLACEHOLDERS,
  type Absence,
  type Studio,
  type StoreStatus,
  type Turn,
  absences,
  applyDecision,
  busyOf,
  clock,
  copyText,
  dateLabel,
  dayKey,
  firstFree,
  fromKey,
  hasOwnHours,
  isLive,
  isOpen,
  isSolo,
  memberName,
  mins,
  money,
  newId,
  orphans,
  personOfTurn,
  photoOf,
  plus,
  readDecisions,
  readSlots,
  reassign,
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
  useNow,
  weekday,
  weekdayName,
  whatsapp,
  withoutSlot,
} from './model'
import { duration, priceText, whenText, withWho } from './Client'

type W = Record<string, any>
export type Tab = 'agenda' | 'servicios' | 'horarios' | 'estudio' | 'compartir'
export const TABS: Tab[] = ['agenda', 'servicios', 'horarios', 'estudio', 'compartir']
const ICONS: Record<Tab, string> = { agenda: '◷', servicios: '✧', horarios: '◴', estudio: '✿', compartir: '↗' }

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
          <span className="eb-flower" aria-hidden="true">✿</span>
        </div>
        {!writable && <p className="eb-notice">{w.readOnly}</p>}
        {saver.notice && (
          <p className="eb-notice" role="status">
            {saver.notice}
            <button type="button" className="eb-x" onClick={() => saver.setNotice('')} aria-label={w.close}>×</button>
          </p>
        )}
        {tab === 'agenda' && <Agenda data={data} raw={raw} w={w} locale={locale} saver={saver} writable={writable} setTab={setTab} />}
        {tab === 'servicios' && <Services data={data} raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'horarios' && <Hours raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'estudio' && <StudioEditor raw={raw} w={w} locale={locale} saver={saver} writable={writable} />}
        {tab === 'compartir' && <Share raw={raw} w={w} saver={saver} writable={writable} />}
      </main>
    </div>
  )
}

type Saver = ReturnType<typeof useSaver>

/** The words a turn's WhatsApp messages fill in: who, where, when, what and with whom. */
export function turnVars(raw: Studio, t: Turn, w: W, locale: string) {
  const who = memberName(raw, personOfTurn(t))
  return { name: t.name.split(' ')[0] || '', studio: raw.name ?? '', when: `${dateLabel(t.date, locale)} ${w.at({ time: clock(t.start) })}`, services: t.services.map((s) => s.name).join(' + '), deposit: raw.deposit ?? '', with: who ? w.withName({ name: who }) : '' }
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
  const pending = live.filter((t) => isOpen(t.state) && t.date >= today)
  const upcoming = live.filter((t) => t.state === 'confirmed' && t.date >= today)
  const start = plus(today, -((weekday(today) + 6) % 7) + week * 7)
  const dates = Array.from({ length: 7 }, (_, i) => plus(start, i))
  const services = rows(raw.services)
  const active = services.filter((s) => s.active === 'yes')
  // A person's week: their confirmed turns, and the requests asked for them or for anyone who does it.
  const forWho = (t: Turn) => who === 'all' || personOfTurn(t) === who || (!personOfTurn(t) && staffFor(raw, t.services.map((s) => s.id)).includes(who))
  const inWeek = live.filter(forWho)

  const setup = [
    !raw.whatsapp && { text: w.setupWhatsapp, tab: 'estudio' as Tab },
    !raw.instagram && { text: w.setupInstagram, tab: 'estudio' as Tab },
    services.some((s) => s.active === 'yes' && !s.price) && { text: w.setupPrices, tab: 'servicios' as Tab },
    services.some((s) => s.photo && PLACEHOLDERS.has(s.photo)) && { text: w.setupPhotos, tab: 'servicios' as Tab },
    rows(raw.reviews).some((r) => /ejemplo/i.test(r.name ?? '')) && { text: w.setupReviews, tab: 'estudio' as Tab },
    !raw.clientUrl && { text: w.setupLink, tab: 'compartir' as Tab },
  ].filter(Boolean) as { text: string; tab: Tab }[]

  const keyOf = (t: Turn) => `${t.owner}|${t.id}`
  const memberFor = (t: Turn) => assign[keyOf(t)] ?? suggestMember(raw, t, readDecisions(raw, t.owner).find((a) => a.id === t.id)?.slot)
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember }
  const decide = (t: Turn, state: 'confirmed' | 'declined' | 'cancelled') =>
    saver.run((x) => {
      // Decide only on what the owner saw: a request the client changed meanwhile must be looked at again.
      const fresh = turns(x).find((a) => a.owner === t.owner && a.id === t.id)
      if (!fresh) throw new Error(w.errGone)
      if (!sameRequest(fresh, t)) throw new Error(w.errChanged)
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
          <span>{t.services.map((s) => s.name).join(' + ')} · {money(t.total, locale)}</span>
          {!solo && <small>{t.state === 'confirmed' ? withWho(raw, person, w) : t.member === ANY || !memberName(raw, t.member) ? w.askedAnyone : w.askedFor({ name: memberName(raw, t.member) })}</small>}
          {t.phone && <small>{t.phone}</small>}
          {t.note && <small className="eb-quote">“{t.note}”</small>}
          <span className={`eb-badge is-${t.state}`}>{w.states[t.state]}</span>
          {t.flags.map((f) => <small key={f} className="eb-flag">⚠ {w.flags[f]}</small>)}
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
        <div className="eb-week">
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
  from: boolean
  photo: string
  active: boolean
  popular: boolean
  /** Who does it; empty for everyone whose kinds include its category. */
  staff: string[]
}

function Services({ data, raw, w, locale, saver, writable }: { data: Studio; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [form, setForm] = React.useState<ServiceForm | null>(null)
  const list = rows(data.services)
  const team = teamOf(raw)
  const edit = (id: string) => {
    const s = raw.services[id]
    setForm({ id, name: s?.name ?? '', category: s?.category ?? 'masajes', description: s?.description ?? '', duration: s?.duration ? String(s.duration) : '', price: s?.price ? String(Math.round(s.price / 100)) : '', from: s?.from === 'yes', photo: s?.photo ?? '', active: s?.active === 'yes', popular: s?.popular === 'yes', staff: (s?.staff ?? '').split(',').filter((m) => team.some((t) => t.id === m)) })
  }
  const create = () => setForm({ id: newId('svc'), name: '', category: 'masajes', description: '', duration: '60', price: '', from: false, photo: 'masajes.webp', active: true, popular: false, staff: [] })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    if (form.active && Number(form.duration) < 15) return saver.setNotice(w.errDuration)
    const ok = await saver.run((x) => {
      x.services[form.id] = {
        name: form.name.trim(),
        category: form.category as never,
        description: form.description.trim(),
        duration: Math.max(0, Math.min(480, Math.round(Number(form.duration) || 0))),
        price: Math.max(0, Math.round(Number(form.price.replace(/\D/g, '')) || 0)) * 100,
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
                      <strong>{priceText(s, w, locale)}</strong>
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
      if (a) for (const t of turnsInside(x, a)) if (isOpen(t.state)) applyDecision(x, t, 'declined', { reason, errors: { past: w.errPast, overlap: w.errOverlap, member: w.errMember } })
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
 * The turns an absence falls on, one client at a time: WhatsApp opens one chat per message, so the
 * studio tells each client itself. «Avisar y cancelar» cancels a confirmed turn and opens the message;
 * «Ofrecer otro horario» does the same with the next free time with the same person.
 */
function Conflicts({ raw, absence, w, locale, saver, writable, onClose }: { raw: Studio; absence: Absence; w: W; locale: string; saver: Saver; writable: boolean; onClose: () => void }) {
  const today = dayKey()
  // The turns inside, plus the ones already answered for this absence, so the list does not jump.
  const answered = turns(raw).filter((t) => (t.state === 'declined' || t.state === 'cancelled') && t.date >= absence.from && t.date <= absence.to && t.date >= today && t.reason === absence.reason)
  const list = [...turnsInside(raw, absence), ...answered.filter((t) => !turnsInside(raw, absence).some((a) => a.owner === t.owner && a.id === t.id))].sort((a, b) => (a.date + clock(a.start)).localeCompare(b.date + clock(b.start)))
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember }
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

type FieldKind = 'text' | 'long' | 'money' | 'stars' | 'date' | 'kind' | 'cats'
interface Field { key: string; kind: FieldKind }
const LISTS: { field: keyof Studio; fields: Field[]; title: string }[] = [
  { field: 'promos', title: 'title', fields: [{ key: 'title', kind: 'text' }, { key: 'text', kind: 'long' }, { key: 'until', kind: 'date' }] },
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
  Object.fromEntries(fields.map((f) => [f.key, f.kind === 'money' ? (row?.[f.key] ? String(Math.round(Number(row[f.key]) / 100)) : '') : row?.[f.key] == null ? '' : String(row[f.key])]))
const fromValues = (v: Values, fields: Field[]) =>
  Object.fromEntries(
    fields.map((f) => [
      f.key,
      f.kind === 'money' ? Math.max(0, Math.round(Number(v[f.key].replace(/\D/g, '')) || 0)) * 100 : f.kind === 'stars' ? Math.max(1, Math.min(5, Number(v[f.key]) || 5)) : f.kind === 'kind' ? (v[f.key] === 'gift' ? 'gift' : 'pack') : v[f.key].trim(),
    ])
  )

function Inputs({ fields, values, set, w, group }: { fields: Field[]; values: Values; set: (v: Values) => void; w: W; group: string }) {
  return (
    <>
      {fields.map((f) => {
        const label = w.fields[group]?.[f.key] ?? f.key
        const hint = w.hints[group]?.[f.key]
        const on = (value: string) => set({ ...values, [f.key]: value })
        if (f.kind === 'long') return <label key={f.key}>{label}<textarea rows={3} maxLength={400} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
        if (f.kind === 'stars') return <label key={f.key}>{label}<select value={values[f.key] || '5'} onChange={(e) => on(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
        if (f.kind === 'kind') return <label key={f.key}>{label}<select value={values[f.key] || 'pack'} onChange={(e) => on(e.target.value)}><option value="pack">{w.pack}</option><option value="gift">{w.gift}</option></select></label>
        if (f.kind === 'cats') {
          const on2 = values[f.key].split(',').filter(Boolean)
          return (
            <fieldset key={f.key} className="eb-staff">
              <legend>{label}</legend>
              {CATEGORIES.map((c) => (
                <label key={c} className="eb-check">
                  <input type="checkbox" checked={on2.includes(c)} onChange={(e) => on((e.target.checked ? [...on2, c] : on2.filter((x) => x !== c)).join(','))} />
                  {w.cats[c]}
                </label>
              ))}
              {hint && <p className="eb-muted">{hint}</p>}
            </fieldset>
          )
        }
        if (f.kind === 'date') return <label key={f.key}>{label}<input type="date" value={values[f.key]} onChange={(e) => on(e.target.value)} /></label>
        return <label key={f.key}>{label}<input inputMode={f.kind === 'money' ? 'numeric' : undefined} maxLength={160} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
      })}
    </>
  )
}

function StudioEditor({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [profile, setProfile] = React.useState<Values>(() => toValues(raw as unknown as Record<string, unknown>, PROFILE))
  const [editing, setEditing] = React.useState<{ field: keyof Studio; id: string; values: Values } | null>(null)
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
        saver.run((x) => void Object.assign(x, fromValues(profile, PROFILE)), w.profileSaved)
      }}>
        <h2>{w.profileTitle}</h2>
        <p>{w.profileLine}</p>
        <div className="eb-two"><Inputs fields={PROFILE.slice(0, 2)} values={profile} set={setProfile} w={w} group="profile" /></div>
        <Inputs fields={PROFILE.slice(2, 3)} values={profile} set={setProfile} w={w} group="profile" />
        <div className="eb-two"><Inputs fields={PROFILE.slice(3, 7)} values={profile} set={setProfile} w={w} group="profile" /></div>
        <Inputs fields={PROFILE.slice(7)} values={profile} set={setProfile} w={w} group="profile" />
        <button className="eb-btn" disabled={saver.busy || !writable}>{w.saveProfile}</button>
      </form>
      {LISTS.map(({ field, fields, title }) => {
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
                <span><strong>{String(r[title] ?? '')}</strong>{field === 'packages' && r.price ? ` · ${money(Number(r.price), locale)}` : ''}</span>
                <span className="eb-row">
                  <button type="button" className="eb-link" disabled={!writable} onClick={() => setEditing({ field, id: r.id, values: toValues(r, fields) })}>{w.edit}</button>
                  <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={() => remove(field, r.id)}>{w.deleteRow}</button>
                </span>
              </div>
            ))}
            {field === 'team' && leaving && Object.hasOwn(raw.team, leaving) && <Leaving raw={raw} member={leaving} w={w} locale={locale} saver={saver} writable={writable} onRemove={() => remove('team', leaving)} onClose={() => setLeaving(null)} />}
          </section>
        )
      })}
      {editing && (
        <div className="eb-backdrop" onClick={() => setEditing(null)}>
          <form className="eb-sheet eb-form" role="dialog" aria-modal="true" aria-label={w.lists[editing.field].title} onClick={(e) => e.stopPropagation()} onSubmit={async (e) => {
            e.preventDefault()
            const spec = LISTS.find((l) => l.field === editing.field)!
            const ok = await saver.run((x) => void ((x[editing.field] as Record<string, unknown>)[editing.id] = fromValues(editing.values, spec.fields)), w.rowSaved)
            if (ok) setEditing(null)
          }}>
            <div className="eb-panel-head"><h2>{w.lists[editing.field].title}</h2><button type="button" className="eb-x" onClick={() => setEditing(null)} aria-label={w.close}>×</button></div>
            <Inputs fields={LISTS.find((l) => l.field === editing.field)!.fields} values={editing.values} set={(values) => setEditing({ ...editing, values })} w={w} group={String(editing.field)} />
            <button className="eb-btn is-wide" disabled={saver.busy || !writable}>{w.saveRow}</button>
          </form>
        </div>
      )}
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
  const errors = { past: w.errPast, overlap: w.errOverlap, member: w.errMember }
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
