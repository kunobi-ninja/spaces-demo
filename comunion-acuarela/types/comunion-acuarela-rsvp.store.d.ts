/** The `comunion-acuarela-rsvp` LiveStore's data (version 1), as `useStore('comunion-acuarela-rsvp')` returns it. */
export interface ComunionAcuarelaRsvpStore {
  guests: Record<string, { adults: number | null; allergy: string | null; at: string | null; extra: "yes" | "no" | null; first: string | null; going: string | null; kids: number | null; menu: string | null; message: string | null; name: string | null; people: number | null; plusMenu: string | null; plusOne: string | null; rsvp: "yes" | "no" | null; song: string | null }>;
  invited: Record<string, { group: string | null; name: string | null }>;
}
