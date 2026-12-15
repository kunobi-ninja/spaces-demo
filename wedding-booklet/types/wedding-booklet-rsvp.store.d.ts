/** The `wedding-booklet-rsvp` LiveStore's data (version 2), as `useStore('wedding-booklet-rsvp')` returns it. */
export interface WeddingBookletRsvpStore {
  guests: Record<string, { allergy: string | null; at: string | null; brunch: "yes" | "no" | null; ceremony: "yes" | "no" | null; dinner: "yes" | "no" | null; first: string | null; menu: "meat" | "fish" | "veg" | null; message: string | null; name: string | null; people: number | null; plusMenu: "meat" | "fish" | "veg" | null; plusOne: string | null; rsvp: "yes" | "no" | null; song: string | null }>;
  invited: Record<string, { name: string | null }>;
}
