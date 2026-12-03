/** The `this-week-page` LiveStore's data (version 1), as `useStore('this-week-page')` returns it. */
export interface ThisWeekPageStore {
  blocks: Array<{ id: string; done: "no" | "yes" | null; kind: "text" | "h1" | "h2" | "todo" | "bullet" | "quote" | "callout" | "divider" | "week" | "tally" | null; text: string | null }>;
  tasks: Array<{ id: string; day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" | "later" | null; done: "no" | "yes" | null; text: string | null; who: string | null }>;
  title: string | null;
}
