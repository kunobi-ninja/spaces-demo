/** The `dino-birthday-replies` LiveStore's data (version 1), as `useStore('dino-birthday-replies')` returns it. */
export interface DinoBirthdayRepliesStore {
  replies: Record<string, { adults: number | null; allergy: string | null; answer: "yes" | "maybe" | "no" | null; at: string | null; dino: "trex" | "triceratops" | "stegosaurus" | "brachiosaurus" | "pterodactyl" | "ankylosaurus" | null; first: string | null; glutenFree: number | null; kids: number | null; message: string | null; name: string | null; vegetarian: number | null }>;
}
