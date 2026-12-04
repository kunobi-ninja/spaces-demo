import * as React from 'react'
import { edit, useStore, useStoreStatus } from 'kunobi'
import { House, Kitten, KittenFace, PALETTE, ROOM_TONE, SCENE_CSS, SHOTS, camera, union, type Rect } from './art'
import { STORE, VISIT_ROOMS, calendarFile, clockHands, daysUntil, directionsUrl, fmtDay, fmtShortDay, fmtTime, guestList, type Coming, type Guest, type Party, type VisitRoom } from './party'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Words = any

const TOUR = ['hall', 'clock', 'map', 'kitchen', 'music', 'garden', 'bedroom']

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** A soft two-note chime, made on the spot: the page ships no sound files. */
function useChime() {
  const ctx = React.useRef<AudioContext | null>(null)
  const [on, setOn] = React.useState(false)
  const play = React.useCallback((notes = [784, 1047]) => {
    if (!on) return
    try {
      ctx.current ??= new AudioContext()
      const ac = ctx.current
      notes.forEach((f, i) => {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        const t = ac.currentTime + i * 0.12
        osc.type = 'sine'
        osc.frequency.value = f
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(0.12, t + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
        osc.connect(gain).connect(ac.destination)
        osc.start(t)
        osc.stop(t + 0.65)
      })
    } catch {
      /* No audio here: the page works the same in silence. */
    }
  }, [on])
  React.useEffect(() => () => void ctx.current?.close(), [])
  return { on, setOn, play }
}

function Counter({ label, value, min = 0, max = 20, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return (
    <div className="wh-counter">
      <span>{label}</span>
      <div>
        <button type="button" aria-label={`− ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`+ ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

interface Form {
  name: string
  coming: Coming | ''
  adults: number
  kids: number
  veg: number
  gf: number
  allergyOn: boolean
  allergy: string
  room: VisitRoom | ''
  message: string
}

const EMPTY: Form = { name: '', coming: '', adults: 1, kids: 1, veg: 0, gf: 0, allergyOn: false, allergy: '', room: '', message: '' }

const fromRow = (g: Guest): Form => ({
  name: g.name ?? '',
  coming: g.coming ?? '',
  adults: g.adults ?? 1,
  kids: g.kids ?? 0,
  veg: g.veg ?? 0,
  gf: g.gf ?? 0,
  allergyOn: !!g.allergy,
  allergy: g.allergy ?? '',
  room: g.room ?? '',
  message: g.message ?? '',
})

export function Invitation({ party, w, locale, onUnlock }: { party: Party; w: Words; locale: string; onUnlock?: () => void }) {
  const rows = (useStore(STORE) as { guests?: Record<string, Guest> } | undefined)?.guests
  const store = useStoreStatus(STORE) as any
  const kittens = React.useMemo(() => Object.fromEntries(party.kittens.map((k) => [k.id, k])), [party.kittens])
  const hands = React.useMemo(() => clockHands(party.start, party.timeZone), [party.start, party.timeZone])
  const tz = party.timeZone
  const timers = React.useRef<number[]>([])
  const later = (fn: () => void, ms: number) => void timers.current.push(window.setTimeout(fn, ms))
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const chime = useChime()

  const [phase, setPhase] = React.useState<'cover' | 'opening' | 'shrinking' | 'tour' | 'free'>('cover')
  const [stop, setStop] = React.useState(0)
  const [cam, setCam] = React.useState<{ rect: Rect; ms: number; ease: string }>({ rect: SHOTS.house, ms: 0, ease: 'ease' })
  const camRect = React.useRef<Rect>(SHOTS.house)
  const view = camera(cam.rect)
  const reduce = React.useRef(false)
  React.useEffect(() => void (reduce.current = prefersReducedMotion()), [])

  const shoot = (rect: Rect, ms: number, ease = 'cubic-bezier(.65, 0, .35, 1)') => {
    camRect.current = rect
    setCam({ rect, ms: reduce.current ? 0 : ms, ease })
  }
  /** Glide to a room: pull back to see both rooms, then swoop in. */
  const glide = (id: string) => {
    const to = SHOTS[id]
    if (reduce.current) return shoot(to, 0)
    const from = camRect.current
    shoot(union(from, to), 650, 'cubic-bezier(.45, 0, .55, 1)')
    later(() => shoot(to, 800, 'cubic-bezier(.2, .7, .2, 1)'), 650)
    chime.play()
  }

  const enter = () => {
    setPhase('opening')
    chime.play([523, 659, 784])
    const r = reduce.current ? 0.05 : 1
    later(() => {
      setPhase('shrinking')
      shoot(SHOTS.door, 1300, 'cubic-bezier(.7, 0, .3, 1)')
    }, 1000 * r)
    later(() => {
      shoot(SHOTS.hall, 900, 'cubic-bezier(.2, .7, .2, 1)')
      setPhase('tour')
      setStop(0)
    }, 2500 * r)
  }
  const goTo = (i: number) => {
    setStop(i)
    glide(TOUR[i])
  }
  const visit = (id: string) => {
    const i = TOUR.indexOf(id)
    if (i < 0) return
    if (phase === 'free') setPhase('tour')
    goTo(i)
  }
  const rsvpRef = React.useRef<HTMLElement | null>(null)
  const toRsvp = () => {
    setPhase('free')
    shoot(SHOTS.house, 1200)
    rsvpRef.current?.scrollIntoView({ behavior: reduce.current ? 'auto' : 'smooth', block: 'start' })
  }
  const skip = () => {
    setPhase('free')
    shoot(SHOTS.house, reduce.current ? 0 : 900)
  }

  const days = daysUntil(party.start, tz)
  const day = fmtDay(party.start, locale, tz)
  const hours = w.fromTo({ start: fmtTime(party.start, locale, tz), end: fmtTime(party.end, locale, tz) })
  const replyBy = fmtShortDay(party.rsvpBy, locale, tz)
  const countdown = days > 0 ? w.sleeps({ count: days }) : days === 0 ? w.today : w.past
  const calTitle = w.calTitle({ child: party.child })
  const calendar = calendarFile(party, calTitle, w.calDetails({ child: party.child, age: party.age }))

  const roomInfo = (id: string) => {
    switch (id) {
      case 'hall':
        return <p>{w.hallInfo({ child: party.child, age: party.age })}</p>
      case 'clock':
        return (
          <>
            <p className="wh-big">{day}</p>
            <p>{hours} · <b>{countdown}</b></p>
            <a className="wh-btn wh-btn-soft" href={calendar} download="whisker-house-party.ics">{w.addCalendar}</a>
          </>
        )
      case 'map':
        return (
          <>
            <p className="wh-big">{party.place}</p>
            <p>{party.address}</p>
            <a className="wh-btn wh-btn-soft" href={directionsUrl(party)} target="_blank" rel="noreferrer">{w.directions}</a>
          </>
        )
      case 'kitchen':
        return <><p>{party.treats}</p><p className="wh-muted">{w.foodAsk({ baker: kittens.kitchen?.name ?? '' })}</p></>
      case 'music':
        return <p>{party.dressCode}</p>
      case 'garden':
        return <><p>{party.games}</p><p className="wh-muted">{party.bring}</p></>
      case 'bedroom':
        return (
          <>
            <p className="wh-big">{w.replyBy({ date: replyBy })}</p>
            <button type="button" className="wh-btn" onClick={toRsvp}>{w.replyNow}</button>
          </>
        )
    }
    return null
  }

  /* The reply form. */
  const actorId: string = store?.actor?.id ?? 'me'
  const own = rows?.[actorId]
  const touched = React.useRef(false)
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [done, setDone] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  React.useEffect(() => {
    if (own && !touched.current) {
      setForm(fromRow(own))
      setDone(true)
    }
  }, [own])
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    touched.current = true
    setForm((f) => ({ ...f, [key]: value }))
  }
  const people = form.adults + form.kids
  const send = async () => {
    const name = form.name.trim()
    if (!name) return setError(w.errors.name)
    if (!form.coming) return setError(w.errors.coming)
    if (form.coming !== 'no' && people < 1) return setError(w.errors.people)
    if (store?.status !== 'open' && store?.status !== 'paused') return setError(w.errors.connecting)
    if (!store?.canEdit) return setError(w.errors.readOnly)
    setError('')
    setSaving(true)
    const going = form.coming !== 'no'
    const row: Guest = {
      name,
      first: name.split(/\s+/)[0],
      coming: form.coming,
      adults: going ? form.adults : 0,
      kids: going ? form.kids : 0,
      veg: going ? Math.min(form.veg, people) : 0,
      gf: going ? Math.min(form.gf, people) : 0,
      allergy: going && form.allergyOn ? form.allergy.trim() : '',
      room: form.room || null,
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    const result = (await edit(STORE, (d: any) => {
      d.guests ??= {}
      d.guests[actorId] = row
    })) as any
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(result?.reason || w.errors.failed)
    touched.current = false
    setDone(true)
    chime.play([659, 784, 1047, 1319])
    if (form.room) {
      setPhase('free')
      glide(form.room)
    }
    later(() => rsvpRef.current?.scrollIntoView({ behavior: reduce.current ? 'auto' : 'smooth', block: 'start' }), 50)
  }

  /* The kittens coming: each guest's kitten room, never a name (the store shows guests of the others only their reply and room). */
  const list = guestList(rows)
  const yes = list.filter((g) => g.coming === 'yes')
  const totals = store?.totals ?? {}
  const yesCount: number = totals.yes ?? yes.length
  const maybeCount: number = totals.maybe ?? list.filter((g) => g.coming === 'maybe').length

  const kittenName = (id: string) => kittens[id]?.name ?? ''
  const roomName = (id: string) => kittens[id]?.room ?? ''
  const current = TOUR[stop]
  const entered = phase === 'tour' || phase === 'free'
  const foodText = [form.veg && `${w.veg}: ${form.veg}`, form.gf && `${w.gf}: ${form.gf}`, form.allergyOn && form.allergy.trim()].filter(Boolean).join(' · ') || w.foodNone
  const firstName = form.name.trim().split(/\s+/)[0]

  return (
    <div className="wh-root">
      <style>{PALETTE + SCENE_CSS + CSS}</style>
      <div className="wh-wrap">
        <div className="wh-stagecol">
          <div className={`wh-stage is-${phase}`}>
            <svg viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={w.houseLabel({ child: party.child })}>
              <g style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transformOrigin: '0 0', transition: `transform ${cam.ms}ms ${cam.ease}` }}>
                <House
                  active={entered ? (phase === 'tour' ? current : done && form.room ? form.room : null) : null}
                  open={phase !== 'cover'}
                  opening={phase === 'opening'}
                  age={party.age}
                  hands={hands}
                  house={party.house}
                  onRoom={entered ? visit : undefined}
                  roomLabel={(id) => w.visitRoom({ room: roomName(id) })}
                />
              </g>
            </svg>
            {phase === 'shrinking' && (
              <div className="wh-shrink" aria-live="polite">
                {Array.from({ length: 16 }, (_, i) => (
                  <i key={i} style={{ '--a': `${i * 22.5}deg`, '--d': `${(i % 4) * 90}ms` } as React.CSSProperties}>✦</i>
                ))}
                <p>{w.shrinking}</p>
              </div>
            )}
            {entered && phase === 'tour' && <p className="wh-roomtag">{roomName(current)}</p>}
            <button type="button" className="wh-sound" aria-pressed={chime.on} onClick={() => chime.setOn(!chime.on)} aria-label={chime.on ? w.soundOn : w.soundOff} title={chime.on ? w.soundOn : w.soundOff}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                {chime.on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m22 9-6 6M16 9l6 6" />}
              </svg>
            </button>
          </div>
          {entered && (
            <nav className="wh-dots" aria-label={w.rooms}>
              {TOUR.map((id, i) => (
                <button key={id} type="button" aria-current={phase === 'tour' && stop === i ? 'step' : undefined} onClick={() => visit(id)} title={roomName(id)}>
                  <KittenFace look={id} size={30} label={roomName(id)} />
                </button>
              ))}
            </nav>
          )}
        </div>

        <div className="wh-side">
          {!entered && (
            <section className="wh-cover">
              <p className="wh-kicker">{w.kicker({ from: party.from })}</p>
              <h1 className="wh-title">{w.title({ child: party.child, age: party.age })}</h1>
              <p className="wh-lead">{w.coverLine({ house: party.house })}</p>
              <button type="button" className="wh-btn wh-btn-big" onClick={enter} disabled={phase !== 'cover'}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                {w.ring}
              </button>
              <p className="wh-muted wh-small">{day} · {hours}</p>
            </section>
          )}

          {phase === 'tour' && (
            <section className="wh-card wh-tourcard" key={current} aria-live="polite">
              <div className="wh-who">
                <KittenFace look={current} size={56} />
                <div>
                  <p className="wh-kicker">{w.roomOf({ n: stop + 1, total: TOUR.length })} · {roomName(current)}</p>
                  <h2>{w.titles[current]}</h2>
                </div>
              </div>
              <blockquote className="wh-says">
                <span>{w.says({ name: kittenName(current), job: kittens[current]?.job ?? '' })}</span>
                “{kittens[current]?.line}”
              </blockquote>
              <div className="wh-info">{roomInfo(current)}</div>
              <div className="wh-nav">
                <button type="button" className="wh-btn wh-btn-ghost" onClick={() => goTo(stop - 1)} disabled={stop === 0}>{w.back}</button>
                {stop < TOUR.length - 1
                  ? <button type="button" className="wh-btn" onClick={() => goTo(stop + 1)}>{w.next}</button>
                  : <button type="button" className="wh-btn" onClick={toRsvp}>{w.replyNow}</button>}
              </div>
              <button type="button" className="wh-link" onClick={skip}>{w.skip}</button>
            </section>
          )}

          {entered && (
            <section className="wh-card wh-glance">
              <h2>{w.glance}</h2>
              <p className="wh-count">{countdown}</p>
              <dl>
                <div><dt>{w.titles.clock}</dt><dd>{day}<br />{hours}</dd></div>
                <div><dt>{w.titles.map}</dt><dd>{party.place}<br /><span className="wh-muted">{party.address}</span></dd></div>
                <div><dt>{w.titles.music}</dt><dd>{party.dressCode}</dd></div>
                <div><dt>{w.titles.bedroom}</dt><dd>{w.replyBy({ date: replyBy })}</dd></div>
              </dl>
              <div className="wh-row">
                <a className="wh-btn wh-btn-soft" href={calendar} download="whisker-house-party.ics">{w.addCalendar}</a>
                <a className="wh-btn wh-btn-soft" href={directionsUrl(party)} target="_blank" rel="noreferrer">{w.directions}</a>
              </div>
            </section>
          )}

          {entered && (
            <section className="wh-card wh-rsvp" id="reply" ref={rsvpRef}>
              {!done ? (
                <>
                  <h2>{w.rsvpTitle}</h2>
                  <p className="wh-muted">{w.rsvpLine({ date: replyBy })}</p>
                  <div className="wh-form">
                    <label className="wh-field">
                      <span>{w.name}</span>
                      <input className="wh-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePh} />
                    </label>
                    <div className="wh-field" role="group" aria-label={w.comingQ}>
                      <span>{w.comingQ}</span>
                      <div className="wh-choice">
                        {(['yes', 'maybe', 'no'] as const).map((c) => (
                          <button key={c} type="button" aria-pressed={form.coming === c} onClick={() => set('coming', c)}>{w.coming[c]}</button>
                        ))}
                      </div>
                    </div>
                    {form.coming && form.coming !== 'no' && (
                      <div className="wh-group">
                        <span className="wh-label">{w.howMany}</span>
                        <Counter label={w.adults} value={form.adults} onChange={(v) => set('adults', v)} />
                        <Counter label={w.kids} value={form.kids} onChange={(v) => set('kids', v)} />
                        <span className="wh-label">{w.food} <small>{w.foodHint}</small></span>
                        <div className="wh-chips">
                          <button type="button" aria-pressed={!form.veg && !form.gf && !form.allergyOn} onClick={() => { set('veg', 0); set('gf', 0); set('allergyOn', false) }}>{w.foodNone}</button>
                          <button type="button" aria-pressed={form.veg > 0} onClick={() => set('veg', form.veg ? 0 : 1)}>{w.veg}</button>
                          <button type="button" aria-pressed={form.gf > 0} onClick={() => set('gf', form.gf ? 0 : 1)}>{w.gf}</button>
                          <button type="button" aria-pressed={form.allergyOn} onClick={() => set('allergyOn', !form.allergyOn)}>{w.allergy}</button>
                        </div>
                        {form.veg > 0 && <Counter label={w.vegCount} value={form.veg} min={1} max={Math.max(1, people)} onChange={(v) => set('veg', v)} />}
                        {form.gf > 0 && <Counter label={w.gfCount} value={form.gf} min={1} max={Math.max(1, people)} onChange={(v) => set('gf', v)} />}
                        {form.allergyOn && <input className="wh-input" aria-label={w.allergy} value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPh} />}
                      </div>
                    )}
                    <div className="wh-field" role="group" aria-label={w.roomQ}>
                      <span>{w.roomQ} <small>{w.optional}</small></span>
                      <small className="wh-muted">{w.roomHint}</small>
                      <div className="wh-rooms">
                        {VISIT_ROOMS.map((id) => (
                          <button key={id} type="button" aria-pressed={form.room === id} onClick={() => set('room', form.room === id ? '' : id)} style={{ '--tone': ROOM_TONE[id].soft } as React.CSSProperties}>
                            <KittenFace look={id} size={48} />
                            <b>{roomName(id)}</b>
                            <small>{kittenName(id)}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="wh-field">
                      <span>{w.message({ child: party.child })} <small>{w.optional}</small></span>
                      <textarea className="wh-input" value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePh} rows={3} />
                    </label>
                    {error && <p className="wh-error" role="alert">{error}</p>}
                    {/* A click, not a form submit: Kunobi frames pages in a sandbox that blocks submitting forms. */}
                    <button type="button" className="wh-btn wh-btn-big" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                  </div>
                </>
              ) : (
                <div className="wh-done">
                  <div className="wh-confetti" aria-hidden="true">
                    {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 6) * 140}ms`, '--c': ['var(--inv-rose)', 'var(--inv-gold)', 'var(--inv-leaf)', 'var(--inv-blue)', 'var(--inv-lilac-deep)'][i % 5] } as React.CSSProperties} />)}
                  </div>
                  <svg className="wh-dance" viewBox="-60 -112 120 118" width="150" height="148" aria-hidden="true">
                    <ellipse cx="0" cy="2" rx="34" ry="5" fill="var(--inv-lilac)" />
                    <Kitten look={form.room || 'hall'} wave />
                  </svg>
                  <h2>{w.thanks[form.coming || 'yes']({ name: firstName })}</h2>
                  <p>{w.thanksLine[form.coming || 'yes']({ kitten: kittenName(form.room || 'hall'), room: roomName(form.room || 'hall'), child: party.child })}</p>
                  <dl className="wh-summary">
                    <div><dt>{w.yourReply}</dt><dd>{form.coming ? w.coming[form.coming] : ''}</dd></div>
                    {form.coming !== 'no' && <div><dt>{w.people}</dt><dd>{w.adultsN({ count: form.adults })}, {w.kidsN({ count: form.kids })}</dd></div>}
                    {form.coming !== 'no' && <div><dt>{w.food}</dt><dd>{foodText}</dd></div>}
                    {form.room && <div><dt>{w.roomToVisit}</dt><dd>{roomName(form.room)}</dd></div>}
                    {form.message.trim() && <div><dt>{w.messageLabel}</dt><dd>{form.message.trim()}</dd></div>}
                  </dl>
                  <p className="wh-muted wh-small">{store?.saved === false && store?.actor?.kind !== 'visitor' ? w.notKept : w.saved}</p>
                  <div className="wh-row">
                    <a className="wh-btn wh-btn-soft" href={calendar} download="whisker-house-party.ics">{w.addCalendar}</a>
                    <button type="button" className="wh-btn wh-btn-ghost" onClick={() => { touched.current = true; setDone(false) }}>{w.change}</button>
                  </div>
                </div>
              )}
            </section>
          )}

          {entered && (
            <section className="wh-card wh-guests">
              <h2>{w.whoComing}</h2>
              <p className="wh-muted">{w.comingCount({ count: yesCount })}{maybeCount ? ` · ${w.maybeCount({ count: maybeCount })}` : ''}</p>
              {yes.length ? (
                <ul>
                  {yes.slice(0, 30).map((g) => (
                    <li key={g.id} className={g.id === actorId ? 'is-me' : ''}>
                      <KittenFace look={g.room ?? 'hall'} size={40} />
                      {g.id === actorId ? <span>{w.you}</span> : null}
                    </li>
                  ))}
                  {yes.length > 30 && <li className="wh-more">+{yes.length - 30}</li>}
                </ul>
              ) : (
                <p>{w.nobody}</p>
              )}
              <p className="wh-muted wh-small">{party.contact}</p>
            </section>
          )}
          {onUnlock && <button type="button" className="wh-link wh-unlock" onClick={onUnlock}>{w.unlock}</button>}
        </div>
      </div>
    </div>
  )
}

const CSS = `
.wh-root {
  --wh-display: 'Fredoka', 'Figtree', system-ui, sans-serif;
  --wh-text: 'Figtree', system-ui, sans-serif;
  --wh-ease: cubic-bezier(.22, 1, .36, 1);
  min-height: 100vh;
  background:
    radial-gradient(1200px 500px at 10% -10%, var(--inv-pink), transparent 60%),
    radial-gradient(900px 500px at 110% 10%, var(--inv-lilac), transparent 60%),
    hsl(var(--background));
  color: hsl(var(--foreground));
  font-family: var(--wh-text);
  font-size: 16px;
  line-height: 1.5;
}
.wh-root *, .wh-root *::before, .wh-root *::after { box-sizing: border-box; }
.wh-root :where(button, input, textarea) { font: inherit; color: inherit; }
.wh-root :focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 2px; }
.wh-wrap { max-width: 1120px; margin: 0 auto; padding: 16px; display: grid; gap: 16px; }
@media (min-width: 900px) {
  .wh-wrap { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); align-items: start; gap: 28px; padding: 28px; }
  .wh-stagecol { position: sticky; top: 20px; }
}
.wh-stage { position: relative; aspect-ratio: 6 / 5; border-radius: 28px; overflow: hidden; background: linear-gradient(180deg, var(--inv-sky-deep), var(--inv-sky) 70%); box-shadow: 0 24px 60px -36px hsl(var(--overlay) / .45), inset 0 0 0 1px hsl(var(--border)); }
.wh-stage svg { display: block; width: 100%; height: 100%; }
.wh-roomtag { position: absolute; left: 14px; top: 12px; margin: 0; padding: 4px 12px; border-radius: 999px; background: hsl(var(--card) / .9); color: hsl(var(--foreground)); font: 600 14px var(--wh-display); animation: wh-pop .4s var(--wh-ease); }
.wh-sound { position: absolute; right: 12px; top: 10px; width: 38px; height: 38px; display: grid; place-items: center; border: 0; border-radius: 50%; background: hsl(var(--card) / .9); color: hsl(var(--foreground)); cursor: pointer; }
.wh-sound[aria-pressed='true'] { background: var(--inv-cta); color: var(--inv-cta-text); }
.wh-shrink { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
.wh-shrink p { margin: 0; padding: 8px 18px; border-radius: 999px; background: hsl(var(--card) / .92); font: 600 18px var(--wh-display); animation: wh-pop .5s var(--wh-ease) both; }
.wh-shrink i { position: absolute; left: 50%; top: 50%; font-style: normal; font-size: 22px; color: var(--inv-gold); transform: rotate(var(--a)) translateY(0); animation: wh-spark 1.3s var(--wh-ease) var(--d) both; }
.wh-shrink i:nth-child(odd) { color: var(--inv-rose); font-size: 16px; }
.wh-dots { display: flex; justify-content: center; flex-wrap: wrap; gap: 2px; margin-top: 10px; }
.wh-dots button { padding: 3px; border: 2px solid transparent; border-radius: 50%; background: none; cursor: pointer; transition: transform .2s var(--wh-ease), border-color .2s; }
.wh-dots button:hover { transform: translateY(-2px); }
.wh-dots button[aria-current='step'] { border-color: var(--inv-cta); }
.wh-side { display: grid; gap: 16px; }
.wh-cover { padding: 8px 4px; animation: wh-rise .6s var(--wh-ease) both; }
.wh-kicker { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.wh-title { margin: 6px 0 10px; font: 600 clamp(40px, 9vw, 64px)/1 var(--wh-display); letter-spacing: -.01em; color: var(--inv-roof-deep); }
.wh-lead { margin: 0 0 20px; font-size: 18px; max-width: 34ch; }
.wh-muted { color: hsl(var(--muted-foreground)); }
.wh-small { font-size: 14px; }
.wh-card { padding: 20px; border-radius: 24px; background: hsl(var(--card)); color: hsl(var(--card-foreground, var(--foreground))); box-shadow: 0 1px 0 hsl(var(--border)), 0 18px 40px -32px hsl(var(--overlay) / .5); animation: wh-rise .5s var(--wh-ease) both; }
.wh-card h2 { margin: 0; font: 600 26px/1.15 var(--wh-display); color: var(--inv-roof-deep); }
.wh-who { display: flex; gap: 12px; align-items: center; }
.wh-says { margin: 14px 0 0; padding: 12px 14px; border-radius: 16px 16px 16px 4px; background: var(--inv-pink); font: 500 17px/1.4 var(--wh-display); }
.wh-says span { display: block; margin-bottom: 2px; font: 600 12px var(--wh-text); letter-spacing: .04em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.wh-info { margin-top: 12px; }
.wh-info p { margin: 0 0 8px; }
.wh-big { font: 600 20px/1.25 var(--wh-display); }
.wh-nav { display: flex; justify-content: space-between; gap: 10px; margin-top: 16px; }
.wh-nav .wh-btn { flex: 1; }
.wh-link { display: block; margin: 10px auto 0; border: 0; background: none; color: hsl(var(--muted-foreground)); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; font-size: 14px; }
.wh-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 10px 20px; border: 0; border-radius: 999px; background: var(--inv-cta); color: var(--inv-cta-text); box-shadow: 0 8px 18px -10px var(--inv-cta); font: 600 16px var(--wh-display); text-decoration: none; cursor: pointer; transition: transform .15s, filter .2s; }
.wh-btn:hover { filter: brightness(1.06); }
.wh-btn:active { transform: scale(.97); }
.wh-btn:disabled { opacity: .5; cursor: default; }
.wh-btn-big { min-height: 54px; padding: 12px 28px; font-size: 18px; }
.wh-btn-soft { background: var(--inv-lilac); color: hsl(var(--foreground)); box-shadow: none; }
.wh-btn-ghost { background: transparent; color: hsl(var(--foreground)); box-shadow: inset 0 0 0 1.5px hsl(var(--border)); }
.wh-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.wh-glance .wh-count { margin: 4px 0 8px; font: 600 18px var(--wh-display); color: var(--inv-rose); }
.wh-glance dl { margin: 0; display: grid; gap: 0; }
.wh-glance dl div { display: grid; grid-template-columns: 90px 1fr; gap: 10px; padding: 10px 0; border-top: 1px solid hsl(var(--border)); }
.wh-glance dt { font-weight: 600; color: hsl(var(--muted-foreground)); font-size: 14px; }
.wh-glance dd { margin: 0; }
.wh-rsvp { scroll-margin-top: 16px; }
.wh-form { display: grid; gap: 18px; margin-top: 16px; }
.wh-field { display: grid; gap: 8px; }
.wh-field > span, .wh-label { font-weight: 600; }
.wh-field small, .wh-label small { font-weight: 400; color: hsl(var(--muted-foreground)); }
.wh-input { width: 100%; padding: 13px 14px; border-radius: 14px; border: 1.5px solid hsl(var(--border)); background: hsl(var(--background)); font-size: 16px; }
.wh-input:focus { outline: none; border-color: var(--inv-cta); }
textarea.wh-input { resize: vertical; min-height: 84px; }
.wh-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.wh-choice button, .wh-chips button { padding: 12px 8px; border-radius: 14px; border: 1.5px solid hsl(var(--border)); background: hsl(var(--background)); font-weight: 600; cursor: pointer; transition: background .2s, border-color .2s, transform .15s; }
.wh-choice button[aria-pressed='true'], .wh-chips button[aria-pressed='true'] { background: var(--inv-pink); border-color: var(--inv-rose); }
.wh-choice button:active, .wh-chips button:active { transform: scale(.97); }
.wh-group { display: grid; gap: 8px; padding: 14px; border-radius: 18px; background: hsl(var(--muted) / .6); animation: wh-rise .35s var(--wh-ease) both; }
.wh-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.wh-chips button { padding: 8px 14px; border-radius: 999px; }
.wh-counter { display: flex; align-items: center; justify-content: space-between; padding: 6px 6px 6px 14px; border-radius: 14px; background: hsl(var(--background)); }
.wh-counter > div { display: flex; align-items: center; gap: 6px; }
.wh-counter button { width: 38px; height: 38px; border: 0; border-radius: 10px; background: var(--inv-lilac); font-size: 20px; cursor: pointer; }
.wh-counter button:disabled { opacity: .35; cursor: default; }
.wh-counter output { min-width: 26px; text-align: center; font-weight: 700; }
.wh-rooms { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
@media (min-width: 560px) { .wh-rooms { grid-template-columns: repeat(4, 1fr); } }
.wh-rooms button { display: grid; justify-items: center; gap: 2px; padding: 10px 6px; border-radius: 18px; border: 2px solid transparent; background: color-mix(in oklab, var(--tone) 55%, hsl(var(--background))); cursor: pointer; transition: transform .2s var(--wh-ease), border-color .2s; }
.wh-rooms button:hover { transform: translateY(-2px); }
.wh-rooms button[aria-pressed='true'] { border-color: var(--inv-roof-deep); background: var(--tone); }
.wh-rooms button[aria-pressed='true'] svg { animation: wh-hop .6s var(--wh-ease); }
.wh-rooms b { font: 600 15px var(--wh-display); }
.wh-rooms small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.wh-error { margin: 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--destructive) / .12); color: hsl(var(--destructive)); font-weight: 500; }
.wh-done { position: relative; display: grid; justify-items: center; text-align: center; overflow: hidden; }
.wh-done h2 { margin-top: 4px; font-size: 30px; }
.wh-done > p { margin: 8px 0 0; max-width: 32ch; }
.wh-dance { animation: wh-dance 1.1s ease-in-out infinite; transform-origin: 50% 100%; }
.wh-confetti { position: absolute; inset: 0; pointer-events: none; }
.wh-confetti i { position: absolute; top: -12px; left: var(--x); width: 8px; height: 12px; border-radius: 3px; background: var(--c); animation: wh-fall 2.4s ease-in var(--d) both; }
.wh-summary { width: 100%; margin: 16px 0 0; padding: 4px 14px; border-radius: 16px; background: hsl(var(--muted) / .6); text-align: left; }
.wh-summary div { display: flex; justify-content: space-between; gap: 14px; padding: 9px 0; font-size: 15px; }
.wh-summary div + div { border-top: 1px solid hsl(var(--border)); }
.wh-summary dt { color: hsl(var(--muted-foreground)); }
.wh-summary dd { margin: 0; text-align: right; font-weight: 600; }
.wh-guests ul { list-style: none; margin: 12px 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px 8px; }
.wh-guests li { display: grid; justify-items: center; gap: 2px; width: 62px; font-size: 13px; font-weight: 600; text-align: center; animation: wh-pop .4s var(--wh-ease) both; }
.wh-guests li span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wh-guests li.is-me span { color: var(--inv-rose); }
.wh-guests .wh-more { align-self: center; font-size: 15px; color: hsl(var(--muted-foreground)); }
@keyframes wh-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes wh-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes wh-spark { 0% { opacity: 0; transform: rotate(var(--a)) translateY(0) scale(.4); } 30% { opacity: 1; } 100% { opacity: 0; transform: rotate(var(--a)) translateY(-150px) scale(1.2); } }
@keyframes wh-hop { 0%, 100% { transform: none; } 40% { transform: translateY(-8px) rotate(-6deg); } }
@keyframes wh-dance { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg) translateY(-4px); } }
@keyframes wh-fall { 0% { opacity: 0; transform: translateY(0) rotate(0); } 10% { opacity: 1; } 100% { opacity: 0; transform: translateY(420px) rotate(540deg); } }
@media (prefers-reduced-motion: reduce) {
  .wh-root *, .wh-root *::before, .wh-root *::after { animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}
`
