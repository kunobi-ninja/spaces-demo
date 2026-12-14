import * as React from 'react'
import * as game from './game'
import type { Game, Stage } from './game'
import { WorldMap } from './WorldMap'
import type { MapPin } from './WorldMap'
import { qrModules } from './qr'

/*
 * The big screen, drawn only from the room's state: the lobby with the join link, each round's clue,
 * the reveal (every pin, then the true spot and a line from each pin to it), the scoreboard and the
 * podium. It reads nothing itself, so the same picture shows in the app and in a still render.
 */

export type Words = Record<string, any>

/** What the host's window can do; without it, the screen only watches. */
export interface HostControls {
  next: () => void
  reveal: () => void
  kick: (id: string) => void
}

export interface HostScreenProps {
  /** The room's state (`stage`, `player.<id>`, `guess.<game>.<round>.<id>`, `link`, `banned`). */
  state: Record<string, unknown>
  data: Game
  words: Words
  /** For number formats. */
  locale?: string
  /** This window's actor id, to mark its own name. */
  me?: string
  /** Seconds left in the round, on the host's clock. */
  secondsLeft?: number
  host?: HostControls
  /** Under the players in the lobby: the join box, or the button to run the game. */
  lobbyExtra?: React.ReactNode
  /** Next to the join link in the lobby: the host's field for it. */
  linkExtra?: React.ReactNode
  /** A line by the host's buttons: why a move did not go through. */
  status?: React.ReactNode
  /** One person against bots, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** Practicing, the host is a player too: the round's map takes their pin (no `onPick` once it is locked in). */
  pick?: { onPick?: (at: game.Guess) => void; at: game.Guess | null; tone: string; letter: string }
}

export const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
const css = (vars: Record<string, string>) => vars as React.CSSProperties

export function Avatar({ name, seat, size = 30 }: { name: string; seat: number; size?: number }) {
  return (
    <span className="ww-avatar" style={{ ...css({ '--c': tone(seat) }), width: size, height: size, fontSize: size * 0.46 }} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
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

function Crown() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
    </svg>
  )
}

const KIND_ICON: Record<string, string> = {
  landmark: 'M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10h18L12 4z',
  nature: 'M2 20l7-12 4 6 3-4 6 10z',
  city: 'M3 21V9l5-3v15M8 21V4h8v17M16 21V11h5v10M2 21h20',
}

export function KindBadge({ kind, words: w }: { kind: string; words: Words }) {
  return (
    <span className="ww-kind">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d={KIND_ICON[kind] ?? KIND_ICON.landmark} />
      </svg>
      {w.kinds[kind] ?? kind}
    </span>
  )
}

export function Timer({ left, limit }: { left: number; limit: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className={`ww-timer${left <= 10 ? ' urgent' : ''}`} aria-label={`${Math.ceil(left)} s`}>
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
    <figure className="ww-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="ww-qr-bg" />
        <path d={path} className="ww-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** "1,234 km" in the reader's number format. */
export const kmText = (w: Words, km: number, locale?: string) => w.km({ km: km.toLocaleString(locale) })

export function HostScreen({ state, data, words: w, locale, me, secondsLeft, host, lobbyExtra, linkExtra, status, practice, pick }: HostScreenProps) {
  const stage: Stage = game.stageIn(state)
  const players = game.playersIn(state)
  const round = game.current(data, stage)
  const total = data.rounds.length
  const points = stage.points ?? {}
  const link = typeof state.link === 'string' ? state.link : ''
  const guesses = game.guessesIn(state, stage, players)
  const fmt = (km: number) => kmText(w, km, locale)

  const moveOn = (label: string) =>
    host ? (
      <button className="ww-btn" onClick={host.next}>
        {label} <Arrow />
      </button>
    ) : (
      <span className="ww-status">{w.hostMovesOn}</span>
    )
  const foot = (button: React.ReactNode) => (
    <div className="ww-foot">
      <span>{status}</span>
      {button}
    </div>
  )

  if (stage.phase === 'lobby')
    return (
      <section className="ww-lobby">
        <div className="ww-join">
          {practice ? (
            <>
              <span className="ww-kicker">{w.practiceKicker}</span>
              <b className="ww-link soft">{w.practiceNote}</b>
            </>
          ) : (
            <>
              <span className="ww-kicker">{w.joinAt}</span>
              {link ? <b className="ww-link">{link}</b> : <b className="ww-link soft">{w.shareThisPage}</b>}
              {link && <QrCode text={link} label={w.scanToJoin} />}
              {linkExtra}
            </>
          )}
          <h1 className="ww-title">{data.title}</h1>
          <p className="ww-sub">{w.summary({ count: total })}</p>
          <div className="ww-lobby-map" aria-hidden="true">
            <WorldMap label="" fit={game.startView(data)} fallbackWidth={520} />
          </div>
        </div>
        <div className="ww-panel">
          <h2>
            {w.players}
            <span className="ww-pill">{players.length}</span>
          </h2>
          <div className="ww-people">
            {players.length === 0 && <span className="ww-empty">{w.noPlayers}</span>}
            {players.map((p) => (
              <span key={p.id} className={`ww-person${p.id === me ? ' me' : ''}`} style={css({ '--c': tone(p.seat) })}>
                <Avatar name={p.name} seat={p.seat} size={24} />
                {p.name}
                {host && !practice && (
                  <button className="ww-x" onClick={() => host.kick(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                )}
              </span>
            ))}
          </div>
          {lobbyExtra}
          {host && (
            <div className="ww-foot">
              <span>{status}</span>
              <button className="ww-btn big" onClick={host.next} disabled={players.length === 0}>
                {w.start} <Arrow />
              </button>
            </div>
          )}
        </div>
      </section>
    )

  if (stage.phase === 'round') {
    const limit = game.secondsFor(data)
    const locked = players.filter((p) => guesses[p.id])
    return (
      <section className="ww-play" key={`${stage.game}.${stage.round}`}>
        <div className="ww-clue">
          <div className="ww-clue-top">
            <span className="ww-count">{w.roundOf({ n: stage.round + 1, total })}</span>
            <KindBadge kind={round.kind} words={w} />
          </div>
          <h2>{w.whereIs({ clue: round.clue })}</h2>
          {round.hint && <p className="ww-hint">{round.hint}</p>}
        </div>
        <div className="ww-map-frame ww-round-map">
          <WorldMap
            label={pick?.onPick ? w.pickLabel : w.mapLabel}
            fit={game.startView(data, round)}
            fallbackWidth={1100}
            onPick={pick?.onPick}
            draft={pick?.at}
            draftTone={pick?.tone}
            draftLetter={pick?.letter}
            zoomIn={w.zoomIn}
            zoomOut={w.zoomOut}
            pinSize={1.35}
          />
          <div className="ww-over">
            {secondsLeft !== undefined && <Timer left={secondsLeft} limit={limit} />}
            <div className="ww-locked">
              <span>{w.lockedIn({ count: locked.length, total: players.length })}</span>
            </div>
          </div>
        </div>
        <ul className="ww-who">
          {players.map((p) => (
            <li key={p.id} className={guesses[p.id] ? 'in' : ''}>
              <Avatar name={p.name} seat={p.seat} size={24} />
              <span className="ww-who-name">{p.name}</span>
              <em>{guesses[p.id] ? w.ready : w.thinking}</em>
            </li>
          ))}
        </ul>
        {foot(
          host ? (
            <button className="ww-btn ghost" onClick={host.reveal}>
              {w.revealNow}
            </button>
          ) : (
            <span className="ww-status">{w.hostMovesOn}</span>
          ),
        )}
      </section>
    )
  }

  if (stage.phase === 'reveal') {
    const km = stage.km ?? {}
    const order = game.byDistance(players, km)
    const missing = players.filter((p) => km[p.id] === undefined)
    const best = players.find((p) => p.id === stage.closest)
    // Farthest first, so the closest pin is drawn on top.
    const pins: MapPin[] = [...order].reverse().flatMap((p) => {
      const g = guesses[p.id]
      return g ? [{ ...g, id: p.id, tone: tone(p.seat), letter: p.name.slice(0, 1).toUpperCase(), km: km[p.id], best: p.id === stage.closest }] : []
    })
    return (
      <section className="ww-play" key={`${stage.game}.${stage.round}.r`}>
        <div className="ww-round reveal">
          <div className="ww-map-frame">
            <WorldMap
              label={w.revealLabel({ clue: round.clue, place: round.place })}
              pins={pins}
              truth={round}
              formatKm={fmt}
              aspect={1.3}
              fit={[round, ...pins]}
              pinSize={1.35}
              fallbackWidth={760}
            />
          </div>
          <aside className="ww-side ww-answer">
            <span className="ww-kicker">{round.clue}</span>
            <h2>{round.place}</h2>
            {best && (
              <p className="ww-best" style={css({ '--c': tone(best.seat) })}>
                <Crown />
                {w.closestIs({ name: best.name, km: fmt(km[best.id]) })}
              </p>
            )}
            {round.fact && <p className="ww-fact">{round.fact}</p>}
            <ol className="ww-dist">
              {order.map((p, i) => (
                <li key={p.id} className={p.id === stage.closest ? 'best' : ''} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${1.6 + i * 0.1}s` }}>
                  <span className="ww-place">{i + 1}</span>
                  <Avatar name={p.name} seat={p.seat} size={26} />
                  <span className="ww-name">{p.name}</span>
                  <span className="ww-off">{fmt(km[p.id])}</span>
                  <b className="ww-gain">+{stage.gained?.[p.id] ?? 0}</b>
                </li>
              ))}
              {missing.map((p) => (
                <li key={p.id} className="none" style={css({ '--c': tone(p.seat) })}>
                  <span className="ww-place">–</span>
                  <Avatar name={p.name} seat={p.seat} size={26} />
                  <span className="ww-name">{p.name}</span>
                  <span className="ww-off">{w.noPin}</span>
                  <b className="ww-gain">+0</b>
                </li>
              ))}
            </ol>
          </aside>
        </div>
        {foot(moveOn(w.scoreboard))}
      </section>
    )
  }

  const ranks = game.ranking(players, points, stage.totalKm)

  if (stage.phase === 'board') {
    const before = game.ranking(players, stage.before ?? {}, stage.totalKm)
    const top = ranks.slice(0, 6)
    return (
      <section className="ww-board">
        <h1 className="ww-board-title">{w.scoreboard}</h1>
        <p className="ww-sub center">{w.afterRound({ n: stage.round + 1, total })}</p>
        <ol className="ww-table">
          {top.map((p, place) => {
            const shift = before.findIndex((b) => b.id === p.id) - place
            const gained = stage.gained?.[p.id] ?? 0
            return (
              <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${place * 0.08}s` }}>
                <span className="ww-place">{place + 1}</span>
                <Avatar name={p.name} seat={p.seat} size={32} />
                <span className="ww-name">{p.name}</span>
                <span className={`ww-move${shift > 0 ? ' up' : shift < 0 ? ' down' : ''}`}>
                  {shift > 0 ? w.up({ count: shift }) : shift < 0 ? w.down({ count: -shift }) : ''}
                </span>
                {gained > 0 && <span className="ww-gain">+{gained}</span>}
                <span className="ww-score">{points[p.id] ?? 0}</span>
              </li>
            )
          })}
        </ol>
        {ranks.length > top.length && <p className="ww-sub center">{w.andMore({ count: ranks.length - top.length })}</p>}
        {foot(moveOn(stage.round + 1 < total ? w.nextRound : w.finalResults))}
      </section>
    )
  }

  return (
    <section className="ww-final">
      <span className="ww-kicker">{w.winnerIs}</span>
      <h1 className="ww-winner">{ranks[0]?.name ?? w.nobody}</h1>
      <div className="ww-podium">
        {[1, 0, 2].map((place) => {
          const p = ranks[place]
          if (!p) return <div key={place} />
          return (
            <div key={p.id} className={`ww-step p${place + 1}`} style={css({ '--c': tone(p.seat) })}>
              <Avatar name={p.name} seat={p.seat} size={place === 0 ? 60 : 46} />
              <span className="ww-step-name">{p.name}</span>
              <span className="ww-step-score">{w.pts({ count: points[p.id] ?? 0 })}</span>
              <div className="ww-block"><b>{place + 1}</b></div>
            </div>
          )
        })}
      </div>
      {ranks.length > 3 && (
        <div className="ww-rest">
          {ranks.slice(3).map((p, i) => (
            <span key={p.id}>
              {i + 4}. {p.name} · {points[p.id] ?? 0}
            </span>
          ))}
        </div>
      )}
      <div className="ww-foot center">{moveOn(w.playAgain)}</div>
    </section>
  )
}
