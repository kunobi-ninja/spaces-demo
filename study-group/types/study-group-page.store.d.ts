/** The `study-group-page` LiveStore's data (version 1), as `useStore('study-group-page')` returns it. */
export interface StudyGroupPageStore {
  blocks: Array<{ id: string; done: "no" | "yes" | null; kind: "text" | "h1" | "h2" | "todo" | "bullet" | "quote" | "callout" | "divider" | "assignments" | null; text: string | null }>;
  title: string | null;
  work: Array<{ id: string; course: string | null; due: string | null; status: "todo" | "doing" | "done" | null; title: string | null; type: string | null; who: string | null }>;
}
