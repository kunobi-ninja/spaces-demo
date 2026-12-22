import * as React from 'react'
import * as kunobi from 'kunobi'
import { createSfx } from './sound'
import { CSS } from './styles'
import { qrModules } from './qr'
import * as game from './game'
import type { Answer, Player, Quiz, Scoring, Stage } from './game'

/*
 * A live quiz for a room full of people: the host's screen (a TV, a projector, a shared screen in a
 * call) shows the lobby, each question and the scoreboard; everyone answers from their own phone.
 * The game lives in a room (`live-quiz-room`): only the host moves it on, keeps the points and
 * removes players; each player writes their own name; each answer is set once. The host times every
 * answer on its own clock, so a phone's clock never decides who was quickest.
 */

type Words = Record<string, any>

/* Shared state, where this build has it. Builds and previews without it show the lobby. */
interface Room {
  status: string
  state?: Record<string, unknown>
  revision?: number
  canEdit?: boolean
  actor?: { kind: string; id: string }
  participants?: { id: string; name?: string; self: boolean; role: string }[]
  apply?: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
}
const K = kunobi as Record<string, any>
const useRoom: (name: string) => Room = typeof K.useSession === 'function' ? K.useSession : () => ({ status: 'refused' })

/** The answer tiles' colours: theme tokens, so they follow the person's theme. */
const TILES = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-4))', 'hsl(var(--chart-6))']
const LETTERS = ['A', 'B', 'C', 'D']
/** A player's colour, by the order they joined. */
const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
const css = (vars: Record<string, string>) => vars as React.CSSProperties

/* ---------- Small pieces ---------- */

const SHAPES = [
  'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9l-6.1 3.5 1.5-6.8L2.2 9l6.9-.7z',
  'M12 2l8.66 5v10L12 22l-8.66-5V7z',
  'M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.9 1.2 5.3 3 1.4-1.8 3.2-3 5.3-3 3.7 0 5.8 3.8 4.3 7.3C19.5 16.4 12 21 12 21z',
  'M13.5 2L4 13.5h6.5L9 22l11-12.5h-6.8z',
]

/** Each option has a shape and a letter as well as a colour, so nobody needs to tell colours apart. */
function Shape({ i, size = 28 }: { i: number; size?: number }) {
  return (
    <svg className="lq-shape" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={SHAPES[i % SHAPES.length]} />
    </svg>
  )
}

function Avatar({ name, seat, size = 30 }: { name: string; seat: number; size?: number }) {
  return (
    <span className="lq-avatar" style={{ ...css({ '--c': tone(seat) }), width: size, height: size, fontSize: size * 0.46 }} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Flame() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" />
    </svg>
  )
}

function useCountUp(to: number, from: number) {
  const [v, setV] = React.useState(from)
  React.useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1000)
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
    <div className={`lq-timer${left <= 5 ? ' urgent' : ''}`} aria-label={`${Math.ceil(left)} s`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="track" />
        <circle cx="32" cy="32" r={r} className="arc" strokeDasharray={c} strokeDashoffset={c * (1 - k)} />
      </svg>
      <span>{Math.ceil(left)}</span>
    </div>
  )
}

/** The question's options: big tiles to tap on a phone, the same tiles to read on the big screen. */
function Tiles({
  options,
  pick,
  canPick,
  chosen,
  right,
  counts,
}: {
  options: string[]
  pick?: (i: number) => void
  canPick: boolean
  chosen?: number
  right?: number
  counts?: number[]
}) {
  const shown = right !== undefined
  const most = Math.max(1, ...(counts ?? [0]))
  return (
    <div className="lq-tiles">
      {options.map((text, i) => {
        const isRight = shown && i === right
        const dim = (shown && !isRight) || (!shown && chosen !== undefined && chosen !== i)
        return (
          <button
            key={i}
            className={`lq-tile${isRight ? ' right' : ''}${dim ? ' dim' : ''}${chosen === i ? ' chosen' : ''}${canPick ? ' open' : ''}`}
            style={{ ...css({ '--t': TILES[i % 4] }), animationDelay: `${i * 0.06}s` }}
            disabled={!canPick}
            onClick={() => pick?.(i)}
          >
            <Shape i={i} />
            <span className="lq-letter">{LETTERS[i]}</span>
            <span className="lq-tile-text">{text}</span>
            {isRight && (
              <span className="lq-check" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            )}
            {counts && (
              <>
                <i className="lq-bar" style={{ width: `${(counts[i] / most) * 100}%` }} />
                <b className="lq-tile-count">{counts[i]}</b>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- The quiz ---------- */


/** The join link as a QR code, for phones in the room to scan off the big screen. */
function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const quiet = 4
  const size = modules.length + quiet * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quiet} ${y + quiet}h1v1h-1z` : ''))).join('')
  return (
    <figure className="lq-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="lq-qr-bg" />
        <path d={path} className="lq-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

export function LiveQuiz({ quiz, words: w }: { quiz: Quiz; words: Words }) {
  const room = useRoom(game.ROOM)
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, any>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage: Stage = live && st.stage ? { scoring: 'speed', ...st.stage } : game.lobby()
  const host = !!me && st.quizmaster === me
  const players = game.playersIn(st)
  const banned: string[] = Array.isArray(st.banned) ? st.banned : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const points = stage.points ?? {}
  // The page's own link (data/quiz.json) shows by itself; without one, the host pastes the link they shared.
  const ownLink = typeof quiz.link === 'string' && /^https?:\/\/\S+$/.test(quiz.link.trim()) ? quiz.link.trim() : ''
  const link = ownLink || (typeof st.link === 'string' ? st.link : '')
  const answerOf = (id: string) => st[game.answerKey(stage, id)] as Answer | undefined

  const [clock, setClock] = React.useState({ id: '', at: -game.READ_SECONDS })
  const [muted, setMuted] = React.useState(true)
  const [name, setName] = React.useState('')
  const [linkDraft, setLinkDraft] = React.useState('')
  const [nudge, setNudge] = React.useState(0)
  const busy = React.useRef(false)
  const claimed = React.useRef('')
  const shownAt = React.useRef(0)
  const seen = React.useRef(new Map<string, number>())
  const sfx = React.useMemo(() => createSfx(), [])

  const q = game.current(quiz, stage)
  const limit = game.secondsFor(quiz, q)
  const count = quiz.questions.length
  const number = stage.question + 1
  const qId = `${stage.game}.${stage.question}`
  const elapsed = clock.id === qId ? clock.at : -game.READ_SECONDS
  const reading = stage.phase === 'question' && elapsed < 0
  const timeUp = stage.phase === 'question' && clock.id === qId && elapsed >= limit
  const myAnswer = me ? answerOf(me) : undefined
  const canAnswer = canAct && !!mine && !removed && stage.phase === 'question' && !reading && !myAnswer && !timeUp
  const playing = here ? players.filter((p) => here.has(p.id)) : players
  const answered = players.filter((p) => answerOf(p.id)).length
  const allIn = playing.length > 0 && playing.every((p) => answerOf(p.id))

  React.useEffect(() => () => sfx.dispose(), [sfx])

  // Whoever may host says so, so every window knows who runs the quiz: the Space owner in Kunobi,
  // or, on a web link, a visitor who unlocked the `editor` role. The rules refuse everyone else, and
  // nobody takes the quiz from a host who is still here. A new role is a new chance to claim it.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.quizmaster && (!here || here.has(st.quizmaster))
  /** May this window run the quiz: in Kunobi (no link roles), or on a link with the `editor` role unlocked. */
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const [claimError, setClaimError] = React.useState('')
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    setClaimError('')
    room.apply({ type: 'set', key: 'quizmaster', value: me }).then(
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
  /** On a web link, a guest can unlock hosting with the password the link's owner set for `editor`. */
  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'

  /** The host moves the game on, only from the state it saw: two host windows never both move it. */
  const [moveError, setMoveError] = React.useState('')
  /** A click that lost to a newer state: tried again once the window has caught up. */
  const retry = React.useRef(false)
  /** `click`: a person pressed it; `retry`: that press, tried again; `auto`: the host's own timers. */
  const move = (to: Stage, why: 'click' | 'retry' | 'auto' = 'auto') => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    setMoveError('')
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then(
        (r) => {
          if (r.status === 'stale') {
            if (why === 'click') retry.current = true
            else if (why === 'retry') setMoveError(r.status)
            setNudge((n) => n + 1)
          } else if (r.status !== 'applied' && r.status !== 'duplicate') setMoveError(r.status)
        },
        (e) => setMoveError(String(e?.message ?? e)),
      )
      .finally(() => {
        busy.current = false
      })
  }
  /** How long a player took, by the host's clock; the player's own measure only if this host window missed it. */
  const secondsOf = (id: string) => seen.current.get(game.answerKey(stage, id)) ?? answerOf(id)?.at ?? limit
  const reveal = () => move(game.revealed(quiz, stage, players, answerOf, secondsOf))
  const go = () => {
    sfx.unlock()
    if (!host) return
    if (stage.phase === 'question') return reveal()
    move(game.next(quiz, stage), 'click')
  }
  React.useEffect(() => {
    if (!retry.current || busy.current) return
    retry.current = false
    if (stage.phase !== 'question') move(game.next(quiz, stage), 'retry')
  }, [nudge]) // eslint-disable-line react-hooks/exhaustive-deps
  const setScoring = (scoring: Scoring) => host && stage.phase === 'lobby' && move({ ...stage, scoring })
  const join = () => {
    if (!canAct || !me || removed) return
    const chosen = game.clean(name || mine?.name || selfName)
    if (!chosen) return
    sfx.unlock()
    sfx.play('join')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: (st[`player.${me}`] as any)?.joined ?? Date.now() } })
    setName('')
  }
  const kick = (id: string) => {
    if (!host || !room.apply) return
    void room.apply({ type: 'set', key: 'banned', value: [...banned.filter((b) => b !== id), id] })
    void room.apply({ type: 'delete', key: `player.${id}` })
  }
  const saveLink = () => {
    if (!host) return
    const value = linkDraft.trim().slice(0, 200)
    void room.apply?.({ type: 'set', key: 'link', value })
    setLinkDraft('')
  }
  const pick = (option: number) => {
    if (!canAnswer || !me) return
    sfx.unlock()
    sfx.play('select')
    void room.apply?.({ type: 'set', key: game.answerKey(stage, me), value: { option, at: Math.round(Math.max(0, elapsed) * 10) / 10 } })
  }
  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
    // Turning it on answers with a chime, so the person knows it works before anything else happens.
    if (muted) setTimeout(() => sfx.play('join'), 150)
  }

  // Sounds for each step; on a phone, whether this player got it right.
  React.useEffect(() => {
    sfx.music(stage.phase === 'question')
    if (stage.phase === 'question') sfx.play('go')
    if (stage.phase === 'reveal') {
      if (mine && !host) sfx.play(stage.gained?.[mine.id] ? 'right' : 'wrong')
      else sfx.play('reveal')
    }
    if (stage.phase === 'final') sfx.play('fanfare')
  }, [stage.phase, stage.question, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps

  // The question clock, from when this window saw the question: a few seconds to read, then the timer.
  React.useEffect(() => {
    if (stage.phase !== 'question') return
    const t0 = performance.now()
    shownAt.current = t0
    seen.current.clear()
    let raf = 0
    let lastTick = limit
    const tick = (now: number) => {
      const at = Math.min(limit, (now - t0) / 1000 - game.READ_SECONDS)
      setClock({ id: qId, at })
      const left = Math.ceil(limit - at)
      if (at > 0 && left <= 5 && left < lastTick && left > 0) sfx.play('tick')
      lastTick = left
      if (at < limit) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // A window in the background draws no frames: the deadline still ends the question.
    const end = setTimeout(() => setClock({ id: qId, at: limit }), (limit + game.READ_SECONDS) * 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(end)
    }
  }, [stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  // The host notes when each answer reaches it: that is the answer's time.
  React.useEffect(() => {
    if (!host || stage.phase !== 'question') return
    const now = (performance.now() - shownAt.current) / 1000 - game.READ_SECONDS
    for (const p of players) {
      const key = game.answerKey(stage, p.id)
      if (answerOf(p.id) && !seen.current.has(key)) seen.current.set(key, Math.max(0, now))
    }
  }, [host, stage.phase, qId, room.revision]) // eslint-disable-line react-hooks/exhaustive-deps

  // The host reveals when time is up, or a breath after everyone here has answered.
  React.useEffect(() => {
    if (!host || stage.phase !== 'question' || !(timeUp || allIn)) return
    const t = setTimeout(reveal, timeUp ? 0 : 900)
    return () => clearTimeout(t)
  }, [host, stage.phase, timeUp, allIn, room.revision, nudge]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      const k = e.key.toLowerCase()
      if (k === 'm') return toggleSound()
      if (stage.phase === 'question' && canAnswer) {
        const option = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k)
        if (option >= 0 && option < q.options.length) {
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

  const ranks = game.ranking(players, points, stage.time)
  const before = game.ranking(players, stage.before ?? {}, stage.time)
  const myPlace = mine ? ranks.findIndex((p) => p.id === mine.id) + 1 : 0
  const ahead = myPlace > 1 ? ranks[myPlace - 2] : undefined
  const waitText = !live ? w.offline : hostHere ? w.waitingHost : w.noHost
  // The host's window is the big screen; a player who joined sees the phone view; anyone else watches.
  const phone = !!mine && !host

  const joinBox = canAct && !removed && (
    <div className="lq-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.namePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="lq-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  /** On a web link, this window still runs the quiz but its organizer pass ended (it lasts 12 hours, and a new version of the link ends it). */
  const lostHost = host && !!roles && !roles.includes('editor')
  const next = (label: string) =>
    lostHost ? (
      <>
        <span className="lq-status bad">{w.lostHost}</span>
        {typeof K.requestRole === 'function' && (
          <button className="lq-btn" onClick={() => K.requestRole('editor')}>
            {w.iAmHost}
          </button>
        )}
      </>
    ) : host ? (
      <>
        <button className="lq-btn" onClick={go}>
          {label} <Arrow />
        </button>
        {moveError && <span className="lq-status bad">{moveError === 'denied' ? w.lostHost : w.moveFailed({ reason: moveError })}</span>}
      </>
    ) : (
      <span className="lq-status">{w.hostMovesOn}</span>
    )

  /* ---------- The phone ---------- */

  const phoneView = () => {
    if (!mine) return null
    const gained = stage.gained?.[mine.id] ?? 0
    const streak = stage.streak?.[mine.id] ?? 0
    if (stage.phase === 'lobby')
      return (
        <section className="lq-phone-card">
          <Avatar name={mine.name} seat={mine.seat} size={64} />
          <h1>{w.youreIn}</h1>
          <p>{w.seeYourName}</p>
          {joinBox}
        </section>
      )
    if (stage.phase === 'question')
      return (
        <section className="lq-phone-play" key={qId}>
          <div className="lq-phone-q">
            <span className="lq-count">{w.questionOf({ n: number, total: count })}</span>
            <h2>{q.q}</h2>
          </div>
          {reading ? (
            <div className="lq-ready"><i style={{ animationDuration: `${game.READ_SECONDS}s` }} />{w.getReady}</div>
          ) : myAnswer ? (
            <div className="lq-phone-card locked" style={css({ '--t': TILES[myAnswer.option % 4] })}>
              <Shape i={myAnswer.option} size={56} />
              <h1>{w.locked}</h1>
              <p>{w.waitOthers}</p>
            </div>
          ) : timeUp ? (
            <div className="lq-phone-card"><h1>{w.timeUp}</h1></div>
          ) : (
            <>
              <TimerRing left={Math.max(0, limit - elapsed)} limit={limit} />
              <Tiles options={q.options} pick={pick} canPick={canAnswer} />
            </>
          )}
        </section>
      )
    if (stage.phase === 'reveal')
      return (
        <section className={`lq-phone-card result ${gained ? 'good' : 'bad'}`}>
          <h1>{gained ? w.correct : myAnswer ? w.wrong : w.noAnswer}</h1>
          {gained > 0 && <b className="lq-big">+<Count to={gained} /></b>}
          {gained > 0 && streak > 1 && <span className="lq-streak"><Flame />{w.streak({ count: streak })}</span>}
          {!gained && <p>{w.rightWas({ answer: q.options[q.answer] })}</p>}
        </section>
      )
    return (
      <section className="lq-phone-card">
        <Avatar name={mine.name} seat={mine.seat} size={56} />
        <h1>{w.yourPlace({ place: myPlace, total: ranks.length })}</h1>
        <b className="lq-big"><Count to={points[mine.id] ?? 0} from={stage.before?.[mine.id] ?? 0} /></b>
        <p>
          {stage.phase === 'final'
            ? myPlace <= 3 ? w.onPodium : w.wellPlayed
            : ahead ? w.behind({ points: (points[ahead.id] ?? 0) - (points[mine.id] ?? 0), name: ahead.name }) : w.leading}
        </p>
      </section>
    )
  }

  /* ---------- The big screen ---------- */

  const lobbyView = () => (
    <section className="lq-lobby">
      <div className="lq-join">
        <span className="lq-kicker">{w.joinAt}</span>
        {link ? <b className="lq-link">{link}</b> : <b className="lq-link soft">{w.shareThisPage}</b>}
        {link && <QrCode text={link} label={w.scanToJoin} />}
        {host && !ownLink && (
          <div className="lq-field small">
            <input value={linkDraft} placeholder={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveLink()} aria-label={w.pasteLink} />
            <button className="lq-btn ghost" onClick={saveLink}>{link && !linkDraft.trim() ? w.clear : w.show}</button>
          </div>
        )}
        <h1 className="lq-title">{quiz.title}</h1>
        <p className="lq-sub">{w.summary({ count })}</p>
      </div>

      <div className="lq-panel">
        <h2>
          {w.players}
          <span className="lq-pill">{players.length}</span>
        </h2>
        <div className="lq-people">
          {players.length === 0 && <span className="lq-empty">{w.noPlayers}</span>}
          {players.map((p) => (
            <span key={p.id} className={`lq-person${p.id === me ? ' me' : ''}`} style={css({ '--c': tone(p.seat) })}>
              {p.name}
              {host && (
                <button className="lq-x" onClick={() => kick(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              )}
            </span>
          ))}
        </div>
        {!host && !mine && (removed ? <p className="lq-status">{w.removed}</p> : joinBox)}
        {host ? (
          <div className="lq-go">
            <div className="lq-toggle" role="radiogroup" aria-label={w.scoring}>
              {(['speed', 'accuracy'] as const).map((s) => (
                <button key={s} role="radio" aria-checked={stage.scoring === s} className={stage.scoring === s ? 'on' : ''} onClick={() => setScoring(s)} title={s === 'speed' ? w.speedHint : w.accuracyHint}>
                  {s === 'speed' ? w.speed : w.accuracy}
                </button>
              ))}
            </div>
            <button className="lq-btn big" onClick={go} disabled={players.length === 0}>
              {w.start} <Arrow />
            </button>
          </div>
        ) : (
          <div className="lq-go">
            <p className="lq-status">{mayHost ? w.youCanHost : waitText}</p>
            {mayHost && (
              <button className="lq-btn" onClick={claim}>
                {hostHere ? w.takeOver : w.runQuiz} <Arrow />
              </button>
            )}
            {claimError && <p className="lq-status bad">{w.claimFailed({ reason: claimError })}</p>}
            {canUnlockHost && (
              <button className="lq-btn ghost" onClick={() => K.requestRole('editor')}>
                {w.iAmHost}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )

  const questionView = () => (
    <section className="lq-play" key={qId}>
      <div className="lq-question">
        <h2>{q.q}</h2>
      </div>
      {reading ? (
        <div className="lq-ready"><i style={{ animationDuration: `${game.READ_SECONDS}s` }} />{w.getReady}</div>
      ) : (
        <>
          <div className="lq-meter">
            {stage.phase === 'question' ? <TimerRing left={Math.max(0, limit - elapsed)} limit={limit} /> : <span />}
            <span className="lq-answers"><b>{stage.phase === 'question' ? answered : (stage.counts ?? []).reduce((a, b) => a + b, 0)}</b>{w.answers}</span>
          </div>
          <Tiles
            options={q.options}
            canPick={false}
            right={stage.phase === 'reveal' ? q.answer : undefined}
            counts={stage.phase === 'reveal' ? stage.counts : undefined}
          />
        </>
      )}
      {stage.phase === 'reveal' && q.fact && (
        <div className="lq-fact">
          <span>{w.didYouKnow}</span>
          {q.fact}
        </div>
      )}
      <div className="lq-foot">
        {stage.phase === 'question' && !mine && !host && canAct && (removed ? <span className="lq-status">{w.removed}</span> : <>{w.joinFirst}{joinBox}</>)}
        {stage.phase === 'question' && !canAct && <span className="lq-status">{w.watching}</span>}
        <span />
        {host && stage.phase === 'question' && !reading && (
          <button className="lq-btn ghost" onClick={go}>
            {w.revealNow}
          </button>
        )}
        {stage.phase === 'reveal' && next(w.scoreboard)}
      </div>
    </section>
  )

  const boardView = () => {
    const top = ranks.slice(0, 5)
    return (
      <section className="lq-board">
        <h1 className="lq-board-title">{w.scoreboard}</h1>
        {ranks.length === 0 && <p className="lq-empty">{w.noPlayers}</p>}
        <ol className="lq-table">
          {top.map((p, place) => {
            const shift = before.findIndex((b) => b.id === p.id) - place
            const gained = stage.gained?.[p.id] ?? 0
            const streak = stage.streak?.[p.id] ?? 0
            return (
              <li key={p.id} className={place === 0 ? 'lead' : ''} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${place * 0.08}s` }}>
                <span className="lq-place">{place + 1}</span>
                <Avatar name={p.name} seat={p.seat} size={32} />
                <span className="lq-name">
                  {p.name}
                  {streak > 1 && <em className="lq-streak"><Flame />{streak}</em>}
                </span>
                <span className={`lq-move${shift > 0 ? ' up' : shift < 0 ? ' down' : ''}`}>{shift > 0 ? `▲ ${shift}` : shift < 0 ? `▼ ${-shift}` : ''}</span>
                {gained > 0 && <span className="lq-gain">+{gained}</span>}
                <span className="lq-score"><Count to={points[p.id] ?? 0} from={stage.before?.[p.id] ?? 0} /></span>
              </li>
            )
          })}
        </ol>
        {ranks.length > top.length && <p className="lq-more">{w.andMore({ count: ranks.length - top.length })}</p>}
        <div className="lq-foot">
          <span />
          {next(number < count ? w.nextQuestion : w.finalResults)}
        </div>
      </section>
    )
  }

  const finalView = () => (
    <section className="lq-final">
      <span className="lq-kicker">{w.winnerIs}</span>
      <h1 className="lq-winner">{ranks[0]?.name ?? w.nobody}</h1>
      <div className="lq-podium">
        {[1, 0, 2].map((place) => {
          const p = ranks[place]
          if (!p) return <div key={place} />
          return (
            <div key={p.id} className={`lq-step p${place + 1}`} style={css({ '--c': tone(p.seat) })}>
              <Avatar name={p.name} seat={p.seat} size={place === 0 ? 60 : 46} />
              <span className="lq-step-name">{p.name}</span>
              <span className="lq-step-score"><Count to={points[p.id] ?? 0} /></span>
              <div className="lq-block"><b>{place + 1}</b></div>
            </div>
          )
        })}
      </div>
      {ranks.length > 3 && (
        <div className="lq-rest">
          {ranks.slice(3).map((p, i) => (
            <span key={p.id}>
              {i + 4}. {p.name} · {points[p.id] ?? 0}
            </span>
          ))}
        </div>
      )}
      <div className="lq-foot center">{next(w.playAgain)}</div>
    </section>
  )

  return (
    <div className="lq-root">
      <style>{CSS}</style>
      <div className="lq-wrap">
        <div className={`lq-stage${phone ? ' phone' : ''}`}>
          <header className="lq-top">
            <span className="lq-chip brand">
              <Shape i={0} size={16} />
              <span>{quiz.title}</span>
            </span>
            <div className="lq-top-right">
              {mine && (
                <span className="lq-chip">
                  <Avatar name={mine.name} seat={mine.seat} size={20} />
                  <span>{mine.name} · {points[mine.id] ?? 0}</span>
                </span>
              )}
              {(stage.phase === 'question' || stage.phase === 'reveal' || stage.phase === 'board') && <span className="lq-count">{w.questionOf({ n: number, total: count })}</span>}
              <button className={`lq-icon${muted ? '' : ' on'}`} onClick={toggleSound} aria-pressed={!muted} title={`${muted ? w.unmute : w.mute} (M)`}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
                  {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
                </svg>
                <span className="lq-label">{muted ? w.unmute : w.mute}</span>
              </button>
            </div>
          </header>

          {removed && !host ? (
            <section className="lq-phone-card"><h1>{w.removed}</h1></section>
          ) : phone ? (
            phoneView()
          ) : (
            <>
              {stage.phase === 'lobby' && lobbyView()}
              {(stage.phase === 'question' || stage.phase === 'reveal') && questionView()}
              {stage.phase === 'board' && boardView()}
              {stage.phase === 'final' && finalView()}
            </>
          )}
        </div>

        <div className="lq-notes">
          <p className="lq-note">
            <b>{w.howTitle}</b> {w.howBody}
          </p>
          <p className="lq-note">
            <b>{w.changeTitle}</b> {w.changeBody} <code>{w.dataFile}</code>. {w.askYourAi}
            {w.prompts.map((p: string) => <span className="lq-prompt" key={p}>“{p}”</span>)}
          </p>
        </div>
      </div>
    </div>
  )
}
