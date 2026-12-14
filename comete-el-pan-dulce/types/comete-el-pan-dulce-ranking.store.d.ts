/** The `comete-el-pan-dulce-ranking` LiveStore's data (version 1), as `useStore('comete-el-pan-dulce-ranking')` returns it. */
export interface CometeElPanDulceRankingStore {
  players: Record<string, { best: number | null; bestAt: string | null; day: string | null; games: number | null; name: string | null; streak: number | null; under: string | null }>;
  prize: string | null;
}
