import * as React from 'react'
import {
  CATEGORIES,
  PHOTOS,
  PLACEHOLDERS,
  type Studio,
  type StoreStatus,
  type Turn,
  busyOf,
  clock,
  copyText,
  decisionFor,
  orphans,
  readDecisions,
  readSlots,
  withoutSlot,
  dateLabel,
  dayKey,
  fromKey,
  isLive,
  isOpen,
  mins,
  money,
  newId,
  overlap,
  photoOf,
  plus,
  rows,
  save,
  turns,
  useNow,
  weekday,
  weekdayName,
  whatsapp,
} from './model'
import { duration, priceText } from './Client'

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

function Agenda({ data, raw, w, locale, saver, writable, setTab }: { data: Studio; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean; setTab: (t: Tab) => void }) {
  const now = useNow()
  const today = dayKey(now)
  const [week, setWeek] = React.useState(0)
  const all = turns(raw)
  const live = all.filter((t) => isLive(t.state))
  const pending = live.filter((t) => isOpen(t.state) && t.date >= today)
  const upcoming = live.filter((t) => t.state === 'confirmed' && t.date >= today)
  const start = plus(today, -((weekday(today) + 6) % 7) + week * 7)
  const dates = Array.from({ length: 7 }, (_, i) => plus(start, i))
  const services = rows(raw.services)
  const active = services.filter((s) => s.active === 'yes')

  const setup = [
    !raw.whatsapp && { text: w.setupWhatsapp, tab: 'estudio' as Tab },
    !raw.instagram && { text: w.setupInstagram, tab: 'estudio' as Tab },
    services.some((s) => s.active === 'yes' && !s.price) && { text: w.setupPrices, tab: 'servicios' as Tab },
    services.some((s) => s.photo && PLACEHOLDERS.has(s.photo)) && { text: w.setupPhotos, tab: 'servicios' as Tab },
    rows(raw.reviews).some((r) => /ejemplo/i.test(r.name ?? '')) && { text: w.setupReviews, tab: 'estudio' as Tab },
    !raw.clientUrl && { text: w.setupLink, tab: 'compartir' as Tab },
  ].filter(Boolean) as { text: string; tab: Tab }[]

  const decide = (t: Turn, state: 'confirmed' | 'declined' | 'cancelled') =>
    saver.run((x) => {
      if (state === 'confirmed') {
        if (fromKey(t.date, t.start) <= new Date()) throw new Error(w.errPast)
        if (turns(x).some((a) => !(a.owner === t.owner && a.id === t.id) && a.state === 'confirmed' && overlap(a, t))) throw new Error(w.errOverlap)
      }
      const answers = readDecisions(x, t.owner)
      const before = answers.find((a) => a.id === t.id)
      // A confirmed time blocks the diary from the studio's own `agenda`, never from what the client wrote.
      if (before?.slot && x.agenda && Object.hasOwn(x.agenda, before.slot)) delete x.agenda[before.slot]
      const slot = state === 'confirmed' ? newId('a') : undefined
      if (slot) x.agenda[slot] = { date: t.date, start: t.start, duration: t.duration }
      x.decisions[t.owner] = { items: JSON.stringify([...answers.filter((a) => a.id !== t.id), decisionFor(t, state, slot)]) }
      // Once answered, the request no longer holds the client's own slot.
      const row = Object.hasOwn(x.requests, t.owner) ? x.requests[t.owner] : undefined
      if (row) row.busy = busyOf(withoutSlot(readSlots(row.busy), t))
    }, w.decided[state])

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
    const vars = { name: t.name.split(' ')[0] || '', studio: data.name ?? '', when: `${dateLabel(t.date, locale)} ${w.at({ time: clock(t.start) })}`, services: t.services.map((s) => s.name).join(' + '), deposit: raw.deposit ?? '' }
    if (t.state === 'confirmed') return t.date === plus(today, 1) ? w.msgReminder(vars) : w.msgConfirmed(vars)
    if (t.state === 'declined') return w.msgDeclined(vars)
    if (t.state === 'cancelled') return w.msgCancelled(vars)
    return w.msgPending(vars)
  }

  const turn = (t: Turn) => (
    <article className="eb-turn">
      <div className="eb-turn-time">{clock(t.start)}<small>{clock(t.start + t.duration)}</small></div>
      <div className="eb-turn-info">
        <strong>{t.name || w.someone}</strong>
        <span>{t.services.map((s) => s.name).join(' + ')} · {money(t.total, locale)}</span>
        {t.phone && <small>{t.phone}</small>}
        {t.note && <small className="eb-quote">“{t.note}”</small>}
        <span className={`eb-badge is-${t.state}`}>{w.states[t.state]}</span>
        {t.flags.map((f) => <small key={f} className="eb-flag">⚠ {w.flags[f]}</small>)}
      </div>
      <div className="eb-row">
        {(t.state === 'pending' || t.state === 'changed') && <button type="button" className="eb-btn is-small" disabled={saver.busy || !writable} onClick={() => decide(t, 'confirmed')}>{w.confirm}</button>}
        {isLive(t.state) && <button type="button" className="eb-btn is-small is-outline" disabled={saver.busy || !writable} onClick={() => decide(t, t.state === 'confirmed' ? 'cancelled' : 'declined')}>{t.state === 'confirmed' ? w.cancel : w.decline}</button>}
        {t.phone && <a className="eb-btn is-small is-soft" href={whatsapp(message(t), t.phone)} target="_blank" rel="noreferrer">{t.state === 'confirmed' && t.date === plus(today, 1) ? w.remind : w.tellClient}</a>}
      </div>
    </article>
  )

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
        <div className="eb-week">
          {dates.map((d) => (
            <div key={d} className={`eb-wday${d === today ? ' is-today' : ''}`}>
              <div className="eb-wday-head"><small>{weekdayName(weekday(d), locale, 'short')}</small><strong>{fromKey(d).getDate()}</strong></div>
              {live.filter((t) => t.date === d).map((t) => (
                <div key={`${t.owner}|${t.id}`} className={`eb-mini is-${t.state}`}>
                  <strong>{clock(t.start)}</strong>
                  <span>{t.name}</span>
                  <small>{t.services.map((s) => s.name).join(' + ')}</small>
                </div>
              ))}
              {!live.some((t) => t.date === d) && <span className="eb-dash">—</span>}
            </div>
          ))}
        </div>
      </section>
      <section className="eb-panel">
        <h2>{w.pendingTitle} <span className="eb-count">{pending.length}</span></h2>
        {pending.length ? pending.map((t) => <div key={`${t.owner}|${t.id}`}><p className="eb-date">{dateLabel(t.date, locale)}</p>{turn(t)}</div>) : <div className="eb-empty"><span>♡</span><h3>{w.allDone}</h3><p>{w.allDoneLine}</p></div>}
      </section>
      {upcoming.length > 0 && (
        <section className="eb-panel">
          <h2>{w.upcomingTitle} <span className="eb-count">{upcoming.length}</span></h2>
          {upcoming.map((t) => <div key={`${t.owner}|${t.id}`}><p className="eb-date">{dateLabel(t.date, locale)}</p>{turn(t)}</div>)}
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
}

function Services({ data, raw, w, locale, saver, writable }: { data: Studio; raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [form, setForm] = React.useState<ServiceForm | null>(null)
  const list = rows(data.services)
  const edit = (id: string) => {
    const s = raw.services[id]
    setForm({ id, name: s?.name ?? '', category: s?.category ?? 'masajes', description: s?.description ?? '', duration: s?.duration ? String(s.duration) : '', price: s?.price ? String(Math.round(s.price / 100)) : '', from: s?.from === 'yes', photo: s?.photo ?? '', active: s?.active === 'yes', popular: s?.popular === 'yes' })
  }
  const create = () => setForm({ id: newId('svc'), name: '', category: 'masajes', description: '', duration: '60', price: '', from: false, photo: 'masajes.webp', active: true, popular: false })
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
                    <p className="eb-muted">{duration(s.duration ?? 0, w)}{s.popular === 'yes' ? ` · ${w.popular}` : ''}</p>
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
 * Opening hours and days off
 * --------------------------------------------------------------------------------------------- */

function Hours({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const today = dayKey()
  const [range, setRange] = React.useState({ weekday: 1, start: '10:00', end: '19:00' })
  const [off, setOff] = React.useState({ date: '', note: '' })
  return (
    <>
      <p className="eb-ribbon">{w.hoursRibbon({ from: dateLabel(today, locale, 'short'), to: dateLabel(plus(today, 30), locale, 'short') })}</p>
      <section className="eb-panel">
        <h2>{w.weekTitle}</h2>
        <p>{w.weekLine}</p>
        {[1, 2, 3, 4, 5, 6, 0].map((day) => {
          const list = rows(raw.hours).filter((h) => h.weekday === day).sort((a, b) => mins(a.start) - mins(b.start))
          return (
            <div key={day} className="eb-hours-row">
              <strong>{weekdayName(day, locale)}</strong>
              <div>
                {list.map((h) => (
                  <span key={h.id} className="eb-chip">
                    {h.start} — {h.end}
                    <button type="button" className="eb-x" disabled={saver.busy || !writable} aria-label={w.removeRange({ day: weekdayName(day, locale) })} onClick={() => saver.run((x) => void delete x.hours[h.id], w.rangeRemoved)}>×</button>
                  </span>
                ))}
                {!list.length && <span className="eb-muted">{w.closed}</span>}
              </div>
            </div>
          )
        })}
        <form className="eb-inline" onSubmit={(e) => {
          e.preventDefault()
          if (!(mins(range.end) > mins(range.start))) return saver.setNotice(w.errRange)
          saver.run((x) => void (x.hours[newId('h')] = { ...range }), w.rangeSaved)
        }}>
          <label>{w.day}<select value={range.weekday} onChange={(e) => setRange({ ...range, weekday: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{weekdayName(d, locale)}</option>)}</select></label>
          <label>{w.from}<input type="time" step={900} required value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value })} /></label>
          <label>{w.to}<input type="time" step={900} required value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.addRange}</button>
        </form>
      </section>
      <section className="eb-panel">
        <h2>{w.offTitle}</h2>
        <p>{w.offLine}</p>
        <form className="eb-inline" onSubmit={(e) => {
          e.preventDefault()
          saver.run((x) => void (x.closures[newId('c')] = { date: off.date, note: off.note.trim() }), w.offSaved).then((ok) => ok && setOff({ date: '', note: '' }))
        }}>
          <label>{w.date}<input type="date" min={today} required value={off.date} onChange={(e) => setOff({ ...off, date: e.target.value })} /></label>
          <label>{w.offNote}<input value={off.note} maxLength={80} placeholder={w.offNoteHint} onChange={(e) => setOff({ ...off, note: e.target.value })} /></label>
          <button className="eb-btn" disabled={saver.busy || !writable}>{w.addOff}</button>
        </form>
        {rows(raw.closures).filter((c) => (c.date ?? '') >= today).sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')).map((c) => (
          <div key={c.id} className="eb-hours-row">
            <span>{dateLabel(c.date ?? today, locale)}{c.note ? ` · ${c.note}` : ''}</span>
            <button type="button" className="eb-link" disabled={saver.busy || !writable} onClick={() => saver.run((x) => void delete x.closures[c.id], w.offRemoved)}>{w.reopen}</button>
          </div>
        ))}
      </section>
    </>
  )
}

/* ------------------------------------------------------------------------------------------------
 * The studio's page: profile, promos, packs, team, reviews, policies, questions
 * --------------------------------------------------------------------------------------------- */

type FieldKind = 'text' | 'long' | 'money' | 'stars' | 'date' | 'kind'
interface Field { key: string; kind: FieldKind }
const LISTS: { field: keyof Studio; fields: Field[]; title: string }[] = [
  { field: 'promos', title: 'title', fields: [{ key: 'title', kind: 'text' }, { key: 'text', kind: 'long' }, { key: 'until', kind: 'date' }] },
  { field: 'packages', title: 'name', fields: [{ key: 'name', kind: 'text' }, { key: 'kind', kind: 'kind' }, { key: 'description', kind: 'long' }, { key: 'price', kind: 'money' }] },
  { field: 'team', title: 'name', fields: [{ key: 'name', kind: 'text' }, { key: 'role', kind: 'text' }, { key: 'bio', kind: 'long' }] },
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
        if (f.kind === 'date') return <label key={f.key}>{label}<input type="date" value={values[f.key]} onChange={(e) => on(e.target.value)} /></label>
        return <label key={f.key}>{label}<input inputMode={f.kind === 'money' ? 'numeric' : undefined} maxLength={160} value={values[f.key]} placeholder={hint} onChange={(e) => on(e.target.value)} /></label>
      })}
    </>
  )
}

function StudioEditor({ raw, w, locale, saver, writable }: { raw: Studio; w: W; locale: string; saver: Saver; writable: boolean }) {
  const [profile, setProfile] = React.useState<Values>(() => toValues(raw as unknown as Record<string, unknown>, PROFILE))
  const [editing, setEditing] = React.useState<{ field: keyof Studio; id: string; values: Values } | null>(null)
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
                  <button type="button" className="eb-link is-danger" disabled={saver.busy || !writable} onClick={() => saver.run((x) => void delete (x[field] as Record<string, unknown>)[r.id], w.rowRemoved)}>{w.deleteRow}</button>
                </span>
              </div>
            ))}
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
