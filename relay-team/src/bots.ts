// The bots someone plays with and against alone (see lib/practice-room.ts). The visitor's teammates are
// bots, and so is every other team. A bot looks at its own hand: when it holds the match it says so and
// taps it; when it does not, it says that too, so the visitor learns whether the card is in their hand.
// That stands in for the talking a real team does before anyone taps.
import * as React from 'react'
import type { Bot } from '../../lib/practice-room'
import * as game from './game'
import type { DeckSet, Player, Run, Stage, Tap } from './game'

/** `pace`: seconds a bot needs to spot the match; `slip`: how often it taps a wrong card anyway. */
export type RelayBot = Bot & { pace: number; slip: number }

export const BOTS: RelayBot[] = [
  { id: 'bot-ada', name: 'Ada', pace: 1.6, slip: 0.03 },
  { id: 'bot-leo', name: 'Leo', pace: 2.4, slip: 0.06 },
  { id: 'bot-mia', name: 'Mia', pace: 2, slip: 0.05 },
  { id: 'bot-sam', name: 'Sam', pace: 2.6, slip: 0.08 },
  { id: 'bot-zoe', name: 'Zoe', pace: 2.1, slip: 0.04 },
]

/** Seconds before a bot tells its team whether the match is in its hand: reading the clue and its cards. */
export const talkTime = (random: () => number = Math.random) => 0.8 + random() * 1.2

/** Seconds from saying "I have it" to tapping: its own pace, and now and then a few seconds slower. */
export const tapTime = (bot: RelayBot, random: () => number = Math.random) => bot.pace + random() * 1.2 + (random() < 0.15 ? 2 + random() * 1.5 : 0)

/** What each teammate of the visitor said about the step their team is on: whether they hold the match. */
export type Said = Record<string, 'mine' | 'notMine'>

/**
 * Moves the bots through a race: for every team, the bot that holds the match taps it (rarely a wrong
 * card of its own hand instead), and the visitor's bot teammates say first whether it is theirs.
 * A team whose holder is the visitor waits for them. Each team is timed on its own, so one team's tap
 * never resets another's clock.
 */
export function useRelayBots({ active, stage, set, players, teams, runs, me, tap }: {
  active: boolean
  stage: Stage
  set: DeckSet
  players: Player[]
  teams: Record<string, number>
  runs: Run[]
  me?: string
  /** Sets a team's tap for a step, once. */
  tap: (team: number, step: number, value: Tap) => void
}): Said {
  const timed = React.useRef(new Map<number, { tag: string; timers: ReturnType<typeof setTimeout>[] }>())
  const [said, setSaid] = React.useState<{ tag: string; said: Said }>({ tag: '', said: {} })
  const racing = active && stage.phase === 'race'
  const myTeam = me ? teams[me] : undefined
  const tagOf = (team: number) => `${stage.game}.${team}.${runs[team]?.step}`
  const steps = runs.map((r, team) => (r.done ? `${team}:done` : tagOf(team))).join(',')

  React.useEffect(() => {
    if (!racing) {
      timed.current.forEach((t) => t.timers.forEach(clearTimeout))
      timed.current.clear()
      return
    }
    runs.forEach((run, team) => {
      const tag = tagOf(team)
      const was = timed.current.get(team)
      if (was?.tag === tag && !run.done) return
      was?.timers.forEach(clearTimeout)
      timed.current.delete(team)
      if (run.done) return
      const members = game.membersOf(players, teams, team).map((p) => p.id)
      const hands = game.deal(set, stage, team, run.step, members)
      const right = game.pairAt(set, stage, run.step).id
      const timers: ReturnType<typeof setTimeout>[] = []
      for (const id of members) {
        const bot = BOTS.find((b) => b.id === id)
        if (!bot) continue
        const hand = hands[id] ?? []
        const holds = hand.some((c) => c.id === right)
        const speak = talkTime()
        if (team === myTeam) timers.push(setTimeout(() => setSaid((s) => ({ tag, said: { ...(s.tag === tag ? s.said : {}), [id]: holds ? 'mine' : 'notMine' } })), speak * 1000))
        if (!holds) continue
        const wrong = hand.filter((c) => c.id !== right)
        const card = wrong.length && Math.random() < bot.slip ? wrong[Math.floor(Math.random() * wrong.length)].id : right
        timers.push(setTimeout(() => tap(team, run.step, { card, by: id }), (speak + tapTime(bot)) * 1000))
      }
      timed.current.set(team, { tag, timers })
    })
  }, [racing, steps]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => timed.current.forEach((t) => t.timers.forEach(clearTimeout)), [])

  return myTeam !== undefined && said.tag === tagOf(myTeam) ? said.said : {}
}
