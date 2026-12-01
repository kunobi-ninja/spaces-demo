/** The `football-birthday-squad` LiveStore's data (version 1), as `useStore('football-birthday-squad')` returns it. */
export interface FootballBirthdaySquadStore {
  players: Record<string, { adults: number | null; allergy: string | null; glutenFree: number | null; kids: number | null; message: string | null; name: string | null; number: number | null; position: "goalkeeper" | "defender" | "midfielder" | "striker" | null; rsvp: "yes" | "maybe" | "no" | null; veggie: number | null }>;
}
