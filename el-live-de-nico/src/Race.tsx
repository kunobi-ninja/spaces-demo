import * as React from 'react'
import { elapsedPlay, missesOf, standings, type Done, type Hint, type Player, type Solved, type Stage } from './classroom.ts'
import { LOCKS, type LockId } from './math.ts'
import { clock, teamTimeLeft, viewersAt } from './round.ts'
import { teamWatch } from './teacher.ts'
import { SPOT_LOCK } from './Studio'
import { LOCK_SPOT } from './Hud'
import { StreamChat } from './StreamChat'
import { TeamTag } from './Bits'
import { Icon, type IconName } from './Icons'
import { teamColor, type Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The race, made for the projector: one column per team with its six locks (open, someone of the team at
 * it, shut: each with its own icon), the door, its time left and its place. No student's name appears here,
 * so nobody's errors are ever on the wall. The viewers waiting and the stream's chat keep the show going;
 * the chat's "live" lines (which say the door's word) only come once the round is over.
 */

export const SPOT_OF: Record<string, LockId | 'puerta'> = { ...SPOT_LOCK, puerta: 'puerta' }

export interface Valid {
  solved: Solved
  hints: Record<string, (Hint & { k: number })[]>
  done: Record<string, Done>
}

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  stage: Stage
  everyone: Player[]
  present: string[] | null
  valid: Valid
  now: number
  limit: number
  penalty: number
}

type LockState = 'open' | 'trying' | 'shut'
const STATE_ICON: Record<LockState, IconName> = { open: 'check', trying: 'pencil', shut: 'lock' }

export function Race({ data, w, p, locale, stage, everyone, present, valid, now, limit, penalty }: Props) {
  const ended = stage.phase === 'end'
  const paused = stage.phase === 'paused'
  const counting = stage.phase === 'play' && now < stage.startedAt
  const count = counting ? Math.max(1, Math.ceil((stage.startedAt - now) / 1000)) : 0
  const order = data.teams.filter((t) => Object.hasOwn(stage.teams, t.id))
  const race = standings(stage, valid.solved, valid.done)
  const place = Object.fromEntries(race.map((r) => [r.team, r.position]))
  const spotOf = (lock: LockId | 'puerta') => data.spots[lock === 'puerta' ? 'puerta' : LOCK_SPOT[lock]]
  const spotName = (lock: LockId | 'puerta') => spotOf(lock)?.name ?? lock
  // Both labels are in the page; the card's width picks one (styles-org.ts), so no name is ever cut.
  const spotLabel = (lock: LockId | 'puerta') => (
    <>
      <span className="full">{spotName(lock)}</span>
      <span className="short" aria-hidden>
        {spotOf(lock)?.short ?? spotName(lock)}
      </span>
    </>
  )
  // Up to 4 teams in one row; 5 to 8 in two rows of up to 4, so each card keeps a readable width.
  const cols = order.length <= 4 ? order.length : Math.ceil(order.length / 2)

  const viewers = viewersAt(elapsedPlay(stage, now), limit, data.viewersStart, data.viewersGoal)
  const lefts = Object.fromEntries(order.map((t) => [t.id, teamTimeLeft(stage, t.id, everyone, now, limit, penalty)]))
  const moments = {
    solved: order.reduce((n, t) => n + Object.keys(valid.solved[t.id] ?? {}).length, 0),
    misses: order.reduce((n, t) => n + missesOf(t.id, everyone, stage), 0),
    hints: order.reduce((n, t) => n + (valid.hints[t.id]?.length ?? 0), 0),
    low: order.some((t) => !valid.done[t.id] && lefts[t.id] < 60),
    live: ended && Object.keys(valid.done).length > 0,
  }

  return (
    <div className={`nl-racewrap${paused ? ' paused' : ''}`}>
      <div className="nl-racehead">
        {/* The stream's own state only once the round ends: before that a team already out would contradict it. */}
        {ended && <span className={`nl-live${moments.live ? ' on' : ''}`}>{moments.live ? data.sign : w.raceChip}</span>}
        <span className="nl-chip nl-viewers">
          <i className="nl-eye" aria-hidden />
          {w.waiting({ count: viewers, n: viewers.toLocaleString(locale) })}
        </span>
        <ul className="nl-legend" aria-hidden>
          {(['open', 'trying', 'shut'] as LockState[]).map((s) => (
            <li key={s} className={s}>
              <Icon name={STATE_ICON[s]} size={14} />
              {w[`legend${s === 'open' ? 'Open' : s === 'trying' ? 'Trying' : 'Shut'}`]}
            </li>
          ))}
        </ul>
      </div>

      {paused && (
        <p className="nl-banner" role="status">
          <Icon name="pause" size={20} />
          {w.pausedBanner}
        </p>
      )}

      {ended && (
        <section className="nl-card nl-podium" aria-label={w.raceOver}>
          <h2>{w.raceOver}</h2>
          <ol>
            {race.map((r) => {
              const t = data.teams.find((x) => x.id === r.team)
              if (!t) return null
              return (
                <li key={r.team} className={r.position === 1 && r.doneSec !== null ? 'first' : ''}>
                  <b className="nl-place">{w.placeShort({ place: r.position })}</b>
                  <TeamTag team={t} data={data} p={p} />
                  <span className="nl-raceinfo">
                    <Icon name={r.doneSec !== null ? 'door' : 'lock'} size={16} />
                    {r.doneSec !== null ? clock(r.doneSec) : w.teamLocks({ count: r.open, total: LOCKS.length })}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <div className="nl-raceboard">
        <div className={`nl-columns${order.length > 4 ? ' rows-2' : ''}`} style={{ '--nl-cols': cols } as React.CSSProperties}>
          {order.map((t) => {
            const solved = valid.solved[t.id] ?? {}
            const done = valid.done[t.id]
            const left = lefts[t.id]
            const at = teamWatch(stage, t.id, everyone, solved, present, SPOT_OF).at
            const open = LOCKS.filter((l) => solved[l]).length
            const state = (l: LockId): LockState => (solved[l] ? 'open' : at[l] && !ended ? 'trying' : 'shut')
            const doorWord = done ? w.teamOut : open === LOCKS.length ? w.doorReadyRace : w.doorShut
            return (
              <section key={t.id} className={`nl-teamrace${done ? ' out' : ''}${!done && left <= 0 ? ' timeup' : ''}`} style={{ '--nl-team': teamColor(p, t.color) } as React.CSSProperties} aria-label={t.name}>
                <header>
                  <b className="nl-pos">
                    <span className="nl-sr">{w.endPlace} </span>
                    {w.placeShort({ place: place[t.id] })}
                  </b>
                  <TeamTag team={t} data={data} p={p} />
                </header>
                <div className="nl-teamtime">
                  {done ? (
                    <>
                      <span className="nl-live on">{w.teamOut}</span>
                      <small>{w.teamOutIn({ time: clock(done.sec) })}</small>
                    </>
                  ) : left <= 0 ? (
                    <b className="nl-timeup">{w.teamTimeUp}</b>
                  ) : (
                    <>
                      <b className={left < 60 && !paused ? 'low' : ''}>
                        <Icon name={paused ? 'pause' : 'clock'} size={18} />
                        {clock(left)}
                      </b>
                      <small>{w.teamLocks({ count: open, total: LOCKS.length })}</small>
                    </>
                  )}
                </div>
                <div className="nl-meter" aria-hidden>
                  <i style={{ width: `${(open / LOCKS.length) * 100}%` }} />
                </div>
                <ol className="nl-locklist">
                  {LOCKS.map((l) => (
                    <li key={l} className={state(l)}>
                      <Icon name={STATE_ICON[state(l)]} size={16} title={w[`legend${state(l) === 'open' ? 'Open' : state(l) === 'trying' ? 'Trying' : 'Shut'}`]} />
                      <span className="nl-lockname">{spotLabel(l)}</span>
                    </li>
                  ))}
                  <li className={`door ${done ? 'open' : open === LOCKS.length ? 'trying' : 'shut'}`}>
                    <Icon name="door" size={16} />
                    <span className="nl-lockname">{doorWord}</span>
                  </li>
                </ol>
                <footer>{w.teamSize({ count: stage.teams[t.id]?.length ?? 0 })}</footer>
              </section>
            )
          })}
        </div>
        <StreamChat data={data} w={w} p={p} moments={moments} running={(stage.phase === 'play' && !counting) || moments.live} />
      </div>

      {count > 0 && (
        <div className="nl-overlay" role="alert">
          <b className="nl-count" key={count}>
            {count}
          </b>
          <p>{w.getReady}</p>
        </div>
      )}
    </div>
  )
}
