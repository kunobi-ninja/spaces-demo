/*
 * The shop's rules that need no React: opening hours, promos, sale prices, delivery zones, price by
 * payment method and coupons. The shop uses them to show the customer what they will pay; the seller's
 * panel uses the same functions on the seller's own data to work out what an order really costs, so
 * nothing a customer writes (a total, a delivery cost, a discount) is ever taken as it is.
 */

// ── Days and hours, where the shop is ───────────────────────────────────────

export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires'

export interface Momento {
  /** The day where the shop is, `2026-12-21`. */
  dia: string
  /** 0 is Sunday. */
  semana: number
  /** Minutes since midnight. */
  minutos: number
}

/** The day, weekday and time `fecha` is where the shop is (`zona`, an IANA time zone). */
export function momentoEn(zona: string, fecha = new Date()): Momento {
  let partes: Intl.DateTimeFormatPart[]
  try {
    partes = new Intl.DateTimeFormat('en-US', { timeZone: zona || ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(fecha)
  } catch {
    // A time zone the device does not know: the device's own.
    partes = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(fecha)
  }
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '0'
  const dia = `${v('year')}-${v('month')}-${v('day')}`
  return { dia, semana: semanaDe(dia), minutos: (Number(v('hour')) % 24) * 60 + Number(v('minute')) }
}

/** The weekday of `2026-12-21` (0 is Sunday). */
export const semanaDe = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay()
/** `dia` plus `n` days. */
export const sumarDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
/** A real day written the one way (`2027-01-05`, never `2027-1-5` or `2026-02-30`), so days compare as text. */
export const esDia = (x: unknown): x is string => {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false
  const t = Date.parse(`${x}T12:00:00Z`)
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === x
}

/** Text from someone else's row on one line: control characters (tabs, line breaks…) become a space. */
export const enUnaLinea = (x: unknown) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim() : '')
/** The same, keeping line breaks (a note). */
export const sinControles = (x: unknown) => (typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ') : '')

/** `"09:30"` → 570; anything else → null. */
export function minutosDe(hora: unknown): number | null {
  const m = typeof hora === 'string' ? hora.trim().match(/^(\d{1,2})[:.](\d{2})$/) : null
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h <= 24 && min < 60 && h * 60 + min <= 1440 ? h * 60 + min : null
}
/** A closing time: `00:00` is midnight at the end of the day, as a time box can only write it. */
export const cierreDe = (hora: unknown) => {
  const m = minutosDe(hora)
  return m === 0 ? 1440 : m
}
export const horaDe = (minutos: number) => `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`

export interface Horario {
  id: string
  semana: number
  desde: number
  hasta: number
}
export interface DiaCerrado {
  id: string
  fecha: string
  nota: string
}

export interface EstadoHorario {
  /** False when the shop set no hours: it is always open. */
  conHorario: boolean
  abierto: boolean
  /** When it opens next, if closed: days from today and the time. */
  abre?: { dias: number; dia: string; hora: string }
  /** Today is one of the closed days. */
  feriado?: DiaCerrado
}

/** Open or closed now, and when it opens next (looking two weeks ahead). */
export function estadoHorario(horarios: Horario[], cerrados: DiaCerrado[], ahora: Momento): EstadoHorario {
  if (!horarios.length) return { conHorario: false, abierto: true }
  const cerrado = new Map(cerrados.map((c) => [c.fecha, c]))
  const delDia = (semana: number) => horarios.filter((h) => h.semana === semana).sort((a, b) => a.desde - b.desde)
  const feriado = cerrado.get(ahora.dia)
  const abierto = !feriado && delDia(ahora.semana).some((h) => h.desde <= ahora.minutos && ahora.minutos < h.hasta)
  if (abierto) return { conHorario: true, abierto }
  for (let k = 0; k < 15; k++) {
    const dia = sumarDias(ahora.dia, k)
    if (cerrado.has(dia)) continue
    const h = delDia(semanaDe(dia)).find((x) => k > 0 || x.desde > ahora.minutos)
    if (h) return { conHorario: true, abierto, abre: { dias: k, dia, hora: horaDe(h.desde) }, feriado }
  }
  return { conHorario: true, abierto, feriado }
}

// ── Promos and sale prices ──────────────────────────────────────────────────

export interface Promo {
  id: string
  titulo: string
  texto: string
  producto: string
  desde: string
  hasta: string
  activa: boolean
}

/** Whether `dia` is between `desde` and `hasta` (either may be empty: no limit). */
export const enFechas = (dia: string, desde: string, hasta: string) => (!desde || desde <= dia) && (!hasta || dia <= hasta)
export const promosDeHoy = (promos: Promo[], dia: string) => promos.filter((p) => p.activa && (p.titulo || p.texto) && enFechas(dia, p.desde, p.hasta))

/** A product's price on `dia`: its sale price while the sale lasts, else its own. */
export function precioEn(p: { precio: number; oferta: number; ofertaHasta: string }, dia: string) {
  return p.oferta > 0 && p.oferta < p.precio && (!p.ofertaHasta || dia <= p.ofertaHasta) ? p.oferta : p.precio
}

// ── What an order costs ─────────────────────────────────────────────────────

export interface Zona {
  id: string
  nombre: string
  costo: number
  orden: number
}

export interface Cupon {
  id: string
  codigo: string
  tipo: 'porcentaje' | 'fijo'
  /** A percentage (1 to 100) or pesos, by `tipo`. */
  valor: number
  minimo: number
  vence: string
  maxUsos: number
  activo: boolean
}

/** Why a coupon did not apply. `pendiente`: the customer's side, which cannot read the coupons. */
export type MotivoCupon = '' | 'pendiente' | 'noExiste' | 'inactivo' | 'vencido' | 'minimo' | 'agotado'

export const normalizarCupon = (x: unknown) =>
  (typeof x === 'string' ? x : '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 24)

export interface Cuenta {
  subtotal: number
  /** The delivery cost; null when it is agreed later (no zone, or "a coordinar"). */
  envio: number | null
  zona: string
  /** Signed: below zero a discount for the payment method, above a surcharge. */
  ajustePago: number
  porcentajePago: number
  cupon: string
  descuentoCupon: number
  cuponMotivo: MotivoCupon
  total: number
}

const redondo = (n: number) => Math.round(n)

/**
 * The order's total from the shop's own data: the subtotal of its lines, the coupon (from the
 * seller's coupons, `cupones`; undefined on the customer's side, which cannot read them), the
 * payment method's discount or surcharge on what is left, and the zone's delivery cost.
 * `usos` counts the coupon's uses in other taken orders (the seller's own record, never the customer's row).
 */
export function cuentaDe(
  pedido: { subtotal: number; entrega: string; zona: string; pago: string; cupon: string },
  tienda: { zonas: Zona[]; ajustesPago: Record<string, number> },
  cupones: Cupon[] | undefined,
  { dia, usos = () => 0 }: { dia: string; usos?: (codigo: string) => number },
): Cuenta {
  const subtotal = Math.max(0, pedido.subtotal)
  const codigo = normalizarCupon(pedido.cupon)
  let descuentoCupon = 0
  let cuponMotivo: MotivoCupon = ''
  if (codigo) {
    const c = cupones?.find((x) => x.codigo === codigo)
    if (!cupones) cuponMotivo = 'pendiente'
    else if (!c) cuponMotivo = 'noExiste'
    else if (!c.activo) cuponMotivo = 'inactivo'
    else if (c.vence && dia > c.vence) cuponMotivo = 'vencido'
    else if (c.minimo > 0 && subtotal < c.minimo) cuponMotivo = 'minimo'
    else if (c.maxUsos > 0 && usos(codigo) >= c.maxUsos) cuponMotivo = 'agotado'
    else descuentoCupon = Math.min(subtotal, c.tipo === 'porcentaje' ? redondo((subtotal * Math.min(100, c.valor)) / 100) : c.valor)
  }
  const base = subtotal - descuentoCupon
  const porcentajePago = Object.hasOwn(tienda.ajustesPago, pedido.pago) ? tienda.ajustesPago[pedido.pago] : 0
  const ajustePago = redondo((base * porcentajePago) / 100)
  const zona = pedido.entrega === 'envio' ? tienda.zonas.find((z) => z.id === pedido.zona) : undefined
  const envio = pedido.entrega === 'retiro' ? 0 : zona ? zona.costo : null
  return { subtotal, envio, zona: zona?.nombre ?? '', ajustePago, porcentajePago, cupon: codigo, descuentoCupon, cuponMotivo, total: Math.max(0, base + ajustePago + (envio ?? 0)) }
}

/** A payment link the shop can show: an https address, nothing else. */
export function linkSeguro(x: unknown): string {
  if (typeof x !== 'string' || x.length > 300) return ''
  try {
    const u = new URL(x.trim())
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''
  } catch {
    return ''
  }
}
