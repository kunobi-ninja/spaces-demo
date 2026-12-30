/** The `el-live-de-nico-informes` LiveStore's data (version 1), as `useStore('el-live-de-nico-informes')` returns it. */
export interface ElLiveDeNicoInformesStore {
  reports: Record<string, { at: string | null; level: "inicial" | "medio" | "desafio" | null; packed: string | null }>;
}
