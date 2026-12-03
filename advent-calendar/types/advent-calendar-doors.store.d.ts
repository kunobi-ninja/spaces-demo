/** The `advent-calendar-doors` LiveStore's data (version 1), as `useStore('advent-calendar-doors')` returns it. */
export interface AdventCalendarDoorsStore {
  doors: Record<string, { day: number | null; extra: string | null; from: string | null; kind: "message" | "challenge" | "joke" | "song" | null; text: string | null; to: string | null }>;
  family: string | null;
}
