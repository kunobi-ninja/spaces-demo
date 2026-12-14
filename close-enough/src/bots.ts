// The bots someone plays against when there is no room to share (see lib/practice-room.ts).
import { gauss } from '../../lib/practice-room'
import type { Bot } from '../../lib/practice-room'
import { snap } from './game'
import type { Question } from './game'

/** Each bot misses by its own spread, as a ratio: Ada is sharp, Leo fair, Mia wild. */
export const BOTS: (Bot & { spread: number })[] = [
  { id: 'bot-ada', name: 'Ada', spread: 0.18 },
  { id: 'bot-leo', name: 'Leo', spread: 0.4 },
  { id: 'bot-mia', name: 'Mia', spread: 0.75 },
]

/** A bot's guess: the answer, off by a ratio drawn around its spread, snapped to the question's range and step. */
export const botGuess = (q: Question, spread: number, random: () => number = Math.random) =>
  snap(q, q.answer * Math.exp(gauss(random) * spread))
