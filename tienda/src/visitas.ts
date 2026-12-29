import * as React from 'react'
import { edit, useStore, useStoreStatus } from 'kunobi'
import { leerCarrito, propio, VISITAS } from './datos'

/*
 * Visits to the shop's link. Each visitor has one row, their own: which days they came, which
 * products they opened and where they came from. No name, no phone. Other visitors never see it
 * (the store's rules); the seller sees the totals.
 */

const DIAS_GUARDADOS = 60
const PRODUCTOS_GUARDADOS = 100
/** The most visits a day one visitor counts for: a row written by hand cannot fill the chart. */
const VISITAS_POR_DIA = 20

/** A date's day where the visitor is, as `2026-12-21`. */
export const dia = (fecha = new Date()) => fecha.toLocaleDateString('en-CA')

/** The last `n` days, oldest first, ending today. */
export const ultimosDias = (n: number, hoy = new Date()) => Array.from({ length: n }, (_, i) => dia(new Date(hoy.getTime() - (n - 1 - i) * 86_400_000)))

const recortar = (cuentas: Record<string, number>, max: number) => Object.fromEntries(Object.entries(cuentas).slice(-max))

/** A visitor's row after they come in (`entra`) or open `producto`. */
export function sumarVisita(fila: any, { hoy, entra, producto, origen }: { hoy: string; entra: boolean; producto: string | null; origen?: string | null }) {
  const dias = leerCarrito(fila?.dias)
  const productos = leerCarrito(fila?.productos)
  if (entra) dias[hoy] = (dias[hoy] ?? 0) + 1
  if (producto) productos[producto] = (propio(productos, producto) ?? 0) + 1
  return {
    // The first known origin: what brought this customer.
    origen: fila?.origen || origen || null,
    dias: JSON.stringify(recortar(dias, DIAS_GUARDADOS)),
    productos: JSON.stringify(recortar(productos, PRODUCTOS_GUARDADOS)),
  }
}

/** Counts the visit of whoever opened the link. The seller, and the page inside Kunobi, do not count. */
export function useContarVisita({ producto, origen }: { producto: string | null; origen?: string | null }) {
  const datos = useStore(VISITAS) as any
  const estado: any = useStoreStatus(VISITAS) ?? {}
  const yo = estado.actor?.kind === 'visitor' ? estado.actor.id : null
  const listo = Boolean(datos && yo) && estado.status === 'open' && estado.canEdit && !estado.roles?.some((r: string) => r !== 'guest')
  const entro = React.useRef(false)
  const abiertos = React.useRef(new Set<string>())
  React.useEffect(() => {
    if (!listo) return
    const entra = !entro.current
    const nuevo = producto && !abiertos.current.has(producto) ? producto : null
    if (!entra && !nuevo) return
    entro.current = true
    if (nuevo) abiertos.current.add(nuevo)
    const hoy = dia()
    void edit(VISITAS, (d: any) => {
      d.visitantes[yo] = { ...d.visitantes[yo], ...sumarVisita(d.visitantes[yo], { hoy, entra, producto: nuevo, origen }) }
    })
  }, [listo, yo, producto, origen])
}

/** What the panel shows: totals only, over the last `n` days. */
export function resumirVisitas(visitantes: Record<string, any>, compraron: (id: string, dias: Set<string>) => boolean, n: number, ahora = new Date()) {
  const dias = ultimosDias(n, ahora)
  const enPeriodo = new Set(dias)
  const porDia: Record<string, number> = Object.fromEntries(dias.map((d) => [d, 0]))
  // Maps, not objects: product ids and origins come from visitors' rows (`__proto__` included).
  const porProducto = new Map<string, number>()
  const porOrigen = new Map<string, { origen: string; visitantes: number; compraron: number }>()
  const total = { visitantes: 0, visitas: 0, abrieron: 0, compraron: 0 }
  for (const [id, fila] of Object.entries(visitantes)) {
    const visitas = Object.entries(leerCarrito(fila?.dias)).filter(([d]) => enPeriodo.has(d))
    if (!visitas.length) continue
    const productos = Object.keys(leerCarrito(fila?.productos))
    const compro = compraron(id, enPeriodo)
    total.visitantes += 1
    for (const [d, n] of visitas) {
      const veces = Math.min(n, VISITAS_POR_DIA)
      if (Object.hasOwn(porDia, d)) porDia[d] += veces
      total.visitas += veces
    }
    if (productos.length) total.abrieron += 1
    if (compro) total.compraron += 1
    for (const p of productos) porProducto.set(p, (porProducto.get(p) ?? 0) + 1)
    const origen = typeof fila?.origen === 'string' && fila.origen ? fila.origen.slice(0, 40) : 'directo'
    const o = porOrigen.get(origen) ?? { origen, visitantes: 0, compraron: 0 }
    porOrigen.set(origen, o)
    o.visitantes += 1
    if (compro) o.compraron += 1
  }
  return {
    ...total,
    porDia: dias.map((d) => ({ dia: d, visitas: porDia[d] })),
    productos: [...porProducto].map(([id, personas]) => ({ id, personas })).sort((a, b) => b.personas - a.personas),
    origenes: [...porOrigen.values()].sort((a, b) => b.visitantes - a.visitantes),
  }
}
