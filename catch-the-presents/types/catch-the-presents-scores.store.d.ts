/** The `catch-the-presents-scores` LiveStore's data (version 1), as `useStore('catch-the-presents-scores')` returns it. */
export interface CatchThePresentsScoresStore {
  players: Record<string, { at: string | null; best: number | null; games: number | null; hat: string | null; name: string | null }>;
}
