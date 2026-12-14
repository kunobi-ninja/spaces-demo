// The bots someone plays against alone (see lib/practice-room.ts).
import { gauss, thinkingTime } from '../../lib/practice-room'
import type { Bot } from '../../lib/practice-room'
import type { Game, Guess, Round } from './game'

/** Each bot misses by its own spread, as a share of the game's `zeroAt`: Ada is sharp, Leo fair, Mia wild. */
export const BOTS: (Bot & { spread: number })[] = [
  { id: 'bot-ada', name: 'Ada', spread: 0.05 },
  { id: 'bot-leo', name: 'Leo', spread: 0.2 },
  { id: 'bot-mia', name: 'Mia', spread: 0.45 },
]

const rad = Math.PI / 180

/** The point `km` away from `from` towards `bearing` (radians from north), on the same sphere as game.distanceKm. */
const travel = (from: Guess, km: number, bearing: number): Guess => {
  const d = Math.min(Math.PI, km / 6371)
  const lat1 = from.lat * rad
  const lat = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearing))
  const lon = from.lon * rad + Math.atan2(Math.sin(bearing) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat))
  const wrapped = ((((lon / rad + 180) % 360) + 360) % 360) - 180
  // The map runs from 58°S to 84°N (see WorldMap): a pin past its edges could not have been dropped by hand.
  return { lat: Math.round(Math.max(-58, Math.min(84, lat / rad)) * 100) / 100, lon: Math.round(wrapped * 100) / 100 }
}

/** A bot's pin: the real spot, off by a distance drawn around its spread, in any direction. Scored by game.revealed. */
export const botPin = (g: Game, r: Round, spread: number, random: () => number = Math.random) =>
  travel(r, Math.abs(gauss(random)) * spread * (g.zeroAt ?? 5000), random() * 2 * Math.PI)

/** Seconds a bot takes: finding a place and dropping a pin takes longer than tapping an answer. */
export const pinTime = (limit: number, random: () => number = Math.random) => Math.min(limit * 0.7, thinkingTime(limit, random) + 3)
