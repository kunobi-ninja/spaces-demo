/** The `tienda-visitas` LiveStore's data (version 1), as `useStore('tienda-visitas')` returns it. */
export interface TiendaVisitasStore {
  visitantes: Record<string, { dias: string | null; origen: string | null; productos: string | null }>;
}
