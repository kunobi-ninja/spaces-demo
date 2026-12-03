/** The `superhero-birthday-team` LiveStore's data (version 1), as `useStore('superhero-birthday-team')` returns it. */
export interface SuperheroBirthdayTeamStore {
  team: Record<string, { adults: number | null; allergy: string | null; at: string | null; coming: "yes" | "maybe" | "no" | null; first: string | null; glutenFree: number | null; heroName: string | null; kids: number | null; message: string | null; name: string | null; power: "flight" | "speed" | "strength" | "invisible" | "shield" | "freeze" | "stretch" | "kindness" | null; suit: "ruby" | "ocean" | "lime" | "gold" | "violet" | "sunset" | null; veg: number | null }>;
}
