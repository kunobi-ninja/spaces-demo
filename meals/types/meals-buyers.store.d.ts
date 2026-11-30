/** The `meals-buyers` LiveStore's data (version 1), as `useStore('meals-buyers')` returns it. */
export interface MealsBuyersStore {
  people: Record<string, { added: string | null; marks: string | null; name: string | null }>;
}
