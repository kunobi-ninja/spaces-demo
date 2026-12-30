import * as React from 'react'
import * as c from './classroom.ts'
import { roundRules } from './round.ts'
import { useSimClass } from './useSimClass'
import { Organizer, forgetSimView } from './Organizer'
import { FAST } from './sim.ts'
import type { Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The teacher's screen over a simulated class: the same Organizer, fed by the room kept in this page
 * (useSimClass), with the strip that says so, the speed and the way out. `students` are the real ones who
 * came into the real room meanwhile, so the teacher knows the class is waiting.
 */

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  students: number
  onExit: () => void
}

/** Re-renders on the simulated clock (the room's changes stop while paused). */
function useTick(ms: number) {
  const [, setTick] = React.useState(0)
  React.useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), ms)
    return () => clearInterval(t)
  }, [ms])
}

export function SimClass({ data, w, p, locale, students, onExit }: Props) {
  // A simulated class always starts at its setup, and leaves nothing behind for the next one.
  React.useState(forgetSimView)
  React.useEffect(() => forgetSimView, [])
  const sim = useSimClass(data)
  // The clock shows seconds: once a second at normal speed, 4 times a second (every 2.5 s of class) at x10.
  useTick(sim.speed === FAST ? 250 : 1000)
  const { room } = sim
  const st = room.state
  const stage = c.stageIn(st)
  const played = c.playedWith(stage, c.configIn(st))
  const { limit, maxHints, penalty } = roundRules(data, played)
  const present = React.useMemo(() => room.participants.map((x) => x.id), [room.participants])
  // New lists only when the room changes, not on every tick of the clock.
  const players = React.useMemo(() => c.playersIn(st, present).filter((x) => x.id !== sim.me), [st, present, sim.me])
  const everyone = React.useMemo(() => c.playersIn(st).filter((x) => x.id !== sim.me), [st, sim.me])
  return (
    <Organizer
      data={data}
      w={w}
      p={p}
      locale={locale}
      room={room}
      st={st}
      stage={stage}
      players={players}
      everyone={everyone}
      moves={c.movesIn(st)}
      present={present}
      me={sim.me}
      roomNow={sim.now}
      now={sim.now()}
      limit={limit}
      penalty={penalty}
      maxHints={maxHints}
      sim={{ speed: sim.speed, onSpeed: sim.setSpeed, onExit, students }}
    />
  )
}
