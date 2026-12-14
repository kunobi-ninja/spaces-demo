// The bots someone plays against alone (see lib/practice-room.ts): they place the cards dealt to them.
import type { Bot } from '../../lib/practice-room'
import type { Card, Slot } from './game'

/** Each bot puts a card exactly where it belongs this often: Ada knows the story, Leo half does, Mia guesses. */
export const BOTS: (Bot & { skill: number })[] = [
  { id: 'bot-ada', name: 'Ada', skill: 0.85 },
  { id: 'bot-leo', name: 'Leo', skill: 0.6 },
  { id: 'bot-mia', name: 'Mia', skill: 0.4 },
]

/** Seconds a bot spends reading a card and finding its spot: long enough that a person could too. */
export const placingTime = (random: () => number = Math.random) => 3 + random() * 5

/**
 * The gap (0 = before the first card) a bot drops `card` into, among the cards already in the timeline:
 * after every earlier one when it knows, otherwise one or two places off, so a miss lands near the truth.
 */
export const botGap = (slots: Slot[], card: Card, dates: Map<string, string>, skill: number, random: () => number = Math.random) => {
  const right = slots.filter((s) => (dates.get(s.id) ?? '') < card.date).length
  if (random() < skill) return right
  const miss = (random() < 0.7 ? 1 : 2) * (random() < 0.5 ? -1 : 1)
  // Off the end of the timeline, it misses the other way instead.
  const gap = right + miss >= 0 && right + miss <= slots.length ? right + miss : right - miss
  return Math.max(0, Math.min(slots.length, gap))
}
