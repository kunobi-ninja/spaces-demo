/** The `housewarming-rsvp` LiveStore's data (version 1), as `useStore('housewarming-rsvp')` returns it. */
export interface HousewarmingRsvpStore {
  guests: Record<string, { at: string | null; color: "peach" | "mint" | "lilac" | "sky" | "butter" | null; coming: "yes" | "maybe" | "no" | null; first: string | null; gift: string | null; name: string | null; note: string | null; people: number | null; plant: "yes" | "no" | null }>;
  invited: Record<string, { name: string | null }>;
}
