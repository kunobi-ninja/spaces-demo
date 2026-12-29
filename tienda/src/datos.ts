import * as React from 'react'
import * as kunobi from 'kunobi'
import { edit, useStore, useStoreStatus } from 'kunobi'

/*
 * The shop's data and the rules around it. Three LiveStores:
 * - `tienda-catalogo`: the shop (name, WhatsApp, payment and delivery), its categories and products,
 *   which every visitor reads; and `costos` and `ajustes`, which only the seller reads (the store's
 *   rules give a visitor nothing of them).
 * - `tienda-pedidos`: one row per customer (`own`: each visitor writes only theirs, and reads only
 *   theirs), with the open cart and the orders they sent; and the seller's state of each order.
 * - `tienda-visitas`: one row per visitor of the link: which days they came, what they opened and
 *   where they came from. No name, no phone.
 * Money in the stores is in cents (a `money` field); everything the page computes is in pesos.
 */

export const CATALOGO = 'tienda-catalogo'
export const PEDIDOS = 'tienda-pedidos'
export const VISITAS = 'tienda-visitas'

export type Estado = 'disponible' | 'nuevo' | 'pocas' | 'agotado'
export interface Producto {
  id: string
  nombre: string
  desc: string
  precio: number
  categoria: string
  foto: string
  estado: Estado
  visible: boolean
  opciones: Opcion[]
  orden: number
}
export interface Opcion {
  nombre: string
  valores: string[]
  agotadas: string[]
  /** `valores` as the store holds them (not translated), one per value: what an order records. */
  crudos: string[]
}
export interface Categoria {
  id: string
  nombre: string
  orden: number
}
export interface Tienda {
  nombre: string
  lema: string
  color: string
  whatsapp: string
  instagram: string
  alias: string
  titular: string
  pagos: Pago[]
  entregas: Entrega[]
  envioNota: string
  retiroNota: string
}
export type Pago = 'transferencia' | 'efectivo' | 'link'
export type Entrega = 'envio' | 'retiro'

export const pesos = (cents: unknown) => (Number.isFinite(cents) ? (cents as number) / 100 : 0)
export const cents = (p: number) => Math.round(p * 100)
const texto = (x: unknown) => (typeof x === 'string' ? x : '')
const si = (x: unknown) => x === 'si'
/** `"S, M, L"` → `['S', 'M', 'L']`. */
export const lista = (x: unknown) =>
  texto(x)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

const ESTADOS: Estado[] = ['disponible', 'nuevo', 'pocas', 'agotado']

/**
 * A product row as the page uses it, whatever the row holds. `p` may be the row in the shown
 * language; `crudo` is the row as stored, which gives each option's stored values.
 */
export function leerProducto(id: string, p: any, crudo: any = p): Producto {
  // Sold out as stored or as translated: a translation made before the seller's last change still counts.
  const agotadas = new Set([...lista(p?.agotadas), ...lista(crudo?.agotadas)])
  const opciones = [
    [p?.opcion, p?.valores, crudo?.valores],
    [p?.opcion2, p?.valores2, crudo?.valores2],
  ]
    .map(([nombre, valores, crudos]) => ({ nombre: texto(nombre).trim(), valores: lista(valores), guardados: lista(crudos) }))
    .filter((o) => o.nombre && o.valores.length)
    .map(({ guardados, ...o }) => {
      const crudos = o.valores.map((v, i) => guardados[i] ?? v)
      return { ...o, crudos, agotadas: o.valores.filter((v, i) => agotadas.has(v) || agotadas.has(crudos[i])) }
    })
  return {
    id,
    nombre: texto(p?.nombre) || id,
    desc: texto(p?.desc),
    precio: pesos(p?.precio),
    categoria: texto(p?.categoria),
    foto: texto(p?.foto),
    estado: ESTADOS.includes(p?.estado) ? p.estado : 'disponible',
    visible: p?.visible !== 'no',
    opciones,
    orden: Number.isFinite(p?.orden) ? p.orden : 999,
  }
}

export function leerTienda(d: any): Tienda {
  const pagos: Pago[] = []
  if (si(d?.acepta_transferencia)) pagos.push('transferencia')
  if (si(d?.acepta_efectivo)) pagos.push('efectivo')
  if (si(d?.acepta_link)) pagos.push('link')
  const entregas: Entrega[] = []
  if (si(d?.hace_envios)) entregas.push('envio')
  if (si(d?.hace_retiro)) entregas.push('retiro')
  return {
    nombre: texto(d?.nombre),
    lema: texto(d?.lema),
    color: texto(d?.color).trim(),
    // Digits, and the `+` of a number with its own country code (see `waDe`).
    whatsapp: texto(d?.whatsapp)
      .trim()
      .replace(/(?!^\+)[^\d]/g, ''),
    instagram: texto(d?.instagram).replace(/^@/, '').trim(),
    alias: texto(d?.alias).trim(),
    titular: texto(d?.titular).trim(),
    // A shop with nothing ticked still takes the order: they agree the rest on WhatsApp.
    pagos: pagos.length ? pagos : ['transferencia'],
    entregas: entregas.length ? entregas : ['retiro'],
    envioNota: texto(d?.envio_nota),
    retiroNota: texto(d?.retiro_nota),
  }
}

const cerrada = (s: any) => s?.status === 'refused' || s?.status === 'closed'

/**
 * The seller: whoever may change the open catalog and is not a link visitor. On a link, the
 * `editor` role (unlocked with the password set in Get link) is the seller too. Kunobi decides what
 * each may read and change (the stores' rules); this only picks what to show.
 */
export function useVendedor() {
  const s: any = useStoreStatus(CATALOGO) ?? {}
  if (s.status !== 'open' || !s.canEdit) return false
  return s.roles ? s.roles.includes('editor') : s.actor?.kind !== 'visitor'
}

/** The catalog as the page shows it: `traducir` gives the shown language's names and texts. */
export function useCatalogo(traducir: (d: any) => any = (d) => d) {
  const crudo = useStore(CATALOGO) as any
  const estado: any = useStoreStatus(CATALOGO) ?? {}
  const d = crudo ? traducir(crudo) : undefined
  // A small catalog: worked out on every render, so it never shows stale data.
  const productos = Object.entries(d?.productos ?? {})
    .map(([id, p]) => leerProducto(id, p, propio(crudo?.productos, id)))
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre))
  const categorias: Categoria[] = Object.entries(d?.categorias ?? {})
    .map(([id, c]: [string, any]) => ({ id, nombre: texto(c?.nombre) || id, orden: Number.isFinite(c?.orden) ? c.orden : 999 }))
    .sort((a, b) => a.orden - b.orden)
  return {
    crudo,
    tienda: leerTienda(d),
    productos,
    categorias,
    costos: (crudo?.costos ?? {}) as Record<string, { costo?: number | null }>,
    ajustes: { margen: 100, redondeo: 100, ...(crudo?.ajustes?.general ?? {}) } as { margen: number; redondeo: number },
    cargando: !crudo && !cerrada(estado),
    cerrado: cerrada(estado),
    estado,
  }
}

/** Price from cost: cost plus the margin, rounded up to the next `redondeo` pesos. */
export function precioSugerido(costo: number, margen: number, redondeo: number) {
  if (!(costo > 0)) return 0
  const paso = redondeo > 0 ? redondeo : 1
  return Math.ceil((costo * (1 + margen / 100)) / paso) * paso
}

// ── Cart ────────────────────────────────────────────────────────────────────

/** A cart line's key: the product and the options chosen, `remera|M|Negro`. */
export const claveLinea = (id: string, elegidas: string[]) => [id, ...elegidas].join('|')
export const partirClave = (clave: string) => {
  const [id, ...elegidas] = clave.split('|')
  return { id, elegidas }
}

// What a visitor wrote can be anything: it must never break the seller's view.
const json = (txt: unknown) => {
  try {
    return typeof txt === 'string' && txt ? JSON.parse(txt) : undefined
  } catch {
    return undefined
  }
}
/** `{"remera|M|Negro": 2}`, keeping only whole positive amounts. */
export const leerCarrito = (txt: unknown): Record<string, number> => {
  const c = json(txt)
  if (!c || typeof c !== 'object' || Array.isArray(c)) return {}
  return Object.fromEntries(Object.entries(c).filter(([, n]) => Number.isInteger(n) && (n as number) > 0)) as Record<string, number>
}

export interface ItemPedido {
  id: string
  nombre: string
  /** The options chosen, as the customer read them: "Talle M · Color Negro". */
  opciones: string
  /** The same options as the catalog stores them (not translated), one per option: `['M', 'Negro']`. */
  valores: string[]
  n: number
  precio: number
}
export interface Pedido {
  id: string
  numero: string
  fecha: string
  items: ItemPedido[]
  total: number
  pago: string
  entrega: string
  direccion: string
  nota: string
}
const MAX_PEDIDOS = 200
const MAX_LINEAS = 50
const MAX_UNIDADES = 999
const PAGOS: Pago[] = ['transferencia', 'efectivo', 'link']
const ENTREGAS: Entrega[] = ['envio', 'retiro']
const precioValido = (x: unknown) => (Number.isFinite(x) && (x as number) >= 0 ? (x as number) : 0)

/** `map[key]` only when `key` is the map's own: a visitor's text never reaches `__proto__` or `constructor`. */
export const propio = <T>(map: Record<string, T> | null | undefined, key: unknown): T | undefined => (map && typeof key === 'string' && Object.hasOwn(map, key) ? map[key] : undefined)

/**
 * The orders of a customer's row, each field of the type the seller's panel expects. A customer
 * writes their own row, so nothing here is trusted: given the row's key, only orders whose id
 * starts with it are kept (an order cannot claim another row's id), each id once; quantities are
 * whole and positive, prices not negative, payment and delivery one of the shop's values.
 */
export const leerPedidos = (txt: unknown, fila?: string): Pedido[] => {
  const l = json(txt)
  if (!Array.isArray(l)) return []
  const vistos = new Set<string>()
  const pedidos: Pedido[] = []
  for (const p of l.slice(0, MAX_PEDIDOS)) {
    if (!p || typeof p !== 'object') continue
    const id = texto(p.id)
    if (fila !== undefined && !id.startsWith(`${fila}:`)) continue
    if (vistos.has(id)) continue
    vistos.add(id)
    pedidos.push({
      id,
      numero: texto(p.numero).slice(0, 20),
      fecha: texto(p.fecha),
      pago: PAGOS.includes(p.pago) ? p.pago : '',
      entrega: ENTREGAS.includes(p.entrega) ? p.entrega : '',
      direccion: texto(p.direccion).slice(0, 200),
      nota: texto(p.nota).slice(0, 500),
      total: precioValido(p.total),
      items: (Array.isArray(p.items) ? p.items : [])
        .filter((it: any) => it && typeof it === 'object' && Number.isInteger(it.n) && it.n > 0 && it.n <= MAX_UNIDADES)
        .slice(0, MAX_LINEAS)
        .map((it: any) => ({
          id: texto(it.id),
          nombre: texto(it.nombre).slice(0, 120),
          opciones: texto(it.opciones).slice(0, 120),
          valores: (Array.isArray(it.valores) ? it.valores : []).slice(0, 2).map((v: unknown) => texto(v).slice(0, 60)),
          n: it.n,
          precio: precioValido(it.precio),
        })),
    })
  }
  return pedidos
}

/**
 * An order line as the seller reads it. `nombre` and `opciones` come from the catalog when it can
 * vouch for them; otherwise they are the customer's text, and the line says so: `deCliente` (the
 * product is not in the catalog), `sinVerificar` (an order without the chosen values, from before
 * they were recorded), `sinOpcion` (the chosen option or the product is sold out or gone).
 */
export interface LineaVista {
  id: string
  nombre: string
  opciones: string
  valores: string[]
  n: number
  precio: number
  deCliente: boolean
  sinVerificar: boolean
  sinOpcion: boolean
}

/** A customer's order line checked against today's catalog (`x`: its product, if still there). */
export function lineaDelCatalogo(it: ItemPedido, x: Producto | undefined): LineaVista {
  const base = { id: it.id, valores: it.valores, n: it.n, deCliente: false, sinVerificar: false, sinOpcion: false }
  if (!x) return { ...base, nombre: it.nombre || it.id, opciones: it.opciones, precio: 0, deCliente: true }
  const linea = { ...base, nombre: x.nombre, precio: x.precio, opciones: '', sinOpcion: x.estado === 'agotado' }
  if (!x.opciones.length) return linea
  const k = x.opciones.map((o, i) => o.crudos.indexOf(it.valores[i]))
  if (it.valores.length !== x.opciones.length || k.some((j) => j < 0)) {
    // The customer's own words, marked: never shown as if the catalog said them.
    return { ...linea, opciones: it.opciones, sinVerificar: !it.valores.length, sinOpcion: linea.sinOpcion || it.valores.length > 0 }
  }
  return {
    ...linea,
    opciones: x.opciones.map((o, i) => `${o.nombre} ${o.valores[k[i]]}`).join(' · '),
    sinOpcion: linea.sinOpcion || x.opciones.some((o, i) => o.agotadas.includes(o.valores[k[i]])),
  }
}

/**
 * What the seller took: the order as the customer had sent it (`enviado`, to notice a later change)
 * and the number, date, customer, lines, total, delivery, payment, address and note the seller saw
 * then. It is kept in the
 * seller's own row (`estados`, which customers cannot read or write), and a taken order is shown from
 * it, whatever the catalog or the customer's row say afterwards. Prices in pesos here, cents stored.
 */
export interface Tomado {
  enviado: string
  numero: string
  fecha: string
  /** The customer's name and phone as they were. */
  nombre: string
  telefono: string
  lineas: LineaVista[]
  total: number
  entrega: string
  pago: string
  direccion: string
  nota: string
}

/** The customer's order exactly as sent, to compare with what the seller took. */
export const comoLoMando = (o: Pedido) =>
  JSON.stringify([o.numero, o.fecha, o.items.map((it) => [it.id, it.nombre, it.opciones, it.valores, it.n, it.precio]), o.total, o.entrega, o.pago, o.direccion, o.nota])

const centavos = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 ? (x as number) : null)

export const guardarTomado = (t: Tomado) => JSON.stringify({ ...t, total: cents(t.total), lineas: t.lineas.map((l) => ({ ...l, precio: cents(l.precio) })) })

/** What the seller took, or undefined when the row holds none (or something broken). */
export function leerTomado(txt: unknown): Tomado | undefined {
  const t = json(txt)
  if (!t || typeof t !== 'object' || typeof t.enviado !== 'string' || !Array.isArray(t.lineas) || centavos(t.total) === null) return undefined
  const lineas: LineaVista[] = []
  for (const l of t.lineas.slice(0, MAX_LINEAS)) {
    if (!l || typeof l !== 'object' || !Number.isInteger(l.n) || l.n <= 0 || centavos(l.precio) === null) return undefined
    lineas.push({
      id: texto(l.id),
      nombre: texto(l.nombre),
      opciones: texto(l.opciones),
      valores: Array.isArray(l.valores) ? l.valores.map(texto) : [],
      n: l.n,
      precio: pesos(l.precio),
      deCliente: l.deCliente === true,
      sinVerificar: l.sinVerificar === true,
      sinOpcion: l.sinOpcion === true,
    })
  }
  return {
    enviado: t.enviado,
    numero: texto(t.numero).slice(0, 20),
    fecha: texto(t.fecha),
    nombre: texto(t.nombre).slice(0, 80),
    telefono: texto(t.telefono).slice(0, 40),
    lineas,
    total: pesos(t.total),
    entrega: ENTREGAS.includes(t.entrega) ? t.entrega : '',
    pago: PAGOS.includes(t.pago) ? t.pago : '',
    direccion: texto(t.direccion),
    nota: texto(t.nota),
  }
}

/**
 * Whether a cart or order line's chosen options are still in the catalog and in stock: one value
 * per option, each one of the option's values and not sold out. `elegidas` are in the language of
 * `p` (`valores`), or as stored when `crudos` is set.
 */
export function opcionesVigentes(p: Producto, elegidas: string[], crudos = false) {
  if (elegidas.length !== p.opciones.length) return false
  return p.opciones.every((o, i) => {
    const k = (crudos ? o.crudos : o.valores).indexOf(elegidas[i])
    return k >= 0 && !o.agotadas.includes(o.valores[k])
  })
}

// Kunobi's hooks for a cart that survives a reload and a link per product, with a stand-in where a
// host does not have them yet (an older Player): there the cart lasts while the page is open.
const useGuardado: <T>(clave: string, inicial: T) => [T, (v: T | ((antes: T) => T)) => void] = (kunobi as any).useSavedState ?? ((_clave: string, inicial: any) => React.useState(inicial))
export const useProductoDelLink: () => { item: string | null; setItem: (id: string | null) => void; linkTo: (id: string) => string | undefined; from?: string | null } =
  (kunobi as any).useLinkItem ??
  (() => {
    const [item, setItem] = React.useState<string | null>(null)
    return { item, setItem, linkTo: () => undefined, from: null }
  })

/** Sends a Meta pixel event when the shop has one; does nothing elsewhere. */
export const medir = (evento: string, datos: Record<string, unknown>) => {
  const track = (kunobi as any).track
  if (typeof track === 'function') track(evento, { currency: 'ARS', ...datos })
}

const idNuevo = () => `web-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/**
 * The customer using the page: their cart and their row. The cart is kept on their device
 * (`useSavedState`), so it is still there after a reload or another day, and also in their row
 * while the link takes orders, so the seller sees carts left half way.
 */
export function useCliente() {
  const datos = useStore(PEDIDOS) as any
  const estado: any = useStoreStatus(PEDIDOS) ?? {}
  const [idGuardado, setIdGuardado] = useGuardado<string | null>('cliente', null)
  const provisorio = React.useMemo(idNuevo, [])
  const yo: string = estado.actor?.id ?? idGuardado ?? provisorio
  const fila = datos?.clientes?.[yo]
  const puedeGuardar = Boolean(estado.canEdit) && estado.status === 'open'
  const [carrito, setGuardado] = useGuardado<Record<string, number>>('carrito', {})
  const [datosCliente, setDatosCliente] = useGuardado<Record<string, string>>('datos', {})

  // A device without a cart takes back the one kept in the row (once).
  const recuperado = React.useRef(false)
  React.useEffect(() => {
    if (recuperado.current || !fila) return
    recuperado.current = true
    const enFila = leerCarrito(fila.carrito)
    if (!Object.keys(carrito).length && Object.keys(enFila).length) setGuardado(enFila)
  }, [fila, carrito, setGuardado])

  const pendiente = React.useRef<ReturnType<typeof setTimeout>>()
  const setCarrito = React.useCallback(
    (cambiar: Record<string, number> | ((antes: Record<string, number>) => Record<string, number>)) => {
      if (!idGuardado) setIdGuardado(yo)
      setGuardado((antes) => {
        const nuevo = Object.fromEntries(Object.entries(typeof cambiar === 'function' ? cambiar(antes) : cambiar).filter(([, n]) => n > 0))
        if (puedeGuardar) {
          const txt = JSON.stringify(nuevo)
          clearTimeout(pendiente.current)
          // Grouped, so tapping + five times sends one edit.
          pendiente.current = setTimeout(() => {
            void edit(PEDIDOS, (d: any) => {
              d.clientes[yo] = { ...d.clientes[yo], carrito: txt, actualizado: new Date().toISOString() }
            })
          }, 800)
        }
        return nuevo
      })
    },
    [idGuardado, setIdGuardado, setGuardado, puedeGuardar, yo],
  )

  return { yo, fila, carrito, setCarrito, puedeGuardar, datosCliente, setDatosCliente }
}

/** Saves an order in the customer's row. True when the store kept it. */
export async function guardarPedido(yo: string, pedido: Pedido, cliente: { nombre: string; telefono: string; entrega: Entrega; direccion: string; pago: Pago }) {
  let r: any
  try {
    r = await edit(PEDIDOS, (d: any) => {
      const antes = d.clientes[yo] ?? {}
      d.clientes[yo] = {
        ...antes,
        ...cliente,
        carrito: '{}',
        pedidos: JSON.stringify([...leerPedidos(antes.pedidos, yo), pedido]),
        actualizado: pedido.fecha,
      }
    })
  } catch {
    // Not kept (offline, refused): the customer still sends it on WhatsApp.
    return false
  }
  const res = typeof r === 'string' ? r : (r?.status ?? r?.result)
  return !res || res === 'applied'
}

export function usePedidos() {
  const datos = useStore(PEDIDOS) as any
  const estado: any = useStoreStatus(PEDIDOS) ?? {}
  return { clientes: (datos?.clientes ?? {}) as Record<string, any>, estados: (datos?.estados ?? {}) as Record<string, any>, estado, cerrado: cerrada(estado) }
}

/** A short order number customers can read out: `T-K3F9Q`. */
export const numeroPedido = (ahora = new Date()) => `T-${ahora.getTime().toString(36).slice(-5).toUpperCase()}`

/**
 * The number as wa.me wants it: country code first. A number written with `+` or `00` keeps its
 * own code; an Argentine one written locally («11 2345 6789», «011 15 2345-6789») gets 54 9.
 */
export function waDe(tel: string | null | undefined): string {
  const s = (tel ?? '').trim()
  let d = s.replace(/\D/g, '')
  if (!d) return ''
  if (s.startsWith('+') || d.startsWith('00')) {
    d = d.replace(/^00/, '')
    // Argentine mobiles need the 9 after 54 on WhatsApp.
    return d.startsWith('54') && !d.startsWith('549') && d.length === 12 ? `549${d.slice(2)}` : d
  }
  if (d.startsWith('549')) return d
  if (d.startsWith('54') && d.length === 12) return `549${d.slice(2)}`
  d = d.replace(/^0/, '')
  // «11 15 2345 6789»: the old 15 mobile prefix after the area code goes away.
  const viejo = d.match(/^(\d{2,4})15(\d{6,8})$/)
  if (viejo && viejo[1].length + viejo[2].length === 10) d = viejo[1] + viejo[2]
  return `549${d}`
}
