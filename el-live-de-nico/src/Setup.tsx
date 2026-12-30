import * as React from 'react'
import type { Config, Player, Proposal, Stage } from './classroom.ts'
import { LEVELS } from './math.ts'
import { defaultTeamCount, minTeams as fewestTeams } from './round.ts'
import { lobbyChoices } from './teacher.ts'
import { Portrait } from './Character'
import { Dialog, TeamTag, Title } from './Bits'
import { Icon } from './Icons'
import { teamColor, type Palette } from './palette'
import type { LiveData, Words } from './types'


/*
 * The teacher before a round (also before "Nueva partida"): who is in, in which team, and how the round is
 * played. Made to be projected while the class joins: names and teams only. A student moves by tapping their
 * name and then the new team (or dragging it, with a mouse). "Empezar" starts at once when the teams are fine;
 * otherwise it shows the teams `proposeTeams` would make, in plain words, with "Repartir y empezar" and
 * "Ajustar a mano": one tap always gets the class going. With nobody in yet it offers a simulated class.
 */

const MINUTES = { min: 5, max: 60, step: 5 }

interface Props {
  data: LiveData
  w: Words
  p: Palette
  players: Player[]
  stage: Stage | null
  moves: Record<string, string>
  config: Config
  proposal: Proposal
  busy: boolean
  onConfig: (patch: Partial<Config>) => void
  onMove: (id: string, team: string) => void
  onStart: () => void
  /** While nobody is in: try the whole round with a simulated class. */
  onSimulate?: () => void
  /** Over a simulated class: its 4 teams are set, so no suggestion for a real class. */
  sim?: boolean
}

function Stepper({ label, value, min, max, step = 1, w, onChange, unit }: { label: string; value: number; min: number; max: number; step?: number; w: Words; onChange: (v: number) => void; unit?: string }) {
  return (
    <div className="nl-stepper" role="group" aria-label={label}>
      <button className="nl-icon-btn" onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min} aria-label={`${w.less}: ${label}`}>
        −
      </button>
      <output aria-live="polite">
        <b>{value}</b>
        {unit && <small>{unit}</small>}
      </output>
      <button className="nl-icon-btn" onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max} aria-label={`${w.more}: ${label}`}>
        +
      </button>
    </div>
  )
}

export function Setup({ data, w, p, players, stage, moves, config, proposal, busy, onConfig, onMove, onStart, onSimulate, sim }: Props) {
  const [picked, setPicked] = React.useState<string | null>(null)
  const [proposing, setProposing] = React.useState(false)
  const [adjusting, setAdjusting] = React.useState(false)
  const last = stage?.phase === 'end' ? stage : null
  const choices = lobbyChoices(players, moves, last)
  // A class of 6 or more plays as a race: at least two teams (a stored 1 from a smaller class counts as 2).
  const minTeams = fewestTeams(players.length)
  const teamCount = Math.max(minTeams, config.teamCount)
  const offered = data.teams.slice(0, teamCount)
  const loose = choices.filter((pl) => !offered.some((t) => t.id === pl.team))
  const suggested = defaultTeamCount(players.length, data.teams.length)
  const pickedName = players.find((pl) => pl.id === picked)?.name
  React.useEffect(() => {
    if (picked && !players.some((pl) => pl.id === picked)) setPicked(null)
  }, [players, picked])

  const needsAdjust = proposal.moved.length > 0 || proposal.reason !== null
  const start = () => {
    if (!players.length || busy) return
    if (needsAdjust) setProposing(true)
    else onStart()
  }
  const moveTo = (team: string) => {
    if (!picked) return
    onMove(picked, team)
    setPicked(null)
  }
  const nameOf = (id: string) => players.find((pl) => pl.id === id)?.name ?? w.someone
  const teamName = (id: string) => data.teams.find((t) => t.id === id)?.name ?? id

  const chip = (pl: Player) => (
    <li key={pl.id}>
      <button
        className={`nl-kid${picked === pl.id ? ' on' : ''}`}
        aria-pressed={picked === pl.id}
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', pl.id)}
        onClick={() => setPicked(picked === pl.id ? null : pl.id)}
      >
        <Portrait kind={pl.ch} p={p} size={26} />
        <b>{pl.name}</b>
        {moves[pl.id] && moves[pl.id] !== players.find((x) => x.id === pl.id)?.team && <small>{w.movedMark}</small>}
      </button>
    </li>
  )

  return (
    <div className="nl-setup">
      <section className="nl-card nl-setup-main">
        <div className="nl-setup-head">
          <div>
            <Title text={data.title} />
            <p className="nl-tagline">{w.setupTitle}</p>
          </div>
          <p className="nl-bigcount" aria-live="polite">
            <b>{players.length}</b>
            <span>{w.studentsHere({ count: players.length })}</span>
          </p>
        </div>
        <p className="nl-note">{players.length ? w.setupBody : w.noStudents}</p>
        {!players.length && onSimulate && (
          <div className="nl-simoffer">
            <button className="nl-btn nl-simtry" onClick={onSimulate}>
              <Icon name="play" size={18} />
              {w.simTry}
            </button>
            <p className="nl-small">{w.simTryNote}</p>
          </div>
        )}
        {(adjusting || picked) && (
          <p className={`nl-movetip${picked ? ' on' : ''}`} role="status">
            <Icon name="user" size={16} />
            {picked ? w.movePick({ name: pickedName ?? '' }) : w.moveTip}
            {picked && (
              <button className="nl-btn ghost small" onClick={() => setPicked(null)}>
                {w.moveCancel}
              </button>
            )}
          </p>
        )}
        <div className="nl-teamboard">
          {offered.map((t) => {
            const list = choices.filter((pl) => pl.team === t.id)
            const mine = picked && choices.find((pl) => pl.id === picked)?.team === t.id
            return (
              <section
                key={t.id}
                className="nl-teamcol"
                style={{ '--nl-team': teamColor(p, t.color) } as React.CSSProperties}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const id = e.dataTransfer.getData('text/plain')
                  if (id) onMove(id, t.id)
                }}
                aria-label={t.name}
              >
                <header>
                  <TeamTag team={t} data={data} p={p} />
                  <span className={`nl-size${list.length && (list.length < 3 || list.length > 6) ? ' off' : ''}`}>{list.length}</span>
                </header>
                <ul>{list.length ? list.map(chip) : <li className="nl-empty">{w.emptyTeam}</li>}</ul>
                {picked && !mine && (
                  <button className="nl-btn small nl-movehere" onClick={() => moveTo(t.id)}>
                    {w.moveHere}
                  </button>
                )}
              </section>
            )
          })}
          {loose.length > 0 && (
            <section className="nl-teamcol loose" aria-label={w.noTeamCol}>
              <header>
                <b className="nl-noteam">{w.noTeamCol}</b>
                <span className="nl-size off">{loose.length}</span>
              </header>
              <ul>{loose.map(chip)}</ul>
            </section>
          )}
        </div>
      </section>

      <aside className="nl-card nl-settings" aria-label={w.settingsTitle}>
        <h3>{w.settingsTitle}</h3>
        <div className="nl-setting">
          <span>{w.levelLabel}</span>
          <div className="nl-levels" role="radiogroup" aria-label={w.levelLabel}>
            {LEVELS.map((l) => (
              <button key={l} role="radio" aria-checked={config.level === l} className={config.level === l ? 'on' : ''} onClick={() => onConfig({ level: l })} disabled={busy}>
                <b>{w.levels[l]}</b>
                <small>{w.levelHelp[l]}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="nl-setting row">
          <span>{w.minutesLabel}</span>
          <Stepper label={w.minutesLabel} value={config.minutes} min={MINUTES.min} max={MINUTES.max} step={MINUTES.step} w={w} onChange={(minutes) => onConfig({ minutes })} unit="min" />
        </div>
        <div className="nl-setting row">
          <span>{w.teamsLabel}</span>
          <Stepper label={w.teamsLabel} value={teamCount} min={minTeams} max={data.teams.length} w={w} onChange={(teamCount) => onConfig({ teamCount })} />
        </div>
        {players.length > 0 && !sim && <p className="nl-small">{w.teamsHelp({ count: players.length, n: suggested })}</p>}
        <button className="nl-btn big nl-start" onClick={start} disabled={!players.length || busy}>
          <Icon name="play" size={20} />
          {w.start}
        </button>
        <p className="nl-small">{players.length ? w.startHint : w.startNeedsStudents}</p>
      </aside>

      {proposing && (
        <Dialog label={w.proposalTitle} className="nl-proposal" onClose={() => setProposing(false)}>
          <h2>{w.proposalTitle}</h2>
          {proposal.reason && (
            <p>{w.proposalReason[proposal.reason]({ students: players.length, asked: teamCount, count: proposal.teamCount })}</p>
          )}
          {proposal.moved.length > 0 && (
            <>
              <p>{w.proposalMoves({ count: proposal.moved.length })}</p>
              <ul className="nl-moves">
                {proposal.moved.map((m) => (
                  <li key={m.id}>
                    <Icon name="user" size={15} />
                    {(m.from ? w.proposalMove : w.proposalJoin)({ name: nameOf(m.id), team: teamName(m.to) })}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="nl-row">
            <button
              className="nl-btn nl-deal"
              autoFocus
              disabled={busy}
              onClick={() => {
                setProposing(false)
                onStart()
              }}
            >
              <Icon name="play" size={18} />
              {w.proposalStart}
            </button>
            <button
              className="nl-btn ghost nl-adjust"
              onClick={() => {
                setProposing(false)
                setAdjusting(true)
              }}
            >
              {w.proposalAdjust}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
