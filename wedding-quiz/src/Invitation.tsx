import * as React from 'react'
import { edit } from 'kunobi'
import type { WeddingQuizAnswersStore } from '../types/wedding-quiz-answers.store'
import { ART_CSS, Confetti, Couple } from './art'
import { QUIZ_CSS, Quiz } from './Quiz'
import { MENUS, STORE, cap, calendarFile, copyText, dateTiles, daysUntil, directions, firstName, freshIds, googleCalendar, leaderboard, longDate, replies, shortDate, time, liveText, useAnswers, useAnswersStatus, useArmed, useBlips, useLiveFeed, useNow, useReducedMotion, whatsapp } from './party'
import type { LiveEvent, Menu, Party, Quiz as QuizData, Reply, Rsvp } from './party'

/*
 * The invitation guests open from a web link: a "Save the date" that assembles itself (names,
 * date tiles, the couple, confetti), then the day's details, the couple quiz with its live
 * leaderboard, and the reply. Each guest's reply and quiz score are their own row of the
 * `wedding-quiz-answers` store; of the others, guests only ever see first names and scores.
 */

type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  plus: number
  plusName: string
  menu: Menu | ''
  plusMenu: Menu | ''
  allergy: string
  message: string
}

const EMPTY: Form = { name: '', rsvp: '', plus: 0, plusName: '', menu: '', plusMenu: '', allergy: '', message: '' }
const fromReply = (r: Reply): Form => ({ name: r.name, rsvp: r.rsvp ?? '', plus: r.plus, plusName: r.plusName, menu: r.menu ?? '', plusMenu: r.plusMenu ?? '', allergy: r.allergy, message: r.message })

/** Who is in, live: stacked initials, how many said yes and the latest news (or who leads the quiz). */
function LiveProof({ w, people, count, leader, latest, fresh }: { w: W; people: Reply[]; count: number; leader?: Reply; latest?: LiveEvent; fresh: Set<string> }) {
  const shown = people.slice(-5).reverse()
  const line = latest ? liveText(w, latest) : leader ? w.proofLeader({ name: leader.first, score: (leader.score ?? 0).toLocaleString() }) : w.proofFirst
  return (
    <div className="lp">
      {shown.length > 0 && (
        <span className="lp-faces" aria-hidden="true">
          {shown.map((r, k) => <span key={r.id} className={`c${k} ${fresh.has(r.id) ? 'is-fresh' : ''}`}>{r.first.charAt(0)}</span>)}
        </span>
      )}
      <span className="lp-text">
        <b><i className="lp-dot" aria-hidden="true" />{count > 0 ? w.proofCount({ count }) : w.live}</b>
        <small key={latest?.key ?? 'base'} className={latest ? 'is-new' : ''}>{line}</small>
      </span>
    </div>
  )
}

/** A sticker that drops in when another guest joins, plays or replies while the page is open. */
function LiveToast({ w, events }: { w: W; events: LiveEvent[] }) {
  const latest = events[0]
  const [shown, setShown] = React.useState('')
  React.useEffect(() => {
    if (!latest) return
    setShown(latest.key)
    const id = setTimeout(() => setShown((k) => (k === latest.key ? '' : k)), 5200)
    return () => clearTimeout(id)
  }, [latest?.key])
  return (
    <div className="lt-slot" role="status" aria-live="polite">
      {latest && shown === latest.key && (
        <div className="lt" key={latest.key}>
          <span className="lt-face">{latest.first.charAt(0)}</span>
          <span>{liveText(w, latest)}</span>
          <small>{w.justNow}</small>
        </div>
      )}
    </div>
  )
}

/** The sign-off sticker: who made this invitation, and a way to make one. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="mw">
      <p>{w.madeWith}</p>
      <a className="mw-btn" href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** The opener: the save-the-date assembles itself, then "Play to RSVP". */
function SaveTheDate({ party, w, when, onPlay, onSkip, armed, live, proof }: { party: Party; w: W; when: string; onPlay: () => void; onSkip: () => void; armed: boolean; live: boolean; proof: React.ReactNode }) {
  const tiles = dateTiles(party.start, party.timeZone)
  const letters = (word: string, from: number) =>
    Array.from(word).map((ch, k) => (
      <span key={k} className="st-letter" style={{ '--d': `${(from + k) * 70}ms` } as React.CSSProperties}>{ch}</span>
    ))
  return (
    <div className={`st ${armed ? 'is-play' : ''}`}>
      <div className="st-blocks" aria-hidden="true">
        <i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" />
      </div>
      <Confetti on={armed} count={40} seed={3} />
      <div className="st-inner">
        <div className="st-text">
          <p className="st-tag">{w.saveTheDate}</p>
          <h1 className="st-names" aria-label={`${party.partnerA} & ${party.partnerB}`}>
            <span className="st-word a" aria-hidden="true">{letters(party.partnerA, 0)}</span>
            <span className="st-amp" aria-hidden="true">&amp;</span>
            <span className="st-word b" aria-hidden="true">{letters(party.partnerB, party.partnerA.length + 1)}</span>
          </h1>
          <p className="st-sub">{w.gettingMarried}</p>
          <div className="st-tiles" role="img" aria-label={when}>
            {tiles.map((t, k) => <span key={k} className={`st-tile t${k}`} style={{ '--d': `${900 + k * 160}ms` } as React.CSSProperties}>{t}</span>)}
          </div>
        </div>
        <Couple mood="wave" live={live} className="st-couple" />
        <div className="st-actions">
          <button type="button" className="st-play" onClick={onPlay}>{w.play}</button>
          <button type="button" className="st-skip" onClick={onSkip}>{w.skip}</button>
        </div>
        {proof && <div className="st-proof">{proof}</div>}
      </div>
    </div>
  )
}

export function Invitation({ party, quiz, w, locale, onUnlock, guest }: { party: Party; quiz: QuizData; w: W; locale: string; onUnlock?: () => void; guest: boolean }) {
  const data = useAnswers()
  const status = useAnswersStatus()
  const reduced = useReducedMotion()
  const armed = useArmed(reduced)
  const [sound, setSound] = React.useState(false)
  const blip = useBlips(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>('cover')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [rsvpInView, setRsvpInView] = React.useState(false)
  // The guest's own reply, shown the moment they send it, before the store confirms it.
  const [optimistic, setOptimistic] = React.useState<Reply | null>(null)
  const [cheer, setCheer] = React.useState(0)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const quizRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const stored = actorId ? all.find((r) => r.id === actorId) : undefined
  const mine = optimistic ?? stored
  const events = useLiveFeed(all, open && !!data, actorId)
  const fresh = freshIds(events, Date.now())
  const replied = !!mine?.rsvp
  const showForm = !replied || editing
  const board = React.useMemo(() => leaderboard(all), [all])
  const names = { a: party.partnerA, b: party.partnerB }

  // The floating button repeats the hero's, so it waits until the hero has scrolled away.
  const heroRef = React.useRef<HTMLElement>(null)
  const [heroInView, setHeroInView] = React.useState(true)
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

  React.useEffect(() => {
    const el = rsvpRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setRsvpInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const hours = w.fromTo({ start: time(party.start, locale, tz), end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(party.start, now)
  const calTitle = w.calendarTitle(names)
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const coming = status.totals?.coming
  const plusOnes = status.totals?.plusOnes
  const recent = events[0] && now - events[0].at < 120000 ? events[0] : undefined
  const proof = open && data ? <LiveProof w={w} people={all} count={coming ?? 0} leader={board[0]} latest={recent} fresh={fresh} /> : null

  const toSection = (el: HTMLElement | null) => setTimeout(() => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 40)
  const openTo = (el: () => HTMLElement | null) => {
    setStage('open')
    blip('tap')
    setTimeout(() => (el() ? toSection(el()) : rootRef.current?.scrollIntoView({ block: 'start' })), 30)
  }

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    const going = form.rsvp !== 'no'
    if (going && !form.menu) return setError(w.errMenu)
    if (going && form.plus && !form.plusName.trim()) return setError(w.errPlusName)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const plus = going ? form.plus : 0
    const reply = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as Rsvp,
      plus,
      plusName: plus ? form.plusName.trim() : '',
      menu: going ? (form.menu as Menu) : null,
      plusMenu: plus && form.plusMenu ? (form.plusMenu as Menu) : null,
      allergy: going ? form.allergy.trim() : '',
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    // Show the thank-you at once, with confetti; go back to the form if the store refuses it.
    setOptimistic({ id, score: null, correct: null, answers: {}, playedAt: '', ...stored, ...reply })
    setEditing(false)
    if (reply.rsvp !== 'no') setCheer((n) => n + 1)
    blip('fanfare')
    toSection(rsvpRef.current)
    const result = (await edit(STORE, (draft: WeddingQuizAnswersStore) => {
      const prev = draft.guests[id] ?? ({} as WeddingQuizAnswersStore['guests'][string])
      draft.guests[id] = { ...prev, ...reply }
    })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    setOptimistic(null)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setEditing(true)
      setCheer(0)
      return setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromReply(mine))
    setEditing(true)
    setCheer(0)
  }

  // A guest who played the quiz first already has a row with their name: start the form from it.
  React.useEffect(() => {
    if (mine?.name && !form.name && !replied) setForm((f) => ({ ...f, name: mine.name }))
  }, [mine?.name])

  const menuName = (m: Menu | null) => (m ? w.menus[m] : '—')
  const summary: [string, string][] = mine?.rsvp
    ? ([
        [w.sumReply, w.rsvp[mine.rsvp]],
        mine.rsvp !== 'no' ? [w.sumMenu, menuName(mine.menu)] : null,
        mine.rsvp !== 'no' && mine.plus ? [w.sumPlus, `${mine.plusName}${mine.plusMenu ? ` (${menuName(mine.plusMenu)})` : ''}`] : null,
        mine.rsvp !== 'no' && mine.allergy ? [w.sumAllergy, mine.allergy] : null,
      ].filter(Boolean) as [string, string][])
    : []

  const MenuPick = ({ value, onPick, label, id }: { value: Menu | ''; onPick: (m: Menu) => void; label: string; id: string }) => (
    <div className="iv-field">
      <span id={id}>{label}</span>
      <div className="iv-seg" role="radiogroup" aria-labelledby={id}>
        {MENUS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={value === m} onClick={() => onPick(m)}>{w.menus[m]}</button>
        ))}
      </div>
    </div>
  )

  return (
    <div className={`wq iv ${armed ? 'is-armed' : ''}`} ref={rootRef}>
      <style>{ART_CSS + QUIZ_CSS + CSS}</style>
      <LiveToast w={w} events={events} />
      <button type="button" className={`iv-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>

      {stage === 'cover' ? (
        <SaveTheDate party={party} w={w} when={when} armed={armed} live={!reduced} proof={proof} onPlay={() => openTo(() => quizRef.current)} onSkip={() => openTo(() => null)} />
      ) : (
        <>
          <header className="iv-hero" ref={heroRef}>
            <div className="iv-hero-text">
              <p className="iv-tag">{w.saveTheDate}</p>
              <h1 className="iv-names">{party.partnerA} <span>&amp;</span> {party.partnerB}</h1>
              <p className="iv-married">{w.gettingMarried}</p>
              <p className="iv-welcome">{party.welcome}</p>
              <div className="iv-hero-meta">
                <span>{cap(when)}</span>
                <span>{time(party.start, locale, tz)}, {party.venue}</span>
              </div>
              <div className="iv-hero-cta">
                <button type="button" className="iv-btn pink" onClick={() => toSection(quizRef.current)}>{w.playQuiz}</button>
                <button type="button" className="iv-btn white" onClick={() => toSection(rsvpRef.current)}>{replied ? w.seeReply : w.replyNow}</button>
              </div>
              {proof && <div className="iv-hero-proof">{proof}</div>}
            </div>
            <div className="iv-hero-art">
              <div className="iv-count">
                {days > 0 ? (<><b>{days}</b><span>{w.daysToGo({ count: days })}</span></>) : <span className="iv-count-today">{days === 0 ? w.today : w.thanksAfter}</span>}
              </div>
              <Couple mood="wave" live={!reduced} className="iv-hero-couple" title={w.coupleArt(names)} />
            </div>
          </header>

          <section className="iv-details" aria-labelledby="iv-details-title">
            <h2 id="iv-details-title" className="iv-h2">{w.detailsTitle}</h2>
            <div className="iv-grid">
              <article className="iv-block pink">
                <h3>{w.when}</h3>
                <p className="iv-big">{cap(when)}</p>
                <p>{hours}</p>
                <div className="iv-actions">
                  <a className="iv-chip" href={calendarFile(party, calTitle, party.welcome)} download={`${party.partnerA}-${party.partnerB}-wedding.ics`.toLowerCase().normalize('NFD').replace(/[^a-z0-9.-]+/g, '-')}>{w.addCalendar}</a>
                  <a className="iv-chip" href={googleCalendar(party, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                </div>
              </article>
              <article className="iv-block mint">
                <h3>{w.where}</h3>
                <p className="iv-big">{party.venue}</p>
                <p>{party.address}</p>
                <div className="iv-actions">
                  <a className="iv-chip" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
                  <button type="button" className="iv-chip" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
                </div>
              </article>
              <article className="iv-block orange">
                <h3>{w.dressTitle}</h3>
                <p className="iv-big">{party.dressCode}</p>
                <p>{party.dressText}</p>
                <div className="iv-swatches" aria-hidden="true"><i /><i /><i /><i /><i /></div>
              </article>
              {party.details.length > 0 && (
                <article className="iv-block plain iv-good">
                  <h3>{w.goodToKnow}</h3>
                  <dl>
                    {party.details.map((d) => (
                      <div key={d.id}><dt>{d.title}</dt><dd>{d.text}</dd></div>
                    ))}
                  </dl>
                </article>
              )}
            </div>
          </section>

          <section className="iv-quiz" ref={quizRef} aria-label={w.quiz.title(names)}>
            <Quiz quiz={quiz} w={w.quiz} names={names} mine={mine} board={board} status={status} reduced={reduced} blip={blip} replied={replied} fresh={fresh} onRsvp={() => toSection(rsvpRef.current)} />
          </section>

          <section className="iv-rsvp" ref={rsvpRef} aria-labelledby="iv-rsvp-title">
            <div className="iv-rsvp-card">
              {showForm ? (
                <>
                  <h2 id="iv-rsvp-title" className="iv-h2">{w.rsvpTitle}</h2>
                  <p className="iv-line">{w.rsvpLine({ date: rsvpDate })}</p>
                  {status.status === 'opening' && <p className="iv-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="iv-note">{w.readOnly}</p>}
                  <form className="iv-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <div className="iv-field">
                      <label htmlFor="iv-name">{w.yourName}</label>
                      <input id="iv-name" className="iv-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>
                    <div className="iv-field">
                      <span id="iv-coming">{w.coming}</span>
                      <div className="iv-choice" role="radiogroup" aria-labelledby="iv-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" className={`is-${r}`} aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>{w.rsvp[r]}</button>
                        ))}
                      </div>
                    </div>
                    {(form.rsvp === 'yes' || form.rsvp === 'maybe') && (
                      <>
                        <MenuPick id="iv-menu" label={w.menu} value={form.menu} onPick={(m) => set('menu', m)} />
                        <div className="iv-field">
                          <span id="iv-plus">{w.plusQ}</span>
                          <div className="iv-seg" role="radiogroup" aria-labelledby="iv-plus">
                            <button type="button" role="radio" aria-checked={form.plus === 0} onClick={() => set('plus', 0)}>{w.plusNo}</button>
                            <button type="button" role="radio" aria-checked={form.plus === 1} onClick={() => set('plus', 1)}>{w.plusYes}</button>
                          </div>
                        </div>
                        {form.plus === 1 && (
                          <div className="iv-plus-box">
                            <div className="iv-field">
                              <label htmlFor="iv-plus-name">{w.plusName}</label>
                              <input id="iv-plus-name" className="iv-input" value={form.plusName} onChange={(e) => set('plusName', e.target.value)} placeholder={w.plusNamePlaceholder} />
                            </div>
                            <MenuPick id="iv-plus-menu" label={form.plusName.trim() ? w.plusMenu({ name: firstName(form.plusName) }) : w.plusMenuFallback} value={form.plusMenu} onPick={(m) => set('plusMenu', m)} />
                          </div>
                        )}
                        <div className="iv-field">
                          <label htmlFor="iv-allergy">{w.allergy} <small>({w.optional})</small></label>
                          <input id="iv-allergy" className="iv-input" value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPlaceholder} />
                        </div>
                      </>
                    )}
                    <div className="iv-field">
                      <label htmlFor="iv-msg">{w.message(names)} <small>({w.optional})</small></label>
                      <textarea id="iv-msg" className="iv-input" value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                      <small>{w.messageNote}</small>
                    </div>
                    {error && <p className="iv-error" role="alert">{error}</p>}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="iv-btn pink wide" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                    {editing && <button type="button" className="iv-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                  </form>
                </>
              ) : (
                mine?.rsvp && (
                  <div className={`iv-done ${cheer ? 'is-new' : ''}`}>
                    {cheer > 0 && <Confetti key={cheer} on={armed} count={48} seed={cheer + 4} />}
                    <span className={`iv-stamp is-${mine.rsvp}`} aria-hidden="true">{w.rsvp[mine.rsvp]}</span>
                    <Couple mood={mine.rsvp === 'no' ? 'oops' : 'cheer'} live={!reduced} className="iv-done-couple" />
                    <h2 id="iv-rsvp-title" className="iv-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="iv-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${time(party.start, locale, tz)}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine}</p>
                    <dl className="iv-summary">
                      {summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                    </dl>
                    <div className="iv-actions center">
                      {mine.score === null && <button type="button" className="iv-btn pink" onClick={() => toSection(quizRef.current)}>{w.playQuiz}</button>}
                      <button type="button" className="iv-btn white" onClick={startEdit}>{w.change}</button>
                    </div>
                    {guest && <MadeWith w={w} />}
                  </div>
                )
              )}
            </div>
            {typeof coming === 'number' && coming > 0 && <p className="iv-crowd">{w.crowd({ count: coming + (plusOnes ?? 0) })}</p>}
          </section>

          <footer className="iv-foot">
            <p className="iv-signed">{w.signed({ hosts: party.hosts })}</p>
            {party.whatsapp && <a href={whatsapp(w.questionText(names), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
            {onUnlock && <button type="button" className="iv-unlock" onClick={onUnlock}>{w.unlock}</button>}
            {guest && showForm && <MadeWith w={w} />}
          </footer>
        </>
      )}

      {stage === 'open' && !replied && !rsvpInView && !heroInView && (
        <button type="button" className="iv-float" onClick={() => toSection(rsvpRef.current)}>{w.float}</button>
      )}
    </div>
  )
}

const CSS = `
.iv { position: relative; min-height: 100vh; background: var(--wq-paper); color: var(--wq-plum); font-family: var(--wq-text); overflow-x: clip; }
.iv *, .iv *::before, .iv *::after { box-sizing: border-box; }
.iv-sound { position: absolute; top: 12px; right: 12px; z-index: 30; display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; border: 3px solid var(--wq-plum); background: var(--wq-white); color: var(--wq-plum); font: 700 13px var(--wq-text); cursor: pointer; }
.iv-sound.is-on { background: var(--wq-lemon); }
.iv button:focus-visible, .iv a:focus-visible, .iv input:focus-visible, .iv textarea:focus-visible { outline: 3px solid var(--wq-lemon); outline-offset: 3px; box-shadow: 0 0 0 6px var(--wq-plum); }

/* The save-the-date opener */
.st { position: relative; min-height: max(min(100vh, 960px), 640px); background: var(--wq-cobalt); color: var(--wq-white); overflow: hidden; display: grid; place-items: center; padding: 64px 20px 36px; }
.st-blocks i { position: absolute; display: block; }
.st-blocks .b1 { width: 340px; height: 340px; border-radius: 50%; background: var(--wq-pink); top: -150px; left: -130px; }
.st-blocks .b2 { width: 120%; height: 90px; background: var(--wq-lemon); bottom: 120px; left: -10%; transform: rotate(-8deg); }
.st-blocks .b3 { width: 220px; height: 220px; border-radius: 40px; background: var(--wq-mint); right: -80px; top: 18%; transform: rotate(18deg); }
.st-blocks .b4 { width: 160px; height: 160px; border-radius: 50%; background: var(--wq-orange); left: -60px; bottom: -40px; }
.st-inner { position: relative; z-index: 2; display: grid; grid-template-areas: 'text' 'couple' 'actions' 'proof'; justify-items: center; text-align: center; gap: 10px; max-width: 760px; }
.st-text { grid-area: text; display: grid; justify-items: center; gap: 10px; }
.st-proof { grid-area: proof; margin-top: 6px; }
@media (min-width: 900px) {
  .st { padding: 72px 56px 56px; }
  .st-inner { grid-template-areas: 'text couple' 'actions couple' 'proof couple'; grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr); justify-items: start; align-items: center; text-align: left; column-gap: 48px; row-gap: 18px; max-width: 1160px; width: 100%; }
  .st-text { justify-items: start; align-self: end; }
  .st-names { justify-items: start !important; }
  .st-actions { justify-items: start !important; grid-auto-flow: column; align-items: center; gap: 18px !important; }
  .st-proof { align-self: start; }
  .st-couple { grid-area: couple; justify-self: center; width: min(440px, 36vw, 62vh) !important; }
}
.st-tag { margin: 0; display: inline-block; background: var(--wq-lemon); color: var(--wq-plum); font: 400 18px var(--wq-display); padding: 8px 18px; border-radius: 999px; border: 3px solid var(--wq-plum); transform: rotate(-4deg); }
.st-names { margin: 6px 0 0; display: grid; justify-items: center; font: 400 clamp(60px, min(21vw, 15vh), 150px)/.86 var(--wq-display); letter-spacing: -.03em; text-shadow: 5px 5px 0 var(--wq-plum); }
.st-word { display: block; }
.st-word.b { color: var(--wq-lemon); }
.st-letter { display: inline-block; }
.st-amp { display: grid; place-items: center; font-size: .38em; width: 1.5em; height: 1.5em; line-height: 1; padding-top: .08em; margin: .08em 0 .12em; border-radius: 50%; background: var(--wq-pink); border: 4px solid var(--wq-plum); text-shadow: none; color: var(--wq-white); box-shadow: 4px 4px 0 var(--wq-plum); }
.st-sub { margin: 2px 0 4px; font: 700 clamp(18px, 4.6vw, 24px) var(--wq-text); }
.st-tiles { display: flex; gap: 10px; }
.st-tile { display: grid; place-items: center; width: 72px; height: 80px; border: 4px solid var(--wq-plum); border-radius: 16px; font: 400 40px var(--wq-display); color: var(--wq-plum); box-shadow: 5px 5px 0 var(--wq-plum); }
.st-tile.t0 { background: var(--wq-pink); color: var(--wq-white); }
.st-tile.t1 { background: var(--wq-white); }
.st-tile.t2 { background: var(--wq-mint); }
.st-couple { grid-area: couple; width: min(210px, 52vw, 21vh); height: auto; margin-top: 4px; }
.st-actions { grid-area: actions; display: grid; justify-items: center; gap: 6px; margin-top: 2px; }
.st-play { font: 400 clamp(20px, 5vw, 24px) var(--wq-display); min-height: 60px; padding: 16px 34px; border-radius: 999px; border: 4px solid var(--wq-plum); background: var(--wq-pink); color: var(--wq-white); box-shadow: 6px 6px 0 var(--wq-plum); cursor: pointer; animation: wq-wiggle 3.6s ease-in-out 2.6s infinite; }
.st-play:hover { animation-play-state: paused; }
.st-play:active { transform: translate(4px, 4px); box-shadow: 2px 2px 0 var(--wq-plum); }
.st-skip { min-height: 44px; background: none; border: 0; color: var(--wq-white); font: 700 16px var(--wq-text); text-decoration: underline; text-underline-offset: 4px; padding: 8px; cursor: pointer; }
.st.is-play .st-tag { animation: st-pop .5s cubic-bezier(.3,1.6,.5,1) both; }
.st.is-play .st-letter { animation: st-drop .7s cubic-bezier(.3,1.5,.5,1) var(--d) both; }
.st.is-play .st-amp { animation: st-spin .7s cubic-bezier(.3,1.6,.5,1) .5s both; }
.st.is-play .st-sub { animation: st-up .5s ease-out .8s both; }
.st.is-play .st-tile { animation: st-flip .6s cubic-bezier(.3,1.5,.5,1) var(--d) both; }
.st.is-play .st-couple { animation: st-rise .8s cubic-bezier(.3,1.4,.5,1) 1.4s both; }
.st.is-play .st-actions { animation: st-up .5s ease-out 1.9s both; }
.st.is-play .st-blocks .b1 { animation: st-slide-a 1s cubic-bezier(.2,.9,.3,1) both; }
.st.is-play .st-blocks .b2 { animation: st-slide-b 1s cubic-bezier(.2,.9,.3,1) .1s both; }
.st.is-play .st-blocks .b3 { animation: st-slide-c 1s cubic-bezier(.2,.9,.3,1) .2s both; }
.st.is-play .st-blocks .b4 { animation: st-pop 1s cubic-bezier(.3,1.6,.5,1) .3s both; }
/* Every keyframe moves from an offset to rest, by transform only: nothing waits invisible. */
@keyframes st-drop { 0% { transform: translateY(-120%) rotate(-12deg); } }
@keyframes st-pop { 0% { transform: scale(.3) rotate(-4deg); } }
@keyframes st-spin { 0% { transform: scale(.2) rotate(-200deg); } }
@keyframes st-up { 0% { transform: translateY(16px); } }
@keyframes st-flip { 0% { transform: perspective(300px) rotateX(80deg); } }
@keyframes st-rise { 0% { transform: translateY(60px) scale(.8); } }
@keyframes wq-wiggle { 0%, 84%, 100% { transform: rotate(0); } 88% { transform: rotate(-4deg) scale(1.04); } 92% { transform: rotate(3deg) scale(1.04); } 96% { transform: rotate(-2deg); } }
@keyframes wq-ring { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.8); opacity: 0; } }
@keyframes wq-drop-in { 0% { transform: translateY(-26px) rotate(-3deg); } }
@keyframes wq-slam { 0% { transform: rotate(-30deg) scale(2.2); } }

/* Live: who's in, a sticker toast */
.lp { display: inline-flex; align-items: center; gap: 12px; max-width: min(380px, 92vw); padding: 8px 18px 8px 10px; border: 3px solid var(--wq-plum); border-radius: 999px; background: var(--wq-white); color: var(--wq-plum); box-shadow: 4px 4px 0 var(--wq-plum); text-align: left; }
.lp-faces { display: flex; flex: none; }
.lp-faces span { width: 34px; height: 34px; display: grid; place-items: center; margin-left: -10px; border: 3px solid var(--wq-plum); border-radius: 50%; font: 400 15px var(--wq-display); color: var(--wq-plum); }
.lp-faces span:first-child { margin-left: 0; }
.lp-faces .c0 { background: var(--wq-pink); color: var(--wq-white); }
.lp-faces .c1 { background: var(--wq-lemon); }
.lp-faces .c2 { background: var(--wq-mint); }
.lp-faces .c3 { background: var(--wq-lilac); }
.lp-faces .c4 { background: var(--wq-orange); }
.lp-text { display: grid; min-width: 0; }
.lp-text b { display: flex; align-items: center; font: 800 15px var(--wq-text); }
.lp-text small { font: 600 13px var(--wq-text); opacity: .85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lp-dot { position: relative; flex: none; width: 9px; height: 9px; margin-right: 8px; border-radius: 50%; background: var(--wq-pink); }
.lp-dot::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid var(--wq-pink); animation: wq-ring 1.8s ease-out infinite; }
.wq.is-armed .lp-faces .is-fresh { animation: st-pop .6s cubic-bezier(.3,1.6,.5,1); }
.wq.is-armed .lp-text small.is-new { animation: st-up .4s ease-out; }
.iv-hero-proof { margin-top: 18px; }
.lt-slot { position: fixed; top: 14px; left: 0; right: 0; z-index: 60; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
@media (max-width: 560px) { .lt-slot { justify-content: flex-start; padding-right: 168px; } }
.lt { display: flex; align-items: center; gap: 10px; max-width: 100%; padding: 8px 16px 8px 8px; border: 3px solid var(--wq-plum); border-radius: 18px; background: var(--wq-lemon); color: var(--wq-plum); box-shadow: 5px 5px 0 var(--wq-plum); font: 700 15px var(--wq-text); transform: rotate(-1.5deg); }
.lt-face { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border: 3px solid var(--wq-plum); border-radius: 50%; background: var(--wq-pink); color: var(--wq-white); font: 400 15px var(--wq-display); }
.lt small { font-weight: 600; opacity: .75; white-space: nowrap; }
.wq.is-armed .lt { animation: wq-drop-in .6s cubic-bezier(.3,1.5,.5,1); }

/* Made with Kunobi: a sticker at the end, for guests */
.mw { display: grid; justify-items: center; gap: 10px; max-width: 360px; margin: 22px auto 0; padding: 16px 20px 18px; border: 3px solid var(--wq-plum); border-radius: 20px; background: var(--wq-lemon); color: var(--wq-plum); box-shadow: 5px 5px 0 var(--wq-plum); text-align: center; transform: rotate(-1.5deg); }
.mw p { margin: 0; font: 400 17px/1.2 var(--wq-display); }
.mw-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border: 3px solid var(--wq-plum); border-radius: 999px; background: var(--wq-pink); color: var(--wq-white) !important; font: 400 16px var(--wq-display); text-decoration: none; box-shadow: 3px 3px 0 var(--wq-plum); }
.mw-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--wq-plum); }
@keyframes st-slide-a { 0% { transform: translate(-200px, -200px); } }
@keyframes st-slide-b { 0% { transform: translateX(-110%) rotate(-8deg); } }
@keyframes st-slide-c { 0% { transform: translateX(260px) rotate(60deg); } }

/* Hero */
.iv-hero { position: relative; display: grid; gap: 18px; padding: 64px 20px 36px; background: var(--wq-cobalt); color: var(--wq-white); border-bottom: 4px solid var(--wq-plum); overflow: hidden; }
.iv-hero::before { content: ''; position: absolute; width: 260px; height: 260px; border-radius: 50%; background: var(--wq-pink); right: -90px; bottom: -110px; }
@media (min-width: 900px) { .iv-hero { grid-template-columns: 1.3fr 1fr; align-items: center; padding: 80px max(40px, calc((100vw - 1140px) / 2)) 56px; } }
.iv-hero-text, .iv-hero-art { position: relative; z-index: 1; }
.iv-tag { margin: 0 0 10px; display: inline-block; background: var(--wq-lemon); color: var(--wq-plum); font: 400 15px var(--wq-display); padding: 6px 14px; border-radius: 999px; border: 3px solid var(--wq-plum); transform: rotate(-3deg); }
.iv-names { margin: 0; font: 400 clamp(52px, 14vw, 104px)/.9 var(--wq-display); letter-spacing: -.03em; text-shadow: 4px 4px 0 var(--wq-plum); }
.iv-names span { color: var(--wq-lemon); }
.iv-married { margin: 8px 0 0; font: 700 22px var(--wq-text); }
.iv-welcome { margin: 14px 0 0; font: 500 18px/1.5 var(--wq-text); max-width: 46ch; }
.iv-hero-meta { display: grid; gap: 2px; margin-top: 16px; font: 700 18px/1.35 var(--wq-text); }
.iv-hero-cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.iv-hero-art { display: grid; justify-items: center; gap: 8px; }
.iv-hero-couple { width: min(300px, 76vw); height: auto; }
.iv-count { display: inline-flex; align-items: baseline; gap: 10px; background: var(--wq-lemon); color: var(--wq-plum); border: 4px solid var(--wq-plum); border-radius: 20px; padding: 10px 18px; box-shadow: 5px 5px 0 var(--wq-plum); transform: rotate(2deg); }
.iv-count b { font: 400 44px/1 var(--wq-display); }
.iv-count span { font: 700 17px var(--wq-text); }
.iv-count-today { font: 400 22px var(--wq-display) !important; }

.iv-btn { display: inline-flex; align-items: center; justify-content: center; font: 400 17px var(--wq-display); padding: 13px 22px; border-radius: 999px; border: 3px solid var(--wq-plum); box-shadow: 4px 4px 0 var(--wq-plum); cursor: pointer; text-decoration: none; }
.iv-btn.pink { background: var(--wq-pink); color: var(--wq-white); }
.iv-btn.white { background: var(--wq-white); color: var(--wq-plum); }
.iv-btn.wide { width: 100%; }
.iv-btn:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--wq-plum); }
.iv-btn:disabled { opacity: .6; cursor: progress; }

/* Details */
.iv-details { padding: 40px 20px; max-width: 1180px; margin: 0 auto; }
.iv-h2 { margin: 0 0 18px; font: 400 clamp(32px, 8vw, 52px)/1 var(--wq-display); letter-spacing: -.02em; }
.iv-grid { display: grid; gap: 16px; grid-template-columns: 1fr; }
@media (min-width: 700px) { .iv-grid { grid-template-columns: 1fr 1fr; } }
@media (min-width: 1080px) { .iv-grid { grid-template-columns: 1fr 1fr 1fr; } }
.iv-block { border: 4px solid var(--wq-plum); border-radius: 24px; padding: 20px; box-shadow: 6px 6px 0 var(--wq-plum); }
.iv-block h3 { margin: 0 0 8px; font: 700 15px var(--wq-text); opacity: .85; }
.iv-block p { margin: 0 0 4px; font: 500 17px/1.45 var(--wq-text); }
.iv-block .iv-big { font: 400 24px/1.15 var(--wq-display); margin-bottom: 8px; }
.iv-block.pink { background: var(--wq-pink); color: var(--wq-white); }
.iv-block.mint { background: var(--wq-mint); }
.iv-block.orange { background: var(--wq-orange); }
.iv-block.plain { background: var(--wq-white); }
.iv-good { grid-column: 1 / -1; }
.iv-good dl { display: grid; gap: 14px; margin: 4px 0 0; }
@media (min-width: 700px) { .iv-good dl { grid-template-columns: repeat(2, 1fr); gap: 16px 24px; } }
@media (min-width: 1080px) { .iv-good dl { grid-template-columns: repeat(4, 1fr); } }
.iv-good dt { font: 400 18px/1.2 var(--wq-display); margin-bottom: 4px; }
.iv-good dd { margin: 0; font: 500 16px/1.45 var(--wq-text); }
.iv-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.iv-actions.center { justify-content: center; }
.iv-chip { display: inline-flex; align-items: center; padding: 9px 14px; border-radius: 999px; border: 3px solid var(--wq-plum); background: var(--wq-white); color: var(--wq-plum); font: 700 15px var(--wq-text); text-decoration: none; cursor: pointer; }
.iv-chip:hover { background: var(--wq-lemon); }
.iv-swatches { display: flex; gap: 6px; margin-top: 12px; }
.iv-swatches i { width: 30px; height: 30px; border-radius: 50%; border: 3px solid var(--wq-plum); }
.iv-swatches i:nth-child(1) { background: var(--wq-pink); }
.iv-swatches i:nth-child(2) { background: var(--wq-cobalt); }
.iv-swatches i:nth-child(3) { background: var(--wq-lemon); }
.iv-swatches i:nth-child(4) { background: var(--wq-mint); }
.iv-swatches i:nth-child(5) { background: var(--wq-lilac); }

/* Quiz band */
.iv-quiz { background: var(--wq-plum); padding: 44px 20px 52px; border-top: 4px solid var(--wq-plum); }
.iv-quiz > .qz { max-width: 1180px; margin: 0 auto; }

/* RSVP */
.iv-rsvp { background: var(--wq-pink); padding: 44px 16px 52px; border-top: 4px solid var(--wq-plum); }
.iv-rsvp-card { max-width: 620px; margin: 0 auto; background: var(--wq-white); border: 4px solid var(--wq-plum); border-radius: 28px; padding: 24px 18px; box-shadow: 8px 8px 0 var(--wq-plum); }
@media (min-width: 600px) { .iv-rsvp-card { padding: 32px; } }
.iv-line { margin: -8px 0 16px; font: 500 17px/1.45 var(--wq-text); }
.iv-note { font: 600 15px var(--wq-text); background: var(--wq-lemon); border-radius: 12px; padding: 8px 12px; }
.iv-form { display: grid; gap: 18px; }
.iv-field { display: grid; gap: 7px; font: 700 16px var(--wq-text); }
.iv-field small { font-weight: 500; opacity: .75; font-size: 14px; }
.iv-input { width: 100%; font: 500 17px var(--wq-text); padding: 12px 14px; border: 3px solid var(--wq-plum); border-radius: 14px; background: var(--wq-paper); color: var(--wq-plum); }
textarea.iv-input { min-height: 96px; resize: vertical; }
.iv-choice { display: grid; gap: 8px; grid-template-columns: 1fr; }
@media (min-width: 520px) { .iv-choice { grid-template-columns: repeat(3, 1fr); } }
.iv-choice button, .iv-seg button { padding: 12px 10px; border-radius: 14px; border: 3px solid var(--wq-plum); background: var(--wq-white); color: var(--wq-plum); font: 700 16px var(--wq-text); cursor: pointer; }
.iv-choice button[aria-checked='true'].is-yes { background: var(--wq-mint); box-shadow: 3px 3px 0 var(--wq-plum); }
.iv-choice button[aria-checked='true'].is-maybe { background: var(--wq-lemon); box-shadow: 3px 3px 0 var(--wq-plum); }
.iv-choice button[aria-checked='true'].is-no { background: var(--wq-lilac); box-shadow: 3px 3px 0 var(--wq-plum); }
.iv-seg { display: grid; gap: 8px; grid-auto-flow: column; grid-auto-columns: 1fr; }
.iv-seg button[aria-checked='true'] { background: var(--wq-cobalt); color: var(--wq-white); box-shadow: 3px 3px 0 var(--wq-plum); }
.iv-plus-box { display: grid; gap: 14px; padding: 14px; border: 3px dashed var(--wq-plum); border-radius: 18px; background: var(--wq-paper); }
.iv-error { margin: 0; font: 700 15px var(--wq-text); background: var(--wq-lemon); padding: 10px 12px; border-radius: 12px; border: 3px solid var(--wq-plum); }
.iv-text-btn { background: none; border: 0; color: var(--wq-plum); font: 700 15px var(--wq-text); text-decoration: underline; cursor: pointer; padding: 6px; }
.iv-done { position: relative; display: grid; justify-items: center; text-align: center; }
.iv-done .wq-confetti { inset: -30px -20px auto; height: 560px; }
.iv-stamp { position: absolute; top: -8px; right: -6px; z-index: 1; padding: 6px 12px; border: 3px solid var(--wq-plum); border-radius: 12px; font: 400 14px var(--wq-display); color: var(--wq-plum); background: var(--wq-mint); box-shadow: 3px 3px 0 var(--wq-plum); transform: rotate(8deg); }
.iv-stamp.is-maybe { background: var(--wq-lemon); }
.iv-stamp.is-no { background: var(--wq-lilac); }
.wq.is-armed .iv-done.is-new .iv-stamp { animation: wq-slam .5s cubic-bezier(.3,1.6,.5,1) .2s backwards; }
.iv-done .iv-line { margin: 0 0 12px; }
.iv-done-couple { width: 170px; height: auto; margin-bottom: 8px; }
.iv-summary { display: grid; gap: 6px; width: 100%; margin: 4px 0 8px; text-align: left; }
.iv-summary div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 12px; border: 3px solid var(--wq-plum); border-radius: 12px; background: var(--wq-paper); }
.iv-summary dt { font: 700 15px var(--wq-text); }
.iv-summary dd { margin: 0; font: 500 15px var(--wq-text); text-align: right; }
.iv-crowd { text-align: center; margin: 22px 0 0; font: 400 20px var(--wq-display); color: var(--wq-white); text-shadow: 2px 2px 0 var(--wq-plum); }

.iv-foot { display: grid; justify-items: center; gap: 10px; padding: 32px 20px 96px; background: var(--wq-cobalt); color: var(--wq-white); border-top: 4px solid var(--wq-plum); font: 600 16px var(--wq-text); }
.iv-signed { margin: 0; font: 400 24px var(--wq-display); }
.iv-foot a { color: var(--wq-white); }
.iv-unlock { background: none; border: 0; color: var(--wq-white); opacity: .8; font: 600 14px var(--wq-text); text-decoration: underline; cursor: pointer; }
.iv-float { position: fixed; right: 16px; bottom: 16px; z-index: 40; min-height: 56px; font: 400 18px var(--wq-display); padding: 14px 28px; border-radius: 999px; border: 3px solid var(--wq-plum); background: var(--wq-lemon); color: var(--wq-plum); box-shadow: 4px 4px 0 var(--wq-plum); cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .iv * { scroll-behavior: auto !important; } .iv *, .iv *::after { animation: none !important; } }
`
