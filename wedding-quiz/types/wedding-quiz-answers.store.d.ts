/** The `wedding-quiz-answers` LiveStore's data (version 1), as `useStore('wedding-quiz-answers')` returns it. */
export interface WeddingQuizAnswersStore {
  guests: Record<string, { allergy: string | null; answers: string | null; at: string | null; correct: number | null; first: string | null; menu: "meat" | "fish" | "veg" | null; message: string | null; name: string | null; playedAt: string | null; plus: number | null; plusMenu: "meat" | "fish" | "veg" | null; plusName: string | null; rsvp: "yes" | "maybe" | "no" | null; score: number | null }>;
  invited: Record<string, { name: string | null }>;
}
