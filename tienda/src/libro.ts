import { edit } from 'kunobi'
import { CATALOGO, PASOS, PEDIDOS, clienteDelPedido, conSeguimiento, datosDeCliente, diaDelPedido, guardarStockValores, guardarTomado, leerCupones, leerPedidos, leerStockValores, leerTomado, momentoDe, propio, tomarPedido, usePedidos } from './datos'
import { cuentaDe, normalizarCupon } from './reglas'
import type { Paso, Producto, Tienda, Tomado } from './datos'

/*
 * The seller's order book: every order of every customer, as the panel reads it. A new order is
 * worked out from today's catalog and the seller's coupons, zones and payment rules; once the seller
 * takes it (any state but new), it is what they took (`Tomado`, in the seller's own row), whatever the
 * catalog or the customer's row say afterwards. Orders, Sales and Customers all read this one book.
 */

export interface Orden extends Tomado {
  id: string
  /** The customer row the order belongs to. */
  cliente: string
  /** The order as the customer's row has it now (worked out from the seller's data), if still there. */
  hoy?: Tomado
  tomado?: Tomado
  totalEnviado: number
  /** A new order whose total or prices differ from what the customer's page said. */
  distinto: boolean
  /** Taken, and the customer changed it afterwards. */
  cambiado: boolean
  /** Taken, and the customer deleted it afterwards. */
  borrado: boolean
  estado: Paso
  pagado: boolean
  /** Its units were taken off the stock counts. */
  descontado: boolean
}

/** Taken and not cancelled: what counts as sold. */
export const vendido = (o: Orden) => o.estado !== 'nuevo' && o.estado !== 'cancelado'

export function useLibro({ productos, tienda, crudo }: { productos: Producto[]; tienda: Tienda; crudo: any }) {
  const { clientes, estados, estado } = usePedidos()
  const porId = new Map(productos.map((x) => [x.id, x]))
  const cupones = leerCupones(crudo?.cupones)
  const tomadoDe = (id: string) => {
    const g = propio(estados, id)
    const paso: Paso = (PASOS as readonly string[]).includes(g?.estado) ? g.estado : 'nuevo'
    const tomado = paso !== 'nuevo' ? leerTomado(g?.pedido) : undefined
    return { estado: tomado ? paso : ('nuevo' as Paso), tomado, pagado: !!tomado && g?.pagado === 'si', descontado: g?.stock === 'si' }
  }
  // A coupon's uses, from the seller's own rows only: each order the seller took with it (`cupon`,
  // kept when the order goes back to new, freed only when it is cancelled). A customer editing or
  // deleting their row frees nothing; an order counts once, and never against itself.
  const usadoPor = new Map<string, Set<string>>()
  for (const [id, g] of Object.entries(estados)) {
    // Orders taken before `cupon` existed: their snapshot (also seller-owned) says which coupon they used.
    const t = g?.cupon === undefined || g?.cupon === null ? leerTomado(g?.pedido) : undefined
    const c = normalizarCupon(g?.cupon ?? (t && t.descuentoCupon > 0 ? t.cupon : ''))
    if (!c || g?.estado === 'cancelado') continue
    usadoPor.set(c, (usadoPor.get(c) ?? new Set()).add(id))
  }
  const usos = (codigo: string, sin = '') => {
    const s = usadoPor.get(codigo)
    return s ? s.size - (s.has(sin) ? 1 : 0) : 0
  }

  const leidos = Object.entries(clientes).flatMap(([id, c]) => {
    const cliente = datosDeCliente(c)
    return leerPedidos(c?.pedidos, id).map((o) => {
      const hoy = tomarPedido(o, cliente, porId, tienda, cupones, (codigo) => usos(codigo, o.id))
      // The customer's page cannot apply a coupon, so its total is compared with this one without it.
      const sinCupon = cuentaDe({ subtotal: hoy.subtotal, entrega: o.entrega, zona: o.zona, pago: o.pago, cupon: o.cupon }, tienda, undefined, { dia: diaDelPedido(o.fecha, tienda.zonaHoraria) })
      const distinto = o.total !== sinCupon.total || hoy.lineas.some((it, i) => it.deCliente || it.precio !== o.items[i].precio)
      return { id: o.id, cliente: id, hoy, totalEnviado: o.total, distinto }
    })
  })
  const vistos = new Set(leidos.map((o) => o.id))
  const todos: Orden[] = [
    ...leidos.map((o) => {
      const t = tomadoDe(o.id)
      return {
        ...(t.tomado ?? o.hoy),
        id: o.id,
        cliente: o.cliente,
        hoy: o.hoy,
        tomado: t.tomado,
        totalEnviado: o.totalEnviado,
        distinto: !t.tomado && o.distinto,
        cambiado: Boolean(t.tomado) && t.tomado!.enviado !== o.hoy.enviado,
        borrado: false,
        estado: t.estado,
        pagado: t.pagado,
        descontado: t.descontado,
      }
    }),
    // Taken orders the customer's row no longer has: shown as taken, so they never just vanish.
    ...Object.keys(estados)
      .filter((id) => !vistos.has(id))
      .flatMap((id) => {
        const t = tomadoDe(id)
        return t.tomado
          ? [{ ...t.tomado, id, cliente: clienteDelPedido(id), hoy: undefined, tomado: t.tomado, totalEnviado: t.tomado.total, distinto: false, cambiado: false, borrado: true, estado: t.estado, pagado: t.pagado, descontado: t.descontado }]
          : []
      }),
  ].sort((a, b) => momentoDe(b.fecha) - momentoDe(a.fecha))
  return { todos, clientes, estados, estado, cupones, usos, porId }
}

/** Adds `signo × n` units to each line's product and chosen values, where the seller counts them. */
function moverStock(d: any, lineas: Tomado['lineas'], signo: 1 | -1) {
  for (const l of lineas) {
    const fila = propio(d.productos, l.id) as any
    if (!fila) continue
    if (Number.isInteger(fila.stock)) fila.stock = Math.max(0, fila.stock + signo * l.n)
    const valores = leerStockValores(fila.stock_opciones)
    let cambio = false
    for (const v of l.valores) {
      const n = valores.get(v)
      if (n === undefined) continue
      valores.set(v, Math.max(0, n + signo * l.n))
      cambio = true
    }
    if (cambio) fila.stock_opciones = guardarStockValores(valores)
  }
}

/**
 * Moves an order to `e`. Taking it keeps it as shown now; one taken already keeps what was taken
 * then; back to new, it is read against the catalog again. Its units leave the stock counts when it
 * is taken and come back when it is cancelled or back to new. Its customer's `seguimiento` row says
 * where it is, which only that customer reads.
 */
export async function cambiarEstado(o: Orden, e: Paso, cobrado = o.pagado) {
  // Paid only once taken: a new order can still change, so it cannot be marked paid (and going back
  // to new un-marks it).
  const pagado = e !== 'nuevo' && cobrado
  const tomar = o.tomado ?? o.hoy
  if (!tomar || (e === 'nuevo' && o.borrado)) return
  const cuenta = e !== 'nuevo' && e !== 'cancelado'
  const mover = cuenta && !o.descontado ? -1 : !cuenta && o.descontado ? 1 : 0
  if (mover) {
    const r = await edit(CATALOGO, (d: any) => moverStock(d, tomar.lineas, mover))
    const res = typeof r === 'string' ? r : ((r as any)?.status ?? (r as any)?.result)
    if (res && res !== 'applied' && res !== 'unchanged') return
  }
  const descontado = mover ? mover === -1 : o.descontado
  await edit(PEDIDOS, (d: any) => {
    const antes = propio(d.estados, o.id)
    // The coupon this order used stays its own until the order is cancelled.
    const cupon = e === 'nuevo' ? (antes?.cupon ?? '') : e !== 'cancelado' && tomar.cupon && tomar.descuentoCupon > 0 ? tomar.cupon : ''
    d.estados[o.id] = { ...antes, estado: e, pedido: e === 'nuevo' ? null : guardarTomado(tomar), pagado: pagado ? 'si' : 'no', stock: descontado ? 'si' : 'no', cupon }
    if (!o.cliente || o.cliente === '__proto__') return
    const lista = propio(d.seguimiento, o.cliente)?.pedidos
    d.seguimiento[o.cliente] = {
      pedidos: conSeguimiento(lista, { id: o.id, numero: tomar.numero, fecha: tomar.fecha, estado: e, total: tomar.total, pagado, entrega: tomar.entrega, actualizado: new Date().toISOString() }),
    }
  })
}
