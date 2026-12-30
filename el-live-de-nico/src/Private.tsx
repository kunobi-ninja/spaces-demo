import * as React from 'react'
import { grantIn, type Player, type Stage } from './classroom.ts'
import { LOCKS, type LockId } from './math.ts'
import { clock, teamTimeLeft } from './round.ts'
import { teamWatch, type trackDwell } from './teacher.ts'
import { LOCK_SPOT } from './Hud'
import { SPOT_OF, type Valid } from './Race'
import { Portrait } from './Character'
import { TeamTag } from './Bits'
import { Icon } from './Icons'
import { teamColor, type Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The teacher's private view, for the phone or a screen nobody else sees: where each team is stuck, the
 * wrong tries per topic (for the class and per team), who has not tried anything, who left and who joined
 * late. From here the teacher gives a team one more hint or moves a student to another team.
 */

/** Per team, since when it stands at each spot (see `trackDwell`). */
export type Dwell = Record<string, ReturnType<typeof trackDwell>>

interface Props {
  data: LiveData
  w: Words
  p: Palette
  stage: Stage
  everyone: Player[]
  present: string[] | null
  valid: Valid
  st: Record<string, unknown>
  now: number
  limit: number
  penalty: number
  maxHints: number
  dwell: Dwell
  busy: boolean
  onGrant: (team: string) => void
  onMove: (id: string, team: string) => void
}

export function Private({ data, w, p, stage, everyone, present, valid, st, now, limit, penalty, maxHints, dwell, busy, onGrant, onMove }: Props) {
  const running = stage.phase === 'play' || stage.phase === 'paused'
  const order = data.teams.filter((t) => Object.hasOwn(stage.teams, t.id))
  const grant = grantIn(st)
  const spotName = (lock: LockId | 'puerta') => data.spots[lock === 'puerta' ? 'puerta' : LOCK_SPOT[lock]]?.name ?? lock
  const watches = Object.fromEntries(order.map((t) => [t.id, teamWatch(stage, t.id, everyone, valid.solved[t.id] ?? {}, present, SPOT_OF, dwell[t.id], now)]))
  const classFails = LOCKS.map((l) => ({
    lock: l,
    fails: order.reduce((n, t) => n + (watches[t.id].fails[l] ?? 0), 0),
    opened: order.filter((t) => valid.solved[t.id]?.[l]).length,
  }))
  const most = Math.max(1, ...classFails.map((f) => f.fails))

  return (
    <div className="nl-private">
      <p className="nl-privnote">
        <Icon name="eye" size={16} />
        {w.privateNote}
      </p>

      <section className="nl-card nl-classfails" aria-label={w.classFails}>
        <h3>{w.classFails}</h3>
        <ul>
          {classFails.map((f) => (
            <li key={f.lock}>
              <span className="nl-topicname">
                <b>{data.locks[f.lock].topic}</b>
                <small>{w.openedOf({ count: f.opened, of: order.length })}</small>
              </span>
              <span className="nl-hbar" aria-hidden>
                <i style={{ width: `${(f.fails / most) * 100}%` }} />
              </span>
              <b className="nl-num">{f.fails}</b>
            </li>
          ))}
        </ul>
      </section>

      <div className="nl-teamcards">
        {order.map((t) => {
          const watch = watches[t.id]
          const done = valid.done[t.id]
          const left = teamTimeLeft(stage, t.id, everyone, now, limit, penalty)
          const used = valid.hints[t.id]?.length ?? 0
          const total = maxHints + (grant[t.id] ?? 0)
          const open = LOCKS.filter((l) => valid.solved[t.id]?.[l]).length
          const fails = LOCKS.filter((l) => watch.fails[l])
          const find = (id: string) => everyone.find((pl) => pl.id === id)
          const roster = (stage.teams[t.id] ?? []).map(find).filter((pl): pl is Player => !!pl)
          const gone = Object.keys(watch.movedOut).map(find).filter((pl): pl is Player => !!pl)
          const teamName = (id: string) => data.teams.find((o) => o.id === id)?.name ?? id
          return (
            <section key={t.id} className="nl-card nl-teamcard" style={{ '--nl-team': teamColor(p, t.color) } as React.CSSProperties} aria-label={t.name}>
              <header>
                <TeamTag team={t} data={data} p={p} />
                <span className="nl-teamstat">
                  {done ? w.teamOutIn({ time: clock(done.sec) }) : left <= 0 ? w.teamTimeUp : clock(left)} · {w.teamLocks({ count: open, total: LOCKS.length })}
                </span>
              </header>
              <p className={`nl-stuck${watch.stuck && !done ? ' on' : ''}`}>
                <Icon name={done ? 'door' : watch.stuck ? 'lock' : 'check'} size={16} />
                {done ? w.outNote : watch.stuck ? w.stuckOn({ spot: `${spotName(watch.stuck)} (${data.locks[watch.stuck].topic})` }) : w.stuckNone}
              </p>
              {fails.length ? (
                <ul className="nl-failchips">
                  {fails.map((l) => (
                    <li key={l} className={valid.solved[t.id]?.[l] ? 'done' : ''}>
                      {data.locks[l].topic}
                      <b>{watch.fails[l]}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="nl-small">{w.failsNone}</p>
              )}
              <div className="nl-hintrow">
                <span>
                  <Icon name="bulb" size={16} />
                  {w.hintsUsed({ used, total })}
                  {grant[t.id] ? <small> · {w.granted({ count: grant[t.id] })}</small> : null}
                </span>
                <button className="nl-btn small nl-grant" onClick={() => onGrant(t.id)} disabled={!running || !!done || busy} aria-label={w.grantLabel({ team: t.name })}>
                  <Icon name="plus" size={15} />
                  {w.grantHint}
                </button>
              </div>
              <h3>{w.membersTitle}</h3>
              <ul className="nl-members-list">
                {roster.map((pl) => {
                  const from = watch.movedIn[pl.id]
                  const marks = [
                    watch.quiet.includes(pl.id) && w.quietMark,
                    watch.away.includes(pl.id) && w.awayMark,
                    watch.late.includes(pl.id) && w.lateMark,
                    from && w.movedInMark({ team: teamName(from) }),
                  ].filter(Boolean)
                  return (
                    <li key={pl.id} className={watch.quiet.includes(pl.id) ? 'quiet' : watch.away.includes(pl.id) ? 'away' : ''}>
                      <Portrait kind={pl.ch} p={p} size={24} />
                      <b>{pl.name}</b>
                      <small>{w.tries({ count: watch.triesBy[pl.id] ?? 0 })}</small>
                      {marks.map((m) => (
                        <em key={String(m)}>{m}</em>
                      ))}
                      {running && order.length > 1 && (
                        <select
                          aria-label={w.moveTo({ name: pl.name })}
                          value={t.id}
                          disabled={busy}
                          onChange={(e) => e.target.value !== t.id && onMove(pl.id, e.target.value)}
                        >
                          {order.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.id === t.id ? w.moveStay : o.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </li>
                  )
                })}
                {gone.map((pl) => (
                  <li key={pl.id} className="gone">
                    <Portrait kind={pl.ch} p={p} size={24} />
                    <b>{pl.name}</b>
                    <em>{w.movedOutMark({ team: teamName(watch.movedOut[pl.id]) })}</em>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
