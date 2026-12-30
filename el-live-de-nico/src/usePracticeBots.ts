import * as React from 'react'
import * as c from './classroom.ts'
import { COUNTDOWN_MS } from './round.ts'
import { practiceStep } from './sim.ts'
import { START } from './Studio'
import type { Level } from './math.ts'
import type { Session } from './Game'
import type { LiveData } from './types'

/*
 * Practice, where there is no room (`useSession` refused): the student plays in a room kept in the page with
 * bot teammates. `start` seats the bots on the student's team and starts a round; meanwhile the bots walk
 * now and then, mostly to where the student is, and react (sim.ts `practiceStep`, the engine of the simulated
 * class too), so the studio feels alive. They never try an answer: the locks are the student's to open.
 */

const BOT_SPOTS = ['router', 'aro', 'monitor', 'merch', 'celular', 'camara', 'puerta']
const WALK_MS = 5000

interface Input {
  practicing: boolean
  practice: Session & Required<Pick<Session, 'apply'>>
  bots: { id: string; name: string }[]
  data: LiveData
  st: Record<string, unknown>
  me: string | undefined
  mine: c.Player | undefined
  /** Where the student stands: the bots come over. */
  mySpot: string
  level: Level
  minutes: number
  roomNow: () => number
  /** Writes the student's own value (their team). */
  writeMe: (patch: Partial<c.Player>) => void
  /** Called on the tap that starts a round (sounds need one). */
  onStart?: () => void
}

export function usePracticeBots({ practicing, practice, bots, data, st, me, mine, mySpot, level, minutes, roomNow, writeMe, onStart }: Input) {
  const live = React.useRef({ st, practice, mySpot })
  live.current = { st, practice, mySpot }

  React.useEffect(() => {
    if (!practicing) return
    const t = setInterval(() => {
      const { st: s, practice: pr, mySpot: at } = live.current
      const op = practiceStep(s, c.stageIn(s), bots.map((b) => b.id), at, BOT_SPOTS, Math.random, Date.now())
      if (op) void pr.apply(op)
    }, WALK_MS)
    return () => clearInterval(t)
  }, [practicing, bots])

  return () => {
    if (!practicing || !mine || !me) return
    onStart?.()
    const team = mine.team ?? data.teams[0]?.id
    if (!team) return
    const free = Array.from({ length: 8 }, (_, i) => 7 - i).filter((i) => i !== mine.ch)
    bots.forEach((b, i) => {
      void practice.apply({ type: 'set', key: c.playerKey(b.id), value: { name: b.name, ch: free[i] ?? i, team, spot: START, tries: [], joined: roomNow() + i + 1 } })
    })
    writeMe({ team })
    void practice.apply({ type: 'set', key: 'config', value: { level, minutes, teamCount: 1 } })
    const seed = Math.floor(Math.random() * 2 ** 32) >>> 0
    // A round still running (the team got out, or ran out of time) ends first, so the next one can start.
    const stage = c.stageIn(st)
    const prev = stage && (stage.phase === 'play' || stage.phase === 'paused') ? c.endStage(stage, roomNow()) : stage
    const value = c.startStage(prev, { [team]: [me, ...bots.map((b) => b.id)] }, seed, roomNow() + COUNTDOWN_MS, { level, minutes })
    void practice.apply({ type: 'set', key: 'stage', value })
  }
}
