import * as React from 'react'
import * as kunobi from 'kunobi'
import { CSS } from './styles'
import { qrModules } from './qr'
import { HarborScene } from './Scene'
import * as game from './game'
import type { Earn, Gifts, Harbor, Stage } from './game'
import { BOTS, botGift, botPick, freshBook, sumTime } from './bots'
import { YOU, usePracticeRoom } from '../../lib/practice-room'
import { onWeb } from '../../lib/web'

/*
 * Harbor Builders: a crew of kids answers quick sums on their phones, earns coins and spends them
 * together on harbor pieces before the storm. The host's window is the big screen (lobby, the
 * harbor filling in, the storm meter); everyone else plays on a phone.
 * The room `harbor-builders-room`: the host writes `harbormaster`, `stage` and `link`; each player
 * writes only their own `player.<id>` (name, level), `earn.<id>` (answers and coins) and
 * `give.<id>` (an ever-growing list of gifts to pieces). What each piece holds and each player
 * still has is folded from those keys the same way on every device, so nobody overwrites anybody.
 * To play alone (or where there is no room to share, as in a page framed in another site), one child
 * builds with bot classmates in a room kept in the page.
 */

type Words = Record<string, any>
type State = Record<string, unknown>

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

const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
const css = (vars: Record<string, string>) => vars as React.CSSProperties
const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const stageOf = (state: State, harbor: Harbor): Stage =>
  game.settle(state.stage && typeof state.stage === 'object' ? (state.stage as Stage) : game.lobby(1, game.dataMinutes(harbor)), harbor)

/* ---------- Small pieces ---------- */

function Coin({ size = 18 }: { size?: number }) {
  return (
    <svg className="hb-coin" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7v10M9 9.5h4.5a1.8 1.8 0 010 3.5h-3a1.8 1.8 0 000 3.5H15" />
    </svg>
  )
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <span className="hb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <i style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </span>
  )
}

function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const size = modules.length + 8
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('')
  return (
    <figure className="hb-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="hb-qr-bg" />
        <path d={path} className="hb-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/** The levels to pick from: on the phone, and on the big screen when playing with bots. */
function Levels({ harbor, words: w, level, pick }: { harbor: Harbor; words: Words; level: string; pick: (id: string) => void }) {
  return (
    <div className="hb-levels" role="radiogroup" aria-label={w.yourLevel}>
      {harbor.levels.map((l) => (
        <button key={l.id} role="radio" aria-checked={l.id === level} className={l.id === level ? 'on' : ''} onClick={() => pick(l.id)}>
          {l.name} <small>{w.coinsEach({ count: l.coins })}</small>
        </button>
      ))}
    </div>
  )
}

/* ---------- The big screen ---------- */

export interface HostControls {
  start: () => void
  pause: () => void
  resume: () => void
  addMinute: () => void
  setMinutes: (minutes: number) => void
  again: () => void
  saveLink: (link: string) => void
}

export interface HostScreenProps {
  harbor: Harbor
  /** The room's state, as the room holds it. */
  state: State
  words: Words
  /** This device's clock (ms), for the storm meter. */
  now: number
  /** The host's buttons; without them the screen only shows. */
  controls?: HostControls
  /** Shown under the lobby's player list: joining, or claiming the host's seat. */
  lobbyExtra?: React.ReactNode
  /** One child with bot classmates, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** One more host button beside pause, while building. */
  tools?: React.ReactNode
}

/** The big screen, drawn only from the room's state: lobby, the harbor being built, and the ending. */
export function HostScreen({ harbor, state, words: w, now, controls, lobbyExtra, practice, tools }: HostScreenProps) {
  const stage = stageOf(state, harbor)
  const players = game.playersIn(state, harbor.levels)
  const f = game.fold(harbor, stage, state, players)
  const link = typeof state.link === 'string' ? state.link : ''
  const [draft, setDraft] = React.useState('')
  const goal = game.goalOf(harbor)
  const required = harbor.pieces.filter((p) => p.required)
  const total = stage.minutes * game.MINUTE
  const leftMs = game.left(stage, now)
  const storm = stage.phase === 'lobby' ? 0 : 1 - Math.min(1, leftMs / Math.max(total, leftMs, 1))
  const progress = Object.fromEntries(harbor.pieces.map((p) => [p.id, f.have[p.id] / f.cost[p.id]]))
  const levelName = (id: string) => harbor.levels.find((l) => l.id === id)?.name ?? ''

  const scene = (
    <HarborScene
      pieces={harbor.pieces}
      progress={stage.phase === 'lobby' ? {} : progress}
      storm={storm}
      outcome={stage.phase === 'done' ? !!stage.won : undefined}
      label={w.sceneLabel({ count: f.done.length })}
    />
  )

  if (stage.phase === 'lobby')
    return (
      <section className="hb-lobby">
        <div className="hb-join">
          <span className="hb-kicker">{practice ? w.practiceKicker : w.joinAt}</span>
          {practice ? <b className="hb-link soft">{w.practiceNote}</b> : link ? <b className="hb-link">{link}</b> : <b className="hb-link soft">{w.shareThisPage}</b>}
          {!practice && link && <QrCode text={link} label={w.scanToJoin} />}
          {controls && !practice && (
            <div className="hb-field small">
              <input value={draft} placeholder={w.pasteLink} aria-label={w.pasteLink} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (controls.saveLink(draft), setDraft(''))} />
              <button className="hb-btn ghost" onClick={() => (controls.saveLink(draft), setDraft(''))}>
                {link && !draft.trim() ? w.clear : w.show}
              </button>
            </div>
          )}
          <h1 className="hb-title">{harbor.title}</h1>
          <p className="hb-sub">{w.mission({ goal, minutes: stage.minutes })}</p>
          <div className="hb-mini">{scene}</div>
        </div>
        <div className="hb-panel">
          <h2>
            {w.crew} <span className="hb-pill">{players.length}</span>
          </h2>
          <div className="hb-people">
            {players.length === 0 && <span className="hb-empty">{w.noPlayers}</span>}
            {players.map((p) => (
              <span key={p.id} className="hb-person" style={css({ '--c': tone(p.seat) })}>
                {p.name}
                <small>{levelName(p.level)}</small>
              </span>
            ))}
          </div>
          {lobbyExtra}
          {controls && (
            <div className="hb-go">
              <div className="hb-stepper" role="group" aria-label={w.stormIn}>
                <span>{w.stormIn}</span>
                <button className="hb-round" onClick={() => controls.setMinutes(stage.minutes - 1)} aria-label={w.fewerMinutes}>−</button>
                <b>{w.minutes({ count: stage.minutes })}</b>
                <button className="hb-round" onClick={() => controls.setMinutes(stage.minutes + 1)} aria-label={w.moreMinutes}>+</button>
              </div>
              <button className="hb-btn big" onClick={controls.start} disabled={players.length === 0}>
                {w.start}
              </button>
            </div>
          )}
        </div>
      </section>
    )

  const ranks = [...players].sort((a, b) => f.given[b.id] - f.given[a.id] || f.right[b.id] - f.right[a.id])
  const most = Math.max(1, ...players.map((p) => f.given[p.id]))
  const urgent = stage.phase === 'build' && leftMs < 30_000

  return (
    <section className="hb-play">
      <div className={`hb-storm${urgent ? ' urgent' : ''}`}>
        <span className="hb-storm-label">
          {stage.phase === 'done' ? (stage.won ? w.harborSafe : w.stormPassed) : stage.phase === 'paused' ? w.paused : w.stormComing}
        </span>
        <Bar value={stage.phase === 'done' ? 0 : leftMs} max={Math.max(total, leftMs)} label={w.timeLeft} />
        <b className="hb-time">{stage.phase === 'done' ? '—' : clock(leftMs)}</b>
        {controls && stage.phase !== 'done' && (
          <span className="hb-tools">
            <button className="hb-btn ghost" onClick={stage.phase === 'paused' ? controls.resume : controls.pause}>
              {stage.phase === 'paused' ? w.resume : w.pause}
            </button>
            <button className="hb-btn ghost" onClick={controls.addMinute}>{w.addMinute}</button>
            {tools}
          </span>
        )}
      </div>

      <div className="hb-main">
        <div className="hb-view">
          {scene}
          {stage.phase === 'paused' && <div className="hb-banner">{w.breakTime}</div>}
          {stage.phase === 'done' && (
            <div className={`hb-banner end${stage.won ? ' won' : ''}`}>
              <b>{stage.won ? w.wonTitle : w.calmTitle}</b>
              <span>{stage.won ? w.wonBody({ count: f.done.length }) : w.calmBody({ count: f.done.length })}</span>
              {controls && <button className="hb-btn" onClick={controls.again}>{w.playAgain}</button>}
            </div>
          )}
        </div>

        <aside className="hb-side">
          <h2>{w.goal}</h2>
          <ul className="hb-goal">
            {required.map((p) => {
              const ok = f.done.includes(p.id)
              return (
                <li key={p.id} className={ok ? 'ok' : ''}>
                  <span aria-hidden="true">{ok ? '✓' : '○'}</span> {p.name} {ok ? <em>{w.built}</em> : null}
                </li>
              )
            })}
            <li className={f.done.length >= goal ? 'ok' : ''}>
              <span aria-hidden="true">{f.done.length >= goal ? '✓' : '○'}</span> {w.piecesOf({ done: f.done.length, goal })}
            </li>
          </ul>
          <h2>{w.pieces}</h2>
          <ul className="hb-pieces">
            {harbor.pieces.map((p) => {
              const ok = f.done.includes(p.id)
              return (
                <li key={p.id} className={ok ? 'ok' : ''}>
                  <span className="hb-piece-name">
                    {p.name}
                    {p.required && <small>{w.needed}</small>}
                  </span>
                  <span className="hb-piece-count">{ok ? `✓ ${w.built}` : <><Coin size={14} /> {f.have[p.id]} / {f.cost[p.id]}</>}</span>
                  <Bar value={f.have[p.id]} max={f.cost[p.id]} label={p.name} />
                </li>
              )
            })}
          </ul>
        </aside>
      </div>

      <div className="hb-crew">
        {ranks.map((p) => (
          <div key={p.id} className="hb-mate" style={css({ '--c': tone(p.seat) })}>
            <span className="hb-avatar" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
            <span className="hb-mate-name">{p.name}</span>
            <span className="hb-mate-bar"><i style={{ width: `${(f.given[p.id] / most) * 100}%` }} /></span>
            <span className="hb-mate-num">{w.gave({ count: f.given[p.id] })} · {w.right({ count: f.right[p.id] })}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------- The phone ---------- */

interface PhoneProps {
  harbor: Harbor
  state: State
  words: Words
  now: number
  me: string
  write: (key: string, value: unknown) => void
}

function PhoneScreen({ harbor, state, words: w, now, me, write }: PhoneProps) {
  const stage = stageOf(state, harbor)
  const players = game.playersIn(state, harbor.levels)
  const mine = players.find((p) => p.id === me)!
  const level = harbor.levels.find((l) => l.id === mine.level) ?? harbor.levels[0]
  // What this phone wrote last: only it writes these keys, so it never waits for the room to echo.
  const earn = React.useRef<Earn | null>(null)
  const gifts = React.useRef<Gifts | null>(null)
  const [, redraw] = React.useState(0)
  const [last, setLast] = React.useState<{ ok: boolean; q: game.Question; pick: number; coins: number } | null>(null)
  const roomEarn = state[`earn.${me}`] as Earn | undefined
  const roomGifts = state[`give.${me}`] as Gifts | undefined
  if (earn.current?.game !== stage.game) earn.current = roomEarn?.game === stage.game ? roomEarn : { game: stage.game, next: 0, coins: 0, right: 0 }
  if (gifts.current?.game !== stage.game) gifts.current = roomGifts?.game === stage.game ? roomGifts : { game: stage.game, list: [] }
  const merged = { ...state, [`earn.${me}`]: earn.current, [`give.${me}`]: gifts.current }
  const f = game.fold(harbor, stage, merged, players)
  const balance = f.balance[me] ?? 0
  const building = stage.phase === 'build'
  const q = game.question(stage.seed, me, earn.current.next, level)

  React.useEffect(() => {
    if (!last) return
    const t = setTimeout(() => setLast(null), last.ok ? 700 : 1600)
    return () => clearTimeout(t)
  }, [last])

  const answer = (pick: number) => {
    const e = earn.current!
    if (!building || last) return
    const ok = pick === q.answer
    earn.current = { game: e.game, next: e.next + 1, coins: e.coins + (ok ? level.coins : 0), right: e.right + (ok ? 1 : 0) }
    write(`earn.${me}`, earn.current)
    setLast({ ok, q, pick, coins: level.coins })
  }
  const give = (piece: string, coins: number) => {
    const g = gifts.current!
    if (!building || coins <= 0) return
    gifts.current = { game: g.game, list: [...g.list, { n: f.gifts[me] ?? g.list.length, piece, coins, at: Date.now() }] }
    write(`give.${me}`, gifts.current)
    redraw((n) => n + 1)
  }
  const setLevel = (id: string) => write(`player.${me}`, { ...(state[`player.${me}`] as object), level: id })

  const shown = last?.q ?? q
  const levels = <Levels harbor={harbor} words={w} level={level.id} pick={setLevel} />

  if (stage.phase === 'lobby')
    return (
      <section className="hb-card">
        <h1>{w.youreIn({ name: mine.name })}</h1>
        <p>{w.pickLevel}</p>
        {levels}
        <p className="hb-soft">{w.waitingHost}</p>
      </section>
    )
  if (stage.phase === 'done')
    return (
      <section className="hb-card">
        <h1>{stage.won ? w.wonTitle : w.calmTitle}</h1>
        <p>{w.youGave({ count: f.given[me] ?? 0 })}</p>
        <p className="hb-soft">{w.lookUp}</p>
      </section>
    )

  return (
    <section className="hb-phone">
      <div className="hb-wallet">
        <span><Coin size={26} /> <b>{balance}</b> {w.coinsWord({ count: balance })}</span>
        <span className="hb-soft">{stage.phase === 'paused' ? w.paused : clock(game.left(stage, now))}</span>
      </div>
      {stage.phase === 'paused' ? (
        <div className="hb-card"><h1>{w.breakTime}</h1></div>
      ) : (
        <div className={`hb-quiz${last ? (last.ok ? ' good' : ' bad') : ''}`} key={earn.current.next}>
          <h2 className="hb-sum">{shown.text} = ?</h2>
          <div className="hb-options">
            {shown.options.map((o, i) => (
              <button key={i} className={`hb-option${last && o === last.q.answer ? ' right' : ''}${last && o === last.pick && !last.ok ? ' wrong' : ''}`} disabled={!!last} onClick={() => answer(o)}>
                {o}
              </button>
            ))}
          </div>
          <p className="hb-feedback" aria-live="polite">
            {last ? (last.ok ? w.correct({ count: last.coins }) : w.answerWas({ answer: last.q.answer })) : w.tapAnswer}
          </p>
        </div>
      )}
      <h2 className="hb-h">{w.spend}</h2>
      <ul className="hb-shop">
        {harbor.pieces.map((p) => {
          const need = f.cost[p.id] - f.have[p.id]
          const most = Math.min(balance, need)
          return (
            <li key={p.id} className={need <= 0 ? 'ok' : ''}>
              <span className="hb-piece-name">
                {p.name}
                {p.required && <small>{w.needed}</small>}
              </span>
              <span className="hb-piece-count">{need <= 0 ? `✓ ${w.built}` : w.stillNeeds({ count: need })}</span>
              <Bar value={f.have[p.id]} max={f.cost[p.id]} label={p.name} />
              {need > 0 && (
                <span className="hb-gives">
                  <button className="hb-btn small" disabled={!building || most < 1} onClick={() => give(p.id, 1)} aria-label={w.giveTo({ count: 1, piece: p.name })}>+1</button>
                  {most > 1 && (
                    <button className="hb-btn small" disabled={!building} onClick={() => give(p.id, most)} aria-label={w.giveTo({ count: most, piece: p.name })}>+{most}</button>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <details className="hb-more">
        <summary>{w.changeLevel}</summary>
        {levels}
      </details>
    </section>
  )
}

/* ---------- The page ---------- */

export function HarborBuilders({ harbor, words: w }: { harbor: Harbor; words: Words }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // With bots: chosen from the lobby, or the only way to play where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as State
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage = stageOf(st, harbor)
  const host = !!me && st.harbormaster === me
  const players = game.playersIn(st, harbor.levels)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const [now, setNow] = React.useState(() => Date.now())
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState('')
  const busy = React.useRef(false)
  const claimed = React.useRef('')

  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  const write = (key: string, value: unknown) => void room.apply?.({ type: 'set', key, value })

  // The Space owner in Kunobi, or on a web link whoever unlocked the `editor` role, runs the game.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.harbormaster && (!here || here.has(st.harbormaster as string))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const claim = () => {
    if (!mayHost || !me) return
    room.apply?.({ type: 'set', key: 'harbormaster', value: me }).then(
      (r) => setError(r.status === 'applied' || r.status === 'duplicate' ? '' : w.claimFailed({ reason: r.status })),
      (e) => setError(w.claimFailed({ reason: String(e?.message ?? e) })),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  /** The host moves the game on only from the state it saw, so two host windows never both move it. */
  const move = (to: Stage) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    setError('')
    room
      .apply({ type: 'set', key: 'stage', value: JSON.parse(JSON.stringify(to)) }, { baseRevision: room.revision })
      .then(
        (r) => r.status !== 'applied' && r.status !== 'duplicate' && r.status !== 'stale' && setError(w.moveFailed({ reason: r.status })),
        (e) => setError(w.moveFailed({ reason: String(e?.message ?? e) })),
      )
      .finally(() => (busy.current = false))
  }

  // The host ends the game: as soon as the harbor is ready, or when the storm arrives.
  const done = host && stage.phase === 'build' ? game.fold(harbor, stage, st, players).done : null
  React.useEffect(() => {
    if (!done) return
    const won = game.ready(harbor, done)
    if (won || game.left(stage, now) <= 0) move(game.finish(stage, won))
  }, [done?.length, now]) // eslint-disable-line react-hooks/exhaustive-deps

  // With bots: the child hosts and plays; the classmates come aboard one after another, then each
  // answers sums at their own pace and spends their coins on the harbor, inside the same rules.
  const practiceState = React.useRef(practice.state)
  practiceState.current = practice.state
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'lobby') return
    if (!practice.state[`player.${YOU}`]) void practice.apply({ type: 'set', key: `player.${YOU}`, value: { name: w.you, level: harbor.levels[0]?.id, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`player.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `player.${b.id}`, value: { name: b.name, level: b.level, joined: Date.now() } }), 700 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'build') return
    // Like a phone, each classmate keeps what it wrote last, so a sum and a gift in one turn both count.
    const books = Object.fromEntries(BOTS.map((b) => [b.id, freshBook(practiceState.current, b.id, stage.game)]))
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const turn = (bot: (typeof BOTS)[number]) => {
      const t = setTimeout(() => {
        timers.delete(t)
        const state = practiceState.current
        const cur = stageOf(state, harbor)
        const players = game.playersIn(state, harbor.levels)
        const seat = players.find((p) => p.id === bot.id)
        if (cur.phase !== 'build' || cur.game !== stage.game || !seat) return
        const level = harbor.levels.find((l) => l.id === seat.level) ?? harbor.levels[0]
        const book = books[bot.id]
        const q = game.question(cur.seed, bot.id, book.earn.next, level)
        const ok = botPick(q, bot.skill) === q.answer
        book.earn = { game: cur.game, next: book.earn.next + 1, coins: book.earn.coins + (ok ? level.coins : 0), right: book.earn.right + (ok ? 1 : 0) }
        void practice.apply({ type: 'set', key: `earn.${bot.id}`, value: book.earn })
        const f = game.fold(harbor, cur, { ...state, [`earn.${bot.id}`]: book.earn, [`give.${bot.id}`]: book.gifts }, players)
        const gift = botGift(harbor, f, bot.id)
        if (gift) {
          book.gifts = { game: cur.game, list: [...book.gifts.list, { n: f.gifts[bot.id] ?? book.gifts.list.length, ...gift, at: Date.now() }] }
          void practice.apply({ type: 'set', key: `give.${bot.id}`, value: book.gifts })
        }
        turn(bot)
      }, sumTime(bot.pace) * 1000)
      timers.add(t)
    }
    BOTS.forEach(turn)
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps

  const controls: HostControls | undefined = host
    ? {
        start: () => move(game.start(stage, (here ? players.filter((p) => here.has(p.id)) : players).length, Date.now())),
        pause: () => move(game.pause(stage, Date.now())),
        resume: () => move(game.resume(stage, Date.now())),
        addMinute: () => move(game.addMinute(stage)),
        setMinutes: (m) => move(game.setMinutes(stage, m)),
        again: () => move(game.again(stage, (stage.seed * 7919 + 13) % 1_000_003)),
        saveLink: (link) => write('link', link.trim().slice(0, 200)),
      }
    : undefined

  const join = () => {
    const chosen = game.clean(name || mine?.name || selfName)
    if (!canAct || !me || !chosen) return
    const prev = st[`player.${me}`] as { joined?: number; level?: string } | undefined
    write(`player.${me}`, { name: chosen, level: prev?.level ?? harbor.levels[0]?.id, joined: prev?.joined ?? Date.now() })
    setName('')
  }

  // In the lobby, anyone can play with bots instead, and come back to the room after. While building
  // with bots, the start is one press away: a new game's lobby, with the coins and pieces cleared.
  const botsButton =
    practicing && (stage.phase === 'build' || stage.phase === 'paused') ? (
      <button className="hb-btn ghost" onClick={() => void practice.apply({ type: 'set', key: 'stage', value: game.again(stage, (stage.seed * 7919 + 13) % 1_000_003) })}>{w.backToStart}</button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="hb-btn ghost" onClick={() => setChosePractice(false)}>{w.backToRoom}</button>
    ) : (
      <button className="hb-btn ghost" onClick={() => setChosePractice(true)}>{w.playBots}</button>
    )
  const roomExtra = !host && !practicing && (
    <div className="hb-go">
      {canAct && !mine && (
        <div className="hb-field">
          <input value={name} maxLength={game.MAX_NAME} placeholder={selfName || w.namePlaceholder} aria-label={w.yourName} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} />
          <button className="hb-btn" onClick={join} disabled={!(name.trim() || selfName)}>{w.join}</button>
        </div>
      )}
      <p className="hb-soft">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && <button className="hb-btn ghost" onClick={claim}>{hostHere ? w.takeOver : w.runGame}</button>}
      {live && roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function' && (
        <button className="hb-btn ghost" onClick={() => K.requestRole('editor')}>{w.iAmHost}</button>
      )}
    </div>
  )
  const lobbyExtra = (
    <>
      {roomExtra}
      {practicing && mine && (
        <div className="hb-pick">
          <span className="hb-soft">{w.pickLevel}</span>
          <Levels harbor={harbor} words={w} level={mine.level} pick={(id) => write(`player.${YOU}`, { ...(st[`player.${YOU}`] as object), level: id })} />
        </div>
      )}
      {stage.phase === 'lobby' && botsButton && <div className="hb-go">{botsButton}</div>}
    </>
  )

  const phone = !!mine && !host && !!me
  // With bots there is no phone: the child's sums and coins sit beside the big screen while building.
  const pad = practicing && host && !!mine && (stage.phase === 'build' || stage.phase === 'paused')
  return (
    <div className="hb-root">
      <style>{CSS}</style>
      <div className="hb-wrap">
        <div className={`hb-stage${phone ? ' phone' : ''}`}>
          <header className="hb-top">
            <span className="hb-chip brand">{harbor.title}</span>
            {mine && <span className="hb-chip" style={css({ '--c': tone(mine.seat) })}>{mine.name}</span>}
          </header>
          {phone ? (
            <PhoneScreen harbor={harbor} state={st} words={w} now={now} me={me!} write={write} />
          ) : pad ? (
            <div className="hb-practice">
              <div className="hb-board">
                <HostScreen harbor={harbor} state={st} words={w} now={now} controls={controls} practice tools={botsButton} />
              </div>
              <aside className="hb-pad">
                <PhoneScreen harbor={harbor} state={st} words={w} now={now} me={me!} write={write} />
              </aside>
            </div>
          ) : (
            <HostScreen harbor={harbor} state={st} words={w} now={now} controls={controls} lobbyExtra={lobbyExtra} practice={practicing} />
          )}
          {!phone && stage.phase !== 'lobby' && !host && canAct && !mine && <div className="hb-go">{roomExtra}</div>}
          {error && <p className="hb-soft bad" role="alert">{error}</p>}
        </div>
        <div className="hb-notes">
          <p><b>{w.howTitle}</b> {w.howBody}</p>
          {!onWeb() && <p><b>{w.changeTitle}</b> {w.changeBody} <code>{w.dataFile}</code>.</p>}
        </div>
      </div>
    </div>
  )
}
