/** The `tienda-catalogo` LiveStore's data (version 1), as `useStore('tienda-catalogo')` returns it. */
export interface TiendaCatalogoStore {
  acepta_cerrado: "si" | "no" | null;
  acepta_efectivo: "si" | "no" | null;
  acepta_link: "si" | "no" | null;
  acepta_transferencia: "si" | "no" | null;
  ajuste_efectivo: number | null;
  ajuste_link: number | null;
  ajuste_transferencia: number | null;
  ajustes: Record<string, { margen: number | null; redondeo: number | null }>;
  alias: string | null;
  categorias: Record<string, { nombre: string | null; orden: number | null }>;
  cerrados: Record<string, { fecha: string | null; nota: string | null }>;
  color: string | null;
  costos: Record<string, { costo: number | null }>;
  cupones: Record<string, { activo: "si" | "no" | null; codigo: string | null; max_usos: number | null; minimo: number | null; monto: number | null; porcentaje: number | null; tipo: "porcentaje" | "fijo" | null; vence: string | null }>;
  envio_nota: string | null;
  hace_coordinar: "si" | "no" | null;
  hace_envios: "si" | "no" | null;
  hace_retiro: "si" | "no" | null;
  horarios: Record<string, { desde: string | null; dia: number | null; hasta: string | null }>;
  instagram: string | null;
  lema: string | null;
  link_pago: string | null;
  nombre: string | null;
  productos: Record<string, { agotadas: string | null; categoria: string | null; desc: string | null; estado: "disponible" | "nuevo" | "pocas" | "agotado" | null; foto: string | null; nombre: string | null; oferta: number | null; oferta_hasta: string | null; opcion: string | null; opcion2: string | null; orden: number | null; precio: number | null; stock: number | null; stock_opciones: string | null; valores: string | null; valores2: string | null; visible: "si" | "no" | null }>;
  promos: Record<string, { activa: "si" | "no" | null; desde: string | null; hasta: string | null; producto: string | null; texto: string | null; titulo: string | null }>;
  retiro_direccion: string | null;
  retiro_nota: string | null;
  titular: string | null;
  whatsapp: string | null;
  zona_horaria: string | null;
  zonas: Record<string, { costo: number | null; nombre: string | null; orden: number | null }>;
}
