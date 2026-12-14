import * as React from 'react'
import { qrModules } from './qr'
import * as game from './game'
import type { Deck, Option, Player, Stage } from './game'

/*
 * The big screen, drawn only from the room's state: the lobby, the prompt while everyone writes,
 * the shuffled answers while everyone votes, the reveal one answer at a time, and the scoreboard.
 * It reads nothing itself; MakeBelieve passes the room's state and the host's controls in.
 */

export type Words = Record<string, any>

/** A player's colour, by the order they joined: always with their name, never on its own. */
export const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
export const css = (vars: Record<string, string>) => vars as React.CSSProperties
export const letter = (i: number) => String.fromCharCode(65 + i)

export function Avatar({ p, size = 30 }: { p: Player; size?: number }) {
  return (
    <span className="mb-avatar" style={{ ...css({ '--c': tone(p.seat) }), width: size, height: size, fontSize: size * 0.48 }} aria-hidden="true">
      {p.name.slice(0, 1).toUpperCase()}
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

export function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

function Quill() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 4C11 5 6 10 5 19M5 19l3-1M9 14h5M20 4c-1 6-5 10-11 10" />
    </svg>
  )
}

/** Names joined for reading aloud: "Ana", "Ana & Bo", "Ana, Bo & Cy". */
export const names = (list: Player[]) => (list.length < 2 ? (list[0]?.name ?? '') : `${list.slice(0, -1).map((p) => p.name).join(', ')} & ${list[list.length - 1].name}`)

function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const quiet = 4
  const size = modules.length + quiet * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quiet} ${y + quiet}h1v1h-1z` : ''))).join('')
  return (
    <figure className="mb-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="mb-qr-bg" />
        <path d={path} className="mb-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** The round's card: what kind of curiosity, the word itself and the sentence to finish. */
export function PromptCard({ deck, stage, words: w, small }: { deck: Deck; stage: Stage; words: Words; small?: boolean }) {
  const r = game.current(deck, stage)
  return (
    <div className={`mb-card${small ? ' small' : ''}`} key={game.tag(stage)}>
      <span className="mb-kind">{w.kinds?.[r.kind] ?? r.kind}</span>
      <h2 className="mb-term">{r.term}</h2>
      <p className="mb-prompt">{r.prompt}</p>
    </div>
  )
}

/** One answer a player can pick: never their own fake, and only one pick a round. */
export function Choice({ index, text, own, chosen, locked, onPick, words: w }: { index: number; text: string; own: boolean; chosen: boolean; locked: boolean; onPick: () => void; words: Words }) {
  return (
    <button className={`mb-choice${chosen ? ' chosen' : ''}`} disabled={own || locked} aria-pressed={chosen} onClick={onPick}>
      <b className="mb-letter">{letter(index)}</b>
      <span>{text}</span>
      {own && <em>{w.yours}</em>}
      {chosen && <em><Check /> {w.yourPick}</em>}
    </button>
  )
}

/** Who has done this phase's part (written a fake, picked an answer): a tick or a quill, and words. */
function Progress({ players, done, words: w, label }: { players: Player[]; done: (id: string) => boolean; words: Words; label: string }) {
  const count = players.filter((p) => done(p.id)).length
  return (
    <div className="mb-progress">
      <span className="mb-kicker">{w.progress({ done: count, total: players.length, what: label })}</span>
      <div className="mb-people">
        {players.map((p) => (
          <span key={p.id} className={`mb-person${done(p.id) ? ' done' : ''}`} style={css({ '--c': tone(p.seat) })}>
            {done(p.id) ? <Check /> : <Quill />}
            {p.name}
            <span className="mb-sr">{done(p.id) ? w.ready : w.thinking}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** One answer in the reveal: whose fake it was and who fell for it, or the truth and who found it. */
function Verdict({ o, stage, players, deck, words: w }: { o: Option; stage: Stage; players: Player[]; deck: Deck; words: Words }) {
  const fell = game.pickers(stage, players, o.id)
  const authors = players.filter((p) => o.by.includes(p.id))
  const note = game.current(deck, stage).note
  return (
    <div className={`mb-verdict ${o.truth ? 'true' : 'fake'}`} key={o.id}>
      <span className="mb-stamp">{o.truth ? w.stampTrue : w.stampFake}</span>
      <p className="mb-verdict-text">{game.optionText(deck, stage, o)}</p>
      {!o.truth && <p className="mb-by">{authors.length ? w.writtenBy({ names: names(authors) }) : w.writtenByNobody}</p>}
      <div className="mb-fell">
        <span>{o.truth ? w.foundIt : w.fellForIt}</span>
        {fell.length === 0 && <em>{o.truth ? w.nobodyFound : w.nobodyFell}</em>}
        {fell.map((p, i) => (
          <span key={p.id} className="mb-person pop" style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${0.5 + i * 0.25}s` }}>
            <Avatar p={p} size={24} />
            {p.name}
          </span>
        ))}
      </div>
      {fell.length > 0 && (
        <b className="mb-award">
          {o.truth
            ? w.awardTruth({ points: game.truthPoints(deck) })
            : w.awardFooled({ names: names(authors), points: game.fooledPoints(deck) * fell.length })}
        </b>
      )}
      {o.truth && note && <p className="mb-note">{note}</p>}
    </div>
  )
}

export interface HostScreenProps {
  /** The room's state: `stage`, `player.<id>`, `fake.<id>`, `pick.<id>`, `banned`, `link`. */
  state: Record<string, unknown>
  deck: Deck
  words: Words
  /** This window's actor id, to mark its own name. */
  me?: string
  /** The host's buttons to move on; without them, the screen says the host moves on. */
  controls?: React.ReactNode
  /** Under the lobby's players: a join box, or the button to run the game. */
  lobbyExtra?: React.ReactNode
  /** In the lobby, under the join link: the host's field to show a link. */
  linkEditor?: React.ReactNode
  /** The host removes a player. */
  onKick?: (id: string) => void
  /** One person against bots, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** Against bots, the visitor picks on this screen: who picks, their pick so far, and how to pick. */
  picker?: { id: string; chosen?: string; onPick: (option: string) => void }
}

export function HostScreen({ state, deck, words: w, me, controls, lobbyExtra, linkEditor, onKick, practice, picker }: HostScreenProps) {
  const stage: Stage = (state.stage as Stage) ?? game.lobby()
  const players = game.playersIn(state)
  const points = stage.points ?? {}
  const link = typeof state.link === 'string' ? state.link : ''
  const foot = <div className="mb-foot">{controls ?? <span className="mb-status">{w.hostMovesOn}</span>}</div>

  if (stage.phase === 'lobby')
    return (
      <section className="mb-lobby">
        <div className="mb-join">
          {practice ? (
            <>
              <span className="mb-kicker">{w.practiceKicker}</span>
              <b className="mb-link soft">{w.practiceNote}</b>
            </>
          ) : (
            <>
              <span className="mb-kicker">{w.joinAt}</span>
              {link ? <b className="mb-link">{link}</b> : <b className="mb-link soft">{w.shareThisPage}</b>}
              {link && <QrCode text={link} label={w.scanToJoin} />}
            </>
          )}
          {linkEditor}
          <h1 className="mb-title">{deck.title}</h1>
          <p className="mb-sub">{w.summary({ count: deck.rounds.length })}</p>
        </div>
        <div className="mb-panel">
          <h2>
            {w.players}
            <span className="mb-pill">{players.length}</span>
          </h2>
          <div className="mb-people">
            {players.length === 0 && <span className="mb-empty">{w.noPlayers}</span>}
            {players.map((p) => (
              <span key={p.id} className={`mb-person${p.id === me ? ' me' : ''}`} style={css({ '--c': tone(p.seat) })}>
                <Avatar p={p} size={24} />
                {p.name}
                {onKick && (
                  <button className="mb-x" onClick={() => onKick(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          {lobbyExtra}
          {foot}
        </div>
      </section>
    )

  if (stage.phase === 'write')
    return (
      <section className="mb-play">
        <PromptCard deck={deck} stage={stage} words={w} />
        <p className="mb-hint">{practice ? w.practiceHint : w.writeHint}</p>
        <Progress players={players} words={w} label={w.fakesIn} done={(id) => !!game.entryFor(state, stage, 'fake', id)} />
        {foot}
      </section>
    )

  if (stage.phase === 'vote')
    return (
      <section className="mb-play">
        <PromptCard deck={deck} stage={stage} words={w} small />
        <ol className="mb-options">
          {(stage.options ?? []).map((o, i) =>
            picker ? (
              <li key={o.id} className="mb-pick">
                <Choice index={i} text={game.optionText(deck, stage, o)} own={!game.canPick(o, picker.id)} chosen={picker.chosen === o.id} locked={!!picker.chosen} onPick={() => picker.onPick(o.id)} words={w} />
              </li>
            ) : (
              <li key={o.id} className="mb-option" style={{ animationDelay: `${i * 0.08}s` }}>
                <b className="mb-letter">{letter(i)}</b>
                <span>{game.optionText(deck, stage, o)}</span>
              </li>
            ),
          )}
        </ol>
        <Progress players={players} words={w} label={w.votesIn} done={(id) => !!game.entryFor(state, stage, 'pick', id)} />
        {foot}
      </section>
    )

  if (stage.phase === 'reveal') {
    const order = game.revealOrder(stage, players)
    const step = Math.min(stage.step ?? 0, order.length - 1)
    const o = order[step]
    return (
      <section className="mb-play">
        <PromptCard deck={deck} stage={stage} words={w} small />
        <div className="mb-reveal">
          {o && <Verdict o={o} stage={stage} players={players} deck={deck} words={w} />}
          <ol className="mb-trail" aria-label={w.revealedSoFar}>
            {order.map((x, i) => (
              <li key={x.id} className={`${i < step ? 'seen' : i === step ? 'now' : 'hidden'}${x.truth && i <= step ? ' truth' : ''}`}>
                {i <= step ? (
                  <>
                    <b>{x.truth ? w.stampTrue : w.stampFake}</b>
                    <span>{game.optionText(deck, stage, x)}</span>
                    <em>{x.truth ? '' : w.fooledCount({ count: game.pickers(stage, players, x.id).length })}</em>
                  </>
                ) : (
                  <span>{w.stillHidden}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
        {foot}
      </section>
    )
  }

  const ranks = game.ranking(players, points)
  const before = game.ranking(players, stage.before ?? {})

  if (stage.phase === 'final')
    return (
      <section className="mb-final">
        <span className="mb-kicker">{w.winnerIs}</span>
        <h1 className="mb-winner">{ranks[0]?.name ?? w.nobody}</h1>
        <ol className="mb-table">
          {ranks.map((p, place) => (
            <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${0.3 + place * 0.1}s` }}>
              <span className="mb-place">{place + 1}</span>
              <Avatar p={p} size={32} />
              <span className="mb-name">{p.name}</span>
              <span className="mb-score">{points[p.id] ?? 0}</span>
            </li>
          ))}
        </ol>
        {foot}
      </section>
    )

  return (
    <section className="mb-board">
      <h1 className="mb-board-title">{w.scoreboard}</h1>
      <p className="mb-sub">{w.roundOf({ n: stage.round + 1, total: deck.rounds.length })}</p>
      {ranks.length === 0 && <p className="mb-empty">{w.noPlayers}</p>}
      <ol className="mb-table">
        {ranks.map((p, place) => {
          const shift = before.findIndex((b) => b.id === p.id) - place
          const gained = stage.gained?.[p.id] ?? 0
          return (
            <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${place * 0.08}s` }}>
              <span className="mb-place">{place + 1}</span>
              <Avatar p={p} size={32} />
              <span className="mb-name">{p.name}</span>
              <span className="mb-move">{shift > 0 ? `▲ ${shift}` : shift < 0 ? `▼ ${-shift}` : ''}</span>
              {gained > 0 && <span className="mb-gain">+{gained}</span>}
              <span className="mb-score">{points[p.id] ?? 0}</span>
            </li>
          )
        })}
      </ol>
      {foot}
    </section>
  )
}
