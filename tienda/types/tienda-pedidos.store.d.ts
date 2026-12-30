/** The `tienda-pedidos` LiveStore's data (version 1), as `useStore('tienda-pedidos')` returns it. */
export interface TiendaPedidosStore {
  clientes: Record<string, { actualizado: string | null; carrito: string | null; cumple: string | null; direccion: string | null; entrega: "envio" | "retiro" | "coordinar" | null; nombre: string | null; pago: "transferencia" | "efectivo" | "link" | null; pedidos: string | null; telefono: string | null }>;
  estados: Record<string, { cupon: string | null; estado: "nuevo" | "aceptado" | "listo" | "enviado" | "retirar" | "entregado" | "cancelado" | null; nota: string | null; pagado: "si" | "no" | null; pedido: string | null; stock: "si" | "no" | null }>;
  seguimiento: Record<string, { pedidos: string | null }>;
}
