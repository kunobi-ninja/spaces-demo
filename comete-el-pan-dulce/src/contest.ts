/*
 * The contest around the game, as plain functions over the leaderboard's rows: the countdown to
 * the end, the order of the board and its winner, the daily streak and "someone passed you". No
 * React and no imports, so the repository's tests run them as they are (scripts/*.test.mjs).
 *
 * Days are the player's own calendar days, `YYYY-MM-DD` in their time zone.
 */

/** One row of the leaderboard store, as `useStore` gives it (any field may be missing). */
export interface Player {
  name?: string | null
  best?: number | null
  games?: number | null
  streak?: number | null
  day?: string | null
  bestAt?: string | null
  under?: string | null
}

/** A row ready to show: every field there, the streak already checked against today. */
export interface Row {
  id: string
  name: string
  best: number
  games: number
  streak: number
  bestAt: string
}

/** How long until the contest ends. `ended` once `endsAt` has passed; never for a date that does not parse. */
export interface Left {
  ended: boolean
  days: number
  hours: number
  minutes: number
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A date as the player's calendar day, `2026-12-14`. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The calendar day before `key`. */
export function dayBefore(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d - 1))
}

export function timeLeft(nowMs: number, endsAt: string): Left {
  const end = Date.parse(endsAt)
  if (Number.isNaN(end)) return { ended: false, days: 0, hours: 0, minutes: 0 }
  const ms = end - nowMs
  if (ms <= 0) return { ended: true, days: 0, hours: 0, minutes: 0 }
  const minutes = Math.floor(ms / 60000)
  return { ended: false, days: Math.floor(minutes / 1440), hours: Math.floor((minutes % 1440) / 60), minutes: minutes % 60 }
}

/** The streak a row shows today: it is still alive if they played today or yesterday. */
export function liveStreak(p: Player | undefined, today: string): number {
  if (!p?.day || !p.streak) return 0
  return p.day === today || p.day === dayBefore(today) ? p.streak : 0
}

/** The streak after playing today. */
export function nextStreak(p: Player | undefined, today: string): number {
  if (p?.day === today) return Math.max(1, p.streak ?? 0)
  if (p?.day && p.day === dayBefore(today)) return (p.streak ?? 0) + 1
  return 1
}

/** The board, best first; on a tie, whoever got there first; rows without a name or a score are left out. */
export function ranking(players: Record<string, Player | null | undefined> | undefined, today: string): Row[] {
  return Object.entries(players ?? {})
    .filter(([, p]) => !!p && typeof p.best === 'number' && !!p.name?.trim())
    .map(([id, p]) => ({
      id,
      name: p!.name!.trim(),
      best: p!.best!,
      games: p!.games ?? 0,
      streak: liveStreak(p!, today),
      bestAt: p!.bestAt ?? '',
    }))
    .sort((a, b) => b.best - a.best || (a.bestAt || '￿').localeCompare(b.bestAt || '￿') || a.name.localeCompare(b.name))
}

/** Who wins: the top of the board, if anyone scored. */
export function winnerOf(rows: Row[]): Row | null {
  return rows[0] && rows[0].best > 0 ? rows[0] : null
}

/** The position of `id` on the board, from 1; 0 when they are not on it. */
export function rankOf(rows: Row[], id: string): number {
  return rows.findIndex((r) => r.id === id) + 1
}

const MAX_UNDER = 40

/** The names at or below `best` (without `myId`), one per line: kept in the player's own row to tell later who passed them. */
export function namesUnder(rows: Row[], myId: string, best: number): string {
  return rows
    .filter((r) => r.id !== myId && r.best <= best)
    .slice(0, MAX_UNDER)
    .map((r) => r.name)
    .join('\n')
}

/** Who passed me since my last round: the highest of those I was ahead of (or level with) who now beat my best. */
export function whoPassed(rows: Row[], me: Player | undefined, myId: string): string | null {
  if (!me?.under || typeof me.best !== 'number') return null
  const before = new Set(me.under.split('\n'))
  return rows.find((r) => r.id !== myId && r.best > me.best! && before.has(r.name))?.name ?? null
}

/** My row after a round that scored `score`. `rows` is the board as it is now. */
export function afterRound(
  prev: Player | undefined,
  { name, score, today, now, rows, myId }: { name: string; score: number; today: string; now: string; rows: Row[]; myId: string },
): Required<{ [K in keyof Player]: NonNullable<Player[K]> }> {
  const previous = prev?.best ?? 0
  const best = Math.max(previous, score)
  return {
    name,
    best,
    games: (prev?.games ?? 0) + 1,
    streak: nextStreak(prev, today),
    day: today,
    bestAt: score > previous || !prev?.bestAt ? now : prev.bestAt,
    under: namesUnder(rows, myId, best),
  }
}

/**
 * My row when I give my name after playing: the rounds played before it (`pending`, from
 * `afterRound` without a name) join the row already under that name, if any.
 */
export function withName(prev: Player | undefined, pending: Player, { name, rows, myId }: { name: string; rows: Row[]; myId: string }): Player {
  const best = Math.max(prev?.best ?? 0, pending.best ?? 0)
  const today = pending.day ?? ''
  return {
    name,
    best,
    games: (prev?.games ?? 0) + (pending.games ?? 0),
    streak: today ? nextStreak(prev, today) : 1,
    day: today || prev?.day || '',
    bestAt: (pending.best ?? 0) > (prev?.best ?? -1) ? pending.bestAt ?? '' : prev?.bestAt ?? pending.bestAt ?? '',
    under: namesUnder(rows, myId, best),
  }
}
