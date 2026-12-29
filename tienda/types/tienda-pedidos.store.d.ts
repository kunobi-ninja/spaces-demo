/** The `tienda-pedidos` LiveStore's data (version 1), as `useStore('tienda-pedidos')` returns it. */
export interface TiendaPedidosStore {
  clientes: Record<string, { actualizado: string | null; carrito: string | null; direccion: string | null; entrega: "envio" | "retiro" | null; nombre: string | null; pago: "transferencia" | "efectivo" | "link" | null; pedidos: string | null; telefono: string | null }>;
  estados: Record<string, { estado: "nuevo" | "confirmado" | "pagado" | "enviado" | "entregado" | "cancelado" | null; huella: string | null; nota: string | null; precios: string | null; total: number | null }>;
}
