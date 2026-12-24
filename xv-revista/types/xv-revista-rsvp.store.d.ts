/** The `xv-revista-rsvp` LiveStore's data (version 1), as `useStore('xv-revista-rsvp')` returns it. */
export interface XvRevistaRsvpStore {
  guests: Record<string, { adults: number | null; allergy: string | null; at: string | null; extra: "yes" | "no" | null; first: string | null; going: string | null; kids: number | null; menu: string | null; message: string | null; name: string | null; people: number | null; plusMenu: string | null; plusOne: string | null; rsvp: "yes" | "no" | null; song: string | null }>;
  invited: Record<string, { group: string | null; name: string | null }>;
}
