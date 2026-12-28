/** The `tienda-catalogo` LiveStore's data (version 1), as `useStore('tienda-catalogo')` returns it. */
export interface TiendaCatalogoStore {
  acepta_efectivo: "si" | "no" | null;
  acepta_link: "si" | "no" | null;
  acepta_transferencia: "si" | "no" | null;
  ajustes: Record<string, { margen: number | null; redondeo: number | null }>;
  alias: string | null;
  categorias: Record<string, { nombre: string | null; orden: number | null }>;
  color: string | null;
  costos: Record<string, { costo: number | null }>;
  envio_nota: string | null;
  hace_envios: "si" | "no" | null;
  hace_retiro: "si" | "no" | null;
  instagram: string | null;
  lema: string | null;
  nombre: string | null;
  productos: Record<string, { agotadas: string | null; categoria: string | null; desc: string | null; estado: "disponible" | "nuevo" | "pocas" | "agotado" | null; foto: string | null; nombre: string | null; opcion: string | null; opcion2: string | null; orden: number | null; precio: number | null; valores: string | null; valores2: string | null; visible: "si" | "no" | null }>;
  retiro_nota: string | null;
  titular: string | null;
  whatsapp: string | null;
}
