import * as React from 'react'
import { useStore, useStoreStatus, edit } from 'kunobi'
import type { DaisyBirthdayRepliesStore } from '../types/daisy-birthday-replies.store'
import { ART_CSS, Butterfly, DaisyCenter, DaisyDefs, Daisy, Garden, HUES, MiniDaisy, Petal, PETAL, PETALS, hueVar, useReducedMotion } from './art'
import { STORE, calendarFile, copyText, daysUntil, directions, firstName, googleCalendar, longDate, replies, shortDate, time, useChime, useNow, whatsapp } from './party'
import type { Party, Reply, Rsvp, StoreStatus } from './party'

/*
 * The invitation guests open from a web link: they pull the petals of a big daisy ("loves me,
 * loves me not…") until it blooms into the birthday, then find the details, add it to their
 * calendar, and reply. Each reply is the guest's own row of the `daisy-birthday-replies` store; a
 * yes plants a daisy (a maybe, a bud) in the shared garden everyone sees. Guests never see who
 * else is coming: of the others the store's rules give only each reply and flower tint, no name.
 */

// The page's words (see index.mdx `WORDS`), with placeholders already turned into functions.
type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  adults: number
  kids: number
  veg: number
  gf: number
  allergy: string
  message: string
  hue: string
}

const EMPTY: Form = { name: '', rsvp: '', adults: 1, kids: 0, veg: 0, gf: 0, allergy: '', message: '', hue: 'white' }
const fromReply = (r: Reply): Form => ({ name: r.name, rsvp: r.rsvp, adults: Math.max(1, r.adults), kids: r.kids, veg: r.veg, gf: r.gf, allergy: r.allergy, message: r.message, hue: r.hue })

function Counter({ label, value, min = 0, max = 20, onChange, less, more }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string }) {
  return (
    <div className="dz-counter">
      <span>{label}</span>
      <div className="dz-counter-ctrl">
        <button type="button" aria-label={`${less}: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`${more}: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

/** The cover: a daisy on its stem, petals to pull, and the phrase each pull reveals. */
function Cover({ party, w, onOpen, chime, reduced }: { party: Party; w: W; onOpen: () => void; chime: (n?: number, l?: number) => void; reduced: boolean }) {
  // Each petal pulled reveals the next words of the message; the last one opens the invitation.
  const phrases: string[] = party.age === 1 ? w.phrasesOne : w.phrases
  const plucks = phrases.length - 1
  const [plucked, setPlucked] = React.useState<number[]>([])
  const [bloom, setBloom] = React.useState(false)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, reduced ? Math.min(ms, 300) : ms))
  const pluck = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (bloom || plucked.length >= plucks) return
    const hit = (e.target as Element).closest?.('[data-petal]') as HTMLElement | null
    const free = PETALS.filter((p) => !plucked.includes(p.i))
    const chosen = hit && !plucked.includes(Number(hit.dataset.petal)) ? Number(hit.dataset.petal) : free[Math.floor(free.length / 2)]?.i
    if (chosen === undefined) return
    const next = [...plucked, chosen]
    setPlucked(next)
    chime(next.length, 0.5)
    if (next.length >= plucks) {
      later(() => {
        setBloom(true)
        ;[0, 2, 4, 7].forEach((n, k) => later(() => chime(n + 5, 1.2), k * 120))
      }, 650)
      later(onOpen, 1900)
    }
  }
  const n = plucked.length
  const phrase = phrases[Math.min(n, plucks)]
  return (
    <div className={`dz-cover ${bloom ? 'is-bloom' : ''}`}>
      <p className="dz-from">{w.from({ name: party.baby })}</p>
      <button type="button" className="dz-pluck" onClick={pluck} aria-label={w.pluckLabel({ count: n, total: plucks })}>
        <svg className="dz-big" viewBox="-60 -60 120 120" aria-hidden="true">
          <DaisyDefs id="dz-cover" />
          {PETALS.map((p) =>
            plucked.includes(p.i) ? (
              <g key={p.i} className="dz-fall" style={{ '--dx': `${p.dx}px`, '--spin': `${p.spin}deg` } as React.CSSProperties}>
                <Petal id="dz-cover" angle={p.angle} len={p.len} />
              </g>
            ) : (
              <g key={p.i} data-petal={p.i} className={`dz-keep ${p.i === 0 && n === 0 ? 'dz-hint-petal' : ''}`} style={{ '--ox': `${p.ox}px`, '--oy': `${p.oy}px` } as React.CSSProperties}>
                <Petal id="dz-cover" angle={p.angle} len={p.len} />
              </g>
            )
          )}
          <g className="dz-center">
            <DaisyCenter id="dz-cover" />
            <circle className="dz-wash" r="14" fill="var(--inv-butter)" opacity="0" />
          </g>
        </svg>
      </button>
      <div>
        <p className="dz-phrase" aria-live="polite"><span key={phrase}>{phrase}</span></p>
        <p className="dz-hint">{n ? w.pluckMore : w.pluckHint}</p>
      </div>
      <button type="button" className="dz-skip" onClick={onOpen}>{w.skip}</button>
    </div>
  )
}

/** Petals drifting down over the hero once, when the invitation opens. */
function Confetti() {
  return (
    <div className="dz-confetti" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 61) % 100}%`, animationDelay: `${(i % 8) * 0.22}s`, animationDuration: `${3.2 + (i % 5) * 0.5}s`, background: hueVar(HUES[i % HUES.length]) } as React.CSSProperties} />
      ))}
    </div>
  )
}

export function Invitation({ party, w, locale, onUnlock }: { party: Party; w: W; locale: string; onUnlock?: () => void }) {
  const data = useStore(STORE) as DaisyBirthdayRepliesStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as StoreStatus
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const chime = useChime(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>('cover')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [justPlanted, setJustPlanted] = React.useState(false)
  const [rsvpInView, setRsvpInView] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const gardenRef = React.useRef<HTMLElement>(null)
  const now = useNow()

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const mine = actorId ? all.find((r) => r.id === actorId) : undefined
  const showForm = !mine || editing

  React.useEffect(() => {
    const el = rsvpRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setRsvpInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const { tz, start } = { tz: party.timeZone, start: party.start }
  const when = longDate(start, locale, tz)
  const hours = w.fromTo({ start: time(start, locale, tz), end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(start, now)
  const calTitle = w.calendarTitle({ name: party.baby })
  const calText = party.welcome
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const total = form.adults + form.kids
  const setParty = (key: 'adults' | 'kids', value: number) =>
    setForm((f) => {
      const next = { ...f, [key]: value }
      const sum = next.adults + next.kids
      return { ...next, veg: Math.min(next.veg, sum), gf: Math.min(next.gf, sum) }
    })

  const coming = all.filter((r) => r.rsvp === 'yes')
  const sum = (key: 'adults' | 'kids') => coming.reduce((n, r) => n + r[key], 0)
  const adults = status.totals?.adults ?? sum('adults')
  const kids = status.totals?.kids ?? sum('kids')
  const families = status.totals?.coming ?? coming.length

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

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
    const result = (await edit(STORE, (draft: DaisyBirthdayRepliesStore) => {
      draft.guests[id] = {
        name: form.name.trim(),
        first: firstName(form.name),
        rsvp: form.rsvp as Rsvp,
        adults: going ? form.adults : 0,
        kids: going ? form.kids : 0,
        veg: going ? form.veg : 0,
        gf: going ? form.gf : 0,
        allergy: going ? form.allergy.trim() : '',
        message: form.message.trim(),
        hue: form.hue as never,
        at: new Date().toISOString(),
      }
    })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(result?.reason || w.notSaved)
    setEditing(false)
    setJustPlanted(true)
    ;[0, 2, 4, 5, 7].forEach((n, k) => setTimeout(() => chime(n, 0.9), k * 110))
    setTimeout(() => toSection(rsvpRef.current), 50)
  }

  const startEdit = () => {
    if (mine) setForm(fromReply(mine))
    setEditing(true)
    setJustPlanted(false)
  }

  // Guests see the others only as flowers: only their own carries a name.
  const plants = all.map((r) => ({ id: r.id, first: r.id === actorId ? w.you : '', rsvp: r.rsvp, hue: r.hue, mine: r.id === actorId }))
  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.rsvp]],
        ...(mine.rsvp !== 'no' ? ([[w.sumPeople, mine.kids ? w.peopleShort({ adults: mine.adults, kids: mine.kids }) : String(mine.adults)]] as [string, string][]) : []),
        ...(mine.veg || mine.gf ? ([[w.sumFood, [mine.veg ? `${w.veg}: ${mine.veg}` : '', mine.gf ? `${w.gf}: ${mine.gf}` : ''].filter(Boolean).join(' · ')]] as [string, string][]) : []),
        ...(mine.allergy ? ([[w.sumAllergy, mine.allergy]] as [string, string][]) : []),
        ...(mine.message ? ([[w.sumMessage, mine.message]] as [string, string][]) : []),
      ]
    : []

  return (
    <div className="dz dz-inv" ref={rootRef}>
      <style>{ART_CSS + CSS}</style>
      <button type="button" className={`dz-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => { setSound((s) => !s) }}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>
      <div className="dz-card">
        {stage === 'cover' ? (
          <Cover party={party} w={w} chime={chime} reduced={reduced} onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }} />
        ) : (
          <>
            <header className="dz-hero">
              <Daisy id="dz-hero-daisy" size={300} className="dz-hero-daisy" />
              <svg className="dz-hero-wings" viewBox="-30 -30 60 60" aria-hidden="true"><Butterfly x={0} y={0} wing="var(--inv-wing-a)" /></svg>
              {!reduced && <Confetti />}
              <h1 className="dz-name">{party.baby}</h1>
              <p className="dz-turns">{party.age === 1 ? w.turnsOne : w.turns({ age: party.age })}</p>
              <p className="dz-lead">{party.welcome}</p>
              <p className="dz-hero-meta"><span className="dz-cap">{when}, {time(start, locale, tz)}</span><span>{party.venue}</span></p>
            </header>

            <section className="dz-details">
              {days > 0 ? (
                <p className="dz-faltan"><b>{days}</b> {w.daysToGo({ count: days })}</p>
              ) : (
                <p className="dz-faltan">{days === 0 ? w.today : w.thanksAfter}</p>
              )}
              <div className="dz-item">
                <h3>{w.when}</h3>
                <p className="dz-cap">{when}</p>
                <p className="dz-sub">{hours}</p>
                <div className="dz-actions">
                  <a className="dz-link" href={calendarFile(party, calTitle, calText)} download={`${party.baby.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}-birthday.ics`}>{w.addCalendar}</a>
                  <a className="dz-link" href={googleCalendar(party, calTitle, calText)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                </div>
              </div>
              <div className="dz-item">
                <h3>{w.where}</h3>
                <p>{party.venue}</p>
                <p className="dz-sub">{party.address}</p>
                <div className="dz-actions">
                  <a className="dz-link" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
                  <button type="button" className="dz-link" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
                </div>
              </div>
              {party.details.map((d) => (
                <div key={d.id} className="dz-item">
                  <h3>{d.title}</h3>
                  <p>{d.text}</p>
                </div>
              ))}
            </section>

            <section className={`dz-section dz-rsvp ${showForm ? '' : 'is-done'}`} ref={rsvpRef} id="dz-rsvp">
              {showForm ? (
                <>
                  <h2 className="dz-h2">{w.rsvpTitle}</h2>
                  <p className="dz-section-line">{w.rsvpLine({ date: rsvpDate, baby: party.baby })}</p>
                  {status.status === 'opening' && <p className="dz-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="dz-note">{w.readOnly}</p>}
                  <form className="dz-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <div className="dz-field">
                      <label htmlFor="dz-name">{w.yourName}</label>
                      <input id="dz-name" className="dz-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>
                    <div className="dz-field">
                      <span id="dz-coming">{w.coming}</span>
                      <div className="dz-choice" role="radiogroup" aria-labelledby="dz-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>
                            <svg viewBox={r === 'yes' ? '-60 -60 120 120' : '-16 -16 32 32'} aria-hidden="true">
                              {r === 'yes' ? (
                                <g>{PETALS.filter((p) => p.i % 2 === 0).map((p) => <path key={p.i} d={PETAL} transform={`rotate(${p.angle})`} fill="currentColor" opacity=".9" />)}<circle r="15" fill="var(--inv-pollen)" /></g>
                              ) : r === 'no' ? (
                                <g><path d="M0 12 V-2" stroke="var(--inv-stem)" strokeWidth="2" /><path d="M0 2 q -8 -4 -10 -10 q 8 0 10 6 Z M0 -2 q 7 -5 10 -11 q -9 1 -10 7 Z" fill="var(--inv-stem)" /></g>
                              ) : (
                                <MiniDaisy r={12} open={r === 'yes'} fill={hueVar(form.hue)} />
                              )}
                            </svg>
                            <span>{w.rsvp[r]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {(form.rsvp === 'yes' || form.rsvp === 'maybe') && (
                      <div className="dz-group">
                        <span className="dz-label">{w.howMany}</span>
                        <Counter label={w.adults} value={form.adults} min={1} onChange={(v) => setParty('adults', v)} less={w.less} more={w.more} />
                        <Counter label={w.kids} value={form.kids} onChange={(v) => setParty('kids', v)} less={w.less} more={w.more} />
                        <span className="dz-label">{w.food} <small>{w.foodLine({ count: total })}</small></span>
                        <Counter label={w.veg} value={form.veg} max={total} onChange={(v) => set('veg', v)} less={w.less} more={w.more} />
                        <Counter label={w.gf} value={form.gf} max={total} onChange={(v) => set('gf', v)} less={w.less} more={w.more} />
                        <div className="dz-field">
                          <label htmlFor="dz-allergy">{w.allergy} <small>({w.optional})</small></label>
                          <input id="dz-allergy" className="dz-input" value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPlaceholder} />
                        </div>
                      </div>
                    )}
                    {form.rsvp !== 'no' && (
                      <div className="dz-field">
                        <span id="dz-hue">{w.color}</span>
                        <div className="dz-hues" role="radiogroup" aria-labelledby="dz-hue">
                          {HUES.map((h) => (
                            <button key={h} type="button" role="radio" aria-checked={form.hue === h} aria-label={w.hues[h]} title={w.hues[h]} onClick={() => set('hue', h)}>
                              <svg viewBox="-14 -14 28 28" aria-hidden="true"><MiniDaisy r={12} fill={hueVar(h)} /></svg>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="dz-field">
                      <label htmlFor="dz-msg">{w.message({ baby: party.baby })} <small>({w.optional})</small></label>
                      <textarea id="dz-msg" className="dz-input" value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                      <small>{w.messageNote}</small>
                    </div>
                    {error && <p className="dz-error" role="alert">{error}</p>}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="dz-primary" onClick={send} disabled={saving}>
                      {saving ? w.saving : form.rsvp === 'no' ? w.sendNo : w.plant}
                    </button>
                    {editing && <button type="button" className="dz-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                  </form>
                </>
              ) : (
                mine && (
                  <div className="dz-done">
                    <Daisy id="dz-done" size={150} fill={hueVar(mine.hue)} grow={justPlanted} className={mine.rsvp === 'no' ? 'dz-done-daisy is-no' : 'dz-done-daisy'} />
                    <h2 className="dz-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="dz-section-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${time(start, locale, tz)}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine({ baby: party.baby })}</p>
                    <dl className="dz-summary">
                      {summary.map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                    <div className="dz-actions center">
                      {mine.rsvp !== 'no' && <button type="button" className="dz-link" onClick={() => toSection(gardenRef.current)}>{w.seeGarden}</button>}
                      <button type="button" className="dz-link" onClick={startEdit}>{w.change}</button>
                    </div>
                  </div>
                )
              )}
            </section>

            <section className="dz-section dz-who" ref={gardenRef}>
              <h2 className="dz-h2">{w.gardenTitle}</h2>
              <p className="dz-section-line">{w.gardenLine}</p>
              <div className="dz-garden-frame">
                <Garden plants={plants} youLabel={w.you} still={reduced} />
                {status.status === 'opening' && <p className="dz-garden-empty">{w.connectingShort}</p>}
                {open && plants.every((p) => p.rsvp === 'no') && <p className="dz-garden-empty">{w.gardenEmpty}</p>}
              </div>
              <div className="dz-stats">
                <div><b>{families}</b><span>{w.families({ count: families })}</span></div>
                <div><b>{adults}</b><span>{w.grownUps({ count: adults })}</span></div>
                <div><b>{kids}</b><span>{w.littleOnes({ count: kids })}</span></div>
              </div>
            </section>

            <footer className="dz-foot">
              <p>{w.signed({ hosts: party.hosts })}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText({ baby: party.baby }), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {onUnlock && <button type="button" className="dz-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
          </>
        )}
      </div>
      {stage === 'open' && !mine && !rsvpInView && (
        <button type="button" className="dz-float" onClick={() => toSection(rsvpRef.current)}>
          <svg viewBox="-14 -14 28 28" width="20" height="20" aria-hidden="true"><MiniDaisy r={11} /></svg>
          {w.float}
        </button>
      )}
    </div>
  )
}

const CSS = `
.dz-inv { --d-pad: clamp(0px, 4vh, 32px); --d-screen: min(720px, calc(100vh - 2 * var(--d-pad))); position: relative; display: grid; justify-items: center; padding: var(--d-pad) 12px calc(var(--d-pad) + 40px); border-radius: 28px; background: var(--inv-meadow-far); color: var(--inv-ink); font-family: var(--inv-text); font-size: 17px; line-height: 1.5; }
.dz-inv * { box-sizing: border-box; }
.dz-inv button, .dz-inv a, .dz-inv input, .dz-inv textarea { font-family: var(--inv-text); }
.dz-inv :focus-visible { outline: 3px solid var(--inv-stem); outline-offset: 3px; }
.dz-card { position: relative; width: min(430px, 100%); min-height: var(--d-screen); overflow: hidden; border-radius: 28px; background: var(--inv-petal); box-shadow: 0 40px 80px -48px color-mix(in oklab, var(--inv-stem) 60%, transparent); }
.dz-sound { position: fixed; right: 16px; bottom: 16px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border: 0; border-radius: 999px; background: var(--inv-petal); color: var(--inv-soft); font-size: 13px; font-weight: 500; cursor: pointer; box-shadow: 0 10px 24px -12px color-mix(in oklab, var(--inv-stem) 70%, transparent), 0 0 0 1px var(--inv-meadow-far); }
.dz-sound.is-on { background: var(--inv-stem); color: var(--inv-petal); }

/* Cover: pull the petals */
.dz-cover { position: relative; min-height: var(--d-screen); display: grid; grid-template-rows: auto 1fr auto; justify-items: center; padding: clamp(18px, 5vh, 40px) 24px clamp(18px, 5vh, 36px); text-align: center; }
.dz-from { margin: 0; font-size: 15px; color: var(--inv-soft); }
.dz-pluck { align-self: center; border: 0; padding: 0; background: none; cursor: pointer; border-radius: 50%; -webkit-tap-highlight-color: transparent; }
.dz-big { display: block; width: min(320px, 78vw, calc(var(--d-screen) - 210px)); height: auto; overflow: visible; }
.dz-keep { cursor: pointer; transform-box: fill-box; transform-origin: center; }
.dz-hint-petal { transform-box: fill-box; transform-origin: 50% 100%; animation: dz-wiggle 1.8s ease-in-out 1.2s infinite; }
.dz-fall { transform-box: fill-box; transform-origin: center; animation: dz-fall 1.6s cubic-bezier(.45,.05,.75,.6) forwards; }
.dz-cover.is-bloom .dz-keep { animation: dz-scatter .8s var(--inv-ease) forwards; }
.dz-cover.is-bloom .dz-center { transform-box: fill-box; transform-origin: center; animation: dz-grow 1s cubic-bezier(.7,0,.3,1) .35s forwards; }
.dz-cover.is-bloom .dz-wash { animation: dz-wash .6s ease .55s forwards; }
.dz-cover.is-bloom .dz-from, .dz-cover.is-bloom .dz-hint, .dz-cover.is-bloom .dz-skip { opacity: 0; transition: opacity .3s; }
.dz-phrase { margin: 0; min-height: 1.3em; font-family: var(--inv-display); font-weight: 400; font-size: clamp(24px, 4.4vh, 32px); line-height: 1.2; color: var(--inv-stem); }
.dz-phrase span { display: inline-block; animation: dz-word .5s var(--inv-ease); }
.dz-hint { margin: 6px 0 0; font-size: 15px; color: var(--inv-soft); }
.dz-skip { position: absolute; top: 14px; left: 16px; padding: 4px 6px; border: 0; background: none; color: var(--inv-soft); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* Hero */
.dz-hero { position: relative; overflow: hidden; background: var(--inv-butter); padding: 168px 28px 72px; animation: dz-fade .6s ease both; }
.dz-hero::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 22px; background: radial-gradient(circle at 50% 100%, var(--inv-petal) 15px, transparent 15.5px) 0 0 / 34px 22px repeat-x; }
.dz-hero-daisy { position: absolute; right: -104px; top: -128px; width: 300px; height: 300px; }
.dz-hero-wings { position: absolute; left: 30px; top: 60px; width: 46px; height: 46px; overflow: visible; }
.dz-hero > :not(.dz-hero-daisy):not(.dz-hero-wings):not(.dz-confetti) { position: relative; }
.dz-confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.dz-confetti i { position: absolute; top: -20px; width: 8px; height: 14px; border-radius: 50% 50% 50% 50% / 70% 70% 30% 30%; box-shadow: inset 0 0 0 .5px var(--inv-petal-edge); animation: dz-confetti linear both; }
.dz-name { margin: 0; font-family: var(--inv-display); font-weight: 400; font-size: clamp(78px, 24vw, 108px); line-height: .9; letter-spacing: -.02em; color: var(--inv-stem); }
.dz-turns { margin: 14px 0 0; font-size: 24px; font-weight: 500; color: var(--inv-stem); }
.dz-lead { margin: 22px 0 0; max-width: 26ch; font-size: 18px; color: var(--inv-leaf-dark); }
.dz-hero-meta { margin: 28px 0 0; font-size: 16px; font-weight: 500; color: var(--inv-leaf-dark); }
.dz-hero-meta span { display: block; }
.dz-cap::first-letter { text-transform: uppercase; }

/* Details */
.dz-details { padding: 40px 28px 44px; }
.dz-faltan { margin: 0 0 32px; font-family: var(--inv-display); font-size: 30px; line-height: 1.2; color: var(--inv-stem); }
.dz-faltan b { font-weight: 400; }
.dz-item { padding: 0 0 26px; }
.dz-item + .dz-item { padding-top: 24px; border-top: 1px solid var(--inv-meadow-far); }
.dz-item:last-child { padding-bottom: 0; }
.dz-item h3 { margin: 0 0 4px; font-size: 15px; font-weight: 600; color: var(--inv-stem); }
.dz-item p { margin: 0; }
.dz-sub { color: var(--inv-soft); }
.dz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.dz-actions.center { justify-content: center; }
.dz-link { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; border: 1.5px solid var(--inv-stem); background: transparent; color: var(--inv-stem); font-size: 15px; font-weight: 500; text-decoration: none; cursor: pointer; transition: background .2s, color .2s; }
.dz-link:hover { background: var(--inv-stem); color: var(--inv-petal); }

/* RSVP */
.dz-section { padding: 44px 28px 40px; }
.dz-rsvp { background: var(--inv-meadow-far); }
.dz-h2 { margin: 0; font-family: var(--inv-display); font-weight: 400; font-size: 52px; line-height: 1; color: var(--inv-stem); }
.dz-section-line { margin: 10px 0 0; color: var(--inv-soft); }
.dz-form { display: grid; gap: 20px; margin-top: 26px; }
.dz-field { display: grid; gap: 8px; }
.dz-field > span, .dz-field > label, .dz-label { font-size: 15px; font-weight: 600; color: var(--inv-stem); }
.dz-field small, .dz-label small { font-weight: 400; color: var(--inv-soft); }
.dz-field > small { font-size: 13px; }
.dz-input { width: 100%; padding: 14px 16px; border-radius: 14px; border: 1.5px solid transparent; background: var(--inv-petal); font-size: 17px; color: var(--inv-ink); transition: border-color .2s; }
.dz-input::placeholder { color: color-mix(in oklab, var(--inv-soft) 70%, transparent); }
.dz-input:focus { outline: none; border-color: var(--inv-stem); }
textarea.dz-input { min-height: 96px; resize: vertical; }
.dz-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.dz-choice button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 14px 8px; border-radius: 14px; border: 1.5px solid transparent; background: var(--inv-petal); color: var(--inv-ink); font-size: 15px; font-weight: 500; line-height: 1.2; cursor: pointer; transition: background .25s, color .25s; }
.dz-choice button svg { width: 26px; height: 26px; overflow: visible; transition: transform .6s var(--inv-ease); }
.dz-choice button[aria-checked='true'] { background: var(--inv-stem); color: var(--inv-petal); }
.dz-choice button[aria-checked='true'] svg { transform: rotate(72deg) scale(1.15); }
.dz-group { display: grid; gap: 8px; animation: dz-fade .4s ease both; }
.dz-group .dz-label { margin-top: 12px; }
.dz-group .dz-label:first-child { margin-top: 0; }
.dz-counter { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 16px; border-radius: 14px; background: var(--inv-petal); }
.dz-counter-ctrl { display: flex; align-items: center; gap: 6px; }
.dz-counter-ctrl button { width: 38px; height: 38px; border: 0; border-radius: 10px; background: var(--inv-meadow-far); color: var(--inv-stem); font-size: 20px; cursor: pointer; }
.dz-counter-ctrl button:disabled { opacity: .35; cursor: default; }
.dz-counter-ctrl output { min-width: 28px; text-align: center; font-weight: 600; }
.dz-hues { display: flex; gap: 10px; flex-wrap: wrap; }
.dz-hues button { width: 50px; height: 50px; display: grid; place-items: center; border-radius: 14px; border: 1.5px solid transparent; background: var(--inv-petal); cursor: pointer; transition: transform .25s var(--inv-ease), border-color .2s; }
.dz-hues button svg { width: 36px; height: 36px; overflow: visible; }
.dz-hues button[aria-checked='true'] { border-color: var(--inv-stem); transform: rotate(18deg); }
.dz-error, .dz-note { margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--inv-petal); color: var(--inv-leaf-dark); font-size: 15px; box-shadow: inset 3px 0 0 var(--inv-pollen-deep); }
.dz-note { margin-top: 14px; }
.dz-primary { width: 100%; padding: 17px; border: 0; border-radius: 999px; background: var(--inv-stem); color: var(--inv-petal); font-size: 17px; font-weight: 500; cursor: pointer; transition: background .2s; }
.dz-primary:hover { background: var(--inv-leaf-dark); }
.dz-primary:disabled { opacity: .65; cursor: wait; }
.dz-text-btn { justify-self: center; padding: 10px; border: 0; background: none; color: var(--inv-stem); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* Replied: the section turns stem green, like a thank-you card */
.dz-rsvp.is-done { background: var(--inv-stem); color: var(--inv-petal); }
.dz-done { display: grid; justify-items: center; text-align: center; animation: dz-fade .5s ease both; }
.dz-done .dz-h2 { margin-top: 18px; font-size: 46px; color: var(--inv-petal); }
.dz-done .dz-section-line { max-width: 28ch; color: color-mix(in oklab, var(--inv-petal) 82%, transparent); }
.dz-done-daisy.is-no { opacity: .6; transform: rotate(-12deg); }
.dz-summary { width: 100%; margin: 28px 0 0; padding: 4px 18px; border-radius: 16px; background: color-mix(in oklab, var(--inv-petal) 9%, transparent); text-align: left; }
.dz-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; font-size: 15px; }
.dz-summary div + div { border-top: 1px solid color-mix(in oklab, var(--inv-petal) 14%, transparent); }
.dz-summary dt { flex: none; color: color-mix(in oklab, var(--inv-petal) 70%, transparent); }
.dz-summary dd { margin: 0; text-align: right; font-weight: 500; }
.dz-done .dz-actions { margin-top: 20px; }
.dz-done .dz-link { border-color: var(--inv-petal); color: var(--inv-petal); }
.dz-done .dz-link:first-child { background: var(--inv-butter); border-color: var(--inv-butter); color: var(--inv-leaf-dark); }
.dz-done .dz-link:hover { background: var(--inv-petal); color: var(--inv-stem); }

/* The shared garden */
.dz-garden-frame { position: relative; margin: 22px -28px 0; }
.dz-garden { display: block; width: 100%; height: auto; }
.dz-garden-empty { position: absolute; left: 50%; top: 34%; transform: translate(-50%, -50%); margin: 0; padding: 8px 14px; border-radius: 999px; background: var(--inv-petal); font-size: 14px; font-weight: 500; color: var(--inv-stem); white-space: nowrap; }
.dz-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 20px; }
.dz-stats div { display: grid; gap: 2px; padding: 14px 12px; border-radius: 14px; background: var(--inv-meadow-far); }
.dz-stats b { font-family: var(--inv-display); font-weight: 400; font-size: 30px; line-height: 1.1; color: var(--inv-stem); }
.dz-stats span { font-size: 13px; color: var(--inv-soft); line-height: 1.25; }
.dz-foot { margin: 0; padding: 28px; text-align: center; font-size: 15px; color: var(--inv-soft); }
.dz-foot p { margin: 0 0 6px; }
.dz-foot a { color: var(--inv-stem); font-weight: 500; }
.dz-unlock { display: block; margin: 14px auto 0; padding: 6px 10px; border: 0; background: none; color: var(--inv-soft); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.dz-float { position: fixed; left: 16px; bottom: 16px; z-index: 30; display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px 12px 14px; border: 0; border-radius: 999px; background: var(--inv-stem); color: var(--inv-petal); font-size: 16px; font-weight: 500; cursor: pointer; box-shadow: 0 10px 24px -12px color-mix(in oklab, var(--inv-stem) 70%, transparent); animation: dz-rise .5s var(--inv-ease) both; }
.dz-float svg { overflow: visible; }

@keyframes dz-wiggle { 0%, 70%, 100% { transform: rotate(0); } 78% { transform: rotate(4deg); } 86% { transform: rotate(-4deg); } }
@keyframes dz-fall { 0% { transform: translate(0,0) rotate(0); opacity: 1; } 15% { transform: translate(calc(var(--dx) * .1), -6px) rotate(calc(var(--spin) * .1)); } 100% { transform: translate(var(--dx), 260px) rotate(var(--spin)); opacity: 0; } }
@keyframes dz-scatter { to { transform: translate(var(--ox), var(--oy)) scale(.7); opacity: 0; } }
@keyframes dz-grow { to { transform: scale(30); } }
@keyframes dz-wash { to { opacity: 1; } }
@keyframes dz-word { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes dz-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dz-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
@keyframes dz-confetti { 0% { transform: translateY(0) rotate(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(520px) translateX(40px) rotate(540deg); opacity: 0; } }
`
