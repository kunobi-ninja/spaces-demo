/** The `gender-reveal-votes` LiveStore's data (version 1), as `useStore('gender-reveal-votes')` returns it. */
export interface GenderRevealVotesStore {
  answer: "none" | "a" | "b" | null;
  guests: Record<string, { at: string | null; babyName: string | null; first: string | null; hunch: string | null; message: string | null; name: string | null; people: number | null; rsvp: "yes" | "maybe" | "no" | null; sign: "cravings" | "belly" | "heartbeat" | "ring" | "dream" | "glow" | "gut" | null; team: "a" | "b" | null }>;
  invited: Record<string, { name: string | null }>;
  revealed: "no" | "yes" | null;
  revealedAt: string | null;
}
