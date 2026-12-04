import * as React from 'react'
import { useStore, useStoreStatus, edit } from 'kunobi'
import {
  AVATAR_CSS, Burst, calendarLinks, Emblem, firstName, formatDay, formatShort, formatTime, HeroAvatar, KidHero, PALETTE,
  POWERS, PowerIcon, Skyline, SoundButton, STORE, SUITS, useComicSound, useCountdown, useReducedMotion,
  type Coming, type Hero, type Party, type Power, type Suit,
} from './art'

/*
 * The guest's invitation: a comic page that assembles panel by panel and reveals the birthday hero,
 * the hero mission briefing (when, HQ, calendar, directions) and "Join the hero team", the RSVP.
 * Each visitor of the web link writes only their own row of the `superhero-birthday-team` store
 * (its rules: `own`). Guests never see who else is coming: of the others they read only the
 * reply, power and suit, so the team shows as anonymous heroes; names, hero names, messages and
 * food needs stay with the hosts.
 */

type W = Record<string, any>

interface Form {
  name: string
  coming: Coming | ''
  adults: number
  kids: number
  veg: number
  glutenFree: number
  allergy: string
  heroName: string
  power: Power
  suit: Suit
  message: string
}

const EMPTY: Form = { name: '', coming: '', adults: 1, kids: 1, veg: 0, glutenFree: 0, allergy: '', heroName: '', power: 'flight', suit: 'violet', message: '' }

/** A stable id for this browser when the page acts as nobody in particular (a preview in Kunobi). */
function useFallbackId() {
  return React.useMemo(() => {
    const key = 'superhero-birthday:me'
    try {
      const saved = window.localStorage.getItem(key)
      if (saved) return saved
      const id = `guest-${Math.random().toString(36).slice(2, 10)}`
      window.localStorage.setItem(key, id)
      return id
    } catch {
      return 'guest-preview'
    }
  }, [])
}

const fromRow = (row: Hero): Form => ({
  name: row.name ?? '',
  coming: row.coming ?? '',
  adults: row.adults ?? 1,
  kids: row.kids ?? 0,
  veg: row.veg ?? 0,
  glutenFree: row.glutenFree ?? 0,
  allergy: row.allergy ?? '',
  heroName: row.heroName ?? '',
  power: row.power ?? 'flight',
  suit: row.suit ?? 'violet',
  message: row.message ?? '',
})

function Counter({ label, value, min = 0, max = 20, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return (
    <div className="sh-counter">
      <span>{label}</span>
      <div>
        <button type="button" aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

function Cake() {
  return (
    <svg className="sh-cake" viewBox="0 0 160 130" aria-hidden="true">
      <g stroke="var(--inv-ink)" strokeWidth="3.5" strokeLinejoin="round">
        <ellipse cx="80" cy="118" rx="72" ry="9" fill="var(--inv-paper-2)" />
        <rect x="24" y="76" width="112" height="40" rx="8" fill="var(--inv-suit)" />
        <rect x="38" y="48" width="84" height="32" rx="8" fill="var(--inv-cape)" />
        <path d="M24 88 Q 38 98 52 88 Q 66 98 80 88 Q 94 98 108 88 Q 122 98 136 88" fill="none" stroke="var(--inv-paper)" strokeWidth="4" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <rect x={44 + i * 14} y="26" width="7" height="22" rx="2" fill="var(--inv-gold)" />
            <path className="sh-flame" style={{ animationDelay: `${i * 0.13}s` }} d={`M${47.5 + i * 14} 10 C ${53 + i * 14} 17, ${52 + i * 14} 24, ${47.5 + i * 14} 24 C ${43 + i * 14} 24, ${42 + i * 14} 17, ${47.5 + i * 14} 10 Z`} fill="var(--inv-window)" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  )
}

/** The opening comic: four panels that land one after the other. */
function ComicPage({ party, w, step, onSkip }: { party: Party; w: W; step: number; onSkip: () => void }) {
  return (
    <section className="sh-comic sh-halftone" aria-label={w.comicLabel({ hero: party.heroTitle })}>
      <div className={`sh-panel sh-panel-a ${step >= 1 ? 'is-in' : ''}`}>
        <div className="sh-sky">
          <span className="sh-moon" />
          {Array.from({ length: 14 }, (_, i) => <span key={i} className="sh-twinkle" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 55}%`, animationDelay: `${(i % 5) * 0.4}s` }} />)}
          <span className="sh-shooting"><Emblem size={30} /></span>
          <Skyline className="sh-skyline" />
        </div>
        <p className="sh-caption">{w.panel1({ city: party.city })}</p>
      </div>
      <div className={`sh-panel sh-panel-b ${step >= 2 ? 'is-in' : ''}`}>
        <Cake />
        <p className="sh-bubble">{w.panel2}</p>
      </div>
      <div className={`sh-panel sh-panel-c sh-halftone ${step >= 3 ? 'is-in' : ''}`}>
        <Burst className="sh-kapow" word={w.kapow} />
        <p className="sh-caption sh-caption-low">{w.panel3}</p>
      </div>
      <div className={`sh-panel sh-panel-d ${step >= 4 ? 'is-in' : ''}`}>
        <div className="sh-rays" />
        <KidHero className="sh-kid" />
        <div className="sh-reveal">
          <p className="sh-reveal-kicker">{w.revealKicker}</p>
          <h1 className="sh-reveal-name sh-comic-type">{party.heroTitle}</h1>
          <p className="sh-reveal-age sh-comic-type">{w.turns({ age: party.age })}</p>
        </div>
        <Burst className="sh-age-burst" word={`${party.age}!`} tone="gold" points={11} />
        <p className="sh-bubble sh-bubble-hero">{party.catchphrase}</p>
      </div>
      {step < 4 && <button type="button" className="sh-skip" onClick={onSkip}>{w.skip}</button>}
    </section>
  )
}

function Countdown({ iso, w }: { iso: string; w: W }) {
  const c = useCountdown(iso)
  if (c.done) return <p className="sh-today">{w.today}</p>
  return (
    <div className="sh-countdown" role="timer" aria-label={w.countdownLabel({ days: c.days, hours: c.hours, minutes: c.minutes })}>
      {[[c.days, w.days], [c.hours, w.hours], [c.minutes, w.minutes]].map(([n, label]) => (
        <div key={label as string}><strong>{n as number}</strong><span>{label as string}</span></div>
      ))}
    </div>
  )
}

export function Invitation({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const reduced = useReducedMotion()
  const sound = useComicSound()
  const [step, setStep] = React.useState(0)
  const [opened, setOpened] = React.useState(false)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const briefingRef = React.useRef<HTMLDivElement>(null)
  const topRef = React.useRef<HTMLDivElement>(null)
  const playRef = React.useRef(sound.play)
  playRef.current = sound.play

  React.useEffect(() => {
    // Less motion asked for, or a page opened in the background (a preview, a hidden tab): show the finished page.
    if (reduced || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) { setStep(5); return }
    const at = [350, 1350, 2350, 3450, 4500]
    at.forEach((ms, i) => timers.current.push(setTimeout(() => { setStep(i + 1); if (i === 2) playRef.current('pow'); if (i === 3) playRef.current('zing') }, ms)))
    return () => { timers.current.forEach(clearTimeout); timers.current = [] }
  }, [reduced])

  const skip = () => { timers.current.forEach(clearTimeout); setStep(5) }
  const open = () => {
    setOpened(true)
    sound.play('zing')
    setTimeout(() => briefingRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 60)
  }

  // The store: this visitor's own row, and what the rules let them read of the others.
  const data = useStore(STORE) as { team?: Record<string, Hero> } | undefined
  const status = (useStoreStatus(STORE) ?? {}) as { status?: string; canEdit?: boolean; reason?: string; actor?: { id: string }; totals?: Record<string, number>; reconnecting?: boolean }
  const fallbackId = useFallbackId()
  const myId = status.actor?.id ?? fallbackId
  const team = data?.team ?? {}
  const mine = team[myId]

  const [form, setForm] = React.useState<Form>(EMPTY)
  const [view, setView] = React.useState<'form' | 'done'>('form')
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const loadedMine = React.useRef(false)
  React.useEffect(() => {
    if (mine && !loadedMine.current) {
      loadedMine.current = true
      setForm(fromRow(mine))
      setView('done')
    }
  }, [mine])

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const people = form.adults + form.kids
  const setPeople = (key: 'adults' | 'kids', value: number) => setForm((f) => {
    const next = { ...f, [key]: value }
    const total = next.adults + next.kids
    return { ...next, veg: Math.min(next.veg, total), glutenFree: Math.min(next.glutenFree, total) }
  })

  const suggest = () => {
    const a: string[] = w.heroFirst
    const b: string[] = w.heroSecond
    const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
    set('heroName', w.heroPattern({ a: pick(a), b: pick(b) }))
  }

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.coming) return setError(w.errComing)
    if (form.coming !== 'no' && people === 0) return setError(w.errPeople)
    if (status.status && status.status !== 'open') return setError(status.reason ? w.errClosedWhy({ reason: status.reason }) : w.errConnecting)
    if (status.canEdit === false) return setError(w.errReadOnly)
    setError('')
    setSaving(true)
    const going = form.coming !== 'no'
    const row: Hero = {
      name: form.name.trim(),
      first: firstName(form.name),
      coming: form.coming,
      adults: going ? form.adults : 0,
      kids: going ? form.kids : 0,
      veg: going ? form.veg : 0,
      glutenFree: going ? form.glutenFree : 0,
      allergy: going ? form.allergy.trim() : '',
      heroName: form.heroName.trim() || w.heroPattern({ a: w.heroFirst[0], b: firstName(form.name) }),
      power: form.power,
      suit: form.suit,
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    const result = await edit(STORE, (draft: any) => {
      if (!draft.team) draft.team = {}
      draft.team[myId] = row
    })
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setError(result?.reason ? w.errSaveWhy({ reason: result.reason }) : w.errSave)
      return
    }
    loadedMine.current = true
    setForm(fromRow(row))
    setView('done')
    sound.play('zing')
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 60)
  }

  const links = calendarLinks(party, w.calendarTitle({ name: party.kid }), w.calendarDetails({ hero: party.heroTitle, venue: party.venue.name }))
  const day = formatDay(party.start, locale, party.timeZone)
  const time = `${formatTime(party.start, locale, party.timeZone)} – ${formatTime(party.end, locale, party.timeZone)}`
  const rsvpBy = formatShort(party.rsvpBy, locale, party.timeZone)

  // Who's on the team: every row the visitor can read that said yes.
  const heroes = Object.entries(team).filter(([, h]) => h?.coming === 'yes').map(([id, h]) => ({ id, ...h }))
  const totals = status.totals
  const count = (key: 'yes' | 'maybe' | 'adults' | 'kids', fallback: number) => (typeof totals?.[key] === 'number' ? totals[key] : fallback)
  const yes = count('yes', heroes.length)
  const maybe = count('maybe', Object.values(team).filter((h) => h?.coming === 'maybe').length)
  const kids = count('kids', heroes.reduce((n, h) => n + (h.kids ?? 0), 0))
  const adults = count('adults', heroes.reduce((n, h) => n + (h.adults ?? 0), 0))

  const preview: Hero = { heroName: form.heroName || w.heroPlaceholder, power: form.power, suit: form.suit }

  return (
    <div className="sh-root" ref={topRef}>
      <style>{PALETTE + AVATAR_CSS + CSS}</style>
      <div className="sh-top">
        <span className="sh-from"><Emblem size={22} />{w.from({ hosts: party.hosts })}</span>
        <SoundButton on={sound.on} toggle={sound.toggle} labelOn={w.soundOn} labelOff={w.soundOff} />
      </div>

      {view === 'done' ? (
        <Done form={form} party={party} w={w} heroes={heroes} myId={myId} yes={yes} maybe={maybe} kids={kids} adults={adults} day={day} time={time} links={links} onChange={() => setView('form')} />
      ) : (
        <>
          <ComicPage party={party} w={w} step={step} onSkip={skip} />
          <div className={`sh-cta-wrap ${step >= 5 || opened ? 'is-in' : ''}`}>
            {!opened && <button type="button" className="sh-btn sh-btn-big" onClick={open}><Emblem size={26} />{w.openBriefing}</button>}
          </div>

          {opened && (
            <div className="sh-briefing" ref={briefingRef}>
              <section className="sh-dossier">
                <header>
                  <span className="sh-stamp">{w.topSecret}</span>
                  <h2 className="sh-comic-type">{w.briefingTitle}</h2>
                  <p>{w.briefingFor}</p>
                </header>
                <div className="sh-brief-grid">
                  <article className="sh-brief sh-brief-wide">
                    <h3><span className="sh-tag">{w.missionLabel}</span></h3>
                    <p className="sh-brief-big">{w.missionTitle({ name: party.kid, age: party.age })}</p>
                    <p>{party.mission}</p>
                  </article>
                  <article className="sh-brief">
                    <h3><span className="sh-tag">{w.whenLabel}</span></h3>
                    <p className="sh-brief-big sh-cap">{day}</p>
                    <p>{time}</p>
                    <Countdown iso={party.start} w={w} />
                    <div className="sh-links">
                      <a className="sh-link" href={links.ics} download={`${party.kid.toLowerCase()}-hero-party.ics`}>{w.addCalendar}</a>
                      <a className="sh-link sh-link-quiet" href={links.google} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                    </div>
                  </article>
                  <article className="sh-brief">
                    <h3><span className="sh-tag">{w.hqLabel}</span></h3>
                    <p className="sh-brief-big">{party.venue.name}</p>
                    <p>{party.venue.address}</p>
                    <div className="sh-links">
                      <a className="sh-link" href={links.map} target="_blank" rel="noreferrer">{w.directions}</a>
                    </div>
                  </article>
                  <article className="sh-brief">
                    <h3><span className="sh-tag">{w.dressLabel}</span></h3>
                    <p>{party.dressCode}</p>
                  </article>
                  <article className="sh-brief">
                    <h3><span className="sh-tag">{w.bringLabel}</span></h3>
                    <p>{party.bring}</p>
                  </article>
                </div>
              </section>

              <section className="sh-rsvp" aria-labelledby="sh-rsvp-title">
                <div className="sh-rsvp-head">
                  <Burst className="sh-rsvp-burst" word={w.joinBurst} tone="gold" points={12} />
                  <div>
                    <h2 id="sh-rsvp-title" className="sh-comic-type">{w.joinTitle}</h2>
                    <p>{w.joinLine({ date: rsvpBy })}</p>
                  </div>
                </div>

                <div className="sh-form">
                  <label className="sh-field">
                    <span>{w.yourName}</span>
                    <input className="sh-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                  </label>

                  <div className="sh-field">
                    <span>{w.comingQ({ name: party.kid })}</span>
                    <div className="sh-choice">
                      {(['yes', 'maybe', 'no'] as Coming[]).map((c) => (
                        <button key={c} type="button" className={`sh-choice-${c}`} aria-pressed={form.coming === c} onClick={() => set('coming', c)}>{w.coming[c]}</button>
                      ))}
                    </div>
                  </div>

                  {form.coming && form.coming !== 'no' && (
                    <div className="sh-group">
                      <span className="sh-group-title">{w.howMany}</span>
                      <Counter label={w.adults} value={form.adults} onChange={(v) => setPeople('adults', v)} />
                      <Counter label={w.kids} value={form.kids} onChange={(v) => setPeople('kids', v)} />
                      <span className="sh-group-title">{w.foodTitle} <small>{w.foodHint({ count: people })}</small></span>
                      <Counter label={w.vegetarian} value={form.veg} max={people} onChange={(v) => set('veg', v)} />
                      <Counter label={w.glutenFree} value={form.glutenFree} max={people} onChange={(v) => set('glutenFree', v)} />
                      <label className="sh-field">
                        <span>{w.allergy} <small>{w.optional}</small></span>
                        <input className="sh-input" value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPlaceholder} />
                      </label>
                    </div>
                  )}

                  <div className="sh-group sh-hero-maker">
                    <span className="sh-group-title">{w.heroMaker}</span>
                    <div className="sh-hero-preview">
                      <HeroAvatar hero={preview} size={64} />
                      <div>
                        <strong className="sh-comic-type">{preview.heroName}</strong>
                        <span>{w.powers[form.power]}</span>
                      </div>
                    </div>
                    <label className="sh-field">
                      <span>{w.heroNameQ}</span>
                      <div className="sh-inline">
                        <input className="sh-input" value={form.heroName} maxLength={28} onChange={(e) => set('heroName', e.target.value)} placeholder={w.heroPlaceholder} />
                        <button type="button" className="sh-btn sh-btn-small" onClick={suggest}>{w.suggest}</button>
                      </div>
                    </label>
                    <div className="sh-field">
                      <span>{w.powerQ}</span>
                      <div className="sh-powers">
                        {POWERS.map((p) => (
                          <button key={p} type="button" aria-pressed={form.power === p} onClick={() => set('power', p)}>
                            <PowerIcon power={p} />
                            <span>{w.powers[p]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="sh-field">
                      <span>{w.suitQ}</span>
                      <div className="sh-suits">
                        {SUITS.map((s) => (
                          <button key={s} type="button" aria-pressed={form.suit === s} aria-label={w.suits[s]} title={w.suits[s]} style={{ '--suit': `var(--inv-suit-${s})` } as React.CSSProperties} onClick={() => set('suit', s)} />
                        ))}
                      </div>
                    </div>
                  </div>

                  <label className="sh-field">
                    <span>{w.messageQ({ name: party.kid })} <small>{w.optional}</small></span>
                    <textarea className="sh-input" rows={3} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                  </label>
                  <p className="sh-private">{w.privateNote}</p>

                  {error && <p className="sh-error" role="alert">{error}</p>}
                  {/* A click, not a form submit: Kunobi pages run in a sandbox that blocks form submission. */}
                  <button type="button" id="sh-send" className="sh-btn sh-btn-big sh-btn-send" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                  {status.reconnecting && <p className="sh-note">{w.reconnecting}</p>}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Done({ form, party, w, heroes, myId, yes, maybe, kids, adults, day, time, links, onChange }: {
  form: Form; party: Party; w: W; heroes: (Hero & { id: string })[]; myId: string; yes: number; maybe: number; kids: number; adults: number
  day: string; time: string; links: ReturnType<typeof calendarLinks>; onChange: () => void
}) {
  const first = firstName(form.name)
  const going = form.coming === 'yes'
  const others = heroes.filter((h) => h.id !== myId)
  return (
    <section className="sh-done">
      <div className="sh-done-card sh-halftone">
        <Burst className="sh-done-burst" word={going ? w.doneBurstYes : form.coming === 'maybe' ? w.doneBurstMaybe : w.doneBurstNo} tone={going ? 'pow' : 'gold'} />
        <HeroAvatar hero={form} size={96} className="sh-done-avatar" />
        <p className="sh-done-hero sh-comic-type">{form.heroName}</p>
        <p className="sh-done-power"><PowerIcon power={form.power} size={18} /> {w.powers[form.power]}</p>
      </div>
      <h2 className="sh-comic-type sh-done-title">{going ? w.thanksYes({ name: first }) : form.coming === 'maybe' ? w.thanksMaybe({ name: first }) : w.thanksNo({ name: first })}</h2>
      <p className="sh-done-line">
        {going ? w.seeYou({ day, time, venue: party.venue.name }) : form.coming === 'maybe' ? w.maybeLine({ hero: party.heroTitle }) : w.noLine({ hero: party.heroTitle })}
      </p>
      {going && (
        <div className="sh-links sh-links-center">
          <a className="sh-link" href={links.ics} download={`${party.kid.toLowerCase()}-hero-party.ics`}>{w.addCalendar}</a>
          <a className="sh-link" href={links.map} target="_blank" rel="noreferrer">{w.directions}</a>
        </div>
      )}
      <dl className="sh-summary">
        <div><dt>{w.reply}</dt><dd>{w.coming[form.coming || 'no']}</dd></div>
        {form.coming !== 'no' && <div><dt>{w.party}</dt><dd>{w.partySize({ adults: w.adultsN({ count: form.adults }), kids: w.kidsN({ count: form.kids }) })}</dd></div>}
        {form.coming !== 'no' && (form.veg > 0 || form.glutenFree > 0) && <div><dt>{w.foodTitle}</dt><dd>{[form.veg ? `${w.vegetarian}: ${form.veg}` : '', form.glutenFree ? `${w.glutenFree}: ${form.glutenFree}` : ''].filter(Boolean).join(' · ')}</dd></div>}
        {form.coming !== 'no' && form.allergy && <div><dt>{w.allergy}</dt><dd>{form.allergy}</dd></div>}
        {form.message && <div><dt>{w.yourMessage}</dt><dd>“{form.message}”</dd></div>}
      </dl>
      <button type="button" className="sh-text-btn" onClick={onChange}>{w.changeAnswer}</button>

      <div className="sh-team" id="sh-team">
        <h3 className="sh-comic-type">{w.teamTitle}</h3>
        <p className="sh-team-counts">
          <span><strong>{yes}</strong> {w.familiesComing({ count: yes })}</span>
          <span><strong>{kids}</strong> {w.kidsLabel({ count: kids })}</span>
          <span><strong>{adults}</strong> {w.adultsLabel({ count: adults })}</span>
          {maybe > 0 && <span><strong>{maybe}</strong> {w.maybeLabel}</span>}
        </p>
        <ul className="sh-team-grid">
          {going && (
            <li className="is-me">
              <HeroAvatar hero={form} size={54} />
              <strong>{form.heroName}</strong>
              <span>{w.you}</span>
            </li>
          )}
          {others.map((h, i) => (
            <li key={h.id} style={{ animationDelay: `${Math.min(i, 12) * 70}ms` }} aria-label={w.powers[h.power]}>
              <HeroAvatar hero={h} size={54} />
            </li>
          ))}
        </ul>
        {others.length === 0 && !going && <p className="sh-note">{w.teamEmpty}</p>}
      </div>
    </section>
  )
}

const CSS = `
.sh-root { max-width: 940px; margin: 0 auto; padding: 8px 0 48px; }
.sh-root *, .sh-root *::before, .sh-root *::after { box-sizing: border-box; }
.sh-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.sh-from { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; color: hsl(var(--muted-foreground)); font-size: 14px; }
.sh-sound { display: inline-flex; align-items: center; gap: 6px; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); border-radius: 999px; padding: 6px 12px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
.sh-sound[aria-pressed="true"] { background: var(--inv-ui-accent); color: var(--inv-ui-accent-fg); border-color: transparent; }

/* ---------- the comic page ---------- */
.sh-comic { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px; background-color: var(--inv-paper); border: 4px solid var(--inv-ink); border-radius: 6px; box-shadow: 6px 6px 0 var(--inv-ink); }
.sh-panel { position: relative; overflow: hidden; border: 4px solid var(--inv-ink); background: var(--inv-paper); min-height: 170px; opacity: 0; transform: scale(.86) rotate(-2deg); clip-path: inset(0 100% 0 0); transition: opacity .35s ease, transform .55s cubic-bezier(.2,1.6,.4,1), clip-path .5s ease; }
.sh-panel.is-in { opacity: 1; transform: none; clip-path: inset(0 0 0 0); }
.sh-panel-a { grid-column: span 2; min-height: 200px; }
.sh-panel-d { grid-column: span 2; min-height: 300px; background: var(--inv-night-2); }
.sh-sky { position: absolute; inset: 0; background: linear-gradient(to bottom, var(--inv-night-2), var(--inv-night)); }
.sh-moon { position: absolute; right: 14%; top: 14%; width: 44px; height: 44px; border-radius: 50%; background: var(--inv-window); box-shadow: 0 0 24px var(--inv-window); border: 3px solid var(--inv-ink); }
.sh-twinkle { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: var(--inv-star); animation: sh-twinkle 2.2s ease-in-out infinite; }
.sh-shooting { position: absolute; left: -10%; top: 30%; animation: sh-shoot 3.6s ease-in .9s infinite; }
.sh-skyline { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 72%; }
.sh-window { animation: sh-window 4s steps(2) infinite; }
.sh-caption { position: absolute; left: 8px; top: 8px; margin: 0; max-width: 78%; padding: 6px 10px; background: var(--inv-gold); color: var(--inv-on-gold); border: 3px solid var(--inv-ink); font-weight: 700; font-size: 14px; line-height: 1.15; }
.sh-caption-low { top: auto; bottom: 8px; }
.sh-cake { position: absolute; left: 50%; bottom: 6px; width: 78%; max-width: 190px; transform: translateX(-50%); }
.sh-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: sh-flicker .5s ease-in-out infinite alternate; }
.sh-bubble { position: absolute; right: 8px; top: 8px; margin: 0; max-width: 72%; padding: 8px 12px; background: var(--inv-light); color: var(--inv-ink); border: 3px solid var(--inv-ink); border-radius: 18px; font-weight: 700; font-size: 14px; line-height: 1.15; }
.sh-bubble::after { content: ''; position: absolute; left: 22px; bottom: -14px; border: 7px solid transparent; border-top: 9px solid var(--inv-ink); }
.sh-panel-c { background-color: var(--inv-gold); }
.sh-kapow { position: absolute; inset: 6% 2% 18%; width: 96%; height: 76%; animation: sh-pulse 1.6s ease-in-out infinite; }
.sh-panel-c.is-in .sh-kapow { animation: sh-pop .5s cubic-bezier(.2,1.8,.4,1) both, sh-pulse 1.6s ease-in-out .5s infinite; }
.sh-rays { position: absolute; inset: -40%; background: repeating-conic-gradient(from 0deg, color-mix(in oklab, var(--inv-gold) 26%, transparent) 0deg 9deg, transparent 9deg 22deg); animation: sh-spin 40s linear infinite; }
.sh-kid { position: absolute; left: 2%; bottom: -4px; width: 44%; max-width: 230px; }
.sh-panel-d.is-in .sh-kid { animation: sh-fly-in .9s cubic-bezier(.2,1.3,.4,1) both, sh-hover 3s ease-in-out .9s infinite; }
.sh-reveal { position: absolute; right: 4%; top: 14%; width: 52%; text-align: right; }
.sh-reveal-kicker { margin: 0 0 4px; color: var(--inv-light); font-weight: 600; font-size: 14px; }
.sh-reveal-name { margin: 0; font-size: clamp(30px, 8.5vw, 64px); color: var(--inv-gold); -webkit-text-stroke: 2px var(--inv-ink); paint-order: stroke fill; text-shadow: 4px 4px 0 var(--inv-ink); }
.sh-reveal-age { margin: 8px 0 0; font-size: clamp(18px, 4.6vw, 30px); color: var(--inv-light); text-shadow: 3px 3px 0 var(--inv-ink); }
.sh-age-burst { position: absolute; left: 3%; top: 4%; width: 26%; max-width: 140px; }
.sh-panel-d.is-in .sh-age-burst { animation: sh-pop .6s cubic-bezier(.2,1.8,.4,1) .5s both; }
.sh-bubble-hero { top: auto; right: 4%; left: auto; bottom: 7%; max-width: 50%; font-size: 13px; }
.sh-bubble-hero::after { left: -12px; bottom: 12px; border: 7px solid transparent; border-right: 9px solid var(--inv-ink); }
.sh-panel-d.is-in .sh-bubble-hero { animation: sh-pop .5s ease .9s both; }
.sh-skip { position: absolute; right: 14px; bottom: -40px; border: none; background: none; color: hsl(var(--muted-foreground)); font: inherit; font-size: 13px; text-decoration: underline; cursor: pointer; }
.sh-cta-wrap { display: flex; justify-content: center; margin: 30px 0 6px; min-height: 64px; opacity: 0; transform: translateY(12px); transition: opacity .4s ease, transform .4s ease; }
.sh-cta-wrap.is-in { opacity: 1; transform: none; }

/* ---------- buttons ---------- */
.sh-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; font: inherit; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; background: var(--inv-gold); color: var(--inv-on-gold); border: 3px solid var(--inv-ink); border-radius: 12px; box-shadow: 4px 4px 0 var(--inv-ink); padding: 10px 16px; cursor: pointer; transition: transform .12s ease, box-shadow .12s ease; }
.sh-btn:hover { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 var(--inv-ink); }
.sh-btn:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--inv-ink); }
.sh-btn:disabled { opacity: .6; cursor: progress; }
.sh-btn-big { font-size: 18px; padding: 14px 22px; }
.sh-btn-small { font-size: 13px; padding: 8px 12px; box-shadow: 3px 3px 0 var(--inv-ink); white-space: nowrap; }
.sh-btn-send { width: 100%; background: var(--inv-pow); color: var(--inv-on-pow); }
.sh-link { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 10px; background: var(--inv-ui-accent); color: var(--inv-ui-accent-fg); font-weight: 600; font-size: 14px; text-decoration: none; }
.sh-link-quiet { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.sh-links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sh-links-center { justify-content: center; }
.sh-text-btn { display: block; margin: 14px auto 0; border: none; background: none; color: hsl(var(--muted-foreground)); font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }

/* ---------- briefing ---------- */
.sh-briefing { scroll-margin-top: 12px; animation: sh-rise .6s ease both; }
.sh-dossier { margin-top: 22px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-radius: 18px; padding: 20px 16px; }
.sh-dossier header { position: relative; text-align: center; margin-bottom: 16px; }
.sh-dossier h2 { margin: 6px 0 4px; font-size: clamp(26px, 6vw, 40px); }
.sh-dossier header p { margin: 0; color: hsl(var(--muted-foreground)); }
.sh-stamp { display: inline-block; padding: 3px 10px; border: 3px solid hsl(var(--destructive)); color: hsl(var(--destructive)); font-weight: 700; letter-spacing: .14em; text-transform: uppercase; font-size: 12px; border-radius: 6px; transform: rotate(-4deg); }
.sh-brief-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
.sh-brief { background: hsl(var(--muted)); border-radius: 14px; padding: 14px 16px; }
.sh-brief h3 { margin: 0 0 8px; }
.sh-brief p { margin: 2px 0; line-height: 1.4; }
.sh-tag { display: inline-block; padding: 2px 8px; border-radius: 6px; background: var(--inv-ui-accent); color: var(--inv-ui-accent-fg); font-size: 12px; letter-spacing: .1em; text-transform: uppercase; }
.sh-brief-big { font-size: 20px; font-weight: 700; }
.sh-cap::first-letter { text-transform: uppercase; }
.sh-countdown { display: flex; gap: 8px; margin-top: 10px; }
.sh-countdown div { flex: 1; text-align: center; background: hsl(var(--card)); border-radius: 10px; padding: 8px 4px; border: 1px solid hsl(var(--border)); }
.sh-countdown strong { display: block; font-size: 24px; line-height: 1; }
.sh-countdown span { font-size: 12px; color: hsl(var(--muted-foreground)); }
.sh-today { font-weight: 700; color: hsl(var(--success)); }

/* ---------- RSVP ---------- */
.sh-rsvp { margin-top: 22px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-radius: 18px; padding: 20px 16px; }
.sh-rsvp-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.sh-rsvp-head h2 { margin: 0; font-size: clamp(24px, 6vw, 34px); }
.sh-rsvp-head p { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.sh-rsvp-burst { width: 92px; flex: none; }
.sh-form { display: grid; gap: 16px; }
.sh-field { display: grid; gap: 6px; font-weight: 600; }
.sh-field small, .sh-group-title small { font-weight: 400; color: hsl(var(--muted-foreground)); }
.sh-input { width: 100%; font: inherit; font-weight: 400; font-size: 16px; padding: 11px 12px; border-radius: 10px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); }
.sh-input::placeholder { color: hsl(var(--muted-foreground)); opacity: .65; }
.sh-input:focus { outline: 2px solid var(--inv-ui-accent); outline-offset: 1px; }
textarea.sh-input { resize: vertical; min-height: 84px; }
.sh-inline { display: flex; gap: 8px; align-items: center; }
.sh-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.sh-choice button { font: inherit; font-weight: 700; padding: 12px 6px; border-radius: 12px; border: 2px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); cursor: pointer; transition: transform .15s ease; }
.sh-choice button[aria-pressed="true"] { transform: translateY(-2px); border-color: var(--inv-ink); box-shadow: 3px 3px 0 var(--inv-ink); }
.sh-choice-yes[aria-pressed="true"] { background: hsl(var(--success)); color: hsl(var(--success-foreground)); }
.sh-choice-maybe[aria-pressed="true"] { background: var(--inv-gold); color: var(--inv-on-gold); }
.sh-choice-no[aria-pressed="true"] { background: hsl(var(--muted-foreground)); color: hsl(var(--background)); }
.sh-group { display: grid; gap: 10px; padding: 14px; border-radius: 14px; background: hsl(var(--muted)); animation: sh-rise .35s ease both; }
.sh-group-title { font-weight: 700; }
.sh-counter { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sh-counter div { display: flex; align-items: center; gap: 10px; }
.sh-counter button { width: 36px; height: 36px; border-radius: 50%; border: 2px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); font: inherit; font-size: 20px; font-weight: 700; cursor: pointer; }
.sh-counter button:disabled { opacity: .35; cursor: default; }
.sh-counter output { min-width: 22px; text-align: center; font-weight: 700; font-size: 18px; }
.sh-hero-preview { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 12px; background: hsl(var(--card)); }
.sh-hero-preview strong { display: block; font-size: 20px; }
.sh-hero-preview span { color: hsl(var(--muted-foreground)); font-size: 14px; }
.sh-powers { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.sh-powers button { display: grid; justify-items: center; gap: 4px; padding: 10px 4px; border-radius: 12px; border: 2px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.sh-powers button span { line-height: 1.1; text-align: center; }
.sh-powers button[aria-pressed="true"] { background: var(--inv-ui-accent); color: var(--inv-ui-accent-fg); border-color: var(--inv-ink); box-shadow: 2px 2px 0 var(--inv-ink); }
.sh-suits { display: flex; flex-wrap: wrap; gap: 10px; }
.sh-suits button { width: 38px; height: 38px; border-radius: 50%; background: var(--suit); border: 3px solid hsl(var(--card)); box-shadow: 0 0 0 2px hsl(var(--border)); cursor: pointer; }
.sh-suits button[aria-pressed="true"] { box-shadow: none; outline: 3px solid var(--inv-ink); outline-offset: 2px; }
.sh-private { margin: -6px 0 0; font-size: 13px; color: hsl(var(--muted-foreground)); }
.sh-error { margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in oklab, hsl(var(--destructive)) 14%, hsl(var(--card))); color: hsl(var(--destructive)); font-weight: 600; }
.sh-note { margin: 0; font-size: 13px; color: hsl(var(--muted-foreground)); text-align: center; }

/* ---------- confirmation ---------- */
.sh-done { text-align: center; animation: sh-rise .5s ease both; }
.sh-done-card { position: relative; max-width: 360px; margin: 30px auto 18px; padding: 54px 18px 22px; background-color: var(--inv-night-2); border: 4px solid var(--inv-ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--inv-ink); color: var(--inv-light); }
.sh-done-burst { position: absolute; left: 50%; top: -38px; width: 190px; transform: translateX(-50%) rotate(-4deg); animation: sh-pop .6s cubic-bezier(.2,1.8,.4,1) both; }
.sh-done-avatar { animation: sh-pop .6s cubic-bezier(.2,1.8,.4,1) .15s both; }
.sh-done-hero { margin: 12px 0 4px; font-size: 30px; color: var(--inv-gold); text-shadow: 3px 3px 0 var(--inv-ink); }
.sh-done-power { display: inline-flex; align-items: center; gap: 6px; margin: 0; font-weight: 600; }
.sh-done-title { margin: 8px 0 6px; font-size: clamp(26px, 6vw, 38px); }
.sh-done-line { margin: 0 auto; max-width: 460px; color: hsl(var(--muted-foreground)); line-height: 1.45; }
.sh-summary { max-width: 460px; margin: 18px auto 0; padding: 4px 16px; text-align: left; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-radius: 14px; }
.sh-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid hsl(var(--border)); }
.sh-summary div:last-child { border-bottom: none; }
.sh-summary dt { color: hsl(var(--muted-foreground)); }
.sh-summary dd { margin: 0; font-weight: 600; text-align: right; }
.sh-team { scroll-margin-top: 12px; margin-top: 30px; padding: 20px 14px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-radius: 18px; }
.sh-team h3 { margin: 0 0 6px; font-size: 24px; }
.sh-team-counts { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; margin: 0 0 16px; color: hsl(var(--muted-foreground)); }
.sh-team-counts strong { color: hsl(var(--foreground)); font-size: 18px; }
.sh-team-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 14px 8px; }
.sh-team-grid li { display: grid; justify-items: center; gap: 4px; animation: sh-pop .45s cubic-bezier(.2,1.6,.4,1) both; }
.sh-team-grid strong { font-size: 13px; line-height: 1.15; }
.sh-team-grid span { font-size: 12px; color: hsl(var(--muted-foreground)); }
.sh-team-grid li.is-me strong { color: var(--inv-ui-accent); }

@media (min-width: 720px) {
  .sh-comic { grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 12px; }
  .sh-panel-a { grid-column: span 2; min-height: 250px; }
  .sh-panel-b { min-height: 250px; }
  .sh-panel-c { min-height: 300px; }
  .sh-panel-d { grid-column: span 2; min-height: 300px; }
  .sh-caption, .sh-bubble { font-size: 16px; }
  .sh-dossier, .sh-rsvp { padding: 28px; }
  .sh-brief-grid { grid-template-columns: 1fr 1fr; }
  .sh-brief-wide { grid-column: span 2; }
  .sh-rsvp { max-width: 640px; margin-left: auto; margin-right: auto; }
}

@keyframes sh-twinkle { 0%, 100% { opacity: .3; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes sh-shoot { 0% { transform: translate(0, 0) rotate(-10deg); opacity: 0; } 10% { opacity: 1; } 60% { transform: translate(120vw, -40px) rotate(330deg); opacity: 1; } 61%, 100% { opacity: 0; transform: translate(120vw, -40px); } }
@keyframes sh-window { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
@keyframes sh-flicker { from { transform: scale(1, 1) rotate(-3deg); } to { transform: scale(.9, 1.12) rotate(3deg); } }
@keyframes sh-pop { from { opacity: 0; transform: scale(.3) rotate(-12deg); } to { opacity: 1; } }
@keyframes sh-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05) rotate(1deg); } }
@keyframes sh-spin { to { transform: rotate(360deg); } }
@keyframes sh-fly-in { from { transform: translate(-80%, 40%) rotate(-12deg); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes sh-hover { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes sh-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .sh-root *, .sh-root *::before, .sh-root *::after { animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
  .sh-shooting { display: none; }
}
`
