// The teammates someone tries the slides with when nobody else is in the room (see lib/practice-room.ts).
import type { Bot } from '../../lib/practice-room'
import * as game from './game'
import type { Answer, Pulse, Slide } from './game'

/** Each teammate leans its own way: `keen` is how strongly they back a favourite over spreading out. */
export const BOTS: (Bot & { keen: number })[] = [
  { id: 'bot-ada', name: 'Ada', keen: 2.5 },
  { id: 'bot-leo', name: 'Leo', keen: 1.2 },
  { id: 'bot-mia', name: 'Mia', keen: 3.5 },
  { id: 'bot-sam', name: 'Sam', keen: 0.6 },
  { id: 'bot-noor', name: 'Noor', keen: 1.8 },
]

/** Option weights for one teammate: a random taste, sharpened by how keen they are. */
const tastes = (n: number, keen: number, random: () => number) => Array.from({ length: n }, () => random() ** keen)

/** An index drawn in proportion to `weights`. */
const pick = (weights: number[], random: () => number) => {
  let r = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < weights.length; i++) if ((r -= weights[i]) < 0) return i
  return weights.length - 1
}

/**
 * A teammate's answer to one slide, inside the slide's own rules: one or two words from the slide's
 * pool (its first words come up most, so the cloud grows a few big words), one poll option, or 100
 * points in the pulse's steps. A word slide without a pool gets no answer.
 */
export function botAnswer(pulse: Pulse, slide: Slide, keen: number, random: () => number = Math.random): Answer | undefined {
  const options = slide.options ?? []
  if (slide.kind === 'words') {
    const pool = (slide.botWords ?? []).map(game.normalize).filter(Boolean)
    if (!pool.length) return undefined
    const count = Math.min(game.maxWords(pulse), random() < 0.4 ? 1 : 2)
    let words: string[] = []
    for (let tries = 0; words.length < count && tries < 20; tries++) words = game.addWord(words, pool[Math.floor(pool.length * random() ** 1.5)], count)
    return words
  }
  if (!options.length) return undefined
  if (slide.kind === 'poll') return options[pick(tastes(options.length, keen, random), random)].id
  // Points: hand out the 100 one step at a time, each to an option drawn by taste.
  const step = Math.max(1, Math.min(game.TOTAL, Math.floor(game.stepOf(pulse))))
  const weights = tastes(options.length, keen, random)
  const split: Record<string, number> = Object.fromEntries(options.map((o) => [o.id, 0]))
  for (let given = 0; given + step <= game.TOTAL; given += step) split[options[pick(weights, random)].id] += step
  // A step that does not divide 100 leaves a few points: they go to the favourite.
  const favourite = options[weights.indexOf(Math.max(...weights))].id
  split[favourite] += game.TOTAL - game.splitTotal(split)
  return split
}
