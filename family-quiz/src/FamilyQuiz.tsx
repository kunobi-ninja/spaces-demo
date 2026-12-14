import * as React from 'react'
import * as kunobi from 'kunobi'
import { Burst, Snow } from './snow'
import { createSfx } from './sound'
import { CSS } from './styles'
import * as game from './game'
import type { Answer, Hall, Player, Quiz, Stage } from './game'
import { BOTS, botOption, botVote } from './bots'
import { YOU, thinkingTime, usePracticeRoom } from '../../lib/practice-room'

/*
 * A Christmas Eve quiz for the dinner table: the host's screen (a TV or a laptop) shows each
 * question, everyone answers once from their own phone. The game lives in a room
 * (`family-quiz-table`): only the host moves it on and keeps the points, each player writes their
 * own name, each answer is set once. Every Christmas's champion goes into the `family-quiz-hall`
 * store, so next year's quiz remembers it. Anyone can instead play alone against bots, in a room kept
 * in the page (the only way to play where there is no room to share); a practice champion is not saved.
 */

type Words = Record<string, any>

/* Shared state, where this build has it. Builds and previews without it show an empty hall. */
interface Room {
  status: string
  state?: Record<string, unknown>
  revision?: number
  canEdit?: boolean
  actor?: { kind: string; id: string }
  participants?: { id: string; name?: string; self: boolean; role: string }[]
  apply?: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
}
interface StoreStatus {
  status: string
  canEdit: boolean
  saved: boolean
}
const K = kunobi as Record<string, any>
const useRoom: (name: string) => Room = typeof K.useSession === 'function' ? K.useSession : () => ({ status: 'refused' })
const useHall: (name: string) => Hall | undefined = typeof K.useStore === 'function' ? K.useStore : () => undefined
const useHallStatus: (name: string) => StoreStatus =
  typeof K.useStoreStatus === 'function' ? K.useStoreStatus : () => ({ status: 'refused', canEdit: false, saved: true })
const editHall = (change: (draft: Hall) => void) => (typeof K.edit === 'function' ? K.edit(game.STORE, change) : undefined)

/** The answer tiles' colours: theme tokens (HSL triplets), in Christmas order. */
const TILES = ['var(--destructive)', 'var(--success)', 'var(--warning)', 'var(--chart-7)']
const LETTERS = ['A', 'B', 'C', 'D']
/** A player's colour, by the order they joined. */
const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
const css = (vars: Record<string, string>) => vars as React.CSSProperties

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ---------- Small pieces ---------- */

function Ornament({ name, seat, size = 30 }: { name: string; seat: number; size?: number }) {
  return (
    <span className="fq-orn" style={{ ...css({ '--c': tone(seat) }), width: size, height: size, fontSize: size * 0.46 }} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

function StarIcon({ className, size }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9l7.1-.6z" />
    </svg>
  )
}

function TreeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l5 7h-2.5l4 6H15l3.5 5h-13L9 15H5.5l4-6H7z" style={{ fill: 'var(--xmas-green)' }} />
      <circle cx="12" cy="2.6" r="1.8" style={{ fill: 'var(--xmas-gold)' }} />
    </svg>
  )
}

function Crown({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 44" fill="currentColor" aria-hidden="true">
      <path d="M4 14l14 12L32 4l14 22 14-12-6 26H10z" />
      <circle cx="4" cy="12" r="4" />
      <circle cx="32" cy="4" r="4" />
      <circle cx="60" cy="12" r="4" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

const BULBS = ['var(--xmas-red)', 'var(--xmas-gold)', 'var(--xmas-green)', 'var(--xmas-berry)']

/** A string of lights hanging across the stage. */
function Garland({ count = 18 }: { count?: number }) {
  const w = 1000
  const sag = 22
  const y = (x: number) => 6 + sag * Math.sin((x / w) * Math.PI * 3) ** 2
  const wire = Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${(i / 60) * w},${y((i / 60) * w).toFixed(1)}`).join(' ')
  return (
    <svg className="fq-garland" viewBox={`0 0 ${w} 44`} preserveAspectRatio="none" aria-hidden="true">
      <path className="wire" d={wire} vectorEffect="non-scaling-stroke" />
      {Array.from({ length: count }, (_, i) => {
        const x = ((i + 0.5) / count) * w
        const c = BULBS[i % BULBS.length]
        return (
          <g key={i} className="fq-bulb" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}>
            <ellipse className="glow" cx={x} cy={y(x) + 11} rx="11" ry="9" style={{ fill: c }} />
            <rect x={x - 3} y={y(x) - 1} width="6" height="5" rx="1" style={{ fill: 'var(--xmas-soft)' }} />
            <ellipse cx={x} cy={y(x) + 10} rx="5" ry="7" style={{ fill: c }} />
          </g>
        )
      })}
    </svg>
  )
}

function useCountUp(to: number, from: number) {
  const [v, setV] = React.useState(from)
  React.useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1100)
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 4))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, from])
  return v
}

function Count({ to, from = 0 }: { to: number; from?: number }) {
  return <>{useCountUp(to, from)}</>
}

function TimerRing({ left, limit }: { left: number; limit: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  const k = Math.max(0, left / limit)
  return (
    <div className={`fq-timer${left <= 5 ? ' urgent' : ''}`} aria-label={`${Math.ceil(left)} s`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="track" />
        <circle cx="32" cy="32" r={r} className="arc" strokeDasharray={c} strokeDashoffset={c * (1 - k)} />
      </svg>
      <span>{Math.ceil(left)}</span>
    </div>
  )
}

/** The scoreboard's tree: one light per player, placed down a garland from the star. */
function Tree({ ranks, points }: { ranks: Player[]; points: game.Points }) {
  const spots = [
    [100, 64], [76, 96], [124, 104], [60, 140], [100, 148], [140, 142], [48, 186], [84, 194], [122, 196], [156, 186],
  ]
  return (
    <svg className="fq-tree" viewBox="0 0 200 250" role="img" aria-label="">
      <rect className="trunk" x="88" y="212" width="24" height="30" rx="3" />
      <path className="tier" d="M100 104 L186 218 H14 Z" />
      <path className="tier" d="M100 60 L168 156 H32 Z" />
      <path className="tier" d="M100 24 L150 100 H50 Z" />
      <path className="shade" d="M100 24 L150 100 H128 L100 60 Z M100 60 L168 156 H140 L112 118 Z M100 104 L186 218 H150 L120 160 Z" />
      <path className="wire" d="M82 70 Q100 82 118 74 M62 118 Q100 136 138 116 M40 170 Q100 196 160 168" />
      <g transform="translate(82 2) scale(1.5)">
        <path className="topstar" d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9l7.1-.6z" />
      </g>
      {ranks.slice(0, spots.length).map((p, i) => {
        const [x, y] = spots[i]
        const r = i === 0 ? 13 : 10.5
        return (
          <g key={p.id} className="fq-bulb" style={{ animationDelay: `${i * 0.31}s` }}>
            <circle cx={x} cy={y} r={r + 6} style={{ fill: tone(p.seat) }} opacity={0.3} />
            <circle cx={x} cy={y} r={r} style={{ fill: tone(p.seat) }} />
            <text x={x} y={y}>{p.name.slice(0, 1).toUpperCase()}</text>
            <title>{`${p.name}: ${points[p.id] ?? 0}`}</title>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- The quiz ---------- */

const NO_HALL: Hall = { christmases: {} }

export function FamilyQuiz({ quiz, words: w }: { quiz: Quiz; words: Words }) {
  // Every Christmas's champion, while the store is open.
  const stored = useHall(game.STORE)
  const store = useHallStatus(game.STORE)
  const keeping = store.status === 'open' && !!stored
  const hall: Hall = keeping ? stored! : NO_HALL

  // The live game, or a practice one against bots: chosen from the lobby, or the only way to play where
  // there is no room to share.
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, any>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage: Stage = live && st.stage ? st.stage : game.lobby()
  const host = !!me && st.quizmaster === me
  const players = game.playersIn(st)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const family = game.familyOf(quiz, st.family, players)
  const points = stage.points ?? {}
  const answerOf = (id: string) => st[game.answerKey(quiz, stage, id)] as Answer | undefined

  const [clock, setClock] = React.useState({ id: '', at: 0 })
  const [muted, setMuted] = React.useState(true)
  const [burst, setBurst] = React.useState(0)
  const [name, setName] = React.useState('')
  const [newName, setNewName] = React.useState('')
  const [nudge, setNudge] = React.useState(0)
  const busy = React.useRef(false)
  const claimed = React.useRef('')
  const sfx = React.useMemo(() => createSfx(), [])

  const round = game.roundOf(quiz, stage)
  const who = round.kind === 'who'
  const q = game.current(quiz, stage)
  const limit = game.secondsFor(quiz, q)
  const count = game.totalQuestions(quiz)
  const number = game.questionNumber(quiz, stage)
  const qId = `${stage.game}.${number}`
  const elapsed = clock.id === qId ? clock.at : 0
  const timeUp = stage.phase === 'question' && clock.id === qId && clock.at >= limit
  const myAnswer = me ? answerOf(me) : undefined
  const canAnswer = canAct && !!mine && stage.phase === 'question' && !myAnswer && !timeUp
  const playing = here ? players.filter((p) => here.has(p.id)) : players
  const allIn = playing.length > 0 && playing.every((p) => answerOf(p.id))

  React.useEffect(() => () => sfx.dispose(), [sfx])

  // Whoever may host says so, so every window knows who moves the quiz on: the Space owner in Kunobi,
  // or, on a web link, a visitor who unlocked the `editor` role. The rules refuse everyone else, and
  // nobody takes the quiz from a host who is still here. A new role is a new chance to claim it.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.quizmaster && (!here || here.has(st.quizmaster))
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!canAct || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    void room.apply?.({ type: 'set', key: 'quizmaster', value: me })
  }, [canAct, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  /** On a web link, a guest can unlock hosting with the password the link's owner set for `editor`. */
  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'

  /** The host moves the quiz on, only from the state it saw: two host windows never both move it. */
  const move = (to: Stage, after?: () => void) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then((r) => {
        if (r.status === 'applied') after?.()
        else if (r.status === 'stale') setNudge((n) => n + 1)
      })
      .finally(() => {
        busy.current = false
      })
  }
  const reveal = () => move(game.revealed(quiz, stage, players, family, answerOf))
  const go = () => {
    sfx.unlock()
    if (!host) return
    if (stage.phase === 'question') return reveal()
    const to = game.next(quiz, stage)
    if (to.phase === 'final') {
      const champion = game.ranking(players, points)[0]
      const star = game.starOf(stage.crowns)
      return move(to, () => {
        // A practice game against bots never changes the hall of Christmases.
        if (practicing || !champion || store.status !== 'open' || !store.canEdit) return
        void editHall((d) => {
          const date = today()
          let id = date
          for (let n = 2; d.christmases[id]; n++) id = `${date}-${n}`
          d.christmases[id] = { date, champion: champion.name, points: points[champion.id] ?? 0, star: star ?? null }
        })
      })
    }
    move(to)
  }
  const join = () => {
    if (!canAct || !me) return
    const chosen = (name.trim() || mine?.name || selfName || '').slice(0, 20)
    if (!chosen) return
    sfx.unlock()
    sfx.play('select')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: (st[`player.${me}`] as any)?.joined ?? Date.now() } })
    setName('')
  }
  const pick = (option: number | string) => {
    if (!canAnswer || !me) return
    sfx.unlock()
    sfx.play('select')
    void room.apply?.({ type: 'set', key: game.answerKey(quiz, stage, me), value: { option, at: Math.round(elapsed * 10) / 10 } })
  }
  const setFamily = (names: string[]) => {
    if (!host) return
    void room.apply?.({ type: 'set', key: 'family', value: names.slice(0, game.MAX_FAMILY) })
  }
  const addName = () => {
    const n = newName.trim().slice(0, 20)
    if (!n || family.includes(n)) return setNewName('')
    setFamily([...family, n])
    setNewName('')
  }
  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
  }

  // Sounds and the winner's burst, for each step.
  React.useEffect(() => {
    sfx.music(stage.phase === 'question')
    if (stage.phase === 'round') sfx.play('whoosh')
    if (stage.phase === 'question') sfx.play('go')
    if (stage.phase === 'reveal') sfx.play('reveal')
    if (stage.phase === 'final') {
      setBurst((b) => b + 1)
      sfx.play('fanfare')
    }
  }, [stage.phase, stage.round, stage.question, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps

  // The question clock, from when this window saw the question.
  React.useEffect(() => {
    if (stage.phase !== 'question') return
    const t0 = performance.now()
    let raf = 0
    let lastTick = limit
    const tick = (now: number) => {
      const at = Math.min(limit, (now - t0) / 1000)
      setClock({ id: qId, at })
      const left = Math.ceil(limit - at)
      if (left <= 5 && left < lastTick && left > 0) sfx.play('tick')
      lastTick = left
      if (at < limit) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // A window in the background draws no frames: the deadline still ends the question.
    const end = setTimeout(() => setClock({ id: qId, at: limit }), limit * 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(end)
    }
  }, [stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  // The host reveals when time is up, or a breath after everyone here has answered.
  React.useEffect(() => {
    if (!host || stage.phase !== 'question' || !(timeUp || allIn)) return
    const t = setTimeout(reveal, timeUp ? 0 : 900)
    return () => clearTimeout(t)
  }, [host, stage.phase, timeUp, allIn, room.revision, nudge]) // eslint-disable-line react-hooks/exhaustive-deps

  // Round title cards move on by themselves.
  React.useEffect(() => {
    if (!host || stage.phase !== 'round') return
    const t = setTimeout(() => move(game.next(quiz, stage)), 3400)
    return () => clearTimeout(t)
  }, [host, stage.phase, stage.round, stage.game, nudge]) // eslint-disable-line react-hooks/exhaustive-deps

  // Practice: the visitor hosts and plays; the bots join one after another, then answer each question.
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'lobby') return
    if (!practice.state[`player.${YOU}`]) void practice.apply({ type: 'set', key: `player.${YOU}`, value: { name: w.you, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`player.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `player.${b.id}`, value: { name: b.name, joined: Date.now() } }), 700 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'question') return
    const favourite = Math.floor(Math.random() * family.length)
    const timers = BOTS.map((b) => {
      const at = Math.round(thinkingTime(limit) * 10) / 10
      const option = who ? botVote(family, favourite, b.knows) : botOption(q, b.knows)
      return setTimeout(() => void practice.apply({ type: 'set', key: game.answerKey(quiz, stage, b.id), value: { option, at } }), at * 1000)
    })
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      const k = e.key.toLowerCase()
      if (k === 'm') return toggleSound()
      if (stage.phase === 'question') {
        const option = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k)
        if (option >= 0 && canAnswer && !who) {
          e.preventDefault()
          pick(option)
        }
        return
      }
      if ((k === 'enter' || k === ' ') && host) {
        e.preventDefault()
        go()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const ranks = game.ranking(players, points)
  const before = game.ranking(players, stage.before ?? {})
  const top = Math.max(1, ...ranks.map((p) => points[p.id] ?? 0))
  const christmases = Object.values(hall.christmases ?? {}).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const waitText = !live ? w.offline : hostHere ? w.waitingHost : w.noHost
  const words = String(quiz.title).split(' ')

  // In the lobby, anyone can play alone against bots instead, and come back to the room after. During a
  // game against bots, the start is one press away: back to the lobby, with the points cleared.
  const toStart = () => void practice.apply({ type: 'set', key: 'stage', value: game.lobby(stage.game + 1) })
  const botsButton =
    practicing && stage.phase !== 'lobby' && stage.phase !== 'final' ? (
      <button className="fq-btn ghost" onClick={(e) => (e.stopPropagation(), toStart())}>{w.backToStart}</button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="fq-btn ghost" onClick={() => setChosePractice(false)}>{w.backToRoom}</button>
    ) : (
      <button className="fq-btn ghost" onClick={() => setChosePractice(true)}>{w.playBots}</button>
    )
  // Against bots nobody joins from a phone: the steps about sharing the page give way to who plays.
  const how: string[] = practicing ? [w.practiceNote, ...w.how.slice(2)] : w.how

  const joinBox = canAct && (
    <div className="fq-field">
      <input value={name} maxLength={20} placeholder={mine?.name || selfName || w.namePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="fq-btn gold" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  const strip = (shown: boolean) => (
    <div className="fq-strip">
      {players.length === 0 && <span className="fq-empty">{w.noPlayers}</span>}
      {players.map((p) => {
        const a = answerOf(p.id)
        const g = stage.gained?.[p.id] ?? 0
        return (
          <span key={p.id} className={`fq-tag${a ? ' done' : ''}${shown && g ? ' won' : ''}`}>
            <Ornament name={p.name} seat={p.seat} size={22} />
            {p.name}
            {shown && stage.fastest === p.id && <em className="fast">{w.quickest}</em>}
            {shown && g > 0 && <em>+{g}</em>}
          </span>
        )
      })}
    </div>
  )

  return (
    <div className="fq-root">
      <style>{CSS}</style>
      <div className="fq-wrap">
        <div className="fq-stage">
          <Snow density={stage.phase === 'final' ? 1.4 : 1} />
          <Burst burst={burst} />

          <header className="fq-top">
            <span className="fq-chip">
              <TreeIcon />
              <span>{stage.phase === 'lobby' ? w.christmasEve : `${w.roundOf({ n: stage.round + 1, total: quiz.rounds.length })} · ${round.theme}`}</span>
            </span>
            <div className="fq-top-right">
              {mine && (
                <span className="fq-chip">
                  <Ornament name={mine.name} seat={mine.seat} size={20} />
                  <span>{mine.name} · {points[mine.id] ?? 0}</span>
                </span>
              )}
              {(stage.phase === 'question' || stage.phase === 'reveal') && <span className="fq-count">{w.questionOf({ n: number, total: count })}</span>}
              <button className={`fq-icon${muted ? '' : ' on'}`} onClick={toggleSound} aria-pressed={!muted} title={`${muted ? w.unmute : w.mute} (M)`}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
                  {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
                </svg>
                <span className="fq-label">{muted ? w.unmute : w.mute}</span>
              </button>
            </div>
          </header>

          {stage.phase === 'lobby' && (
            <>
              <Garland />
              <section className="fq-hero">
                <StarIcon className="fq-star" />
                <div className="fq-kicker">{practicing ? w.practiceKicker : w.kicker}</div>
                <h1 className="fq-title" aria-label={quiz.title}>
                  {words.map((word, i) => (
                    <React.Fragment key={i}>
                      <span className={i === words.length - 1 ? 'fq-red' : ''} style={{ animationDelay: `${0.15 + i * 0.14}s` }}>
                        {word}
                      </span>{' '}
                    </React.Fragment>
                  ))}
                </h1>
                <p className="fq-sub">
                  {w.summary({ rounds: quiz.rounds.length, questions: count })}
                  {quiz.host ? ` · ${w.hostedBy({ host: quiz.host })}` : ''}
                </p>
              </section>

              <section className="fq-lobby">
                <div className="fq-panel">
                  <h2>{w.howTitle}</h2>
                  <ol className="fq-how">
                    {how.map((line, i) => (
                      <li key={i}>
                        <b>{i + 1}</b>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="fq-rounds">
                    {quiz.rounds.map((r, i) => (
                      <span key={i}>
                        <i>{i + 1}</i>
                        {r.theme}
                      </span>
                    ))}
                  </div>
                  {host ? (
                    <div className="fq-go">
                      <button className="fq-btn" onClick={go}>
                        {w.start} <Arrow />
                      </button>
                      <span className="fq-hint">{w.joined({ count: players.length })}</span>
                      {botsButton}
                    </div>
                  ) : (
                    <div className="fq-go">
                      <p className="fq-wait">{waitText}</p>
                      {canUnlockHost && (
                        <button className="fq-btn ghost" onClick={() => K.requestRole('editor')}>
                          {w.iAmHost}
                        </button>
                      )}
                      {botsButton}
                    </div>
                  )}
                </div>

                <div className="fq-panel">
                  <h2>
                    {mine ? w.youreIn : w.joinTitle}
                    <small>{w.joined({ count: players.length })}</small>
                  </h2>
                  {joinBox}
                  <div className="fq-people">
                    {players.length === 0 && <span className="fq-empty">{w.noPlayers}</span>}
                    {players.map((p) => (
                      <span key={p.id} className={`fq-person${p.id === me ? ' me' : ''}`}>
                        <Ornament name={p.name} seat={p.seat} size={26} />
                        {p.name}
                      </span>
                    ))}
                  </div>
                  {host && (
                    <>
                      <h2>{w.familyTitle}</h2>
                      <p className="fq-note-s">{w.familyBody}</p>
                      <div className="fq-names">
                        {family.map((n) => (
                          <button key={n} className="fq-chipx" onClick={() => setFamily(family.filter((x) => x !== n))} aria-label={w.removeName({ name: n })}>
                            {n}
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                              <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                        ))}
                      </div>
                      {family.length < game.MAX_FAMILY && (
                        <div className="fq-field">
                          <input value={newName} maxLength={20} placeholder={w.addName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addName()} aria-label={w.addName} />
                          <button className="fq-btn ghost" onClick={addName} disabled={!newName.trim()}>
                            {w.add}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {christmases.length > 0 && (
                    <>
                      <h2>{w.hallTitle}</h2>
                      <ol className="fq-hall">
                        {christmases.slice(0, 4).map((c) => (
                          <li key={c.date}>
                            <b>{String(c.date).slice(0, 4)}</b>
                            <span>
                              {c.champion}
                              {c.star && <small>{w.starWas({ name: c.star })}</small>}
                            </span>
                            <em>{c.points}</em>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                </div>
              </section>
            </>
          )}

          {stage.phase === 'round' && (
            <section className="fq-round" onClick={go}>
              <svg className="fq-hang" viewBox="0 0 70 110" aria-hidden="true">
                <line x1="35" y1="0" x2="35" y2="34" style={{ stroke: 'var(--xmas-soft)' }} strokeWidth="1.5" />
                <rect x="27" y="32" width="16" height="10" rx="2" style={{ fill: 'var(--xmas-gold)' }} />
                <circle cx="35" cy="72" r="32" style={{ fill: who ? 'var(--xmas-green)' : 'var(--xmas-red)' }} />
                <circle cx="24" cy="60" r="9" style={{ fill: 'hsl(var(--background) / 0.35)' }} />
                <path d="M5 70 Q35 84 65 70" style={{ stroke: 'var(--xmas-gold)' }} strokeWidth="3" fill="none" />
              </svg>
              <span className="fq-round-label">{w.roundOf({ n: stage.round + 1, total: quiz.rounds.length })}</span>
              <h1 className="fq-round-title" key={stage.round}>{round.theme}</h1>
              <span className="fq-round-kind" style={css({ '--k': who ? 'var(--xmas-green)' : 'var(--xmas-red)' })}>
                {who ? w.kindWho : w.kindTrivia}
              </span>
              <p className="fq-sub">{who ? w.whoRule : w.triviaRule({ points: quiz.points ?? 10, bonus: quiz.bonus ?? 5 })}</p>
              {botsButton}
            </section>
          )}

          {(stage.phase === 'question' || stage.phase === 'reveal') && (
            <section className="fq-play" key={qId}>
              <div className="fq-question">
                <h2>
                  <span className="fq-kind">{who ? w.kindWho : w.kindTrivia}</span>
                  {q.q}
                </h2>
                {stage.phase === 'question' ? <TimerRing left={Math.max(0, limit - elapsed)} limit={limit} /> : null}
              </div>

              {!who && (
                <div className="fq-options">
                  {(q.options ?? []).map((text, i) => {
                    const shown = stage.phase === 'reveal'
                    const right = shown && i === q.answer
                    const dim = (shown && !right) || (!shown && !!myAnswer && myAnswer.option !== i)
                    const chosen = myAnswer?.option === i
                    const voters = shown ? players.filter((p) => answerOf(p.id)?.option === i) : []
                    return (
                      <button
                        key={i}
                        className={`fq-option${right ? ' right' : ''}${dim ? ' dim' : ''}${chosen ? ' chosen' : ''}${canAnswer ? ' open' : ''}`}
                        style={{ ...css({ '--t': TILES[i % 4] }), animationDelay: `${i * 0.06}s` }}
                        disabled={!canAnswer}
                        onClick={() => pick(i)}
                      >
                        <span className="fq-bauble">{LETTERS[i]}</span>
                        <span className="fq-option-text">{text}</span>
                        {voters.length > 0 && (
                          <span className="fq-who-mini">
                            {voters.map((p) => <Ornament key={p.id} name={p.name} seat={p.seat} size={22} />)}
                          </span>
                        )}
                        {right && (
                          <span className="fq-check" aria-label={w.correct}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}

              {who && stage.phase === 'question' && (
                <div className="fq-votes">
                  {family.map((n, i) => {
                    const chosen = myAnswer?.option === n
                    const dim = !!myAnswer && !chosen
                    return (
                      <button
                        key={n}
                        className={`fq-vote${chosen ? ' chosen' : ''}${dim ? ' dim' : ''}${canAnswer ? ' open' : ''}`}
                        style={{ ...css({ '--t': `var(--chart-${(i % 8) + 1})` }), animationDelay: `${i * 0.05}s` }}
                        disabled={!canAnswer}
                        onClick={() => pick(n)}
                      >
                        <span className="fq-bauble">{n.slice(0, 1).toUpperCase()}</span>
                        <span className="fq-option-text">{n}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {who && stage.phase === 'reveal' && (() => {
                const { votes } = game.tally(family, players, answerOf)
                const picked = stage.picked ?? []
                const most = Math.max(1, ...Object.values(votes))
                const order = [...family].sort((a, b) => votes[b] - votes[a])
                return (
                  <div className="fq-verdict">
                    <div className="fq-crowned">
                      <small>{picked.length ? w.familySays : w.noVotes}</small>
                      {picked.length > 0 && <Crown className="fq-crown" />}
                      {picked.map((n) => <b key={n}>{n}</b>)}
                    </div>
                    <ol className="fq-bars">
                      {order.map((n) => (
                        <li key={n} className={picked.includes(n) ? 'top' : ''}>
                          <span>{n}</span>
                          <span className="fq-bar">
                            <i style={{ width: `${(votes[n] / most) * 100}%` }} />
                            <span className="fq-orns">
                              {players.filter((p) => answerOf(p.id)?.option === n).map((p) => <Ornament key={p.id} name={p.name} seat={p.seat} size={22} />)}
                            </span>
                          </span>
                          <b>{votes[n]}</b>
                        </li>
                      ))}
                    </ol>
                  </div>
                )
              })()}

              {stage.phase === 'reveal' && !who && q.fact && (
                <div className="fq-fact">
                  <span>{w.didYouKnow}</span>
                  {q.fact}
                </div>
              )}

              {strip(stage.phase === 'reveal')}

              <div className="fq-foot">
                <span className={`fq-status${stage.phase === 'question' && myAnswer ? ' ok' : ''}`}>
                  {stage.phase === 'question' && myAnswer && w.locked}
                  {stage.phase === 'question' && !myAnswer && mine && timeUp && w.timeUp}
                  {stage.phase === 'question' && !mine && canAct && w.joinFirst}
                  {stage.phase === 'question' && !canAct && w.watching}
                  {stage.phase === 'reveal' && who && (stage.picked?.length ? w.whoPoints({ points: quiz.points ?? 10 }) : '')}
                  {stage.phase === 'reveal' && !host && !who && w.hostMovesOn}
                </span>
                {!mine && canAct && stage.phase === 'question' && joinBox}
                {botsButton}
                {host && stage.phase === 'question' && (
                  <button className="fq-btn ghost" onClick={go}>
                    {w.revealNow}
                  </button>
                )}
                {host && stage.phase === 'reveal' && (
                  <button className="fq-btn" onClick={go}>
                    {stage.question + 1 < round.questions.length ? w.nextQuestion : stage.round + 1 < quiz.rounds.length ? w.seeScores : w.finalResults} <Arrow />
                  </button>
                )}
              </div>
            </section>
          )}

          {stage.phase === 'board' && (
            <section className="fq-board">
              <Tree ranks={ranks} points={points} />
              <div>
                <h1 className="fq-board-title">{w.afterRound({ n: stage.round + 1 })}</h1>
                {ranks.length === 0 && <p className="fq-empty">{w.noPlayers}</p>}
                <ol className="fq-table">
                  {ranks.map((p, place) => {
                    const shift = before.indexOf(p) - place
                    const lit = Math.round(((points[p.id] ?? 0) / top) * 10)
                    return (
                      <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ animationDelay: `${place * 0.07}s` }}>
                        <span className="fq-place">{place + 1}</span>
                        <Ornament name={p.name} seat={p.seat} size={30} />
                        <span className="fq-name">{p.name}</span>
                        <span className="fq-string" style={css({ '--c': tone(p.seat) })} aria-hidden="true">
                          {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < lit ? 'lit' : ''} style={{ animationDelay: `${i * 0.23}s` }} />)}
                        </span>
                        <span className={`fq-move${shift > 0 ? ' up' : shift < 0 ? ' down' : ''}`}>{shift > 0 ? `▲ ${shift}` : shift < 0 ? `▼ ${-shift}` : '–'}</span>
                        <span className="fq-score"><Count to={points[p.id] ?? 0} from={stage.before?.[p.id] ?? 0} /></span>
                      </li>
                    )
                  })}
                </ol>
                <div className="fq-foot" style={{ marginTop: 14 }}>
                  <span className="fq-status">{!host && w.hostMovesOn}</span>
                  {botsButton}
                  {host && (
                    <button className="fq-btn" onClick={go}>
                      {w.nextRound({ n: stage.round + 2, theme: quiz.rounds[stage.round + 1]?.theme ?? '' })} <Arrow />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {stage.phase === 'final' && (() => {
            const star = game.starOf(stage.crowns)
            return (
              <section className="fq-final">
                <span className="fq-round-label">{w.championIs}</span>
                <h1 className="fq-winner">{ranks[0]?.name ?? w.nobody}</h1>
                <div className="fq-podium">
                  {[1, 0, 2].map((place) => {
                    const p = ranks[place]
                    if (!p) return <div key={place} />
                    return (
                      <div key={p.id} className={`fq-step p${place + 1}`}>
                        <Ornament name={p.name} seat={p.seat} size={place === 0 ? 56 : 42} />
                        <span className="fq-step-name">{p.name}</span>
                        <span className="fq-step-score"><Count to={points[p.id] ?? 0} /></span>
                        <div className="fq-gift" style={css({ '--c': tone(p.seat) })}>
                          <svg viewBox="0 0 46 26" fill="currentColor" aria-hidden="true">
                            <path d="M23 22C17 8 4 2 3 12s14 10 20 10zm0 0c6-14 19-20 20-10s-14 10-20 10z" />
                          </svg>
                          <b>{place + 1}</b>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {ranks.length > 3 && (
                  <div className="fq-rest">
                    {ranks.slice(3).map((p, i) => (
                      <span key={p.id}>
                        {i + 4}. {p.name} · {points[p.id] ?? 0}
                      </span>
                    ))}
                  </div>
                )}
                {star && (
                  <span className="fq-starline">
                    <StarIcon size={18} />
                    {w.starOfNight({ name: star })}
                  </span>
                )}
                <div className="fq-end">
                  <h3>{w.endTitle}</h3>
                  <p>{practicing ? w.endPractice : keeping ? w.endSaved : w.endBody}</p>
                  <div className="fq-end-actions">
                    {host ? (
                      <button className="fq-btn" onClick={go}>
                        {w.playAgain} <Arrow />
                      </button>
                    ) : (
                      <span className="fq-status">{w.hostMovesOn}</span>
                    )}
                  </div>
                </div>
              </section>
            )
          })()}
        </div>

        {((live && !practicing) || keeping) && (
          <div className="fq-notes">
            {live && !practicing && (
              <p className="fq-note">
                <b>{w.shareTitle}</b> {w.shareBody}
              </p>
            )}
            {keeping && (
              <p className="fq-note">
                <b>{w.hallSavedTitle}</b> {w.hallSavedBody}
                {!store.saved && <span> {w.saving}</span>}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
