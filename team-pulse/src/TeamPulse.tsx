import * as React from 'react'
import * as kunobi from 'kunobi'
import { CSS } from './styles'
import { qrModules } from './qr'
import * as game from './game'
import type { Answer, Pulse, Slide, Stage, Tally, Vote } from './game'
import { BOTS, botAnswer } from './bots'
import { YOU, thinkingTime, usePracticeRoom } from '../../lib/practice-room'
import { onWeb } from '../../lib/web'

/*
 * Live audience slides for a team: the host's screen (a TV, a projector, a shared screen in a call)
 * shows each prompt and the room's answers as they come in; everyone answers from their own phone.
 * Everything lives in a room (`team-pulse-room`): only the host moves the slides, hides or reveals
 * results and locks a slide (`stage`); each person writes only their own name (`person.<id>`) and
 * their own answers (`vote.<id>`). The big screen shows counts, never who said what. To try the
 * slides alone (or where there is no room to share, as in a page framed in another site), one person
 * runs them with bot teammates in a room kept in the page.
 *
 * `HostScreen` and `PhoneScreen` draw from the room's state alone; `TeamPulse` reads the room and
 * passes it to them.
 */

type Words = Record<string, any>
type State = Record<string, unknown>

/* Shared state, where this build has it. Builds and previews without it show the lobby. */
interface Room {
  status: string
  state?: State
  revision?: number
  canEdit?: boolean
  actor?: { kind: string; id: string }
  participants?: { id: string; name?: string; self: boolean; role: string }[]
  apply?: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
}
const K = kunobi as Record<string, any>
const useRoom: (name: string) => Room = typeof K.useSession === 'function' ? K.useSession : () => ({ status: 'refused' })

const LETTERS = 'ABCDEF'
const tone = (i: number) => `hsl(var(--chart-${(i % 8) + 1}))`
/** Options' colours, spread over the theme's chart colours so neighbours never match. */
const OPTION_TONES = [0, 3, 1, 4, 6, 2]
const optionTone = (i: number) => tone(OPTION_TONES[i % OPTION_TONES.length])
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties

/** The stage in the room, or the lobby before anyone started. */
export const stageOf = (pulse: Pulse, state: State): Stage => {
  const s = state.stage as Stage | undefined
  return s && typeof s.at === 'number' ? { ...game.lobby(pulse, s.run), ...s } : game.lobby(pulse)
}
const peopleIn = (state: State) =>
  Object.entries(state)
    .flatMap(([key, value]) => {
      const name = game.cleanName((value as { name?: unknown } | null)?.name)
      return key.startsWith('person.') && name ? [{ id: key.slice(7), name, joined: Number((value as { joined?: unknown }).joined) || 0 }] : []
    })
    .sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))
/** A slide's results: frozen while it is locked, live otherwise. */
const resultsOf = (pulse: Pulse, stage: Stage, state: State, slide: Slide): Tally =>
  stage.locked[slide.id] ?? game.tally(pulse, slide, game.votesIn(state, stage.run))

/* ---------- Small pieces ---------- */

const ICONS: Record<string, string> = {
  words: 'M7 18a4 4 0 01-.6-8 5.5 5.5 0 0110.7-1.2A4.5 4.5 0 0117.5 18z',
  poll: 'M4 6h12M4 12h16M4 18h8',
  points: 'M6 20V10M12 20V4M18 20v-7',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 005.4-1.6',
  lock: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  unlock: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 016.8-1.2',
  next: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
}
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

/** The join link as a QR code, for phones in the room to scan off the big screen. */
function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const quiet = 4
  const size = modules.length + quiet * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quiet} ${y + quiet}h1v1h-1z` : ''))).join('')
  return (
    <figure className="tp-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="tp-qr-bg" />
        <path d={path} className="tp-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** The word cloud: size by how many people gave the word, laid out along a spiral so it only grows. */
function Cloud({ tally, w, compact = false }: { tally: Tally; w: Words; compact?: boolean }) {
  const list = game.words(tally)
  const placed = React.useMemo(() => game.layout(list, compact ? { min: 14, max: 46, limit: 14 } : {}), [JSON.stringify(list), compact]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return <p className="tp-empty">{w.noWordsYet}</p>
  const b = game.bounds(placed, compact ? 360 : 640, compact ? 200 : 320)
  return (
    <div className={`tp-cloud${compact ? ' compact' : ''}`}>
      <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} aria-hidden="true">
        {placed.map((p) => (
          <g key={p.text} style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
            <text fontSize={p.size} style={css({ '--c': tone(game.hue(p.text)) })}>
              {p.text}
            </text>
          </g>
        ))}
      </svg>
      <ul className="tp-sr">
        {list.map((l) => (
          <li key={l.text}>{w.wordCount({ word: l.text, count: l.count })}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Horizontal bars, one per option. A poll keeps the data's order; points are ranked, and a row
 * slides to its new place when the ranking changes. Every row says its number, never only a colour.
 */
function Bars({ slide, tally, w, compact = false }: { slide: Slide; tally: Tally; w: Words; compact?: boolean }) {
  const points = slide.kind === 'points'
  const rows = game.ranked(slide, tally)
  // On the summary a poll is ranked too, so its top three are the three most chosen.
  const order = points || compact ? rows : [...rows].sort((a, b) => a.i - b.i)
  const sum = Object.values(tally.counts).reduce((a, b) => a + b, 0)
  const top = Math.max(1, ...rows.map((r) => r.value))
  const shown = compact ? order.slice(0, 3) : order
  const rank = new Map(rows.map((r, i) => [r.id, i]))
  return (
    <ol className={`tp-bars${compact ? ' compact' : ''}`} style={css({ '--rows': shown.length })}>
      {shown.map((r, place) => {
        const pct = sum ? Math.round((r.value / sum) * 100) : 0
        const lead = r.value > 0 && rank.get(r.id) === 0
        return (
          <li key={r.id} className={lead ? 'lead' : ''} style={css({ '--y': place, '--c': optionTone(r.i) })}>
            <span className="tp-badge">{points ? place + 1 : LETTERS[r.i]}</span>
            <span className="tp-bar-label">{r.label}</span>
            <span className="tp-bar-track">
              <i style={{ width: `${(r.value / top) * 100}%` }} />
            </span>
            <span className="tp-bar-num">
              <b>{points ? w.pts({ count: r.value }) : r.value}</b> {pct}%
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Results({ slide, tally, w, compact }: { slide: Slide; tally: Tally; w: Words; compact?: boolean }) {
  return slide.kind === 'words' ? <Cloud tally={tally} w={w} compact={compact} /> : <Bars slide={slide} tally={tally} w={w} compact={compact} />
}

/* ---------- The big screen ---------- */

/** What only the host's window has: moving the pulse on and showing the join link. */
export interface HostControls {
  move: (to: Stage) => void
  setLink: (link: string) => void
  error?: string
}

export interface HostScreenProps {
  pulse: Pulse
  words: Words
  /** The room's state: `stage`, `link`, `person.<id>` and `vote.<id>` keys. */
  state: State
  /** Present in the host's window only. */
  controls?: HostControls
  /** What the lobby shows to someone who is not the host (claiming the host, or a status line). */
  lobbyExtra?: React.ReactNode
  /** One person with bot teammates, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** The host's own answer controls beside the results, when they answer on this screen too. */
  pad?: React.ReactNode
  /** One more host button: trying the slides with bots, or leaving them. */
  extra?: React.ReactNode
}

export function HostScreen({ pulse, words: w, state, controls, lobbyExtra, practice, pad, extra }: HostScreenProps) {
  const stage = stageOf(pulse, state)
  const slide = game.slideAt(pulse, stage)
  const people = peopleIn(state)
  const link = typeof state.link === 'string' ? state.link : ''
  const count = pulse.slides.length
  const [linkDraft, setLinkDraft] = React.useState('')

  const go = (to: Stage) => controls?.move(to)
  const hidden = !!slide && game.isHidden(pulse, stage, slide.id)
  const locked = !!slide && !!stage.locked[slide.id]
  const tally = slide ? resultsOf(pulse, stage, state, slide) : undefined

  React.useEffect(() => {
    if (!controls) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return
      const k = e.key.toLowerCase()
      if ((k === 'arrowright' || k === 'enter') && !game.isSummary(pulse, stage)) go(game.next(pulse, stage))
      else if (k === 'arrowleft' && stage.at > 0) go(game.back(pulse, stage))
      else if (k === 'h' && slide) go(game.toggleHidden(pulse, stage, slide.id))
      else if (k === 'l' && slide && tally) go(game.toggleLock(stage, slide.id, tally))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const lobby = () => (
    <section className="tp-lobby">
      <div className="tp-join">
        <span className="tp-kicker">{practice ? w.practiceKicker : w.joinAt}</span>
        {practice ? <b className="tp-link soft note">{w.practiceNote}</b> : link ? <b className="tp-link">{link}</b> : <b className="tp-link soft">{w.shareThisPage}</b>}
        {!practice && link && <QrCode text={link} label={w.scanToJoin} />}
        {controls && !practice && (
          <div className="tp-field small">
            <input value={linkDraft} placeholder={w.pasteLink} aria-label={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (controls.setLink(linkDraft), setLinkDraft(''))} />
            <button className="tp-btn ghost" onClick={() => (controls.setLink(linkDraft), setLinkDraft(''))}>
              {link && !linkDraft.trim() ? w.clear : w.show}
            </button>
          </div>
        )}
        <h1 className="tp-title">{pulse.title}</h1>
        {pulse.subtitle && <p className="tp-sub">{pulse.subtitle}</p>}
      </div>
      <div className="tp-panel">
        <h2>
          {w.inTheRoom} <span className="tp-pill">{people.length}</span>
        </h2>
        <div className="tp-people">
          {people.length === 0 && <span className="tp-empty">{w.noPeople}</span>}
          {people.map((p, i) => (
            <span key={p.id} className="tp-person" style={css({ '--c': tone(i) })}>
              {p.name}
            </span>
          ))}
        </div>
        <h2>{w.slides({ count })}</h2>
        <ol className="tp-agenda">
          {pulse.slides.map((s) => (
            <li key={s.id}>
              <Icon name={s.kind} /> <span>{s.prompt}</span> <em>{w.kinds[s.kind]}</em>
            </li>
          ))}
        </ol>
        {controls ? (
          <>
            <button className="tp-btn big" onClick={() => go(game.next(pulse, stage))}>
              {w.start} <Icon name="next" />
            </button>
            {extra}
          </>
        ) : (
          lobbyExtra
        )}
      </div>
    </section>
  )

  const slideView = (s: Slide, t: Tally) => (
    <section className="tp-slide" key={s.id}>
      <div className="tp-slide-head">
        <span className="tp-kind">
          <Icon name={s.kind} /> {w.kinds[s.kind]}
        </span>
        <h1 className="tp-prompt">{s.prompt}</h1>
        <div className="tp-flags">
          <span className="tp-pill big" aria-live="polite">{w.answered({ count: t.n })}</span>
          {hidden && <span className="tp-flag"><Icon name="eyeOff" size={15} /> {w.hiddenFlag}</span>}
          {locked && <span className="tp-flag"><Icon name="lock" size={15} /> {w.lockedFlag}</span>}
        </div>
      </div>
      <div className={`tp-body${pad ? ' with-pad' : ''}`}>
        <div className="tp-results">
          {hidden ? (
            <div className="tp-curtain">
              <b>{t.n}</b>
              <span>{w.curtain({ count: t.n })}</span>
            </div>
          ) : (
            <Results slide={s} tally={t} w={w} />
          )}
        </div>
        {pad && <aside className="tp-pad" aria-label={w.yourAnswer}>{pad}</aside>}
      </div>
      {!controls && <p className="tp-hint">{s.kind === 'points' ? w.hintPoints : s.kind === 'poll' ? w.hintPoll : w.hintWords({ count: game.maxWords(pulse) })}</p>}
    </section>
  )

  const summary = () => (
    <section className="tp-summary">
      <span className="tp-kicker">{w.summaryKicker}</span>
      <h1 className="tp-title">{pulse.title}</h1>
      <div className="tp-cards">
        {pulse.slides.map((s, i) => {
          const t = resultsOf(pulse, stage, state, s)
          return (
            <article key={s.id} className="tp-card" style={{ animationDelay: `${i * 0.12}s` }}>
              <span className="tp-kind">
                <Icon name={s.kind} /> {w.answered({ count: t.n })}
              </span>
              <h2>{s.prompt}</h2>
              <Results slide={s} tally={t} w={w} compact />
            </article>
          )
        })}
      </div>
    </section>
  )

  return (
    <div className="tp-screen">
      <header className="tp-top">
        <span className="tp-chip brand">{pulse.title}</span>
        {stage.at >= 0 && (
          <span className="tp-progress" aria-label={game.isSummary(pulse, stage) ? w.summary : w.slideOf({ n: stage.at + 1, total: count })}>
            {[...pulse.slides, null].map((s, i) => (
              <i key={s?.id ?? 'summary'} className={i === stage.at ? 'on' : i < stage.at ? 'done' : ''} />
            ))}
          </span>
        )}
      </header>
      {stage.at < 0 ? lobby() : slide && tally ? slideView(slide, tally) : summary()}
      {controls && stage.at >= 0 && (
        <nav className="tp-hostbar" aria-label={w.hostControls}>
          <button className="tp-btn ghost" onClick={() => go(game.back(pulse, stage))} disabled={stage.at === 0}>
            <Icon name="back" /> {w.back}
          </button>
          {slide && tally && (
            <>
              <button className="tp-btn ghost" aria-pressed={hidden} onClick={() => go(game.toggleHidden(pulse, stage, slide.id))} title="H">
                <Icon name={hidden ? 'eye' : 'eyeOff'} /> {hidden ? w.reveal : w.hide}
              </button>
              <button className="tp-btn ghost" aria-pressed={locked} onClick={() => go(game.toggleLock(stage, slide.id, tally))} title="L">
                <Icon name={locked ? 'unlock' : 'lock'} /> {locked ? w.unlock : w.lock}
              </button>
            </>
          )}
          {extra}
          <span className="tp-grow" />
          {controls.error && <span className="tp-status bad">{w.moveFailed({ reason: controls.error })}</span>}
          {game.isSummary(pulse, stage) ? (
            <button className="tp-btn" onClick={() => go(game.again(pulse, stage))}>
              {w.again}
            </button>
          ) : (
            <button className="tp-btn" onClick={() => go(game.next(pulse, stage))}>
              {stage.at + 1 < count ? w.next : w.toSummary} <Icon name="next" />
            </button>
          )}
        </nav>
      )}
    </div>
  )
}

/* ---------- The phone ---------- */

export interface PhoneScreenProps {
  pulse: Pulse
  words: Words
  state: State
  /** This person's actor id in the room. */
  me: string
  /** Writes this person's answer to one slide (undefined clears it). */
  answer: (slideId: string, value: Answer | undefined) => void
  /** The join box, for someone who has not given a name yet. */
  join: React.ReactNode
  /** Beside the big screen's slide, which already shows its prompt: only the answer controls. */
  inline?: boolean
}

export function PhoneScreen({ pulse, words: w, state, me, answer, join, inline }: PhoneScreenProps) {
  const stage = stageOf(pulse, state)
  const slide = game.slideAt(pulse, stage)
  const person = peopleIn(state).find((p) => p.id === me)
  const vote = state[`vote.${me}`] as Vote | undefined
  const mine = vote?.run === stage.run ? vote.answers[slide?.id ?? ''] : undefined
  const locked = !!slide && !!stage.locked[slide.id]
  const [draft, setDraft] = React.useState('')
  const saved = (a: Answer | undefined) => (a && typeof a === 'object' && !Array.isArray(a) ? a : {})
  const [split, setSplit] = React.useState<Record<string, number>>(() => (slide?.kind === 'points' ? saved(mine) : {}))

  // A new slide starts the points from what this person sent before, or from nothing.
  React.useEffect(() => {
    setSplit(slide?.kind === 'points' ? saved(mine) : {})
    setDraft('')
  }, [slide?.id, stage.run]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!person) return <section className="tp-phone-card">{join}</section>
  if (stage.at < 0)
    return (
      <section className="tp-phone-card">
        <span className="tp-hello" style={css({ '--c': tone(0) })}>{person.name.slice(0, 1).toUpperCase()}</span>
        <h1>{w.youreIn({ name: person.name })}</h1>
        <p>{w.waitStart}</p>
        {join}
      </section>
    )
  if (!slide)
    return (
      <section className="tp-phone-card">
        <h1>{w.thanks}</h1>
        <p>{w.lookUp}</p>
      </section>
    )

  const words = Array.isArray(mine) ? mine : []
  const max = game.maxWords(pulse)
  const addWord = () => {
    const next = game.addWord(words, draft, max)
    if (next !== words) answer(slide.id, next)
    setDraft('')
  }
  const total = game.splitTotal(split)
  const step = game.stepOf(pulse)
  const sent = !!mine && JSON.stringify(mine) === JSON.stringify(split)

  return (
    <section className="tp-phone" key={slide.id}>
      {inline ? (
        <span className="tp-kicker">{w.yourAnswer}</span>
      ) : (
        <>
          <span className="tp-kind">
            <Icon name={slide.kind} /> {w.slideOf({ n: stage.at + 1, total: pulse.slides.length })}
          </span>
          <h1 className="tp-phone-prompt">{slide.prompt}</h1>
        </>
      )}
      {locked && (
        <p className="tp-flag wide">
          <Icon name="lock" size={15} /> {w.lockedPhone}
        </p>
      )}

      {slide.kind === 'words' && (
        <>
          {!locked && words.length < max && (
            <div className="tp-field">
              <input value={draft} maxLength={game.MAX_WORD} placeholder={w.wordPlaceholder} aria-label={w.wordPlaceholder} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWord()} />
              <button className="tp-btn" onClick={addWord} disabled={!game.normalize(draft)}>
                {w.add}
              </button>
            </div>
          )}
          <p className="tp-status">{locked ? '' : words.length < max ? w.wordsLeft({ count: max - words.length }) : w.wordsDone}</p>
          <ul className="tp-mywords">
            {words.map((word) => (
              <li key={word}>
                {word}
                {!locked && (
                  <button className="tp-x" aria-label={w.removeWord({ word })} onClick={() => answer(slide.id, words.filter((x) => x !== word))}>
                    <Icon name="x" size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {slide.kind === 'poll' && (
        <div className="tp-choices" role="group" aria-label={slide.prompt}>
          {(slide.options ?? []).map((o, i) => (
            <button key={o.id} className={`tp-choice${mine === o.id ? ' on' : ''}`} style={css({ '--c': optionTone(i) })} aria-pressed={mine === o.id} disabled={locked} onClick={() => answer(slide.id, o.id)}>
              <span className="tp-badge">{mine === o.id ? <Icon name="check" size={16} /> : LETTERS[i]}</span>
              {o.label}
            </button>
          ))}
          {!locked && <p className="tp-status">{mine ? w.pollChange : w.pollPick}</p>}
        </div>
      )}

      {slide.kind === 'points' && (
        <>
          <div className="tp-left" role="status">
            <b>{game.TOTAL - total}</b> {w.pointsLeft}
            <span className="tp-meter"><i style={{ width: `${total}%` }} /></span>
          </div>
          <ul className="tp-steppers">
            {(slide.options ?? []).map((o, i) => {
              const v = split[o.id] ?? 0
              return (
                <li key={o.id} style={css({ '--c': optionTone(i) })}>
                  <span className="tp-step-label">{o.label}</span>
                  <button className="tp-step" aria-label={w.less({ label: o.label })} disabled={locked || v === 0} onClick={() => setSplit(game.stepSplit(split, o.id, -step))}>−</button>
                  <b className="tp-step-value" aria-label={w.pts({ count: v })}>{v}</b>
                  <button className="tp-step" aria-label={w.more({ label: o.label })} disabled={locked || total >= game.TOTAL} onClick={() => setSplit(game.stepSplit(split, o.id, step))}>+</button>
                </li>
              )
            })}
          </ul>
          {!locked && (
            <button className="tp-btn big" disabled={!game.validSplit(split, slide.options ?? []) || sent} onClick={() => answer(slide.id, split)}>
              {sent ? <><Icon name="check" /> {w.sent}</> : mine ? w.update : w.send}
            </button>
          )}
          {!locked && total !== game.TOTAL && <p className="tp-status">{w.mustTotal}</p>}
        </>
      )}
    </section>
  )
}

/* ---------- The room ---------- */

export function TeamPulse({ pulse, words: w }: { pulse: Pulse; words: Words }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // With bots: chosen from the lobby, or the only way to try the slides where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const state = (live && room.state ? room.state : {}) as State
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage = stageOf(pulse, state)
  const host = !!me && state.chair === me
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const selfName = room.participants?.find((p) => p.self)?.name
  const person = me ? peopleIn(state).find((p) => p.id === me) : undefined
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState('')
  const busy = React.useRef(false)
  const claimed = React.useRef('')

  // Whoever may host says so, as the live quiz does: the Space's people in Kunobi, or on a web link a
  // visitor who unlocked the `editor` role. Nobody takes the chair from a host who is still here.
  const roles: string[] | undefined = Array.isArray(state.roles) ? (state.roles as string[]) : undefined
  const chair = typeof state.chair === 'string' ? state.chair : ''
  const hostHere = !!chair && (!here || here.has(chair))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    room.apply({ type: 'set', key: 'chair', value: me }).then(
      (r) => setError(r.status === 'applied' || r.status === 'duplicate' ? '' : r.status),
      (e) => setError(String(e?.message ?? e)),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'

  // With bots: the visitor hosts and answers; the teammates come in one after another, then each
  // answers every open slide after a moment of thought, as people with a phone in hand would.
  const slide = game.slideAt(pulse, stage)
  const slideOpen = !!slide && !stage.locked[slide.id]
  React.useEffect(() => {
    if (!practicing || stage.at >= 0) return
    if (!practice.state[`person.${YOU}`]) void practice.apply({ type: 'set', key: `person.${YOU}`, value: { name: w.you, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`person.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `person.${b.id}`, value: { name: b.name, joined: Date.now() } }), 700 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.at]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!practicing || !slide || !slideOpen) return
    const timers = BOTS.flatMap((b) => {
      const vote = practice.state[`vote.${b.id}`] as Vote | undefined
      const answers = vote?.run === stage.run ? vote.answers : {}
      if (!practice.state[`person.${b.id}`] || answers[slide.id] !== undefined) return []
      const value = botAnswer(pulse, slide, b.keen)
      if (value === undefined) return []
      // Each teammate writes only their own key, and only once a slide, so the answers they gave
      // on earlier slides (read when this slide opened) are still theirs.
      return [setTimeout(() => void practice.apply({ type: 'set', key: `vote.${b.id}`, value: { run: stage.run, answers: { ...answers, [slide.id]: value } } }), thinkingTime(20) * 1000)]
    })
    return () => timers.forEach(clearTimeout)
  }, [practicing, slide?.id, slideOpen, stage.run]) // eslint-disable-line react-hooks/exhaustive-deps

  /** The host moves the pulse on only from the state it saw, so two host windows never both move it. */
  const move = (to: Stage) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then(
        (r) => setError(r.status === 'applied' || r.status === 'duplicate' ? '' : r.status),
        (e) => setError(String(e?.message ?? e)),
      )
      .finally(() => {
        busy.current = false
      })
  }
  const setLink = (link: string) => host && void room.apply?.({ type: 'set', key: 'link', value: link.trim().slice(0, 200) })
  const join = () => {
    const chosen = game.cleanName(name || person?.name || selfName)
    if (!canAct || !me || !chosen) return
    void room.apply?.({ type: 'set', key: `person.${me}`, value: { name: chosen, joined: (state[`person.${me}`] as { joined?: number })?.joined ?? Date.now() } })
    setName('')
  }
  /** Each person keeps all their answers of this run in their own key; another run starts afresh. */
  const answer = (slideId: string, value: Answer | undefined) => {
    if (!canAct || !me) return
    const slide = pulse.slides.find((s) => s.id === slideId)
    if (!slide || stage.locked[slideId]) return
    const prev = state[`vote.${me}`] as Vote | undefined
    const answers = { ...(prev?.run === stage.run ? prev.answers : {}) }
    if (value === undefined || (Array.isArray(value) && !value.length)) delete answers[slideId]
    else answers[slideId] = value
    void room.apply?.({ type: 'set', key: `vote.${me}`, value: { run: stage.run, answers } })
  }

  const joinBox = canAct && (
    <div className="tp-join-box">
      {!person && <h1>{w.joinTitle}</h1>}
      <div className="tp-field">
        <input value={name} maxLength={game.MAX_NAME} placeholder={person?.name || selfName || w.namePlaceholder} aria-label={w.yourName} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} />
        <button className="tp-btn" onClick={join} disabled={!(name.trim() || person?.name || selfName)}>
          {person ? w.rename : w.join}
        </button>
      </div>
      {!person && <p className="tp-status">{w.anonymous}</p>}
    </div>
  )
  // In the lobby, anyone can try the slides with bots instead, and come back to the room after. While
  // the slides run with bots, the start is one press away: back to the lobby, with the answers cleared.
  const botsButton =
    practicing && stage.at >= 0 && !game.isSummary(pulse, stage) ? (
      <button className="tp-btn ghost" onClick={() => void practice.apply({ type: 'set', key: 'stage', value: game.again(pulse, stage) })}>{w.backToStart}</button>
    ) : stage.at >= 0 || (practicing && noRoom) ? null : practicing ? (
      <button className="tp-btn ghost" onClick={() => setChosePractice(false)}>{w.backToRoom}</button>
    ) : (
      <button className="tp-btn ghost" onClick={() => setChosePractice(true)}>{w.playBots}</button>
    )
  const lobbyExtra = (
    <div className="tp-go">
      <p className="tp-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitStart : w.noHost}</p>
      {mayHost && (
        <button className="tp-btn" onClick={claim}>
          {hostHere ? w.takeOver : w.runIt}
        </button>
      )}
      {canUnlockHost && (
        <button className="tp-btn ghost" onClick={() => K.requestRole('editor')}>
          {w.iAmHost}
        </button>
      )}
      {botsButton}
      {error && <p className="tp-status bad">{w.claimFailed({ reason: error })}</p>}
    </div>
  )

  // The host's window is the big screen, and so is any window that cannot answer; everyone else gets the phone.
  const phone = canAct && !host && !!me

  return (
    <div className="tp-root">
      <style>{CSS}</style>
      <div className="tp-wrap">
        <div className={`tp-stage${phone ? ' phone' : ''}`}>
          {phone ? (
            <>
              <PhoneScreen pulse={pulse} words={w} state={state} me={me} answer={answer} join={joinBox} />
              {!person && mayHost && <div className="tp-phone-card">{lobbyExtra}</div>}
            </>
          ) : (
            <HostScreen
              pulse={pulse}
              words={w}
              state={state}
              controls={host ? { move, setLink, error } : undefined}
              lobbyExtra={lobbyExtra}
              practice={practicing}
              extra={host ? botsButton : undefined}
              pad={practicing && host && me && person && slide ? <PhoneScreen pulse={pulse} words={w} state={state} me={me} answer={answer} join={null} inline /> : undefined}
            />
          )}
        </div>
        <div className="tp-notes">
          <p>
            <b>{w.howTitle}</b> {w.howBody}
          </p>
          {!onWeb() && (
            <p>
              <b>{w.changeTitle}</b> {w.changeBody} <code>{w.dataFile}</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
