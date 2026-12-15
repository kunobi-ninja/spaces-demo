/** The `nineties-forty-mixtape` LiveStore's data (version 1), as `useStore('nineties-forty-mixtape')` returns it. */
export interface NinetiesFortyMixtapeStore {
  guests: Record<string, { artist: string | null; at: string | null; dedication: string | null; first: string | null; look: "flannel" | "neon" | "denim" | "plaid" | "tracksuit" | null; name: string | null; plus: number | null; rsvp: "yes" | "maybe" | "no" | null; song: string | null; track: number | null }>;
  invited: Record<string, { name: string | null }>;
}
