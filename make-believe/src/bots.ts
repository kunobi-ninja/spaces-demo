// The bots someone plays against when there is no room to share, or they choose to (see lib/practice-room.ts).
import type { Bot } from '../../lib/practice-room'
import { canPick, shuffle, tag } from './game'
import type { Option, Round, Stage } from './game'

/** How often each bot spots the truth: Ada is sharp, Leo fair, Mia falls for almost anything. */
export const BOTS: (Bot & { sense: number })[] = [
  { id: 'bot-ada', name: 'Ada', sense: 0.7 },
  { id: 'bot-leo', name: 'Leo', sense: 0.45 },
  { id: 'bot-mia', name: 'Mia', sense: 0.25 },
]

/**
 * The fake the bot in seat `seat` writes: one of the round's `fakes`, dealt in a new order each game so
 * a replay does not repeat who wrote what, and a different one for each bot while there are enough.
 */
export const botFake = (round: Round, stage: Stage, seat: number) => {
  const fakes = round.fakes ?? []
  return fakes.length ? shuffle(fakes, `${tag(stage)}.${round.id}`)[seat % fakes.length] : undefined
}

/** A bot's pick: the truth as often as its sense says, otherwise any other answer that is not its own. */
export const botPick = (options: Option[], id: string, sense: number, random: () => number = Math.random) => {
  const open = options.filter((o) => canPick(o, id))
  const truth = open.find((o) => o.truth)
  const fakes = open.filter((o) => !o.truth)
  if (truth && (random() < sense || !fakes.length)) return truth.id
  return fakes[Math.floor(random() * fakes.length)]?.id
}

/** Seconds a bot takes to write a fake ending: as long as a person typing one would. */
export const writingTime = (random: () => number = Math.random) => 8 + random() * 10

/** Seconds a bot takes to read the answers and pick one. */
export const pickingTime = (random: () => number = Math.random) => 3 + random() * 6
