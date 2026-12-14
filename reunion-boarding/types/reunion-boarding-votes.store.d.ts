/** The `reunion-boarding-votes` LiveStore's data (version 1), as `useStore('reunion-boarding-votes')` returns it. */
export interface ReunionBoardingVotesStore {
  guests: Record<string, { at: string | null; d1: "yes" | "ifneeded" | "no" | null; d2: "yes" | "ifneeded" | "no" | null; d3: "yes" | "ifneeded" | "no" | null; d4: "yes" | "ifneeded" | "no" | null; first: string | null; memory: string | null; name: string | null; now: string | null; plusOne: number | null; rsvp: "yes" | "maybe" | "no" | null }>;
  invited: Record<string, { name: string | null }>;
  locked: string | null;
}
