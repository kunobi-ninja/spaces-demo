import * as React from 'react'
import { LOCKS, type LockId } from './math.ts'
import { clock, viewersAt } from './round.ts'
import { SPOT_LOCK } from './Studio'
import { TeamTag } from './Bits'
import { Icon } from './Icons'
import type { Palette } from './palette'
import type { LiveData, TeamView, Words } from './types'

/*
 * The team's bar, pinned at the top while playing: the team, its clock (a wrong try by anyone on the team
 * flashes "−10 s" here, on this team's screens only), the viewers waiting, the six locks and the door, the
 * hint button and the sound. A hint is the team's: it asks before spending one.
 */

export const LOCK_SPOT = Object.fromEntries(Object.entries(SPOT_LOCK).map(([spot, lock]) => [lock, spot])) as Record<LockId, string>
const FLASH_MS = 2600

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  view: TeamView
  limit: number
  penalty: number
  paused: boolean
  /** The lock where I stand, if any. */
  lockAt: LockId | 'puerta' | null
  canPlay: boolean
  /** True once the hint is in the room. */
  onHint: (lock: LockId | 'puerta') => Promise<boolean>
  muted: boolean
  onSound: () => void
}

/** "−10 s" for a moment whenever the team's wrong tries go up in this round. */
function usePenaltyFlash(n: number, misses: number) {
  const last = React.useRef({ n, misses })
  const [flash, setFlash] = React.useState<{ key: number; at: number } | null>(null)
  React.useEffect(() => {
    const before = last.current
    last.current = { n, misses }
    if (before.n === n && misses > before.misses) setFlash({ key: misses, at: Date.now() })
  }, [n, misses])
  React.useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), FLASH_MS)
    return () => clearTimeout(t)
  }, [flash])
  return flash
}

export function Hud({ data, w, p, locale, view, limit, penalty, paused, lockAt, canPlay, onHint, muted, onSound }: Props) {
  const flash = usePenaltyFlash(view.n, view.misses)
  const [asking, setAsking] = React.useState(false)
  const used = limit - view.left
  const viewers = viewersAt(used, limit, data.viewersStart, data.viewersGoal)
  const open = LOCKS.filter((l) => view.solved[l]).length
  const lockName = (lock: LockId | 'puerta') => data.spots[lock === 'puerta' ? 'puerta' : LOCK_SPOT[lock]]?.name ?? lock
  const solvedHere = lockAt && lockAt !== 'puerta' ? !!view.solved[lockAt] : !!view.done
  const hasHint = !!lockAt && view.hints.some((h) => h.lock === lockAt)
  // With none left the button still opens, to say so: a greyed button with no reason reads as broken.
  const hintReason = view.hintsLeft <= 0 ? w.hintNone : !lockAt ? w.hintGoTo : solvedHere ? w.hintSolved : hasHint ? w.hintShown : ''
  const canAsk = canPlay && !hintReason
  // The hint could not be saved: the popup comes back saying so, to try again.
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    setAsking(false)
    setFailed(false)
  }, [lockAt])

  return (
    <div className="nl-hud" role="region" aria-label={w.hudLabel}>
      <TeamTag team={view.team} data={data} p={p} />
      <div className={`nl-timer${view.left < 60 && !paused ? ' low' : ''}${paused ? ' paused' : ''}`} role="timer" aria-label={w.timeLeft}>
        <Icon name={paused ? 'pause' : 'clock'} size={18} />
        <b>{clock(view.left)}</b>
        {flash && (
          <span key={flash.key} className="nl-penalty" aria-live="assertive">
            {w.penalty({ penalty })}
          </span>
        )}
      </div>
      <span className="nl-chip nl-viewers">
        <i className="nl-eye" aria-hidden />
        {w.waiting({ count: viewers, n: viewers.toLocaleString(locale) })}
      </span>
      <ol className="nl-progress" aria-label={w.progress({ count: open, total: LOCKS.length })}>
        {LOCKS.map((l) => (
          <li key={l} className={view.solved[l] ? 'on' : ''} title={`${lockName(l)}: ${view.solved[l] ? w.statusOpen : w.statusShut}`}>
            <Icon name={view.solved[l] ? 'check' : 'lock'} size={14} />
          </li>
        ))}
        <li className={`door${view.done ? ' on' : ''}`} title={lockName('puerta')}>
          <Icon name="door" size={14} />
        </li>
      </ol>
      <div className="nl-hintbox">
        <button
          className={`nl-btn ghost small nl-hintbtn${view.hintsLeft <= 0 ? ' empty' : ''}`}
          aria-label={w.hint}
          onClick={() => {
            setAsking(!asking)
            setFailed(false)
          }}
          disabled={!canPlay}
          aria-expanded={asking}
          title={hintReason || w.hintFor({ spot: lockAt ? lockName(lockAt) : '' })}
        >
          <Icon name="bulb" size={17} />
          <span className="nl-hintword">{w.hint}</span>
          <span className="nl-badge">{view.hintsLeft}</span>
        </button>
        {asking && (
          <div className="nl-pop" role="dialog" aria-label={w.hint}>
            {canAsk && lockAt ? (
              <>
                {failed && <p className="nl-hintfail" role="alert">{w.hintFailed}</p>}
                <p>{w.hintAsk({ left: view.hintsLeft, spot: lockName(lockAt) })}</p>
                <div className="nl-row">
                  <button
                    className="nl-btn small"
                    onClick={() => {
                      setAsking(false)
                      setFailed(false)
                      void onHint(lockAt).then((ok) => {
                        if (ok) return
                        setFailed(true)
                        setAsking(true)
                      })
                    }}
                  >
                    {w.hintYes}
                  </button>
                  <button className="nl-btn ghost small" onClick={() => setAsking(false)}>
                    {w.hintNo}
                  </button>
                </div>
              </>
            ) : (
              <p>{hintReason}</p>
            )}
          </div>
        )}
      </div>
      <button className="nl-icon-btn" onClick={onSound} aria-pressed={!muted} title={muted ? w.unmute : w.mute} aria-label={muted ? w.unmute : w.mute}>
        <Icon name={muted ? 'mute' : 'sound'} size={18} />
      </button>
    </div>
  )
}
