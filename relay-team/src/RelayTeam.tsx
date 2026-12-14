import * as React from 'react'
import * as kunobi from 'kunobi'
import { createSfx } from './sound'
import { CSS } from './styles'
import { qrModules } from './qr'
import * as game from './game'
import type { Deck, DeckSet, Mode, Pair, Player, Run, Stage, Tap } from './game'
import { BOTS, useRelayBots } from './bots'
import { YOU, usePracticeRoom } from '../../lib/practice-room'

/*
 * A team race for a classroom. The big screen shows one lane per team; on each phone, every teammate
 * holds different cards for the same clue and only one of them holds the match, so the team has to
 * talk before anyone taps. The game lives in a room (`relay-team-room`): only the host moves it on
 * (stage), removes players (banned) and shows the join link (link); each player writes their own
 * name (player.<id>); each step of a team's run is set once (tap.<game>.<team>.<step>), so the first
 * teammate's tap decides it. Every window folds the same taps into the same runs. Anyone can also
 * play alone with bots as teammates and rivals, in a room kept in the page: the only way to play where
 * there is no room to share (a page framed in another site).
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

/** Each team: a noble gas's symbol as its badge and a chart colour, so teams never rely on colour alone. */
const BADGES = ['Ne', 'Ar', 'Kr', 'Xe']
const NUMBERS = [10, 18, 36, 54]
const TONES = [2, 1, 4, 5]
const tone = (team: number) => ({ '--c': `hsl(var(--chart-${TONES[team % 4]}))` }) as React.CSSProperties

/* ---------- What every window reads from the room ---------- */

export interface Race {
  stage: Stage
  set: DeckSet
  players: Player[]
  teams: Record<string, number>
  runs: Run[]
  link: string
}

/**
 * The race as the room's state describes it: the same for every window that sees the same state.
 * Against bots (`practice`), the visitor joined first and leads team one, and each bot after goes to
 * the smallest team, so the visitor always has bot teammates and every other team is bots.
 */
export function readRace(state: State, deck: Deck, practice = false): Race {
  const stage: Stage = { ...game.lobby(), ...((state.stage as Partial<Stage>) ?? {}) }
  const set = game.setOf(deck, stage)
  const players = game.playersIn(state)
  const teams =
    stage.phase !== 'lobby' ? (stage.teams ?? {}) : practice ? game.withLateJoiners({}, players, stage.teamCount) : game.drawTeams(players, stage.teamCount, stage.shuffle)
  const runs = Array.from({ length: stage.teamCount }, (_, team) =>
    game.runOf(deck, { ...stage, set: set.id }, (step) => state[game.tapKey(stage, team, step)] as Tap | undefined),
  )
  return { stage: { ...stage, set: set.id }, set, players, teams, runs, link: typeof state.link === 'string' ? state.link : '' }
}

/* ---------- Small pieces ---------- */

export function Badge({ team, size = 44 }: { team: number; size?: number }) {
  return (
    <span className="rt-tile" style={{ ...tone(team), width: size, height: size, fontSize: size * 0.48 }} aria-hidden="true">
      {size >= 40 && <small>{NUMBERS[team % 4]}</small>}
      {BADGES[team % 4]}
    </span>
  )
}

/** The clue: an element's symbol as a periodic-table tile, or a clue in words. */
function Clue({ pair, size }: { pair: Pair; size: number }) {
  if (!pair.symbol) return <p className="rt-clue-text">{pair.clue}</p>
  return (
    <span className="rt-tile" style={{ width: size, height: size, fontSize: size * 0.46 }}>
      {pair.number !== undefined && <small>{pair.number}</small>}
      {pair.symbol}
    </span>
  )
}

function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const q = 4
  const size = modules.length + q * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + q} ${y + q}h1v1h-1z` : ''))).join('')
  return (
    <figure className="rt-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="rt-qr-bg" />
        <path d={path} className="rt-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

function Seg<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange?: (v: T) => void }) {
  return (
    <label>
      {label}
      <span className="rt-seg" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={String(v)} role="radio" aria-checked={value === v} disabled={!onChange} onClick={() => onChange?.(v)}>
            {text}
          </button>
        ))}
      </span>
    </label>
  )
}

/* ---------- The big screen ---------- */

/** What the host can do from the big screen; without it, the screen only shows the race. */
export interface HostActions {
  start: () => void
  /** Not against bots, where the teams are fixed. */
  shuffle?: () => void
  setTeamCount: (n: number) => void
  setMode: (m: Mode) => void
  setSet: (id: string) => void
  kick?: (id: string) => void
  saveLink: (link: string) => void
  end: () => void
  again: () => void
  error?: string
}

export interface HostScreenProps {
  /** The room's state (`stage`, `player.<id>`, `tap.<game>.<team>.<step>`, `link`, …). */
  state: State
  deck: Deck
  words: Words
  /** This window's actor id, to mark its own name. */
  me?: string
  /** Who is connected now; names of the others show faded. */
  here?: string[]
  host?: HostActions
  /** What a window that is not the host shows under the teams: a join box, a status line. */
  footer?: React.ReactNode
  /** One person with and against bots, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** Practicing, the visitor's own clue and cards, under the lanes. */
  pad?: React.ReactNode
  /** Beside the host's buttons: play against bots, or back to the start. */
  aside?: React.ReactNode
}

export function HostScreen({ state, deck, words: w, me, here, host, footer, practice, pad, aside }: HostScreenProps) {
  const { stage, set, players, teams, runs, link } = readRace(state, deck, practice)
  const [draft, setDraft] = React.useState('')
  const away = (id: string) => !!here && !here.includes(id)
  const names = (team: number, removable = false) => (
    <div className="rt-names">
      {game.membersOf(players, teams, team).map((p) => (
        <span key={p.id} className={`rt-name${p.id === me ? ' me' : ''}${away(p.id) ? ' away' : ''}`}>
          {p.name}
          {removable && host?.kick && (
            <button className="rt-x" onClick={() => host.kick?.(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
              ×
            </button>
          )}
        </span>
      ))}
    </div>
  )
  const teamName = (team: number) => w.teams[team % 4]

  if (stage.phase === 'lobby')
    return (
      <section className="rt-lobby">
        <div className="rt-panel">
          {practice ? (
            <>
              <span className="rt-kicker">{w.practiceKicker}</span>
              <b className="rt-link note">{w.practiceNote}</b>
            </>
          ) : (
            <>
              <span className="rt-kicker">{w.joinAt}</span>
              {link ? <b className="rt-link">{link}</b> : <b className="rt-link soft">{w.shareThisPage}</b>}
              {link && <QrCode text={link} label={w.scanToJoin} />}
            </>
          )}
          {host && !practice && (
            <div className="rt-field small">
              <input value={draft} placeholder={w.pasteLink} aria-label={w.pasteLink} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (host.saveLink(draft), setDraft(''))} />
              <button className="rt-btn ghost" onClick={() => (host.saveLink(draft), setDraft(''))}>
                {link && !draft.trim() ? w.clear : w.show}
              </button>
            </div>
          )}
          <h1 className="rt-title">{deck.title}</h1>
          <p className="rt-how">{w.rules({ target: deck.target })}</p>
        </div>
        <div className="rt-panel">
          <div className="rt-settings">
            <Seg label={w.deck} value={set.id} options={deck.sets.map((s) => [s.id, s.title])} onChange={host?.setSet} />
            <Seg label={w.teamCount} value={stage.teamCount} options={[2, 3, 4].map((n) => [n, String(n)])} onChange={host?.setTeamCount} />
            <Seg label={w.mistakes} value={stage.mode} options={[['strict', w.strict], ['gentle', w.gentle]]} onChange={host?.setMode} />
          </div>
          <p className="rt-status">{stage.mode === 'strict' ? w.strictHint : w.gentleHint}</p>
          <div className="rt-teams">
            {runs.map((_, team) => (
              <div key={team} className="rt-team" style={tone(team)}>
                <h3>
                  <Badge team={team} size={34} />
                  {teamName(team)}
                </h3>
                {game.membersOf(players, teams, team).length ? names(team, true) : <span className="rt-empty">{w.noPlayers}</span>}
              </div>
            ))}
          </div>
          {host ? (
            <div className="rt-go">
              {host.shuffle && (
                <button className="rt-btn ghost" onClick={host.shuffle} disabled={players.length < 2}>
                  {w.shuffle}
                </button>
              )}
              {aside}
              <button className="rt-btn big" onClick={host.start} disabled={players.length < 2}>
                {w.start}
              </button>
            </div>
          ) : (
            footer
          )}
          {host?.error && <p className="rt-status bad">{w.moveFailed({ reason: host.error })}</p>}
        </div>
      </section>
    )

  if (stage.phase === 'race')
    return (
      <section className="rt-race">
        <div className="rt-race-head">
          <h2>{set.ask}</h2>
          <span className="rt-kicker">{w.firstTo({ target: deck.target })} · {stage.mode === 'strict' ? w.strict : w.gentle}</span>
        </div>
        <div className="rt-lanes">
          {runs.map((run, team) => {
            const pair = game.pairAt(set, stage, run.step)
            const fresh = run.lastMiss >= 0 && run.lastMiss === run.step - 1
            return (
              <article key={team} className={`rt-lane${run.done ? ' done' : ''}${fresh ? ' missed' : ''}`} style={tone(team)} aria-label={teamName(team)}>
                <div className="rt-lane-id">
                  <Badge team={team} />
                  <div>
                    <h3>{teamName(team)}</h3>
                    {names(team)}
                  </div>
                </div>
                <div>
                  <div className="rt-track" role="progressbar" aria-valuemin={0} aria-valuemax={deck.target} aria-valuenow={run.streak} aria-label={teamName(team)}>
                    {Array.from({ length: deck.target }, (_, i) => (
                      <i key={i} className={`rt-cell${i < run.streak ? ' on' : ''}`} />
                    ))}
                  </div>
                  <div className="rt-lane-meta">
                    <span>{run.done ? w.finished : w.best({ count: run.best })}</span>
                    {fresh && <span className="rt-miss">{stage.mode === 'strict' ? w.backToZero : w.stepBack}</span>}
                    <span>{w.resets({ count: run.resets })}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {!run.done && (
                    <div className="rt-clue-mini">
                      {w.now}
                      <Clue pair={pair} size={56} />
                    </div>
                  )}
                  <span className="rt-score">
                    {run.streak}
                    <small>/{deck.target}</small>
                  </span>
                </div>
                {fresh && (
                  <div className="rt-flash" key={run.lastMiss} role="status">
                    <span>{stage.mode === 'strict' ? w.backToZero : w.stepBack}</span>
                  </div>
                )}
              </article>
            )
          })}
        </div>
        {pad}
        <div className="rt-go">
          {footer ?? <span />}
          {aside}
          {host && (
            <button className="rt-btn ghost" onClick={host.end}>
              {w.endRace}
            </button>
          )}
        </div>
      </section>
    )

  const order = game.ranking(runs, stage.winner)
  return (
    <section className="rt-final">
      <span className="rt-kicker">{stage.winner !== undefined ? w.winnerIs : w.raceOver}</span>
      <h1 className="rt-winner" style={tone(order[0])}>
        <Badge team={order[0]} size={72} />
        {teamName(order[0])}
      </h1>
      {names(order[0])}
      <ol className="rt-standing">
        {order.map((team, place) => (
          <li key={team} style={{ ...tone(team), animationDelay: `${place * 0.1}s` }}>
            <b>{place + 1}</b>
            <Badge team={team} size={34} />
            <span>{teamName(team)}</span>
            <span>{w.summary({ streak: runs[team].streak, target: deck.target, best: runs[team].best })}</span>
          </li>
        ))}
      </ol>
      {host ? (
        <button className="rt-btn big" onClick={host.again}>
          {w.playAgain}
        </button>
      ) : (
        footer
      )}
    </section>
  )
}

/* ---------- The page ---------- */

export function RelayTeam({ deck, words: w }: { deck: Deck; words: Words }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // With and against bots: chosen from the lobby, or the only way to play where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as State
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const race = readRace(st, deck, practicing)
  const { stage, set, players, teams, runs } = race
  const host = !!me && st.referee === me
  const banned: string[] = Array.isArray(st.banned) ? (st.banned as string[]) : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const myTeam = mine ? teams[mine.id] : undefined
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants?.map((p) => p.id)

  const [name, setName] = React.useState('')
  const [muted, setMuted] = React.useState(true)
  const [moveError, setMoveError] = React.useState('')
  const [claimError, setClaimError] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const sfx = React.useMemo(() => createSfx(), [])
  React.useEffect(() => () => sfx.dispose(), [sfx])

  // Whoever may host claims it, as in Kunobi's other party pages: the Space owner, or on a web link
  // a visitor who unlocked the `editor` role. Nobody takes it from a host who is still here.
  const roles: string[] | undefined = Array.isArray(st.roles) ? (st.roles as string[]) : undefined
  const hostHere = !!st.referee && (!here || here.includes(st.referee as string))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const claimed = React.useRef('')
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    room.apply({ type: 'set', key: 'referee', value: me }).then(
      (r) => setClaimError(r.status === 'applied' || r.status === 'duplicate' ? '' : r.status),
      (e) => setClaimError(String(e?.message ?? e)),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  /** The host moves the game on, only from the state it saw: two host windows never both move it. */
  const move = (to: Stage) => {
    if (!host || !room.apply) return
    setMoveError('')
    room.apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision }).then(
      (r) => r.status !== 'applied' && r.status !== 'duplicate' && r.status !== 'stale' && setMoveError(r.status),
      (e) => setMoveError(String(e?.message ?? e)),
    )
  }
  const actions: HostActions = {
    start: () => (sfx.unlock(), move({ ...stage, phase: 'race', teams, winner: undefined })),
    shuffle: practicing ? undefined : () => move({ ...stage, shuffle: stage.shuffle + 1 }),
    setTeamCount: (teamCount) => move({ ...stage, teamCount }),
    setMode: (mode) => move({ ...stage, mode }),
    setSet: (id) => move({ ...stage, set: id }),
    kick: practicing
      ? undefined
      : (id) => {
          void room.apply?.({ type: 'set', key: 'banned', value: [...banned.filter((b) => b !== id), id] })
          void room.apply?.({ type: 'delete', key: `player.${id}` })
        },
    saveLink: (link) => void room.apply?.({ type: 'set', key: 'link', value: link.trim().slice(0, 200) }),
    end: () => move({ ...stage, phase: 'final', winner: game.winnerOf(runs) }),
    again: () => move(game.lobby(stage.game + 1, stage)),
    error: moveError,
  }

  // The host ends the race as soon as a team reaches the target, and puts late joiners in a team.
  const winner = game.winnerOf(runs)
  React.useEffect(() => {
    if (host && stage.phase === 'race' && winner !== undefined) move({ ...stage, phase: 'final', winner })
  }, [host, stage.phase, winner, room.revision]) // eslint-disable-line react-hooks/exhaustive-deps
  const late = stage.phase === 'race' && players.some((p) => teams[p.id] === undefined)
  React.useEffect(() => {
    if (host && late) move({ ...stage, teams: game.withLateJoiners(teams, players, stage.teamCount) })
  }, [host, late, room.revision]) // eslint-disable-line react-hooks/exhaustive-deps

  // Practice: the visitor hosts and plays; the bots join one after another and fill the teams.
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'lobby') return
    if (!practice.state[`player.${YOU}`]) void practice.apply({ type: 'set', key: `player.${YOU}`, value: { name: w.you, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`player.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `player.${b.id}`, value: { name: b.name, joined: Date.now() } }), 600 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // A tap is set once in a shared room; the practice room keeps that rule here, so a bot and the visitor
  // tapping the same step in one moment never both count.
  const latest = React.useRef(practice.state)
  latest.current = practice.state
  const tapped = React.useRef(new Set<string>())
  const setTap = (key: string, value: Tap) => {
    if (practicing) {
      if (tapped.current.has(key) || latest.current[key]) return Promise.resolve()
      tapped.current.add(key)
    }
    return room.apply?.({ type: 'set', key, value })
  }
  const said = useRelayBots({ active: practicing, stage, set, players, teams, runs, me, tap: (team, step, value) => void setTap(game.tapKey(stage, team, step), value) })

  const join = () => {
    if (!canAct || !me || removed) return
    const chosen = game.clean(name || mine?.name || selfName)
    if (!chosen) return
    sfx.unlock()
    sfx.play('join')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: (st[`player.${me}`] as any)?.joined ?? Date.now() } })
    setName('')
  }

  /* My team's step, my cards, and what the last tap did. */
  const run = myTeam !== undefined ? runs[myTeam] : undefined
  const members = myTeam !== undefined ? game.membersOf(players, teams, myTeam).filter((p) => !here || here.includes(p.id) || p.id === me).map((p) => p.id) : []
  const hand = run && myTeam !== undefined && me ? (game.deal(set, stage, myTeam, run.step, members)[me] ?? []) : []
  const lastTap = run && myTeam !== undefined && run.step > 0 ? (st[game.tapKey(stage, myTeam, run.step - 1)] as Tap | undefined) : undefined
  const lastRight = !!run && run.lastMiss !== run.step - 1
  const tap = (card: string) => {
    if (!me || !run || run.done || myTeam === undefined || sending || stage.phase !== 'race') return
    sfx.unlock()
    setSending(true)
    // Set once: if a teammate tapped this step first, theirs counts and this one is refused.
    void Promise.resolve(setTap(game.tapKey(stage, myTeam, run.step), { card, by: me })).finally(() => setSending(false))
  }

  // Sounds: a chime or a buzz for my team's taps; the start and the finish for everyone.
  const step = run?.step ?? 0
  React.useEffect(() => {
    if (step > 0 && stage.phase === 'race') sfx.play(lastRight ? 'right' : 'wrong')
  }, [step]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (stage.phase === 'race') sfx.play('go')
    if (stage.phase === 'final') sfx.play('win')
  }, [stage.phase, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
    if (muted) setTimeout(() => sfx.play('join'), 120)
  }

  const joinBox = canAct && !removed && (
    <div className="rt-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.namePlaceholder} aria-label={w.yourName} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} />
      <button className="rt-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )
  // In the lobby, anyone can play alone with bots instead, and come back to the room after. During a race
  // against bots, the start is one press away: back to the lobby, keeping the deck and the settings.
  const toStart = () => void practice.apply({ type: 'set', key: 'stage', value: game.lobby(stage.game + 1, stage) })
  const botsButton =
    practicing && stage.phase === 'race' ? (
      <button className="rt-btn ghost" onClick={toStart}>
        {w.backToStart}
      </button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="rt-btn ghost" onClick={() => setChosePractice(false)}>
        {w.backToRoom}
      </button>
    ) : (
      <button className="rt-btn ghost" onClick={() => setChosePractice(true)}>
        {w.playBots}
      </button>
    )

  const lostHost = host && !!roles && !roles.includes('editor')
  const canUnlock = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'
  const footer = removed ? (
    <p className="rt-status">{w.removed}</p>
  ) : (
    <div className="rt-go">
      {!mine && stage.phase !== 'final' && joinBox}
      <p className="rt-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && (
        <button className="rt-btn ghost" onClick={claim}>
          {hostHere ? w.takeOver : w.runIt}
        </button>
      )}
      {canUnlock && (
        <button className="rt-btn ghost" onClick={() => K.requestRole('editor')}>
          {w.iAmHost}
        </button>
      )}
      {claimError && <p className="rt-status bad">{w.claimFailed({ reason: claimError })}</p>}
      {botsButton}
    </div>
  )

  /* ---------- Practicing: the visitor's own cards on the big screen ---------- */

  // The visitor cannot hear bots, so the bots say it: each teammate tells whether the match is in its
  // hand. When all of them say no, it is in the visitor's hand.
  const mates = myTeam !== undefined ? game.membersOf(players, teams, myTeam).filter((p) => p.id !== me) : []
  const yoursForSure = mates.length > 0 && mates.every((p) => said[p.id] === 'notMine')
  const pad = practicing && host && stage.phase === 'race' && run && myTeam !== undefined && (
    <div className="rt-pad" style={tone(myTeam)}>
      {run.done ? (
        <p className="rt-talk">{w.finished}</p>
      ) : (
        <>
          <div className="rt-pad-clue" key={`clue-${run.step}`}>
            <span className="rt-kicker">{w.team({ team: w.teams[myTeam % 4] })}</span>
            <Clue pair={game.pairAt(set, stage, run.step)} size={84} />
          </div>
          <div className="rt-pad-talk">
            <ul className="rt-mates" aria-live="polite">
              {mates.map((p) => (
                <li key={p.id} className={said[p.id] ?? 'thinking'}>
                  <b>{p.name}</b>
                  <span>{said[p.id] === 'mine' ? w.botHasIt : said[p.id] === 'notMine' ? w.botNotMine : '…'}</span>
                </li>
              ))}
            </ul>
            <p className={`rt-talk${yoursForSure ? ' yours' : ''}`}>{yoursForSure ? w.yoursToTap : w.practiceTalk}</p>
          </div>
          <div className="rt-hand pad">
            {hand.map((card) => (
              <button key={`${run.step}-${card.id}`} className="rt-card" onClick={() => tap(card.id)} disabled={sending}>
                {card.answer}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )

  /* ---------- The phone ---------- */

  const phoneView = () => {
    if (!mine) return null
    const head = myTeam !== undefined && (
      <div className="rt-phone-head" style={tone(myTeam)}>
        <Badge team={myTeam} size={44} />
        <h2>{w.team({ team: w.teams[myTeam % 4] })}</h2>
        {run && stage.phase === 'race' && <span className="rt-chip">{run.streak} / {deck.target}</span>}
      </div>
    )
    const mates = myTeam !== undefined ? game.membersOf(players, teams, myTeam).filter((p) => p.id !== me).map((p) => p.name) : []
    if (stage.phase === 'lobby')
      return (
        <section className="rt-phone">
          {head}
          <div className="rt-card-card">
            <h1>{w.youreIn}</h1>
            <p>{mates.length ? w.withMates({ names: mates.join(', ') }) : w.seeYourName}</p>
            {joinBox}
          </div>
        </section>
      )
    if (stage.phase === 'final') {
      const won = stage.winner === myTeam
      return (
        <section className="rt-phone">
          {head}
          <div className={`rt-card-card ${won ? 'good' : ''}`}>
            <h1>{won ? w.youWon : w.wellPlayed}</h1>
            {run && <p>{w.summary({ streak: run.streak, target: deck.target, best: run.best })}</p>}
          </div>
        </section>
      )
    }
    if (myTeam === undefined || !run) return <div className="rt-card-card"><h1>{w.joiningTeam}</h1></div>
    if (run.done)
      return (
        <section className="rt-phone">
          {head}
          <div className="rt-card-card good"><h1>{w.finished}</h1><p>{w.hostMovesOn}</p></div>
        </section>
      )
    const pair = game.pairAt(set, stage, run.step)
    const by = lastTap ? (players.find((p) => p.id === lastTap.by)?.name ?? '') : ''
    return (
      <section className="rt-phone" style={tone(myTeam)}>
        {head}
        {lastTap && (
          <div className={`rt-toast ${lastRight ? 'good' : 'bad'}`} key={run.step} role="status">
            {lastRight ? w.rightBy({ name: by }) : stage.mode === 'strict' ? w.wrongStrict({ name: by }) : w.wrongGentle({ name: by })}
          </div>
        )}
        <div className="rt-clue" key={`clue-${run.step}`}>
          <span className="rt-kicker">{set.ask}</span>
          {pair.symbol ? <Clue pair={pair} size={120} /> : <p className="rt-clue-word">{pair.clue}</p>}
        </div>
        <p className="rt-talk">{w.talk}</p>
        <div className="rt-hand">
          {hand.map((card) => (
            <button key={`${run.step}-${card.id}`} className="rt-card" onClick={() => tap(card.id)} disabled={sending || !canAct}>
              {card.answer}
            </button>
          ))}
        </div>
      </section>
    )
  }

  const phone = !!mine && !host && !removed
  return (
    <div className="rt-root">
      <style>{CSS}</style>
      <div className="rt-wrap">
        <div className={`rt-stage${phone ? ' phone' : ''}`}>
          <header className="rt-top">
            <span className="rt-brand">{deck.title}</span>
            <div className="rt-top-right">
              {mine && <span className="rt-chip">{mine.name}</span>}
              <button className="rt-icon" onClick={toggleSound} aria-pressed={!muted}>
                {muted ? w.unmute : w.mute}
              </button>
            </div>
          </header>
          {lostHost && (
            <p className="rt-status bad">
              {w.lostHost}{' '}
              {typeof K.requestRole === 'function' && (
                <button className="rt-btn ghost" onClick={() => K.requestRole('editor')}>
                  {w.iAmHost}
                </button>
              )}
            </p>
          )}
          {phone ? (
            phoneView()
          ) : (
            <HostScreen
              state={st}
              deck={deck}
              words={w}
              me={me}
              here={here}
              host={host && !lostHost ? actions : undefined}
              footer={host ? undefined : footer}
              practice={practicing}
              pad={pad}
              aside={host ? botsButton : undefined}
            />
          )}
        </div>
      </div>
    </div>
  )
}
