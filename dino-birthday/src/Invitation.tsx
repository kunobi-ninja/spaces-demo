import * as React from 'react'
import { useStore, useStoreStatus, edit } from 'kunobi'
import { DINO_KINDS, Dino, STORE, THEME_CSS, daysUntil, firstName, googleCalendarUrl, icsUrl, mapsUrl, partyDates, useNow } from './dinos'
import type { Answer, DinoKind, Party, Reply } from './dinos'

type W = Record<string, any>

interface Status {
  status?: string
  canEdit?: boolean
  actor?: { id?: string }
  /** Live totals the store's rules compute from every reply, for visitors who see the others only as dinosaurs, never by name. */
  totals?: { coming?: number; maybe?: number; kids?: number; adults?: number }
}

/** The opening: 0 waiting, 1-3 the footsteps, 4 the egg hatches, 5 the news is out. */
type Stage = 0 | 1 | 2 | 3 | 4 | 5

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Tiny synthesized sounds (no files): a deep stomp and a chirp. Off until the guest turns them on. */
function useSound() {
  const [on, setOn] = React.useState(false)
  const ctx = React.useRef<AudioContext | null>(null)
  const audio = () => {
    if (!ctx.current) {
      const Ctor = window.AudioContext ?? (window as any).webkitAudioContext
      if (!Ctor) return null
      ctx.current = new Ctor()
    }
    return ctx.current
  }
  const tone = (type: OscillatorType, from: number, to: number, seconds: number, volume: number) => {
    const ac = audio()
    if (!ac) return
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, ac.currentTime)
    osc.frequency.exponentialRampToValueAtTime(to, ac.currentTime + seconds)
    gain.gain.setValueAtTime(volume, ac.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds)
    osc.connect(gain).connect(ac.destination)
    osc.start()
    osc.stop(ac.currentTime + seconds)
  }
  React.useEffect(() => () => void ctx.current?.close(), [])
  return {
    on,
    toggle: () => setOn((v) => !v),
    stomp: () => on && tone('sine', 90, 35, 0.45, 0.7),
    chirp: () => {
      if (!on) return
      tone('triangle', 500, 1300, 0.18, 0.25)
      setTimeout(() => tone('triangle', 700, 1600, 0.22, 0.25), 200)
    },
  }
}

const EGG = 'M100 18 C146 18 178 104 178 152 C178 202 144 234 100 234 C56 234 22 202 22 152 C22 104 54 18 100 18 Z'
const CRACK = 'M18 128 L34 118 L50 138 L66 118 L82 138 L100 118 L118 138 L134 118 L150 138 L166 118 L182 128'
const SPOTS = [[70, 70, 10, 7], [128, 96, 13, 9], [60, 176, 12, 8], [142, 186, 9, 6], [104, 156, 7, 5], [94, 48, 6, 4], [44, 132, 6, 4]]

function Egg({ stage, age, onTap, label }: { stage: Stage; age: number; onTap: () => void; label: string }) {
  const hatched = stage >= 4
  const crack = Math.min(stage, 3)
  return (
    <button type="button" className={`dn-egg-btn s${stage}`} onClick={onTap} aria-label={label} disabled={hatched}>
      <svg className="dn-egg" viewBox="0 0 200 250" aria-hidden="true">
        <defs>
          <clipPath id="dn-egg-top"><path d={`${CRACK} L182 0 L18 0 Z`} /></clipPath>
          <clipPath id="dn-egg-bottom"><path d={`${CRACK} L182 250 L18 250 Z`} /></clipPath>
          <radialGradient id="dn-egg-shine" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="var(--inv-paper)" />
            <stop offset="1" stopColor="var(--inv-egg)" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="238" rx="74" ry="9" fill="var(--inv-ink)" opacity=".12" />
        <g className="dn-egg-wobble">
          <g className={`dn-shell-top ${hatched ? 'is-off' : ''}`} clipPath="url(#dn-egg-top)">
            <path d={EGG} fill="url(#dn-egg-shine)" />
            {SPOTS.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="var(--inv-egg-spot)" />)}
          </g>
          <g className={`dn-pip ${hatched ? 'is-up' : ''}`}>
            <Dino kind="trex" color="var(--inv-pip)" moving={stage === 5} x="22" y="34" width="134" height="116" />
            <g className="dn-sign" transform="translate(126 52) rotate(-8)">
              <path d="M-18 40 L-18 62" stroke="var(--inv-rock-deep)" strokeWidth="4" strokeLinecap="round" />
              <rect x="-42" y="-6" width="48" height="46" rx="10" fill="var(--inv-paper)" stroke="var(--inv-ink)" strokeWidth="2.5" />
              <text x="-18" y="30" textAnchor="middle" fontSize="36" fontWeight="700" fill="var(--inv-lava)">{age}</text>
            </g>
          </g>
          <g clipPath="url(#dn-egg-bottom)">
            <path d={EGG} fill="url(#dn-egg-shine)" />
            {SPOTS.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="var(--inv-egg-spot)" />)}
          </g>
          {!hatched && (
            <g fill="none" stroke="var(--inv-ink)" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
              <path d={CRACK} pathLength={100} strokeDasharray="100" strokeDashoffset={100 - crack * 34} className="dn-crack" />
              {crack >= 2 && <path d="M66 118 L60 104 M118 138 L124 152" className="dn-crack-bit" />}
              {crack >= 3 && <path d="M134 118 L142 100 L138 92 M50 138 L44 154" className="dn-crack-bit" />}
            </g>
          )}
          {hatched && <path d={`${CRACK}`} fill="none" stroke="var(--inv-egg-spot)" strokeWidth="2" opacity=".6" clipPath="url(#dn-egg-bottom)" />}
        </g>
      </svg>
    </button>
  )
}

function Footprint({ x, flip, show }: { x: number; flip?: boolean; show: boolean }) {
  return (
    <g className={`dn-print ${show ? 'is-on' : ''}`} transform={`translate(${x} ${flip ? 22 : 8}) ${flip ? 'scale(-1 1)' : ''}`}>
      <ellipse cx="0" cy="22" rx="12" ry="14" />
      <ellipse cx="-12" cy="2" rx="4.5" ry="9" transform="rotate(-25 -12 2)" />
      <ellipse cx="0" cy="-2" rx="4.5" ry="10" />
      <ellipse cx="12" cy="2" rx="4.5" ry="9" transform="rotate(25 12 2)" />
    </g>
  )
}

/** Fern and palm silhouettes framing the opening. */
function Jungle() {
  const frond = (x: number, y: number, r: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0 C10 -40 30 -70 60 -90" fill="none" stroke="var(--inv-jungle-deep)" strokeWidth="4" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${6 + i * 8} ${-14 - i * 11} q-22 -6 -30 -22 q18 4 30 22 Z M${6 + i * 8} ${-14 - i * 11} q16 -14 34 -12 q-14 10 -34 12 Z`} fill="var(--inv-leaf)" />
      ))}
    </g>
  )
  return (
    <>
      <svg className="dn-jungle is-left" viewBox="0 0 200 200" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
        {frond(-14, 216, 24, 1.05, 'a')}
        {frond(26, 220, 8, 0.8, 'b')}
      </svg>
      <svg className="dn-jungle is-right" viewBox="0 0 200 200" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
        <g opacity=".45">
          <path d="M70 200 L120 112 L138 112 L196 200 Z" fill="var(--inv-rock)" />
          <path d="M120 112 L138 112 L133 121 L127 117 L122 125 Z" fill="var(--inv-lava)" />
          <g className="dn-smoke">
            <circle cx="129" cy="98" r="7" fill="var(--inv-rock)" />
            <circle cx="137" cy="85" r="9" fill="var(--inv-rock)" opacity=".7" />
          </g>
        </g>
        <g transform="translate(200 0) scale(-1 1)">
          {frond(-14, 216, 24, 1.05, 'c')}
          {frond(26, 220, 8, 0.8, 'd')}
        </g>
      </svg>
    </>
  )
}

/** The expedition map: a trail from stop to stop past the river and the volcano. */
function ExpeditionMap({ w }: { w: W }) {
  const stops = [[52, 258], [150, 198], [258, 228], [300, 106]]
  const tree = (x: number, y: number, s = 1) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="0" width="6" height="18" rx="3" fill="var(--inv-rock-deep)" />
      <circle cx="0" cy="-4" r="13" fill="var(--inv-jungle)" />
      <circle cx="-9" cy="2" r="9" fill="var(--inv-leaf)" />
      <circle cx="9" cy="1" r="9" fill="var(--inv-leaf)" />
    </g>
  )
  return (
    <svg className="dn-map" viewBox="0 0 360 310" role="img" aria-label={w.mapTitle}>
      <rect x="4" y="4" width="352" height="302" rx="24" fill="var(--inv-map)" stroke="var(--inv-line)" strokeWidth="2" strokeDasharray="8 6" />
      <path d="M362 40 C300 70 320 130 250 150 S 130 120 90 170 S 40 240 -4 250" fill="none" stroke="var(--inv-water)" strokeWidth="16" strokeLinecap="round" opacity=".7" />
      <path d="M362 40 C300 70 320 130 250 150 S 130 120 90 170 S 40 240 -4 250" fill="none" stroke="var(--inv-paper)" strokeWidth="2" strokeDasharray="6 10" opacity=".7" />
      <g>
        <path d="M30 128 L78 42 L104 42 L152 128 Z" fill="var(--inv-rock)" />
        <path d="M78 42 L104 42 L98 56 L91 50 L84 60 Z" fill="var(--inv-lava)" />
        <path d="M84 60 C82 76 90 80 86 96" fill="none" stroke="var(--inv-lava)" strokeWidth="4" strokeLinecap="round" />
        <g className="dn-map-smoke">
          <circle cx="92" cy="30" r="8" fill="var(--inv-rock)" opacity=".5" />
          <circle cx="102" cy="16" r="10" fill="var(--inv-rock)" opacity=".35" />
        </g>
      </g>
      {tree(190, 60)}{tree(214, 74, 0.8)}{tree(30, 190, 0.9)}{tree(330, 180)}{tree(210, 280, 0.8)}{tree(120, 262, 0.9)}{tree(320, 262, 0.7)}
      <path className="dn-trail" d="M52 258 C90 250 110 212 150 198 S 230 250 258 228 S 300 150 300 106" fill="none" stroke="var(--inv-ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" pathLength={100} />
      <g transform="translate(300 106)">
        <path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="var(--inv-lava)" strokeWidth="5" strokeLinecap="round" transform="translate(0 -26)" />
      </g>
      {stops.map(([x, y], i) => (
        <g key={i} className="dn-stop-pin" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
          <circle cx={x} cy={y} r="15" fill="var(--inv-cta)" stroke="var(--inv-paper)" strokeWidth="3" />
          <text x={x} y={y + 5.5} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--inv-cta-ink)">{i + 1}</text>
        </g>
      ))}
      <Dino kind="trex" color="var(--inv-pip)" moving x="2" y="214" width="40" height="34" />
      <g transform="translate(318 52)" fill="none" stroke="var(--inv-soft-ink)" strokeWidth="1.6">
        <circle r="16" />
        <path d="M0 -22 L5 0 L0 22 L-5 0 Z" fill="var(--inv-soft-ink)" />
        <text y="-26" textAnchor="middle" fontSize="10" fill="var(--inv-soft-ink)" stroke="none">N</text>
      </g>
    </svg>
  )
}

function Stepper({ label, value, onChange, min = 0, max = 20 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="dn-stepper">
      <span>{label}</span>
      <div>
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${label} −`}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${label} +`}>+</button>
      </div>
    </div>
  )
}

/** The herd: everyone who is coming, walking across the screen with the dinosaur they picked. */
function Herd({ replies, w, me, totals }: { replies: [string, Reply][]; w: W; me?: string; totals?: Status['totals'] }) {
  const coming = replies.filter(([, r]) => r.answer === 'yes')
  const kids = totals?.kids ?? coming.reduce((n, [, r]) => n + (r.kids ?? 0), 0)
  const adults = totals?.adults ?? coming.reduce((n, [, r]) => n + (r.adults ?? 0), 0)
  const maybe = totals?.maybe ?? replies.filter(([, r]) => r.answer === 'maybe').length
  const lane = React.useMemo(() => {
    if (!coming.length) return []
    const out: [string, Reply][] = []
    while (out.length < 12) out.push(...coming)
    return out
  }, [coming])
  return (
    <section className="dn-herd" aria-labelledby="dn-herd-title">
      <div className="dn-wrap">
        <h2 id="dn-herd-title">{w.herdTitle}</h2>
        <p className="dn-herd-counts">
          <strong>{w.herdKids({ count: kids })}</strong>
          <span>{w.herdAdults({ count: adults })}</span>
          {maybe > 0 && <span>{w.herdMaybe({ count: maybe })}</span>}
        </p>
      </div>
      {coming.length === 0 ? (
        <p className="dn-wrap dn-muted">{w.herdEmpty}</p>
      ) : (
        <div className="dn-lane">
          <ul className="dn-track" style={{ animationDuration: `${lane.length * 2.4}s` }}>
            {[0, 1].map((copy) =>
              lane.map(([id, r], i) => (
                <li key={`${copy}-${id}-${i}`} aria-hidden={copy === 1 || i >= coming.length ? true : undefined} className={id === me ? 'is-me' : ''}>
                  <Dino kind={r.dino ?? 'trex'} moving size={r.dino === 'brachiosaurus' ? 82 : 70} />
                  {id === me ? <span>{w.you}</span> : null}
                </li>
              ))
            )}
          </ul>
          <div className="dn-ground" />
        </div>
      )}
    </section>
  )
}

const EMPTY_FORM = { name: '', answer: '' as Answer | '', adults: 1, kids: 1, dino: '' as DinoKind | '', vegetarian: 0, glutenFree: 0, allergy: '', message: '' }

export function Invitation({ party, w, locale, onUnlock }: { party: Party; w: W; locale: string; onUnlock?: () => void }) {
  const live = useStore(STORE) as { replies?: Record<string, Reply> } | undefined
  const status = (useStoreStatus(STORE) ?? {}) as Status
  const replies = React.useMemo(
    () => Object.entries(live?.replies ?? {}).filter(([, r]) => r && (r.first || r.name)),
    [live]
  )
  const me = status.actor?.id
  const mine = me ? live?.replies?.[me] : undefined
  const now = useNow()
  const dates = partyDates(party, locale)
  const sound = useSound()

  const [stage, setStage] = React.useState<Stage>(0)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const soundRef = React.useRef(sound)
  soundRef.current = sound
  const play = React.useCallback(() => {
    clear()
    if (reducedMotion()) return setStage(5)
    setStage(0)
    const at = (ms: number, s: Stage, fx?: () => void) => timers.current.push(setTimeout(() => { setStage(s); fx?.() }, ms))
    at(700, 1, () => soundRef.current.stomp())
    at(1500, 2, () => soundRef.current.stomp())
    at(2300, 3, () => soundRef.current.stomp())
    at(3200, 4, () => soundRef.current.chirp())
    at(4100, 5)
  }, [])
  React.useEffect(() => {
    play()
    return clear
  }, [play])
  const hatchNow = () => {
    if (stage >= 4) return
    clear()
    setStage(4)
    sound.chirp()
    timers.current.push(setTimeout(() => setStage(5), 800))
  }

  const [form, setForm] = React.useState(EMPTY_FORM)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const formRef = React.useRef<HTMLElement>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)
  const showDone = !!mine?.answer && !editing
  const set = <K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) => setForm((f) => ({ ...f, [key]: value }))
  const going = form.answer === 'yes' || form.answer === 'maybe'
  const people = form.adults + form.kids

  const changeReply = () => {
    if (mine) {
      setForm({
        name: mine.name ?? '', answer: mine.answer ?? '', adults: mine.adults ?? 1, kids: mine.kids ?? 1, dino: mine.dino ?? '',
        vegetarian: mine.vegetarian ?? 0, glutenFree: mine.glutenFree ?? 0, allergy: mine.allergy ?? '', message: mine.message ?? '',
      })
    }
    setEditing(true)
    setError('')
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return setError(w.errors.name)
    if (!form.answer) return setError(w.errors.answer)
    if (going && people < 1) return setError(w.errors.people)
    if (going && form.vegetarian + form.glutenFree > people) return setError(w.errors.food)
    if (status.status !== 'open') return setError(w.errors.connecting)
    if (!status.canEdit || !me) return setError(w.errors.readOnly)
    setError('')
    setSaving(true)
    const row: Reply = {
      first: firstName(form.name),
      name: form.name.trim(),
      answer: form.answer,
      adults: going ? form.adults : 0,
      kids: going ? form.kids : 0,
      dino: form.dino || 'trex',
      vegetarian: going ? form.vegetarian : 0,
      glutenFree: going ? form.glutenFree : 0,
      allergy: going ? form.allergy.trim() : '',
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    let result: any
    try {
      result = await edit(STORE, (draft: any) => {
        draft.replies ??= {}
        draft.replies[me] = row
      })
    } catch (err) {
      result = { status: 'failed', reason: String((err as Error)?.message ?? err) }
    }
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(w.errors.failed)
    setEditing(false)
    requestAnimationFrame(() => doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const title = w.calTitle({ child: party.child, age: party.age })
  const details = `${party.dress} ${party.bring}`
  const left = daysUntil(party.rsvpBy, now)
  const rumble: string[] = w.rumble
  const toForm = () => (showDone ? doneRef.current : formRef.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="dn dn-inv">
      <style>{THEME_CSS}</style>
      <style>{CSS}</style>
      <button type="button" className="dn-sound" onClick={sound.toggle} aria-pressed={sound.on}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {sound.on ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
        </svg>
        {sound.on ? w.soundOn : w.soundOff}
      </button>

      <header className={`dn-open s${stage}`}>
        <Jungle />
        <div className="dn-open-inner">
          <p className="dn-from">{w.from({ child: party.child })}</p>
          <div className="dn-rumble" aria-live="polite">
            {stage < 4 ? <span key={stage} className="dn-boom">{rumble[stage] ?? ''}</span> : <span className="dn-news">{w.hatched({ baby: party.babyName })}</span>}
          </div>
          <Egg stage={stage} age={party.age} onTap={hatchNow} label={w.tapEgg} />
          {stage < 4 && <p className="dn-tap">{w.tapEgg}</p>}
          {stage >= 4 && (
            <div className="dn-reveal">
              <h1>{w.headline({ child: party.child, age: party.age })}</h1>
              <p className="dn-tagline">{w.tagline}</p>
              <p className="dn-when">{dates.day} · {w.timeRange({ from: dates.from, to: dates.to })}</p>
              <div className="dn-actions">
                <button type="button" className="dn-btn" onClick={() => document.getElementById('dn-map')?.scrollIntoView({ behavior: 'smooth' })}>{w.seeMap}</button>
                <button type="button" className="dn-btn is-quiet" onClick={play}>{w.replay}</button>
              </div>
            </div>
          )}
        </div>
        <svg className="dn-prints" viewBox="0 0 400 60" aria-hidden="true">
          <Footprint x={70} show={stage >= 1} />
          <Footprint x={200} flip show={stage >= 2} />
          <Footprint x={330} show={stage >= 3} />
        </svg>
      </header>

      <main>
        <section id="dn-map" className="dn-section dn-wrap dn-map-section">
          <div className="dn-section-head">
            <h2>{w.mapTitle}</h2>
            <p className="dn-muted">{w.mapLine}</p>
          </div>
          <div className="dn-map-grid">
            <ExpeditionMap w={w} />
            <ol className="dn-stops">
              <li>
                <b>1</b>
                <div>
                  <h3>{w.stops.when}</h3>
                  <p className="dn-big">{dates.day}</p>
                  <p>{w.timeRange({ from: dates.from, to: dates.to })}</p>
                  <div className="dn-actions">
                    <a className="dn-btn is-small" href={icsUrl(party, title, details)} download="dino-expedition.ics">{w.addCalendar}</a>
                    <a className="dn-link" href={googleCalendarUrl(party, title, details)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                  </div>
                </div>
              </li>
              <li>
                <b>2</b>
                <div>
                  <h3>{w.stops.where}</h3>
                  <p className="dn-big">{party.place.name}</p>
                  <p>{party.place.address}</p>
                  <p className="dn-muted">{party.place.hint}</p>
                  <div className="dn-actions">
                    <a className="dn-btn is-small" href={mapsUrl(party)} target="_blank" rel="noreferrer">{w.directions}</a>
                  </div>
                </div>
              </li>
              <li>
                <b>3</b>
                <div>
                  <h3>{w.stops.kit}</h3>
                  <p>{party.dress}</p>
                  <p>{party.bring}</p>
                  <p className="dn-muted dn-discover">{w.discover}</p>
                  <ul className="dn-chips">{party.activities.map((a) => <li key={a}>{a}</li>)}</ul>
                </div>
              </li>
              <li>
                <b>4</b>
                <div>
                  <h3>{w.stops.rsvp}</h3>
                  <p className="dn-big">{dates.deadline}</p>
                  <p className="dn-muted">{left > 0 ? w.daysLeft({ count: left }) : w.closed}</p>
                  <div className="dn-actions">
                    <button type="button" className="dn-btn is-small" onClick={toForm}>{w.joinCta}</button>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {showDone && mine ? (
          <section className="dn-section dn-wrap" ref={doneRef as any}>
            <div className={`dn-done is-${mine.answer}`}>
              <div className="dn-done-dino"><Dino kind={mine.dino ?? 'trex'} moving={mine.answer !== 'no'} /></div>
              <h2>{w.done[mine.answer ?? 'yes']({ name: firstName(mine.name) })}</h2>
              <p>{w.doneLine[mine.answer ?? 'yes']({ day: dates.day, time: dates.from, child: party.child })}</p>
              {mine.answer !== 'no' && (
                <p className="dn-done-party">{w.party({ count: (mine.adults ?? 0) + (mine.kids ?? 0) })} · {w.dinos[mine.dino ?? 'trex']}</p>
              )}
              <div className="dn-actions is-center">
                {mine.answer !== 'no' && <a className="dn-btn" href={icsUrl(party, title, details)} download="dino-expedition.ics">{w.addCalendar}</a>}
                <button type="button" className="dn-btn is-quiet" onClick={changeReply}>{w.change}</button>
              </div>
            </div>
          </section>
        ) : (
          <section className="dn-section dn-wrap" ref={formRef as any} aria-labelledby="dn-form-title">
            <form className="dn-form" onSubmit={submit} noValidate>
              <div className="dn-form-head">
                <Dino kind={form.dino || 'trex'} moving={!!form.dino} size={84} />
                <div>
                  <h2 id="dn-form-title">{w.formTitle}</h2>
                  <p className="dn-muted">{w.formLine({ child: party.child })}</p>
                </div>
              </div>

              <label className="dn-field">
                <span>{w.name}</span>
                <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={w.namePlaceholder} autoComplete="name" />
                <small>{w.nameHint}</small>
              </label>

              <fieldset className="dn-field">
                <legend>{w.coming}</legend>
                <div className="dn-answers">
                  {(['yes', 'maybe', 'no'] as const).map((a) => (
                    <button key={a} type="button" className={`is-${a} ${form.answer === a ? 'is-on' : ''}`} aria-pressed={form.answer === a} onClick={() => set('answer', a)}>
                      {w.answers[a]}
                    </button>
                  ))}
                </div>
              </fieldset>

              {going && (
                <div className="dn-grow">
                  <div className="dn-two">
                    <Stepper label={w.adults} value={form.adults} onChange={(n) => set('adults', n)} />
                    <Stepper label={w.kids} value={form.kids} onChange={(n) => set('kids', n)} />
                  </div>
                </div>
              )}

              {form.answer && (
                <fieldset className="dn-field dn-grow">
                  <legend>{w.pickDino}</legend>
                  <small>{w.pickDinoHint}</small>
                  <div className="dn-picker">
                    {DINO_KINDS.map((k) => (
                      <button key={k} type="button" className={form.dino === k ? 'is-on' : ''} aria-pressed={form.dino === k} onClick={() => set('dino', k)}>
                        <Dino kind={k} moving={form.dino === k} />
                        <span>{w.dinos[k]}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {going && (
                <fieldset className="dn-field dn-grow">
                  <legend>{w.food}</legend>
                  <small>{w.foodHint}</small>
                  <div className="dn-two">
                    <Stepper label={w.vegetarian} value={form.vegetarian} onChange={(n) => set('vegetarian', n)} max={people} />
                    <Stepper label={w.glutenFree} value={form.glutenFree} onChange={(n) => set('glutenFree', n)} max={people} />
                  </div>
                  <label className="dn-field">
                    <span className="dn-sub">{w.allergy}</span>
                    <input value={form.allergy} onChange={(e) => set('allergy', e.target.value)} placeholder={w.allergyPlaceholder} />
                  </label>
                </fieldset>
              )}

              {form.answer && (
                <label className="dn-field dn-grow">
                  <span>{w.message({ child: party.child })}</span>
                  <textarea rows={3} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                </label>
              )}

              {error && <p className="dn-error" role="alert">{error}</p>}
              <div className="dn-actions">
                <button type="submit" className="dn-btn is-big" disabled={saving}>{saving ? w.saving : form.answer === 'no' ? w.sendNo : w.send}</button>
                {editing && <button type="button" className="dn-btn is-quiet" onClick={() => setEditing(false)}>{w.cancel}</button>}
              </div>
            </form>
          </section>
        )}

        <Herd replies={replies} w={w} me={me} totals={status.totals} />
        <footer className="dn-sign-off">
          <p>{w.hosted({ hosts: party.hosts })}</p>
          {onUnlock && <button type="button" className="dn-unlock" onClick={onUnlock}>{w.unlock}</button>}
        </footer>
      </main>
    </div>
  )
}

const CSS = `
.dn-inv { position: relative; background: var(--inv-page); min-height: 100%; overflow-x: clip; }
.dn-wrap { width: min(1040px, 100%); margin: 0 auto; padding: 0 16px; box-sizing: border-box; }
.dn-muted { color: var(--inv-soft-ink); }
.dn h1, .dn h2, .dn h3 { margin: 0; font-weight: 700; line-height: 1.08; letter-spacing: -.01em; }
.dn p { margin: 0; }
.dn-sound { position: absolute; top: 12px; right: 12px; z-index: 5; display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 99px; border: 1px solid var(--inv-line); background: color-mix(in oklab, var(--inv-paper) 85%, transparent); color: var(--inv-ink); font: 500 13px Fredoka, system-ui, sans-serif; cursor: pointer; backdrop-filter: blur(6px); }

/* Opening */
.dn-open { position: relative; min-height: min(100svh, 880px); display: grid; place-items: center; padding: 56px 16px 72px; box-sizing: border-box; background: radial-gradient(120% 70% at 50% 0%, var(--inv-moss), var(--inv-page) 70%); overflow: hidden; text-align: center; }
.dn-open.s1 .dn-open-inner, .dn-open.s1 .dn-jungle { animation: dn-quake1 .45s ease-out; }
.dn-open.s2 .dn-open-inner, .dn-open.s2 .dn-jungle { animation: dn-quake2 .5s ease-out; }
.dn-open.s3 .dn-open-inner, .dn-open.s3 .dn-jungle { animation: dn-quake3 .55s ease-out; }
@keyframes dn-quake1 { 0%,100% { transform: none; } 20% { transform: translate(-4px, 3px); } 45% { transform: translate(4px, -2px); } 70% { transform: translate(-2px, 1px); } }
@keyframes dn-quake2 { 0%,100% { transform: none; } 15% { transform: translate(-7px, 5px) rotate(-.4deg); } 40% { transform: translate(7px, -4px) rotate(.4deg); } 65% { transform: translate(-4px, 2px); } 85% { transform: translate(2px, -1px); } }
@keyframes dn-quake3 { 0%,100% { transform: none; } 12% { transform: translate(-10px, 8px) rotate(-.7deg); } 32% { transform: translate(10px, -6px) rotate(.7deg); } 52% { transform: translate(-7px, 4px); } 72% { transform: translate(4px, -2px); } 88% { transform: translate(-2px, 1px); } }
.dn-jungle { position: absolute; bottom: 0; width: clamp(130px, 24vw, 280px); height: auto; pointer-events: none; }
.dn-jungle.is-left { left: 0; }
.dn-jungle.is-right { right: 0; }
.dn-smoke, .dn-map-smoke { animation: dn-rise 4s ease-in-out infinite alternate; }
@keyframes dn-rise { from { transform: translateY(0); opacity: .9; } to { transform: translateY(-8px); opacity: .5; } }
.dn-open-inner { position: relative; z-index: 1; display: grid; justify-items: center; gap: 10px; width: min(560px, 100%); }
.dn-from { font-size: 14px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--inv-soft-ink); }
.dn-rumble { min-height: 46px; display: grid; place-items: center; }
.dn-boom { font-size: clamp(26px, 7vw, 40px); font-weight: 700; color: var(--inv-jungle-deep); animation: dn-pop .45s cubic-bezier(.2, 1.6, .4, 1) both; }
.dn-open.s3 .dn-boom { color: var(--inv-lava); font-size: clamp(34px, 10vw, 54px); }
.dn-news { font-size: 18px; font-weight: 500; color: var(--inv-soft-ink); animation: dn-fade .5s ease both; }
@keyframes dn-pop { from { transform: scale(.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes dn-fade { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
.dn-egg-btn { all: unset; cursor: pointer; display: block; width: min(64vw, 280px); -webkit-tap-highlight-color: transparent; border-radius: 40%; }
.dn-egg-btn:focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 6px; }
.dn-egg-btn[disabled] { cursor: default; }
.dn-egg { width: 100%; overflow: visible; display: block; }
.dn-egg-wobble { transform-box: fill-box; transform-origin: 50% 100%; }
.dn-egg-btn.s0 .dn-egg-wobble { animation: dn-wiggle 1.6s ease-in-out infinite; }
.dn-egg-btn.s1 .dn-egg-wobble { animation: dn-wob1 .5s ease-out; }
.dn-egg-btn.s2 .dn-egg-wobble { animation: dn-wob2 .55s ease-out; }
.dn-egg-btn.s3 .dn-egg-wobble { animation: dn-wob3 .6s ease-out, dn-shiver .12s linear .6s infinite; }
@keyframes dn-wiggle { 0%,80%,100% { transform: rotate(0); } 86% { transform: rotate(-3deg); } 93% { transform: rotate(3deg); } }
@keyframes dn-wob1 { 30% { transform: rotate(-6deg); } 65% { transform: rotate(4deg); } }
@keyframes dn-wob2 { 25% { transform: rotate(8deg) translateY(-4px); } 60% { transform: rotate(-6deg); } }
@keyframes dn-wob3 { 20% { transform: rotate(-10deg) translateY(-10px); } 55% { transform: rotate(8deg); } 80% { transform: rotate(-3deg); } }
@keyframes dn-shiver { 50% { transform: translateX(1.5px); } }
.dn-crack { transition: stroke-dashoffset .35s ease-out; }
.dn-crack-bit { animation: dn-fade .3s ease both; }
.dn-shell-top { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .9s cubic-bezier(.3, .7, .3, 1), opacity .9s ease; }
.dn-shell-top.is-off { transform: translate(46px, -170px) rotate(38deg); opacity: 0; }
.dn-pip { transform: translateY(70px); transition: transform .8s cubic-bezier(.25, 1.6, .45, 1) .15s; }
.dn-pip.is-up { transform: translateY(0); }
.dn-sign { opacity: 0; transition: opacity .3s ease .7s; }
.dn-pip.is-up .dn-sign { opacity: 1; }
.dn-tap { font-size: 15px; color: var(--inv-soft-ink); animation: dn-fade .5s ease .3s both; }
.dn-reveal { display: grid; justify-items: center; gap: 10px; animation: dn-fade .7s ease both; }
.dn-reveal h1 { font-size: clamp(36px, 10vw, 64px); color: var(--inv-jungle-deep); }
.dn-tagline { font-size: clamp(19px, 5vw, 26px); font-weight: 600; color: var(--inv-lava); }
.dn-when { font-size: 17px; }
.dn-prints { position: absolute; left: 0; right: 0; bottom: 10px; width: min(760px, 100%); margin: 0 auto; height: 60px; fill: var(--inv-jungle-deep); }
.dn-print { opacity: 0; }
.dn-print.is-on { opacity: .35; animation: dn-stamp .35s cubic-bezier(.2, 1.4, .4, 1) both; }
@keyframes dn-stamp { from { opacity: 0; transform-box: fill-box; transform-origin: center; scale: 1.8; } to { opacity: .35; scale: 1; } }

/* Buttons */
.dn-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 8px; }
.dn-actions.is-center { justify-content: center; }
.dn-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 22px; border-radius: 99px; border: 0; background: var(--inv-cta); color: var(--inv-cta-ink); font: 600 16px Fredoka, system-ui, sans-serif; text-decoration: none; cursor: pointer; box-shadow: 0 3px 0 color-mix(in oklab, var(--inv-cta) 60%, var(--inv-ink)); transition: transform .15s, box-shadow .15s; }
.dn-btn:hover { transform: translateY(-1px); }
.dn-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 color-mix(in oklab, var(--inv-cta) 60%, var(--inv-ink)); }
.dn-btn:focus-visible, .dn button:focus-visible, .dn a:focus-visible, .dn input:focus-visible, .dn textarea:focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 2px; }
.dn-btn.is-quiet { background: transparent; color: var(--inv-ink); box-shadow: inset 0 0 0 1.5px var(--inv-line); }
.dn-btn.is-small { min-height: 40px; padding: 0 16px; font-size: 15px; }
.dn-btn.is-big { min-height: 54px; padding: 0 30px; font-size: 18px; }
.dn-btn[disabled] { opacity: .6; cursor: progress; }
.dn-link { color: var(--inv-ink); font-size: 14px; text-underline-offset: 3px; }

/* Map */
.dn-section { padding-top: 56px; }
.dn-section-head { display: grid; gap: 6px; margin-bottom: 20px; }
.dn-section h2 { font-size: clamp(26px, 6vw, 36px); }
.dn-map-grid { display: grid; gap: 20px; }
@media (min-width: 860px) { .dn-map-grid { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: start; } .dn-map { position: sticky; top: 16px; } }
.dn-map { width: 100%; height: auto; display: block; }
.dn-trail { stroke-dashoffset: 0; }
.dn-map .dn-stop-pin { animation: dn-pin .5s cubic-bezier(.2, 1.6, .4, 1) both; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes dn-pin { from { opacity: 0; transform: translateY(-14px) scale(.5); } to { opacity: 1; transform: none; } }
.dn-stops { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.dn-stops > li { display: grid; grid-template-columns: 36px 1fr; gap: 14px; padding: 18px; border-radius: 22px; background: var(--inv-paper); border: 1px solid var(--inv-line); }
.dn-stops > li > b { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--inv-cta); color: var(--inv-cta-ink); font-size: 17px; }
.dn-stops h3 { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--inv-soft-ink); margin-bottom: 6px; }
.dn-stops p { font-size: 16px; line-height: 1.45; }
.dn-big { font-size: 20px !important; font-weight: 600; }
.dn-discover { margin-top: 10px !important; font-size: 14px !important; }
.dn-chips { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.dn-chips li { padding: 6px 12px; border-radius: 99px; background: var(--inv-moss); font-size: 14px; }

/* Form */
.dn-form { display: grid; gap: 22px; padding: 22px 18px; border-radius: 28px; background: var(--inv-paper); border: 1px solid var(--inv-line); }
@media (min-width: 700px) { .dn-form { padding: 32px; } }
.dn-form-head { display: flex; gap: 14px; align-items: center; }
.dn-form-head .dn-dino { flex: none; }
.dn-field { display: grid; gap: 8px; border: 0; margin: 0; padding: 0; min-width: 0; }
.dn-field > span, .dn-field > legend { font-size: 17px; font-weight: 600; padding: 0; }
.dn-field small { color: var(--inv-soft-ink); font-size: 14px; }
.dn-sub { font-size: 15px !important; font-weight: 500 !important; }
.dn-field input, .dn-field textarea { width: 100%; box-sizing: border-box; padding: 13px 15px; border-radius: 14px; border: 1.5px solid var(--inv-line); background: var(--inv-page); color: var(--inv-ink); font: 400 17px Fredoka, system-ui, sans-serif; resize: vertical; }
.dn-answers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dn-answers button, .dn-picker button { all: unset; box-sizing: border-box; cursor: pointer; text-align: center; border-radius: 16px; border: 1.5px solid var(--inv-line); background: var(--inv-page); transition: background .2s, border-color .2s, transform .15s; }
.dn-answers button { padding: 14px 6px; font-size: 16px; font-weight: 600; }
.dn-answers button.is-on.is-yes { background: color-mix(in oklab, var(--inv-jungle) 22%, var(--inv-paper)); border-color: var(--inv-jungle); }
.dn-answers button.is-on.is-maybe { background: color-mix(in oklab, var(--inv-ember) 28%, var(--inv-paper)); border-color: var(--inv-ember); }
.dn-answers button.is-on.is-no { background: color-mix(in oklab, var(--inv-soft-ink) 18%, var(--inv-paper)); border-color: var(--inv-soft-ink); }
.dn-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dn-stepper { display: grid; gap: 6px; padding: 12px; border-radius: 16px; background: var(--inv-page); border: 1.5px solid var(--inv-line); }
.dn-stepper > span { font-size: 15px; font-weight: 500; }
.dn-stepper > div { display: flex; align-items: center; justify-content: space-between; }
.dn-stepper button { width: 40px; height: 40px; border-radius: 50%; border: 0; background: var(--inv-moss); color: var(--inv-ink); font: 600 22px Fredoka, sans-serif; cursor: pointer; }
.dn-stepper button[disabled] { opacity: .4; cursor: default; }
.dn-stepper output { font-size: 22px; font-weight: 700; }
.dn-picker { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
@media (min-width: 760px) { .dn-picker { grid-template-columns: repeat(6, 1fr); } }
.dn-picker button { display: grid; justify-items: center; gap: 4px; padding: 10px 6px; font-size: 13px; font-weight: 500; }
.dn-picker button .dn-dino { width: 100%; max-width: 86px; }
.dn-picker button:hover { transform: translateY(-2px); }
.dn-picker button.is-on { border-color: var(--inv-cta); background: color-mix(in oklab, var(--inv-cta) 10%, var(--inv-paper)); }
.dn-grow { animation: dn-fade .35s ease both; }
.dn-error { padding: 12px 14px; border-radius: 14px; background: color-mix(in oklab, hsl(var(--destructive)) 14%, var(--inv-paper)); color: hsl(var(--destructive)); font-weight: 500; }

/* Done */
.dn-done { display: grid; justify-items: center; text-align: center; gap: 12px; padding: 32px 20px; border-radius: 28px; background: color-mix(in oklab, var(--inv-jungle) 14%, var(--inv-paper)); border: 1px solid var(--inv-line); animation: dn-fade .5s ease both; }
.dn-done.is-maybe { background: color-mix(in oklab, var(--inv-ember) 18%, var(--inv-paper)); }
.dn-done.is-no { background: var(--inv-paper); }
.dn-done h2 { font-size: clamp(26px, 7vw, 38px); }
.dn-done-dino { width: 150px; animation: dn-walkin 1.4s cubic-bezier(.3, .8, .4, 1) both; }
@keyframes dn-walkin { from { transform: translateX(-60vw); } to { transform: none; } }
.dn-done-party { font-weight: 600; }

/* Herd */
.dn-herd { margin-top: 56px; padding: 36px 0 0; background: linear-gradient(var(--inv-page), var(--inv-moss)); }
.dn-herd h2 { font-size: clamp(26px, 6vw, 36px); }
.dn-herd-counts { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 8px !important; font-size: 17px; color: var(--inv-soft-ink); }
.dn-herd-counts strong { color: var(--inv-ink); }
.dn-herd > .dn-muted { padding: 16px 16px 40px; }
.dn-lane { position: relative; overflow: hidden; padding-top: 16px; }
.dn-track { list-style: none; margin: 0; padding: 0 0 6px; display: flex; width: max-content; animation: dn-march linear infinite; }
.dn-track li { width: 104px; flex: none; display: grid; justify-items: center; align-content: end; gap: 2px; }
.dn-track li span { font-size: 14px; font-weight: 600; padding: 2px 10px; border-radius: 99px; background: var(--inv-paper); border: 1px solid var(--inv-line); white-space: nowrap; max-width: 96px; overflow: hidden; text-overflow: ellipsis; }
.dn-track li.is-me span { background: var(--inv-cta); color: var(--inv-cta-ink); border-color: var(--inv-cta); }
@keyframes dn-march { from { transform: translateX(-50%); } to { transform: translateX(0); } }
.dn-ground { height: 22px; background: repeating-linear-gradient(90deg, var(--inv-leaf) 0 6px, var(--inv-jungle) 6px 9px); opacity: .55; }
@media (prefers-reduced-motion: reduce) { .dn-lane { overflow-x: auto; } }
.dn-sign-off { display: grid; justify-items: center; gap: 14px; text-align: center; padding: 28px 16px 40px; color: var(--inv-soft-ink); background: var(--inv-moss); font-size: 15px; }
.dn-unlock { border: 0; background: none; color: var(--inv-soft-ink); font: 400 13px Fredoka, system-ui, sans-serif; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
`
