import * as React from 'react'
import { qrModules } from './qr'
import * as game from './game'
import type { Player, Question, Quiz, Stage } from './game'

/*
 * The big screen, drawn only from the room's state: lobby, question, the reveal on one shared number
 * line, the scoreboard and the podium. It reads nothing and writes nothing itself; the page passes
 * the buttons the host may press as `actions`.
 */

export type Words = Record<string, any>

export interface HostScreenProps {
  quiz: Quiz
  words: Words
  /** The room's state: `stage`, `link`, `banned`, `player.<id>` and `guess.<game>.<question>.<id>`. */
  state: Record<string, unknown>
  /** For number formats. */
  locale?: string
  /** This window's actor id, to mark its own name. */
  me?: string
  /** Seconds left on the current question; the full time when not given. */
  secondsLeft?: number
  /** The host's buttons (or a note that the host moves on), shown at the foot of each step. */
  actions?: React.ReactNode
  /** One person against bots, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** Shown beside each name in the lobby when the host may remove players. */
  onRemove?: (id: string) => void
}

/** A player's colour, by join order: a theme token, so it follows light and dark mode. */
export const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
export const cssVars = (vars: Record<string, string>) => vars as React.CSSProperties
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => [...part][0]?.toUpperCase() ?? '')
    .join('')

export const formatter = (locale?: string) => {
  const f = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  return (n: number) => f.format(n)
}

export const stageOf = (state: Record<string, unknown>): Stage => (state.stage && typeof state.stage === 'object' ? (state.stage as Stage) : game.lobby())

export const guessIn = (state: Record<string, unknown>, stage: Stage, id: string): number | undefined => {
  const g = state[game.guessKey(stage, id)] as { value?: unknown } | undefined
  return typeof g?.value === 'number' && Number.isFinite(g.value) ? g.value : undefined
}

export function Avatar({ player, size = 36, ring }: { player: Player; size?: number; ring?: boolean }) {
  return (
    <span className={`ce-avatar${ring ? ' ring' : ''}`} style={{ ...cssVars({ '--c': tone(player.seat) }), width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {initials(player.name)}
    </span>
  )
}

export function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Star() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9l-6.1 3.5 1.5-6.8L2.2 9l6.9-.7z" />
    </svg>
  )
}

export function TimerRing({ left, limit }: { left: number; limit: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className={`ce-timer${left <= 5 ? ' urgent' : ''}`} role="timer" aria-label={`${Math.ceil(left)} s`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="track" />
        <circle cx="32" cy="32" r={r} className="arc" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, left / limit))} />
      </svg>
      <span>{Math.ceil(left)}</span>
    </div>
  )
}

function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const quiet = 4
  const size = modules.length + quiet * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quiet} ${y + quiet}h1v1h-1z` : ''))).join('')
  return (
    <figure className="ce-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="bg" />
        <path d={path} className="dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** Seconds between two guesses landing on the line, and when the true value drops in after them. */
const STAGGER = 0.22
const dropAt = (n: number) => 0.5 + n * STAGGER + 0.5

/**
 * The shared number line. Without `answer` it shows only the range (while people guess); with it,
 * every guess lands on the line, left to right, then the true value drops in and the closest light up.
 */
function NumberLine({ q, fmt, guesses, answer, closest, median, words: w }: {
  q: Question
  fmt: (n: number) => string
  guesses: { player: Player; value: number }[]
  answer?: number
  closest?: string[]
  median?: number
  words: Words
}) {
  const xs = guesses.map((g) => game.along(q, g.value))
  const gap = guesses.length > 14 ? 0.03 : 0.05
  const rows = game.lanes(xs, gap)
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x).map((o) => o.i)
  const lanes = Math.min(6, Math.max(1, ...rows.map((r) => r + 1)))
  const drop = dropAt(guesses.length)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => q.min + (q.max - q.min) * k)
  return (
    <div className={`ce-line${answer !== undefined ? ' revealed' : ''}`} style={cssVars({ '--lanes': String(lanes) })}>
      <div className="ce-dots">
        {guesses.map((g, i) => {
          const isClosest = closest?.includes(g.player.id)
          return (
            <div
              key={g.player.id}
              className={`ce-dot${isClosest ? ' closest' : ''}`}
              title={`${g.player.name} · ${fmt(g.value)}`}
              style={{ ...cssVars({ '--c': tone(g.player.seat), '--x': `${xs[i] * 100}%`, '--row': String(Math.min(rows[i], lanes - 1)), '--d': `${0.5 + order.indexOf(i) * STAGGER}s`, '--win': `${drop + 0.6}s` }) }}
            >
              <Avatar player={g.player} size={38} />
              {isClosest && <span className="ce-dot-star"><Star /></span>}
            </div>
          )
        })}
      </div>
      <div className="ce-axis" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="ce-tick" style={cssVars({ '--x': `${game.along(q, t) * 100}%` })}>{fmt(t)}</span>
        ))}
      </div>
      {answer !== undefined && (
        <div className="ce-truth" style={cssVars({ '--x': `${game.along(q, answer) * 100}%`, '--d': `${drop}s` })}>
          <span className="ce-truth-flag">{w.answerIs} {fmt(answer)}</span>
          <i />
        </div>
      )}
      {answer !== undefined && median !== undefined && guesses.length > 1 && (
        <div className="ce-median" style={cssVars({ '--x': `${game.along(q, median) * 100}%`, '--d': `${drop + 0.9}s` })}>
          <b aria-hidden="true">▲</b>
          <span>{w.crowdMedian}</span>
        </div>
      )}
      <ul className="ce-sr">
        {[...guesses].sort((a, b) => a.value - b.value).map((g) => (
          <li key={g.player.id}>{g.player.name}: {fmt(g.value)} {q.unit}</li>
        ))}
      </ul>
    </div>
  )
}

export function HostScreen({ quiz, words: w, state, locale, me, secondsLeft, actions, onRemove, practice }: HostScreenProps) {
  const stage = stageOf(state)
  const players = game.playersIn(state)
  const q = game.current(quiz, stage)
  const limit = game.secondsFor(quiz, q)
  const fmt = formatter(locale)
  const count = quiz.questions.length
  const points = stage.points ?? {}
  const link = typeof state.link === 'string' ? state.link : ''
  const guesses = players.flatMap((player) => {
    const value = guessIn(state, stage, player.id)
    return value === undefined ? [] : [{ player, value: game.snap(q, value) }]
  })
  const ranks = game.ranking(players, points)
  const qId = `${stage.game}.${stage.question}`

  const header = (
    <header className="ce-top">
      <span className="ce-brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M2 16h20M5 13v6M12 11v10M19 13v6" /><circle cx="12" cy="5" r="3" fill="currentColor" /></svg>
        {quiz.title}
      </span>
      {stage.phase !== 'lobby' && stage.phase !== 'final' && <span className="ce-count">{w.questionOf({ n: stage.question + 1, total: count })}</span>}
    </header>
  )

  if (stage.phase === 'lobby')
    return (
      <>
        {header}
        <section className="ce-lobby">
          <div className="ce-join">
            {practice ? (
              <>
                <span className="ce-kicker">{w.practiceKicker}</span>
                <b className="ce-link soft">{w.practiceNote}</b>
              </>
            ) : (
              <>
                <span className="ce-kicker">{w.joinAt}</span>
                {link ? <b className="ce-link">{link}</b> : <b className="ce-link soft">{w.shareThisPage}</b>}
                {link && <QrCode text={link} label={w.scanToJoin} />}
              </>
            )}
            <h1 className="ce-title">{quiz.title}</h1>
            <p className="ce-sub">{w.tagline}</p>
            <ol className="ce-how">
              {!practice && <li>{w.how1}</li>}
              <li>{w.how2}</li>
              <li>{w.how3}</li>
            </ol>
          </div>
          <div className="ce-panel">
            <h2>{w.players}<span className="ce-pill">{players.length}</span></h2>
            <div className="ce-people">
              {players.length === 0 && <span className="ce-empty">{w.noPlayers}</span>}
              {players.map((p) => (
                <span key={p.id} className={`ce-person${p.id === me ? ' me' : ''}`} style={cssVars({ '--c': tone(p.seat) })}>
                  <Avatar player={p} size={26} />
                  {p.name}
                  {onRemove && (
                    <button className="ce-x" onClick={() => onRemove(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="ce-foot">{actions}</div>
          </div>
        </section>
      </>
    )

  if (stage.phase === 'question' || stage.phase === 'reveal') {
    const shown = stage.phase === 'reveal'
    const crowd = stage.crowd
    const winners = players.filter((p) => crowd?.closest.includes(p.id))
    const off = crowd ? Math.abs(crowd.median - q.answer) : 0
    return (
      <>
        {header}
        <section className="ce-play" key={qId + stage.phase}>
          <div className="ce-question">
            <h2>{q.q}</h2>
            <p>{w.between({ min: fmt(q.min), max: fmt(q.max), unit: q.unit })}</p>
          </div>
          {!shown && (
            <div className="ce-waiting">
              <TimerRing left={Math.max(0, secondsLeft ?? limit)} limit={limit} />
              <div className="ce-locked">
                <b>{w.lockedIn({ count: guesses.length })}</b>
                <div className="ce-locked-row">
                  {players.map((p) => (
                    <span key={p.id} className={`ce-locked-one${guessIn(state, stage, p.id) !== undefined ? ' in' : ''}`} title={p.name}>
                      <Avatar player={p} size={34} />
                      <span className="ce-sr">{p.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
          <NumberLine q={q} fmt={fmt} guesses={shown ? guesses : []} answer={shown ? q.answer : undefined} closest={crowd?.closest} median={crowd?.median} words={w} />
          {shown && (
            <div className="ce-after" style={cssVars({ '--d': `${dropAt(guesses.length) + 0.7}s` })}>
              <div className="ce-card big">
                <span className="ce-kicker">{w.closest}</span>
                <b>{winners.length ? winners.map((p) => p.name).join(', ') : w.nobody}</b>
                {winners[0] && <em>{fmt(guesses.find((g) => g.player.id === winners[0].id)?.value ?? 0)} {q.unit} · +{fmt(stage.gained?.[winners[0].id] ?? 0)}</em>}
              </div>
              {crowd && (
                <div className="ce-card">
                  <span className="ce-kicker">{w.theCrowd}</span>
                  <b>{crowd.beatEveryone ? w.crowdWon : off === 0 ? w.crowdExact : w.crowdOff({ off: fmt(off), unit: q.unit, pct: Math.round((off / q.answer) * 100) })}</b>
                  <em>{w.crowdStats({ median: fmt(crowd.median), average: fmt(Math.round(crowd.average)) })}</em>
                </div>
              )}
              {q.fact && (
                <div className="ce-card fact">
                  <span className="ce-kicker">{w.didYouKnow}</span>
                  <p>{q.fact}</p>
                </div>
              )}
            </div>
          )}
          <div className="ce-foot">{actions}</div>
        </section>
      </>
    )
  }

  if (stage.phase === 'board') {
    const before = game.ranking(players, stage.before ?? {})
    const top = ranks.slice(0, 6)
    return (
      <>
        {header}
        <section className="ce-board">
          <h1 className="ce-board-title">{w.scoreboard}</h1>
          {ranks.length === 0 && <p className="ce-empty">{w.noPlayers}</p>}
          <ol className="ce-table">
            {top.map((p, place) => {
              const shift = before.findIndex((b) => b.id === p.id) - place
              const gained = stage.gained?.[p.id]
              return (
                <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ animationDelay: `${place * 0.08}s` }}>
                  <span className="ce-place">{place + 1}</span>
                  <Avatar player={p} size={34} />
                  <span className="ce-name">
                    {p.name}
                    {stage.crowd?.closest.includes(p.id) && <em className="ce-badge"><Star />{w.closestBadge}</em>}
                  </span>
                  <span className={`ce-move${shift > 0 ? ' up' : shift < 0 ? ' down' : ''}`}>{shift > 0 ? `▲ ${shift}` : shift < 0 ? `▼ ${-shift}` : ''}</span>
                  <span className="ce-gain">{gained === undefined ? w.noGuess : `+${fmt(gained)}`}</span>
                  <span className="ce-score">{fmt(points[p.id] ?? 0)}</span>
                </li>
              )
            })}
          </ol>
          {ranks.length > top.length && <p className="ce-empty">{w.andMore({ count: ranks.length - top.length })}</p>}
          <div className="ce-foot">{actions}</div>
        </section>
      </>
    )
  }

  return (
    <>
      {header}
      <section className="ce-final">
        <span className="ce-kicker">{w.winnerIs}</span>
        <h1 className="ce-winner">{ranks[0]?.name ?? w.nobody}</h1>
        <div className="ce-podium">
          {[1, 0, 2].map((place) => {
            const p = ranks[place]
            if (!p) return <div key={place} />
            return (
              <div key={p.id} className={`ce-step p${place + 1}`} style={cssVars({ '--c': tone(p.seat) })}>
                <Avatar player={p} size={place === 0 ? 60 : 46} />
                <span className="ce-step-name">{p.name}</span>
                <span className="ce-step-score">{fmt(points[p.id] ?? 0)}</span>
                <div className="ce-block"><b>{place + 1}</b></div>
              </div>
            )
          })}
        </div>
        {ranks.length > 3 && (
          <p className="ce-rest">
            {ranks.slice(3).map((p, i) => <span key={p.id}>{i + 4}. {p.name} · {fmt(points[p.id] ?? 0)}</span>)}
          </p>
        )}
        <div className="ce-foot center">{actions}</div>
      </section>
    </>
  )
}
