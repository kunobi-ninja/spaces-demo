import * as React from 'react'
import { useVotes } from './store'
import { ART_CSS, Barcode, FlapBoard, PlaneIcon, Sky, Stamp } from './art'
import { Avatars, LIVE_CSS, LiveDot, LiveToast, eventText, useAgo, useLiveFeed } from './live'
import type { LiveEvent } from './live'
import { boardingTime, calendarFile, candidates, copyText, dayParts, daysUntil, directions, firstName, googleCalendar, guests, longDate, seatFor, shortDate, tally, time, useNow, useReducedMotion, useSound, whatsapp } from './party'
import type { Candidate, Guest, Party, Rsvp, Store, Tally, Vote } from './party'

/*
 * The invitation classmates open from a web link. A departures board flips its letters to reveal
 * the trip; then, while the date is open, they "pick their flight": yes, if needed or no for each
 * candidate date, with live bars of everyone's votes. Once the organizers lock a date (the store's
 * `locked` field, which only they can set), the page becomes a boarding pass with the gate, the
 * boarding time and the RSVP: coming, a plus-one, a "then and now" line and a memory for the
 * slideshow. Each classmate's votes and reply are their own row of `reunion-boarding-votes`; of the
 * others the rules show only first names, votes, replies and "now" lines.
 */

type W = Record<string, any>

const VOTES: Vote[] = ['yes', 'ifneeded', 'no']

interface Form {
  name: string
  votes: Partial<Record<string, Vote>>
  rsvp: Rsvp | ''
  plusOne: number
  now: string
  memory: string
}
const EMPTY: Form = { name: '', votes: {}, rsvp: '', plusOne: 0, now: '', memory: '' }
const fromGuest = (g: Guest): Form => ({ name: g.name, votes: { ...g.votes }, rsvp: g.rsvp ?? '', plusOne: g.plusOne, now: g.now, memory: g.memory })

const KUNOBI = 'https://kunobi.ninja'

type IconName = 'calendar' | 'clock' | 'pin' | 'dinner' | 'slides' | 'shirt' | 'star'
const ICONS: Record<IconName, React.ReactNode> = {
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  pin: <><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  dinner: <><path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M17 21V3c-2 1.5-3 4-3 7v3h3" /></>,
  slides: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M12 16v4M8 20h8M10 8.5l4 2-4 2Z" /></>,
  shirt: <><path d="M8 3.5 4 6l1.8 4L8 9v11.5h8V9l2.2 1L20 6l-4-2.5c-.6 1.6-2.2 2.6-4 2.6S8.6 5.1 8 3.5Z" /></>,
  star: <><path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9Z" /></>,
}
const DETAIL_ICONS: Record<string, IconName> = { dinner: 'dinner', slides: 'slides', dress: 'shirt' }

/** A line icon in the current colour. */
const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg className="rb-icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
)

/** A stacked bar of one date's votes: yes in orange, "if needed" in pale orange. */
function VoteBar({ t, max }: { t: Tally; max: number }) {
  const scale = Math.max(1, max)
  return (
    <div className="rb-bar" aria-hidden="true">
      <i className="yes" style={{ width: `${(t.yes / scale) * 100}%` }} />
      <i className="if" style={{ width: `${(t.ifneeded / scale) * 100}%` }} />
    </div>
  )
}

/** Who is already on board: initials, a count, and the latest news from the store. */
function Proof({ w, rows, count, label, latest, ago }: { w: W; rows: Guest[]; count: number; label: string; latest?: LiveEvent; ago: (at: number) => string }) {
  const names = rows.slice(0, 3).map((g) => g.first)
  const more = rows.length - names.length
  return (
    <div className="rb-proof">
      {rows.length > 0 && <Avatars rows={rows} max={4} />}
      <div>
        <p className="rb-proof-big">{count ? label : w.proofEmpty}</p>
        {latest ? (
          <p className="rb-proof-line"><LiveDot label={w.live} /> {eventText(w, latest)}, {ago(latest.at)}</p>
        ) : names.length > 0 ? (
          <p className="rb-proof-line"><LiveDot label={w.live} /> {names.join(', ')}{more > 0 ? ` ${w.andMore({ count: more })}` : ''}</p>
        ) : null}
      </div>
    </div>
  )
}

/** The conversion stub for guests: a little boarding-pass stub that links to Kunobi. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="rb-made">
      <div className="rb-made-main">
        <p>{w.madeWith}</p>
        <a href={KUNOBI} target="_blank" rel="noopener">{w.makeYours}</a>
      </div>
      <div className="rb-made-stub" aria-hidden="true"><PlaneIcon size={26} /></div>
    </aside>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest, startOpen }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest?: boolean; startOpen?: boolean }) {
  const { data, status, edit } = useVotes()
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const { clack, ding } = useSound(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>(startOpen ? 'open' : 'cover')
  const [boardDone, setBoardDone] = React.useState(reduced)
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [pending, setPending] = React.useState<Guest | null>(null)
  const [copied, setCopied] = React.useState(false)
  const [justSent, setJustSent] = React.useState(false)
  const [showFloat, setShowFloat] = React.useState(false)
  const heroRef = React.useRef<HTMLElement>(null)
  const formRef = React.useRef<HTMLElement>(null)
  const listRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const tz = party.timeZone
  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const stored = React.useMemo(() => guests(data), [data])
  // Your own reply shows at once (optimistic) and gives way to the stored row once it arrives.
  const all = React.useMemo(() => (pending ? [...stored.filter((g) => g.id !== pending.id), pending] : stored), [stored, pending])
  const storedMine = actorId ? stored.find((g) => g.id === actorId) : undefined
  const mine = actorId ? all.find((g) => g.id === actorId) : undefined
  React.useEffect(() => {
    if (pending && storedMine?.at === pending.at) setPending(null)
  }, [storedMine?.at])
  const { fresh, latest } = useLiveFeed(stored, open, actorId)
  const ago = useAgo(w)

  const dates = candidates(party)
  const date: Candidate | undefined = dates.find((d) => d.id === data?.locked)
  const locked = !!date
  const voted = !!mine && Object.keys(mine.votes).length > 0
  const replied = !!mine?.rsvp
  const showForm = editing || (locked ? !replied : !voted)

  // The floating button shows once the hero is scrolled past and the form is not on screen.
  React.useEffect(() => {
    if (stage !== 'open') return
    let frame = 0
    const measure = () => {
      frame = 0
      const hero = heroRef.current?.getBoundingClientRect()
      const f = formRef.current?.getBoundingClientRect()
      const vh = window.innerHeight
      const formOnScreen = !!f && f.top < vh && f.bottom > 0
      setShowFloat(!!hero && hero.bottom < 0 && !formOnScreen)
    }
    const on = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', on, { passive: true, capture: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on, { capture: true })
      window.removeEventListener('resize', on)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [stage, locked, showForm])

  // Start each form from what the guest already sent, once the store has it.
  React.useEffect(() => {
    if (mine && !editing) setForm(fromGuest(mine))
  }, [mine?.at, editing])

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  const day = (iso: string) => dayParts(iso, locale, tz)
  const statusText = date
    ? daysUntil(date.end, now) < 0
      ? w.statusDone
      : w.statusBoarding({ date: `${day(date.start).day} ${day(date.start).month}` })
    : w.statusPoll
  const lines = [
    { label: w.boardFlight, text: party.flight },
    { label: w.boardTo, text: w.destination({ years: party.years }) },
    { label: w.boardStatus, text: statusText, tone: date ? ('orange' as const) : ('amber' as const) },
  ]

  const tallies = tally(party, all)
  const maxVotes = Math.max(1, ...tallies.map((t) => t.yes + t.ifneeded))
  const voterRows = all.filter((g) => Object.keys(g.votes).length > 0)
  const voters = voterRows.length

  const save = async (kind: 'votes' | 'reply') => {
    if (!form.name.trim()) return setError(w.errName)
    if (kind === 'votes' && !dates.some((d) => form.votes[d.id])) return setError(w.errVotes)
    if (kind === 'reply' && !form.rsvp) return setError(w.errRsvp)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    const at = new Date().toISOString()
    const going = form.rsvp !== 'no'
    const name = form.name.trim()
    const base = storedMine
    setPending({
      id,
      name,
      first: firstName(name),
      votes: kind === 'votes' ? Object.fromEntries(dates.map((d) => [d.id, form.votes[d.id]]).filter(([, v]) => v)) : { ...(base?.votes ?? {}) },
      rsvp: kind === 'reply' ? (form.rsvp as Rsvp) : base?.rsvp ?? null,
      plusOne: kind === 'reply' ? (going ? form.plusOne : 0) : base?.plusOne ?? 0,
      now: kind === 'reply' ? form.now.trim() : base?.now ?? '',
      memory: kind === 'reply' ? form.memory.trim() : base?.memory ?? '',
      at,
    })
    setError('')
    setEditing(false)
    setJustSent(true)
    ding()
    setTimeout(() => toSection(kind === 'reply' && going ? listRef.current : formRef.current), 50)
    const result = await edit((draft: Store) => {
      const row = draft.guests[id] ?? ({} as Store['guests'][string])
      const next = { ...row, name, first: firstName(name), at }
      if (kind === 'votes') for (const d of dates) (next as Record<string, unknown>)[d.id] = form.votes[d.id] ?? null
      else Object.assign(next, { rsvp: form.rsvp, plusOne: going ? form.plusOne : 0, now: form.now.trim(), memory: form.memory.trim() })
      draft.guests[id] = next as Store['guests'][string]
    })
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setPending(null)
      setJustSent(false)
      setEditing(true)
      setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromGuest(mine))
    setEditing(true)
    setJustSent(false)
    setError('')
  }

  const when = date ? longDate(date.start, locale, tz) : ''
  const hours = date ? w.fromTo({ start: time(date.start, locale, tz), end: time(date.end, locale, tz) }) : ''
  const boarding = date ? time(boardingTime(date.start), locale, tz) : ''
  const days = date ? daysUntil(date.start, now) : 0
  const calTitle = w.calendarTitle({ year: party.classOf })
  const coming = all.filter((g) => g.rsvp === 'yes')
  const standby = all.filter((g) => g.rsvp === 'maybe').length
  const comingCount = Math.max(status.totals?.coming ?? 0, coming.length)
  const plusOnes = Math.max(status.totals?.plusOnes ?? 0, coming.reduce((n, g) => n + g.plusOne, 0))
  const passenger = mine?.name || form.name.trim()
  const stampState = mine?.rsvp === 'yes' ? 'yes' : mine?.rsvp === 'maybe' ? 'maybe' : ''
  const proof = locked
    ? { rows: coming, count: comingCount, label: w.proofComing({ count: comingCount }) }
    : { rows: voterRows, count: voters, label: w.proofVoted({ count: voters }) }
  const heroCta = locked ? (replied ? w.seePass : w.floatRsvp) : voted ? '' : w.floatVote
  const toCta = () => toSection(locked && replied ? listRef.current : formRef.current)
  const fromYear = String(party.classOf)
  const toYear = String(party.classOf + party.years)

  const where = (
    <div className="rb-item">
      <span className="rb-item-icon"><Icon name="pin" /></span>
      <div>
        <h3>{w.where}</h3>
        <p className="rb-item-big">{party.venue}</p>
        <p className="rb-sub">{w.gateLine({ gate: party.gate })} · {party.address}</p>
        <div className="rb-actions">
          <a className="rb-link is-solid" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
          <button type="button" className="rb-link" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="rb rb-inv">
      <style>{ART_CSS + LIVE_CSS + CSS}</style>
      <LiveToast event={latest} w={w} />
      <button type="button" className={`rb-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} aria-label={sound ? w.soundOn : w.soundOff} title={sound ? w.soundOn : w.soundOff} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
      </button>

      {stage === 'cover' ? (
        <section className="rb-cover">
          <div className="rb-cover-in">
            <div className="rb-cover-text">
              <p className="rb-from">{w.from({ hosts: party.hosts })}</p>
              <h1 className="rb-title">{w.heroTitle({ year: party.classOf })}</h1>
              <p className="rb-years">{w.heroYears({ years: party.years })} · {party.school}</p>
            </div>
            <div className="rb-cover-art">
              <div className="rb-cover-sky"><Sky from={fromYear} to={toYear} still={reduced} /></div>
              <p className="rb-dep"><PlaneIcon size={16} /> {w.boardTitle}</p>
              <FlapBoard lines={lines} still={reduced} onClack={clack} onDone={() => setBoardDone(true)} size="26px" />
            </div>
            <div className="rb-cover-foot">
              <Proof w={w} {...proof} latest={latest} ago={ago} />
              <button type="button" className={`rb-checkin ${boardDone ? 'is-ready' : ''}`} onClick={() => { setStage('open'); ding(); window.scrollTo?.({ top: 0 }) }}>
                <PlaneIcon size={20} />
                {w.checkIn}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <header className="rb-hero" ref={heroRef}>
            <div className="rb-hero-in">
              <div className="rb-hero-art">
                <div className="rb-hero-sky"><Sky from={fromYear} to={toYear} still={reduced} /></div>
                <FlapBoard lines={lines} still={reduced} onClack={clack} size="22px" />
              </div>
              <div className="rb-hero-text">
                <p className="rb-from">{w.from({ hosts: party.hosts })}</p>
                <h1 className="rb-title">{w.heroTitle({ year: party.classOf })}</h1>
                <p className="rb-years">{w.heroYears({ years: party.years })} · {party.school}</p>
                <p className="rb-lead">{party.welcome}</p>
                <Proof w={w} {...proof} latest={latest} ago={ago} />
                {heroCta && <button type="button" className="rb-primary rb-hero-cta" onClick={toCta}><PlaneIcon />{heroCta}</button>}
              </div>
            </div>
          </header>

          <main className="rb-body">
            {!date ? (
              <>
                <section className={`rb-section rb-poll ${showForm ? '' : 'is-done'}`} ref={formRef} id="rb-poll">
                  <p className="rb-step">{w.step1}</p>
                  <h2 className="rb-h2">{w.pollTitle}</h2>
                  <p className="rb-section-line">{w.pollLine({ date: shortDate(party.voteBy, locale, tz) })}</p>
                  {status.status === 'opening' && <p className="rb-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="rb-note">{w.readOnly}</p>}
                  {!showForm && mine && (
                    <div className={`rb-voted ${justSent ? 'is-new' : ''}`}>
                      <span className="rb-voted-plane" aria-hidden="true"><PlaneIcon size={22} /></span>
                      <h3>{w.votedTitle({ name: mine.first })}</h3>
                      <p>{w.votedLine}</p>
                    </div>
                  )}
                  <ol className="rb-flights">
                    {dates.map((d) => {
                      const t = tallies.find((x) => x.id === d.id)!
                      const p = day(d.start)
                      const yesRows = all.filter((g) => g.votes[d.id] === 'yes')
                      const yesNames = yesRows.map((g) => (g.id === actorId ? w.you : g.first))
                      const isFresh = yesRows.some((g) => fresh.has(g.id))
                      return (
                        <li key={d.id} className={`rb-flight ${t.best ? 'is-best' : ''} ${isFresh ? 'is-fresh' : ''}`}>
                          <div className="rb-flight-top">
                            <div className="rb-date" aria-label={longDate(d.start, locale, tz)}>
                              <span className="wd">{p.weekday}</span>
                              <b>{p.day}</b>
                              <span className="mo">{p.month}</span>
                            </div>
                            <div className="rb-flight-info">
                              <p className="rb-flight-when"><span className="rb-cap">{longDate(d.start, locale, tz)}</span> · {time(d.start, locale, tz)}</p>
                              <VoteBar t={t} max={maxVotes} />
                              <p className="rb-tally">
                                {w.tallyLine({ yes: t.yes, ifneeded: t.ifneeded })}
                                {t.best && <em className="rb-best">{w.best}</em>}
                              </p>
                              {yesNames.length > 0 && <p className="rb-names">{yesNames.slice(0, 4).join(', ')}{yesNames.length > 4 ? ` ${w.andMore({ count: yesNames.length - 4 })}` : ''}</p>}
                            </div>
                          </div>
                          {showForm ? (
                            <div className="rb-seg" role="radiogroup" aria-label={longDate(d.start, locale, tz)}>
                              {VOTES.map((v) => (
                                <button key={v} type="button" role="radio" className={`is-${v}`} aria-checked={form.votes[d.id] === v} onClick={() => { set('votes', { ...form.votes, [d.id]: form.votes[d.id] === v ? undefined : v }); if (error === w.errVotes) setError('') }}>{w.votes[v]}</button>
                              ))}
                            </div>
                          ) : (
                            mine?.votes[d.id] && <p className={`rb-myvote is-${mine.votes[d.id]}`}>{w.yourVote({ vote: w.votes[mine.votes[d.id]!] })}</p>
                          )}
                        </li>
                      )
                    })}
                  </ol>
                  {showForm ? (
                    <form className="rb-form" onSubmit={(e) => e.preventDefault()} noValidate>
                      <div className="rb-field">
                        <label htmlFor="rb-name">{w.yourName}</label>
                        <input id="rb-name" className="rb-input" value={form.name} onChange={(e) => { set('name', e.target.value); if (error === w.errName) setError('') }} autoComplete="name" placeholder={w.namePlaceholder} aria-invalid={error === w.errName} />
                        <small>{w.nameNote}</small>
                      </div>
                      {error && <p className="rb-error" role="alert">{error}</p>}
                      {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                      <div className="rb-submit"><button type="button" className="rb-primary" onClick={() => save('votes')}><PlaneIcon />{w.saveVotes}</button></div>
                      {editing && <button type="button" className="rb-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                    </form>
                  ) : (
                    <>
                      <div className="rb-actions center"><button type="button" className="rb-link" onClick={startEdit}>{w.changeVotes}</button></div>
                      {guest && <MadeWith w={w} />}
                    </>
                  )}
                  {voterRows.length > 0 && (
                    <div className="rb-onboard">
                      <p className="rb-voters">{w.voters({ count: voters })}</p>
                      <ul>
                        {voterRows.map((g) => <li key={g.id} className={`${fresh.has(g.id) ? 'is-fresh' : ''} ${g.id === actorId ? 'is-me' : ''}`}>{g.id === actorId ? `${g.first} (${w.you})` : g.first}</li>)}
                      </ul>
                    </div>
                  )}
                </section>
                <section className="rb-details">{where}</section>
              </>
            ) : (
              <>
                <section className="rb-pass-wrap" ref={listRef}>
                  <p className="rb-locked-note"><PlaneIcon size={16} /> {w.lockedNote({ date: when })}</p>
                  <article className={`rb-pass ${justSent && stampState && !reduced ? 'is-stamped' : ''}`} aria-label={w.passTitle}>
                    <div className="rb-pass-head">
                      <span>{w.passTitle}</span>
                      <span>{party.flight}</span>
                    </div>
                    <div className="rb-pass-route">
                      <div><small>{w.then}</small><b>{party.classOf}</b><span>{party.school}</span></div>
                      <PlaneIcon size={28} />
                      <div className="to"><small>{w.nowLabel}</small><b>{party.classOf + party.years}</b><span>{party.city}</span></div>
                    </div>
                    <dl className="rb-pass-grid">
                      <div className="wide"><dt>{w.passenger}</dt><dd>{passenger || w.passengerGuest}</dd></div>
                      <div><dt>{w.date}</dt><dd className="rb-cap">{shortDate(date.start, locale, tz)}</dd></div>
                      <div><dt>{w.boarding}</dt><dd>{boarding}</dd></div>
                      <div><dt>{w.gate}</dt><dd>{party.gate}</dd></div>
                      <div><dt>{w.seat}</dt><dd>{actorId ? seatFor(actorId) : '—'}</dd></div>
                    </dl>
                    <div className="rb-perf" aria-hidden="true" />
                    <div className="rb-pass-stub">
                      <Barcode text={`${party.flight}${passenger}`} />
                      <span>{party.flight} · {party.venue}</span>
                      {stampState && (
                        <Stamp
                          key={stampState}
                          id="rb-pass-stamp"
                          className="rb-pass-stamp"
                          ring={w.stampRing({ year: party.classOf, city: party.city })}
                          big={stampState === 'yes' ? w.stampYes : w.stampMaybe}
                          small={shortDate(date.start, locale, tz)}
                          animate={justSent && !reduced}
                        />
                      )}
                    </div>
                  </article>
                </section>

                <section className="rb-details">
                  {days > 0 ? <p className="rb-countdown"><b>{days}</b> {w.daysToGo({ count: days })}</p> : <p className="rb-countdown">{days === 0 ? w.today : w.thanksAfter}</p>}
                  <div className="rb-item">
                    <span className="rb-datebox" aria-hidden="true"><small>{day(date.start).weekday}</small><b>{day(date.start).day}</b><small>{day(date.start).month}</small></span>
                    <div>
                      <h3>{w.when}</h3>
                      <p className="rb-item-big rb-cap">{when}</p>
                      <p className="rb-times"><span><Icon name="clock" size={18} />{w.boardingLine({ time: boarding })}</span><span>{hours}</span></p>
                      <div className="rb-actions">
                        <a className="rb-link is-solid" href={calendarFile(party, date, calTitle, party.welcome)} download={`class-of-${party.classOf}-reunion.ics`}><Icon name="calendar" size={18} />{w.addCalendar}</a>
                        <a className="rb-link" href={googleCalendar(party, date, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                      </div>
                    </div>
                  </div>
                  {where}
                  {party.details.map((d) => (
                    <div key={d.id} className="rb-item">
                      <span className="rb-item-icon"><Icon name={DETAIL_ICONS[d.id] ?? 'star'} /></span>
                      <div>
                        <h3>{d.title}</h3>
                        <p>{d.text}</p>
                      </div>
                    </div>
                  ))}
                </section>

                <section className={`rb-section rb-rsvp ${showForm ? '' : 'is-done'}`} ref={formRef} id="rb-rsvp">
                  {showForm ? (
                    <>
                      <p className="rb-step">{w.step2}</p>
                      <h2 className="rb-h2">{w.rsvpTitle}</h2>
                      <p className="rb-section-line">{w.rsvpLine({ date: shortDate(party.rsvpBy, locale, tz) })}</p>
                      {status.status === 'opening' && <p className="rb-note">{w.connectingShort}</p>}
                      {open && status.canEdit === false && <p className="rb-note">{w.readOnly}</p>}
                      <form className="rb-form" onSubmit={(e) => e.preventDefault()} noValidate>
                        <div className="rb-field">
                          <span id="rb-coming">{w.coming}</span>
                          <div className="rb-choice" role="radiogroup" aria-labelledby="rb-coming">
                            {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                              <button key={r} type="button" role="radio" className={`is-${r}`} aria-checked={form.rsvp === r} onClick={() => { set('rsvp', r); if (error === w.errRsvp) setError('') }}>{w.rsvp[r]}</button>
                            ))}
                          </div>
                        </div>
                        <div className="rb-field">
                          <label htmlFor="rb-name2">{w.yourName}</label>
                          <input id="rb-name2" className="rb-input" value={form.name} onChange={(e) => { set('name', e.target.value); if (error === w.errName) setError('') }} autoComplete="name" placeholder={w.namePlaceholder} aria-invalid={error === w.errName} />
                          <small>{w.nameNote}</small>
                        </div>
                        {form.rsvp && form.rsvp !== 'no' && (
                          <div className="rb-field">
                            <span id="rb-plus">{w.plusOne}</span>
                            <div className="rb-choice two" role="radiogroup" aria-labelledby="rb-plus">
                              <button type="button" role="radio" aria-checked={form.plusOne === 0} onClick={() => set('plusOne', 0)}>{w.plusOneNo}</button>
                              <button type="button" role="radio" aria-checked={form.plusOne === 1} onClick={() => set('plusOne', 1)}>{w.plusOneYes}</button>
                            </div>
                          </div>
                        )}
                        <div className="rb-field">
                          <label htmlFor="rb-now">{w.thenNowLabel} <small>({w.optional})</small></label>
                          <input id="rb-now" className="rb-input" value={form.now} maxLength={120} onChange={(e) => set('now', e.target.value)} placeholder={w.thenNowPlaceholder} />
                          <small>{w.thenNowNote}</small>
                        </div>
                        <div className="rb-field">
                          <label htmlFor="rb-memory">{w.memory} <small>({w.optional})</small></label>
                          <textarea id="rb-memory" className="rb-input" value={form.memory} onChange={(e) => set('memory', e.target.value)} placeholder={w.memoryPlaceholder} />
                          <small>{w.memoryNote}</small>
                        </div>
                        {error && <p className="rb-error" role="alert">{error}</p>}
                        <div className="rb-submit"><button type="button" className="rb-primary" onClick={() => save('reply')}><PlaneIcon />{form.rsvp === 'no' ? w.sendNo : w.send}</button></div>
                        {editing && <button type="button" className="rb-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                      </form>
                    </>
                  ) : (
                    mine && mine.rsvp && (
                      <div className={`rb-done ${justSent ? 'is-new' : ''}`}>
                        <h2 className="rb-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                        <p className="rb-section-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${boarding}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: shortDate(party.rsvpBy, locale, tz) }) : w.thanksNoLine}</p>
                        <dl className="rb-summary">
                          <div><dt>{w.sumReply}</dt><dd>{w.rsvp[mine.rsvp]}</dd></div>
                          {mine.rsvp !== 'no' && <div><dt>{w.sumPlusOne}</dt><dd>{mine.plusOne ? w.plusOneYes : w.plusOneNo}</dd></div>}
                          {mine.now && <div><dt>{w.sumNow}</dt><dd>{mine.now}</dd></div>}
                          {mine.memory && <div><dt>{w.sumMemory}</dt><dd>{mine.memory}</dd></div>}
                        </dl>
                        <div className="rb-actions center">
                          {mine.rsvp !== 'no' && <button type="button" className="rb-link is-solid" onClick={() => toSection(listRef.current)}>{w.seePass}</button>}
                          <button type="button" className="rb-link" onClick={startEdit}>{w.change}</button>
                        </div>
                        {guest && <MadeWith w={w} />}
                      </div>
                    )
                  )}
                </section>

                <section className="rb-section rb-manifest">
                  <div className="rb-manifest-head">
                    <h2 className="rb-h2">{w.manifestTitle}</h2>
                    <LiveDot label={w.live} />
                  </div>
                  <p className="rb-section-line">{w.manifestLine}</p>
                  <div className="rb-stats">
                    <div><b>{comingCount}</b><span>{w.comingStat({ count: comingCount })}</span></div>
                    <div><b>{plusOnes}</b><span>{w.plusOnesStat({ count: plusOnes })}</span></div>
                    <div><b>{standby}</b><span>{w.standbyStat({ count: standby })}</span></div>
                  </div>
                  {status.status === 'opening' ? (
                    <p className="rb-note">{w.connectingShort}</p>
                  ) : coming.length ? (
                    <ul className="rb-list">
                      {coming.map((g) => (
                        <li key={g.id} className={`${g.id === actorId ? 'is-me' : ''} ${fresh.has(g.id) ? 'is-fresh' : ''}`}>
                          <span className="rb-seat">{seatFor(g.id)}</span>
                          <span>
                            <b>{g.id === actorId ? `${g.first} (${w.you})` : g.first}</b>
                            {g.now && <span className="rb-now">“{g.now}”</span>}
                          </span>
                          {fresh.has(g.id) && <em className="rb-new">{w.justNow}</em>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rb-note">{w.manifestEmpty}</p>
                  )}
                </section>
              </>
            )}
          </main>

          <footer className="rb-foot">
            <div className="rb-foot-in">
              {/* Once the guest has replied, the thank-you already carries it: once is enough. */}
              {guest && showForm && <MadeWith w={w} />}
              <p>{w.signed({ hosts: party.hosts })}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText({ year: party.classOf }), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {onUnlock && <button type="button" className="rb-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </div>
          </footer>
        </>
      )}
      {stage === 'open' && showForm && showFloat && (
        <button type="button" className="rb-float" onClick={() => toSection(formRef.current)}>
          <PlaneIcon />
          {locked ? w.floatRsvp : w.floatVote}
        </button>
      )}
    </div>
  )
}

const CSS = `
.rb-inv { position: relative; min-height: 100vh; background: var(--rb-paper); color: var(--rb-ink); font-family: var(--rb-text); font-size: 17px; line-height: 1.5; }
.rb-inv * { box-sizing: border-box; }
.rb-inv button, .rb-inv a, .rb-inv input, .rb-inv textarea { font-family: var(--rb-text); }
.rb-inv :focus-visible { outline: 3px solid var(--rb-orange); outline-offset: 3px; }
.rb-sound { position: fixed; right: 12px; top: 12px; z-index: 50; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--rb-night); color: var(--rb-sky-soft); cursor: pointer; box-shadow: 0 8px 20px -10px var(--rb-shadow), inset 0 0 0 1px color-mix(in oklab, var(--rb-paper) 18%, transparent); }
.rb-sound.is-on { background: var(--rb-orange); color: var(--rb-paper); }
.rb-cap::first-letter { text-transform: uppercase; }

/* Shared hero type */
.rb-from { margin: 0; font-size: 15px; font-weight: 600; color: var(--rb-sky-soft); }
.rb-title { margin: 6px 0 0; font: 700 clamp(56px, 17vw, 112px)/.86 var(--rb-display); letter-spacing: -.005em; text-transform: uppercase; color: var(--rb-paper); }
.rb-years { margin: 10px 0 0; font: 600 clamp(19px, 5vw, 24px)/1.15 var(--rb-display); letter-spacing: .04em; text-transform: uppercase; color: var(--rb-orange); }
.rb-dep { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font: 700 18px/1 var(--rb-display); letter-spacing: .2em; text-transform: uppercase; color: var(--rb-flap-amber); }

/* Cover */
.rb-cover { min-height: 100vh; min-height: 100svh; display: grid; padding: 24px 18px 22px; background: radial-gradient(120% 60% at 50% 0%, var(--rb-sky-mid), var(--rb-sky) 40%, var(--rb-night) 85%); color: var(--rb-paper); }
.rb-cover-in { width: 100%; max-width: 1120px; margin: 0 auto; display: grid; grid-template-areas: 'text' 'art' 'foot'; gap: 22px; align-content: center; }
.rb-cover-text { grid-area: text; }
.rb-cover-art { grid-area: art; min-width: 0; }
.rb-cover-sky { margin-bottom: 16px; border-radius: 16px; overflow: hidden; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--rb-paper) 20%, transparent); }
.rb-cover-sky svg, .rb-hero-sky svg { display: block; width: 100%; height: auto; }
.rb-cover-foot { grid-area: foot; display: grid; gap: 14px; }
.rb-checkin { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 58px; padding: 15px 34px; border: 0; border-radius: 999px; background: var(--rb-orange); color: var(--rb-paper); font: 700 21px/1 var(--rb-display) !important; letter-spacing: .12em; text-transform: uppercase; cursor: pointer; box-shadow: 0 16px 30px -14px var(--rb-shadow); }
.rb-checkin.is-ready::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: 0 0 0 0 var(--rb-orange); animation: rb-ring 2.2s ease-out infinite; pointer-events: none; }
.rb-checkin.is-ready svg { animation: rb-taxi 2.2s ease-in-out infinite; }
@keyframes rb-ring { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--rb-orange) 60%, transparent); } 70%, 100% { box-shadow: 0 0 0 14px color-mix(in oklab, var(--rb-orange) 0%, transparent); } }
@keyframes rb-taxi { 0%, 100% { transform: none; } 50% { transform: translateX(4px); } }

/* Proof */
.rb-proof { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 16px; background: color-mix(in oklab, var(--rb-night) 55%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--rb-paper) 16%, transparent); text-align: left; }
.rb-proof > div { min-width: 0; }
.rb-proof-big { margin: 0; font: 700 20px/1.1 var(--rb-display); letter-spacing: .02em; text-transform: uppercase; color: var(--rb-paper); }
.rb-proof-line { margin: 3px 0 0; font-size: 13.5px; line-height: 1.35; color: var(--rb-sky-soft); }
.rb-proof-line .rb-live { margin-right: 4px; color: var(--rb-live); }

/* Hero */
.rb-hero { background: linear-gradient(var(--rb-sky), var(--rb-night) 92%); color: var(--rb-paper); }
.rb-hero-in { max-width: 1120px; margin: 0 auto; display: grid; }
.rb-hero-art { min-width: 0; }
.rb-hero-art .rb-board-wrap { margin: -26px 14px 0; position: relative; }
.rb-hero-text { padding: 22px 20px 34px; }
.rb-lead { margin: 16px 0 18px; max-width: 34em; color: var(--rb-sky-pale); }
.rb-hero-cta { width: 100%; margin-top: 16px; }

/* Body */
.rb-body { max-width: 680px; margin: 0 auto; }
.rb-section { padding: 36px 20px; border-top: 1px dashed var(--rb-line); }
.rb-body > :first-child { border-top: 0; }
.rb-step { margin: 0 0 6px; font: 700 12px/1 var(--rb-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--rb-orange-deep); }
.rb-h2 { margin: 0; font: 700 clamp(34px, 9vw, 44px)/.95 var(--rb-display); text-transform: uppercase; letter-spacing: .01em; color: var(--rb-night); }
.rb-section-line { margin: 10px 0 0; color: var(--rb-soft); }
.rb-note { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--rb-sky-pale); font-size: 15px; }

/* Poll */
.rb-flights { display: grid; gap: 12px; margin: 22px 0 0; padding: 0; list-style: none; }
.rb-flight { position: relative; display: grid; gap: 14px; padding: 16px; border-radius: 18px; background: var(--rb-paper); box-shadow: inset 0 0 0 1.5px var(--rb-line); }
.rb-flight.is-best { box-shadow: inset 0 0 0 2px var(--rb-orange); background: linear-gradient(var(--rb-orange-pale), var(--rb-paper) 70%); }
.rb-flight.is-fresh { animation: rb-glow 1.6s var(--rb-ease); }
@keyframes rb-glow { 0% { transform: scale(.985); } 40% { transform: scale(1.01); } 100% { transform: none; } }
.rb-flight-top { display: grid; grid-template-columns: 68px minmax(0, 1fr); gap: 14px; align-items: start; }
.rb-date { display: grid; justify-items: center; padding: 9px 4px; border-radius: 12px; background: var(--rb-board); color: var(--rb-flap-ink); font-family: var(--rb-mono); text-transform: uppercase; }
.rb-date .wd, .rb-date .mo { font-size: 11px; font-weight: 700; letter-spacing: .08em; }
.rb-date .wd { color: var(--rb-flap-amber); }
.rb-date b { font: 700 30px/1.05 var(--rb-mono); }
.rb-flight-when { margin: 0; font-weight: 600; font-size: 17px; line-height: 1.25; }
.rb-bar { position: relative; display: flex; height: 10px; margin-top: 10px; border-radius: 999px; overflow: hidden; background: var(--rb-sky-pale); }
.rb-bar i { display: block; height: 100%; transition: width .7s var(--rb-ease); }
.rb-bar .yes { background: var(--rb-orange); }
.rb-bar .if { background: repeating-linear-gradient(-45deg, color-mix(in oklab, var(--rb-orange) 60%, transparent) 0 4px, color-mix(in oklab, var(--rb-orange) 27%, transparent) 4px 8px); }
.rb-tally { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0 0; font-size: 14px; color: var(--rb-soft); }
.rb-best { padding: 2px 8px; border-radius: 999px; background: var(--rb-orange); color: var(--rb-paper); font: 700 12px/1.4 var(--rb-mono); font-style: normal; letter-spacing: .06em; text-transform: uppercase; }
.rb-names { margin: 2px 0 0; font-size: 13px; color: var(--rb-soft); }
.rb-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.rb-seg button, .rb-choice button { min-height: 52px; padding: 8px 6px; border: 1.5px solid var(--rb-line); border-radius: 14px; background: var(--rb-paper); color: var(--rb-ink); font-size: 16px; font-weight: 600; cursor: pointer; transition: background .15s, border-color .15s, color .15s, transform .15s; }
.rb-seg button:active, .rb-choice button:active { transform: scale(.97); }
.rb-seg button[aria-checked='true'].is-yes, .rb-choice button[aria-checked='true'].is-yes { background: var(--rb-orange); border-color: var(--rb-orange); color: var(--rb-paper); }
.rb-seg button[aria-checked='true'].is-ifneeded, .rb-choice button[aria-checked='true'].is-maybe { background: var(--rb-orange-pale); border-color: var(--rb-orange); color: var(--rb-orange-deep); }
.rb-seg button[aria-checked='true'].is-no, .rb-choice button[aria-checked='true'].is-no { background: var(--rb-ink); border-color: var(--rb-ink); color: var(--rb-paper); }
.rb-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.rb-choice.two { grid-template-columns: repeat(2, 1fr); }
.rb-choice button[aria-checked='true']:not([class]) { background: var(--rb-night); border-color: var(--rb-night); color: var(--rb-paper); }
.rb-myvote { margin: 0; justify-self: start; padding: 4px 12px; border-radius: 999px; font-size: 14px; font-weight: 600; background: var(--rb-sky-pale); }
.rb-myvote.is-yes { background: var(--rb-orange); color: var(--rb-paper); }
.rb-myvote.is-ifneeded { background: var(--rb-orange-pale); color: var(--rb-orange-deep); }
.rb-voted { position: relative; overflow: hidden; margin-top: 18px; padding: 18px; border-radius: 18px; background: var(--rb-night); color: var(--rb-paper); }
.rb-voted h3 { margin: 0; font: 700 26px/1.05 var(--rb-display); text-transform: uppercase; color: var(--rb-flap-amber); }
.rb-voted p { margin: 6px 0 0; color: var(--rb-sky-pale); font-size: 15px; }
.rb-voted-plane { position: absolute; right: 16px; top: 16px; color: var(--rb-orange); }
.rb-voted.is-new { animation: rb-rise .6s var(--rb-ease); }
.rb-voted.is-new .rb-voted-plane { animation: rb-takeoff 1.2s var(--rb-ease); }
@keyframes rb-rise { from { transform: translateY(14px) scale(.98); } }
@keyframes rb-takeoff { from { transform: translate(-220px, 40px) rotate(-12deg); } to { transform: none; } }
.rb-onboard { margin-top: 22px; text-align: center; }
.rb-voters { margin: 0; font-size: 14px; color: var(--rb-soft); }
.rb-onboard ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
.rb-onboard li { padding: 4px 12px; border-radius: 999px; background: var(--rb-sky-pale); font-size: 14px; font-weight: 600; }
.rb-onboard li.is-me { background: var(--rb-orange-pale); color: var(--rb-orange-deep); }
.rb-onboard li.is-fresh { background: var(--rb-orange); color: var(--rb-paper); animation: rb-drop .5s var(--rb-ease); }
@keyframes rb-drop { from { transform: translateY(-10px) scale(.9); } }

/* Form */
.rb-form { display: grid; gap: 20px; margin-top: 22px; }
.rb-field { display: grid; gap: 7px; }
.rb-field > label, .rb-field > span { font-weight: 600; }
.rb-field small { color: var(--rb-soft); font-size: 13px; font-weight: 400; }
.rb-input { width: 100%; min-height: 52px; padding: 12px 14px; border: 1.5px solid var(--rb-line); border-radius: 14px; background: var(--rb-paper); color: var(--rb-ink); font-size: 16px; }
textarea.rb-input { min-height: 96px; resize: vertical; }
.rb-input:focus { border-color: var(--rb-sky); outline: none; box-shadow: 0 0 0 3px var(--rb-sky-pale); }
.rb-input[aria-invalid='true'] { border-color: var(--rb-orange); }
.rb-error { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--rb-orange-pale); color: var(--rb-orange-deep); font-weight: 600; }
.rb-submit { position: sticky; bottom: 0; z-index: 5; margin: 0 -20px; padding: 12px 20px calc(12px + env(safe-area-inset-bottom)); background: linear-gradient(color-mix(in oklab, var(--rb-paper) 0%, transparent), var(--rb-paper) 35%); }
.rb-primary { display: inline-flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 56px; border: 0; border-radius: 16px; background: var(--rb-orange); color: var(--rb-paper); font: 700 21px/1 var(--rb-display) !important; letter-spacing: .1em; text-transform: uppercase; cursor: pointer; box-shadow: 0 14px 24px -16px var(--rb-orange-deep); }
.rb-text-btn { min-height: 44px; border: 0; background: none; color: var(--rb-soft); text-decoration: underline; cursor: pointer; font-size: 15px; }

/* Details */
.rb-details { display: grid; padding: 12px 20px 24px; border-top: 1px dashed var(--rb-line); }
.rb-countdown { margin: 20px 0 6px; font: 600 20px/1.2 var(--rb-display); text-transform: uppercase; letter-spacing: .04em; color: var(--rb-soft); }
.rb-countdown b { font: 700 48px/1 var(--rb-mono); color: var(--rb-orange); margin-right: 6px; }
.rb-item { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 14px; align-items: start; padding: 18px 0; border-bottom: 1px solid var(--rb-line); }
.rb-item:last-child { border-bottom: 0; }
.rb-item-icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 14px; background: var(--rb-sky-pale); color: var(--rb-sky); }
.rb-datebox { display: grid; justify-items: center; align-content: center; width: 56px; padding: 6px 0; border-radius: 14px; background: var(--rb-board); color: var(--rb-flap-ink); font-family: var(--rb-mono); text-transform: uppercase; }
.rb-datebox small { font-size: 10.5px; font-weight: 700; letter-spacing: .08em; }
.rb-datebox small:first-child { color: var(--rb-flap-amber); }
.rb-datebox b { font: 700 26px/1.05 var(--rb-mono); }
.rb-item h3 { margin: 0 0 4px; font: 700 12px/1.2 var(--rb-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--rb-orange-deep); }
.rb-item p { margin: 0; }
.rb-item-big { font: 700 22px/1.15 var(--rb-display); letter-spacing: .01em; color: var(--rb-night); }
.rb-sub { margin-top: 2px !important; color: var(--rb-soft); font-size: 15px; }
.rb-times { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 4px !important; color: var(--rb-soft); font-size: 15px; }
.rb-times span { display: inline-flex; align-items: center; gap: 6px; }
.rb-times .rb-icon { color: var(--rb-orange); }
.rb-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.rb-actions.center { justify-content: center; margin-top: 18px; }
.rb-link { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 16px; border: 1.5px solid var(--rb-night); border-radius: 999px; background: transparent; color: var(--rb-night); font-size: 15px; font-weight: 600; text-decoration: none; cursor: pointer; }
.rb-link.is-solid { background: var(--rb-night); color: var(--rb-paper); }

/* Boarding pass */
.rb-pass-wrap { padding: 28px 16px 30px; background: var(--rb-sky-pale); }
.rb-locked-note { display: flex; align-items: center; gap: 8px; max-width: 520px; margin: 0 auto 14px; font: 600 17px/1.3 var(--rb-display); text-transform: uppercase; letter-spacing: .04em; color: var(--rb-night); }
.rb-pass { position: relative; max-width: 520px; margin: 0 auto; border-radius: 20px; background: var(--rb-paper); box-shadow: 0 24px 40px -28px var(--rb-night); overflow: hidden; }
.rb-pass.is-stamped { animation: rb-thunk .5s .28s ease-out; }
@keyframes rb-thunk { 0%, 100% { transform: none; } 30% { transform: translateY(3px) scale(.995); } }
.rb-pass-head { display: flex; justify-content: space-between; padding: 12px 16px; background: var(--rb-orange); color: var(--rb-paper); font: 700 13px/1 var(--rb-mono); letter-spacing: .12em; text-transform: uppercase; }
.rb-pass-route { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 16px 16px 6px; color: var(--rb-sky); }
.rb-pass-route div { display: grid; color: var(--rb-ink); }
.rb-pass-route .to { text-align: right; }
.rb-pass-route small { font: 700 11px/1 var(--rb-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--rb-soft); }
.rb-pass-route b { font: 700 clamp(38px, 11vw, 48px)/1 var(--rb-display); color: var(--rb-night); }
.rb-pass-route span { font-size: 13px; color: var(--rb-soft); line-height: 1.2; }
.rb-pass-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 14px; margin: 0; padding: 12px 16px 18px; }
.rb-pass-grid .wide { grid-column: 1 / -1; }
.rb-pass-grid dt { font: 700 10.5px/1 var(--rb-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--rb-soft); }
.rb-pass-grid dd { margin: 4px 0 0; font: 700 22px/1.1 var(--rb-display); text-transform: uppercase; color: var(--rb-ink); overflow-wrap: anywhere; }
.rb-perf { position: relative; height: 0; border-top: 2px dashed var(--rb-line); margin: 0 14px; }
.rb-perf::before, .rb-perf::after { content: ''; position: absolute; top: -12px; width: 22px; height: 22px; border-radius: 50%; background: var(--rb-sky-pale); }
.rb-perf::before { left: -26px; }
.rb-perf::after { right: -26px; }
.rb-pass-stub { position: relative; display: grid; gap: 6px; padding: 16px 16px 16px; }
.rb-pass-stub .rb-barcode { width: 64%; }
.rb-pass-stub span { max-width: 64%; font: 700 11px/1.3 var(--rb-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--rb-soft); }
/* The stamp lands on the stub, beside the barcode, where nothing it covers needs reading. */
.rb-pass-stamp { right: 6px; top: 50%; width: clamp(96px, 30%, 124px); height: auto; margin-top: calc(clamp(96px, 30%, 124px) / -2); }

/* Done */
.rb-done { text-align: center; }
.rb-done.is-new { animation: rb-rise .6s var(--rb-ease); }
.rb-summary { display: grid; gap: 8px; margin: 18px 0 0; text-align: left; }
.rb-summary div { display: grid; grid-template-columns: 110px 1fr; gap: 10px; padding: 12px 14px; border-radius: 12px; background: var(--rb-sky-pale); }
.rb-summary dt { font: 700 11px/1.6 var(--rb-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--rb-soft); }
.rb-summary dd { margin: 0; }

/* Made with Kunobi */
.rb-made { display: flex; width: 100%; margin-top: 26px; text-align: left; }
.rb-made-main { flex: 1; display: grid; gap: 12px; justify-items: start; padding: 18px; border-radius: 16px 0 0 16px; background: var(--rb-night); color: var(--rb-paper); }
.rb-made-main p { margin: 0; font: 700 22px/1.1 var(--rb-display); letter-spacing: .02em; text-transform: uppercase; }
.rb-made-main a { display: inline-flex; align-items: center; min-height: 44px; padding: 10px 18px; border-radius: 12px; background: var(--rb-orange); color: var(--rb-paper); font-size: 15px; font-weight: 700; text-decoration: none; }
.rb-made-stub { display: grid; place-items: center; width: 64px; border-radius: 0 16px 16px 0; border-left: 2px dashed var(--rb-soft); background: var(--rb-night); color: var(--rb-flap-amber); }

/* Manifest */
.rb-manifest { background: var(--rb-paper-2); }
.rb-manifest-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.rb-manifest-head .rb-live { color: var(--rb-ink); }
.rb-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 18px; }
.rb-stats div { display: grid; padding: 12px; border-radius: 12px; background: var(--rb-board); color: var(--rb-flap-ink); }
.rb-stats b { font: 700 32px/1 var(--rb-mono); color: var(--rb-flap-amber); }
.rb-stats span { margin-top: 4px; font-size: 13px; line-height: 1.2; }
.rb-list { display: grid; margin: 18px 0 0; padding: 0; list-style: none; }
.rb-list li { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 12px 6px; border-bottom: 1px dashed var(--rb-line); border-radius: 10px; }
.rb-list li.is-me b { color: var(--rb-orange-deep); }
.rb-list li.is-fresh { background: var(--rb-orange-pale); animation: rb-drop .5s var(--rb-ease); }
.rb-seat { display: grid; place-items: center; height: 30px; border-radius: 6px; background: var(--rb-night); color: var(--rb-flap-ink); font: 700 13px/1 var(--rb-mono); }
.rb-list b { display: block; font: 700 19px/1.2 var(--rb-display); text-transform: uppercase; letter-spacing: .03em; }
.rb-now { display: block; margin-top: 2px; color: var(--rb-soft); font-size: 15px; }
.rb-new { align-self: center; padding: 2px 8px; border-radius: 999px; background: var(--rb-orange); color: var(--rb-paper); font-size: 12px; font-weight: 700; font-style: normal; white-space: nowrap; }

/* Footer */
.rb-foot { padding: 30px 20px 96px; background: var(--rb-night); color: var(--rb-sky-pale); text-align: center; }
.rb-foot-in { max-width: 640px; margin: 0 auto; display: grid; justify-items: center; gap: 8px; }
.rb-foot .rb-made { margin: 0 0 22px; }
.rb-foot .rb-made-main, .rb-foot .rb-made-stub { background: var(--rb-flap); }
.rb-foot p { margin: 0; font: 600 20px/1.2 var(--rb-display); text-transform: uppercase; letter-spacing: .05em; color: var(--rb-paper); }
.rb-foot a { color: var(--rb-sky-soft); }
.rb-unlock { min-height: 44px; border: 0; background: none; color: var(--rb-sky-soft); font-size: 13px; text-decoration: underline; cursor: pointer; }
.rb-float { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 40; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 54px; padding: 12px 22px; border: 0; border-radius: 16px; background: var(--rb-orange); color: var(--rb-paper); font: 700 19px/1 var(--rb-display) !important; letter-spacing: .1em; text-transform: uppercase; cursor: pointer; box-shadow: 0 14px 30px -12px var(--rb-night); }

@media (min-width: 900px) {
  .rb-cover { padding: 48px 40px; }
  .rb-cover-in { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); grid-template-areas: 'text art' 'foot art'; column-gap: 56px; row-gap: 28px; align-items: center; }
  .rb-cover-text { align-self: end; }
  .rb-cover-foot { align-self: start; justify-items: start; }
  .rb-checkin { width: auto; }
  .rb-hero-in { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); grid-template-areas: 'text art'; column-gap: 56px; align-items: center; padding: 56px 40px 64px; }
  .rb-hero-art { grid-area: art; }
  .rb-hero-sky { border-radius: 16px; overflow: hidden; }
  .rb-hero-art .rb-board-wrap { margin: 16px 0 0; }
  .rb-hero-text { grid-area: text; padding: 0; }
  .rb-hero-cta { width: auto; padding: 0 32px; }
  .rb-submit { position: static; margin: 0; padding: 0; background: none; }
  .rb-primary { width: auto; padding: 0 34px; justify-self: start; }
  .rb-float { left: 50%; right: auto; transform: translateX(-50%); border-radius: 999px; }
  .rb-section { padding: 48px 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .rb-checkin.is-ready::after, .rb-checkin.is-ready svg, .rb-voted.is-new, .rb-voted.is-new .rb-voted-plane, .rb-done.is-new, .rb-flight.is-fresh, .rb-onboard li.is-fresh, .rb-list li.is-fresh, .rb-pass.is-stamped { animation: none; }
  .rb-bar i, .rb-seg button, .rb-choice button { transition: none; }
}
`
