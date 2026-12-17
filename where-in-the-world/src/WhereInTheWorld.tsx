import * as React from 'react'
import * as kunobi from 'kunobi'
import { CSS } from './styles'
import * as game from './game'
import type { Game, Guess, Stage } from './game'
import { WorldMap } from './WorldMap'
import { Arrow, Avatar, HostScreen, KindBadge, Timer, kmText, tone } from './HostScreen'
import type { HostControls, Words } from './HostScreen'
import { BOTS, botPin, pinTime } from './bots'
import { YOU, usePracticeRoom } from '../../lib/practice-room'
import { onWeb } from '../../lib/web'

/*
 * A geography game for a room full of people: the host's screen (a projector, a shared screen) shows
 * the clue; everyone drops a pin on the world map on their phone and locks it in; the reveal shows every
 * pin, then the real spot, with the distance from each. This file joins the room and runs the host's
 * clock; HostScreen draws the big screen from the room's state alone. Anyone can instead play alone
 * against bots, in a room kept in the page: the only way to play where there is no room to share.
 */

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
const ok = (r: { status: string }) => r.status === 'applied' || r.status === 'duplicate'

export function WhereInTheWorld({ data, words: w, locale }: { data: Game; words: Words; locale?: string }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // Against bots: chosen from the lobby, or the only way to play where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, unknown>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage: Stage = game.stageIn(st)
  const players = game.playersIn(st)
  const banned: string[] = Array.isArray(st.banned) ? (st.banned as string[]) : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const host = !!me && st.quizmaster === me
  const r = game.current(data, stage)
  const limit = game.secondsFor(data)
  const roundId = `${stage.game}.${stage.round}`
  const guesses = game.guessesIn(st, stage, players)
  const myGuess = mine ? guesses[mine.id] : undefined

  const [name, setName] = React.useState('')
  const [linkDraft, setLinkDraft] = React.useState('')
  const [draft, setDraft] = React.useState<{ round: string; at: Guess } | null>(null)
  const [clock, setClock] = React.useState({ id: '', left: limit })
  const [error, setError] = React.useState('')
  const busy = React.useRef(false)
  const claimed = React.useRef('')

  // Who may host claims it: the Space owner in Kunobi, or on a web link whoever unlocked `editor`.
  const roles: string[] | undefined = Array.isArray(st.roles) ? (st.roles as string[]) : undefined
  const hostHere = typeof st.quizmaster === 'string' && (!here || here.has(st.quizmaster))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    setError('')
    room.apply({ type: 'set', key: 'quizmaster', value: me }).then(
      (res) => setError(ok(res) ? '' : w.claimFailed({ reason: res.status })),
      (e) => setError(w.claimFailed({ reason: String(e?.message ?? e) })),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'
  const lostHost = host && !!roles && !roles.includes('editor')

  /** The host moves the game on, only from the state it saw, so two host windows never both move it. */
  const move = (to: Stage) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    setError('')
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then(
        (res) => !ok(res) && res.status !== 'stale' && setError(res.status === 'denied' ? w.lostHost : w.moveFailed({ reason: res.status })),
        (e) => setError(w.moveFailed({ reason: String(e?.message ?? e) })),
      )
      .finally(() => (busy.current = false))
  }
  const reveal = () => move(game.revealed(data, stage, players, guesses))
  const controls: HostControls | undefined =
    host && !lostHost
      ? {
          next: () => move(game.next(data, stage, Date.now())),
          reveal,
          kick: (id) => {
            void room.apply?.({ type: 'set', key: 'banned', value: [...banned.filter((b) => b !== id), id] })
            void room.apply?.({ type: 'delete', key: `player.${id}` })
          },
        }
      : undefined

  const join = () => {
    if (!canAct || !me || removed) return
    const chosen = game.clean(name || mine?.name || selfName)
    if (!chosen) return
    const joined = (st[`player.${me}`] as { joined?: number } | undefined)?.joined ?? Date.now()
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined } })
    setName('')
  }
  const saveLink = () => {
    if (!host) return
    void room.apply?.({ type: 'set', key: 'link', value: linkDraft.trim().slice(0, 200) })
    setLinkDraft('')
  }

  // The round's clock, counted from when the host started the round (see game.elapsedSeconds), so a
  // reload keeps the time already gone. The host's clock is the one that ends it.
  const startedAt = stage.startedAt
  React.useEffect(() => {
    if (stage.phase !== 'round') return
    const firstSeen = Date.now()
    const tick = () => setClock({ id: roundId, left: Math.max(0, limit - game.elapsedSeconds(startedAt, firstSeen, Date.now(), limit)) })
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [stage.phase, roundId, limit, startedAt])
  const left = clock.id === roundId ? clock.left : limit
  const timeUp = stage.phase === 'round' && clock.id === roundId && left <= 0
  const pin = draft?.round === roundId ? draft.at : null
  const canGuess = canAct && !!mine && !removed && stage.phase === 'round' && !myGuess && !timeUp
  const lockIn = () => {
    if (!canGuess || !pin || !me) return
    void room.apply?.({ type: 'set', key: game.guessKey(stage, me), value: pin })
  }

  // The host reveals when time is up, or a moment after everyone here has locked in.
  const playing = here ? players.filter((p) => here.has(p.id)) : players
  const allIn = playing.length > 0 && playing.every((p) => guesses[p.id])
  React.useEffect(() => {
    if (!controls || stage.phase !== 'round' || !(timeUp || allIn)) return
    const t = setTimeout(reveal, timeUp ? 0 : 1200)
    return () => clearTimeout(t)
  }, [host, stage.phase, timeUp, allIn, room.revision]) // eslint-disable-line react-hooks/exhaustive-deps

  // Practice: the visitor hosts and plays; the bots join one after another, then drop a pin each round.
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'lobby') return
    if (!practice.state[`player.${YOU}`]) void practice.apply({ type: 'set', key: `player.${YOU}`, value: { name: w.you, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`player.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `player.${b.id}`, value: { name: b.name, joined: Date.now() } }), 700 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'round') return
    const timers = BOTS.map((b) =>
      setTimeout(() => void practice.apply({ type: 'set', key: game.guessKey(stage, b.id), value: botPin(data, r, b.spread) }), pinTime(limit) * 1000),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase, roundId]) // eslint-disable-line react-hooks/exhaustive-deps

  // In the lobby, anyone can play alone against bots instead, and come back to the room after. During a
  // game against bots, the start is one press away: back to the lobby, with the points cleared.
  const toStart = () => void practice.apply({ type: 'set', key: 'stage', value: game.lobby(stage.game + 1) })
  const botsButton =
    practicing && stage.phase !== 'lobby' && stage.phase !== 'final' ? (
      <button className="ww-btn ghost" onClick={toStart}>{w.backToStart}</button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="ww-btn ghost" onClick={() => setChosePractice(false)}>{w.backToRoom}</button>
    ) : (
      <button className="ww-btn ghost" onClick={() => setChosePractice(true)}>{w.playBots}</button>
    )
  // Practicing, the visitor is the big screen and a player at once: the big map takes their pin.
  const practicePin =
    practicing && host && mine && stage.phase === 'round'
      ? { onPick: canGuess ? (at: Guess) => setDraft({ round: roundId, at }) : undefined, at: myGuess ?? pin, tone: tone(mine.seat), letter: mine.name.slice(0, 1).toUpperCase() }
      : undefined

  const joinBox = canAct && !removed && (
    <div className="ww-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.namePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="ww-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  const hostBits = (
    <div className="ww-host-bits">
      {practicePin && (myGuess || timeUp ? (
        <span className="ww-status">{myGuess ? w.locked : w.timeUp}</span>
      ) : (
        <>
          <span className="ww-status">{pin ? w.adjust : w.tapToPin}</span>
          <button className="ww-btn" onClick={lockIn} disabled={!pin}>{w.lockIn}</button>
        </>
      ))}
      {botsButton}
      {lostHost && typeof K.requestRole === 'function' && (
        <button className="ww-btn ghost" onClick={() => K.requestRole('editor')}>
          {w.iAmHost}
        </button>
      )}
      {error && <span className="ww-status bad">{error}</span>}
    </div>
  )

  const lobbyExtra = host ? null : (
    <div className="ww-lobby-extra">
      {!mine && (removed ? <p className="ww-status">{w.removed}</p> : joinBox)}
      <p className="ww-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && (
        <button className="ww-btn" onClick={claim}>
          {hostHere ? w.takeOver : w.runGame} <Arrow />
        </button>
      )}
      {canUnlockHost && (
        <button className="ww-btn ghost" onClick={() => K.requestRole('editor')}>
          {w.iAmHost}
        </button>
      )}
      {botsButton}
    </div>
  )
  const linkExtra = host && !practicing && (
    <div className="ww-field small">
      <input value={linkDraft} placeholder={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveLink()} aria-label={w.pasteLink} />
      <button className="ww-btn ghost" onClick={saveLink}>{st.link && !linkDraft.trim() ? w.clear : w.show}</button>
    </div>
  )

  /* ---------- The phone ---------- */

  const phoneView = () => {
    if (!mine) return null
    const points = stage.points ?? {}
    if (stage.phase === 'lobby')
      return (
        <section className="ww-card">
          <Avatar name={mine.name} seat={mine.seat} size={64} />
          <h1>{w.youreIn}</h1>
          <p>{w.seeYourName}</p>
          {joinBox}
        </section>
      )
    if (stage.phase === 'round')
      return (
        <section className="ww-phone" key={roundId}>
          <div className="ww-phone-top">
            <KindBadge kind={r.kind} words={w} />
            <Timer left={left} limit={limit} />
          </div>
          <h2 className="ww-phone-clue">{w.whereIs({ clue: r.clue })}</h2>
          {r.hint && <p className="ww-hint">{r.hint}</p>}
          {myGuess ? (
            <div className="ww-card locked">
              <h1>{w.locked}</h1>
              <p>{w.waitOthers}</p>
            </div>
          ) : timeUp ? (
            <div className="ww-card"><h1>{w.timeUp}</h1></div>
          ) : (
            <>
              <div className="ww-map-frame">
                <WorldMap
                  label={w.pickLabel}
                  onPick={(at) => setDraft({ round: roundId, at })}
                  draft={pin}
                  draftTone={tone(mine.seat)}
                  draftLetter={mine.name.slice(0, 1).toUpperCase()}
                  zoomIn={w.zoomIn}
                  zoomOut={w.zoomOut}
                  aspect={1.2}
                  fit={game.startView(data, r)}
                  fallbackWidth={360}
                />
              </div>
              <p className="ww-tip">{pin ? w.adjust : w.tapToPin}</p>
              <button className="ww-btn big wide" onClick={lockIn} disabled={!pin || !canGuess}>
                {w.lockIn}
              </button>
            </>
          )}
        </section>
      )
    if (stage.phase === 'reveal') {
      const km = stage.km?.[mine.id]
      const best = stage.closest === mine.id
      return (
        <section className={`ww-card result${km === undefined ? '' : ' good'}`}>
          <span className="ww-kicker">{r.clue}</span>
          <h1>{km === undefined ? w.noPin : w.off({ km: kmText(w, km, locale) })}</h1>
          {km !== undefined && <b className="ww-big">+{stage.gained?.[mine.id] ?? 0}</b>}
          {best && <span className="ww-tag big">{w.youClosest}</span>}
          <div className="ww-map-frame">
            <WorldMap
              label={w.revealLabel({ clue: r.clue, place: r.place })}
              pins={myGuess ? [{ ...myGuess, id: mine.id, tone: tone(mine.seat), letter: mine.name.slice(0, 1).toUpperCase(), best }] : []}
              truth={r}
              aspect={1.3}
              fit={myGuess ? [r, myGuess] : [r]}
              fallbackWidth={360}
            />
          </div>
          <p>{w.itWas({ place: r.place })}</p>
        </section>
      )
    }
    const ranks = game.ranking(players, points, stage.totalKm)
    const place = ranks.findIndex((p) => p.id === mine.id) + 1
    const ahead = place > 1 ? ranks[place - 2] : undefined
    return (
      <section className="ww-card">
        <Avatar name={mine.name} seat={mine.seat} size={56} />
        <h1>{w.yourPlace({ place, total: ranks.length })}</h1>
        <b className="ww-big">{w.pts({ count: points[mine.id] ?? 0 })}</b>
        <p>
          {stage.phase === 'final'
            ? place <= 3 ? w.onPodium : w.wellPlayed
            : ahead ? w.behind({ points: (points[ahead.id] ?? 0) - (points[mine.id] ?? 0), name: ahead.name }) : w.leading}
        </p>
      </section>
    )
  }

  const phone = !!mine && !host
  return (
    <div className="ww-root">
      <style>{CSS}</style>
      <div className="ww-wrap">
        <div className={`ww-stage${phone ? ' phone' : ''}`}>
          <header className="ww-top">
            <span className="ww-chip brand">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
              </svg>
              <span>{data.title}</span>
            </span>
            {mine && (
              <span className="ww-chip">
                <Avatar name={mine.name} seat={mine.seat} size={20} />
                <span>{mine.name} · {stage.points?.[mine.id] ?? 0}</span>
              </span>
            )}
          </header>
          {removed && !host ? (
            <section className="ww-card"><h1>{w.removed}</h1></section>
          ) : phone ? (
            phoneView()
          ) : (
            <HostScreen
              state={st}
              data={data}
              words={w}
              locale={locale}
              me={me}
              secondsLeft={host && stage.phase === 'round' ? left : undefined}
              host={controls}
              lobbyExtra={lobbyExtra}
              linkExtra={linkExtra}
              status={host ? hostBits : null}
              practice={practicing}
              pick={practicePin}
            />
          )}
        </div>
        <div className="ww-notes">
          <p className="ww-note">
            <b>{w.howTitle}</b> {w.howBody}
          </p>
          {!onWeb() && (
            <p className="ww-note">
              <b>{w.changeTitle}</b> {w.changeBody} <code>{w.dataFile}</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
