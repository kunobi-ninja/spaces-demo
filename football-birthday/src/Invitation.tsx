import * as React from 'react'
import { useStore, useStoreStatus, edit } from 'kunobi'
import type { FootballBirthdaySquadStore } from '../types/football-birthday-squad.store'
import { STORE, POSITIONS, PALETTE, SHARED_STYLE, Pitch, Scoreboard, Shirt, Stepper, calendarHref, firstName, formats, mapHref, rsvpDeadline, toPlayers, until, useNow } from './shared'
import type { Party, Position, Rsvp, Status } from './shared'

/*
 * The invitation a guest opens from a web link: the stadium lights switch on, a match ticket
 * tears off, the scoreboard says it all; then the match details, the call-up (the reply) and
 * the line-up of everyone coming. A guest's reply is their own row of the LiveStore. Guests never
 * see who else is coming: of the others the store's rules give only the answer, position and shirt
 * number, so the line-up shows their shirts without names.
 */

type Stage = 'stadium' | 'torn' | 'open'
type Form = { name: string; rsvp: Rsvp | ''; position: Position | ''; number: number | null; adults: number; kids: number; veggie: number; glutenFree: number; allergy: string; message: string }

const EMPTY: Form = { name: '', rsvp: '', position: '', number: null, adults: 1, kids: 1, veggie: 0, glutenFree: 0, allergy: '', message: '' }
const NUMBERS = Array.from({ length: 23 }, (_, i) => i + 1)

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/* ---------- sound: synthesized, off until the guest turns it on ---------- */

function useSound() {
  const [on, setOn] = React.useState(false)
  const ctx = React.useRef<AudioContext | null>(null)
  const audio = () => {
    if (!ctx.current) {
      const AC = (window as any).AudioContext ?? (window as any).webkitAudioContext
      if (!AC) return null
      ctx.current = new AC()
    }
    return ctx.current
  }
  React.useEffect(() => () => void ctx.current?.close(), [])
  const whistle = () => {
    const ac = on ? audio() : null
    if (!ac) return
    const t = ac.currentTime
    for (const [start, len] of [[0, 0.18], [0.26, 0.5]]) {
      const osc = ac.createOscillator()
      const lfo = ac.createOscillator()
      const depth = ac.createGain()
      const gain = ac.createGain()
      osc.frequency.value = 2900
      lfo.frequency.value = 38
      depth.gain.value = 140
      lfo.connect(depth).connect(osc.frequency)
      gain.gain.setValueAtTime(0, t + start)
      gain.gain.linearRampToValueAtTime(0.08, t + start + 0.02)
      gain.gain.setValueAtTime(0.08, t + start + len - 0.04)
      gain.gain.linearRampToValueAtTime(0, t + start + len)
      osc.connect(gain).connect(ac.destination)
      osc.start(t + start)
      lfo.start(t + start)
      osc.stop(t + start + len)
      lfo.stop(t + start + len)
    }
  }
  const roar = () => {
    const ac = on ? audio() : null
    if (!ac) return
    const t = ac.currentTime + 0.5
    const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ac.createBufferSource()
    noise.buffer = buffer
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 700
    band.Q.value = 0.6
    const gain = ac.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.22, t + 0.35)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.9)
    noise.connect(band).connect(gain).connect(ac.destination)
    noise.start(t)
    noise.stop(t + 2)
  }
  const toggle = () => {
    const next = !on
    setOn(next)
    if (next) void audio()?.resume()
  }
  return { on, toggle, whistle, roar }
}

/* ---------- the opening ---------- */

const TOWERS = [10, 32, 68, 90]

/** The stadium at night: four floodlights switch on one by one over a crowd doing the wave. */
function Stadium({ lit }: { lit: boolean }) {
  return (
    <div className={`fb-stadium${lit ? ' is-lit' : ''}`} aria-hidden="true">
      {TOWERS.map((x, i) => (
        <div key={x} className="fb-tower" style={{ left: `${x}%`, ['--i' as any]: i, ['--tilt' as any]: `${(50 - x) * 0.55}deg` }}>
          <span className="fb-beam" />
          <span className="fb-mast" />
          <span className="fb-lamp">
            <i />
            <i />
            <i />
          </span>
        </div>
      ))}
      <div className="fb-stands">
        <span className="fb-crowd" />
      </div>
      <div className="fb-grass">
        <span className="fb-grass-line" />
        <span className="fb-grass-circle" />
      </div>
    </div>
  )
}

function Ticket({ party, w, torn, onTear, locale }: { party: Party; w: any; torn: boolean; onTear: () => void; locale: string }) {
  const f = formats(party, locale)
  return (
    <div className={`fb-ticket${torn ? ' is-torn' : ''}`}>
      <div className="fb-ticket-main">
        <div className="fb-ticket-kicker">{w.ticketKicker}</div>
        <div className="fb-ticket-title">{w.ticketTitle({ name: party.name, age: party.age })}</div>
        <div className="fb-ticket-grid">
          <span>{w.kickoff}</span>
          <b>
            {f.shortDay} · {f.time(party.start)}
          </b>
          <span>{w.stadium}</span>
          <b>{party.stadium}</b>
          <span>{w.gate}</span>
          <b>{party.gate}</b>
        </div>
      </div>
      <button type="button" className="fb-ticket-stub" onClick={onTear} disabled={torn} aria-label={w.tearAria}>
        <span className="fb-stub-admit">{w.admitOne}</span>
        <span className="fb-stub-seat">#{party.age}</span>
        <span className="fb-stub-tear">{w.tearHere}</span>
      </button>
    </div>
  )
}

/* ---------- the page ---------- */

export function Invitation({ party, w, locale }: { party: Party; w: any; locale: string }) {
  const live = useStore(STORE) as FootballBirthdaySquadStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as Status
  const open = status.status === 'open' || status.status === 'paused'
  const actor = status.status === 'open' ? status.actor : undefined
  const visitor = actor?.kind === 'visitor'
  const canSave = status.status === 'open' && !!status.canEdit && visitor && !!actor?.id
  const preview = !visitor && !!status.canEdit
  const players = React.useMemo(() => toPlayers(open ? live : undefined), [open, live])
  const mine = visitor && actor ? live?.players?.[actor.id] : undefined

  const [stage, setStage] = React.useState<Stage>('stadium')
  const [lit, setLit] = React.useState(false)
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [sent, setSent] = React.useState<null | { saved: boolean }>(null)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const sound = useSound()
  const top = React.useRef<HTMLDivElement>(null)
  const timers = React.useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, reducedMotion() ? 0 : ms))
  React.useEffect(() => {
    later(() => setLit(true), 500)
    return () => timers.current.forEach(clearTimeout)
  }, [])

  // A guest who replied before sees their call-up filled in.
  const filled = React.useRef(false)
  React.useEffect(() => {
    if (filled.current || !mine?.name) return
    filled.current = true
    setForm({ name: mine.name ?? '', rsvp: (mine.rsvp ?? '') as Rsvp, position: (mine.position ?? '') as Position, number: mine.number ?? null, adults: mine.adults ?? 1, kids: mine.kids ?? 0, veggie: mine.veggie ?? 0, glutenFree: mine.glutenFree ?? 0, allergy: mine.allergy ?? '', message: mine.message ?? '' })
  }, [mine])

  const tear = () => {
    if (stage !== 'stadium') return
    sound.whistle()
    sound.roar()
    setStage('torn')
    later(() => setStage('open'), 3200)
  }
  const enter = () => {
    setStage('open')
    timers.current.forEach(clearTimeout)
  }

  const now = useNow()
  const kick = until(new Date(party.start).getTime(), now)
  const deadline = until(rsvpDeadline(party), now)
  const f = formats(party, locale)
  const calTitle = w.calendarTitle({ name: party.name })
  const cal = calendarHref(party, calTitle, w.calendarDetails({ name: party.name, gate: party.gate }))

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((s) => ({ ...s, [key]: value }))
  const playing = form.rsvp === 'yes' || form.rsvp === 'maybe'
  const heads = form.adults + form.kids
  const taken = new Map<number, string>([[party.captain.number, party.name]])
  for (const p of players) if (p.id !== actor?.id && p.rsvp !== 'no') taken.set(p.number, '')

  const send = async () => {
    const name = form.name.trim()
    if (!name) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (playing && !form.position) return setError(w.errPosition)
    if (playing && !form.number) return setError(w.errNumber)
    if (playing && heads === 0) return setError(w.errHeads)
    if (playing && form.veggie + form.glutenFree > heads) return setError(w.errFood({ count: heads }))
    const row = {
      name,
      rsvp: form.rsvp,
      position: (form.position || 'midfielder') as Position,
      number: form.number ?? 99,
      adults: playing ? form.adults : 0,
      kids: playing ? form.kids : 0,
      veggie: playing ? form.veggie : 0,
      glutenFree: playing ? form.glutenFree : 0,
      allergy: playing ? form.allergy.trim() : '',
      message: form.message.trim(),
    }
    setError('')
    if (!canSave) {
      // In Kunobi itself (the host trying the page) the call-up is shown, not saved.
      if (preview) {
        setSent({ saved: false })
        top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      return setError(status.status === 'opening' ? w.errConnecting : w.errReadOnly)
    }
    setSaving(true)
    const id = actor!.id
    const result: any = await Promise.resolve(edit(STORE, (d: any) => void (d.players[id] = row))).catch(() => ({ status: 'failed' }))
    setSaving(false)
    if (!['applied', 'unchanged', 'duplicate'].includes(result?.status)) return setError(w.errSave)
    setSent({ saved: true })
    sound.whistle()
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const totals = status.totals
  const coming = totals?.coming ?? players.filter((p) => p.rsvp === 'yes').length
  const maybe = totals?.maybe ?? players.filter((p) => p.rsvp === 'maybe').length
  const kids = totals?.kids ?? players.filter((p) => p.rsvp === 'yes').reduce((n, p) => n + p.kids, 0)
  const me = actor?.id
  const withPreview = sent && !sent.saved && form.name ? [...players, { id: 'preview', name: form.name, first: firstName(form.name), rsvp: form.rsvp || 'yes', position: form.position || 'midfielder', number: form.number ?? 99, adults: 0, kids: 0, veggie: 0, glutenFree: 0, allergy: '', message: '' } as any] : players
  // Only the guest's own shirt carries a name; the others are shirts and numbers.
  const shown = withPreview.map((p) => (p.id === me || p.id === 'preview' ? p : { ...p, name: '', first: '' }))

  return (
    <div className="fb fb-inv" ref={top}>
      <style>{PALETTE + SHARED_STYLE + STYLE}</style>
      {stage !== 'open' && (
      <button type="button" className="fb-sound" onClick={sound.toggle} aria-pressed={sound.on} aria-label={sound.on ? w.soundOff : w.soundOn}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {sound.on ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
        </svg>
        <span>{sound.on ? w.soundIsOn : w.soundIsOff}</span>
      </button>
      )}

      {stage !== 'open' && (
        <section className={`fb-opening${lit ? ' is-lit' : ''}${stage === 'torn' ? ' is-torn' : ''}`}>
          <Stadium lit={lit} />
          <div className="fb-roar" aria-hidden="true">
            {w.roar.map((word: string, i: number) => (
              <span key={i} style={{ ['--i' as any]: i }}>
                {word}
              </span>
            ))}
          </div>
          <div className="fb-opening-body">
            <p className="fb-from">{w.from({ name: party.name })}</p>
            {stage === 'stadium' ? (
              <>
                <Ticket party={party} w={w} torn={false} onTear={tear} locale={locale} />
                <p className="fb-hint">{w.tearHint}</p>
              </>
            ) : (
              <div className="fb-reveal">
                <Ticket party={party} w={w} torn onTear={tear} locale={locale} />
                <div className="fb-reveal-board">
                  <Scoreboard party={party} />
                  <p className="fb-final">{w.finalWhistle}</p>
                  <button type="button" className="fb-btn is-flood" onClick={enter}>
                    {w.enter}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {stage === 'open' && (
        <div className="fb-open">
          <header className="fb-hero">
            <Scoreboard party={party} compact />
            <p className="fb-kicker">{w.youreCalledUp}</p>
            <h1>{w.heroTitle({ name: party.name, age: party.age })}</h1>
            <p className="fb-lead">{w.heroLead({ name: party.name })}</p>
            {!kick.over && (
              <div className="fb-clock" aria-label={w.kickoffIn}>
                <span>{w.kickoffIn}</span>
                <b>{kick.days}</b>
                <small>{w.days}</small>
                <b>{kick.hours}</b>
                <small>{w.hours}</small>
                <b>{kick.minutes}</b>
                <small>{w.minutes}</small>
              </div>
            )}
          </header>

          <div className="fb-columns">
            <div className="fb-main">
              {sent ? (
                <Confirmation party={party} form={form} saved={sent.saved} w={w} f={f} cal={cal} onChange={() => setSent(null)} />
              ) : null}

              <section className="fb-card fb-details" aria-labelledby="fb-details-h">
                <h2 id="fb-details-h">{w.matchDetails}</h2>
                <dl>
                  <div>
                    <dt>{w.kickoff}</dt>
                    <dd>
                      <b className="fb-cap">{f.day}</b>
                      <span>
                        {f.time(party.start)} – {f.time(party.end)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>{w.stadium}</dt>
                    <dd>
                      <b>{party.stadium}</b>
                      <span>{party.address}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>{w.gate}</dt>
                    <dd>
                      <b>{party.gate}</b>
                    </dd>
                  </div>
                  <div>
                    <dt>{w.kit}</dt>
                    <dd>
                      <span>{party.kit}</span>
                    </dd>
                  </div>
                </dl>
                <div className="fb-actions">
                  <a className="fb-btn" href={cal} download={`${party.name.toLowerCase()}-birthday.ics`}>
                    <CalendarIcon /> {w.addCalendar}
                  </a>
                  <a className="fb-btn is-ghost" href={mapHref(party)} target="_blank" rel="noreferrer">
                    <PinIcon /> {w.directions}
                  </a>
                </div>
              </section>

              <section className="fb-card" aria-labelledby="fb-plan-h">
                <h2 id="fb-plan-h">{w.gamePlan}</h2>
                <ol className="fb-plan">
                  {party.program.map((p) => (
                    <li key={p.time}>
                      <time>{p.time}</time>
                      <span>{p.what}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {!sent && (
                <section className="fb-card fb-callup" id="call-up" aria-labelledby="fb-callup-h">
                  <h2 id="fb-callup-h">{mine ? w.callUpAgain : w.callUp}</h2>
                  <p className="fb-muted">{deadline.over ? w.deadlinePassed : w.callUpLine({ date: f.rsvpBy })}</p>
                  <form className="fb-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <label className="fb-field">
                      <span>{w.yourName}</span>
                      <input className="fb-input" value={form.name} autoComplete="name" placeholder={w.namePlaceholder} onChange={(e) => set('name', e.target.value)} />
                    </label>

                    <fieldset className="fb-field">
                      <legend>{w.areYouIn}</legend>
                      <div className="fb-choices is-3">
                        {(['yes', 'maybe', 'no'] as const).map((r) => (
                          <button key={r} type="button" className={`fb-choice rsvp-${r}`} aria-pressed={form.rsvp === r} onClick={() => set('rsvp', r)}>
                            <b>{w.rsvp[r]}</b>
                            <small>{w.rsvpHint[r]}</small>
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    {playing && (
                      <>
                        <fieldset className="fb-field">
                          <legend>{w.pickPosition}</legend>
                          <div className="fb-choices is-4">
                            {POSITIONS.map((p) => (
                              <button key={p} type="button" className="fb-choice fb-pos" aria-pressed={form.position === p} onClick={() => set('position', p)}>
                                <Shirt number={form.position === p && form.number ? form.number : ''} position={p} size={40} />
                                <b>{w.pos[p]}</b>
                                <small>{w.posHint[p]}</small>
                              </button>
                            ))}
                          </div>
                        </fieldset>

                        <fieldset className="fb-field">
                          <legend>{w.pickNumber}</legend>
                          <div className="fb-numbers">
                            {NUMBERS.map((n) => {
                              const who = taken.get(n)
                              return (
                                <button key={n} type="button" className="fb-number" aria-pressed={form.number === n} disabled={who !== undefined} title={who !== undefined ? w.takenBy : undefined} onClick={() => set('number', n)}>
                                  {n}
                                </button>
                              )
                            })}
                          </div>
                          <small className="fb-muted">{w.numberHint}</small>
                        </fieldset>

                        <fieldset className="fb-field fb-group">
                          <legend>{w.whoComes}</legend>
                          <Stepper label={w.kids} value={form.kids} onChange={(n) => set('kids', n)} />
                          <Stepper label={w.adults} value={form.adults} onChange={(n) => set('adults', n)} />
                        </fieldset>

                        <fieldset className="fb-field fb-group">
                          <legend>{w.food}</legend>
                          <Stepper label={w.veggie} hint={w.howMany({ count: heads })} value={form.veggie} max={heads} onChange={(n) => set('veggie', n)} />
                          <Stepper label={w.glutenFree} hint={w.howMany({ count: heads })} value={form.glutenFree} max={heads} onChange={(n) => set('glutenFree', n)} />
                          <label className="fb-field">
                            <span>
                              {w.allergy} <small className="fb-muted">{w.optional}</small>
                            </span>
                            <input className="fb-input" value={form.allergy} placeholder={w.allergyPlaceholder} onChange={(e) => set('allergy', e.target.value)} />
                          </label>
                        </fieldset>
                      </>
                    )}

                    <label className="fb-field">
                      <span>
                        {w.message({ name: party.name })} <small className="fb-muted">{w.optional}</small>
                      </span>
                      <textarea className="fb-input" rows={3} value={form.message} placeholder={w.messagePlaceholder} onChange={(e) => set('message', e.target.value)} />
                    </label>

                    {error && (
                      <p className="fb-error" role="alert">
                        {error}
                      </p>
                    )}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="fb-btn is-big" onClick={send} disabled={saving}>
                      {saving ? w.saving : w.sign}
                    </button>
                    {preview && <p className="fb-note">{w.previewNote}</p>}
                  </form>
                </section>
              )}
            </div>

            <aside className="fb-side">
              <section className="fb-card" aria-labelledby="fb-lineup-h">
                <div className="fb-card-head">
                  <h2 id="fb-lineup-h">{w.lineup}</h2>
                  <span className="fb-pill">{w.comingCount({ count: coming })}</span>
                </div>
                <p className="fb-muted fb-small">{w.lineupLine({ maybe, kids })}</p>
                <Pitch party={party} players={shown} w={w} highlight={sent && !sent.saved ? 'preview' : me} empty={status.status === 'opening' ? w.connecting : undefined} />
              </section>
            </aside>
          </div>
          <p className="fb-foot">{w.foot}</p>
        </div>
      )}
    </div>
  )
}

function Confirmation({ party, form, saved, w, f, cal, onChange }: { party: Party; form: Form; saved: boolean; w: any; f: ReturnType<typeof formats>; cal: string; onChange: () => void }) {
  const first = firstName(form.name)
  const playing = form.rsvp === 'yes' || form.rsvp === 'maybe'
  return (
    <section className="fb-card fb-done" aria-live="polite">
      <div className="fb-confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ ['--i' as any]: i }} />
        ))}
      </div>
      {playing ? (
        <div className="fb-done-shirt">
          <Shirt number={form.number ?? ''} position={(form.position || 'midfielder') as Position} size={132} glow />
          <span className="fb-done-back">{first}</span>
        </div>
      ) : (
        <div className="fb-done-ball" aria-hidden="true">
          <Ball />
        </div>
      )}
      <h2>{form.rsvp === 'yes' ? w.doneYes({ name: first }) : form.rsvp === 'maybe' ? w.doneMaybe({ name: first }) : w.doneNo({ name: first })}</h2>
      <p>{form.rsvp === 'no' ? w.doneNoLine({ name: party.name }) : w.doneLine({ day: f.day, time: f.time(party.start), position: w.pos[form.position || 'midfielder'], number: form.number })}</p>
      {!saved && <p className="fb-note">{w.previewSaved}</p>}
      <div className="fb-actions">
        {form.rsvp !== 'no' && (
          <a className="fb-btn" href={cal} download={`${party.name.toLowerCase()}-birthday.ics`}>
            <CalendarIcon /> {w.addCalendar}
          </a>
        )}
        <button type="button" className="fb-btn is-ghost" onClick={onChange}>
          {w.changeReply}
        </button>
      </div>
    </section>
  )
}

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
)
const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="9.5" r="2.5" fill="currentColor" />
  </svg>
)
const Ball = () => (
  <svg viewBox="-50 -50 100 100" width="110" height="110">
    <circle r="46" className="fb-ball" />
    <polygon points="0,-16 15,-5 9,13 -9,13 -15,-5" className="fb-ball-patch" />
    {[0, 72, 144, 216, 288].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <line x1="0" y1="-16" x2="0" y2="-34" className="fb-ball-seam" />
        <polygon points="-9,-46 9,-46 12,-36 0,-30 -12,-36" className="fb-ball-patch" />
      </g>
    ))}
  </svg>
)

const STYLE = `
.fb-inv { position: relative; width: 100%; max-width: 1120px; margin: 0 auto; padding: 0 0 48px; }
.fb-sound { position: absolute; top: 12px; right: 12px; z-index: 5; display: inline-flex; align-items: center; gap: 6px; border-radius: 99px; padding: 7px 12px; border: 1px solid color-mix(in oklab, var(--inv-chalk) 30%, transparent); background: color-mix(in oklab, var(--inv-night) 70%, transparent); color: var(--inv-chalk); font: 600 12px Figtree, sans-serif; cursor: pointer; backdrop-filter: blur(6px); }

/* opening */
.fb-opening { position: relative; overflow: hidden; min-height: min(100svh, 820px); border-radius: 0 0 28px 28px; background: radial-gradient(120% 70% at 50% 0%, var(--inv-night-soft), var(--inv-night) 70%); color: var(--inv-chalk); display: flex; flex-direction: column; justify-content: flex-end; }
.fb-stadium { position: absolute; inset: 0; }
.fb-tower { position: absolute; top: 6%; width: 0; height: 64%; z-index: 1; }
.fb-mast { position: absolute; left: -1px; top: 18px; width: 2px; bottom: 0; background: color-mix(in oklab, var(--inv-chalk) 22%, transparent); }
.fb-lamp { position: absolute; left: -22px; top: 0; width: 44px; height: 20px; border-radius: 5px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; background: color-mix(in oklab, var(--inv-chalk) 14%, transparent); }
.fb-lamp i { border-radius: 3px; background: color-mix(in oklab, var(--inv-chalk) 22%, transparent); transition: background .12s, box-shadow .3s; transition-delay: calc(.2s + var(--i) * 300ms); }
.fb-beam { position: absolute; left: -60px; top: 10px; width: 120px; height: 120%; transform-origin: 50% 0; transform: rotate(var(--tilt)); clip-path: polygon(42% 0, 58% 0, 100% 100%, 0 100%); background: linear-gradient(180deg, color-mix(in oklab, var(--inv-flood) 35%, var(--inv-chalk)), transparent 85%); opacity: 0; transition: opacity .6s ease-out; transition-delay: calc(.2s + var(--i) * 300ms); }
.fb-stadium.is-lit .fb-lamp i { background: color-mix(in oklab, var(--inv-flood) 40%, var(--inv-chalk)); box-shadow: 0 0 14px 4px var(--inv-flood-glow); }
.fb-stadium.is-lit .fb-beam { opacity: .34; animation: fb-flicker 1.4s ease-out calc(.2s + var(--i) * 300ms) 1 both; }
.fb-stands { position: absolute; left: 0; right: 0; top: 30%; height: 22%; overflow: hidden; background: color-mix(in oklab, var(--inv-night) 82%, var(--inv-chalk)); border-radius: 50% 50% 0 0 / 14px 14px 0 0; }
.fb-crowd { position: absolute; inset: 8px 0 0; background: radial-gradient(circle 3.4px at 5.5px 4px, var(--inv-fwd) 85%, transparent), radial-gradient(circle 3.4px at 16.5px 4px, var(--inv-flood) 85%, transparent), radial-gradient(circle 3.4px at 27.5px 4px, var(--inv-def) 85%, transparent), radial-gradient(circle 3.4px at 38.5px 4px, var(--inv-chalk) 85%, transparent), radial-gradient(circle 3.4px at 0px 12px, var(--inv-mid) 85%, transparent), radial-gradient(circle 3.4px at 11px 12px, var(--inv-chalk) 85%, transparent), radial-gradient(circle 3.4px at 22px 12px, var(--inv-fwd) 85%, transparent), radial-gradient(circle 3.4px at 33px 12px, var(--inv-def) 85%, transparent), radial-gradient(circle 3.4px at 44px 12px, var(--inv-mid) 85%, transparent); background-size: 44px 16px; }
.fb-crowd::before { content: ''; position: absolute; inset: 0; background: var(--inv-night); opacity: .78; transition: opacity 1s ease-out 1s; }
.fb-crowd::after { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 30%; background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--inv-chalk) 38%, transparent), transparent); transform: translateX(-100%); }
.fb-stadium.is-lit .fb-crowd::before { opacity: .12; }
.fb-stadium.is-lit .fb-crowd::after { animation: fb-wave 2.8s ease-in-out 1.6s infinite; }
.fb-grass { position: absolute; left: 0; right: 0; bottom: 0; top: 52%; background: repeating-linear-gradient(90deg, var(--inv-grass) 0 60px, var(--inv-grass-stripe) 60px 120px); overflow: hidden; }
.fb-grass::after { content: ''; position: absolute; inset: 0; background: var(--inv-night); opacity: .6; transition: opacity 1.2s ease-out .9s; }
.fb-stadium.is-lit .fb-grass::after { opacity: 0; }
.fb-grass-line { position: absolute; left: 0; right: 0; top: 16%; height: 2px; background: var(--inv-chalk-dim); }
.fb-grass-circle { position: absolute; left: 50%; top: 16%; width: 180px; height: 70px; border: 2px solid var(--inv-chalk-dim); border-radius: 50%; transform: translate(-50%, -50%); }
.fb-roar { position: absolute; inset: 20% 0 auto; z-index: 2; display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 18px; pointer-events: none; }
.fb-roar span { font: 800 clamp(20px, 6vw, 44px) Parkinsans, sans-serif; color: var(--inv-flood); opacity: 0; text-shadow: 0 0 18px var(--inv-flood-glow); }
.fb-opening.is-lit .fb-roar span { animation: fb-roar 2.6s ease-out calc(1.4s + var(--i) * 220ms) 1 both; }
.fb-opening.is-torn .fb-roar span { animation: fb-roar 2.2s ease-out calc(var(--i) * 160ms) 1 both; }
.fb-opening-body { position: relative; z-index: 2; padding: 0 16px 28px; display: grid; justify-items: center; gap: 12px; }
.fb-from { margin: 0; font: 600 13px Figtree, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--inv-chalk-dim); opacity: 0; }
.fb-opening.is-lit .fb-from { animation: fb-rise .6s ease-out 1.3s both; }
.fb-hint { margin: 0; font-size: 14px; color: var(--inv-chalk-dim); opacity: 0; }
.fb-opening.is-lit .fb-hint { animation: fb-rise .6s ease-out 2.2s both, fb-pulse 1.8s ease-in-out 3s infinite; }

.fb-ticket { display: flex; width: min(100%, 460px); filter: drop-shadow(0 18px 30px color-mix(in oklab, hsl(var(--overlay)) 60%, transparent)); opacity: 0; transform: translateY(60px) rotate(-3deg); }
.fb-opening.is-lit .fb-ticket { animation: fb-ticket-in .9s cubic-bezier(.2,1.2,.4,1) 1.6s both; }
.fb-ticket-main, .fb-ticket-stub { background: var(--inv-ticket); color: var(--inv-ticket-ink); }
.fb-ticket-main { flex: 1; padding: 16px 16px 14px 18px; border-radius: 14px 0 0 14px; position: relative; -webkit-mask: radial-gradient(circle 9px at 100% 0, transparent 98%, hsl(var(--foreground))) top right / 100% 51% no-repeat, radial-gradient(circle 9px at 100% 100%, transparent 98%, hsl(var(--foreground))) bottom right / 100% 51% no-repeat; mask: radial-gradient(circle 9px at 100% 0, transparent 98%, hsl(var(--foreground))) top right / 100% 51% no-repeat, radial-gradient(circle 9px at 100% 100%, transparent 98%, hsl(var(--foreground))) bottom right / 100% 51% no-repeat; }
.fb-ticket-kicker { font: 400 9px/1.6 "Press Start 2P", monospace; color: hsl(var(--primary)); text-transform: uppercase; }
.fb-ticket-title { font: 800 21px/1.15 Parkinsans, sans-serif; margin: 6px 0 10px; }
.fb-ticket-grid { display: grid; grid-template-columns: auto 1fr; gap: 3px 10px; font-size: 13px; }
.fb-ticket-grid span { color: hsl(var(--muted-foreground)); text-transform: uppercase; font-size: 10px; letter-spacing: .08em; align-self: center; }
.fb-ticket-stub { width: 96px; border: 0; border-left: 2px dashed color-mix(in oklab, var(--inv-ticket-ink) 35%, transparent); border-radius: 0 14px 14px 0; display: grid; align-content: center; justify-items: center; gap: 6px; padding: 12px 6px; cursor: pointer; font-family: inherit; transform-origin: 0 0;
  -webkit-mask: radial-gradient(circle 9px at 0 0, transparent 98%, hsl(var(--foreground))) top left / 100% 51% no-repeat, radial-gradient(circle 9px at 0 100%, transparent 98%, hsl(var(--foreground))) bottom left / 100% 51% no-repeat; mask: radial-gradient(circle 9px at 0 0, transparent 98%, hsl(var(--foreground))) top left / 100% 51% no-repeat, radial-gradient(circle 9px at 0 100%, transparent 98%, hsl(var(--foreground))) bottom left / 100% 51% no-repeat; }
.fb-ticket-stub:focus-visible { outline: 3px solid var(--inv-flood); outline-offset: 2px; }
.fb-stub-admit { font: 400 8px/1.5 "Press Start 2P", monospace; text-align: center; }
.fb-stub-seat { font: 800 30px Parkinsans, sans-serif; color: hsl(var(--primary)); }
.fb-stub-tear { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: 4px 8px; border-radius: 99px; background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); }
.fb-ticket-stub:not(:disabled) .fb-stub-tear { animation: fb-pulse 1.4s ease-in-out infinite; }
.fb-ticket.is-torn { opacity: 1; transform: none; animation: fb-shake .35s ease-out 1; }
.fb-ticket.is-torn .fb-ticket-stub { animation: fb-tear 1.1s cubic-bezier(.5,0,.7,.4) forwards; cursor: default; }
.fb-reveal { display: grid; justify-items: center; gap: 16px; width: 100%; }
.fb-opening .fb-reveal .fb-ticket.is-torn { animation: fb-shake .35s ease-out 1, fb-shrink .6s ease-in .9s forwards; }
.fb-reveal-board { display: grid; justify-items: center; gap: 12px; width: min(100%, 520px); animation: fb-drop .8s cubic-bezier(.2,1.3,.4,1) .7s both; }
.fb-reveal-board .fb-score { width: 100%; }
.fb-reveal-board .fb-digit { animation: fb-flip .5s ease-out 1.2s both; }
.fb-reveal-board .fb-digit + .fb-score-dash + .fb-digit { animation-delay: 1.45s; }
.fb-final { margin: 0; font: 800 18px Parkinsans, sans-serif; color: var(--inv-flood); text-align: center; }

/* open */
.fb-open { padding: 16px 16px 0; animation: fb-rise .6s ease-out both; }
.fb-hero { display: grid; justify-items: center; text-align: center; gap: 10px; padding: 18px 0 22px; }
.fb-hero .fb-score { width: min(100%, 440px); }
.fb-kicker { margin: 8px 0 0; font: 400 10px/1.6 "Press Start 2P", monospace; color: hsl(var(--primary)); text-transform: uppercase; }
.fb-hero h1 { font-size: clamp(32px, 8vw, 56px); font-weight: 800; }
.fb-lead { margin: 0; max-width: 34em; font-size: 17px; color: hsl(var(--muted-foreground)); }
.fb-clock { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; justify-content: center; padding: 8px 14px; border-radius: 99px; background: hsl(var(--muted)); font-size: 13px; }
.fb-clock > span { margin-right: 4px; color: hsl(var(--muted-foreground)); }
.fb-clock b { font: 800 20px Parkinsans, sans-serif; font-variant-numeric: tabular-nums; }
.fb-clock small { color: hsl(var(--muted-foreground)); margin-right: 6px; }

.fb-columns { display: grid; gap: 16px; }
.fb-main { display: grid; gap: 16px; align-content: start; min-width: 0; }
.fb-side { min-width: 0; }
@media (min-width: 900px) {
  .fb-columns { grid-template-columns: minmax(0, 1.15fr) minmax(320px, .85fr); align-items: start; }
  .fb-side { position: sticky; top: 16px; }
}
.fb-card { background: hsl(var(--card)); color: hsl(var(--card-foreground)); border: 1px solid hsl(var(--border)); border-radius: 20px; padding: 20px; display: grid; gap: 14px; }
.fb-card h2 { font-size: 22px; font-weight: 800; }
.fb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.fb-pill { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 99px; background: color-mix(in oklab, var(--inv-yes) 18%, transparent); color: var(--inv-yes); white-space: nowrap; }
.fb-small { font-size: 13px; margin: -6px 0 0; }
.fb-details dl { margin: 0; display: grid; gap: 12px; }
.fb-details dl > div { display: grid; grid-template-columns: 92px 1fr; gap: 10px; padding-bottom: 12px; border-bottom: 1px dashed hsl(var(--border)); }
.fb-details dl > div:last-child { border-bottom: 0; padding-bottom: 0; }
.fb-details dt { font: 400 9px/1.8 "Press Start 2P", monospace; color: hsl(var(--muted-foreground)); text-transform: uppercase; padding-top: 2px; }
.fb-details dd { margin: 0; display: grid; gap: 2px; }
.fb-cap::first-letter { text-transform: uppercase; }
.fb-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.fb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px 18px; border-radius: 14px; border: 1px solid transparent; background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); font: 700 15px Figtree, sans-serif; text-decoration: none; cursor: pointer; transition: transform .15s; }
.fb-btn:hover { transform: translateY(-1px); }
.fb-btn:disabled { opacity: .6; cursor: default; transform: none; }
.fb-btn.is-ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.fb-btn.is-flood { background: var(--inv-flood); color: hsl(var(--overlay)); }
.fb-btn.is-big { width: 100%; min-height: 54px; font-size: 17px; border-radius: 16px; }
.fb-plan { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fb-plan li { display: grid; grid-template-columns: 56px 1fr; gap: 10px; align-items: baseline; }
.fb-plan time { font: 800 15px Parkinsans, sans-serif; color: hsl(var(--primary)); font-variant-numeric: tabular-nums; }

.fb-form { display: grid; gap: 18px; }
.fb-field { display: grid; gap: 8px; border: 0; padding: 0; margin: 0; min-width: 0; }
.fb-field > span, .fb-field > legend { font-weight: 700; padding: 0; margin-bottom: 8px; }
.fb-field > span { margin-bottom: 0; }
.fb-input { width: 100%; font: 16px Figtree, sans-serif; padding: 12px 14px; border-radius: 12px; border: 1px solid hsl(var(--input)); background: hsl(var(--background)); color: hsl(var(--foreground)); resize: vertical; }
.fb-input:focus { outline: 2px solid hsl(var(--ring)); outline-offset: 1px; }
.fb-choices { display: grid; gap: 8px; }
.fb-choices.is-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.fb-choices.is-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 560px) { .fb-choices.is-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.fb-choice { display: grid; justify-items: center; align-content: start; gap: 4px; padding: 12px 8px; border-radius: 14px; border: 2px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); font-family: inherit; cursor: pointer; text-align: center; transition: border-color .15s, transform .15s, background .15s; }
.fb-choice b { font-size: 15px; }
.fb-choice small { font-size: 12px; color: hsl(var(--muted-foreground)); line-height: 1.25; }
.fb-choice[aria-pressed="true"] { border-color: hsl(var(--primary)); background: color-mix(in oklab, hsl(var(--primary)) 10%, hsl(var(--background))); transform: translateY(-2px); }
.fb-choice.rsvp-yes[aria-pressed="true"] { border-color: var(--inv-yes); background: color-mix(in oklab, var(--inv-yes) 12%, hsl(var(--background))); }
.fb-choice.rsvp-maybe[aria-pressed="true"] { border-color: var(--inv-maybe); background: color-mix(in oklab, var(--inv-maybe) 14%, hsl(var(--background))); }
.fb-numbers { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 6px; }
.fb-number { height: 44px; border-radius: 10px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); font: 800 16px Parkinsans, sans-serif; cursor: pointer; }
.fb-number[aria-pressed="true"] { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); border-color: hsl(var(--primary)); }
.fb-number:disabled { opacity: .3; text-decoration: line-through; cursor: not-allowed; }
.fb-group { padding: 12px 14px; border-radius: 14px; background: hsl(var(--muted)); gap: 2px; }
.fb-group > legend { float: left; width: 100%; margin-bottom: 4px; }
.fb-group .fb-field { margin-top: 8px; }
.fb-error { margin: 0; padding: 10px 12px; border-radius: 12px; background: color-mix(in oklab, hsl(var(--destructive)) 12%, transparent); color: hsl(var(--destructive)); font-weight: 600; }
.fb-note { margin: 0; font-size: 13px; color: hsl(var(--muted-foreground)); text-align: center; }

.fb-done { position: relative; overflow: hidden; justify-items: center; text-align: center; padding-top: 28px; border-color: hsl(var(--primary)); }
.fb-done h2 { font-size: 26px; }
.fb-done p { margin: 0; max-width: 30em; }
.fb-done-shirt { position: relative; display: grid; place-items: center; animation: fb-spin-in 1s cubic-bezier(.2,1.2,.4,1) both; }
.fb-done-back { position: absolute; top: 34px; font: 800 13px Parkinsans, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: hsl(var(--overlay)); }
.fb-done-ball { animation: fb-bounce 1.2s cubic-bezier(.3,0,.5,1) both; }
.fb-ball { fill: var(--inv-chalk); stroke: hsl(var(--overlay)); stroke-width: 2; }
.fb-ball-patch { fill: hsl(var(--overlay)); }
.fb-ball-seam { stroke: hsl(var(--overlay)); stroke-width: 2; }
.fb-confetti { position: absolute; inset: 0; pointer-events: none; }
.fb-confetti i { position: absolute; top: -10px; left: calc(var(--i) * 5.5% + 2%); width: 8px; height: 12px; border-radius: 2px; background: var(--inv-fwd); animation: fb-fall 2.4s ease-in calc(var(--i) * 70ms) 1 both; }
.fb-confetti i:nth-child(3n) { background: var(--inv-def); } .fb-confetti i:nth-child(3n+1) { background: var(--inv-flood); } .fb-confetti i:nth-child(4n) { background: var(--inv-yes); }
.fb-foot { text-align: center; font-size: 13px; color: hsl(var(--muted-foreground)); margin: 28px 0 0; }

@keyframes fb-wave { from { transform: translateX(-100%); } to { transform: translateX(440%); } }
@keyframes fb-flicker { 0% { opacity: 0; } 10% { opacity: .5; } 16% { opacity: .1; } 26%, 100% { opacity: .34; } }
@keyframes fb-roar { 0% { opacity: 0; transform: translateY(20px) scale(.6); } 25% { opacity: 1; transform: translateY(0) scale(1.08); } 70% { opacity: .9; } 100% { opacity: 0; transform: translateY(-30px) scale(1.2); } }
@keyframes fb-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes fb-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
@keyframes fb-ticket-in { from { opacity: 0; transform: translateY(60px) rotate(-3deg); } to { opacity: 1; transform: translateY(0) rotate(-1deg); } }
@keyframes fb-shake { 0% { transform: rotate(-1deg); } 30% { transform: rotate(1.5deg) translateX(-4px); } 60% { transform: rotate(-1deg) translateX(3px); } 100% { transform: none; } }
@keyframes fb-tear { 0% { transform: none; opacity: 1; } 25% { transform: rotate(8deg) translate(6px, 2px); } 100% { transform: rotate(48deg) translate(70px, 260px); opacity: 0; } }
@keyframes fb-shrink { to { opacity: 0; transform: scale(.8) translateY(-20px); height: 0; margin: -40px 0; } }
@keyframes fb-drop { from { opacity: 0; transform: translateY(-80px) scale(.9); } to { opacity: 1; transform: none; } }
@keyframes fb-flip { 0% { transform: rotateX(90deg); } 60% { transform: rotateX(-20deg); } 100% { transform: none; } }
@keyframes fb-spin-in { from { opacity: 0; transform: rotateY(180deg) scale(.4); } to { opacity: 1; transform: none; } }
@keyframes fb-bounce { 0% { transform: translateY(-120px); } 40% { transform: translateY(0) scaleY(.88); } 60% { transform: translateY(-36px); } 80% { transform: translateY(0) scaleY(.95); } 100% { transform: none; } }
@keyframes fb-fall { from { transform: translateY(0) rotate(0); opacity: 1; } to { transform: translateY(420px) rotate(540deg); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .fb-opening .fb-from, .fb-opening .fb-hint, .fb-opening .fb-ticket { opacity: 1; transform: none; }
  .fb-roar { display: none; }
}
`
