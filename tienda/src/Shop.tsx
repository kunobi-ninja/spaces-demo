import * as React from 'react'
import { Foto, Formas, IconoBuscar, IconoCarrito, IconoCompartir, IconoWhatsapp, Marca } from './art'
import { MAX_UNIDADES, POCAS, claveLinea, guardarPedido, leerCumple, leerPedidos, maxUnidades, medir, momentoDe, numeroPedido, opcionesVigentes, partirClave, propio, useCliente, useProductoDelLink, waDe } from './datos'
import type { Categoria, Entrega, Pago, Pedido, Producto, Seguimiento, Tienda } from './datos'
import { cuentaDe, estadoHorario, momentoEn, normalizarCupon, promosDeHoy } from './reglas'
import type { Cuenta, EstadoHorario } from './reglas'
import { useContarVisita } from './visitas'

/*
 * The shop a customer opens from the link: search, categories, promos, a product's page with its
 * options (size, colour…), a cart that survives a reload, delivery, payment and a coupon, the order
 * sent to the seller's WhatsApp, and "My order", where the customer follows it. The WhatsApp message
 * is the customer's order and nothing else: no ads, no links but the shop's own.
 *
 * What this page adds up (delivery, discounts, the total) is what the customer is told; the seller's
 * panel works every order out again from the shop's own data. A coupon is only checked there: the
 * coupons are the seller's, and a customer's page cannot read them.
 */

type W = Record<string, any>
interface Props {
  w: W
  dinero: (pesos: number) => string
  locale: string
  tienda: Tienda
  productos: Producto[]
  categorias: Categoria[]
  vendedor: boolean
  cerrado: boolean
  onDesbloquear?: () => void
}

interface Linea {
  clave: string
  p: Producto
  elegidas: string[]
  /** The chosen values as the catalog stores them. */
  crudas: string[]
  n: number
  /** Units that can be ordered: what is left, or `MAX_UNIDADES` when not counted. */
  max: number
}

/** The time where the shop is, again every minute (hours and promos follow it). */
function useAhora(zona: string) {
  const [, set] = React.useState(0)
  React.useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), 60_000)
    return () => clearInterval(t)
  }, [])
  return momentoEn(zona)
}

/** «hoy a las 16:00», «mañana a las 10:00», «el lunes a las 10:00». */
export function cuandoAbre(w: W, h: EstadoHorario, locale: string) {
  if (!h.abre) return w.openLater
  if (h.abre.dias === 0) return w.openToday({ time: h.abre.hora })
  if (h.abre.dias === 1) return w.openTomorrow({ time: h.abre.hora })
  const day = new Date(`${h.abre.dia}T12:00:00Z`).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' })
  return w.openOn({ day, time: h.abre.hora })
}

/** A price, with the product's own price struck through while it is on sale. */
function Precio({ p, dinero, w, className = 'td-precio', n = 1 }: { p: Producto; dinero: (n: number) => string; w: W; className?: string; n?: number }) {
  return (
    <span className={className}>
      {p.vale < p.precio && (
        <s className="td-antes">
          <span className="td-sr">{w.was} </span>
          {dinero(p.precio * n)}
        </s>
      )}
      {dinero(p.vale * n)}
    </span>
  )
}

const ORDEN: Record<string, number> = { nuevo: 0, disponible: 1, pocas: 2, agotado: 3 }
/** "Talle M · Color Negro". */
const textoOpciones = (p: Producto, elegidas: string[]) =>
  p.opciones
    .map((o, i) => (elegidas[i] ? `${o.nombre} ${elegidas[i]}` : ''))
    .filter(Boolean)
    .join(' · ')

/** The lines under the subtotal: coupon, payment discount or surcharge, delivery. */
export function renglonesCuenta(w: W, dinero: (n: number) => string, c: Cuenta, pago: string) {
  const r: { id: string; texto: string; valor: string }[] = []
  if (c.cupon) {
    r.push({
      id: 'cupon',
      texto: w.couponLine({ code: c.cupon }),
      valor: c.descuentoCupon > 0 ? `−${dinero(c.descuentoCupon)}` : (propio(w.couponWhy, c.cuponMotivo || 'pendiente') ?? ''),
    })
  }
  if (c.ajustePago) {
    const metodo = propio(w.pay, pago) ?? pago
    r.push({
      id: 'pago',
      texto: c.ajustePago < 0 ? w.payDiscount({ pct: -c.porcentajePago, method: metodo }) : w.paySurcharge({ pct: c.porcentajePago, method: metodo }),
      valor: c.ajustePago < 0 ? `−${dinero(-c.ajustePago)}` : `+${dinero(c.ajustePago)}`,
    })
  }
  r.push({ id: 'envio', texto: c.zona ? w.shippingZone({ zone: c.zona }) : w.shippingCost, valor: c.envio === null ? w.toAgree : c.envio === 0 ? w.free : dinero(c.envio) })
  return r
}

/** The WhatsApp message: itemized, with the total worked out, delivery, payment and name. Nothing else. */
export function mensajePedido(w: W, dinero: (n: number) => string, tienda: Tienda, pedido: Pedido, cuenta: Cuenta, nombre: string) {
  const m = w.msg
  const lineas = pedido.items.map((it) => m.line({ n: it.n, name: it.nombre, options: it.opciones ? ` (${it.opciones})` : '', price: dinero(it.precio * it.n) }))
  const entrega = pedido.entrega === 'envio' ? m.shippingTo({ address: [pedido.direccion, cuenta.zona].filter(Boolean).join(' · ') }) : pedido.entrega === 'retiro' ? m.pickup : m.toAgree
  const renglones = renglonesCuenta(w, dinero, cuenta, pedido.pago).filter((r) => r.id !== 'envio' || pedido.entrega === 'envio')
  return [
    m.hello({ shop: tienda.nombre, number: pedido.numero }),
    '',
    ...lineas,
    '',
    m.subtotal({ total: dinero(cuenta.subtotal) }),
    ...renglones.map((r) => `${r.texto}: ${r.valor}`),
    m.total({ total: dinero(cuenta.total) }),
    m.delivery({ delivery: entrega }),
    m.payment({ payment: propio(w.pay, pedido.pago) ?? pedido.pago }),
    ...(pedido.pago === 'link' && tienda.linkPago ? [m.payLink({ link: tienda.linkPago })] : []),
    m.name({ name: nombre }),
    ...(pedido.nota ? [m.note({ note: pedido.nota })] : []),
    ...(pedido.abrir ? [m.whenOpen] : []),
  ].join('\n')
}

function Estado({ estado, w }: { estado: string; w: W }) {
  if (estado === 'disponible') return null
  return <span className={`td-chip td-chip-${estado}`}>{w.status[estado]}</span>
}

export function Shop({ w, dinero, locale, tienda, productos: todos, categorias, vendedor, cerrado, onDesbloquear }: Props) {
  const { yo, fila, carrito, setCarrito, puedeGuardar, datosCliente, setDatosCliente, seguimiento } = useCliente()
  const { item: detalle, setItem: setDetalle, linkTo, from: origen } = useProductoDelLink()

  const [cat, setCat] = React.useState<string | null>(null)
  const [q, setQ] = React.useState('')
  const [orden, setOrden] = React.useState('destacados')
  const [abierto, setAbierto] = React.useState(false)
  const [paso, setPaso] = React.useState<'carrito' | 'datos' | 'listo' | 'mios'>('carrito')
  const [error, setError] = React.useState('')
  const [enviando, setEnviando] = React.useState(false)
  const [listo, setListo] = React.useState<{ numero: string; texto: string; guardado: boolean; pago: Pago; total: number } | null>(null)
  const [promoCerrada, setPromoCerrada] = React.useState('')
  const ahora = useAhora(tienda.zonaHoraria)
  const horario = estadoHorario(tienda.horarios, tienda.cerrados, ahora)
  const promos = promosDeHoy(tienda.promos, ahora.dia)
  const [copiado, setCopiado] = React.useState('')
  const listaRef = React.useRef<HTMLElement>(null)

  const productos = React.useMemo(() => todos.filter((p) => p.visible && p.precio > 0), [todos])
  // A Map, not an object: a product id comes from the address (`?item=`) and must never reach `__proto__`.
  const porId = React.useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos])
  useContarVisita({ producto: detalle && porId.has(detalle) ? detalle : null, origen })

  const conProductos = categorias.filter((c) => productos.some((p) => p.categoria === c.id))
  const visibles = React.useMemo(() => {
    const t = q.trim().toLocaleLowerCase()
    const r = productos.filter((p) => (!cat || p.categoria === cat) && (!t || `${p.nombre} ${p.desc}`.toLocaleLowerCase().includes(t)))
    if (orden === 'menor') return [...r].sort((a, b) => a.vale - b.vale)
    if (orden === 'mayor') return [...r].sort((a, b) => b.vale - a.vale)
    return [...r].sort((a, b) => (ORDEN[a.estado] ?? 1) - (ORDEN[b.estado] ?? 1) || a.orden - b.orden)
  }, [productos, cat, q, orden])
  const destacado = productos.find((p) => p.estado === 'nuevo' && p.foto) ?? productos.find((p) => p.foto)

  // A kept cart can name what is gone since: a product no longer shown is dropped; a sold-out product
  // or option stays in the cart with a note, out of the order and its total, until it is removed.
  // A line keeps at most what is left: fewer units left than in the cart, and the order takes those.
  const enElCarrito: Linea[] = Object.entries(carrito)
    .map(([clave, n]) => ({ clave, n, ...partirClave(clave) }))
    .flatMap((l) => {
      const p = porId.get(l.id)
      if (!p) return []
      const crudas = l.elegidas.map((v, i) => p.opciones[i]?.crudos[p.opciones[i].valores.indexOf(v)] ?? v)
      const max = maxUnidades(p, crudas)
      return [{ clave: l.clave, p, elegidas: l.elegidas, crudas, n: Math.min(l.n, max), max }]
    })
  const sePuede = (l: Linea) => l.p.estado !== 'agotado' && l.n > 0 && opcionesVigentes(l.p, l.elegidas)
  const lineas = enElCarrito.filter(sePuede)
  const sinStock = enElCarrito.filter((l) => !sePuede(l))
  const unidades = lineas.reduce((s, l) => s + l.n, 0)
  const subtotal = lineas.reduce((s, l) => s + l.p.vale * l.n, 0)
  const enCarrito = (id: string) => lineas.filter((l) => l.p.id === id).reduce((s, l) => s + l.n, 0)

  const maxDe = (clave: string) => enElCarrito.find((l) => l.clave === clave)?.max ?? MAX_UNIDADES
  // From what the cart shows: a line with more than is left counts what is left, so «one less» takes one off that.
  const sumar = (clave: string, n: number, max = maxDe(clave)) => setCarrito((c) => ({ ...c, [clave]: Math.max(0, Math.min(max, Math.min(max, c[clave] ?? 0) + n)) }))
  const agregar = (p: Producto, elegidas: string[], n = 1) => {
    const crudas = elegidas.map((v, i) => p.opciones[i]?.crudos[p.opciones[i].valores.indexOf(v)] ?? v)
    sumar(claveLinea(p.id, elegidas), n, maxUnidades(p, crudas))
    medir('AddToCart', { content_ids: [p.id], content_name: p.nombre, value: p.vale * n, num_items: n })
  }
  const irA = (c: string | null) => {
    setCat(c)
    listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const abrirCarrito = () => {
    setAbierto(true)
    setPaso('carrito')
  }

  // The customer's own orders and where each one is: their row, and what the seller wrote for them.
  const misPedidos = React.useMemo(() => {
    const seg = new Map<string, Seguimiento>(seguimiento.map((s) => [s.id, s]))
    const propios = leerPedidos(fila?.pedidos, yo)
    const ids = new Set(propios.map((o) => o.id))
    return [
      ...propios.map((o) => ({ id: o.id, numero: o.numero, fecha: o.fecha, total: o.total, pago: o.pago, entrega: o.entrega, unidades: o.items.reduce((s, it) => s + it.n, 0), seg: seg.get(o.id) })),
      ...seguimiento.filter((s) => !ids.has(s.id)).map((s) => ({ id: s.id, numero: s.numero, fecha: s.fecha, total: s.total, pago: '', entrega: s.entrega, unidades: 0, seg: s })),
    ]
      .sort((a, b) => momentoDe(b.fecha) - momentoDe(a.fecha))
      .slice(0, 20)
  }, [fila, yo, seguimiento])

  const datos = {
    nombre: datosCliente.nombre ?? '',
    telefono: datosCliente.telefono ?? '',
    entrega: (tienda.entregas.includes(datosCliente.entrega as Entrega) ? datosCliente.entrega : tienda.entregas[0]) as Entrega,
    zona: tienda.zonas.some((z) => z.id === datosCliente.zona) ? datosCliente.zona : '',
    direccion: datosCliente.direccion ?? '',
    pago: (tienda.pagos.includes(datosCliente.pago as Pago) ? datosCliente.pago : tienda.pagos[0]) as Pago,
    cupon: normalizarCupon(datosCliente.cupon),
    cumple: leerCumple(datosCliente.cumple),
    nota: datosCliente.nota ?? '',
  }
  const cambiar = (campo: string, valor: string) => setDatosCliente((d) => ({ ...d, [campo]: valor }))
  // The birthday as chosen so far, `MM-DD` with either part still empty: a day alone does not pick a month.
  const [cumpleMes, cumpleDia] = [/^(0[1-9]|1[0-2])-/, /-(0[1-9]|[12]\d|3[01])$/].map((r) => (datosCliente.cumple ?? '').match(r)?.[1] ?? '')
  const diasDelMes = cumpleMes ? new Date(Date.UTC(2024, Number(cumpleMes), 0)).getUTCDate() : 31
  const cuenta = cuentaDe({ subtotal, entrega: datos.entrega, zona: datos.zona, pago: datos.pago, cupon: datos.cupon }, tienda, undefined, { dia: ahora.dia })
  const sinPedidos = horario.conHorario && !horario.abierto && !tienda.aceptaCerrado

  const confirmar = async () => {
    if (enviando) return
    setError('')
    // Everything in the cart ran out while the customer wrote their details: nothing to order.
    if (!lineas.length) return setPaso('carrito')
    if (sinPedidos) return setError(w.closedNoOrders({ when: cuandoAbre(w, horario, locale) }))
    if (!datos.nombre.trim() || !datos.telefono.trim()) return setError(w.needName)
    if (datos.telefono.replace(/\D/g, '').length < 8) return setError(w.needPhone)
    if (datos.entrega === 'envio' && tienda.zonas.length && !datos.zona) return setError(w.needZone)
    if (datos.entrega === 'envio' && !datos.direccion.trim()) return setError(w.needAddress)
    const fecha = new Date()
    const pedido: Pedido = {
      id: `${yo}:${fecha.getTime().toString(36)}`,
      numero: numeroPedido(fecha),
      fecha: fecha.toISOString(),
      items: lineas.map((l) => ({
        id: l.p.id,
        nombre: l.p.nombre,
        opciones: textoOpciones(l.p, l.elegidas),
        valores: l.crudas,
        n: l.n,
        precio: l.p.vale,
      })),
      subtotal,
      envio: cuenta.envio,
      total: cuenta.total,
      pago: datos.pago,
      entrega: datos.entrega,
      zona: datos.entrega === 'envio' ? datos.zona : '',
      direccion: datos.entrega === 'envio' ? datos.direccion.trim() : '',
      cupon: datos.cupon,
      nota: datos.nota.trim(),
      abrir: horario.conHorario && !horario.abierto,
    }
    setEnviando(true)
    const guardado = puedeGuardar
      ? await guardarPedido(yo, pedido, { nombre: datos.nombre.trim(), telefono: datos.telefono.trim(), entrega: datos.entrega, direccion: pedido.direccion, pago: datos.pago, cumple: datos.cumple }).finally(() => setEnviando(false))
      : (setEnviando(false), false)
    // Without the order book (a copy of the page, or an older link), WhatsApp still carries the order.
    if (!guardado && puedeGuardar && !tienda.whatsapp) return setError(w.notSaved)
    medir('InitiateCheckout', { content_ids: pedido.items.map((it) => it.id).slice(0, 20), value: cuenta.total, num_items: unidades })
    setListo({ numero: pedido.numero, texto: mensajePedido(w, dinero, tienda, pedido, cuenta, datos.nombre.trim()), guardado, pago: datos.pago, total: cuenta.total })
    setPaso('listo')
    setCarrito({})
    cambiar('nota', '')
    cambiar('cupon', '')
  }

  const cerrar = () => {
    setAbierto(false)
    if (paso === 'listo') {
      setPaso('carrito')
      setListo(null)
    }
  }
  const copiar = (txt: string, que: string) => {
    void navigator.clipboard?.writeText(txt)
    setCopiado(que)
    setTimeout(() => setCopiado(''), 1800)
  }

  if (cerrado && !productos.length) {
    return (
      <div className="td-tienda td-centro">
        <p>{w.closed}</p>
      </div>
    )
  }

  const p = detalle ? porId.get(detalle) : undefined
  return (
    <div className="td-tienda">
      <header className="td-top">
        <div className="td-wrap">
          <button className="td-logo" onClick={() => irA(null)} aria-label={w.home}>
            <Marca nombre={tienda.nombre} size={36} />
            <span>{tienda.nombre}</span>
          </button>
          <label className="td-buscar">
            <IconoBuscar />
            <input
              type="search"
              placeholder={w.search}
              aria-label={w.search}
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                listaRef.current?.scrollIntoView({ block: 'start' })
              }}
            />
          </label>
          {misPedidos.length > 0 && (
            <button
              className="td-btn td-btn-linea"
              onClick={() => {
                setAbierto(true)
                setPaso('mios')
              }}
            >
              {w.myOrders}
            </button>
          )}
          <button className="td-btn td-btn-acento td-carrito-btn" onClick={abrirCarrito} aria-label={w.cartCount({ count: unidades })}>
            <IconoCarrito />
            <span className="td-solo-ancho">{w.cart}</span>
            {unidades > 0 && <span className="td-n">{unidades}</span>}
          </button>
        </div>
      </header>

      <div className="td-wrap">
        {horario.conHorario && !horario.abierto && (
          <p className="td-horario" role="status">
            <b>
              {horario.feriado ? w.closedToday : w.closedNow} · {w.weOpen({ when: cuandoAbre(w, horario, locale) })}
            </b>
            <span>{tienda.aceptaCerrado ? w.closedTakeOrders : w.closedNoOrdersShort}</span>
          </p>
        )}
        {promos
          .filter((x) => x.id !== promoCerrada)
          .slice(0, 1)
          .map((x) => {
            const prod = porId.get(x.producto)
            return (
              <aside key={x.id} className="td-promo" aria-label={w.promo}>
                <div>
                  <b>{x.titulo}</b>
                  {x.texto && <p>{x.texto}</p>}
                  {x.hasta && <small>{w.promoUntil({ date: new Date(`${x.hasta}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }) })}</small>}
                </div>
                {prod && (
                  <button className="td-btn td-btn-tinta" onClick={() => setDetalle(prod.id)}>
                    {w.promoSee}
                  </button>
                )}
                <button className="td-x" onClick={() => setPromoCerrada(x.id)} aria-label={w.promoHide}>
                  ×
                </button>
              </aside>
            )
          })}
        <section className="td-hero">
          <Formas />
          <div className="td-hero-txt">
            <h1>{tienda.nombre}</h1>
            {tienda.lema && <p>{tienda.lema}</p>}
            <div className="td-acciones">
              <button className="td-btn td-btn-acento" onClick={() => irA(null)}>
                {w.heroCta}
              </button>
              {tienda.instagram && (
                <a className="td-btn td-btn-linea" href={`https://instagram.com/${tienda.instagram}`} target="_blank" rel="noreferrer">
                  @{tienda.instagram}
                </a>
              )}
            </div>
          </div>
          {destacado && (
            <button className="td-hero-foto" onClick={() => setDetalle(destacado.id)}>
              <Foto p={destacado} w={w} />
              <span className="td-hero-precio">
                <small>{destacado.nombre}</small>
                <Precio p={destacado} dinero={dinero} w={w} className="td-precio-chico" />
              </span>
            </button>
          )}
        </section>

        <ul className="td-ventajas">
          {tienda.entregas.includes('envio') && (
            <li>
              <b>{w.perkShipping}</b>
              {tienda.envioNota}
            </li>
          )}
          {tienda.entregas.includes('retiro') && (
            <li>
              <b>{w.perkPickup}</b>
              {[tienda.retiroDireccion, tienda.retiroNota].filter(Boolean).join(' · ')}
            </li>
          )}
          <li>
            <b>{w.perkPay}</b>
            {tienda.pagos.map((x) => (tienda.ajustesPago[x] < 0 ? `${w.pay[x]} (${w.offShort({ pct: -tienda.ajustesPago[x] })})` : w.pay[x])).join(' · ')}
          </li>
          <li>
            <b>{w.perkWhatsapp}</b>
            {w.perkWhatsappText}
          </li>
        </ul>

        <section className="td-lista" ref={listaRef}>
          <div className="td-tit">
            <h2>{cat ? conProductos.find((c) => c.id === cat)?.nombre : q ? w.resultsFor({ q }) : w.allProducts}</h2>
            <select value={orden} onChange={(e) => setOrden(e.target.value)} aria-label={w.sortLabel}>
              <option value="destacados">{w.sortFeatured}</option>
              <option value="menor">{w.sortLow}</option>
              <option value="mayor">{w.sortHigh}</option>
            </select>
          </div>
          {conProductos.length > 1 && (
            <nav className="td-cats" aria-label={w.categories}>
              <button className={!cat ? 'on' : ''} onClick={() => setCat(null)}>
                {w.all}
              </button>
              {conProductos.map((c) => (
                <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(cat === c.id ? null : c.id)}>
                  {c.nombre}
                </button>
              ))}
            </nav>
          )}
          <div className="td-grid">
            {visibles.map((x) => {
              const n = enCarrito(x.id)
              const agotado = x.estado === 'agotado'
              return (
                <article key={x.id} className={`td-card td-prod ${agotado ? 'td-agotado' : ''}`}>
                  <button className="td-prod-abrir" onClick={() => setDetalle(x.id)} aria-label={x.nombre}>
                    <span className="td-prod-ph">
                      <Foto p={x} vendedor={vendedor} w={w} />
                      <Estado estado={x.estado} w={w} />
                    </span>
                    <span className="td-prod-nombre">{x.nombre}</span>
                    <Precio p={x} dinero={dinero} w={w} />
                    {!agotado && x.stock !== null && x.stock <= POCAS && <span className="td-quedan">{w.left({ count: x.stock })}</span>}
                    {x.opciones.length > 0 && (
                      <span className="td-prod-ops">{x.opciones.map((o) => w.optionCount({ count: o.valores.length, option: o.nombre.toLocaleLowerCase() })).join(' · ')}</span>
                    )}
                  </button>
                  <button className={`td-btn ${n ? 'td-btn-linea' : 'td-btn-tinta'} td-prod-add`} disabled={agotado} onClick={() => (x.opciones.length ? setDetalle(x.id) : agregar(x, []))}>
                    {agotado ? w.soldOut : n ? w.inCart({ count: n }) : x.opciones.length ? w.choose : w.add}
                  </button>
                </article>
              )
            })}
          </div>
          {visibles.length === 0 && <p className="td-vacio">{productos.length ? w.noResults : w.noProducts}</p>}
          {(cat || q) && visibles.length > 0 && (
            <button
              className="td-btn td-btn-linea td-ver-todo"
              onClick={() => {
                setCat(null)
                setQ('')
              }}
            >
              {w.seeAll}
            </button>
          )}
        </section>

        <section className="td-como">
          <h2>{w.howTitle}</h2>
          <ol>
            {w.how.map((t: string, i: number) => (
              <li key={i}>
                <span>{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <footer className="td-pie">
        <div className="td-wrap">
          <span className="td-logo">
            <Marca nombre={tienda.nombre} size={30} />
            <span>{tienda.nombre}</span>
          </span>
          {tienda.instagram && <span>Instagram @{tienda.instagram}</span>}
          {onDesbloquear && (
            <button className="td-acceso" onClick={onDesbloquear}>
              {w.sellerAccess}
            </button>
          )}
        </div>
      </footer>

      {unidades > 0 && !abierto && !p && (
        <button className="td-flotante td-btn td-btn-acento" onClick={abrirCarrito}>
          <IconoCarrito />
          {w.cartBar({ count: unidades, total: dinero(subtotal) })}
        </button>
      )}

      {p && <Detalle key={p.id} p={p} w={w} dinero={dinero} tienda={tienda} locale={locale} vendedor={vendedor} share={linkTo(p.id)} enCarrito={carrito} onClose={() => setDetalle(null)} onAdd={agregar} onCart={abrirCarrito} />}

      {abierto && (
        <>
          <div className="td-velo" onClick={cerrar} />
          <aside className="td-lateral" role="dialog" aria-modal="true" aria-label={w.cartTitle}>
            <div className="td-cab">
              <h3>{paso === 'datos' ? w.detailsTitle : paso === 'listo' ? w.doneTitle : paso === 'mios' ? w.myOrders : w.cartTitle}</h3>
              <button className="td-x" onClick={cerrar} aria-label={w.close}>
                ×
              </button>
            </div>

            {paso === 'carrito' && (
              <>
                <div className="td-cuerpo">
                  {enElCarrito.length === 0 && (
                    <div className="td-ok">
                      <IconoCarrito />
                      <p>{w.cartEmpty}</p>
                      <button className="td-btn td-btn-acento" onClick={cerrar}>
                        {w.heroCta}
                      </button>
                    </div>
                  )}
                  {lineas.map((l) => (
                    <div className="td-linea" key={l.clave}>
                      <Foto p={l.p} w={w} className="td-mini" />
                      <div>
                        <b>{l.p.nombre}</b>
                        {l.elegidas.length > 0 && <small>{textoOpciones(l.p, l.elegidas)}</small>}
                        <div className="td-cant">
                          <button onClick={() => sumar(l.clave, -1)} aria-label={w.less}>
                            −
                          </button>
                          <span>{l.n}</span>
                          <button onClick={() => sumar(l.clave, 1)} aria-label={w.more} disabled={l.n >= l.max}>
                            +
                          </button>
                        </div>
                        {l.max <= POCAS && <small className="td-quedan">{w.left({ count: l.max })}</small>}
                      </div>
                      <div className="td-linea-fin">
                        <Precio p={l.p} dinero={dinero} w={w} className="td-precio-linea" n={l.n} />
                        <button className="td-link" onClick={() => setCarrito((c) => ({ ...c, [l.clave]: 0 }))}>
                          {w.remove}
                        </button>
                      </div>
                    </div>
                  ))}
                  {sinStock.map((l) => (
                    <div className="td-linea td-linea-sin" key={l.clave}>
                      <Foto p={l.p} w={w} className="td-mini" />
                      <div>
                        <b>{l.p.nombre}</b>
                        {l.elegidas.length > 0 && <small>{textoOpciones(l.p, l.elegidas)}</small>}
                        <small className="td-alerta">{w.lineUnavailable}</small>
                      </div>
                      <div className="td-linea-fin">
                        <button className="td-link" onClick={() => setCarrito((c) => ({ ...c, [l.clave]: 0 }))}>
                          {w.remove}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {lineas.length > 0 && (
                  <div className="td-pie-lat">
                    <div className="td-total">
                      <span>{w.subtotal}</span>
                      <b>{dinero(subtotal)}</b>
                    </div>
                    <p className="td-nota">{w.totalNote}</p>
                    <button className="td-btn td-btn-acento td-ancho" onClick={() => setPaso('datos')}>
                      {w.continue}
                    </button>
                  </div>
                )}
              </>
            )}

            {paso === 'datos' && (
              <>
                <div className="td-cuerpo">
                  <label className="td-campo">
                    {w.name}
                    <input autoComplete="name" maxLength={80} value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
                  </label>
                  <label className="td-campo">
                    {w.phone}
                    <input inputMode="tel" autoComplete="tel" maxLength={40} value={datos.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
                  </label>
                  <fieldset className="td-opciones">
                    <legend>{w.delivery}</legend>
                    {tienda.entregas.map((e) => (
                      <label key={e} className={datos.entrega === e ? 'on' : ''}>
                        <input type="radio" name="entrega" checked={datos.entrega === e} onChange={() => cambiar('entrega', e)} />
                        <span>
                          <b>{e === 'envio' ? w.shipping : e === 'retiro' ? w.pickup : w.toAgreeOption}</b>
                          <small>
                            {e === 'envio'
                              ? tienda.zonas.length
                                ? w.shippingFrom({ price: dinero(Math.min(...tienda.zonas.map((z) => z.costo))) })
                                : tienda.envioNota
                              : e === 'retiro'
                                ? [tienda.retiroDireccion, tienda.retiroNota].filter(Boolean).join(' · ') || w.free
                                : w.toAgreeHelp}
                          </small>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  {datos.entrega === 'envio' && tienda.zonas.length > 0 && (
                    <label className="td-campo">
                      {w.zone}
                      <select value={datos.zona} onChange={(e) => cambiar('zona', e.target.value)}>
                        <option value="">{w.zoneChoose}</option>
                        {tienda.zonas.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.nombre} · {z.costo ? dinero(z.costo) : w.free}
                          </option>
                        ))}
                      </select>
                      {tienda.envioNota && <small>{tienda.envioNota}</small>}
                    </label>
                  )}
                  {datos.entrega === 'envio' && (
                    <label className="td-campo">
                      {w.address}
                      <input autoComplete="street-address" maxLength={200} value={datos.direccion} onChange={(e) => cambiar('direccion', e.target.value)} />
                    </label>
                  )}
                  <fieldset className="td-opciones">
                    <legend>{w.payment}</legend>
                    {tienda.pagos.map((x) => (
                      <label key={x} className={datos.pago === x ? 'on' : ''}>
                        <input type="radio" name="pago" checked={datos.pago === x} onChange={() => cambiar('pago', x)} />
                        <span>
                          <b>{w.pay[x]}</b>
                          {tienda.ajustesPago[x] !== 0 && (
                            <small>{tienda.ajustesPago[x] < 0 ? w.payOff({ pct: -tienda.ajustesPago[x] }) : w.payMore({ pct: tienda.ajustesPago[x] })}</small>
                          )}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <label className="td-campo">
                    {w.coupon}
                    <input
                      autoCapitalize="characters"
                      autoComplete="off"
                      maxLength={24}
                      value={datosCliente.cupon ?? ''}
                      onChange={(e) => cambiar('cupon', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    />
                    {datos.cupon && <small>{w.couponLater}</small>}
                  </label>
                  <fieldset className="td-opciones">
                    <legend>{w.birthday}</legend>
                    <div className="td-dos">
                      <select
                        aria-label={w.birthdayDay}
                        value={cumpleDia}
                        onChange={(e) => cambiar('cumple', `${cumpleMes}-${e.target.value}`)}
                      >
                        <option value="">{w.birthdayDay}</option>
                        {Array.from({ length: diasDelMes }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
                          <option key={d} value={d}>
                            {Number(d)}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={w.birthdayMonth}
                        value={cumpleMes}
                        onChange={(e) => {
                          // A day the new month does not have (31 in February) is chosen again.
                          const dias = e.target.value ? new Date(Date.UTC(2024, Number(e.target.value), 0)).getUTCDate() : 31
                          cambiar('cumple', `${e.target.value}-${Number(cumpleDia) <= dias ? cumpleDia : ''}`)
                        }}
                      >
                        <option value="">{w.birthdayMonth}</option>
                        {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                          <option key={m} value={m}>
                            {new Date(Date.UTC(2026, Number(m) - 1, 15)).toLocaleDateString(locale, { month: 'long', timeZone: 'UTC' })}
                          </option>
                        ))}
                      </select>
                    </div>
                    <small className="td-tenue">{w.birthdayHelp}</small>
                  </fieldset>
                  <label className="td-campo">
                    {w.note}
                    <textarea rows={2} maxLength={500} value={datos.nota} onChange={(e) => cambiar('nota', e.target.value)} />
                  </label>
                  {horario.conHorario && !horario.abierto && (
                    <p className="td-aviso" role="status">
                      {sinPedidos ? w.closedNoOrders({ when: cuandoAbre(w, horario, locale) }) : w.closedWillPrepare({ when: cuandoAbre(w, horario, locale) })}
                    </p>
                  )}
                  {error && (
                    <p className="td-error" role="alert">
                      {error}
                    </p>
                  )}
                </div>
                <div className="td-pie-lat">
                  <dl className="td-cuenta">
                    <div>
                      <dt>{w.itemsCount({ count: unidades })}</dt>
                      <dd>{dinero(cuenta.subtotal)}</dd>
                    </div>
                    {renglonesCuenta(w, dinero, cuenta, datos.pago)
                      .filter((r) => r.id !== 'envio' || datos.entrega === 'envio')
                      .map((r) => (
                        <div key={r.id}>
                          <dt>{r.texto}</dt>
                          <dd>{r.valor}</dd>
                        </div>
                      ))}
                  </dl>
                  <div className="td-total">
                    <span>{w.total}</span>
                    <b>{dinero(cuenta.total)}</b>
                  </div>
                  <div className="td-dos">
                    <button className="td-btn td-btn-linea" onClick={() => setPaso('carrito')}>
                      {w.back}
                    </button>
                    <button className="td-btn td-btn-acento" onClick={confirmar} disabled={sinPedidos || enviando} aria-busy={enviando}>
                      {w.confirm}
                    </button>
                  </div>
                </div>
              </>
            )}

            {paso === 'listo' && listo && (
              <div className="td-cuerpo">
                <div className="td-ok">
                  <span className="td-check" aria-hidden="true">
                    ✓
                  </span>
                  <p>
                    {listo.guardado && <>{w.doneSaved({ number: listo.numero })} </>}
                    {w.doneSend}
                  </p>
                  <a className="td-btn td-btn-wa td-ancho" href={`https://wa.me/${waDe(tienda.whatsapp)}?text=${encodeURIComponent(listo.texto)}`} target="_blank" rel="noreferrer">
                    <IconoWhatsapp />
                    {w.sendWhatsapp}
                  </a>
                  {!tienda.whatsapp && vendedor && <p className="td-aviso">{w.ownerNoWhatsapp}</p>}
                  <pre className="td-msg">{listo.texto}</pre>
                  <button className="td-btn td-btn-linea" onClick={() => copiar(listo.texto, 'msg')}>
                    {copiado === 'msg' ? w.copied : w.copy}
                  </button>
                  {listo.pago === 'link' && tienda.linkPago && (
                    <div className="td-transferir">
                      <b>{w.payLinkTitle({ total: dinero(listo.total) })}</b>
                      <a className="td-btn td-btn-acento" href={tienda.linkPago} target="_blank" rel="noreferrer noopener">
                        {w.payWithLink}
                      </a>
                      <small>{w.payLinkNote}</small>
                    </div>
                  )}
                  {listo.pago === 'transferencia' && tienda.alias && (
                    <div className="td-transferir">
                      <b>{w.transferTitle}</b>
                      <span>
                        {w.alias}: <code>{tienda.alias}</code>
                      </span>
                      {tienda.titular && (
                        <span>
                          {w.holder}: {tienda.titular}
                        </span>
                      )}
                      <button className="td-btn td-btn-linea" onClick={() => copiar(tienda.alias, 'alias')}>
                        {copiado === 'alias' ? w.copied : w.copyAlias}
                      </button>
                      <small>{w.transferAfter}</small>
                    </div>
                  )}
                  {listo.guardado && (
                    <button className="td-btn td-btn-linea" onClick={() => setPaso('mios')}>
                      {w.followOrder}
                    </button>
                  )}
                </div>
              </div>
            )}

            {paso === 'mios' && <MisPedidos w={w} dinero={dinero} locale={locale} tienda={tienda} pedidos={misPedidos} />}
          </aside>
        </>
      )}
    </div>
  )
}

/** A product's own page: picture, price, options to choose, quantity, add and share. */
function Detalle({
  p,
  w,
  dinero,
  tienda,
  locale,
  vendedor,
  share,
  enCarrito,
  onClose,
  onAdd,
  onCart,
}: {
  p: Producto
  w: W
  dinero: (n: number) => string
  tienda: Tienda
  locale: string
  vendedor: boolean
  share?: string
  enCarrito: Record<string, number>
  onClose: () => void
  onAdd: (p: Producto, elegidas: string[], n: number) => void
  onCart: () => void
}) {
  // An option with a single value left is chosen already.
  const [elegidas, setElegidas] = React.useState<string[]>(() =>
    p.opciones.map((o) => {
      const quedan = o.valores.filter((v) => !o.agotadas.includes(v))
      return quedan.length === 1 ? quedan[0] : ''
    }),
  )
  const [elegido, setN] = React.useState(1)
  const [agregado, setAgregado] = React.useState(false)
  const falta = p.opciones.findIndex((_, i) => !elegidas[i])
  // What is left of this choice, less what the cart already has of it.
  const crudas = elegidas.map((v, i) => p.opciones[i].crudos[p.opciones[i].valores.indexOf(v)] ?? v)
  const quedan = maxUnidades(p, crudas.filter(Boolean)) - (falta >= 0 ? 0 : (propio(enCarrito, claveLinea(p.id, elegidas)) ?? 0))
  const agotado = p.estado === 'agotado' || quedan <= 0
  const n = Math.max(1, Math.min(elegido, quedan))
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [onClose])

  return (
    <>
      <div className="td-velo" onClick={onClose} />
      <div className="td-card td-modal" role="dialog" aria-modal="true" aria-label={p.nombre}>
        <button className="td-x td-cerrar" onClick={onClose} aria-label={w.close}>
          ×
        </button>
        <div className="td-modal-foto">
          <Foto p={p} vendedor={vendedor} w={w} />
          <Estado estado={p.estado} w={w} />
        </div>
        <div className="td-modal-info">
          <h2>{p.nombre}</h2>
          <Precio p={p} dinero={dinero} w={w} className="td-precio td-precio-grande" />
          {p.vale < p.precio && p.ofertaHasta && <small className="td-tenue">{w.saleUntil({ date: new Date(`${p.ofertaHasta}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }) })}</small>}
          {!agotado && quedan <= POCAS && <span className="td-quedan">{w.left({ count: quedan })}</span>}
          {p.desc && <p className="td-desc">{p.desc}</p>}
          {p.opciones.map((o, i) => (
            <fieldset key={o.nombre} className="td-elegir">
              <legend>
                {o.nombre}
                {elegidas[i] && <b>: {elegidas[i]}</b>}
              </legend>
              <div>
                {o.valores.map((v) => {
                  const sin = o.agotadas.includes(v)
                  return (
                    <button
                      key={v}
                      className={elegidas[i] === v ? 'on' : ''}
                      disabled={sin || p.estado === 'agotado'}
                      aria-pressed={elegidas[i] === v}
                      title={sin ? w.optionSoldOut({ value: v }) : undefined}
                      onClick={() => {
                        setAgregado(false)
                        setElegidas((e) => e.map((x, k) => (k === i ? v : x)))
                      }}
                    >
                      {v}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}
          {!agotado && (
            <div className="td-cant td-cant-grande" aria-label={w.quantity}>
              <button onClick={() => setN(Math.max(1, n - 1))} aria-label={w.less}>
                −
              </button>
              <span>{n}</span>
              <button onClick={() => setN(n + 1)} aria-label={w.more} disabled={n >= quedan}>
                +
              </button>
            </div>
          )}
          {agregado ? (
            <div className="td-agregado" role="status">
              <span>{w.added}</span>
              <div className="td-dos">
                <button className="td-btn td-btn-linea" onClick={onClose}>
                  {w.keepShopping}
                </button>
                <button
                  className="td-btn td-btn-acento"
                  onClick={() => {
                    onClose()
                    onCart()
                  }}
                >
                  {w.viewCart}
                </button>
              </div>
            </div>
          ) : (
            <button
              className="td-btn td-btn-acento td-ancho"
              disabled={agotado || falta >= 0}
              onClick={() => {
                onAdd(p, elegidas, n)
                setAgregado(true)
              }}
            >
              {p.estado === 'agotado' ? w.soldOut : falta >= 0 ? w.choosePrompt({ option: p.opciones[falta].nombre.toLocaleLowerCase() }) : agotado ? w.noMoreLeft : w.addToCart({ total: dinero(p.vale * n) })}
            </button>
          )}
          {share && (
            <a className="td-btn td-btn-linea" href={`https://wa.me/?text=${encodeURIComponent(w.shareText({ name: p.nombre, shop: tienda.nombre, link: share }))}`} target="_blank" rel="noreferrer">
              <IconoCompartir />
              {w.share}
            </a>
          )}
        </div>
      </div>
    </>
  )
}

/** The steps an order goes through, for its customer; the fourth depends on how it is delivered. */
function pasosDe(estado: string, entrega: string) {
  const cuarto = estado === 'retirar' || (estado !== 'enviado' && entrega === 'retiro') ? 'retirar' : 'enviado'
  return ['nuevo', 'aceptado', 'listo', cuarto, 'entregado']
}

/** "My order": each of the customer's orders and where it is, as the seller set it. */
function MisPedidos({
  w,
  dinero,
  locale,
  tienda,
  pedidos,
}: {
  w: W
  dinero: (n: number) => string
  locale: string
  tienda: Tienda
  pedidos: { id: string; numero: string; fecha: string; total: number; pago: string; entrega: string; unidades: number; seg?: Seguimiento }[]
}) {
  const fecha = (f: string) => (Number.isFinite(Date.parse(f)) ? new Date(f).toLocaleDateString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')
  return (
    <div className="td-cuerpo">
      <p className="td-nota">{w.myOrdersIntro}</p>
      {pedidos.map((o) => {
        const estado = o.seg?.estado ?? 'nuevo'
        const pasos = pasosDe(estado, o.entrega)
        const k = pasos.indexOf(estado)
        const cancelado = estado === 'cancelado'
        return (
          <article key={o.id} className="td-card td-mio" aria-label={w.orderNumber({ number: o.numero })}>
            <header>
              <div>
                <b>{o.numero}</b>
                <small>
                  {fecha(o.fecha)}
                  {o.unidades > 0 && ` · ${w.itemsCount({ count: o.unidades })}`}
                </small>
              </div>
              <b>{dinero(o.seg?.total ?? o.total)}</b>
            </header>
            {cancelado ? (
              <p className="td-alerta">{w.steps.cancelado}</p>
            ) : (
              <ol className="td-pasos-cliente">
                {pasos.map((x, i) => (
                  <li key={x} className={i < k ? 'td-hecho' : i === k ? 'td-ahora' : ''} aria-current={i === k ? 'step' : undefined}>
                    <span aria-hidden="true" />
                    {propio(w.steps, x)}
                  </li>
                ))}
              </ol>
            )}
            {o.seg?.pagado && <small className="td-chip td-chip-nuevo">{w.paid}</small>}
            {!o.seg && <small className="td-tenue">{w.waitingSeller}</small>}
            {o.pago === 'link' && tienda.linkPago && !o.seg?.pagado && !cancelado && (
              <a className="td-btn td-btn-linea" href={tienda.linkPago} target="_blank" rel="noreferrer noopener">
                {w.payWithLink}
              </a>
            )}
          </article>
        )
      })}
    </div>
  )
}
