/** The `asado-potluck-signups` LiveStore's data (version 1), as `useStore('asado-potluck-signups')` returns it. */
export interface AsadoPotluckSignupsStore {
  guests: Record<string, { adults: number | null; at: string | null; brings: string | null; first: string | null; kids: number | null; name: string | null; note: string | null; rsvp: "yes" | "maybe" | "no" | null; veg: number | null }>;
  invited: Record<string, { name: string | null }>;
}
