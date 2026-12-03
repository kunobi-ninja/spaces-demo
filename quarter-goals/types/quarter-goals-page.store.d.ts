/** The `quarter-goals-page` LiveStore's data (version 1), as `useStore('quarter-goals-page')` returns it. */
export interface QuarterGoalsPageStore {
  blocks: Array<{ id: string; done: "no" | "yes" | null; kind: "text" | "h1" | "h2" | "todo" | "bullet" | "quote" | "callout" | "divider" | "goals" | "people" | null; text: string | null }>;
  goals: Array<{ id: string; owner: string | null; title: string | null }>;
  results: Array<{ id: string; goal: string | null; now: number | null; start: number | null; target: number | null; title: string | null; unit: string | null }>;
  title: string | null;
}
