/** The `watch-party-picks` LiveStore's data (version 1), as `useStore('watch-party-picks')` returns it. */
export interface WatchPartyPicksStore {
  finalAt: string | null;
  finalAway: number | null;
  finalHome: number | null;
  finalScorer: string | null;
  guests: Record<string, { at: string | null; awayGoals: number | null; first: string | null; firstScorer: string | null; homeGoals: number | null; name: string | null; people: number | null; rsvp: "yes" | "maybe" | "no" | null; snack: string | null; team: "home" | "away" | "neutral" | null }>;
  invited: Record<string, { name: string | null }>;
}
