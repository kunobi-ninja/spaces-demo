import * as React from 'react'
import * as kunobi from 'kunobi'
import { createSfx } from './sound'
import { CSS } from './styles'
import * as game from './game'
import type { Quiz, Stage } from './game'
import { Arrow, Avatar, HostScreen, TimerRing, formatter, guessIn, stageOf } from './HostScreen'
import { BOTS, botGuess } from './bots'
import { YOU, thinkingTime, usePracticeRoom } from '../../lib/practice-room'
import type { Words } from './HostScreen'
import { onWeb } from '../../lib/web'

/*
 * A number-guessing game for a room full of people. The host's window is the big screen; everyone
 * else joins with a name and guesses on their phone. The game lives in a room (`close-enough-room`):
 * only the host moves it on and keeps the points; each player writes their own name; each guess is
 * set once. Speed never counts: only how close a guess is. Where there is no room to share (a page
 * framed in another site), one person plays against bots in a room kept in the page.
 */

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

export function CloseEnough({ quiz, words: w, locale }: { quiz: Quiz; words: Words; locale: string }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // Against bots: chosen from the lobby, or the only way to play where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, any>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage = stageOf(st)
  const host = !!me && st.quizmaster === me
  const players = game.playersIn(st)
  const banned: string[] = Array.isArray(st.banned) ? st.banned : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const q = game.current(quiz, stage)
  const limit = game.secondsFor(quiz, q)
  const qId = `${stage.game}.${stage.question}`
  const fmt = formatter(locale)
  const guessOf = (id: string) => guessIn(st, stage, id)

  const [clock, setClock] = React.useState({ id: '', left: limit })
  const [muted, setMuted] = React.useState(true)
  const [name, setName] = React.useState('')
  const [linkDraft, setLinkDraft] = React.useState('')
  const [draft, setDraft] = React.useState({ id: '', value: 0, text: '' })
  const busy = React.useRef(false)
  const claimed = React.useRef('')
  const sfx = React.useMemo(() => createSfx(), [])
  React.useEffect(() => () => sfx.dispose(), [sfx])

  const left = clock.id === qId ? clock.left : limit
  const timeUp = stage.phase === 'question' && clock.id === qId && left <= 0
  const myGuess = me ? guessOf(me) : undefined
  const playing = here ? players.filter((p) => here.has(p.id)) : players
  const allIn = playing.length > 0 && playing.every((p) => guessOf(p.id) !== undefined)

  // Hosting, as in the other party games: the Space owner in Kunobi, or on a web link whoever
  // unlocked the `editor` role. Nobody takes the game from a host who is still here.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.quizmaster && (!here || here.has(st.quizmaster))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const [error, setError] = React.useState('')
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    setError('')
    room.apply({ type: 'set', key: 'quizmaster', value: me }).then(
      (r) => setError(r.status === 'applied' || r.status === 'duplicate' ? '' : w.claimFailed({ reason: 'reason' in r && r.reason ? `${r.status}: ${r.reason}` : r.status })),
      (e) => setError(w.claimFailed({ reason: String(e?.message ?? e) })),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  // Practice: the visitor hosts and plays; the bots join one after another, then guess each question.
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
    const timers = BOTS.map((b) =>
      setTimeout(() => void practice.apply({ type: 'set', key: game.guessKey(stage, b.id), value: { value: botGuess(q, b.spread) } }), thinkingTime(limit) * 1000),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'
  const lostHost = host && !!roles && !roles.includes('editor')

  /** The host moves the game on only from the state it saw, so two host windows never both move it. */
  const move = (to: Stage) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    setError('')
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then(
        (r) => r.status !== 'applied' && r.status !== 'duplicate' && r.status !== 'stale' && setError(w.moveFailed({ reason: r.status })),
        (e) => setError(w.moveFailed({ reason: String(e?.message ?? e) })),
      )
      .finally(() => {
        busy.current = false
      })
  }
  const reveal = () => move(game.revealed(quiz, stage, players, guessOf))
  const go = () => {
    sfx.unlock()
    if (stage.phase === 'question') reveal()
    else move(game.next(quiz, stage))
  }
  const join = () => {
    const chosen = game.clean(name || mine?.name || selfName)
    if (!canAct || !me || removed || !chosen) return
    sfx.unlock()
    sfx.play('join')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: st[`player.${me}`]?.joined ?? Date.now() } })
    setName('')
  }
  const kick = (id: string) => {
    if (!host || !room.apply) return
    void room.apply({ type: 'set', key: 'banned', value: [...banned.filter((b) => b !== id), id] })
    void room.apply({ type: 'delete', key: `player.${id}` })
  }
  const saveLink = () => {
    if (!host) return
    void room.apply?.({ type: 'set', key: 'link', value: linkDraft.trim().slice(0, 200) })
    setLinkDraft('')
  }
  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
    if (muted) setTimeout(() => sfx.play('join'), 150)
  }

  // The phone's guess: starts mid-range for each question, moved by the slider, − and + or typing.
  const value = draft.id === qId ? draft.value : game.snap(q, (q.min + q.max) / 2)
  const text = draft.id === qId ? draft.text : String(value)
  const setValue = (v: number) => {
    const snapped = game.snap(q, v)
    if (snapped !== value) sfx.play('nudge')
    setDraft({ id: qId, value: snapped, text: String(snapped) })
  }
  const canGuess = canAct && !!mine && !removed && stage.phase === 'question' && myGuess === undefined && !timeUp
  const lockIn = () => {
    if (!canGuess || !me) return
    sfx.unlock()
    sfx.play('lock')
    void room.apply?.({ type: 'set', key: game.guessKey(stage, me), value: { value } })
  }

  // The question clock, from when this window saw the question.
  React.useEffect(() => {
    if (stage.phase !== 'question') return
    const t0 = performance.now()
    let last = limit
    const tick = () => {
      const l = Math.max(0, limit - (performance.now() - t0) / 1000)
      setClock({ id: qId, left: l })
      if (Math.ceil(l) < last && l <= 5 && l > 0) sfx.play('tick')
      last = Math.ceil(l)
    }
    tick()
    const every = setInterval(tick, 200)
    return () => clearInterval(every)
  }, [stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  // The host reveals when time is up, or a breath after everyone here has locked in.
  React.useEffect(() => {
    if (!host || stage.phase !== 'question' || !(timeUp || allIn)) return
    const t = setTimeout(reveal, timeUp ? 0 : 1200)
    return () => clearTimeout(t)
  }, [host, stage.phase, timeUp, allIn, room.revision]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sounds for each step. On the big screen, a pop per guess landing on the line, then the drop.
  React.useEffect(() => {
    if (stage.phase === 'question') sfx.play('go')
    if (stage.phase === 'final') sfx.play('fanfare')
    if (stage.phase !== 'reveal' || (mine && !host)) return
    const landed = players.flatMap((p) => {
      const g = guessOf(p.id)
      return g === undefined ? [] : [game.along(q, g)]
    }).sort((a, b) => a - b)
    const timers = landed.map((x, i) => setTimeout(() => sfx.play('pop', x), (0.5 + i * 0.22 + 0.3) * 1000))
    timers.push(setTimeout(() => sfx.play('drop'), (0.5 + landed.length * 0.22 + 0.5) * 1000))
    return () => timers.forEach(clearTimeout)
  }, [stage.phase, qId]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key.toLowerCase() === 'm') toggleSound()
      else if ((e.key === 'Enter' || e.key === ' ') && host && !lostHost) {
        e.preventDefault()
        go()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const joinBox = canAct && !removed && (
    <div className="ce-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.yourName} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="ce-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  // Practicing, the visitor is the big screen and a player at once: their guess goes in under the line.
  const practicePad = () =>
    myGuess !== undefined || timeUp ? (
      <span className="ce-status">{myGuess !== undefined ? w.youGuessed({ guess: fmt(myGuess), unit: q.unit }) : w.timeUp}</span>
    ) : (
      <div className="ce-pad" key={qId}>
        <output className="ce-pad-value" htmlFor="ce-slider" aria-live="polite">{fmt(value)}<small>{q.unit}</small></output>
        <input id="ce-slider" className="ce-slider" type="range" min={q.min} max={q.max} step={q.step} value={value} onChange={(e) => setValue(Number(e.target.value))} aria-label={w.yourGuess} aria-valuetext={`${fmt(value)} ${q.unit}`} />
        <button className="ce-btn" onClick={lockIn} disabled={!canGuess}>{w.lockIn}</button>
      </div>
    )

  // In the lobby, anyone can play alone against bots instead, and come back to the room after. During a
  // game against bots, the start is one press away: back to the lobby, with the points cleared.
  const toStart = () => void practice.apply({ type: 'set', key: 'stage', value: game.lobby(stage.game + 1) })
  const botsButton =
    practicing && stage.phase !== 'lobby' && stage.phase !== 'final' ? (
      <button className="ce-btn ghost" onClick={toStart}>{w.backToStart}</button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="ce-btn ghost" onClick={() => setChosePractice(false)}>{w.backToRoom}</button>
    ) : (
      <button className="ce-btn ghost" onClick={() => setChosePractice(true)}>{w.playBots}</button>
    )

  const nextLabel = { lobby: w.start, question: w.revealNow, reveal: w.scoreboard, board: stage.question + 1 < quiz.questions.length ? w.nextQuestion : w.finalResults, final: w.playAgain }[stage.phase]
  const actions = lostHost ? (
    <>
      <span className="ce-status bad">{w.lostHost}</span>
      {typeof K.requestRole === 'function' && <button className="ce-btn" onClick={() => K.requestRole('editor')}>{w.iAmHost}</button>}
    </>
  ) : host ? (
    <>
      {practicing && stage.phase === 'question' && mine && practicePad()}
      {!practicing && stage.phase === 'lobby' && (
        <div className="ce-field small">
          <input value={linkDraft} placeholder={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveLink()} aria-label={w.pasteLink} />
          <button className="ce-btn ghost" onClick={saveLink}>{st.link && !linkDraft.trim() ? w.clear : w.show}</button>
        </div>
      )}
      {botsButton}
      {error && <span className="ce-status bad">{error}</span>}
      <button className={`ce-btn${stage.phase === 'question' ? ' ghost' : ''}`} onClick={go} disabled={stage.phase === 'lobby' && players.length === 0}>
        {nextLabel} <Arrow />
      </button>
    </>
  ) : stage.phase === 'lobby' ? (
    <>
      {!mine && (removed ? <p className="ce-status">{w.removed}</p> : joinBox)}
      <p className="ce-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && <button className="ce-btn" onClick={claim}>{hostHere ? w.takeOver : w.runGame} <Arrow /></button>}
      {canUnlockHost && <button className="ce-btn ghost" onClick={() => K.requestRole('editor')}>{w.iAmHost}</button>}
      {botsButton}
      {error && <span className="ce-status bad">{error}</span>}
    </>
  ) : (
    <>
      {canAct && !mine && !removed && <>{w.joinFirst}{joinBox}</>}
      <span className="ce-status">{canAct ? w.hostMovesOn : w.watching}</span>
    </>
  )

  /* ---------- The phone ---------- */

  const phoneView = () => {
    if (!mine) return null
    const gained = stage.gained?.[mine.id]
    const ranks = game.ranking(players, stage.points ?? {})
    const place = ranks.findIndex((p) => p.id === mine.id) + 1
    if (stage.phase === 'lobby')
      return (
        <section className="ce-phone-card">
          <Avatar player={mine} size={72} />
          <h1>{w.youreIn}</h1>
          <p>{w.seeYourName}</p>
          {joinBox}
        </section>
      )
    if (stage.phase === 'question') {
      if (myGuess !== undefined || timeUp)
        return (
          <section className="ce-phone-card">
            <span className="ce-kicker">{myGuess !== undefined ? w.lockedTitle : w.timeUp}</span>
            {myGuess !== undefined && <b className="ce-big">{fmt(myGuess)}<small>{q.unit}</small></b>}
            <p>{w.watchScreen}</p>
          </section>
        )
      return (
        <section className="ce-phone-play" key={qId}>
          <div className="ce-phone-top">
            <TimerRing left={left} limit={limit} />
            <h2>{q.q}</h2>
          </div>
          <output className="ce-big" htmlFor="ce-slider" aria-live="polite">{fmt(value)}<small>{q.unit}</small></output>
          <input id="ce-slider" className="ce-slider" type="range" min={q.min} max={q.max} step={q.step} value={value} onChange={(e) => setValue(Number(e.target.value))} aria-label={w.yourGuess} aria-valuetext={`${fmt(value)} ${q.unit}`} />
          <div className="ce-ends" aria-hidden="true"><span>{fmt(q.min)}</span><span>{fmt(q.max)}</span></div>
          <div className="ce-tune">
            <button className="ce-step-btn" onClick={() => setValue(value - q.step)} disabled={value <= q.min} aria-label={w.less({ step: fmt(q.step) })}>−</button>
            <input
              className="ce-typed"
              inputMode="decimal"
              value={text}
              aria-label={w.typeIt({ unit: q.unit })}
              onChange={(e) => setDraft({ id: qId, value, text: e.target.value })}
              onBlur={() => setValue(Number(text.replace(/[^\d.-]/g, '')))}
              onKeyDown={(e) => e.key === 'Enter' && setValue(Number(text.replace(/[^\d.-]/g, '')))}
            />
            <button className="ce-step-btn" onClick={() => setValue(value + q.step)} disabled={value >= q.max} aria-label={w.more({ step: fmt(q.step) })}>+</button>
          </div>
          <button className="ce-btn big" onClick={lockIn} disabled={!canGuess}>{w.lockIn}</button>
        </section>
      )
    }
    if (stage.phase === 'reveal') {
      const closest = !!stage.crowd?.closest.includes(mine.id)
      return (
        <section className={`ce-phone-card${closest ? ' good' : ''}`}>
          <span className="ce-kicker">{w.answerIs} {fmt(q.answer)} {q.unit}</span>
          <h1>{gained === undefined ? w.noGuessTitle : closest ? w.youClosest : gained >= (quiz.points ?? 1000) ? w.spotOn : gained > 0 ? w.notBad : w.wayOff}</h1>
          {gained !== undefined && <b className="ce-big">+{fmt(gained)}</b>}
          {myGuess !== undefined && <p>{w.youGuessed({ guess: fmt(myGuess), unit: q.unit })}</p>}
        </section>
      )
    }
    return (
      <section className="ce-phone-card">
        <Avatar player={mine} size={60} />
        <h1>{w.yourPlace({ place, total: ranks.length })}</h1>
        <b className="ce-big">{fmt(stage.points?.[mine.id] ?? 0)}</b>
        {stage.phase === 'final' && <p>{place === 1 ? w.youWon : place <= 3 ? w.onPodium : w.wellPlayed}</p>}
      </section>
    )
  }

  const phone = !!mine && !host
  return (
    <div className="ce-root">
      <style>{CSS}</style>
      <div className="ce-wrap">
        <div className={`ce-stage${phone ? ' phone' : ''}`}>
          <button className={`ce-sound${muted ? '' : ' on'}`} onClick={toggleSound} aria-pressed={!muted} title={`${muted ? w.unmute : w.mute} (M)`}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
              {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
            </svg>
            <span>{muted ? w.unmute : w.mute}</span>
          </button>
          {removed && !host ? (
            <section className="ce-phone-card"><h1>{w.removed}</h1></section>
          ) : phone ? (
            <>
              <header className="ce-top">
                <span className="ce-me-chip"><Avatar player={mine} size={26} />{mine.name} · {fmt(stage.points?.[mine.id] ?? 0)}</span>
                {stage.phase !== 'lobby' && <span className="ce-count">{w.questionOf({ n: stage.question + 1, total: quiz.questions.length })}</span>}
              </header>
              {phoneView()}
            </>
          ) : (
            <HostScreen quiz={quiz} words={w} state={st} locale={locale} me={me} secondsLeft={left} actions={actions} onRemove={host && !practicing ? kick : undefined} practice={practicing} />
          )}
        </div>
        <p className="ce-note"><b>{w.howTitle}</b> {w.howBody}</p>
        {!onWeb() && <p className="ce-note"><b>{w.changeTitle}</b> {w.changeBody} <code>close-enough/data/questions.json</code>.</p>}
      </div>
    </div>
  )
}
