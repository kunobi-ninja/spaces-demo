import * as React from 'react'
import { Foto, Formas, IconoBuscar, IconoCarrito, IconoCompartir, IconoWhatsapp, Marca } from './art'
import { claveLinea, guardarPedido, medir, numeroPedido, opcionesVigentes, partirClave, propio, useCliente, useProductoDelLink, waDe } from './datos'
import type { Categoria, Entrega, Pago, Pedido, Producto, Tienda } from './datos'
import { useContarVisita } from './visitas'

/*
 * The shop a customer opens from the link: search, categories, a product's page with its options
 * (size, colour…), a cart that survives a reload, and the order sent to the seller's WhatsApp. The
 * WhatsApp message is the customer's order and nothing else: no ads, no links but the shop's own.
 */

type W = Record<string, any>
interface Props {
  w: W
  dinero: (pesos: number) => string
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
  n: number
}

const ORDEN: Record<string, number> = { nuevo: 0, disponible: 1, pocas: 2, agotado: 3 }
/** "Talle M · Color Negro". */
const textoOpciones = (p: Producto, elegidas: string[]) =>
  p.opciones
    .map((o, i) => (elegidas[i] ? `${o.nombre} ${elegidas[i]}` : ''))
    .filter(Boolean)
    .join(' · ')

/** The WhatsApp message: itemized, with total, delivery, payment and name. Nothing else. */
export function mensajePedido(w: W, dinero: (n: number) => string, tienda: Tienda, pedido: Pedido, nombre: string) {
  const m = w.msg
  const lineas = pedido.items.map((it) => m.line({ n: it.n, name: it.nombre, options: it.opciones ? ` (${it.opciones})` : '', price: dinero(it.precio * it.n) }))
  const entrega = pedido.entrega === 'envio' ? m.shippingTo({ address: pedido.direccion }) : m.pickup
  return [
    m.hello({ shop: tienda.nombre, number: pedido.numero }),
    '',
    ...lineas,
    '',
    m.total({ total: dinero(pedido.total) }),
    m.delivery({ delivery: entrega }),
    m.payment({ payment: propio(w.pay, pedido.pago) ?? pedido.pago }),
    m.name({ name: nombre }),
    ...(pedido.nota ? [m.note({ note: pedido.nota })] : []),
  ].join('\n')
}

function Estado({ estado, w }: { estado: string; w: W }) {
  if (estado === 'disponible') return null
  return <span className={`td-chip td-chip-${estado}`}>{w.status[estado]}</span>
}

export function Shop({ w, dinero, tienda, productos: todos, categorias, vendedor, cerrado, onDesbloquear }: Props) {
  const { yo, carrito, setCarrito, puedeGuardar, datosCliente, setDatosCliente } = useCliente()
  const { item: detalle, setItem: setDetalle, linkTo, from: origen } = useProductoDelLink()

  const [cat, setCat] = React.useState<string | null>(null)
  const [q, setQ] = React.useState('')
  const [orden, setOrden] = React.useState('destacados')
  const [abierto, setAbierto] = React.useState(false)
  const [paso, setPaso] = React.useState<'carrito' | 'datos' | 'listo'>('carrito')
  const [error, setError] = React.useState('')
  const [listo, setListo] = React.useState<{ numero: string; texto: string; guardado: boolean; pago: Pago } | null>(null)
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
    if (orden === 'menor') return [...r].sort((a, b) => a.precio - b.precio)
    if (orden === 'mayor') return [...r].sort((a, b) => b.precio - a.precio)
    return [...r].sort((a, b) => (ORDEN[a.estado] ?? 1) - (ORDEN[b.estado] ?? 1) || a.orden - b.orden)
  }, [productos, cat, q, orden])
  const destacado = productos.find((p) => p.estado === 'nuevo' && p.foto) ?? productos.find((p) => p.foto)

  // A kept cart can name what is gone since: a product no longer shown is dropped; a sold-out product
  // or option stays in the cart with a note, out of the order and its total, until it is removed.
  const enElCarrito: Linea[] = Object.entries(carrito)
    .map(([clave, n]) => ({ clave, n, ...partirClave(clave) }))
    .flatMap((l) => {
      const p = porId.get(l.id)
      return p ? [{ clave: l.clave, p, elegidas: l.elegidas, n: l.n }] : []
    })
  const sePuede = (l: Linea) => l.p.estado !== 'agotado' && opcionesVigentes(l.p, l.elegidas)
  const lineas = enElCarrito.filter(sePuede)
  const sinStock = enElCarrito.filter((l) => !sePuede(l))
  const unidades = lineas.reduce((s, l) => s + l.n, 0)
  const total = lineas.reduce((s, l) => s + l.p.precio * l.n, 0)
  const enCarrito = (id: string) => lineas.filter((l) => l.p.id === id).reduce((s, l) => s + l.n, 0)

  const sumar = (clave: string, n: number) => setCarrito((c) => ({ ...c, [clave]: Math.max(0, (c[clave] ?? 0) + n) }))
  const agregar = (p: Producto, elegidas: string[], n = 1) => {
    sumar(claveLinea(p.id, elegidas), n)
    medir('AddToCart', { content_ids: [p.id], content_name: p.nombre, value: p.precio * n, num_items: n })
  }
  const irA = (c: string | null) => {
    setCat(c)
    listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const abrirCarrito = () => {
    setAbierto(true)
    setPaso('carrito')
  }

  const datos = {
    nombre: datosCliente.nombre ?? '',
    telefono: datosCliente.telefono ?? '',
    entrega: (tienda.entregas.includes(datosCliente.entrega as Entrega) ? datosCliente.entrega : tienda.entregas[0]) as Entrega,
    direccion: datosCliente.direccion ?? '',
    pago: (tienda.pagos.includes(datosCliente.pago as Pago) ? datosCliente.pago : tienda.pagos[0]) as Pago,
    nota: datosCliente.nota ?? '',
  }
  const cambiar = (campo: string, valor: string) => setDatosCliente((d) => ({ ...d, [campo]: valor }))

  const confirmar = async () => {
    setError('')
    if (!datos.nombre.trim() || !datos.telefono.trim()) return setError(w.needName)
    if (datos.entrega === 'envio' && !datos.direccion.trim()) return setError(w.needAddress)
    const ahora = new Date()
    const pedido: Pedido = {
      id: `${yo}:${ahora.getTime().toString(36)}`,
      numero: numeroPedido(ahora),
      fecha: ahora.toISOString(),
      items: lineas.map((l) => ({
        id: l.p.id,
        nombre: l.p.nombre,
        opciones: textoOpciones(l.p, l.elegidas),
        valores: l.elegidas.map((v, i) => l.p.opciones[i].crudos[l.p.opciones[i].valores.indexOf(v)] ?? v),
        n: l.n,
        precio: l.p.precio,
      })),
      total,
      pago: datos.pago,
      entrega: datos.entrega,
      direccion: datos.entrega === 'envio' ? datos.direccion.trim() : '',
      nota: datos.nota.trim(),
    }
    const guardado = puedeGuardar
      ? await guardarPedido(yo, pedido, { nombre: datos.nombre.trim(), telefono: datos.telefono.trim(), entrega: datos.entrega, direccion: pedido.direccion, pago: datos.pago })
      : false
    // Without the order book (a copy of the page, or an older link), WhatsApp still carries the order.
    if (!guardado && puedeGuardar && !tienda.whatsapp) return setError(w.notSaved)
    medir('InitiateCheckout', { content_ids: pedido.items.map((it) => it.id).slice(0, 20), value: total, num_items: unidades })
    setListo({ numero: pedido.numero, texto: mensajePedido(w, dinero, tienda, pedido, datos.nombre.trim()), guardado, pago: datos.pago })
    setPaso('listo')
    setCarrito({})
    cambiar('nota', '')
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
          <button className="td-btn td-btn-acento td-carrito-btn" onClick={abrirCarrito} aria-label={w.cartCount({ count: unidades })}>
            <IconoCarrito />
            <span className="td-solo-ancho">{w.cart}</span>
            {unidades > 0 && <span className="td-n">{unidades}</span>}
          </button>
        </div>
      </header>

      <div className="td-wrap">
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
                <b>{dinero(destacado.precio)}</b>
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
              {tienda.retiroNota}
            </li>
          )}
          <li>
            <b>{w.perkPay}</b>
            {tienda.pagos.map((x) => w.pay[x]).join(' · ')}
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
                    <span className="td-precio">{dinero(x.precio)}</span>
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
          {w.cartBar({ count: unidades, total: dinero(total) })}
        </button>
      )}

      {p && <Detalle key={p.id} p={p} w={w} dinero={dinero} tienda={tienda} vendedor={vendedor} share={linkTo(p.id)} onClose={() => setDetalle(null)} onAdd={agregar} onCart={abrirCarrito} />}

      {abierto && (
        <>
          <div className="td-velo" onClick={cerrar} />
          <aside className="td-lateral" role="dialog" aria-modal="true" aria-label={w.cartTitle}>
            <div className="td-cab">
              <h3>{paso === 'datos' ? w.detailsTitle : paso === 'listo' ? w.doneTitle : w.cartTitle}</h3>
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
                          <button onClick={() => sumar(l.clave, 1)} aria-label={w.more}>
                            +
                          </button>
                        </div>
                      </div>
                      <div className="td-linea-fin">
                        <b>{dinero(l.p.precio * l.n)}</b>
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
                      <span>{w.total}</span>
                      <b>{dinero(total)}</b>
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
                    <input autoComplete="name" value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
                  </label>
                  <label className="td-campo">
                    {w.phone}
                    <input inputMode="tel" autoComplete="tel" value={datos.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
                  </label>
                  <fieldset className="td-opciones">
                    <legend>{w.delivery}</legend>
                    {tienda.entregas.map((e) => (
                      <label key={e} className={datos.entrega === e ? 'on' : ''}>
                        <input type="radio" name="entrega" checked={datos.entrega === e} onChange={() => cambiar('entrega', e)} />
                        <span>
                          <b>{e === 'envio' ? w.shipping : w.pickup}</b>
                          <small>{e === 'envio' ? tienda.envioNota : tienda.retiroNota}</small>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  {datos.entrega === 'envio' && (
                    <label className="td-campo">
                      {w.address}
                      <input autoComplete="street-address" value={datos.direccion} onChange={(e) => cambiar('direccion', e.target.value)} />
                    </label>
                  )}
                  <fieldset className="td-opciones">
                    <legend>{w.payment}</legend>
                    {tienda.pagos.map((x) => (
                      <label key={x} className={datos.pago === x ? 'on' : ''}>
                        <input type="radio" name="pago" checked={datos.pago === x} onChange={() => cambiar('pago', x)} />
                        <span>
                          <b>{w.pay[x]}</b>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <label className="td-campo">
                    {w.note}
                    <textarea rows={2} value={datos.nota} onChange={(e) => cambiar('nota', e.target.value)} />
                  </label>
                  {error && (
                    <p className="td-error" role="alert">
                      {error}
                    </p>
                  )}
                </div>
                <div className="td-pie-lat">
                  <div className="td-total">
                    <span>{w.itemsCount({ count: unidades })}</span>
                    <b>{dinero(total)}</b>
                  </div>
                  <div className="td-dos">
                    <button className="td-btn td-btn-linea" onClick={() => setPaso('carrito')}>
                      {w.back}
                    </button>
                    <button className="td-btn td-btn-acento" onClick={confirmar}>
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
                </div>
              </div>
            )}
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
  vendedor,
  share,
  onClose,
  onAdd,
  onCart,
}: {
  p: Producto
  w: W
  dinero: (n: number) => string
  tienda: Tienda
  vendedor: boolean
  share?: string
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
  const [n, setN] = React.useState(1)
  const [agregado, setAgregado] = React.useState(false)
  const falta = p.opciones.findIndex((_, i) => !elegidas[i])
  const agotado = p.estado === 'agotado'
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
          <span className="td-precio td-precio-grande">{dinero(p.precio)}</span>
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
                      disabled={sin || agotado}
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
              <button onClick={() => setN(n + 1)} aria-label={w.more}>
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
              {agotado ? w.soldOut : falta >= 0 ? w.choosePrompt({ option: p.opciones[falta].nombre.toLocaleLowerCase() }) : w.addToCart({ total: dinero(p.precio * n) })}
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
