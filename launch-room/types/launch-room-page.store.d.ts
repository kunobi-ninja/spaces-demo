/** The `launch-room-page` LiveStore's data (version 1), as `useStore('launch-room-page')` returns it. */
export interface LaunchRoomPageStore {
  blocks: Array<{ id: string; done: "no" | "yes" | null; kind: "text" | "h1" | "h2" | "todo" | "bullet" | "quote" | "callout" | "divider" | "checklist" | "decide" | "decisions" | "pages" | null; text: string | null }>;
  checklist: Array<{ id: string; due: string | null; owner: "mira" | "tomas" | null; status: "todo" | "doing" | "done" | null; title: string | null }>;
  decisions: Array<{ id: string; by: string | null; clash: string | null; date: string | null; outcome: string | null; topic: string | null }>;
  title: string | null;
}
