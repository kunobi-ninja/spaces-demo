import * as React from 'react'
import { MAX_NAME, type Config, type Player, type Stage } from './classroom.ts'
import { lobbyTeamCount } from './round.ts'
import { CHARACTERS, Portrait } from './Character'
import { TeamTag, Title } from './Bits'
import { Icon } from './Icons'
import { Studio, START, type StudioPlayer } from './Studio'
import type { Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The waiting room: a student writes their first name, picks one of the eight characters and a team, and
 * waits for the teacher to start. Nothing is written until "Entrar"; after that each pick is one write (the last of a quick burst). The
 * teams on offer are the organizer's count (`config.teamCount`), or one per five students until they say.
 */

const JOIN_RETRY_MS = 4000

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  status: string
  reconnecting: boolean
  canAct: boolean
  mine: Player | undefined
  selfName: string | undefined
  players: Player[]
  stage: Stage | null
  config: Config | null
  moves: Record<string, string>
  myTeam: string | null
  practicing: boolean
  /** The room refused this window because it has no place left: no practice, the teacher has to know. */
  full?: boolean
  onJoin: (name: string, ch: number, team: string | null) => void
  onPick: (patch: Partial<Player>) => void
  /** This student's last change: on its way again, or refused by the room. */
  saving?: 'ok' | 'retrying' | 'failed'
  onPractice: () => void
  /** On a web link: unlock the organizer role (its password dialog). Absent where that cannot be asked. */
  onTeacher?: () => void
}

export function Lobby(props: Props) {
  const { data, w, p, locale, mine, players, stage, config, moves, myTeam, canAct, practicing } = props
  const [draft, setDraft] = React.useState<string | null>(null)
  const [ch, setCh] = React.useState<number | null>(null)
  const [team, setTeam] = React.useState<string | null>(null)

  const teamOfLobby = (pl: Player) => moves[pl.id] ?? pl.team
  // The count the teacher's setup shows (a stored 1 from a smaller class is 2 once there are 6 or more); with
  // nothing set, the default: one team under six students, as the proposal makes.
  const count = lobbyTeamCount(players.length, config?.teamCount, data.teams.length)
  const offered = data.teams.slice(0, Math.max(1, count))
  const name = draft ?? mine?.name ?? props.selfName ?? ''
  const myCh = mine ? mine.ch : (ch ?? 0)
  const pickedTeam = mine ? myTeam : team
  const shownTeam = offered.some((t) => t.id === pickedTeam) ? pickedTeam : null
  const movedTo = mine && moves[mine.id] && moves[mine.id] !== mine.team ? data.teams.find((t) => t.id === moves[mine.id]) : undefined
  const crew = players.filter((pl) => teamOfLobby(pl) === shownTeam && shownTeam)

  // One join until the room answers: Enter held down, or tapped twice, writes it once (again after a while if it got lost).
  const [joinedAt, setJoinedAt] = React.useState(0)
  const joining = !mine && Date.now() - joinedAt < JOIN_RETRY_MS
  React.useEffect(() => {
    if (!joinedAt || mine) return
    const t = setTimeout(() => setJoinedAt(0), JOIN_RETRY_MS)
    return () => clearTimeout(t)
  }, [joinedAt, mine])
  const join = () => {
    if (joining || !name.trim()) return
    setJoinedAt(Date.now())
    props.onJoin(name, myCh, shownTeam)
  }
  const pickCh = (i: number) => (mine ? props.onPick({ ch: i }) : setCh(i))
  const pickTeam = (id: string) => (mine ? props.onPick({ team: id }) : setTeam(id))
  const rename = () => {
    if (!mine || !draft?.trim() || draft.trim() === mine.name) return setDraft(null)
    props.onJoin(name, myCh, mine?.team ?? shownTeam)
    setDraft(null)
  }

  const inRound = !!stage && stage.phase !== 'lobby'
  let waiting: React.ReactNode
  if (props.full) waiting = w.roomFull
  else if (props.status !== 'open') waiting = props.status === 'opening' ? w.connecting : w.offlineNote
  else if (practicing) waiting = w.practiceNote
  else if (inRound && stage!.phase !== 'end' && mine) waiting = w.joiningTeam
  else if (inRound && stage!.phase === 'end') waiting = w.nextRound
  else waiting = w.waitingTeacher

  const studioPlayers: StudioPlayer[] = crew.map((pl, i) => ({ id: pl.id, name: pl.id === mine?.id ? w.you : pl.name, ch: pl.ch, spot: START, slot: i, of: crew.length, me: pl.id === mine?.id, hop: START }))
  const names: Record<string, string> = { scene: w.scene }
  for (const [id, spot] of Object.entries(data.spots)) names[id] = spot.name

  return (
    <div className="nl-wrap">
      <header className="nl-head">
        <div className="nl-badges">
          <span className="nl-live">{w.raceChip}</span>
          <span className="nl-chip">
            <i className="nl-eye" aria-hidden />
            {w.waiting({ count: data.viewersStart, n: data.viewersStart.toLocaleString(locale) })}
          </span>
          {practicing && <span className="nl-chip">{w.practiceChip}</span>}
          {props.reconnecting && <span className="nl-chip">{w.reconnecting}</span>}
        </div>
        <div>
          <Title text={data.title} />
          <p className="nl-tagline">{data.tagline}</p>
        </div>
        <p className="nl-story">{data.story}</p>
      </header>

      <div className="nl-lobby">
        <section className="nl-card nl-join" aria-label={w.joinTitle}>
          <label className="nl-step">
            <span>{w.yourName}</span>
            <span className="nl-field">
              <input
                value={name}
                maxLength={MAX_NAME}
                placeholder={w.namePlaceholder}
                autoComplete="given-name"
                enterKeyHint="go"
                disabled={!canAct}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (mine ? rename() : join())}
                // Leaving the field keeps a new name: tapping a character next must not lose it.
                onBlur={() => mine && rename()}
              />
              {mine && draft !== null && draft.trim() && draft.trim() !== mine.name && (
                <button className="nl-btn small" onClick={rename}>
                  {w.saveName}
                </button>
              )}
            </span>
          </label>

          <div className="nl-step">
            <span>{w.pickCharacter}</span>
            <div className="nl-chars" role="radiogroup" aria-label={w.pickCharacter}>
              {data.characters.slice(0, CHARACTERS).map((c, i) => {
                const mate = crew.some((pl) => pl.id !== mine?.id && pl.ch === i)
                return (
                  <button key={c.id} role="radio" aria-checked={myCh === i} className={myCh === i ? 'on' : ''} disabled={!canAct} onClick={() => pickCh(i)}>
                    <Portrait kind={i} p={p} size={40} />
                    <b>{c.name}</b>
                    <small>{mate ? w.inYourTeam : c.tag}</small>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="nl-step">
            <span>{w.pickTeam}</span>
            <div className="nl-teams" role="radiogroup" aria-label={w.pickTeam}>
              {offered.map((t) => {
                const n = players.filter((pl) => teamOfLobby(pl) === t.id).length
                const on = shownTeam === t.id
                return (
                  <button key={t.id} role="radio" aria-checked={on} className={on ? 'on' : ''} disabled={!canAct} onClick={() => pickTeam(t.id)}>
                    <TeamTag team={t} data={data} p={p} />
                    <span className="nl-members">{on ? <Icon name="check" size={16} /> : null}{w.members({ count: n })}</span>
                  </button>
                )
              })}
            </div>
            {movedTo && <p className="nl-small">{w.movedBy({ team: movedTo.name })}</p>}
          </div>

          {!mine && (
            <button className="nl-btn big" onClick={join} disabled={!canAct || !name.trim() || joining}>
              {w.join}
            </button>
          )}
          {mine && props.saving === 'failed' && <p className="nl-small nl-fail" role="alert">{w.saveFailed}</p>}
          {mine && props.saving === 'retrying' && <p className="nl-small">{w.saveRetrying}</p>}
          {mine && props.saving !== 'failed' && props.saving !== 'retrying' && <p className="nl-small nl-ok"><Icon name="check" size={16} /> {w.joined({ name: mine.name })}</p>}
        </section>

        <section className="nl-card nl-wait" aria-live="polite">
          <p className="nl-waiting">
            {props.full ? <Icon name="lock" size={18} /> : <span className="nl-dots" aria-hidden><i /><i /><i /></span>}
            {waiting}
          </p>
          {config && !practicing && <p className="nl-small">{w.teacherSet({ level: w.levels[config.level], minutes: config.minutes })}</p>}
          {practicing && (
            <button className="nl-btn big" onClick={props.onPractice} disabled={!mine}>
              {w.practiceStart}
            </button>
          )}
          <div className="nl-stagebox small">
            <Studio p={p} players={studioPlayers} pings={[]} mySpot={START} open={new Set()} solved={new Set()} live={false} sign={data.sign} names={names} onSpot={() => {}} pingMode={false} />
          </div>
          <ul className="nl-roster">
            {offered.map((t) => {
              const list = players.filter((pl) => teamOfLobby(pl) === t.id)
              return (
                <li key={t.id}>
                  <TeamTag team={t} data={data} p={p} small />
                  <span>{list.length ? list.map((pl) => pl.name).join(', ') : w.nobodyYet}</span>
                </li>
              )
            })}
            {players.some((pl) => !offered.some((t) => t.id === teamOfLobby(pl))) && (
              <li>
                <b className="nl-noteam">{w.noTeam}</b>
                <span>
                  {players
                    .filter((pl) => !offered.some((t) => t.id === teamOfLobby(pl)))
                    .map((pl) => pl.name)
                    .join(', ')}
                </span>
              </li>
            )}
          </ul>
        </section>
      </div>
      <p className="nl-note">
        <b>{w.howTitle}</b> {w.howBody({ penalty: data.penaltySeconds, hints: data.hints })}
      </p>
      {props.onTeacher && (
        <p className="nl-note nl-teacherlink">
          <button className="nl-linkbtn" onClick={props.onTeacher}>
            {w.teacherLink}
          </button>
        </p>
      )}
    </div>
  )
}
