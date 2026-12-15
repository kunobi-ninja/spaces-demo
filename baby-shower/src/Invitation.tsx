import * as React from 'react'
import type { BabyShowerGuessesStore } from '../types/baby-shower-guesses.store'
import { ART_CSS, BabyHead, Balloon, Bow, Cloud, HUES, HotAirBalloon, Icon, Pearls, Scale, WatercolorDefs } from './art'
import { SKY_CSS, Sky } from './Sky'
import { Burst, Faces, LIVE_CSS, LiveDot, LiveToasts, MadeWith } from './live'
import { useGuesses } from './store'
import {
  DIAPERS, HAIRS, LENGTH, WEIGHT, born, calendarFile, cm, copyText, dayLabel, daysUntil, directions, firstName, googleCalendar, guessWindow, guesses, kg, longDate, rank, shortDate, time, useChime, useLiveFeed, useNow, useReducedMotion, whatsapp, yesFaces,
} from './party'
import type { Diaper, Guess, Hair, Party, Rsvp, StoreStatus } from './party'

/*
 * The invitation guests open from a web link: a card tied with a satin bow they untie, then the
 * details, the "Guess the baby" game (birth date, weight, length and hair) and the reply. Each
 * reply is the guest's own row of the `baby-shower-guesses` store, and its guess floats up as a
 * balloon in a sky everyone shares. Of the others, the store's rules give guests only first
 * names, replies and guesses: never surnames, wishes for the parents or the diaper raffle.
 */

type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  people: number
  wish: string
  diaper: Diaper
  date: string
  grams: number
  mm: number
  hair: Hair
  hue: string
}

const empty = (due: string): Form => ({ name: '', rsvp: '', people: 1, wish: '', diaper: 'none', date: due, grams: WEIGHT.start, mm: LENGTH.start, hair: 'little', hue: 'blush' })
const fromGuess = (g: Guess, due: string): Form => ({ name: g.name, rsvp: g.rsvp, people: Math.max(1, g.people), wish: g.wish, diaper: g.diaper, date: g.date || due, grams: g.grams || WEIGHT.start, mm: g.mm || LENGTH.start, hair: g.hair, hue: g.hue })

/* ------------------------------------------------------------------ the opener: untie the bow */

interface Proof { faces: Guess[]; coming: number; sky: Guess[]; fresh: string[]; live: boolean }

/** "4 families already said yes", with their initials: the live line on the cover and the hero. */
function ProofLine({ proof, w }: { proof: Proof; w: W }) {
  if (!proof.live) return null
  return (
    <p className="bs-proof">
      {proof.coming > 0 && <Faces people={proof.faces} extra={Math.max(0, proof.coming - proof.faces.length)} />}
      <span className="bs-proof-text"><b>{proof.coming > 0 ? w.coverComing({ count: proof.coming }) : w.coverFirst}</b><LiveDot label={w.live} /></span>
    </p>
  )
}

function Cover({ party, w, reduced, chime, onOpen, when, proof }: { party: Party; w: W; reduced: boolean; chime: (n?: number, l?: number) => void; onOpen: () => void; when: string; proof: Proof }) {
  const [pull, setPull] = React.useState(0)
  const [phase, setPhase] = React.useState<'tied' | 'opening'>('tied')
  const drag = React.useRef<{ y: number; x: number; moved: boolean } | null>(null)
  const [gliding, setGliding] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const pullRef = React.useRef(0)
  pullRef.current = pull
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const finish = React.useCallback(() => {
    setPhase('opening')
    ;[4, 2, 0, 4, 7].forEach((n, k) => setTimeout(() => chime(n, 1.1), k * 140))
    setTimeout(onOpen, reduced ? 50 : 1100)
  }, [chime, onOpen, reduced])

  /** Lets the bow glide (a CSS transition) to `to`, then opens the card when fully untied. */
  const settle = React.useCallback((to: number) => {
    setGliding(true)
    setPull(to)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setGliding(false)
      if (to === 1) finish()
    }, reduced ? 20 : 560)
  }, [finish, reduced])

  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'tied') return
    drag.current = { y: e.clientY, x: e.clientX, moved: false }
    setGliding(false)
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const d = Math.hypot(e.clientY - drag.current.y, e.clientX - drag.current.x)
    if (d > 6) drag.current.moved = true
    if (drag.current.moved) setPull(Math.min(1, d / 160))
  }
  const onUp = () => {
    if (!drag.current) return
    const moved = drag.current.moved
    drag.current = null
    if (!moved) return settle(1)
    if (pullRef.current > 0.4) { chime(2, 0.6); settle(1) } else settle(0)
  }

  // The guests' own balloons drift on the cover, newest highest; one that just arrived floats in.
  const drifting = proof.sky.slice(-7)
  return (
    <div className={`bs-cover ${phase === 'opening' ? 'is-opening' : ''} ${gliding ? 'is-gliding' : ''} ${pull > 0.02 ? 'is-pulling' : ''}`}>
      <div className="bs-door is-left" aria-hidden="true">
        <svg viewBox="0 0 200 600" preserveAspectRatio="xMaxYMid slice">
          <Cloud x={46} y={470} s={1.3} o={0.9} /><Cloud x={150} y={560} s={1} o={0.7} /><Cloud x={30} y={150} s={0.7} o={0.6} />
          <Pearls x1={-10} x2={200} y={10} sag={46} n={13} r={4.6} />
        </svg>
      </div>
      <div className="bs-door is-right" aria-hidden="true">
        <svg viewBox="0 0 200 600" preserveAspectRatio="xMinYMid slice">
          <Cloud x={150} y={520} s={1.4} o={0.85} /><Cloud x={60} y={590} s={1} o={0.7} /><Cloud x={170} y={200} s={0.8} o={0.6} />
          <Pearls x1={0} x2={210} y={10} sag={46} n={13} r={4.6} />
        </svg>
      </div>
      <div className="bs-cover-balloons" aria-hidden="true">
        {drifting.map((g, i) => (
          <span key={g.id} className={proof.fresh.includes(g.id) ? 'is-fresh' : ''} style={{ left: `${[8, 84, 16, 76, 4, 90, 26][i % 7]}%`, top: `${[58, 54, 72, 70, 84, 80, 90][i % 7]}%`, animationDelay: `${-i * 1.3}s` }}>
            <Balloon hue={g.hue} size={[30, 26, 22, 28, 20, 24, 18][i % 7]} />
          </span>
        ))}
      </div>
      <div className="bs-ribbon is-v" style={{ opacity: 1 - pull, transform: `scaleY(${1 - pull * 0.4})` }} aria-hidden="true" />
      <div className="bs-cover-text" style={{ opacity: phase === 'opening' ? 0 : 1 }}>
        <p className="bs-cover-from">{w.coverFrom}</p>
        <h1 className="bs-cover-names">{party.parents}</h1>
        <p className="bs-cover-when">{when}</p>
      </div>
      <div className="bs-bow-wrap">
        <div className="bs-ribbon is-h" style={{ opacity: 1 - pull, transform: `scaleX(${1 - pull * 0.4})` }} aria-hidden="true" />
        <button
          type="button"
          className="bs-bow-btn"
          aria-label={w.untieLabel}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => { drag.current = null; settle(0) }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); settle(1) } }}
          disabled={phase !== 'tied'}
        >
          <span className="bs-bow-idle"><Bow pull={pull} size={190} /></span>
        </button>
      </div>
      <div className="bs-cover-foot" style={{ opacity: phase === 'opening' ? 0 : 1 }}>
        <p className="bs-hint">{pull > 0.05 ? w.untieMore : w.untieHint}</p>
        <ProofLine proof={proof} w={w} />
        <button type="button" className="bs-skip" onClick={() => { clearTimeout(timer.current); onOpen() }}>{w.skip}</button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ the game's pieces */

function DateStrip({ party, value, onChange, locale, w }: { party: Party; value: string; onChange: (d: string) => void; locale: string; w: W }) {
  const days = React.useMemo(() => guessWindow(party), [party])
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const strip = ref.current
    const el = strip?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (strip && el) strip.scrollLeft = el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2
  }, [])
  const move = (step: number) => {
    const i = days.indexOf(value)
    const next = days[Math.max(0, Math.min(days.length - 1, i + step))]
    onChange(next)
    ref.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus()
  }
  return (
    <div className="bs-strip" ref={ref} role="radiogroup" aria-label={w.guessDate}>
      {days.map((d, i) => {
        const showMonth = i === 0 || d.endsWith('-01')
        const due = d === party.dueDate
        return (
          <button
            key={d}
            type="button"
            role="radio"
            data-day={d}
            aria-checked={value === d}
            tabIndex={value === d ? 0 : -1}
            className={due ? 'is-due' : ''}
            onClick={() => onChange(d)}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); move(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) } }}
            aria-label={`${dayLabel(d, locale, { weekday: 'long', day: 'numeric', month: 'long' })}${due ? `, ${w.dueTag}` : ''}`}
          >
            <small>{showMonth ? dayLabel(d, locale, { month: 'short' }) : dayLabel(d, locale, { weekday: 'narrow' })}</small>
            <b>{dayLabel(d, locale, { day: 'numeric' })}</b>
            {due && <em>{w.dueTag}</em>}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ the invitation */

export function Invitation({ party, w, locale, onUnlock, guest, opened = false }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest: boolean; opened?: boolean }) {
  const { data, status, edit } = useGuesses()
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const chime = useChime(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>(opened ? 'open' : 'cover')
  const [form, setForm] = React.useState<Form>(() => empty(party.dueDate))
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [rising, setRising] = React.useState<string | undefined>()
  const [celebrate, setCelebrate] = React.useState(0)
  // The guest's own reply, shown at once while the store saves it.
  const [pending, setPending] = React.useState<Guess | null>(null)
  const [formInView, setFormInView] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const gameRef = React.useRef<HTMLElement>(null)
  const skyRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const stored = React.useMemo(() => guesses(data as BabyShowerGuessesStore | undefined), [data])
  const all = React.useMemo(() => (pending ? [...stored.filter((g) => g.id !== pending.id), pending] : stored), [stored, pending])
  const real = born(data as BabyShowerGuessesStore | undefined)
  const mine = actorId ? all.find((g) => g.id === actorId) : undefined
  const showForm = !mine || editing
  const feed = useLiveFeed(stored, open && !!data, actorId)

  React.useEffect(() => {
    const el = gameRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting), { threshold: 0.02 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  // The floating button repeats the hero's, so it waits until the hero scrolls away.
  const heroRef = React.useRef<HTMLElement>(null)
  const [heroInView, setHeroInView] = React.useState(true)
  // Measured on scroll (captured, so a scrolling parent counts too) rather than with an
  // IntersectionObserver, which can report a visible hero as hidden before the first scroll.
  React.useEffect(() => {
    const check = () => {
      const el = heroRef.current
      setHeroInView(!el || el.getBoundingClientRect().bottom > 80)
    }
    check()
    document.addEventListener('scroll', check, { capture: true, passive: true })
    window.addEventListener('resize', check)
    return () => {
      document.removeEventListener('scroll', check, { capture: true })
      window.removeEventListener('resize', check)
    }
  }, [stage])

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const startTime = time(party.start, locale, tz)
  const hours = w.fromTo({ start: startTime, end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(party.start, now)
  const calTitle = w.calendarTitle({ parents: party.parents })
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  const counted = all.filter((g) => g.rsvp === 'yes').length
  const coming = pending ? counted : status.totals?.coming ?? counted
  const balloons = pending ? all.length : status.totals?.guesses ?? all.length
  const proof: Proof = { faces: yesFaces(all), coming, sky: all, fresh: feed.fresh, live: open }
  const start = new Date(party.start)
  const dayNum = fmtPart(start, locale, tz, { day: 'numeric' })
  const monthName = fmtPart(start, locale, tz, { month: 'short' })

  const describe = (g: { date: string; grams: number; mm: number; hair: Hair }) =>
    w.guessLine({ date: dayLabel(g.date, locale, { day: 'numeric', month: 'long' }), weight: kg(g.grams, locale), length: cm(g.mm, locale), hair: w.hairShort[g.hair] })

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const going = form.rsvp !== 'no'
    const row = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as Rsvp,
      people: going ? form.people : 0,
      wish: form.wish.trim(),
      diaper: form.diaper,
      date: form.date,
      grams: form.grams,
      mm: form.mm,
      hair: form.hair,
      hue: form.hue,
      at: new Date().toISOString(),
    }
    // Optimistic: the balloon goes up and the thank-you shows before the store answers.
    setPending({ id, ...row })
    setEditing(false)
    setRising(id)
    setCelebrate((n) => n + 1)
    ;[0, 2, 4, 7, 9].forEach((n, k) => setTimeout(() => chime(n, 1), k * 120))
    setTimeout(() => toSection(gameRef.current), 50)
    const result = await edit((draft) => {
      draft.guests[id] = { ...row, hue: row.hue as never }
    })
    setSaving(false)
    setPending(null)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setEditing(true)
      setRising(undefined)
      setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromGuess(mine, party.dueDate))
    setEditing(true)
    setRising(undefined)
    setTimeout(() => toSection(gameRef.current), 30)
  }

  const sky = all.map((g) => ({ id: g.id, label: g.id === actorId ? w.you : g.first, date: g.date || party.dueDate, grams: g.grams || WEIGHT.start, hue: g.hue, mine: g.id === actorId, detail: describe(g) }))
  const podium = real ? rank(all, real).slice(0, 3) : []
  const copyAddress = async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }
  const detailIcon = (id: string) => (id === 'tea' ? 'cup' : id === 'wear' ? 'dress' : id === 'raffle' ? 'gift' : 'chat') as 'cup'

  return (
    <div className="bs bs-inv" ref={rootRef}>
      <style>{ART_CSS + SKY_CSS + LIVE_CSS + CSS}</style>
      <WatercolorDefs />
      <div className="bs-stage" aria-hidden="true">
        <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
          <Cloud x={140} y={140} s={2.2} o={0.9} /><Cloud x={1060} y={220} s={2.6} o={0.85} /><Cloud x={220} y={640} s={3} o={0.8} /><Cloud x={1000} y={700} s={2.4} o={0.75} />
          <Pearls x1={-20} x2={1220} y={-10} sag={90} n={41} r={6} />
        </svg>
        <span className="bs-stage-balloon is-left"><HotAirBalloon size={150} /></span>
        <span className="bs-stage-balloon is-right"><HotAirBalloon size={104} /></span>
      </div>
      <LiveToasts events={feed.events} w={w} />
      <button type="button" className={`bs-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>
      <div className="bs-card">
        {stage === 'cover' ? (
          <Cover party={party} w={w} reduced={reduced} chime={chime} when={`${when} · ${startTime}`} proof={proof} onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }} />
        ) : (
          <>
            <header className="bs-hero" ref={heroRef}>
              <svg className="bs-hero-sky" viewBox="0 0 400 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <defs>
                  <linearGradient id="bs-hero-g" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="var(--bs-sky-top)" />
                    <stop offset=".7" stopColor="var(--bs-sky)" />
                    <stop offset="1" stopColor="var(--bs-card)" />
                  </linearGradient>
                </defs>
                <rect width="400" height="620" fill="url(#bs-hero-g)" />
                <g opacity=".34">
                  <ellipse cx="330" cy="120" rx="110" ry="76" fill="var(--bs-hue-blush)" />
                  <ellipse cx="50" cy="380" rx="130" ry="62" fill="var(--bs-hue-lilac)" />
                  <ellipse cx="360" cy="470" rx="90" ry="40" fill="var(--bs-hue-butter)" />
                </g>
                <Cloud x={70} y={130} s={1.1} o={0.95} />
                <Cloud x={345} y={260} s={0.9} o={0.9} />
                <Cloud x={120} y={500} s={1.5} o={0.85} />
                <Pearls x1={-10} x2={410} y={-6} sag={46} n={23} r={5} />
              </svg>
              <div className="bs-hero-balloon"><HotAirBalloon size={118} /></div>
              <div className="bs-hero-copy">
                <p className="bs-names">{party.parents}</p>
                <h1 className="bs-h1">{w.heroTitle}</h1>
                <p className="bs-lead">{party.welcome}</p>
                <button type="button" className="bs-hero-cta" onClick={() => toSection(gameRef.current)}>
                  <Balloon hue={form.hue} size={14} />{mine ? w.seeMine : w.float}
                </button>
                <ProofLine proof={proof} w={w} />
              </div>
            </header>

            <section className="bs-details" aria-label={w.when}>
              <div className="bs-when-card">
                <div className="bs-date-tile" aria-hidden="true"><small>{monthName}</small><b>{dayNum}</b></div>
                <div>
                  <p className="bs-cap bs-when-day">{when}</p>
                  <p className="bs-sub"><Icon name="clock" size={16} /> {hours}</p>
                  <p className="bs-count">{days > 0 ? w.daysToGo({ count: days }) : days === 0 ? w.today : w.thanksAfter}</p>
                </div>
              </div>
              <div className="bs-actions">
                <a className="bs-link" href={calendarFile(party, calTitle, party.welcome)} download="baby-shower.ics"><Icon name="calendar" size={18} />{w.addCalendar}</a>
                <a className="bs-link" href={googleCalendar(party, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
              </div>
              <div className="bs-where">
                <span className="bs-icon"><Icon name="pin" /></span>
                <div>
                  <h3>{party.venue}</h3>
                  <p className="bs-sub">{party.address}</p>
                </div>
              </div>
              <div className="bs-actions">
                <a className="bs-link" href={directions(party)} target="_blank" rel="noreferrer"><Icon name="pin" size={18} />{w.directions}</a>
                <button type="button" className="bs-link" onClick={copyAddress}><Icon name="copy" size={18} />{copied ? w.copied : w.copyAddress}</button>
              </div>
              <ul className="bs-notes">
                {party.details.map((d) => (
                  <li key={d.id}>
                    <span className="bs-icon"><Icon name={detailIcon(d.id)} /></span>
                    <div><h3>{d.title}</h3><p>{d.text}</p></div>
                  </li>
                ))}
              </ul>
            </section>

            <section className={`bs-section bs-game ${showForm ? '' : 'is-done'}`} ref={gameRef} id="bs-game">
              {showForm ? (
                <>
                  <h2 className="bs-h2">{w.gameTitle}</h2>
                  <p className="bs-line">{w.gameLine({ due: dayLabel(party.dueDate, locale, { day: 'numeric', month: 'long' }) })}</p>

                  <div className="bs-q">
                    <span className="bs-label" id="bs-q-date">{w.guessDate}</span>
                    <DateStrip party={party} value={form.date} onChange={(d) => { set('date', d); chime(2, 0.4) }} locale={locale} w={w} />
                    <p className="bs-answer">{dayLabel(form.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                  </div>

                  <div className="bs-q bs-q-weight">
                    <label className="bs-label" htmlFor="bs-weight">{w.guessWeight}</label>
                    <div className="bs-weigh">
                      <Scale grams={form.grams} min={WEIGHT.min} max={WEIGHT.max} size={124} />
                      <p className="bs-answer big">{kg(form.grams, locale)}</p>
                    </div>
                    <input id="bs-weight" className="bs-range" type="range" min={WEIGHT.min} max={WEIGHT.max} step={WEIGHT.step} value={form.grams} onChange={(e) => set('grams', Number(e.target.value))} aria-valuetext={kg(form.grams, locale)} />
                    <div className="bs-range-ends"><span>{kg(WEIGHT.min, locale)}</span><span>{kg(WEIGHT.max, locale)}</span></div>
                  </div>

                  <div className="bs-q">
                    <label className="bs-label" htmlFor="bs-length">{w.guessLength}</label>
                    <div className="bs-ruler" aria-hidden="true">
                      <i style={{ width: `${((form.mm - LENGTH.min) / (LENGTH.max - LENGTH.min)) * 100}%` }} />
                    </div>
                    <input id="bs-length" className="bs-range" type="range" min={LENGTH.min} max={LENGTH.max} step={LENGTH.step} value={form.mm} onChange={(e) => set('mm', Number(e.target.value))} aria-valuetext={cm(form.mm, locale)} />
                    <p className="bs-answer">{cm(form.mm, locale)}</p>
                  </div>

                  <div className="bs-q">
                    <span className="bs-label" id="bs-q-hair">{w.guessHair}</span>
                    <div className="bs-hair" role="radiogroup" aria-labelledby="bs-q-hair">
                      {HAIRS.map((h) => (
                        <button key={h} type="button" role="radio" aria-checked={form.hair === h} onClick={() => set('hair', h)}>
                          <BabyHead hair={h} size={54} />
                          <span>{w.hair[h]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bs-q">
                    <span className="bs-label" id="bs-q-hue">{w.balloonColor}</span>
                    <div className="bs-hues" role="radiogroup" aria-labelledby="bs-q-hue">
                      {HUES.map((h) => (
                        <button key={h} type="button" role="radio" aria-checked={form.hue === h} aria-label={w.hues[h]} title={w.hues[h]} onClick={() => set('hue', h)}>
                          <Balloon hue={h} size={26} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bs-reply">
                    <h2 className="bs-h2">{w.rsvpTitle}</h2>
                    <p className="bs-line">{w.rsvpLine({ date: rsvpDate })}</p>
                    {status.status === 'opening' && <p className="bs-note">{w.connectingShort}</p>}
                    {open && status.canEdit === false && <p className="bs-note">{w.readOnly}</p>}
                    <form className="bs-form" onSubmit={(e) => e.preventDefault()} noValidate>
                      <div className="bs-field">
                        <label htmlFor="bs-name">{w.yourName}</label>
                        <input id="bs-name" className="bs-input" value={form.name} onChange={(e) => { set('name', e.target.value); if (error === w.errName) setError('') }} autoComplete="name" placeholder={w.namePlaceholder} aria-invalid={error === w.errName} />
                        <small>{w.nameNote}</small>
                      </div>
                      <div className="bs-field">
                        <span id="bs-coming">{w.coming}</span>
                        <div className="bs-choice" role="radiogroup" aria-labelledby="bs-coming">
                          {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                            <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} onClick={() => { set('rsvp', r); if (error === w.errRsvp) setError('') }}>
                              <i aria-hidden="true">{r === 'yes' ? '♥' : r === 'maybe' ? '?' : '✕'}</i>{w.rsvp[r]}
                            </button>
                          ))}
                        </div>
                      </div>
                      {(form.rsvp === 'yes' || form.rsvp === 'maybe') && (
                        <div className="bs-counter">
                          <span>{w.howMany}</span>
                          <div>
                            <button type="button" aria-label={w.less} disabled={form.people <= 1} onClick={() => set('people', form.people - 1)}>−</button>
                            <output aria-live="polite">{form.people}</output>
                            <button type="button" aria-label={w.more} disabled={form.people >= 12} onClick={() => set('people', form.people + 1)}>+</button>
                          </div>
                        </div>
                      )}
                      <div className="bs-field">
                        <label htmlFor="bs-wish">{w.wish} <small>({w.optional})</small></label>
                        <textarea id="bs-wish" className="bs-input" value={form.wish} onChange={(e) => set('wish', e.target.value)} placeholder={w.wishPlaceholder} />
                        <small>{w.wishNote}</small>
                      </div>
                      <div className="bs-field">
                        <span id="bs-diaper">{w.diaperTitle} <small>({w.optional})</small></span>
                        <small className="bs-field-line">{w.diaperLine}</small>
                        <div className="bs-sizes" role="radiogroup" aria-labelledby="bs-diaper">
                          {DIAPERS.map((d) => (
                            <button key={d} type="button" role="radio" aria-checked={form.diaper === d} onClick={() => set('diaper', form.diaper === d ? 'none' : d)}>{w.diapers[d]}</button>
                          ))}
                        </div>
                      </div>
                      {error && <p className="bs-error" role="alert">{error}</p>}
                      {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                      <div className="bs-send">
                        <button type="button" className="bs-primary" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                      </div>
                      {editing && <button type="button" className="bs-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                    </form>
                  </div>
                </>
              ) : (
                mine && (
                  <div className="bs-done">
                    {celebrate > 0 && !reduced && <Burst key={celebrate} />}
                    <div className={`bs-done-balloon ${celebrate > 0 ? 'is-launched' : ''}`}><Balloon hue={mine.hue} size={62} /></div>
                    <span className="bs-stamp" aria-hidden="true">{w.stamp}</span>
                    <h2 className="bs-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="bs-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${startTime}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine}</p>
                    <dl className="bs-summary">
                      <div><dt>{w.sumGuess}</dt><dd>{describe(mine)}</dd></div>
                      <div><dt>{w.sumReply}</dt><dd>{w.rsvp[mine.rsvp]}{mine.rsvp !== 'no' ? ` · ${w.peopleCount({ count: mine.people })}` : ''}</dd></div>
                      {mine.diaper !== 'none' && <div><dt>{w.sumDiaper}</dt><dd>{w.diapers[mine.diaper]}</dd></div>}
                      {mine.wish && <div><dt>{w.sumWish}</dt><dd>{mine.wish}</dd></div>}
                    </dl>
                    <div className="bs-actions center">
                      <button type="button" className="bs-link" onClick={() => toSection(skyRef.current)}>{w.seeSky}</button>
                      <button type="button" className="bs-link" onClick={startEdit}>{w.change}</button>
                    </div>
                    {guest && <div className="bs-made-slot"><MadeWith w={w} /></div>}
                  </div>
                )
              )}
            </section>

            <section className="bs-section bs-who" ref={skyRef}>
              {real && (
                <div className="bs-born">
                  <p className="bs-names small">{real.name || party.baby}</p>
                  <h2 className="bs-h2">{w.bornTitle}</h2>
                  <p className="bs-line">{w.bornLine({ date: dayLabel(real.date, locale, { day: 'numeric', month: 'long' }), weight: kg(real.grams, locale) })}</p>
                  {podium.length > 0 && (
                    <ol className="bs-podium">
                      {podium.map((r) => <li key={r.guess.id}><b>{r.guess.id === actorId ? w.you : r.guess.first}</b><span>{describe(r.guess)}</span></li>)}
                    </ol>
                  )}
                </div>
              )}
              <div className="bs-sky-head">
                <h2 className="bs-h2">{w.skyTitle}</h2>
                {open && <LiveDot label={w.live} />}
              </div>
              <p className="bs-line">{w.skyLine}</p>
              <Sky balloons={sky} due={party.dueDate} days={party.guessDays} locale={locale} w={w.sky} real={real} still={reduced} rising={rising} fresh={feed.fresh} />
              {status.status === 'opening' && <p className="bs-note center">{w.connectingShort}</p>}
              {open && sky.length === 0 && <p className="bs-note center">{w.skyEmpty}</p>}
              <div className="bs-stats">
                <div><b>{balloons}</b><span>{w.balloons({ count: balloons })}</span></div>
                <div><b>{coming}</b><span>{w.families({ count: coming })}</span></div>
              </div>
            </section>

            <footer className="bs-foot">
              <p className="bs-names small">{w.signed({ hosts: party.hosts })}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText, party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {guest && showForm && <MadeWith w={w} />}
              {onUnlock && <button type="button" className="bs-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
          </>
        )}
      </div>
      {stage === 'open' && !mine && !formInView && !heroInView && (
        <button type="button" className="bs-float" onClick={() => toSection(gameRef.current)}>
          <Balloon hue={form.hue} size={14} />
          {w.float}
        </button>
      )}
    </div>
  )
}

const fmtPart = (date: Date, locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(date)
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date)
  }
}

const CSS = `
.bs-inv { --bs-pad: clamp(0px, 4vh, 32px); --bs-screen: min(780px, calc(100vh - 2 * var(--bs-pad))); position: relative; display: grid; justify-items: center; padding: var(--bs-pad) 12px calc(var(--bs-pad) + 48px); background: linear-gradient(180deg, var(--bs-sky-top), var(--bs-sky) 45%, var(--bs-sky-low)); color: var(--bs-ink); font-family: var(--bs-text); font-size: 17px; line-height: 1.55; overflow-x: clip; }
.bs-inv * { box-sizing: border-box; }
.bs-inv button, .bs-inv a, .bs-inv input, .bs-inv textarea { font-family: var(--bs-text); }
.bs-inv :focus-visible { outline: 3px solid var(--bs-accent); outline-offset: 3px; }
.bs-card { position: relative; z-index: 1; width: min(450px, 100%); min-height: var(--bs-screen); overflow: hidden; border-radius: 10px 10px 30px 30px; background: var(--bs-card); box-shadow: 0 50px 90px -50px color-mix(in oklab, var(--bs-satin-deep) 75%, transparent), 0 0 0 1px var(--bs-line), 0 0 0 7px color-mix(in oklab, var(--bs-card) 60%, transparent); }
.bs-sound { position: fixed; right: 16px; bottom: 16px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 7px 12px; border: 0; border-radius: 999px; background: var(--bs-card); color: var(--bs-soft); font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 10px 24px -12px color-mix(in oklab, var(--bs-satin-deep) 70%, transparent), 0 0 0 1px var(--bs-line); }
.bs-sound.is-on { background: var(--bs-accent); color: var(--bs-on-accent); }

/* Desktop: the card stands in a watercolor sky, with balloons drifting either side */
.bs-stage { display: none; }
@media (min-width: 820px) {
  .bs-stage { display: block; position: fixed; inset: 0; z-index: 0; pointer-events: none; }
  .bs-stage svg { width: 100%; height: 100%; }
  .bs-stage-balloon { position: absolute; animation: bs-float 9s ease-in-out infinite; }
  .bs-stage-balloon.is-left { left: max(4vw, calc(50% - 470px)); top: 18vh; }
  .bs-stage-balloon.is-right { right: max(5vw, calc(50% - 430px)); top: 46vh; animation-delay: -4s; }
}

/* The opener: a gatefold card in a watercolor sky, tied with a satin bow */
.bs-cover { position: relative; min-height: var(--bs-screen); display: grid; grid-template-rows: 1fr auto minmax(min-content, .8fr); justify-items: center; perspective: 1400px; background: var(--bs-sky); overflow: hidden; }
.bs-door { position: absolute; top: 0; bottom: 0; width: 50%; background:
  radial-gradient(55% 32% at 12% 78%, color-mix(in oklab, var(--bs-hue-lilac) 85%, transparent), transparent 70%),
  radial-gradient(60% 36% at 92% 14%, color-mix(in oklab, var(--bs-hue-blush) 80%, transparent), transparent 70%),
  radial-gradient(50% 26% at 70% 96%, color-mix(in oklab, var(--bs-hue-butter) 70%, transparent), transparent 70%),
  linear-gradient(180deg, var(--bs-sky-top), var(--bs-sky) 52%, var(--bs-sky-low));
  background-size: 200% 100%; transition: transform 1s var(--bs-ease), opacity 1s; backface-visibility: hidden; }
.bs-door svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.bs-door.is-left { left: 0; transform-origin: left center; background-position: 0 0; box-shadow: inset -1px 0 0 var(--bs-line); }
.bs-door.is-right { right: 0; transform-origin: right center; background-position: 100% 0; }
.bs-cover.is-opening .bs-door.is-left { transform: rotateY(-100deg); opacity: .2; }
.bs-cover.is-opening .bs-door.is-right { transform: rotateY(100deg); opacity: .2; }
.bs-cover-balloons { position: absolute; inset: 0; pointer-events: none; transition: opacity .5s; }
.bs-cover.is-opening .bs-cover-balloons { opacity: 0; }
.bs-cover-balloons span { position: absolute; transform: translate(-50%, -100%); animation: bs-bob 6s ease-in-out infinite; }
.bs-cover-balloons span.is-fresh { animation: bs-rise 1.8s var(--bs-ease), bs-bob 6s 1.8s ease-in-out infinite; }
.bs-ribbon { position: absolute; pointer-events: none; transition: opacity .2s; }
.bs-ribbon.is-v { top: 0; bottom: 0; left: calc(50% - 16px); width: 32px; background: linear-gradient(90deg, var(--bs-satin-deep), var(--bs-satin) 35%, var(--bs-satin-light) 55%, var(--bs-satin)); box-shadow: 0 0 18px -4px color-mix(in oklab, var(--bs-satin-deep) 45%, transparent); }
.bs-ribbon.is-h { left: 0; right: 0; top: 50%; height: 32px; margin-top: -16px; background: linear-gradient(180deg, var(--bs-satin-deep), var(--bs-satin) 35%, var(--bs-satin-light) 55%, var(--bs-satin)); box-shadow: 0 0 18px -4px color-mix(in oklab, var(--bs-satin-deep) 45%, transparent); }
.bs-cover-text { position: relative; z-index: 2; align-self: end; width: calc(100% - 36px); margin: 0 18px 22px; padding: 22px 18px 20px; text-align: center; border-radius: 34px; background: radial-gradient(120% 120% at 50% 15%, var(--bs-card), var(--bs-pearl)); box-shadow: 0 0 0 1px var(--bs-line), 0 0 0 6px var(--bs-card), 0 0 0 7px var(--bs-pearl-shade), 0 26px 40px -22px color-mix(in oklab, var(--bs-satin-deep) 60%, transparent); transition: opacity .4s; }
.bs-cover.is-gliding .bs-bow-btn svg g, .bs-cover.is-gliding .bs-ribbon { transition: transform .55s var(--bs-ease), opacity .55s; }
.bs-cover-from { margin: 0; font: 700 15px/1.3 var(--bs-text); color: var(--bs-soft); }
.bs-cover-names { margin: 6px 0 4px; font: 400 clamp(56px, 17vw, 76px)/1 var(--bs-script); color: var(--bs-ink); text-wrap: balance; }
.bs-cover-when { margin: 0; font: 500 italic 20px/1.3 var(--bs-display); color: var(--bs-ink); }
.bs-cover-when::first-letter { text-transform: uppercase; }
.bs-bow-wrap { position: relative; z-index: 3; justify-self: stretch; display: grid; place-items: center; }
.bs-bow-wrap::before { content: ''; position: absolute; width: 150px; height: 150px; border-radius: 50%; background: radial-gradient(circle, color-mix(in oklab, var(--bs-card) 85%, transparent), transparent 68%); animation: bs-glow 2.6s ease-in-out infinite; pointer-events: none; }
.bs-cover.is-pulling .bs-bow-wrap::before, .bs-cover.is-opening .bs-bow-wrap::before { animation: none; opacity: 0; }
@keyframes bs-glow { 0%, 100% { transform: scale(.85); opacity: .55 } 50% { transform: scale(1.15); opacity: 1 } }
.bs-bow-btn { position: relative; border: 0; padding: 0; background: none; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; border-radius: 40%; filter: drop-shadow(0 14px 18px color-mix(in oklab, var(--bs-satin-deep) 35%, transparent)); }
.bs-bow-btn:active { cursor: grabbing; }
.bs-bow-idle { display: block; animation: bs-wiggle 3.2s ease-in-out infinite; transform-origin: 50% 40%; }
.bs-cover.is-pulling .bs-bow-idle, .bs-cover.is-opening .bs-bow-idle { animation: none; }
@keyframes bs-wiggle { 0%, 62%, 100% { transform: rotate(0) } 70% { transform: rotate(-5deg) scale(1.03) } 78% { transform: rotate(4deg) scale(1.03) } 86% { transform: rotate(-2deg) } }
.bs-cover-foot { position: relative; z-index: 2; align-self: start; display: grid; justify-items: center; gap: 12px; padding: 22px 16px 26px; transition: opacity .4s; }
.bs-hint { margin: 0; padding: 9px 18px; border-radius: 999px; background: var(--bs-ink); color: var(--bs-card); font: 800 15px var(--bs-text); box-shadow: 0 12px 24px -14px var(--bs-ink); }
.bs-proof { display: flex; align-items: center; gap: 10px; margin: 0; padding: 8px 16px 8px 8px; border-radius: 999px; background: color-mix(in oklab, var(--bs-card) 92%, transparent); color: var(--bs-ink); font: 400 14px/1.25 var(--bs-text); text-align: left; box-shadow: 0 0 0 1px var(--bs-line), 0 10px 24px -16px var(--bs-satin-deep); }
.bs-proof-text { display: grid; justify-items: start; gap: 2px; }
.bs-proof b { font-weight: 800; }
.bs-proof .bs-live { padding: 0; background: none; font-size: 11px; }
.bs-skip { min-height: 40px; border: 0; border-radius: 999px; background: transparent; color: var(--bs-ink); font-size: 14px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; padding: 6px 14px; }

/* Hero */
.bs-hero { position: relative; min-height: min(640px, var(--bs-screen)); display: grid; align-content: center; justify-items: center; text-align: center; padding: 28px 24px 34px; overflow: hidden; }
.bs-hero-sky { position: absolute; inset: 0; width: 100%; height: 100%; }
.bs-hero-balloon { position: relative; margin-bottom: 4px; animation: bs-float 7s ease-in-out infinite; }
.bs-hero-copy { position: relative; display: grid; justify-items: center; }
.bs-names { margin: 0; font: 400 clamp(54px, 16vw, 72px)/1 var(--bs-script); color: var(--bs-ink); }
.bs-names.small { font-size: 34px; }
.bs-h1 { margin: 6px 0 12px; font: 500 32px/1.1 var(--bs-display); letter-spacing: .01em; color: var(--bs-ink); }
.bs-lead { margin: 0 auto 20px; max-width: 32ch; font: 500 italic 19px/1.45 var(--bs-display); color: var(--bs-ink); }
.bs-hero-cta { display: inline-flex; align-items: center; gap: 10px; min-height: 52px; margin-bottom: 14px; padding: 0 26px; border: 0; border-radius: 999px; background: var(--bs-accent); color: var(--bs-on-accent); font: 800 17px var(--bs-text); cursor: pointer; box-shadow: 0 16px 30px -14px var(--bs-satin-deep); animation: bs-nudge 3s ease-in-out infinite; }
@keyframes bs-nudge { 0%, 70%, 100% { transform: translateY(0) } 80% { transform: translateY(-4px) } 90% { transform: translateY(0) } }

/* Details: scannable in five seconds */
.bs-details { display: grid; gap: 12px; padding: 8px 20px 28px; }
.bs-when-card { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: center; padding: 16px; border-radius: 22px; background: var(--bs-wash); box-shadow: inset 0 0 0 1px var(--bs-line); }
.bs-date-tile { display: grid; justify-items: center; width: 78px; padding: 6px 0 8px; border-radius: 16px; background: var(--bs-card); box-shadow: 0 0 0 1px var(--bs-line), 0 10px 20px -14px var(--bs-satin-deep); }
.bs-date-tile small { width: 100%; text-align: center; padding-bottom: 2px; border-bottom: 1px solid var(--bs-line); color: var(--bs-accent); font: 800 13px var(--bs-text); text-transform: capitalize; }
.bs-date-tile b { font: 600 44px/1.05 var(--bs-display); color: var(--bs-ink); }
.bs-when-day { margin: 0; font: 600 22px/1.15 var(--bs-display); color: var(--bs-ink); }
.bs-when-card p { margin: 0; }
.bs-sub { display: flex; align-items: center; gap: 6px; color: var(--bs-soft); font-size: 15px; }
.bs-count { margin-top: 4px !important; font: 700 14px var(--bs-text); color: var(--bs-accent); }
.bs-cap::first-letter { text-transform: uppercase; }
.bs-where { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; margin-top: 8px; padding: 14px 16px; border-radius: 22px; background: var(--bs-wash); box-shadow: inset 0 0 0 1px var(--bs-line); }
.bs-where h3 { margin: 0; font: 600 22px/1.15 var(--bs-display); }
.bs-where p { margin: 2px 0 0; }
.bs-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--bs-card); color: var(--bs-accent); box-shadow: 0 0 0 1px var(--bs-line); }
.bs-notes { display: grid; gap: 4px; margin: 10px 0 0; padding: 0; list-style: none; }
.bs-notes li { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: start; padding: 12px 2px; border-top: 1px solid var(--bs-line); }
.bs-notes h3 { margin: 0; font: 600 20px/1.2 var(--bs-display); }
.bs-notes p { margin: 2px 0 0; font-size: 16px; color: var(--bs-soft); }
.bs-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.bs-actions.center { justify-content: center; margin-top: 4px; }
.bs-link { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 16px; border: 1px solid var(--bs-satin); border-radius: 999px; background: var(--bs-card); color: var(--bs-ink); font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; }
.bs-link svg { color: var(--bs-accent); }
.bs-link:hover { background: var(--bs-wash); }

/* Game and reply */
.bs-section { padding: 28px 22px; border-top: 1px solid var(--bs-line); }
.bs-game { background: linear-gradient(180deg, var(--bs-wash), var(--bs-card) 40%); }
.bs-h2 { margin: 0 0 4px; text-align: center; font: 600 30px/1.1 var(--bs-display); color: var(--bs-ink); }
.bs-line { margin: 0 auto 18px; max-width: 34ch; text-align: center; color: var(--bs-soft); font-size: 16px; }
.bs-q { margin: 0 0 22px; padding: 16px; border-radius: 18px; background: var(--bs-card); box-shadow: 0 0 0 1px var(--bs-line); }
.bs-label { display: block; margin-bottom: 10px; font: 600 20px var(--bs-display); color: var(--bs-ink); }
.bs-answer { margin: 8px 0 0; text-align: center; font-weight: 800; color: var(--bs-ink); }
.bs-answer::first-letter { text-transform: uppercase; }
.bs-answer.big { margin: 0; font: 600 34px var(--bs-display); }
.bs-strip { display: flex; gap: 6px; overflow-x: auto; scroll-snap-type: x proximity; padding: 4px 2px 10px; scrollbar-width: thin; }
.bs-strip button { flex: 0 0 48px; scroll-snap-align: center; display: grid; justify-items: center; gap: 0; padding: 6px 0 5px; border: 1px solid var(--bs-line); border-radius: 14px; background: var(--bs-card); color: var(--bs-ink); cursor: pointer; position: relative; }
.bs-strip small { font-size: 11px; color: var(--bs-soft); text-transform: capitalize; }
.bs-strip b { font: 600 20px/1.2 var(--bs-display); }
.bs-strip em { position: absolute; bottom: -9px; padding: 0 5px; border-radius: 999px; background: var(--bs-gold); color: var(--bs-ink); font: 800 9px/1.5 var(--bs-text); font-style: normal; }
.bs-strip button.is-due { border-color: var(--bs-gold); }
.bs-strip button[aria-checked='true'] { background: var(--bs-accent); border-color: var(--bs-accent); color: var(--bs-on-accent); }
.bs-strip button[aria-checked='true'] small { color: var(--bs-on-accent); }
.bs-weigh { display: flex; align-items: center; justify-content: center; gap: 14px; }
.bs-range { width: 100%; margin: 10px 0 0; accent-color: var(--bs-accent); height: 28px; }
.bs-range-ends { display: flex; justify-content: space-between; font-size: 12px; color: var(--bs-soft); }
.bs-ruler { position: relative; height: 26px; border-radius: 6px; background: repeating-linear-gradient(90deg, var(--bs-soft) 0 1px, transparent 1px 7.14%), var(--bs-hue-butter); background-size: 100% 40%, 100% 100%; background-repeat: no-repeat; opacity: .9; overflow: hidden; }
.bs-ruler i { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in oklab, var(--bs-satin) 70%, transparent); border-right: 3px solid var(--bs-accent); transition: width .2s; }
.bs-hair, .bs-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.bs-hair button { display: grid; justify-items: center; gap: 4px; padding: 10px 4px; border: 1px solid var(--bs-line); border-radius: 16px; background: var(--bs-card); color: var(--bs-ink); font-size: 14px; font-weight: 700; cursor: pointer; }
.bs-hair button[aria-checked='true'], .bs-choice button[aria-checked='true'], .bs-sizes button[aria-checked='true'] { border-color: var(--bs-accent); background: color-mix(in oklab, var(--bs-satin) 28%, var(--bs-card)); box-shadow: 0 0 0 1.5px var(--bs-accent); }
.bs-hues { display: flex; gap: 10px; justify-content: center; }
.bs-hues button { display: grid; place-items: center; width: 48px; height: 62px; border: 1px solid var(--bs-line); border-radius: 16px; background: var(--bs-card); cursor: pointer; padding: 0; }
.bs-hues button[aria-checked='true'] { border-color: var(--bs-accent); box-shadow: 0 0 0 1.5px var(--bs-accent); }
.bs-reply { margin-top: 30px; }
.bs-form { display: grid; gap: 18px; }
.bs-field { display: grid; gap: 6px; }
.bs-field > label, .bs-field > span { font-weight: 700; font-size: 16px; }
.bs-field small, .bs-field-line { color: var(--bs-soft); font-size: 13px; font-weight: 400; }
.bs-input { width: 100%; padding: 12px 14px; border: 1px solid var(--bs-line); border-radius: 14px; background: var(--bs-card); color: var(--bs-ink); font-size: 16px; }
.bs-input:focus { outline: 2px solid var(--bs-accent); outline-offset: 0; }
textarea.bs-input { min-height: 90px; resize: vertical; }
.bs-choice button, .bs-sizes button { min-height: 48px; padding: 11px 6px; border: 1px solid var(--bs-line); border-radius: 14px; background: var(--bs-card); color: var(--bs-ink); font-size: 15px; font-weight: 700; cursor: pointer; }
.bs-sizes { display: flex; flex-wrap: wrap; gap: 8px; }
.bs-sizes button { flex: 1 0 auto; min-width: 62px; }
.bs-counter { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 14px; background: var(--bs-wash); font-weight: 700; }
.bs-counter div { display: flex; align-items: center; gap: 12px; }
.bs-counter button { width: 38px; height: 38px; border: 1px solid var(--bs-satin); border-radius: 50%; background: var(--bs-card); color: var(--bs-ink); font-size: 20px; cursor: pointer; }
.bs-counter button:disabled { opacity: .4; cursor: default; }
.bs-counter output { min-width: 22px; text-align: center; font: 600 24px var(--bs-display); }
.bs-choice button { display: grid; justify-items: center; gap: 2px; min-height: 72px; font-size: 14px; }
.bs-choice i { font-style: normal; font: 600 22px/1 var(--bs-display); color: var(--bs-accent); }
.bs-input[aria-invalid='true'] { border-color: hsl(var(--destructive)); }
.bs-send { position: sticky; bottom: 12px; z-index: 5; display: grid; }
.bs-primary { min-height: 54px; padding: 15px; border: 0; border-radius: 999px; background: var(--bs-accent); color: var(--bs-on-accent); font-size: 17px; font-weight: 800; cursor: pointer; box-shadow: 0 14px 30px -16px var(--bs-satin-deep); }
.bs-primary:disabled { opacity: .7; }
.bs-text-btn { border: 0; background: none; color: var(--bs-soft); text-decoration: underline; cursor: pointer; font-size: 15px; }
.bs-error { margin: 0; padding: 10px 14px; border-radius: 12px; background: color-mix(in oklab, hsl(var(--destructive)) 12%, var(--bs-card)); color: color-mix(in oklab, hsl(var(--destructive)) 75%, var(--bs-ink)); font-weight: 700; font-size: 15px; }
.bs-note { margin: 0 0 12px; text-align: center; color: var(--bs-soft); font-size: 14px; }
.bs-note.center { margin-top: 10px; }
.bs-done { position: relative; display: grid; justify-items: center; text-align: center; }
.bs-done-balloon.is-launched { animation: bs-launch 1.2s var(--bs-ease), bs-float 5s 1.2s ease-in-out infinite; }
@keyframes bs-launch { from { transform: translateY(60px) scale(.6) } to { transform: none } }
.bs-stamp { margin: 2px 0 10px; padding: 4px 14px; border: 2px solid var(--bs-accent); border-radius: 999px; color: var(--bs-accent); font: 800 13px var(--bs-text); letter-spacing: .04em; transform: rotate(-4deg); animation: bs-stamp .6s .3s var(--bs-ease) backwards; }
@keyframes bs-stamp { from { transform: rotate(-4deg) scale(1.8) } to { transform: rotate(-4deg) scale(1) } }
.bs-made-slot { width: 100%; margin-top: 26px; }
.bs-done-balloon { animation: bs-float 5s ease-in-out infinite; margin-bottom: 4px; }
.bs-summary { width: 100%; margin: 4px 0 16px; padding: 4px 16px; border-radius: 18px; background: var(--bs-card); box-shadow: 0 0 0 1px var(--bs-line); text-align: left; }
.bs-summary div { display: grid; grid-template-columns: 92px 1fr; gap: 10px; padding: 10px 0; border-top: 1px solid var(--bs-line); }
.bs-summary div:first-child { border-top: 0; }
.bs-summary dt { color: var(--bs-soft); font-size: 14px; }
.bs-summary dd { margin: 0; font-size: 15px; font-weight: 600; }

/* The guessing sky */
.bs-who { padding-left: 14px; padding-right: 14px; }
.bs-sky-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 10px; }
.bs-sky-head .bs-h2 { margin: 0; }
.bs-stats { display: flex; justify-content: center; gap: 28px; margin-top: 14px; text-align: center; }
.bs-stats b { display: block; font: 600 30px/1 var(--bs-display); color: var(--bs-accent); }
.bs-stats span { font-size: 14px; color: var(--bs-soft); }
.bs-born { margin: 0 0 26px; padding: 22px 18px; border-radius: 22px; text-align: center; background: radial-gradient(100% 80% at 50% 0%, color-mix(in oklab, var(--bs-gold) 40%, var(--bs-card)), var(--bs-card)); box-shadow: 0 0 0 1px var(--bs-gold); }
.bs-podium { margin: 0; padding: 0; list-style: none; counter-reset: p; display: grid; gap: 6px; text-align: left; }
.bs-podium li { counter-increment: p; display: grid; grid-template-columns: 26px 1fr; column-gap: 8px; padding: 8px 12px; border-radius: 14px; background: var(--bs-card); }
.bs-podium li::before { content: counter(p); grid-row: span 2; align-self: center; font: 600 24px var(--bs-display); color: var(--bs-accent); }
.bs-podium span { font-size: 13px; color: var(--bs-soft); }

.bs-foot { display: grid; justify-items: center; gap: 14px; padding: 30px 20px 40px; text-align: center; border-top: 1px solid var(--bs-line); }
.bs-foot p { margin: 0; }
.bs-foot a { color: var(--bs-ink); font-weight: 700; }
.bs-unlock { min-height: 40px; border: 0; background: none; color: var(--bs-soft); font-size: 13px; text-decoration: underline; cursor: pointer; }
.bs-float { position: fixed; left: 50%; bottom: 16px; z-index: 39; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border: 0; border-radius: 999px; background: var(--bs-accent); color: var(--bs-on-accent); font-weight: 800; font-size: 16px; cursor: pointer; box-shadow: 0 16px 30px -14px var(--bs-satin-deep); }
@media (max-width: 560px) { .bs-float { left: 16px; transform: none; } }
@media (max-width: 480px) { .bs-inv { --bs-screen: 100svh; padding: 0 0 60px; } .bs-card { border-radius: 0; box-shadow: none; } .bs-sound { bottom: 16px; } .bs-cover-names { font-size: clamp(52px, 16vw, 68px); } }
`
