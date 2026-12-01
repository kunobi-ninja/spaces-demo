/** The `daisy-birthday-replies` LiveStore's data (version 2), as `useStore('daisy-birthday-replies')` returns it. */
export interface DaisyBirthdayRepliesStore {
  guests: Record<string, { adults: number | null; allergy: string | null; at: string | null; first: string | null; gf: number | null; hue: "white" | "butter" | "blush" | "lilac" | "sky" | null; kids: number | null; message: string | null; name: string | null; rsvp: "yes" | "maybe" | "no" | null; veg: number | null }>;
  invited: Record<string, { name: string | null }>;
}
