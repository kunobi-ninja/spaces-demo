import * as React from 'react'
import * as kunobi from 'kunobi'
import { createSfx } from './sound'
import { CSS } from './styles'
import * as game from './game'
import type { Deck, Stage } from './game'
import { Arrow, Avatar, Check, HostScreen, PromptCard, letter, names } from './HostScreen'
import type { Words } from './HostScreen'

/*
 * A bluffing game for a room full of friends. The host's window is the big screen; everyone else
 * plays on their phone. The game lives in a room (`make-believe-room`): only the host moves it on
 * and keeps the points; each player writes only their own name, fake and pick, each tagged with the
 * round it is for. The host fixes the shuffled answers when voting starts and the picks at the reveal,
 * so a late change never counts.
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

export function MakeBelieve({ deck, words: w }: { deck: Deck; words: Words }) {
  const room = useRoom(game.ROOM)
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, any>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage: Stage = live && st.stage ? st.stage : game.lobby()
  const host = !!me && st.emcee === me
  const players = game.playersIn(st)
  const banned: string[] = Array.isArray(st.banned) ? st.banned : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const round = game.current(deck, stage)
  const myFake = me ? game.entryFor(st, stage, 'fake', me) : undefined
  const myPick = me ? game.entryFor(st, stage, 'pick', me) : undefined

  const [muted, setMuted] = React.useState(true)
  const [name, setName] = React.useState('')
  const [draft, setDraft] = React.useState('')
  const [fakeError, setFakeError] = React.useState('')
  const [linkDraft, setLinkDraft] = React.useState('')
  const busy = React.useRef(false)
  const claimed = React.useRef('')
  const sfx = React.useMemo(() => createSfx(), [])
  React.useEffect(() => () => sfx.dispose(), [sfx])

  // Whoever may host says so: the Space owner in Kunobi, or on a web link a visitor who unlocked
  // the `editor` role. Nobody takes the game from a host who is still here.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.emcee && (!here || here.has(st.emcee))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const [error, setError] = React.useState('')
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    setError('')
    room.apply({ type: 'set', key: 'emcee', value: me }).then(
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
        (r) => r.status !== 'applied' && r.status !== 'duplicate' && setError(r.status === 'denied' ? w.lostHost : w.moveFailed({ reason: r.status })),
        (e) => setError(w.moveFailed({ reason: String(e?.message ?? e) })),
      )
      .finally(() => (busy.current = false))
  }
  const go = () => {
    sfx.unlock()
    if (stage.phase === 'write') return move({ ...stage, phase: 'vote', options: game.gather(deck, stage, players, (id) => game.entryFor(st, stage, 'fake', id)?.text) })
    if (stage.phase === 'vote') return move(game.revealed(deck, stage, players, (id) => game.entryFor(st, stage, 'pick', id)?.option))
    move(game.next(deck, stage, players))
  }
  const join = () => {
    if (!canAct || !me || removed) return
    const chosen = game.clean(name || mine?.name || selfName)
    if (!chosen) return
    sfx.unlock()
    sfx.play('join')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: st[`player.${me}`]?.joined ?? Date.now() } })
    setName('')
  }
  const sendFake = () => {
    if (!me || !mine || myFake || stage.phase !== 'write') return
    const text = game.clean(draft, game.MAX_FAKE)
    const why = game.checkFake(text, round.answer)
    setFakeError(why === 'truth' ? w.tooTrue : why === 'empty' ? w.fakeEmpty : '')
    if (why) return
    sfx.unlock()
    sfx.play('lock')
    void room.apply?.({ type: 'set', key: `fake.${me}`, value: { round: game.tag(stage), text } })
    setDraft('')
  }
  const pick = (option: string) => {
    if (!me || !mine || myPick || stage.phase !== 'vote') return
    sfx.unlock()
    sfx.play('lock')
    void room.apply?.({ type: 'set', key: `pick.${me}`, value: { round: game.tag(stage), option } })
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

  // A chime for each step: on the big screen, whether the answer shown is a fake or the truth.
  const order = stage.phase === 'reveal' ? game.revealOrder(stage, players) : []
  const shown = order[stage.step ?? 0]
  React.useEffect(() => {
    if (stage.phase === 'write') sfx.play('start')
    if (stage.phase === 'reveal' && shown) sfx.play(shown.truth ? 'truth' : 'fooled')
    if (stage.phase === 'final') sfx.play('fanfare')
  }, [stage.phase, stage.round, stage.step, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => setFakeError(''), [stage.phase, stage.round])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key.toLowerCase() === 'm') return toggleSound()
      if ((e.key === 'Enter' || e.key === ' ') && host && !lostHost && (stage.phase !== 'lobby' || players.length > 0)) {
        e.preventDefault()
        go()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const joinBox = canAct && !removed && (
    <div className="mb-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.namePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="mb-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  const label = { lobby: w.start, write: w.showAnswers, vote: w.reveal, reveal: w.nextReveal, board: w.nextRound, final: w.playAgain }[stage.phase]
  const lastReveal = stage.phase === 'reveal' && (stage.step ?? 0) >= order.length - 1
  const lastRound = stage.round + 1 >= deck.rounds.length
  const controls = lostHost ? (
    <>
      <span className="mb-status bad">{w.lostHost}</span>
      {typeof K.requestRole === 'function' && <button className="mb-btn" onClick={() => K.requestRole('editor')}>{w.iAmHost}</button>}
    </>
  ) : host ? (
    <>
      {error && <span className="mb-status bad">{error}</span>}
      <button className="mb-btn big" onClick={go} disabled={stage.phase === 'lobby' && players.length === 0}>
        {lastReveal ? w.scoreboard : stage.phase === 'board' && lastRound ? w.finalResults : label} <Arrow />
      </button>
    </>
  ) : undefined

  const lobbyExtra = host ? undefined : (
    <div className="mb-go">
      {!mine && (removed ? <p className="mb-status">{w.removed}</p> : joinBox)}
      <p className="mb-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && <button className="mb-btn ghost" onClick={claim}>{hostHere ? w.takeOver : w.runGame}</button>}
      {canUnlockHost && <button className="mb-btn ghost" onClick={() => K.requestRole('editor')}>{w.iAmHost}</button>}
      {error && <p className="mb-status bad">{error}</p>}
    </div>
  )

  const linkEditor = host && (
    <div className="mb-field small">
      <input value={linkDraft} placeholder={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveLink()} aria-label={w.pasteLink} />
      <button className="mb-btn ghost" onClick={saveLink}>{typeof st.link === 'string' && st.link && !linkDraft.trim() ? w.clear : w.show}</button>
    </div>
  )

  /* ---------- The phone ---------- */

  const phoneView = () => {
    if (!mine) return null
    const points = stage.points ?? {}
    if (stage.phase === 'lobby')
      return (
        <section className="mb-phone-card">
          <Avatar p={mine} size={64} />
          <h1>{w.youreIn}</h1>
          <p>{w.seeYourName}</p>
          {joinBox}
        </section>
      )
    if (stage.phase === 'write')
      return (
        <section className="mb-phone">
          <PromptCard deck={deck} stage={stage} words={w} small />
          {myFake ? (
            <div className="mb-phone-card">
              <Check />
              <h1>{w.fakeIn}</h1>
              <p className="mb-quote">“{myFake.text}”</p>
              <p>{w.waitOthers}</p>
            </div>
          ) : (
            <>
              <label className="mb-label" htmlFor="mb-fake">{w.writeYourFake}</label>
              <textarea id="mb-fake" className="mb-textarea" rows={3} maxLength={game.MAX_FAKE} value={draft} placeholder={w.fakePlaceholder} onChange={(e) => setDraft(e.target.value)} aria-invalid={!!fakeError} aria-describedby="mb-fake-error" />
              <p id="mb-fake-error" className="mb-status bad" role="alert">{fakeError}</p>
              <button className="mb-btn big" onClick={sendFake} disabled={!draft.trim()}>{w.sendFake} <Arrow /></button>
            </>
          )}
        </section>
      )
    if (stage.phase === 'vote')
      return (
        <section className="mb-phone">
          <PromptCard deck={deck} stage={stage} words={w} small />
          <p className="mb-label">{myPick ? w.pickIn : w.pickTruth}</p>
          <div className="mb-choices">
            {(stage.options ?? []).map((o, i) => {
              const own = !game.canPick(o, mine.id)
              const chosen = myPick?.option === o.id
              return (
                <button key={o.id} className={`mb-choice${chosen ? ' chosen' : ''}`} disabled={own || !!myPick} aria-pressed={chosen} onClick={() => pick(o.id)}>
                  <b className="mb-letter">{letter(i)}</b>
                  <span>{game.optionText(deck, stage, o)}</span>
                  {own && <em>{w.yours}</em>}
                  {chosen && <em><Check /> {w.yourPick}</em>}
                </button>
              )
            })}
          </div>
        </section>
      )
    if (stage.phase === 'reveal') {
      if (!lastReveal) return <section className="mb-phone-card"><h1>{w.eyesUp}</h1><p>{w.revealing}</p></section>
      const picked = stage.options?.find((o) => o.id === stage.picks?.[mine.id])
      const fooled = (stage.options ?? []).filter((o) => o.by.includes(mine.id)).flatMap((o) => game.pickers(stage, players, o.id))
      return (
        <section className={`mb-phone-card result ${picked?.truth ? 'good' : 'bad'}`}>
          <h1>{picked?.truth ? w.youFound : picked ? w.youFell({ names: names(players.filter((p) => picked.by.includes(p.id))) }) : w.noPick}</h1>
          <p>{fooled.length ? w.youFooled({ count: fooled.length }) : w.fooledNobody}</p>
          <b className="mb-big">+{stage.gained?.[mine.id] ?? 0}</b>
        </section>
      )
    }
    const ranks = game.ranking(players, points)
    const place = ranks.findIndex((p) => p.id === mine.id) + 1
    return (
      <section className="mb-phone-card">
        <Avatar p={mine} size={56} />
        <h1>{w.yourPlace({ place, total: ranks.length })}</h1>
        <b className="mb-big">{points[mine.id] ?? 0}</b>
        <p>{stage.phase === 'final' ? (place === 1 ? w.youWon : w.wellPlayed) : w.hostMovesOn}</p>
      </section>
    )
  }

  const phone = !!mine && !host
  return (
    <div className="mb-root">
      <style>{CSS}</style>
      <div className="mb-wrap">
        <div className={`mb-stage${phone ? ' phone' : ''}`}>
          <header className="mb-top">
            <span className="mb-chip brand">{deck.title}</span>
            <div className="mb-top-right">
              {mine && (
                <span className="mb-chip">
                  <Avatar p={mine} size={20} />
                  <span>{mine.name} · {stage.points?.[mine.id] ?? 0}</span>
                </span>
              )}
              {stage.phase !== 'lobby' && stage.phase !== 'final' && <span className="mb-count">{w.roundOf({ n: stage.round + 1, total: deck.rounds.length })}</span>}
              <button className={`mb-icon${muted ? '' : ' on'}`} onClick={toggleSound} aria-pressed={!muted} title={`${muted ? w.unmute : w.mute} (M)`}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
                  {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
                </svg>
                <span className="mb-label-sm">{muted ? w.unmute : w.mute}</span>
              </button>
            </div>
          </header>
          {removed && !host ? (
            <section className="mb-phone-card"><h1>{w.removed}</h1></section>
          ) : phone ? (
            phoneView()
          ) : (
            <HostScreen
              state={st}
              deck={deck}
              words={w}
              me={me}
              controls={controls}
              lobbyExtra={lobbyExtra}
              linkEditor={linkEditor || undefined}
              onKick={host ? kick : undefined}
            />
          )}
        </div>
        <div className="mb-notes">
          <p className="mb-note"><b>{w.howTitle}</b> {w.howBody}</p>
          <p className="mb-note"><b>{w.changeTitle}</b> {w.changeBody} <code>{w.dataFile}</code>.</p>
        </div>
      </div>
    </div>
  )
}
