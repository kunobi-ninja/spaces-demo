import * as React from 'react'
import {
  ANY,
  BOOK_AHEAD_DAYS,
  CATEGORIES,
  CODE,
  HERO,
  type Booking,
  type Category,
  type Hint,
  type Pricing,
  type Studio,
  type StoreStatus,
  MAX_PENDING,
  MAX_PENDING_MINUTES,
  busyOf,
  clock,
  dateLabel,
  dayHints,
  dayKey,
  firstFree,
  freeSlots,
  freeTimes,
  fromKey,
  giftModeOf,
  hoursOn,
  instagram,
  isAhead,
  isDay,
  isLive,
  isOpen,
  keepNewest,
  isMember,
  isSolo,
  mapsLink,
  memberName,
  mins,
  money,
  newId,
  normCode,
  parseList,
  payLinkOf,
  payMethods,
  pendingSlots,
  personOfTurn,
  photoOf,
  plus,
  priceOn,
  pricingOf,
  promosOn,
  rows,
  save,
  slotOf,
  staffFor,
  turns,
  useLinkItem,
  useEscape,
  useNow,
  useSaved,
  weekday,
  weekdayName,
  whatsapp,
} from './model'

type W = Record<string, any>
type Service = Studio['services'][string] & { id: string }

export function duration(min: number, w: W) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h && m ? w.durHM({ h, m }) : h ? w.durH({ h }) : w.durM({ m })
}

export function priceText(s: { price?: number | null; from?: string | null }, w: W, locale: string) {
  if (!s.price) return w.askPrice
  return s.from === 'yes' ? w.fromPrice({ price: money(s.price, locale) }) : money(s.price, locale)
}

/** A service's price on `date`, with the list price struck out while a sale lasts. */
export function PriceTag({ raw, s, date, w, locale }: { raw: Studio; s: { id: string; price?: number | null; from?: string | null }; date: string; w: W; locale: string }) {
  const p = priceOn(raw, s.id, date)
  if (!p.sale) return <strong>{priceText(s, w, locale)}</strong>
  return (
    <span className="eb-sale">
      <s aria-label={w.listPrice({ price: money(p.list, locale) })}>{money(p.list, locale)}</s>
      <strong>{priceText({ ...s, price: p.price }, w, locale)}</strong>
      <small>{w.saleUntil({ date: dateLabel(p.until, locale, 'short') })}</small>
    </span>
  )
}

/** «$ 25.200 (Efectivo −10 %)», with the code and what the sale prices save, for a summary or a message. */
export function priceLines(p: Pricing, w: W, locale: string) {
  const out: string[] = []
  if (p.saved > 0) out.push(w.savedSale({ amount: money(p.saved, locale) }))
  if (p.coupon) out.push(w.couponOff({ code: p.coupon.code, amount: money(p.coupon.discount, locale) }))
  if (p.couponPending) out.push(w.couponPending({ code: p.couponPending }))
  if (p.pay) out.push(p.pay.percent ? w.payOff({ method: p.pay.name, percent: p.pay.percent }) : w.payWith({ method: p.pay.name }))
  return out
}
/** A holiday's name: a national one in the page's language, the owner's own as she wrote it. */
export const holidayName = (h: { key?: string; holiday?: string; name?: string; reason?: string }, w: W): string =>
  ((h.key || h.holiday) && w.holidayNames?.[(h.key || h.holiday)!]) || h.name || h.reason || ''

export const totalText = (p: Pricing, w: W, locale: string) => (p.from ? w.fromPrice({ price: money(p.total, locale) }) : money(p.total, locale))

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const pad2 = (n: number) => String(n).padStart(2, '0')

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000)
const mondayOf = (date: string) => plus(date, -((weekday(date) + 6) % 7))
/** Mañana before 13:00, tarde before 19:00, noche after. */
const partOf = (t: number) => (t < 13 * 60 ? 'morning' : t < 19 * 60 ? 'afternoon' : 'night')
const PARTS = ['morning', 'afternoon', 'night'] as const

/** «con Sol», or «con quien esté libre» for anyone or for someone no longer on the team. */
export function withWho(raw: Studio, id: string | null | undefined, w: W) {
  const name = id && id !== ANY ? memberName(raw, id) : ''
  return name ? w.withPerson({ name }) : w.anyone
}

/** «hoy 16:00», «mañana 10:30» or «jue 8 ene 10:30». */
export function whenText(date: string, start: number, today: string, w: W, locale: string) {
  const day = date === today ? w.relToday : date === plus(today, 1) ? w.relTomorrow : dateLabel(date, locale, 'short')
  return `${day} ${clock(start)}`
}

/** Everything a client sees: the studio, its services with prices, and a turn request to WhatsApp. */
export function Client({ data, raw, status, w, locale, onUnlock }: { data: Studio; raw: Studio; status: StoreStatus; w: W; locale: string; onUnlock?: () => void }) {
  const now = useNow()
  const today = dayKey(now)
  const services = rows(data.services).filter((s) => s.active === 'yes' && (s.duration ?? 0) >= 15)
  const byId = React.useMemo(() => new Map(services.map((s) => [s.id, s])), [services])
  const writable = status.status === 'open' && !!status.canEdit
  const actorId = status.actor?.id ?? 'yo'
  const ig = instagram(data.instagram)
  const studio = data.name || w.studioFallback
  const solo = isSolo(raw)

  const [cart, setCart] = useSaved<string[]>('turno', [])
  const chosen = cart.map((id) => byId.get(id)).filter(Boolean) as Service[]
  const ids = chosen.map((s) => s.id)
  const minutes = chosen.reduce((sum, s) => sum + (s.duration ?? 0), 0)
  const methods = payMethods(data)
  const [payChoice, setPay] = useSaved<string>('pago', '')
  const pay = methods.some((m) => m.id === payChoice) ? payChoice : ''
  const [code, setCode] = React.useState('')
  const toggle = (id: string) => setCart((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))

  // The person: only people who do every chosen service; a choice that no longer fits falls back to anyone.
  const able = solo ? [] : staffFor(raw, ids)
  const [choice, setChoice] = useSaved<string>('persona', ANY)
  const person = !solo && choice !== ANY && able.includes(choice) ? choice : ANY
  const personLabel = person === ANY ? w.anyone : w.withPerson({ name: memberName(raw, person) })

  const [filter, setFilter] = React.useState<'all' | Category>('all')
  const [dayPicked, setDate] = React.useState(today)
  // A page left open past midnight moves on to the new day, never a day that is gone.
  const date = dayPicked < today ? today : dayPicked
  const [picked, setPicked] = React.useState<{ date: string; start: number } | null>(null)
  const [me, setMe] = useSaved<{ name: string; phone: string; birthday?: string }>('datos', { name: '', phone: '', birthday: '' })
  const [bMonth = '', bDay = ''] = (me.birthday ?? '').split('-')
  const [note, setNote] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [notice, setNotice] = React.useState('')
  const [sent, setSent] = React.useState<(Booking & { kept: boolean }) | null>(null)
  // The long form gives way to a short answer: bring it (and its WhatsApp button) into view, on the phone too.
  React.useEffect(() => {
    if (sent) document.getElementById('eb-sent')?.scrollIntoView({ block: 'center' })
  }, [sent])

  const { item, setItem, linkTo } = useLinkItem()
  const open = item ? byId.get(item) : undefined
  const closeSheet = React.useCallback(() => setItem(null), [setItem])
  useEscape(!!open, closeSheet)
  React.useEffect(() => {
    if (item && byId.has(item)) document.getElementById(`s-${item}`)?.scrollIntoView({ block: 'center' })
  }, [item])

  // One week at a time, from this week to the one the booking window ends in.
  const thisMonday = mondayOf(today)
  const lastWeek = Math.floor(daysBetween(thisMonday, plus(today, BOOK_AHEAD_DAYS)) / 7)
  const [week, setWeek] = React.useState(0)
  const days = Array.from({ length: 7 }, (_, i) => plus(thisMonday, week * 7 + i))
  const hints = dayHints(raw, days, ids, minutes, person, now)
  const slots = minutes ? freeSlots(raw, date, ids, minutes, person, now) : []
  const time = picked && picked.date === date && slots.some((s) => s.start === picked.start) ? picked.start : null
  const first = minutes && (solo || able.length) ? firstFree(raw, ids, minutes, person, now) : null
  // The price for the day the client is looking at: sale prices count for turns up to their last day.
  const price = pricingOf(data, { date, services: ids.map((id) => ({ id })), pay, coupon: code })
  const dayHint = days.includes(date) ? hints[days.indexOf(date)] : dayHints(raw, [date], ids, minutes, person, now)[0]
  // A gift card: clients cannot read the codes, so what they see is the studio's rule and, once the
  // studio confirmed a turn with this card, its balance as the studio wrote it in their answers.
  const giftMode = giftModeOf(data)
  const typed = normCode(code)
  const mineAll = turns(raw).filter((t) => t.owner === actorId)
  const known = CODE.test(typed) ? mineAll.find((t) => t.state === 'confirmed' && t.coupon === typed && t.cardLeft !== undefined)?.cardLeft : undefined
  const elsewhere = CODE.test(typed) && mineAll.some((t) => isLive(t.state) && isAhead(t, now) && (t.coupon ?? '') === typed)
  const cardLines: string[] = !CODE.test(typed)
    ? []
    : [
        giftMode === 'once'
          ? w.cardOnceLine({ total: money(price.total, locale) })
          : known !== undefined
            ? [w.cardYours({ code: typed, left: money(known, locale) }), chosen.length ? w.cardAfter({ left: money(Math.max(0, known - price.total), locale) }) : ''].filter(Boolean).join(' ')
            : w.cardKeepLine,
        elsewhere ? (giftMode === 'once' ? w.cardTwiceOnce : w.cardTwiceKeep) : '',
      ].filter(Boolean)
  const pickDay = (day: string) => {
    setDate(day)
    setNotice('')
  }
  const goFirst = () => {
    if (!first) return
    setWeek(Math.floor(daysBetween(thisMonday, first.date) / 7))
    setDate(first.date)
    setPicked({ date: first.date, start: first.start })
  }
  const monthHead = `${fromKey(days[0]).toLocaleDateString(locale, { month: 'long' })} · ${fromKey(days[0]).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} – ${fromKey(days[6]).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`
  const hintText = (h: Hint) => (h.kind === 'many' ? w.hintMany : h.kind === 'few' ? w.hintFew : h.kind === 'full' ? w.hintFull : h.kind === 'closed' ? w.hintClosed : h.kind === 'open' ? w.hintOpen : '')

  // A client's turns until they end; a request nobody answered before its time is gone.
  const mine = turns(raw).filter((t) => t.owner === actorId && fromKey(t.date, t.start + t.duration) > now && !(isOpen(t.state) && !isAhead(t, now)))
  const shown = services.filter((s) => filter === 'all' || s.category === filter)
  const categories = CATEGORIES.filter((c) => services.some((s) => s.category === c))
  const openToday = hoursOn(raw, today)
  const payLink = payLinkOf(raw.payLink)
  const promos = promosOn(data, today)

  const bookingMessage = (b: Booking, name: string) => {
    const p = pricingOf(data, b)
    const extra = priceLines(p, w, locale)
    return w.bookingMessage({
      studio,
      name: name || w.someone,
      services: b.services.map((s) => `• ${s.name}`).join('\n'),
      when: `${dateLabel(b.date, locale)}, ${clock(b.start)} – ${clock(b.start + b.duration)}`,
      person: solo ? '' : `\n👤 ${withWho(raw, b.member, w)}`,
      duration: duration(b.duration, w),
      total: `${totalText(p, w, locale)}${extra.length ? ` (${extra.join(' · ')})` : ''}`,
      note: b.note ? `\n${w.notePrefix} ${b.note}` : '',
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setNotice('')
    if (!chosen.length) return setNotice(w.errService)
    // The time picked was taken meanwhile (another client asked first): say so, not «pick a time».
    if (time === null) return setNotice(picked && picked.date === date ? w.errTaken : w.errTime)
    if (!me.name.trim() || me.phone.replace(/\D/g, '').length < 8) {
      document.getElementById('eb-datos')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return setNotice(w.errContact)
    }
    const coupon = normCode(code)
    if (coupon && !CODE.test(coupon)) {
      document.getElementById('eb-code')?.focus()
      return setNotice(w.errCode)
    }
    const booking: Booking = {
      id: newId('t'),
      date,
      start: time,
      duration: minutes,
      services: chosen.map((s) => ({ id: s.id, name: raw.services?.[s.id]?.name ?? s.name ?? '', price: priceOn(raw, s.id, date).price, ...(s.from === 'yes' || !s.price ? { from: true } : {}) })),
      // When only one person does it, the request names her, so the studio and the message do too.
      member: person === ANY && able.length === 1 ? able[0] : person,
      ...(note.trim() ? { note: note.trim().slice(0, 300) } : {}),
      at: new Date().toISOString(),
      ...(pay ? { pay } : {}),
      ...(coupon ? { coupon } : {}),
    }
    if (!writable) {
      setSent({ ...booking, kept: false })
      return
    }
    setBusy(true)
    const failed = await save((x) => {
      const prior = x.requests[actorId] ?? { name: '', phone: '', list: '[]', busy: '[]' }
      const list = parseList(prior.list)
      const open = pendingSlots(x, actorId, list).filter((b) => b.date >= today)
      if (open.length >= MAX_PENDING || open.reduce((n, b) => n + b.duration, 0) + booking.duration > MAX_PENDING_MINUTES) throw new Error(w.errTooMany)
      // Only someone on the team who does these services, and only a time they are free.
      if (booking.member !== ANY && (!isMember(x, booking.member) || !staffFor(x, ids).includes(booking.member))) throw new Error(w.errPerson)
      if (!freeTimes(x, booking.date, ids, booking.duration, booking.member, new Date()).includes(booking.start)) throw new Error(w.errTaken)
      const next = keepNewest(x, actorId, [...list.filter((b) => b.date >= plus(today, -60)), booking])
      x.requests[actorId] = { name: me.name.trim().slice(0, 100), phone: me.phone.trim().slice(0, 40), birthday: bMonth && bDay ? `${bMonth}-${bDay}` : '', list: JSON.stringify(next), busy: busyOf([...open, booking].map((b) => slotOf(x, b))) }
    }, w.errSave)
    setBusy(false)
    if (failed) {
      setNotice(failed)
      if (failed === w.errTaken || failed === w.errPerson) setPicked(null)
      return
    }
    setSent({ ...booking, kept: true })
    setCart([])
    setNote('')
    setCode('')
    setPicked(null)
  }

  const [asking, setAsking] = React.useState<string | null>(null)
  async function cancel(b: Booking) {
    if (asking !== b.id) return setAsking(b.id)
    setAsking(null)
    const failed = await save((x) => {
      const row = x.requests[actorId]
      if (!row) return
      // The request stays, marked as cancelled, so the studio sees it; it no longer holds its time.
      const next = parseList(row.list).map((a) => (a.id === b.id && !a.cancelledAt ? { ...a, cancelledAt: new Date().toISOString() } : a))
      row.list = JSON.stringify(next)
      row.busy = busyOf(pendingSlots(x, actorId, next).filter((a) => a.date >= today).map((a) => slotOf(x, a)))
    }, w.errSave)
    setNotice(failed ?? w.cancelled)
  }

  const shareService = (s: Service) => {
    const link = linkTo(s.id)
    return link ? whatsapp(w.shareService({ service: s.name, price: priceText(s, w, locale), link })) : null
  }

  const card = (s: Service) => {
    const inCart = cart.includes(s.id)
    return (
      <article key={s.id} id={`s-${s.id}`} className={`eb-svc${inCart ? ' is-in' : ''}${item === s.id ? ' is-open' : ''}`}>
        <button type="button" className="eb-svc-photo" onClick={() => setItem(s.id)} aria-label={w.seeService({ service: s.name })}>
          <img src={photoOf(s.photo, s.category)} alt="" loading="lazy" />
          {s.popular === 'yes' && <span className="eb-tag">{w.popular}</span>}
        </button>
        <div className="eb-svc-body">
          <p className="eb-eyebrow">{w.cats[s.category ?? 'masajes']}</p>
          <h3>{s.name}</h3>
          <p className="eb-svc-desc">{s.description}</p>
          <div className="eb-svc-meta">
            <span>{duration(s.duration ?? 0, w)}</span>
            <PriceTag raw={raw} s={s} date={today} w={w} locale={locale} />
          </div>
          <button type="button" className={inCart ? 'eb-btn is-soft' : 'eb-btn'} onClick={() => toggle(s.id)} aria-pressed={inCart}>
            {inCart ? w.added : w.add}
          </button>
        </div>
      </article>
    )
  }

  return (
    <div className="eb-client">
      <header className="eb-top">
        <button type="button" className="eb-brand" onClick={() => scrollTo('inicio')}>
          <span className="eb-mark" aria-hidden="true">{studio.slice(0, 1)}</span>
          <span>
            {studio}
            <small>{data.area || w.brandLine}</small>
          </span>
        </button>
        <nav className="eb-nav" aria-label={w.navLabel}>
          <button type="button" onClick={() => scrollTo('servicios')}>{w.navServices}</button>
          <button type="button" onClick={() => scrollTo('reservar')}>{w.navBook}</button>
          <button type="button" onClick={() => scrollTo('donde')}>{w.navWhere}</button>
        </nav>
        <a className="eb-btn is-small" href={whatsapp(w.helloMessage({ studio }), data.whatsapp)} target="_blank" rel="noreferrer">{w.whatsapp}</a>
      </header>

      <section className="eb-hero" id="inicio">
        <div>
          <p className="eb-eyebrow">{w.heroEyebrow}</p>
          <h1>{data.tagline || w.taglineFallback}</h1>
          <p className="eb-lead">{data.about}</p>
          <div className="eb-row">
            <button type="button" className="eb-btn" onClick={() => scrollTo('servicios')}>{w.heroBook}</button>
            <a className="eb-btn is-outline" href={whatsapp(w.helloMessage({ studio }), data.whatsapp)} target="_blank" rel="noreferrer">{w.heroAsk}</a>
          </div>
          <ul className="eb-chips">
            <li>{openToday ? w.openToday({ hours: openToday }) : w.closedToday}</li>
            {data.address && <li>{data.area ? `${data.address} · ${data.area}` : data.address}</li>}
            {ig && <li><a href={ig.url} target="_blank" rel="noreferrer">{ig.handle}</a></li>}
          </ul>
        </div>
        <div className="eb-hero-art">
          <img src={HERO} alt="" />
          <span className="eb-flower" aria-hidden="true">✿</span>
        </div>
      </section>

      {promos.length > 0 && (
        <section className="eb-promos" aria-label={w.promosTitle}>
          {promos.map((p) => {
            const target = p.service ? byId.get(p.service) : undefined
            return (
              <div key={p.id} className="eb-promo">
                <strong>{p.title}</strong>
                <span>{p.text}</span>
                {isDay(p.until) && <small>{w.until({ date: dateLabel(p.until, locale, 'short') })}</small>}
                {target && (
                  <button type="button" className="eb-btn is-small is-light" onClick={() => { if (!cart.includes(target.id)) toggle(target.id); scrollTo('reservar') }}>
                    {w.promoBook({ service: target.name })}
                  </button>
                )}
              </div>
            )
          })}
        </section>
      )}

      <section className="eb-section" id="servicios">
        <div className="eb-head">
          <p className="eb-eyebrow">{w.servicesEyebrow}</p>
          <h2>{w.servicesTitle}</h2>
          <p>{w.servicesLine}</p>
        </div>
        {services.length === 0 ? (
          <div className="eb-empty"><span>✧</span><h3>{w.noServices}</h3><p>{w.noServicesLine}</p></div>
        ) : (
          <>
            <div className="eb-filter" role="tablist" aria-label={w.servicesTitle}>
              <button type="button" role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>{w.all}</button>
              {categories.map((c) => (
                <button key={c} type="button" role="tab" aria-selected={filter === c} onClick={() => setFilter(c)}>{w.cats[c]}</button>
              ))}
            </div>
            <div className="eb-grid">{shown.map(card)}</div>
          </>
        )}
      </section>

      <section className="eb-section eb-book" id="reservar">
        <div className="eb-head">
          <p className="eb-eyebrow">{w.bookEyebrow}</p>
          <h2>{w.bookTitle}</h2>
          <p>{w.bookLine}</p>
        </div>
        {sent ? (
          <div className="eb-panel eb-sent" id="eb-sent" role="status">
            <span className="eb-big" aria-hidden="true">♡</span>
            <h3>{sent.kept ? w.sentTitle : w.sendTitle}</h3>
            <p>{sent.kept ? w.sentLine({ studio }) : w.sendLine}</p>
            <p className="eb-when">{dateLabel(sent.date, locale)} · {clock(sent.start)} – {clock(sent.start + sent.duration)}{!solo ? ` · ${withWho(raw, sent.member, w)}` : ''}</p>
            <a className="eb-btn is-wide" href={whatsapp(bookingMessage(sent, me.name), data.whatsapp)} target="_blank" rel="noreferrer">{w.sendWhatsapp}</a>
            {data.deposit && <p className="eb-muted">{data.deposit}</p>}
            <button type="button" className="eb-link" onClick={() => setSent(null)}>{w.another}</button>
          </div>
        ) : (
          <form className="eb-steps" id="eb-book-form" onSubmit={submit}>
            <section className="eb-panel">
              <p className="eb-eyebrow">{w.step1}</p>
              <h3>{w.step1Title}</h3>
              {chosen.length ? (
                <ul className="eb-cart">
                  {chosen.map((s) => (
                    <li key={s.id}>
                      <span><strong>{s.name}</strong><small>{duration(s.duration ?? 0, w)} · {priceText({ ...s, price: priceOn(raw, s.id, date).price }, w, locale)}</small></span>
                      <button type="button" className="eb-x" onClick={() => toggle(s.id)} aria-label={w.remove({ service: s.name })}>×</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="eb-muted">{w.pickFirst}</p>
              )}
              <button type="button" className="eb-link" onClick={() => scrollTo('servicios')}>{chosen.length ? w.addMore : w.goPick}</button>
            </section>

            {!solo && chosen.length > 0 && (
              <section className="eb-panel">
                <p className="eb-eyebrow">{w.stepPerson}</p>
                <h3>{w.stepPersonTitle}</h3>
                {able.length === 1 ? (
                  <p className="eb-only">
                    <span className="eb-avatar is-small" aria-hidden="true">{memberName(raw, able[0]).slice(0, 1)}</span>
                    {w.onlyPerson({ name: memberName(raw, able[0]) })}
                  </p>
                ) : able.length ? (
                  <div className="eb-people" role="radiogroup" aria-label={w.stepPersonTitle}>
                    {[ANY, ...able].map((id) => (
                      <button key={id} type="button" role="radio" aria-checked={person === id} className="eb-person" onClick={() => setChoice(id)}>
                        <span className="eb-avatar is-small" aria-hidden="true">{id === ANY ? '✿' : memberName(raw, id).slice(0, 1)}</span>
                        <span>
                          <strong>{id === ANY ? w.anyoneTitle : memberName(raw, id)}</strong>
                          <small>{id === ANY ? w.anyoneLine : data.team?.[id]?.role}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="eb-notice">{w.noOneDoesAll}</p>
                )}
              </section>
            )}

            <section className="eb-panel">
              <p className="eb-eyebrow">{solo ? w.step2 : w.step2Team}</p>
              <h3>{w.step2Title}</h3>
              {first && (
                <button type="button" className="eb-first" onClick={goFirst} aria-pressed={time !== null && date === first.date && time === first.start}>
                  <span aria-hidden="true">✦</span>
                  {w.firstFree({ when: whenText(first.date, first.start, today, w, locale) })}
                  {person === ANY && able.length > 1 && first.members.length === 1 ? ` · ${w.withPerson({ name: memberName(raw, first.members[0]) })}` : ''}
                </button>
              )}
              <div className="eb-cal">
                <div className="eb-cal-head">
                  <button type="button" className="eb-x" disabled={week <= 0} onClick={() => setWeek(week - 1)} aria-label={w.prevWeek}>‹</button>
                  <strong aria-live="polite">{monthHead}</strong>
                  <button type="button" className="eb-x" disabled={week >= lastWeek} onClick={() => setWeek(week + 1)} aria-label={w.nextWeek}>›</button>
                </div>
                <div className="eb-cal-days" role="group" aria-label={w.step2Title}>
                  {days.map((day, i) => {
                    const h = hints[i]
                    const off = h.kind === 'out' || h.kind === 'closed' || h.kind === 'full'
                    const why = h.kind === 'closed' ? holidayName(h, w) : ''
                    const label = `${dateLabel(day, locale)}${hintText(h) ? `, ${hintText(h)}` : ''}${why ? `: ${why}` : ''}`
                    return (
                      <button key={day} type="button" aria-pressed={date === day} aria-label={label} disabled={h.kind === 'out'} className={`eb-cal-day is-${h.kind}${off ? ' is-off' : ''}${day === today ? ' is-today' : ''}`} onClick={() => pickDay(day)}>
                        <small>{weekdayName(weekday(day), locale, 'short')}</small>
                        <strong>{fromKey(day).getDate()}</strong>
                        <em>{hintText(h)}</em>
                      </button>
                    )
                  })}
                </div>
              </div>
              <p className="eb-date">
                {dateLabel(date, locale)}
                {dayHint.kind === 'closed' && <span className="eb-closed"> · {holidayName(dayHint, w) ? w.closedBecause({ reason: holidayName(dayHint, w) }) : w.hintClosed}</span>}
              </p>
              {!minutes ? (
                <p className="eb-muted">{w.pickFirst}</p>
              ) : !solo && !able.length ? null : slots.length ? (
                PARTS.map((part) => {
                  const list = slots.filter((s) => partOf(s.start) === part)
                  if (!list.length) return null
                  return (
                    <div key={part} className="eb-part">
                      <p className="eb-part-title">{w.parts[part]}</p>
                      <div className="eb-times">
                        {list.map((s) => (
                          <button key={s.start} type="button" aria-pressed={time === s.start} className="eb-time" onClick={() => setPicked({ date, start: s.start })}>
                            {clock(s.start)} – {clock(s.start + minutes)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })
              ) : dayHint.kind !== 'closed' && dayHint.kind !== 'out' ? (
                <p className="eb-muted">
                  {w.noTimes}{' '}
                  <a href={whatsapp(w.noTimeMessage({ studio, date: dateLabel(date, locale) }), data.whatsapp)} target="_blank" rel="noreferrer">{w.askWhatsapp}</a>
                </p>
              ) : null}
            </section>

            <section className="eb-panel" id="eb-datos">
              <p className="eb-eyebrow">{solo ? w.step3 : w.step3Team}</p>
              <h3>{w.step3Title}</h3>
              <div className="eb-two">
                <label>{w.yourName}<input value={me.name} maxLength={100} autoComplete="name" placeholder={w.namePlaceholder} onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
                <label>{w.yourPhone}<input value={me.phone} type="tel" maxLength={40} autoComplete="tel" placeholder={w.phonePlaceholder} onChange={(e) => setMe({ ...me, phone: e.target.value })} /></label>
              </div>
              <fieldset className="eb-birthday">
                <legend>{w.birthday} <span className="eb-muted">{w.optional}</span></legend>
                <select aria-label={w.birthdayDay} value={bDay} onChange={(e) => setMe({ ...me, birthday: `${bMonth}-${e.target.value}` })}>
                  <option value="">{w.birthdayDay}</option>
                  {Array.from({ length: 31 }, (_, i) => pad2(i + 1)).map((d) => <option key={d} value={d}>{Number(d)}</option>)}
                </select>
                <select aria-label={w.birthdayMonth} value={bMonth} onChange={(e) => setMe({ ...me, birthday: `${e.target.value}-${bDay}` })}>
                  <option value="">{w.birthdayMonth}</option>
                  {MONTHS.map((m) => <option key={m} value={pad2(m)}>{new Date(2024, m - 1, 1).toLocaleDateString(locale, { month: 'long' })}</option>)}
                </select>
                <p className="eb-muted">{w.birthdayLine}</p>
              </fieldset>
              {methods.length > 0 && (
                <fieldset className="eb-pay">
                  <legend>{w.payTitle}</legend>
                  <div className="eb-pay-list" role="radiogroup" aria-label={w.payTitle}>
                    {methods.map((m) => (
                      <button key={m.id} type="button" role="radio" aria-checked={pay === m.id} className="eb-person" onClick={() => setPay(pay === m.id ? '' : m.id)}>
                        <span>
                          <strong>{m.name}</strong>
                          <small>{m.percent ? w.payPercent({ percent: m.percent }) : w.payNoDiscount}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="eb-muted">{w.payLine}</p>
                </fieldset>
              )}
              <label>{w.codeLabel} <span className="eb-muted">{w.optional}</span>
                <input id="eb-code" value={code} maxLength={30} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder={w.codePlaceholder} onChange={(e) => setCode(e.target.value)} />
              </label>
              {code.trim() && <p className="eb-muted">{w.codeLine}</p>}
              {cardLines.map((line) => <p key={line} className="eb-muted">{line}</p>)}
              <label>{w.note} <span className="eb-muted">{w.optional}</span><textarea value={note} maxLength={300} rows={2} placeholder={w.notePlaceholder} onChange={(e) => setNote(e.target.value)} /></label>
              <p className="eb-muted">{w.privacy}</p>
              {data.deposit && <p className="eb-muted">{data.deposit}</p>}
            </section>

            <div className={`eb-bar${chosen.length ? '' : ' is-empty'}`} role="region" aria-label={w.summaryTitle}>
              {notice && <p className="eb-notice" role="alert">{notice}</p>}
              <div className="eb-bar-row">
                <div className="eb-bar-info">
                  <strong>{chosen.length ? chosen.map((s) => s.name).join(' + ') : w.summaryEmpty}</strong>
                  {chosen.length > 0 && (
                    <span>
                      {duration(minutes, w)} · {price.total < price.subtotal + price.saved && <s className="eb-was">{money(price.subtotal + price.saved, locale)}</s>} {totalText(price, w, locale)}
                    </span>
                  )}
                  {chosen.length > 0 && (price.total < price.subtotal + price.saved || price.couponPending) && (
                    <small className="eb-bar-deal">
                      {[price.total < price.subtotal + price.saved && w.barSaving({ amount: money(price.subtotal + price.saved - price.total, locale) }), price.couponPending && w.barCode].filter(Boolean).join(' · ')}
                    </small>
                  )}
                  {chosen.length > 0 && (
                    <span>
                      {time !== null ? `${dateLabel(date, locale, 'short')} · ${clock(time)} – ${clock(time + minutes)}` : w.timeToPick}
                      {able.length > 1 ? ` · ${personLabel}` : able.length === 1 ? ` · ${w.withPerson({ name: memberName(raw, able[0]) })}` : ''}
                    </span>
                  )}
                </div>
                <button className="eb-btn" disabled={busy || !chosen.length}>{busy ? w.sending : w.request}</button>
              </div>
            </div>
          </form>
        )}
        {notice && sent && <p className="eb-notice" role="status">{notice}</p>}
        {mine.length > 0 && (
          <section className="eb-panel eb-mine">
            <h3>{w.mineTitle}</h3>
            {mine.map((t) => (
              <div key={t.id} className="eb-turn">
                <div className="eb-turn-time">{clock(t.start)}<small>{dateLabel(t.date, locale, 'short')}</small></div>
                <div className="eb-turn-info">
                  <strong>{t.services.map((s) => s.name).join(' + ')}</strong>
                  {!solo && <small>{withWho(raw, personOfTurn(t), w)}</small>}
                  <span className={`eb-badge is-${t.state}`}>{t.state === 'withdrawn' ? w.youCancelled : w.states[t.state === 'changed' ? 'pending' : t.state]}</span>
                  {t.reason && <small>{t.reason}</small>}
                  {t.state === 'confirmed' && <small>{w.totalConfirmed({ total: totalText({ ...t.pricing, total: t.total }, w, locale) })}</small>}
                  {t.state === 'confirmed' && t.coupon && t.cardLeft !== undefined && <small>{giftMode === 'once' || !t.cardLeft ? w.cardUsedMine({ code: t.coupon }) : w.cardLeftMine({ code: t.coupon, left: money(t.cardLeft, locale) })}</small>}
                  {t.state === 'confirmed' && payLink && isAhead(t, now) && <a className="eb-btn is-small" href={payLink} target="_blank" rel="noreferrer noopener">{w.payDeposit}</a>}
                </div>
                {isLive(t.state) && writable && isAhead(t, now) && <button type="button" className="eb-link" onClick={() => cancel(t)}>{asking === t.id ? w.cancelAsk : w.cancel}</button>}
              </div>
            ))}
          </section>
        )}
      </section>

      <Extras data={data} w={w} locale={locale} studio={studio} />

      <section className="eb-section eb-where" id="donde">
        <div className="eb-head">
          <p className="eb-eyebrow">{w.whereEyebrow}</p>
          <h2>{w.whereTitle}</h2>
        </div>
        <div className="eb-where-grid">
          <div className="eb-panel">
            <h3>{data.address || w.addressMissing}</h3>
            {data.area && <p>{data.area}</p>}
            {data.directions && <p className="eb-muted">{data.directions}</p>}
            <div className="eb-row">
              {data.address && <a className="eb-btn is-outline" href={mapsLink(data.address, data.area)} target="_blank" rel="noreferrer">{w.directions}</a>}
              {ig && <a className="eb-btn is-outline" href={ig.url} target="_blank" rel="noreferrer">{w.instagram}</a>}
            </div>
          </div>
          <div className="eb-panel">
            <h3>{w.hoursTitle}</h3>
            <dl className="eb-hours">
              {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                const ranges = rows(raw.hours)
                  .filter((h) => !h.member && h.weekday === day)
                  .sort((a, b) => mins(a.start) - mins(b.start))
                  .map((h) => `${h.start}–${h.end}`)
                return (
                  <div key={day} className={day === weekday(today) ? 'is-today' : ''}>
                    <dt>{weekdayName(day, locale)}</dt>
                    <dd>{ranges.length ? ranges.join(' · ') : w.closed}</dd>
                  </div>
                )
              })}
            </dl>
          </div>
        </div>
      </section>

      <footer className="eb-foot">
        <span>{studio}</span>
        <span className="eb-muted">
          {w.madeWith} <a href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
          {onUnlock && <> · <button type="button" className="eb-link" onClick={onUnlock}>{w.ownerUnlock}</button></>}
        </span>
      </footer>

      {open && (
        <div className="eb-backdrop" onClick={() => setItem(null)}>
          <section className="eb-sheet" role="dialog" aria-modal="true" aria-label={open.name ?? ''} onClick={(e) => e.stopPropagation()}>
            <img src={photoOf(open.photo, open.category)} alt="" />
            <div className="eb-sheet-body">
              <p className="eb-eyebrow">{w.cats[open.category ?? 'masajes']}</p>
              <h2>{open.name}</h2>
              <p>{open.description}</p>
              <div className="eb-svc-meta"><span>{duration(open.duration ?? 0, w)}</span><PriceTag raw={raw} s={open} date={today} w={w} locale={locale} /></div>
              <div className="eb-row">
                <button type="button" className="eb-btn" onClick={() => { if (!cart.includes(open.id)) toggle(open.id); setItem(null); scrollTo('reservar') }}>{w.bookThis}</button>
                {shareService(open) && <a className="eb-btn is-outline" href={shareService(open)!} target="_blank" rel="noreferrer">{w.share}</a>}
              </div>
            </div>
            <button type="button" className="eb-x eb-close" onClick={() => setItem(null)} aria-label={w.close}>×</button>
          </section>
        </div>
      )}
    </div>
  )
}

/** Packs and gift cards, the team, reviews, policies and questions: each shows only once it has rows. */
function Extras({ data, w, locale, studio }: { data: Studio; w: W; locale: string; studio: string }) {
  const packages = rows(data.packages).filter((p) => p.name)
  const team = rows(data.team).filter((p) => p.name)
  const reviews = rows(data.reviews).filter((r) => r.text)
  const policies = rows(data.policies).filter((p) => p.title)
  const faqs = rows(data.faqs).filter((f) => f.q)
  return (
    <>
      {packages.length > 0 && (
        <section className="eb-section" id="regalos">
          <div className="eb-head">
            <p className="eb-eyebrow">{w.packsEyebrow}</p>
            <h2>{w.packsTitle}</h2>
            <p>{w.packsLine}</p>
          </div>
          <div className="eb-packs">
            {packages.map((p) => (
              <article key={p.id} className={`eb-pack is-${p.kind ?? 'pack'}`}>
                <span className="eb-eyebrow">{p.kind === 'gift' ? w.gift : w.pack}</span>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <strong>{p.price ? (p.kind === 'gift' ? w.fromPrice({ price: money(p.price, locale) }) : money(p.price, locale)) : w.askPrice}</strong>
                <a className="eb-btn is-outline" href={whatsapp(w.packMessage({ studio, pack: p.name }), data.whatsapp)} target="_blank" rel="noreferrer">{p.kind === 'gift' ? w.giftCta : w.packCta}</a>
              </article>
            ))}
          </div>
        </section>
      )}

      {team.length > 0 && (
        <section className="eb-section">
          <div className="eb-head">
            <p className="eb-eyebrow">{w.teamEyebrow}</p>
            <h2>{w.teamTitle}</h2>
          </div>
          <div className="eb-team">
            {team.map((p) => (
              <article key={p.id}>
                <span className="eb-avatar" aria-hidden="true">{(p.name ?? '?').slice(0, 1)}</span>
                <h3>{p.name}</h3>
                <p className="eb-eyebrow">{p.role}</p>
                <p>{p.bio}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="eb-section">
          <div className="eb-head">
            <p className="eb-eyebrow">{w.reviewsEyebrow}</p>
            <h2>{w.reviewsTitle}</h2>
          </div>
          <div className="eb-reviews">
            {reviews.map((r) => (
              <figure key={r.id}>
                <span className="eb-stars" aria-label={w.stars({ count: r.stars ?? 5 })}>{'★'.repeat(Math.max(1, Math.min(5, r.stars ?? 5)))}</span>
                <blockquote>{r.text}</blockquote>
                <figcaption>{r.name}{r.service ? ` · ${r.service}` : ''}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {(policies.length > 0 || faqs.length > 0) && (
        <section className="eb-section eb-before">
          {policies.length > 0 && (
            <div>
              <div className="eb-head">
                <p className="eb-eyebrow">{w.policiesEyebrow}</p>
                <h2>{w.policiesTitle}</h2>
              </div>
              <ul className="eb-policies">
                {policies.map((p) => (
                  <li key={p.id}><strong>{p.title}</strong><span>{p.text}</span></li>
                ))}
              </ul>
            </div>
          )}
          {faqs.length > 0 && (
            <div>
              <div className="eb-head">
                <p className="eb-eyebrow">{w.faqEyebrow}</p>
                <h2>{w.faqTitle}</h2>
              </div>
              <div className="eb-faq">
                {faqs.map((f) => (
                  <details key={f.id}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  )
}
