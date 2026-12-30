import * as React from 'react'
import { standings, type Done, type Solved, type Stage } from './classroom.ts'
import { LOCKS } from './math.ts'
import { clock, recognitions, type Recognition } from './round.ts'
import { Studio, START } from './Studio'
import { LOCK_SPOT } from './Hud'
import { StreamChat } from './StreamChat'
import { Portrait } from './Character'
import { SimBar, TeamTag } from './Bits'
import { Icon } from './Icons'
import { Talk, placePlayers, useBubbles } from './Play'
import type { Palette } from './palette'
import type { LiveData, TeamView, Words } from './types'

/*
 * The end of the round for a team: out on time (the sign lights up, their place in the race) or out of time,
 * and what each person did well. Never anyone's errors: this screen may end up on the projector.
 */

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  view: TeamView
  me: string
  stage: Stage
  limit: number
  done: Record<string, Done>
  solved: Solved
  muted: boolean
  onSound: () => void
  onEmote: (e: string) => void
  /** Practice with bots: play another round. */
  onAgain?: () => void
  /** Practice with bot teammates: the strip says so. */
  practicing?: boolean
}

function recText(rec: Recognition, data: LiveData, w: Words): string {
  const spot = (lock: string) => data.spots[lock === 'puerta' ? 'puerta' : LOCK_SPOT[lock as keyof typeof LOCK_SPOT]]?.name ?? lock
  switch (rec.kind) {
    case 'door':
      return w.recDoor
    case 'opened':
      return rec.locks.length === 1 ? w.recOpened({ spot: spot(rec.locks[0]) }) : w.recOpenedMany({ count: rec.locks.length })
    case 'first':
      return w.recFirst
    case 'hint':
      return w.recHint
    case 'data':
      return w.recData({ spot: spot(rec.locks[0]) })
    case 'tried':
      return w.recTried
    default:
      return w.recCrew
  }
}

export function End({ data, w, p, view, me, stage, limit, done, solved, muted, onSound, onEmote, onAgain, practicing }: Props) {
  const out = !!view.done
  const race = standings(stage, solved, done)
  const mine = race.find((r) => r.team === view.team.id)
  const open = LOCKS.filter((l) => view.solved[l]).length
  const recs = recognitions({ n: view.n, members: view.roster.map((pl) => pl.id), players: view.roster, solved: view.solved, done: view.done, hints: view.hints, holders: view.holders })
  const time = clock(out ? view.done!.sec : limit)
  // A class of one team (or practice) has nobody else to wait for.
  const over = stage.phase === 'end' || race.length === 1
  const bubble = useBubbles(view.roster, data.phrases)
  const here = view.roster.filter((pl) => view.present.includes(pl.id) || pl.id === me)
  const studioPlayers = placePlayers(here, me, w.you, () => START, bubble)
  const names: Record<string, string> = { scene: w.scene }
  for (const [id, spot] of Object.entries(data.spots)) names[id] = spot.name
  const teamName = (id: string) => data.teams.find((t) => t.id === id)

  return (
    <div className="nl-wrap nl-ending">
      {practicing && <SimBar className="practice" text={w.practiceBanner} />}
      <div className="nl-endbar">
        <TeamTag team={view.team} data={data} p={p} />
        <span className={`nl-live${out ? ' on' : ''}`}>{out ? data.sign : w.raceChip}</span>
        <button className="nl-icon-btn" onClick={onSound} aria-pressed={!muted} title={muted ? w.unmute : w.mute} aria-label={muted ? w.unmute : w.mute}>
          <Icon name={muted ? 'mute' : 'sound'} size={18} />
        </button>
      </div>

      <section className={`nl-end ${out ? 'won' : 'lost'}`} aria-live="polite">
        <span className="nl-kicker">{out ? w.endLive : view.left <= 0 ? w.endTimeUp : w.endOverKicker}</span>
        <h2>{out ? data.brag.replace(/\{\{\s*time\s*\}\}/g, time) : view.left <= 0 ? w.endTimeUpTitle : w.endOverTitle}</h2>
        <div className="nl-endstats">
          {out && mine && (
            <span>
              <small>{w.endPlace}</small>
              <b>{w.placeShort({ place: mine.position })}</b>
              <small>{w.ofTeams({ count: race.length })}</small>
            </span>
          )}
          {out && (
            <span>
              <small>{w.endTime}</small>
              <b>{time}</b>
            </span>
          )}
          <span>
            <small>{w.endLocks}</small>
            <b>
              {open}/{LOCKS.length}
            </b>
          </span>
          <span>
            <small>{w.endHints}</small>
            <b>{view.hints.length}</b>
          </span>
        </div>
        {onAgain && (
          <button className="nl-btn big" onClick={onAgain}>
            {w.again}
          </button>
        )}
      </section>

      <div className="nl-endgrid">
        <div className="nl-stagebox">
          <Studio p={p} players={studioPlayers} pings={[]} mySpot={START} open={new Set()} solved={new Set(LOCKS.filter((l) => view.solved[l]).map((l) => LOCK_SPOT[l]))} live={out} sign={data.sign} names={names} onSpot={() => {}} pingMode={false} />
          {out && <StreamChat data={data} w={w} p={p} moments={{ solved: open, misses: 0, hints: 0, low: false, live: true }} running />}
        </div>
        <section className="nl-card nl-crewend">
          <h3>{w.crewTitle}</h3>
          <ul>
            {view.roster.map((pl) => (
              <li key={pl.id}>
                <Portrait kind={pl.ch} p={p} size={40} />
                <span>
                  <b>{pl.id === me ? w.you : pl.name}</b>
                  <small>
                    <Icon name="star" size={13} />
                    {recText(recs[pl.id] ?? { kind: 'crew' }, data, w)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="nl-card nl-race">
        <h3>{over ? w.raceFinal : w.waitOthers}</h3>
        <ol>
          {race.map((r) => {
            const t = teamName(r.team)
            if (!t) return null
            return (
              <li key={r.team} className={r.team === view.team.id ? 'me' : ''}>
                <b className="nl-place">{w.placeShort({ place: r.position })}</b>
                <TeamTag team={t} data={data} p={p} small />
                <span className="nl-raceinfo">
                  {r.doneSec !== null ? (
                    <>
                      <Icon name="door" size={14} />
                      {clock(r.doneSec)}
                    </>
                  ) : (
                    <>
                      <Icon name="lock" size={14} />
                      {w.locksOpen({ count: r.open, total: LOCKS.length })}
                    </>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      </section>
      <Talk data={data} w={w} onEmote={onEmote} />
    </div>
  )
}
