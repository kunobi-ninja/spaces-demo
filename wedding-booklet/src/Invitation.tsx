import * as React from 'react'
import { edit } from 'kunobi'
import type { WeddingBookletRsvpStore } from '../types/wedding-booklet-rsvp.store'
import { ART_CSS, Branch, DressSketch, Estancia, MapSketch, MomentIcon, Monogram, Sprig, WaxSeal } from './art'
import { EVENTS, MENUS, STORE, calendarFile, copyText, dayParts, daysUntil, directions, firstName, freshIds, googleCalendar, longDate, replies, shortDate, time, useArmed, useLiveFeed, useNow, usePaperSound, useReducedMotion, useRsvp, useRsvpStatus, weekday, whatsapp } from './party'
import type { EventId, LiveEvent, Menu, Party, Reply, YesNo } from './party'

/*
 * The invitation guests open from a web link: an envelope closed with a wax seal, and inside a
 * small booklet they leaf through page by page (swipe on a phone, arrows or keys on a computer):
 * the cover, the couple's story, the day, how to get there and where to stay, the dress code, the
 * reply and who is coming. Each reply is the guest's own row of the `wedding-booklet-rsvp` store;
 * of everyone else the store's rules give only first names and which moments they will join.
 */

type W = Record<string, any>

const PAGES = ['cover', 'story', 'day', 'travel', 'dress', 'rsvp', 'guests'] as const
type PageId = (typeof PAGES)[number]
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const TURN_MS = 520

interface Form {
  name: string
  rsvp: YesNo | ''
  ceremony: boolean
  dinner: boolean
  brunch: boolean
  menu: Menu | ''
  bringing: boolean
  plusOne: string
  plusMenu: Menu
  allergy: string
  song: string
  message: string
}

const EMPTY: Form = { name: '', rsvp: '', ceremony: true, dinner: true, brunch: true, menu: '', bringing: false, plusOne: '', plusMenu: 'meat', allergy: '', song: '', message: '' }
const fromReply = (r: Reply): Form => ({
  name: r.name,
  rsvp: r.rsvp,
  ceremony: r.rsvp === 'no' || r.ceremony === 'yes',
  dinner: r.rsvp === 'no' || r.dinner === 'yes',
  brunch: r.rsvp === 'no' || r.brunch === 'yes',
  menu: r.menu,
  bringing: !!r.plusOne,
  plusOne: r.plusOne,
  plusMenu: r.plusMenu,
  allergy: r.allergy,
  song: r.song,
  message: r.message,
})

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const typing = (el: EventTarget | null) => !!(el as Element | null)?.closest?.('input, textarea, select, [contenteditable="true"]')

/** Olive branches hanging into the corners of the dusk sky, framing the opener and the desk. */
function Grove() {
  return (
    <svg className="wb-grove" viewBox="0 0 400 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <g transform="translate(-34 -18) rotate(40)"><g className="wb-sway"><Branch length={250} bend={42} leaves={13} olives={4} seed={2} stroke="var(--wb-sage)" /></g></g>
      <g transform="translate(-10 120) rotate(8)"><g className="wb-sway"><Branch length={120} bend={18} leaves={6} olives={1} seed={6} stroke="var(--wb-sage)" /></g></g>
      <g transform="translate(436 -14) scale(-1 1)"><g transform="rotate(36)"><g className="wb-sway"><Branch length={230} bend={36} leaves={12} olives={3} seed={13} stroke="var(--wb-sage)" /></g></g></g>
    </svg>
  )
}

/** Who has said yes, live: stacked initials, the count and the latest arrival. */
function LiveProof({ w, coming, count, latest, fresh, className = '' }: { w: W; coming: Reply[]; count: number; latest?: LiveEvent; fresh: Set<string>; className?: string }) {
  const shown = coming.slice(-5).reverse()
  const names = coming.slice(0, 3).map((r) => r.first)
  const rest = Math.max(0, count - names.length)
  const line = latest?.kind === 'yes' ? w.liveYes({ name: latest.first }) : count === 0 ? w.beFirst : rest > 0 ? w.proofNames({ names: names.join(', '), count: rest }) : names.join(', ')
  return (
    <div className={`wb-proof ${className}`}>
      {shown.length > 0 && (
        <span className="wb-avatars" aria-hidden="true">
          {shown.map((r) => <span key={r.id} className={fresh.has(r.id) ? 'is-fresh' : ''}>{r.first.charAt(0)}</span>)}
        </span>
      )}
      <span className="wb-proof-text">
        <b><i className="wb-live-dot" aria-hidden="true" />{count > 0 ? w.proofCount({ count }) : w.live}</b>
        <small key={latest?.key ?? 'names'} className={latest ? 'is-new' : ''}>{line}</small>
      </span>
    </div>
  )
}

/** A short note when another guest replies while the page is open. */
function LiveToast({ w, events }: { w: W; events: LiveEvent[] }) {
  const latest = events[0]
  const [shown, setShown] = React.useState('')
  React.useEffect(() => {
    if (!latest) return
    setShown(latest.key)
    const id = setTimeout(() => setShown((k) => (k === latest.key ? '' : k)), 5200)
    return () => clearTimeout(id)
  }, [latest?.key])
  const text = latest && (latest.kind === 'yes' ? w.liveYes({ name: latest.first }) : latest.kind === 'no' ? w.liveNo({ name: latest.first }) : w.liveChanged({ name: latest.first }))
  return (
    <div className="wb-toast-slot" role="status" aria-live="polite">
      {latest && shown === latest.key && (
        <div className="wb-toast" key={latest.key}>
          <svg viewBox="0 0 30 12" aria-hidden="true"><path d="M0 6 C 7 -.5, 21 -.5, 30 6 C 21 11.5, 7 11.5, 0 6 Z" /></svg>
          <span>{text}</span>
          <small>{w.justNow}</small>
        </div>
      )}
    </div>
  )
}

/** The closing imprint, as at the back of a printed booklet: who made it, and a way to make one. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="wb-made">
      <span className="wb-made-mark" aria-hidden="true">✦</span>
      <p>{w.madeWith}</p>
      <a className="wb-made-btn" href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** The opener: the envelope, closed with a wax seal, on the estancia at dusk. Break it to slide the booklet out. */
function Envelope({ party, w, when, onOpen, crack, reduced, proof }: { party: Party; w: W; when: string; onOpen: () => void; crack: () => void; reduced: boolean; proof: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const initials = `${party.partnerA.charAt(0)}${party.partnerB.charAt(0)}`
  const breakSeal = () => {
    if (open) return
    setOpen(true)
    crack()
    timer.current = setTimeout(onOpen, reduced ? 250 : 1900)
  }
  return (
    <div className={`wb-opener ${open ? 'is-open' : ''}`}>
      <Grove />
      <div className="wb-opener-text">
        <p className="wb-opener-kicker">{w.openerKicker}</p>
        <h1 className="wb-opener-names"><span>{party.partnerA}</span><i>&amp;</i><span>{party.partnerB}</span></h1>
        <p className="wb-opener-when"><span className="wb-cap">{when}</span><br />{party.venue}</p>
      </div>
      <div className="wb-opener-stage">
        <div className="wb-env">
          <div className="wb-env-back" />
          <div className="wb-env-card">
            <Monogram a={party.partnerA} b={party.partnerB} className="wb-env-mono" draw={false} />
          </div>
          <div className="wb-env-pocket" />
          <div className="wb-env-flap" />
          <button type="button" className="wb-seal-btn" onClick={breakSeal} aria-label={w.breakSeal} disabled={open}>
            <WaxSeal initials={initials} broken={open} />
          </button>
        </div>
        <p className="wb-opener-hint" aria-live="polite">{open ? w.opening : w.breakSeal}</p>
      </div>
      <div className="wb-opener-proof">{proof}</div>
      <button type="button" className="wb-skip" onClick={onOpen}>{w.skip}</button>
    </div>
  )
}

function Choice<T extends string>({ value, options, onChange, labelledBy }: { value: T | ''; options: [T, React.ReactNode][]; onChange: (v: T) => void; labelledBy: string }) {
  return (
    <div className="wb-choice" role="radiogroup" aria-labelledby={labelledBy}>
      {options.map(([key, label]) => (
        <button key={key} type="button" role="radio" aria-checked={value === key} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest: boolean }) {
  const data = useRsvp()
  const status = useRsvpStatus()
  const reduced = useReducedMotion()
  const armed = useArmed(reduced)
  const [sound, setSound] = React.useState(false)
  const paper = usePaperSound(sound)
  const [stage, setStage] = React.useState<'sealed' | 'book'>('sealed')
  const [page, setPage] = React.useState(0)
  const [turn, setTurn] = React.useState<{ from: number; to: number; dir: 1 | -1 } | null>(null)
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [justSent, setJustSent] = React.useState(false)
  // The guest's own reply, shown the moment they send it, before the store confirms it.
  const [optimistic, setOptimistic] = React.useState<Reply | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const pageRef = React.useRef<HTMLDivElement>(null)
  const ghostRef = React.useRef<HTMLDivElement>(null)
  const scrollAt = React.useRef(0)
  const swipe = React.useRef<{ x: number; y: number; id: number } | null>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const mine = optimistic ?? (actorId ? all.find((r) => r.id === actorId) : undefined)
  const events = useLiveFeed(all, open && !!data, actorId)
  const fresh = freshIds(events, Date.now())
  const showForm = !mine || editing

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const parts = dayParts(party.start, locale, tz)
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(party.start, now)
  const couple = `${party.partnerA} & ${party.partnerB}`
  const town = party.address.split(',').slice(-2, -1)[0]?.trim() || party.address
  const moment = (id: string) => party.events.find((e) => e.id === id)
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))

  // Turning pages: the leaf on top turns over its left edge to show the next one, or the previous
  // one turns back over it. With less motion, the page just changes.
  const go = React.useCallback(
    (to: number) => {
      if (to < 0 || to >= PAGES.length || to === page || turn) return
      paper.rustle()
      scrollAt.current = pageRef.current?.scrollTop ?? 0
      if (reduced) {
        setPage(to)
        return
      }
      setTurn({ from: page, to, dir: to > page ? 1 : -1 })
    },
    [page, turn, reduced, paper]
  )
  React.useEffect(() => {
    if (!turn) return
    const id = setTimeout(() => {
      setPage(turn.to)
      setTurn(null)
    }, TURN_MS)
    return () => clearTimeout(id)
  }, [turn])
  React.useEffect(() => {
    if (stage !== 'book') return
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(page + 1) }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(page - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, page, go])

  const onPointerDown = (e: React.PointerEvent) => {
    if (typing(e.target) || e.pointerType === 'mouse') return
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s || s.id !== e.pointerId) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(page + (dx < 0 ? 1 : -1))
  }

  const coming = all.filter((r) => r.rsvp === 'yes')
  const comingCount = status.totals?.coming ?? coming.length
  const proof = (className?: string) => (open && data ? <LiveProof w={w} coming={coming} count={comingCount} latest={events[0] && now - events[0].at < 120000 ? events[0] : undefined} fresh={fresh} className={className} /> : null)
  const attending = (id: EventId) => coming.filter((r) => r[id] === 'yes')

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    const yes = form.rsvp === 'yes'
    if (yes && !form.ceremony && !form.dinner && !form.brunch) return setError(w.errMoments)
    if (yes && form.dinner && !form.menu) return setError(w.errMenu)
    if (yes && form.bringing && !form.plusOne.trim()) return setError(w.errPlusOne)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const plus = yes && form.bringing ? form.plusOne.trim() : ''
    const flag = (on: boolean): YesNo => (yes && on ? 'yes' : 'no')
    const row = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as YesNo,
      ceremony: flag(form.ceremony),
      dinner: flag(form.dinner),
      brunch: flag(form.brunch),
      people: yes ? (plus ? 2 : 1) : 0,
      menu: (form.menu || 'meat') as Menu,
      plusOne: plus,
      plusMenu: form.plusMenu,
      allergy: yes ? form.allergy.trim() : '',
      song: yes ? form.song.trim() : '',
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    // Show the thank-you at once; go back to the form if the store refuses it.
    setOptimistic({ id, ...row })
    setEditing(false)
    setJustSent(true)
    pageRef.current?.scrollTo?.({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
    const result = (await edit(STORE, (draft: WeddingBookletRsvpStore) => {
      draft.guests[id] = row
    })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    setOptimistic(null)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setEditing(true)
      setJustSent(false)
      return setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromReply(mine))
    setEditing(true)
    setJustSent(false)
  }

  const openBook = () => {
    setStage('book')
    rootRef.current?.scrollIntoView({ block: 'start' })
  }

  const calTitle = w.calendarTitle({ couple })

  /** One page of the booklet. `ghost` is the copy that turns away, drawn without live ids. */
  const renderPage = (id: PageId, ghost = false): React.ReactNode => {
    const k = ghost ? 'g-' : ''
    switch (id) {
      case 'cover':
        return (
          <div className="wb-cover">
            <Monogram a={party.partnerA} b={party.partnerB} className="wb-cover-mono" draw={!ghost} />
            <p className="wb-smallcaps">{w.together}</p>
            <h1 className="wb-cover-names">{party.partnerA}<span>&amp;</span>{party.partnerB}</h1>
            <p className="wb-cover-line">{w.getMarried}</p>
            <div className="wb-cover-date">
              <span className="wb-cap">{weekday(party.start, locale, tz)}</span>
              <b>{parts.day}</b>
              <span className="wb-cap">{parts.month} {parts.year}</span>
            </div>
            <p className="wb-cover-venue">{party.venue}<br /><small>{town}</small></p>
            <p className="wb-countdown">{days > 0 ? w.daysToGo({ count: days }) : days === 0 ? w.today : w.thanksAfter}</p>
            {!ghost && proof('is-paper')}
            <button type="button" className={`wb-cover-reply ${mine ? 'is-done' : ''}`} onClick={() => go(PAGES.indexOf('rsvp'))}>{mine ? w.seeReply : w.reply}</button>
            {!mine && <small className="wb-cover-by">{w.replyBy({ date: rsvpDate })}</small>}
          </div>
        )
      case 'story':
        return (
          <div className="wb-story">
            <PageHead n={1} title={w.pages.story} />
            <p className="wb-lead">{party.welcome}</p>
            <ol className="wb-chapters">
              {party.story.map((c, i) => (
                <li key={c.id}>
                  <span className="wb-year">{c.year}</span>
                  <div>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                  </div>
                  {i < party.story.length - 1 && <i aria-hidden="true" />}
                </li>
              ))}
            </ol>
            <Sprig className="wb-story-sprig" length={200} bend={20} leaves={8} olives={3} seed={4} draw={!ghost} />
          </div>
        )
      case 'day':
        return (
          <div className="wb-day">
            <PageHead n={2} title={w.pages.day} sub={when} />
            <ol className="wb-timeline">
              {party.events.map((e, i) => {
                const newDay = i > 0 && shortDate(e.start, locale, tz) !== shortDate(party.events[i - 1].start, locale, tz)
                return (
                  <React.Fragment key={e.id}>
                    {newDay && <li className="wb-nextday"><span className="wb-cap">{w.dayAfter} · {longDate(e.start, locale, tz)}</span></li>}
                    <li className="wb-moment">
                      <span className="wb-time">{time(e.start, locale, tz)}</span>
                      <span className="wb-dot"><MomentIcon id={e.id} /></span>
                      <div>
                        <h3>{e.title}</h3>
                        <p className="wb-place">{e.place}</p>
                        <p>{e.text}</p>
                      </div>
                    </li>
                  </React.Fragment>
                )
              })}
            </ol>
            <div className="wb-actions">
              <a className="wb-btn" href={calendarFile(party, (e) => `${calTitle} · ${e.title}`)} download={`${slug(party.partnerA)}-${slug(party.partnerB)}-wedding.ics`}>{w.addCalendar}</a>
              <a className="wb-btn ghost" href={googleCalendar(party, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
            </div>
          </div>
        )
      case 'travel':
        return (
          <div className="wb-travel">
            <PageHead n={3} title={w.pages.travel} />
            <Estancia className="wb-estancia" />
            <p className="wb-venue">{party.venue}</p>
            <p className="wb-address">{party.address}</p>
            <div className="wb-actions">
              <a className="wb-btn" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
              <button type="button" className="wb-btn ghost" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
            </div>
            <MapSketch town={town} venue={party.venue} km={w.mapGravel} />
            <dl className="wb-notes">
              {party.travel.map((t) => (
                <div key={t.id}><dt>{t.title}</dt><dd>{t.text}</dd></div>
              ))}
            </dl>
            <h3 className="wb-subhead">{w.whereToStay}</h3>
            <ul className="wb-stays">
              {party.stays.map((s) => (
                <li key={s.id}>
                  <b>{s.name}</b>
                  <small>{s.distance}</small>
                  <p>{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
        )
      case 'dress':
        return (
          <div className="wb-dress">
            <PageHead n={4} title={w.pages.dress} />
            <p className="wb-dress-code">{party.dressCode}</p>
            <p className="wb-lead">{party.dressText}</p>
            <DressSketch />
            <div className="wb-swatches" aria-label={w.palette}>
              {(['olive', 'sand', 'clay', 'sky'] as const).map((c) => (
                <span key={c}><i className={`is-${c}`} />{w.colors[c]}</span>
              ))}
            </div>
            <ul className="wb-tips">
              {party.dressTips.map((tip, i) => <li key={i}>{tip}</li>)}
            </ul>
            <dl className="wb-notes">
              {party.details.map((d) => (
                <div key={d.id}><dt>{d.title}</dt><dd>{d.text}</dd></div>
              ))}
            </dl>
          </div>
        )
      case 'rsvp':
        return (
          <div className="wb-rsvp">
            <PageHead n={5} title={w.pages.rsvp} sub={showForm ? w.rsvpLine({ date: rsvpDate }) : undefined} />
            {showForm ? (
              <>
                {status.status === 'opening' && <p className="wb-note">{w.connectingShort}</p>}
                {open && status.canEdit === false && <p className="wb-note">{w.readOnly}</p>}
                <form className="wb-form" onSubmit={(e) => e.preventDefault()} noValidate>
                  <div className="wb-field">
                    <label htmlFor={`${k}wb-name`}>{w.yourName}</label>
                    <input id={`${k}wb-name`} className="wb-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                    <small>{w.nameNote}</small>
                  </div>
                  <div className="wb-field">
                    <span id={`${k}wb-coming`}>{w.coming}</span>
                    <Choice labelledBy={`${k}wb-coming`} value={form.rsvp} onChange={(v) => set('rsvp', v)} options={[['yes', w.rsvp.yes], ['no', w.rsvp.no]]} />
                  </div>
                  {form.rsvp === 'yes' && (
                    <div className="wb-group">
                      <div className="wb-field">
                        <span>{w.whichMoments}</span>
                        <div className="wb-moments">
                          {EVENTS.map((id) => {
                            const e = moment(id)
                            return (
                              <label key={id} className="wb-check">
                                <input type="checkbox" checked={form[id]} onChange={(ev) => set(id, ev.target.checked)} />
                                <MomentIcon id={id} />
                                <span><b>{e?.title ?? id}</b><small className="wb-cap">{e ? `${weekday(e.start, locale, tz)}, ${time(e.start, locale, tz)}` : ''}</small></span>
                              </label>
                            )
                          })}
                        </div>
                        {form.dinner && <small>{w.partyNote}</small>}
                      </div>
                      {form.dinner && (
                        <div className="wb-field">
                          <span id={`${k}wb-menu`}>{w.menuTitle}</span>
                          <Choice labelledBy={`${k}wb-menu`} value={form.menu} onChange={(v) => set('menu', v)} options={MENUS.map((m) => [m, w.menus[m]] as [Menu, string])} />
                        </div>
                      )}
                      <div className="wb-field">
                        <label className="wb-toggle">
                          <input type="checkbox" checked={form.bringing} onChange={(e) => set('bringing', e.target.checked)} />
                          <span>{w.bringing}</span>
                        </label>
                        {form.bringing && (
                          <div className="wb-plus">
                            <label htmlFor={`${k}wb-plus`}>{w.plusOneName}</label>
                            <input id={`${k}wb-plus`} className="wb-input" value={form.plusOne} onChange={(e) => set('plusOne', e.target.value)} placeholder={w.plusOnePlaceholder} />
                            {form.dinner && (
                              <>
                                <span id={`${k}wb-plus-menu`}>{w.plusOneMenu}</span>
                                <Choice labelledBy={`${k}wb-plus-menu`} value={form.plusMenu} onChange={(v) => set('plusMenu', v)} options={MENUS.map((m) => [m, w.menus[m]] as [Menu, string])} />
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="wb-field">
                        <label htmlFor={`${k}wb-allergy`}>{w.allergy} <small>({w.optional})</small></label>
                        <input id={`${k}wb-allergy`} className="wb-input" value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPlaceholder} />
                      </div>
                      <div className="wb-field">
                        <label htmlFor={`${k}wb-song`}>{w.song} <small>({w.optional})</small></label>
                        <input id={`${k}wb-song`} className="wb-input" value={form.song} onChange={(e) => set('song', e.target.value)} placeholder={w.songPlaceholder} />
                      </div>
                    </div>
                  )}
                  <div className="wb-field">
                    <label htmlFor={`${k}wb-msg`}>{w.message({ couple })} <small>({w.optional})</small></label>
                    <textarea id={`${k}wb-msg`} className="wb-input" value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                    <small>{w.messageNote}</small>
                  </div>
                  {error && <p className="wb-error" role="alert">{error}</p>}
                  {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                  <button type="button" className="wb-primary" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                  {editing && <button type="button" className="wb-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                </form>
              </>
            ) : (
              mine && (
                <div className={`wb-done ${justSent ? 'is-new' : ''}`}>
                  {justSent && !ghost && armed && (
                    <div className="wb-leaves" aria-hidden="true">
                      {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--r': `${(i % 2 ? 1 : -1) * (160 + i * 23)}deg`, '--t': `${(i % 5) * 120}ms` } as React.CSSProperties} />)}
                    </div>
                  )}
                  <span className={`wb-stamp is-${mine.rsvp}`} aria-hidden="true">
                    <svg viewBox="-50 -50 100 100">
                      <circle r="44" />
                      <circle r="37" strokeWidth=".8" />
                      <text y="6" textAnchor="middle">{w.stamp}</text>
                      <text y="22" textAnchor="middle" className="wb-stamp-small">{shortDate(mine.at || new Date().toISOString(), locale, tz)}</text>
                    </svg>
                  </span>
                  <Sprig className="wb-done-sprig" length={160} bend={16} leaves={7} olives={2} seed={12} draw={!ghost} />
                  <h2>{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                  <p className="wb-lead">{mine.rsvp === 'yes' ? w.thanksYesLine : w.thanksNoLine}</p>
                  <dl className="wb-summary">
                    <div><dt>{w.sumReply}</dt><dd>{w.rsvp[mine.rsvp]}</dd></div>
                    {mine.rsvp === 'yes' && <div><dt>{w.sumMoments}</dt><dd>{EVENTS.filter((id) => mine[id] === 'yes').map((id) => moment(id)?.title ?? id).join(' · ') || '—'}</dd></div>}
                    {mine.rsvp === 'yes' && mine.dinner === 'yes' && <div><dt>{w.sumMenu}</dt><dd>{w.menus[mine.menu]}</dd></div>}
                    {mine.plusOne && <div><dt>{w.sumPlusOne}</dt><dd>{mine.plusOne}{mine.dinner === 'yes' ? ` · ${w.menus[mine.plusMenu]}` : ''}</dd></div>}
                    {mine.allergy && <div><dt>{w.sumAllergy}</dt><dd>{mine.allergy}</dd></div>}
                    {mine.song && <div><dt>{w.sumSong}</dt><dd>{mine.song}</dd></div>}
                    {mine.message && <div><dt>{w.sumMessage}</dt><dd>{mine.message}</dd></div>}
                  </dl>
                  <div className="wb-actions center">
                    <button type="button" className="wb-btn" onClick={() => go(PAGES.indexOf('guests'))}>{w.seeGuests}</button>
                    <button type="button" className="wb-btn ghost" onClick={startEdit}>{w.change}</button>
                  </div>
                  {guest && <MadeWith w={w} />}
                </div>
              )
            )}
          </div>
        )
      case 'guests':
        return (
          <div className="wb-guests">
            <PageHead n={6} title={w.pages.guests} sub={w.guestsLine} />
            {open && <p className="wb-live"><i className="wb-live-dot" aria-hidden="true" />{w.liveNote}</p>}
            {status.status === 'opening' && <p className="wb-note">{w.connectingShort}</p>}
            <div className="wb-columns">
              {EVENTS.map((id) => {
                const list = attending(id)
                const people = status.totals?.[id] ?? list.reduce((n, r) => n + r.people, 0)
                return (
                  <section key={id} className="wb-col">
                    <header>
                      <MomentIcon id={id} />
                      <h3>{moment(id)?.title ?? id}</h3>
                      <span className="wb-count">{w.people({ count: people })}</span>
                    </header>
                    {list.length ? (
                      <ul>
                        {list.map((r) => <li key={r.id} className={`${r.id === actorId ? 'is-you' : ''} ${fresh.has(r.id) ? 'is-fresh' : ''}`}>{r.id === actorId ? `${r.first} · ${w.you}` : r.first}</li>)}
                      </ul>
                    ) : (
                      <p className="wb-empty">{w.noneYet}</p>
                    )}
                  </section>
                )
              })}
            </div>
            {open && !coming.length && <p className="wb-note">{w.beFirst}</p>}
            <footer className="wb-sign">
              <Sprig className="wb-sign-sprig" length={150} bend={14} leaves={6} olives={2} seed={21} draw={!ghost} />
              <p>{w.signed}</p>
              <p className="wb-sign-names">{couple}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText({ couple }), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {onUnlock && <button type="button" className="wb-text-btn small" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
            {guest && showForm && <MadeWith w={w} />}
          </div>
        )
    }
  }

  const base = turn ? (turn.dir === 1 ? turn.to : turn.from) : page
  const ghostPage = turn ? (turn.dir === 1 ? turn.from : turn.to) : null
  // A new page opens at its top; the page turning away keeps where the guest had scrolled to.
  React.useLayoutEffect(() => {
    if (pageRef.current) pageRef.current.scrollTop = 0
  }, [base])
  React.useLayoutEffect(() => {
    if (turn?.dir === 1 && ghostRef.current) ghostRef.current.scrollTop = scrollAt.current
  }, [turn])

  return (
    <div className={`wb wb-inv ${armed ? 'is-armed' : ''} is-${stage}`} ref={rootRef}>
      <style>{ART_CSS + CSS}</style>
      <LiveToast w={w} events={events} />
      <button type="button" className={`wb-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>
      {stage === 'sealed' ? (
        <Envelope party={party} w={w} when={`${when} · ${time(party.start, locale, tz)}`} onOpen={openBook} crack={paper.crack} reduced={reduced} proof={proof()} />
      ) : (
        <div className="wb-desk">
          <Grove />
          <nav className="wb-toc" aria-label={w.contents}>
            <p className="wb-smallcaps">{w.contents}</p>
            <ol>
              {PAGES.map((id, i) => (
                <li key={id}>
                  <button type="button" aria-current={page === i ? 'page' : undefined} onClick={() => go(i)}>
                    <span>{i === 0 ? '·' : ROMAN[i - 1]}</span>{w.pages[id]}
                  </button>
                </li>
              ))}
            </ol>
            <p className="wb-toc-hint">{w.keysHint}</p>
          </nav>
          <div className="wb-book-wrap">
            <div className={`wb-book ${turn ? 'is-turning' : ''}`} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { swipe.current = null }}>
              <div className="wb-leaf" key={reduced ? base : 'leaf'}>
                <div className={`wb-page is-${PAGES[base]} ${reduced ? 'is-fade' : ''}`} ref={pageRef} tabIndex={-1} aria-label={w.pageOf({ page: base + 1, total: PAGES.length, title: w.pages[PAGES[base]] })}>
                  {renderPage(PAGES[base])}
                  <span className="wb-folio">{base + 1}</span>
                </div>
              </div>
              {turn && ghostPage !== null && (
                <div className={`wb-turner ${turn.dir === 1 ? 'is-away' : 'is-back'}`} aria-hidden="true" inert>
                  <div className="wb-face">
                    <div className={`wb-page is-${PAGES[ghostPage]}`} ref={ghostRef}>
                      {renderPage(PAGES[ghostPage], true)}
                      <span className="wb-folio">{ghostPage + 1}</span>
                    </div>
                  </div>
                  <div className="wb-back"><Sprig className="wb-back-sprig" length={120} bend={10} leaves={5} olives={1} seed={33} draw={false} /></div>
                </div>
              )}
            </div>
            <div className="wb-nav">
              <button type="button" className="wb-arrow" onClick={() => go(page - 1)} disabled={page === 0} aria-label={w.prev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>
              </button>
              <div className="wb-indicator">
                <div className="wb-dots">
                  {PAGES.map((id, i) => (
                    <button key={id} type="button" aria-label={w.pages[id]} aria-current={page === i ? 'page' : undefined} onClick={() => go(i)} />
                  ))}
                </div>
                {!mine && PAGES[page] !== 'rsvp' ? (
                  <button type="button" className="wb-nav-reply" onClick={() => go(PAGES.indexOf('rsvp'))}>{w.reply}</button>
                ) : (
                  <span aria-live="polite">{page === 0 ? w.pages.cover : `${ROMAN[page - 1]} · ${w.pages[PAGES[page]]}`}</span>
                )}
              </div>
              <button type="button" className="wb-arrow" onClick={() => go(page + 1)} disabled={page === PAGES.length - 1} aria-label={w.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </div>
            {page === 0 && !turn && <p className="wb-swipe-hint">{w.swipeHint}</p>}
          </div>
          <aside className="wb-aside" aria-hidden="true">
            <Sprig className="wb-aside-sprig" length={200} bend={30} leaves={9} olives={3} seed={8} flip />
          </aside>
        </div>
      )}
    </div>
  )
}

function PageHead({ n, title, sub }: { n: number; title: string; sub?: string }) {
  return (
    <header className="wb-head">
      <span className="wb-num">{ROMAN[n - 1]}</span>
      <h2>{title}</h2>
      {sub && <p className="wb-cap">{sub}</p>}
      <span className="wb-rule" aria-hidden="true" />
    </header>
  )
}

const CSS = `
.wb-inv { --wb-h: clamp(520px, calc(100svh - 150px), 780px); position: relative; isolation: isolate; min-height: 100vh; padding: 20px 12px 36px; overflow-x: clip; color: var(--wb-moon); font-family: var(--wb-text); font-size: 16px; line-height: 1.55;
  background:
    radial-gradient(70% 46% at 50% 56%, color-mix(in oklab, var(--wb-glow) 30%, transparent), transparent 70%),
    radial-gradient(120% 60% at 50% -10%, var(--wb-dusk), transparent 70%),
    linear-gradient(to bottom, var(--wb-night), color-mix(in oklab, var(--wb-night) 82%, black));
}
/* Paper grain over the whole scene: a static noise texture, never animated. */
.wb-inv::before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .16; mix-blend-mode: overlay; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.wb-inv * { box-sizing: border-box; }
.wb-inv button, .wb-inv a, .wb-inv input, .wb-inv textarea { font-family: var(--wb-text); }
.wb-inv :focus-visible { outline: 2px solid var(--wb-glow); outline-offset: 3px; }
.wb-leaf :focus-visible { outline-color: var(--wb-olive); }
.wb-cap::first-letter { text-transform: uppercase; }
.wb-smallcaps { margin: 0; font-size: 11px; font-weight: 600; letter-spacing: .28em; text-transform: uppercase; color: var(--wb-soft); }
.wb-sound { position: fixed; right: 14px; bottom: 14px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 7px 12px; border: 1px solid color-mix(in oklab, var(--wb-moon) 22%, transparent); border-radius: 999px; background: color-mix(in oklab, var(--wb-night) 78%, transparent); color: color-mix(in oklab, var(--wb-moon) 75%, transparent); font-size: 12px; font-weight: 500; cursor: pointer; }
.wb-sound.is-on { color: var(--wb-moon); border-color: var(--wb-glow); }
.wb-grove { position: absolute; left: 0; right: 0; top: 0; z-index: -1; width: 100%; height: min(46vh, 420px); pointer-events: none; --wb-leaf: #3b4524; --wb-fruit: #161b0d; --wb-paper: #2a3219; opacity: .95;
  /* Branches run past the box; fade them out at its foot instead of cutting them on a straight line. */
  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent); mask-image: linear-gradient(to bottom, #000 55%, transparent); }
.wb-sway { animation-play-state: paused; }
.wb.is-armed .wb-sway { animation-play-state: running; }

/* Live: a pulsing dot, the guests' initials, a toast */
.wb-live-dot { position: relative; display: inline-block; flex: none; width: 8px; height: 8px; margin-right: 8px; border-radius: 50%; background: #7fbf6a; vertical-align: 1px; }
.wb-live-dot::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 1.5px solid #7fbf6a; transform: scale(.6); opacity: .9; animation: wb-ring 2.2s ease-out infinite; }
.wb-proof { display: flex; align-items: center; gap: 12px; text-align: left; }
.wb-avatars { display: flex; flex: none; }
.wb-avatars span { width: 34px; height: 34px; display: grid; place-items: center; margin-left: -9px; border-radius: 50%; border: 2px solid var(--wb-night); background: var(--wb-paper-deep); color: var(--wb-olive-deep); font-family: var(--wb-display); font-style: italic; font-weight: 600; font-size: 18px; line-height: 1; }
.wb-avatars span:first-child { margin-left: 0; }
.wb-avatars span:nth-child(2) { background: var(--wb-sand); }
.wb-avatars span:nth-child(3) { background: var(--wb-leaf); }
.wb-avatars span:nth-child(4) { background: var(--wb-sky); }
.wb-proof-text { display: grid; min-width: 0; }
.wb-proof-text b { font-size: 15px; font-weight: 600; color: var(--wb-moon); }
.wb-proof-text small { font-size: 13px; color: color-mix(in oklab, var(--wb-moon) 72%, transparent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-proof.is-paper { justify-content: center; margin: 16px 0 2px; }
.wb-proof.is-paper .wb-avatars span { border-color: var(--wb-paper); }
.wb-proof.is-paper .wb-proof-text b { color: var(--wb-ink); }
.wb-proof.is-paper .wb-proof-text small { color: var(--wb-soft); }
.wb-toast-slot { position: fixed; top: 12px; left: 0; right: 0; z-index: 60; display: flex; justify-content: center; pointer-events: none; padding: 0 12px; }
.wb-toast { display: flex; align-items: center; gap: 10px; max-width: 100%; padding: 10px 16px 10px 12px; border-radius: 999px; background: var(--wb-paper); color: var(--wb-ink); box-shadow: 0 14px 32px -12px rgb(0 0 0 / .55), inset 0 0 0 1px var(--wb-paper-edge); font-size: 14px; }
.wb-toast svg { width: 24px; height: 10px; flex: none; fill: var(--wb-leaf); stroke: var(--wb-olive-deep); stroke-width: 1.2; transform: rotate(-20deg); }
.wb-toast span { font-weight: 600; }
.wb-toast small { color: var(--wb-soft); white-space: nowrap; }
.wb.is-armed .wb-toast { animation: wb-drop .55s var(--wb-ease); }
.wb.is-armed .wb-avatars .is-fresh, .wb.is-armed .wb-col li.is-fresh { animation: wb-sprout .8s var(--wb-ease); }
.wb-col li.is-fresh { box-shadow: inset 0 0 0 1.5px var(--wb-olive); }
.wb.is-armed .wb-proof-text small.is-new { animation: wb-rise .5s var(--wb-ease); }

/* The opener: the estancia at dusk, the envelope in its warm light */
.wb-inv.is-sealed { padding: 0; }
.wb-opener { position: relative; display: grid; grid-template-areas: 'text' 'stage' 'proof'; justify-items: center; align-content: center; gap: 22px; min-height: 100svh; padding: 52px 20px 76px; text-align: center; }
.wb-opener-text { grid-area: text; display: grid; justify-items: center; gap: 10px; }
.wb-opener-kicker { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .3em; text-transform: uppercase; color: var(--wb-glow); }
.wb-opener-names { margin: 0; display: grid; justify-items: center; font-family: var(--wb-display); font-weight: 500; font-size: clamp(60px, 18vw, 132px); line-height: .86; letter-spacing: -.02em; color: var(--wb-moon); text-shadow: 0 2px 30px color-mix(in oklab, var(--wb-glow) 35%, transparent); }
.wb-opener-names i { font-weight: 400; font-size: .5em; line-height: 1.2; color: var(--wb-glow); }
.wb-opener-when { margin: 4px 0 0; font-family: var(--wb-display); font-style: italic; font-size: 21px; line-height: 1.3; color: color-mix(in oklab, var(--wb-moon) 85%, transparent); }
.wb-opener-stage { grid-area: stage; display: grid; justify-items: center; gap: 14px; }
.wb-opener-proof { grid-area: proof; }
.wb-opener-proof .wb-proof { padding: 8px 16px 8px 10px; border-radius: 999px; background: color-mix(in oklab, var(--wb-night) 70%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--wb-moon) 14%, transparent); max-width: min(360px, 92vw); }
.wb-env { position: relative; width: min(330px, 84vw); aspect-ratio: 1.42; perspective: 1200px; }
.wb-env-back, .wb-env-pocket, .wb-env-flap { position: absolute; inset: 0; border-radius: 6px; }
.wb-env-back { background: var(--wb-paper-deep); box-shadow: 0 40px 70px -24px rgb(0 0 0 / .65), 0 0 90px -10px color-mix(in oklab, var(--wb-glow) 45%, transparent); }
.wb-env-card { position: absolute; left: 7%; right: 7%; top: 6%; bottom: 6%; z-index: 1; display: grid; place-items: center; border-radius: 3px; background: var(--wb-paper); box-shadow: 0 1px 0 var(--wb-paper-edge); transition: transform 1s var(--wb-ease) .7s; }
.wb-env-mono { width: 62%; height: auto; }
.wb-env-pocket { z-index: 2; background: linear-gradient(170deg, var(--wb-paper-deep), color-mix(in oklab, var(--wb-paper-deep) 86%, var(--wb-shadow))); clip-path: polygon(0 0, 50% 64%, 100% 0, 100% 100%, 0 100%); }
.wb-env-pocket::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top right, transparent 49.6%, color-mix(in oklab, var(--wb-paper-edge) 80%, var(--wb-shadow)) 50%, transparent 50.4%), linear-gradient(to top left, transparent 49.6%, color-mix(in oklab, var(--wb-paper-edge) 80%, var(--wb-shadow)) 50%, transparent 50.4%); opacity: .45; }
.wb-env-flap { z-index: 3; background: linear-gradient(to bottom, color-mix(in oklab, var(--wb-paper-deep) 92%, var(--wb-shadow)), var(--wb-paper-deep)); clip-path: polygon(0 0, 100% 0, 50% 64%); transform-origin: 50% 0; transition: transform .7s cubic-bezier(.5,0,.3,1) .3s, z-index 0s .65s; }
.wb-seal-btn { position: absolute; left: 50%; top: 64%; z-index: 4; width: 96px; height: 96px; margin: -48px 0 0 -48px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; animation: wb-pulse 2.6s ease-in-out infinite; -webkit-tap-highlight-color: transparent; }
.wb-seal-btn::before { content: ''; position: absolute; inset: 2px; border-radius: 50%; border: 2px solid var(--wb-glow); transform: scale(1); opacity: .8; animation: wb-ring 2.6s ease-out infinite; pointer-events: none; }
.wb-seal-btn:disabled { cursor: default; animation: none; }
.wb-seal-btn:disabled::before { display: none; }
.wb-seal { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 4px 4px color-mix(in oklab, var(--wb-seal-deep) 45%, transparent)); }
.wb-seal-half { transition: transform .7s cubic-bezier(.3,.6,.3,1), opacity .5s ease .35s; }
.wb-seal.is-broken .is-l { transform: translate(-16px, 22px) rotate(-24deg); opacity: 0; }
.wb-seal.is-broken .is-r { transform: translate(18px, 26px) rotate(20deg); opacity: 0; }
.wb-opener.is-open .wb-env-flap { transform: rotateX(180deg); z-index: 0; }
.wb-opener.is-open .wb-env-card { transform: translateY(-58%); }
.wb-opener-hint { margin: 0; padding: 6px 16px; border-radius: 999px; background: color-mix(in oklab, var(--wb-glow) 18%, transparent); font-size: 15px; font-weight: 600; letter-spacing: .02em; color: var(--wb-moon); }
.wb-skip { position: absolute; top: 10px; right: 10px; min-height: 44px; padding: 6px 14px; border: 0; background: none; color: color-mix(in oklab, var(--wb-moon) 70%, transparent); font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
@media (min-width: 900px) {
  .wb-opener { grid-template-areas: 'text stage' 'proof stage'; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-content: center; align-items: center; justify-items: start; column-gap: 40px; row-gap: 28px; max-width: 1180px; margin: 0 auto; padding: 60px 56px; text-align: left; }
  .wb-opener-text { justify-items: start; align-self: end; }
  .wb-opener-names { justify-items: start; }
  .wb-opener-names i { padding-left: .5em; }
  .wb-opener-proof { align-self: start; }
  .wb-opener-stage { justify-self: center; }
  .wb-env { width: min(470px, 40vw); }
  .wb-seal-btn { width: 112px; height: 112px; margin: -56px 0 0 -56px; }
  .wb-grove { height: 360px; }
}

/* The desk: contents, booklet, an ornament */
.wb-desk { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; }
.wb.is-armed .wb-desk { animation: wb-rise .7s var(--wb-ease); }
.wb-toc, .wb-aside { display: none; }
.wb-book-wrap { width: min(470px, 100%); display: grid; gap: 12px; }
.wb-book { position: relative; height: var(--wb-h); perspective: 2200px; touch-action: pan-y; }
.wb-book::before, .wb-book::after { content: ''; position: absolute; top: 5px; bottom: -3px; left: 3px; right: -5px; border-radius: 3px 12px 12px 3px; background: var(--wb-paper-deep); box-shadow: 0 1px 0 var(--wb-paper-edge); }
.wb-book::after { top: 9px; bottom: -6px; right: -9px; left: 6px; background: var(--wb-paper-edge); z-index: -1; box-shadow: 0 40px 70px -26px rgb(0 0 0 / .7), 0 0 100px -20px color-mix(in oklab, var(--wb-glow) 40%, transparent); }
.wb-leaf, .wb-turner { position: absolute; inset: 0; }
.wb-leaf { z-index: 1; border-radius: 3px 12px 12px 3px; overflow: hidden; background: var(--wb-paper); color: var(--wb-ink); }
.wb-leaf::before, .wb-face::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 26px; z-index: 2; pointer-events: none; background: linear-gradient(to right, color-mix(in oklab, var(--wb-shadow) 16%, transparent), transparent); }
.wb-page { position: relative; height: 100%; overflow-y: auto; overscroll-behavior: contain; padding: 38px 30px 56px; scrollbar-width: thin; scrollbar-color: var(--wb-line) transparent; }
.wb-page:focus { outline: none; }
.wb.is-armed .wb-page.is-fade { animation: wb-rise .35s ease; }
.wb-folio { position: absolute; right: 22px; bottom: 16px; font-family: var(--wb-display); font-style: italic; font-size: 15px; color: var(--wb-soft); }
.wb-page.is-cover .wb-folio { display: none; }

/* A page turning over its left edge */
.wb-turner { z-index: 3; transform-origin: 0 50%; transform-style: preserve-3d; pointer-events: none; }
.wb-turner.is-away { animation: wb-turn-away ${TURN_MS}ms cubic-bezier(.42,.02,.3,1) forwards; }
.wb-turner.is-back { animation: wb-turn-back ${TURN_MS}ms cubic-bezier(.42,.02,.3,1) forwards; }
.wb-face, .wb-back { position: absolute; inset: 0; border-radius: 3px 12px 12px 3px; overflow: hidden; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
/* Each side sits half a pixel off the middle, with its own 3D transform: on one shared plane WebKit
   draws the front mirrored through the back on alternate frames, and the turning page flickers. */
.wb-face { transform: rotateY(0deg) translateZ(.5px); background: var(--wb-paper); color: var(--wb-ink); }
.wb-face::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to left, color-mix(in oklab, var(--wb-shadow) 40%, transparent), transparent 55%); opacity: 0; }
.wb-turner.is-away .wb-face::after { animation: wb-shade-on ${TURN_MS}ms ease forwards; }
.wb-turner.is-back .wb-face::after { animation: wb-shade-off ${TURN_MS}ms ease forwards; }
/* A turned page lying over the contents fades out there, or in when it turns back, instead of
   vanishing or appearing in one frame. */
.wb-turner.is-away .wb-back { animation: wb-land ${TURN_MS}ms linear forwards; }
.wb-turner.is-back .wb-back { animation: wb-lift ${TURN_MS}ms linear forwards; }
@keyframes wb-land { 0%, 75% { opacity: 1; } 100% { opacity: 0; } }
@keyframes wb-lift { 0% { opacity: 0; } 25%, 100% { opacity: 1; } }
.wb-back { transform: rotateY(180deg) translateZ(.5px); display: grid; place-items: center; background: linear-gradient(to right, var(--wb-paper-deep), var(--wb-paper) 70%); border-radius: 12px 3px 3px 12px; }
.wb-back-sprig { width: 40%; opacity: .5; }
.wb-book.is-turning .wb-leaf::after { content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(to right, color-mix(in oklab, var(--wb-shadow) 22%, transparent), transparent 40%); animation: wb-cast ${TURN_MS}ms ease forwards; }
@keyframes wb-turn-away { 0% { transform: rotateY(0); } 45% { transform: rotateY(-70deg) skewY(-1.5deg); } 100% { transform: rotateY(-178deg); } }
@keyframes wb-turn-back { 0% { transform: rotateY(-178deg); } 55% { transform: rotateY(-70deg) skewY(-1.5deg); } 100% { transform: rotateY(0); } }
@keyframes wb-shade-on { 0% { opacity: 0; } 60% { opacity: .9; } 100% { opacity: 1; } }
@keyframes wb-shade-off { 0% { opacity: 1; } 40% { opacity: .9; } 100% { opacity: 0; } }
@keyframes wb-cast { 0% { opacity: 1; } 100% { opacity: 0; } }

/* Navigation */
.wb-nav { display: grid; grid-template-columns: 48px 1fr 48px; align-items: center; gap: 8px; margin-top: 8px; }
.wb-arrow { width: 48px; height: 48px; display: grid; place-items: center; border: 1px solid color-mix(in oklab, var(--wb-moon) 25%, transparent); border-radius: 50%; background: color-mix(in oklab, var(--wb-night) 60%, transparent); color: var(--wb-moon); cursor: pointer; transition: background .2s, opacity .2s; }
.wb-arrow svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.wb-arrow:hover:not(:disabled) { background: color-mix(in oklab, var(--wb-moon) 14%, transparent); }
.wb-arrow:disabled { opacity: .3; cursor: default; }
.wb-indicator { display: grid; justify-items: center; gap: 6px; }
.wb-dots { display: flex; gap: 4px; }
.wb-dots button { width: 22px; height: 22px; padding: 0; border: 0; background: none; cursor: pointer; display: grid; place-items: center; }
.wb-dots button::after { content: ''; width: 7px; height: 7px; border-radius: 50%; background: color-mix(in oklab, var(--wb-moon) 35%, transparent); transition: transform .3s var(--wb-ease), background .3s; }
.wb-dots button[aria-current='page']::after { background: var(--wb-glow); transform: scale(1.35); }
.wb-indicator span { display: grid; place-items: center; min-height: 44px; font-family: var(--wb-display); font-style: italic; font-size: 18px; color: color-mix(in oklab, var(--wb-moon) 78%, transparent); }
.wb-nav-reply { min-height: 44px; padding: 0 28px; border: 0; border-radius: 999px; background: var(--wb-seal); color: var(--wb-paper); font-size: 15px; font-weight: 600; letter-spacing: .02em; cursor: pointer; box-shadow: 0 10px 24px -10px color-mix(in oklab, var(--wb-seal) 80%, black); }
.wb-nav-reply:hover { background: var(--wb-seal-light); }
.wb-swipe-hint { margin: 0; text-align: center; font-size: 13px; color: color-mix(in oklab, var(--wb-moon) 65%, transparent); }

/* Page furniture */
.wb-head { display: grid; justify-items: center; gap: 2px; margin-bottom: 26px; text-align: center; }
.wb-num { font-family: var(--wb-display); font-style: italic; font-size: 18px; color: var(--wb-gold); }
.wb-head h2 { margin: 0; font-family: var(--wb-display); font-weight: 500; font-size: 40px; line-height: 1.05; color: var(--wb-ink); letter-spacing: -.01em; }
.wb-head p { margin: 6px 0 0; font-size: 14px; color: var(--wb-soft); }
.wb-rule { width: 40px; height: 1px; margin-top: 14px; background: var(--wb-olive); opacity: .6; }
.wb-lead { margin: 0 0 22px; font-family: var(--wb-display); font-size: 21px; line-height: 1.4; font-style: italic; color: var(--wb-ink); text-align: center; }
.wb-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 4px; }
.wb-actions.center { justify-content: center; }
.wb-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 10px 18px; border: 1px solid var(--wb-olive-deep); border-radius: 999px; background: var(--wb-olive-deep); color: var(--wb-paper); font-size: 14px; font-weight: 500; letter-spacing: .01em; text-decoration: none; cursor: pointer; transition: background .2s, color .2s; }
.wb-btn:hover { background: var(--wb-ink); }
.wb-btn.ghost { background: transparent; color: var(--wb-olive-deep); }
.wb-btn.ghost:hover { background: var(--wb-leaf); }
.wb-note, .wb-error { margin: 0 0 14px; padding: 12px 14px; border-radius: 10px; background: var(--wb-paper-deep); font-size: 14px; color: var(--wb-ink); box-shadow: inset 3px 0 0 var(--wb-seal); }
.wb-subhead { margin: 30px 0 10px; font-family: var(--wb-display); font-weight: 500; font-size: 26px; color: var(--wb-ink); }
.wb-notes { margin: 18px 0 0; }
.wb-notes div { padding: 12px 0; border-top: 1px solid var(--wb-line); }
.wb-notes dt { font-size: 11px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--wb-olive); }
.wb-notes dd { margin: 4px 0 0; font-size: 15px; }

/* Cover */
.wb-cover { min-height: 100%; display: grid; justify-items: center; align-content: center; text-align: center; gap: 4px; padding-top: 4px; }
.wb-cover-mono { width: min(190px, 52%); height: auto; margin-bottom: 10px; }
.wb-cover-names { margin: 6px 0 0; display: grid; font-family: var(--wb-display); font-weight: 500; font-size: clamp(46px, 13vw, 62px); line-height: .95; color: var(--wb-ink); letter-spacing: -.01em; }
.wb-cover-names span { font-style: italic; font-weight: 400; font-size: .55em; line-height: 1.3; color: var(--wb-gold); }
.wb-cover-line { margin: 10px 0 0; font-family: var(--wb-display); font-style: italic; font-size: 20px; color: var(--wb-soft); }
.wb-cover-date { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 14px; width: 100%; max-width: 300px; margin: 20px 0 8px; font-size: 11px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--wb-olive); }
.wb-cover-date span { padding: 6px 0; border-top: 1px solid var(--wb-line); border-bottom: 1px solid var(--wb-line); }
.wb-cover-date b { font-family: var(--wb-display); font-weight: 500; font-size: 48px; line-height: 1; letter-spacing: 0; color: var(--wb-ink); }
.wb-cover-venue { margin: 6px 0 0; font-size: 15px; font-weight: 500; }
.wb-cover-venue small { font-size: 13px; font-weight: 400; color: var(--wb-soft); }
.wb-countdown { margin: 14px 0 0; font-family: var(--wb-display); font-style: italic; font-size: 18px; color: var(--wb-olive); }
.wb-cover-reply { margin-top: 16px; min-height: 48px; padding: 0 34px; border: 0; border-radius: 999px; background: var(--wb-seal); color: var(--wb-paper); font-size: 16px; font-weight: 600; letter-spacing: .02em; cursor: pointer; box-shadow: 0 10px 22px -12px var(--wb-seal-deep); }
.wb-cover-reply.is-done { background: transparent; color: var(--wb-olive-deep); box-shadow: inset 0 0 0 1px var(--wb-olive-deep); }
.wb-cover-by { margin-top: 6px; font-size: 13px; color: var(--wb-soft); }

/* Story */
.wb-chapters { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; }
.wb-chapters li { position: relative; display: grid; grid-template-columns: 64px 1fr; gap: 14px; padding-bottom: 22px; }
.wb-chapters li > i { position: absolute; left: 31px; top: 38px; bottom: 6px; width: 1px; background: var(--wb-line); }
.wb-year { font-family: var(--wb-display); font-size: 26px; font-weight: 500; line-height: 1.1; color: var(--wb-olive); text-align: center; }
.wb-chapters h3 { margin: 2px 0 4px; font-family: var(--wb-display); font-weight: 600; font-size: 22px; line-height: 1.15; }
.wb-chapters p { margin: 0; font-size: 15px; color: var(--wb-ink); }
.wb-story-sprig { display: block; width: 70%; margin: 4px auto 0; }

/* The day */
.wb-timeline { list-style: none; margin: 0; padding: 0; }
.wb-moment { display: grid; grid-template-columns: 60px 40px 1fr; gap: 10px; padding: 14px 0; border-top: 1px solid var(--wb-line); }
.wb-moment:first-child { border-top: 0; }
.wb-time { padding-top: 6px; font-family: var(--wb-display); font-weight: 600; font-size: 20px; line-height: 1.1; color: var(--wb-ink); }
.wb-dot { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--wb-line); color: var(--wb-olive-deep); background: var(--wb-paper); }
.wb-icon { width: 30px; height: 30px; }
.wb-moment h3 { margin: 4px 0 0; font-family: var(--wb-display); font-weight: 600; font-size: 22px; line-height: 1.1; }
.wb-place { margin: 2px 0 4px !important; font-size: 13px; font-weight: 600; color: var(--wb-olive); }
.wb-moment p { margin: 0; font-size: 15px; }
.wb-nextday { padding: 16px 0 8px; text-align: center; font-size: 11px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--wb-seal); border-top: 1px dashed var(--wb-line); }

/* Getting there */
.wb-estancia { display: block; width: 100%; height: auto; margin: -6px 0 10px; }
.wb-venue { margin: 0; text-align: center; font-family: var(--wb-display); font-size: 26px; font-weight: 600; }
.wb-address { margin: 2px 0 0; text-align: center; font-size: 15px; color: var(--wb-soft); }
.wb-travel .wb-actions { justify-content: center; }
.wb-map { display: block; width: 100%; height: auto; margin: 16px 0 4px; border-radius: 10px; background: color-mix(in oklab, var(--wb-paper-deep) 55%, var(--wb-paper)); }
.wb-stays { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.wb-stays li { display: grid; padding: 14px 16px; border: 1px solid var(--wb-line); border-radius: 10px; }
.wb-stays b { font-family: var(--wb-display); font-size: 20px; font-weight: 600; }
.wb-stays small { font-size: 12px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--wb-olive); }
.wb-stays p { margin: 6px 0 0; font-size: 14px; }

/* Dress code */
.wb-dress-code { margin: -8px 0 8px; text-align: center; font-family: var(--wb-display); font-style: italic; font-weight: 500; font-size: 36px; color: var(--wb-olive-deep); }
.wb-dress-art { display: block; width: min(240px, 70%); height: auto; margin: 0 auto 14px; }
.wb-swatches { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; margin-bottom: 18px; font-size: 12px; color: var(--wb-soft); }
.wb-swatches span { display: grid; justify-items: center; gap: 6px; }
.wb-swatches i { width: 34px; height: 34px; border-radius: 50%; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--wb-shadow) 15%, transparent); }
.wb-swatches .is-olive { background: var(--wb-olive); }
.wb-swatches .is-sand { background: var(--wb-sand); }
.wb-swatches .is-clay { background: var(--wb-seal-light); }
.wb-swatches .is-sky { background: var(--wb-sky); }
.wb-tips { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
.wb-tips li { position: relative; padding-left: 24px; font-size: 15px; }
.wb-tips li::before { content: ''; position: absolute; left: 2px; top: 7px; width: 12px; height: 6px; border: 1px solid var(--wb-olive); border-radius: 100% 0; background: var(--wb-leaf); transform: rotate(-30deg); }

/* Reply */
.wb-form { display: grid; gap: 22px; }
.wb-field { display: grid; gap: 8px; }
.wb-field > span, .wb-field > label, .wb-plus > label, .wb-plus > span { font-size: 14px; font-weight: 600; color: var(--wb-ink); }
.wb-field small { font-size: 13px; font-weight: 400; color: var(--wb-soft); }
.wb-input { width: 100%; padding: 12px 2px 10px; border: 0; border-bottom: 1px solid var(--wb-paper-edge); border-radius: 0; background: transparent; font-size: 17px; color: var(--wb-ink); transition: border-color .2s; }
.wb-input::placeholder { color: color-mix(in oklab, var(--wb-soft) 65%, transparent); }
.wb-input:focus { outline: none; border-bottom-color: var(--wb-olive-deep); }
textarea.wb-input { min-height: 84px; resize: vertical; border: 1px solid var(--wb-paper-edge); border-radius: 8px; padding: 10px 12px; }
.wb-choice { display: flex; flex-wrap: wrap; gap: 8px; }
.wb-choice button { flex: 1 1 0; min-height: 46px; padding: 10px 12px; border: 1px solid var(--wb-paper-edge); border-radius: 999px; background: transparent; color: var(--wb-ink); font-size: 15px; font-weight: 500; cursor: pointer; transition: background .2s, color .2s, border-color .2s; }
.wb-choice button[aria-checked='true'] { background: var(--wb-olive-deep); border-color: var(--wb-olive-deep); color: var(--wb-paper); }
.wb-group { display: grid; gap: 22px; padding: 18px 16px; border-radius: 12px; background: color-mix(in oklab, var(--wb-paper-deep) 60%, var(--wb-paper)); }
.wb.is-armed .wb-group, .wb.is-armed .wb-plus { animation: wb-rise .4s var(--wb-ease); }
.wb-moments { display: grid; gap: 8px; }
.wb-check { position: relative; display: grid; grid-template-columns: 22px 34px 1fr; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--wb-paper-edge); border-radius: 10px; background: var(--wb-paper); cursor: pointer; color: var(--wb-olive-deep); }
.wb-check:has(input:checked) { border-color: var(--wb-olive); box-shadow: inset 0 0 0 1px var(--wb-olive); }
.wb-check input, .wb-toggle input { width: 20px; height: 20px; margin: 0; accent-color: var(--wb-olive-deep); }
.wb-check .wb-icon { width: 32px; height: 32px; }
.wb-check span { display: grid; color: var(--wb-ink); }
.wb-check b { font-weight: 600; font-size: 15px; }
.wb-check small { font-size: 13px; color: var(--wb-soft); }
.wb-toggle { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.wb-plus { display: grid; gap: 8px; margin-top: 6px; padding-left: 30px; }
.wb-primary { width: 100%; min-height: 54px; padding: 14px; border: 0; border-radius: 999px; background: var(--wb-seal); color: var(--wb-paper); font-size: 16px; font-weight: 600; letter-spacing: .02em; cursor: pointer; transition: background .2s; }
.wb-primary:hover { background: var(--wb-seal-deep); }
.wb-primary:disabled { opacity: .65; cursor: wait; }
.wb-text-btn { justify-self: center; padding: 10px; border: 0; background: none; color: var(--wb-olive-deep); font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.wb-text-btn.small { font-size: 12px; color: var(--wb-soft); }
.wb-done { position: relative; display: grid; justify-items: center; text-align: center; }
.wb.is-armed .wb-done.is-new { animation: wb-rise .6s var(--wb-ease); }
.wb-stamp { position: absolute; top: -6px; right: -4px; width: 92px; height: 92px; transform: rotate(-14deg); color: var(--wb-seal); pointer-events: none; }
.wb-stamp.is-no { color: var(--wb-olive); }
.wb-stamp svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.2; }
.wb-stamp text { fill: currentColor; stroke: none; font-family: var(--wb-display); font-weight: 600; font-size: 17px; letter-spacing: .04em; text-transform: uppercase; }
.wb-stamp .wb-stamp-small { font-family: var(--wb-text); font-size: 9px; font-weight: 600; letter-spacing: .12em; }
.wb.is-armed .wb-done.is-new .wb-stamp { animation: wb-stamp .55s cubic-bezier(.3,1.6,.5,1) .25s backwards; }
.wb-leaves { position: absolute; left: -30px; right: -30px; top: -40px; height: 520px; overflow: hidden; pointer-events: none; }
.wb-leaves i { position: absolute; top: 0; left: var(--x); width: 16px; height: 7px; border-radius: 100% 0; background: var(--wb-leaf); box-shadow: inset 0 0 0 1px var(--wb-olive); transform: translateY(-40px); animation: wb-leaf 2.4s cubic-bezier(.3,.2,.5,1) var(--t) 1; }
.wb-made { display: grid; justify-items: center; gap: 10px; width: 100%; margin-top: 30px; padding: 22px 18px 20px; border-top: 1px solid var(--wb-line); text-align: center; }
.wb-made-mark { font-size: 14px; color: var(--wb-gold); }
.wb-made p { margin: 0; font-family: var(--wb-display); font-style: italic; font-size: 19px; line-height: 1.25; color: var(--wb-ink); }
.wb-made-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--wb-olive-deep); color: var(--wb-olive-deep); font-size: 14px; font-weight: 600; text-decoration: none; }
.wb-made-btn:hover { background: var(--wb-leaf); }
.wb-live { display: flex; align-items: center; justify-content: center; margin: -12px 0 16px; font-size: 13px; font-weight: 600; color: var(--wb-olive); }
.wb-done-sprig { width: 60%; margin-bottom: 4px; }
.wb-done h2 { margin: 0 0 10px; font-family: var(--wb-display); font-weight: 500; font-size: 34px; line-height: 1.1; }
.wb-summary { width: 100%; margin: 4px 0 0; text-align: left; }
.wb-summary div { display: grid; grid-template-columns: 110px 1fr; gap: 12px; padding: 10px 0; border-top: 1px solid var(--wb-line); font-size: 14px; }
.wb-summary dt { font-size: 11px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--wb-olive); padding-top: 2px; }
.wb-summary dd { margin: 0; }

/* Who's coming */
.wb-columns { display: grid; gap: 12px; }
.wb-col { padding: 14px 16px; border: 1px solid var(--wb-line); border-radius: 12px; }
.wb-col header { display: grid; grid-template-columns: 32px 1fr auto; align-items: center; gap: 8px; color: var(--wb-olive-deep); }
.wb-col .wb-icon { width: 30px; height: 30px; }
.wb-col h3 { margin: 0; font-family: var(--wb-display); font-weight: 600; font-size: 21px; color: var(--wb-ink); }
.wb-count { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--wb-soft); }
.wb-col ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
.wb-col li { padding: 3px 10px; border-radius: 999px; background: var(--wb-leaf); font-size: 14px; }
.wb-col li.is-you { background: var(--wb-olive-deep); color: var(--wb-paper); }
.wb-empty { margin: 8px 0 0; font-size: 14px; color: var(--wb-soft); font-style: italic; }
.wb-sign { display: grid; justify-items: center; margin-top: 28px; text-align: center; }
.wb-sign-sprig { width: 46%; }
.wb-sign p { margin: 0; font-family: var(--wb-display); font-style: italic; font-size: 18px; color: var(--wb-soft); }
.wb-sign .wb-sign-names { font-size: 28px; font-style: normal; font-weight: 500; color: var(--wb-ink); }
.wb-sign a { margin-top: 8px; color: var(--wb-olive-deep); font-size: 14px; }

@media (min-width: 1000px) {
  .wb-inv { padding-top: 32px; }
  .wb-desk { grid-template-columns: 1fr minmax(0, 500px) 1fr; align-items: start; gap: 48px; }
  .wb-book-wrap { width: 500px; }
  .wb-toc { display: block; justify-self: end; width: 210px; margin-top: 60px; }
  .wb-toc ol { margin: 14px 0 0; padding: 0; list-style: none; display: grid; gap: 2px; }
  .wb-toc button { width: 100%; display: grid; grid-template-columns: 32px 1fr; align-items: baseline; min-height: 44px; padding: 7px 10px; border: 0; border-radius: 8px; background: none; color: color-mix(in oklab, var(--wb-moon) 65%, transparent); font-family: var(--wb-display); font-size: 21px; text-align: left; cursor: pointer; transition: background .2s, color .2s; }
  .wb-toc button span { font-style: italic; font-size: 14px; color: var(--wb-glow); }
  .wb-toc button:hover { background: color-mix(in oklab, var(--wb-moon) 10%, transparent); color: var(--wb-moon); }
  .wb-toc button[aria-current='page'] { color: var(--wb-moon); font-weight: 600; background: color-mix(in oklab, var(--wb-moon) 8%, transparent); }
  .wb-toc .wb-smallcaps { color: var(--wb-glow); padding-left: 10px; }
  .wb-toc-hint { margin: 18px 10px 0; font-size: 12px; color: color-mix(in oklab, var(--wb-moon) 60%, transparent); }
  .wb-aside { display: block; justify-self: start; width: 220px; margin-top: 120px; opacity: .8; --wb-leaf: #3b4524; --wb-olive-deep: var(--wb-sage); --wb-fruit: #161b0d; --wb-paper: #2a3219; }
  .wb-aside-sprig { width: 100%; transform: rotate(68deg); }
  .wb-swipe-hint { display: none; }
  .wb-page { padding: 44px 40px 60px; }
}
@media (max-width: 380px) {
  .wb-page { padding: 32px 22px 52px; }
  .wb-moment { grid-template-columns: 52px 36px 1fr; }
}

/* Every keyframe starts away from rest and ends at rest: content is visible when nothing runs. */
@keyframes wb-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.07); } }
@keyframes wb-ring { from { transform: scale(.7); opacity: .9; } to { transform: scale(1.6); opacity: 0; } }
@keyframes wb-rise { from { transform: translateY(12px); } }
@keyframes wb-drop { from { transform: translateY(-140%); } }
@keyframes wb-sprout { 0% { transform: scale(.3) rotate(-25deg); } 60% { transform: scale(1.15) rotate(6deg); } }
@keyframes wb-stamp { from { transform: rotate(-40deg) scale(2.2); } }
@keyframes wb-leaf { from { transform: translateY(-40px) rotate(0); } to { transform: translate(24px, 520px) rotate(var(--r)); } }
`
