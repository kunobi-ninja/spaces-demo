/** The `baby-shower-guesses` LiveStore's data (version 1), as `useStore('baby-shower-guesses')` returns it. */
export interface BabyShowerGuessesStore {
  bornDate: string | null;
  bornGrams: number | null;
  bornHair: "none" | "little" | "lots" | null;
  bornMm: number | null;
  bornName: string | null;
  guests: Record<string, { at: string | null; date: string | null; diaper: "none" | "nb" | "s1" | "s2" | "s3" | "s4" | null; first: string | null; grams: number | null; hair: "none" | "little" | "lots" | null; hue: "blush" | "sky" | "butter" | "lilac" | "mint" | null; mm: number | null; name: string | null; people: number | null; rsvp: "yes" | "maybe" | "no" | null; wish: string | null }>;
  invited: Record<string, { name: string | null }>;
}
