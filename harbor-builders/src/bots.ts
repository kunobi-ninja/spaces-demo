// The classmates someone builds the harbor with when nobody else is in the room (see lib/practice-room.ts).
import type { Bot } from '../../lib/practice-room'
import type { Earn, Folded, Gifts, Harbor, Question } from './game'

/**
 * Each classmate picks their own sums (a level id from data/harbor.json; an unknown one falls back to
 * the first level), gets them right with their own `skill`, and takes about `pace` seconds a sum.
 */
export const BOTS: (Bot & { level: string; skill: number; pace: number })[] = [
  { id: 'bot-ada', name: 'Ada', level: 'add10', skill: 0.92, pace: 5 },
  { id: 'bot-leo', name: 'Leo', level: 'sub20', skill: 0.78, pace: 6.5 },
  { id: 'bot-mia', name: 'Mia', level: 'times5', skill: 0.62, pace: 8 },
]

/** Seconds a classmate takes over one sum: around their pace, never quicker than a child can read and tap. */
export const sumTime = (pace: number, random: () => number = Math.random) => Math.max(2.5, pace * (0.6 + random() * 0.8))

/** The option a classmate taps: the answer as often as their skill, otherwise one of the near misses. */
export function botPick(q: Question, skill: number, random: () => number = Math.random) {
  if (random() < skill) return q.answer
  const wrong = q.options.filter((o) => o !== q.answer)
  return wrong[Math.floor(random() * wrong.length)] ?? q.answer
}

/**
 * Where a classmate puts their coins, if anywhere: the required piece closest to finished, then, once
 * those stand, the unfinished piece closest to finished, so the crew reaches the goal soonest. They
 * wait for a couple of coins unless that finishes the piece, and never give more than it still needs.
 */
export function botGift(harbor: Harbor, f: Folded, id: string): { piece: string; coins: number } | undefined {
  const balance = f.balance[id] ?? 0
  const open = harbor.pieces.filter((p) => f.have[p.id] < f.cost[p.id])
  const required = open.filter((p) => p.required)
  const need = (p: { id: string }) => f.cost[p.id] - f.have[p.id]
  const target = [...(required.length ? required : open)].sort((a, b) => need(a) - need(b))[0]
  if (!target) return undefined
  const coins = Math.min(balance, need(target))
  return coins >= 1 && (balance >= 2 || coins === need(target)) ? { piece: target.id, coins } : undefined
}

/** A classmate's own keys at the start of a game, or as the room holds them for this game. */
export const freshBook = (state: Record<string, unknown>, id: string, gameNo: number): { earn: Earn; gifts: Gifts } => {
  const earn = state[`earn.${id}`] as Earn | undefined
  const gifts = state[`give.${id}`] as Gifts | undefined
  return {
    earn: earn?.game === gameNo ? earn : { game: gameNo, next: 0, coins: 0, right: 0 },
    gifts: gifts?.game === gameNo ? gifts : { game: gameNo, list: [] },
  }
}
