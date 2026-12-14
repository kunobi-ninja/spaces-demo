// The bots someone plays against alone (see lib/practice-room.ts).
import type { Bot } from '../../lib/practice-room'
import type { Question } from './game'

/** How often each bot knows the trivia answer: Ada mostly, Leo half the time, Mia seldom. */
export const BOTS: (Bot & { knows: number })[] = [
  { id: 'bot-ada', name: 'Ada', knows: 0.85 },
  { id: 'bot-leo', name: 'Leo', knows: 0.55 },
  { id: 'bot-mia', name: 'Mia', knows: 0.3 },
]

/** A trivia answer: the right option as often as the bot knows it, else any wrong one. */
export const botOption = (q: Question, knows: number, random: () => number = Math.random) => {
  const count = q.options?.length ?? 0
  const right = q.answer ?? 0
  if (count < 2 || random() < knows) return right
  const wrong = Math.floor(random() * (count - 1))
  return wrong >= right ? wrong + 1 : wrong
}

/**
 * A "who" vote. A family mostly agrees on who fits a question, so every bot leans the same way: towards
 * the name `favourite` picks for this question, as often as it knows the trivia, else any name.
 */
export const botVote = (family: string[], favourite: number, knows: number, random: () => number = Math.random) =>
  family[random() < knows ? favourite % family.length : Math.floor(random() * family.length)]
