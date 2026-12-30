import * as React from 'react'
import { edit, useStore, useStoreStatus } from 'kunobi'
import { Foto } from './art'
import { Barras, Campo, Interruptor, cambiarCatalogo, idNuevo, numeroDe } from './controles'
import type { Aviso } from './aviso'
import { PASOS, PEDIDOS, VISITAS, cents, guardarStockValores, leerCarrito, leerPedidos, lista, maxUnidades, precioSugerido, propio, usePedidos, waDe } from './datos'
import type { Categoria, LineaVista, Paso, Producto, Tienda, Tomado } from './datos'
import { cambiarEstado, useLibro } from './libro'
import type { Orden } from './libro'
import { Importar } from './Importar'
import { Promos } from './Promos'
import { renglonesCuenta } from './Shop'
import { Clientes, Ventas } from './Ventas'
import { cierreDe, esDia, horaDe, linkSeguro, minutosDe } from './reglas'
import { dia, resumirVisitas } from './visitas'

/*
 * The seller's side of the same page: orders and their state, products (price, sale, stock, options,
 * photos, a spreadsheet import), sales, customers, promos and coupons, visits, and the shop's own
 * details (delivery zones, hours, payment). Only the seller gets here: in Kunobi, or on the link with
 * the Editor password. Every change goes straight to the stores, and the shop's link shows it at once.
 */

type W = Record<string, any>
export interface PanelProps {
  w: W
  dinero: (pesos: number) => string
  locale: string
  tienda: Tienda
  crudo: any
  hoy: string
  productos: Producto[]
  categorias: Categoria[]
  costos: Record<string, { costo?: number | null }>
  ajustes: { margen: number; redondeo: number }
  seccion: string
  aviso: Aviso
}
type Props = PanelProps

const PERIODO = 30

export function Panel(props: Props) {
  const { seccion } = props
  return (
    <div className="td-panel">
      <div className="td-wrap">
        {seccion === 'pedidos' && <Pedidos {...props} />}
        {seccion === 'productos' && <Productos {...props} />}
        {seccion === 'ventas' && <Ventas {...props} />}
        {seccion === 'clientes' && <Clientes {...props} />}
        {seccion === 'promos' && <Promos {...props} />}
        {seccion === 'visitas' && <Visitas {...props} />}
        {seccion === 'tienda' && <MiTienda {...props} />}
      </div>
    </div>
  )
}

// ── Orders ──────────────────────────────────────────────────────────────────

/** An order's lines, subtotal, coupon, payment, delivery and total, as `t` has them. */
function Lineas({ w, dinero, t }: { w: W; dinero: (pesos: number) => string; t: Tomado }) {
  const p = w.panel
  return (
    <>
      <ul>
        {t.lineas.map((it: LineaVista, i) => (
          <li key={i}>
            <span>
              {it.n} × {it.nombre}
              {it.opciones && <small> ({it.opciones})</small>}
              {it.deCliente && <small className="td-alerta"> · {p.notInCatalog}</small>}
              {it.sinOpcion && <small className="td-alerta"> · {p.optionGone}</small>}
              {it.sinVerificar && <small className="td-alerta"> · {p.optionsUnchecked}</small>}
            </span>
            <span>{dinero(it.precio * it.n)}</span>
          </li>
        ))}
      </ul>
      <dl className="td-cuenta">
        <div>
          <dt>{w.subtotal}</dt>
          <dd>{dinero(t.subtotal)}</dd>
        </div>
        {renglonesCuenta(w, dinero, t, t.pago)
          .filter((r) => r.id !== 'envio' || t.entrega === 'envio')
          .map((r) => (
            <div key={r.id}>
              <dt>{r.texto}</dt>
              <dd>{r.valor}</dd>
            </div>
          ))}
      </dl>
      <footer>
        <span>
          {t.entrega === 'envio' ? p.shipTo({ address: [t.direccion, t.zona].filter(Boolean).join(' · ') }) : t.entrega === 'retiro' ? p.pickup : t.entrega === 'coordinar' ? p.toAgree : p.noDelivery} ·{' '}
          {propio(w.pay, t.pago) ?? p.noPayment}
          {t.nota && <em> · “{t.nota}”</em>}
        </span>
        <b>{dinero(t.total)}</b>
      </footer>
    </>
  )
}

const ABIERTOS = (o: Orden) => o.estado !== 'entregado' && o.estado !== 'cancelado'

function Pedidos({ w, dinero, locale, tienda, productos, crudo, aviso }: Props) {
  const p = w.panel
  const { todos, clientes, estado, porId } = useLibro({ productos, tienda, crudo })
  const [filtro, setFiltro] = React.useState('activos')
  const suma = (xs: Orden[]) => xs.reduce((s, o) => s + o.total, 0)
  const nuevos = todos.filter((o) => o.estado === 'nuevo')
  const porCobrar = todos.filter((o) => !o.pagado && o.estado !== 'cancelado')
  const cobrados = todos.filter((o) => o.pagado && o.estado !== 'cancelado')
  const carritos = Object.values(clientes).filter((c) => Object.keys(leerCarrito(c?.carrito)).length > 0)
  const ejemplos = Object.keys(clientes).filter((id) => id.startsWith('muestra-'))
  const mostrados = todos.filter((o) => (filtro === 'todos' ? true : filtro === 'activos' ? ABIERTOS(o) : filtro === 'sinCobrar' ? !o.pagado && o.estado !== 'cancelado' : o.estado === filtro))

  const borrarEjemplos = () =>
    void edit(PEDIDOS, (d: any) => {
      for (const id of ejemplos) {
        for (const o of Object.keys(d.estados)) if (o.startsWith(`${id}:`)) delete d.estados[o]
        delete d.clientes[id]
        delete d.seguimiento[id]
      }
    })
  const fecha = (f: string) => (Number.isFinite(Date.parse(f)) ? new Date(f).toLocaleDateString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.ordersTitle}</h1>
        <p>{p.ordersIntro}</p>
      </div>
      {!tienda.whatsapp && <p className="td-aviso">{p.noWhatsapp}</p>}
      <div className="td-card td-bloque td-sonido">
        <Interruptor label={p.sound} ayuda={aviso.sonido && !aviso.listo ? p.soundTap : p.soundHelp} on={aviso.sonido} onChange={aviso.setSonido} />
        {aviso.sonido && (
          <button className="td-link" onClick={aviso.probar}>
            {p.soundTry}
          </button>
        )}
      </div>
      <div className="td-kpis">
        <div className="td-card td-kpi">
          <span>{p.kpiNew}</span>
          <b>{nuevos.length}</b>
          <small>{p.kpiNewHint}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiPending}</span>
          <b>{dinero(suma(porCobrar))}</b>
          <small>{p.ordersCount({ count: porCobrar.length })}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiSold}</span>
          <b>{dinero(suma(cobrados))}</b>
          <small>{p.ordersCount({ count: cobrados.length })}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiCarts}</span>
          <b>{carritos.length}</b>
          <small>{p.kpiCartsHint}</small>
        </div>
      </div>
      {ejemplos.length > 0 && (
        <div className="td-aviso td-aviso-accion">
          <span>{p.samples}</span>
          <button className="td-btn td-btn-linea" onClick={borrarEjemplos} disabled={!estado.canEdit}>
            {p.deleteSamples}
          </button>
        </div>
      )}
      <nav className="td-filtros" aria-label={p.filter}>
        {['activos', ...PASOS, 'sinCobrar', 'todos'].map((k) => (
          <button key={k} className={filtro === k ? 'on' : ''} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
            {p.filters[k]}
            {(PASOS as readonly string[]).includes(k) ? ` (${todos.filter((o) => o.estado === k).length})` : ''}
          </button>
        ))}
      </nav>
      {mostrados.length === 0 ? (
        <div className="td-card td-vacio">{todos.length ? p.noneHere : p.noOrders}</div>
      ) : (
        <div className="td-pedidos">
          {mostrados.map((o) => {
            const wa = waDe(o.telefono)
            const hola = p.replyText({ name: o.nombre.split(' ')[0] || '', number: o.numero, shop: tienda.nombre })
            // A new order asking for more than is left (where the seller counts it).
            const faltan = o.estado === 'nuevo' ? o.lineas.flatMap((l) => {
              const x = porId.get(l.id)
              const max = x ? maxUnidades(x, l.valores) : Infinity
              return max < l.n ? [{ nombre: l.nombre, max }] : []
            }) : []
            return (
              <article key={o.id} className={`td-card td-pedido td-e-${o.estado}`}>
                <header>
                  <div>
                    <b>{o.numero}</b> · {o.nombre || p.noName}
                    <small>{fecha(o.fecha)}</small>
                  </div>
                  <select className="td-estado" value={o.estado} onChange={(e) => void cambiarEstado(o, e.target.value as Paso)} disabled={!estado.canEdit} aria-label={p.state}>
                    {PASOS.map((e) => (
                      <option key={e} value={e} disabled={e === 'nuevo' && o.borrado}>
                        {p.filters[e]}
                      </option>
                    ))}
                  </select>
                </header>
                {o.abrir && <small className="td-chip td-chip-pocas">{p.whenOpen}</small>}
                <Lineas w={w} dinero={dinero} t={o} />
                {o.cupon && o.cuponMotivo && o.cuponMotivo !== 'pendiente' && (
                  <p className="td-alerta">{p.couponNotApplied({ code: o.cupon, why: propio(w.couponWhy, o.cuponMotivo) ?? '' })}</p>
                )}
                {faltan.map((f, i) => (
                  <p key={i} className="td-alerta">
                    {p.notEnoughStock({ name: f.nombre, count: f.max })}
                  </p>
                ))}
                {o.distinto && (
                  <p className="td-alerta" role="alert">
                    {p.priceMismatch({ sent: dinero(o.totalEnviado) })}
                  </p>
                )}
                {o.borrado && (
                  <p className="td-alerta" role="alert">
                    {p.orderDeleted}
                  </p>
                )}
                {o.cambiado && o.hoy && (
                  <div className="td-cambio" role="alert">
                    <p className="td-alerta">{p.orderChanged}</p>
                    <small>{p.orderChangedNow}</small>
                    <Lineas w={w} dinero={dinero} t={o.hoy} />
                  </div>
                )}
                <div className="td-pedido-acciones">
                  <Interruptor label={p.paid} ayuda={o.estado === 'nuevo' ? p.paidAfterAccept : undefined} on={o.pagado} disabled={o.estado === 'nuevo' || !estado.canEdit} onChange={(on) => void cambiarEstado(o, o.estado, on)} />
                  {wa ? (
                    <a className="td-btn td-btn-wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(hola)}`} target="_blank" rel="noreferrer">
                      {p.reply}
                    </a>
                  ) : (
                    <small className="td-tenue">{p.noPhone}</small>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

// ── Products ────────────────────────────────────────────────────────────────

const ESTADOS_PRODUCTO = ['disponible', 'nuevo', 'pocas', 'agotado'] as const
/** Option values as typed, each once; `|` separates them too (a cart line's key uses it). */
const valoresDe = (v: string) => lista(v.replace(/[|;]/g, ',')).join(', ')

function Productos({ w, dinero, locale, crudo, productos, categorias, costos, ajustes }: Props) {
  const p = w.panel
  const [abierto, setAbierto] = React.useState<string | null>(null)
  const [importar, setImportar] = React.useState(false)
  const [nuevaCat, setNuevaCat] = React.useState('')
  const set = (id: string, campo: string, valor: unknown) => cambiarCatalogo((d) => void (d.productos[id] = { ...d.productos[id], [campo]: valor }))
  const agregar = () => {
    const id = `p${Date.now().toString(36)}`
    cambiarCatalogo((d) => {
      d.productos[id] = {
        nombre: p.newProduct,
        desc: '',
        precio: 0,
        categoria: categorias[0]?.id ?? '',
        foto: '',
        estado: 'nuevo',
        visible: 'si',
        opcion: '',
        valores: '',
        opcion2: '',
        valores2: '',
        agotadas: '',
        orden: productos.length + 1,
      }
    })
    setAbierto(id)
  }
  const borrar = (x: Producto) => {
    if (!confirm(p.deleteConfirm({ name: x.nombre }))) return
    cambiarCatalogo((d) => {
      delete d.productos[x.id]
      delete d.costos[x.id]
    })
  }
  const agregarCategoria = () => {
    const nombre = nuevaCat.trim()
    if (!nombre) return
    const id =
      nombre
        .toLocaleLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `c${Date.now().toString(36)}`
    cambiarCatalogo((d) => void (d.categorias[id] = { nombre, orden: categorias.length + 1 }))
    setNuevaCat('')
  }

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.productsTitle}</h1>
        <p>{p.productsIntro}</p>
      </div>
      <div className="td-acciones">
        <button className="td-btn td-btn-acento" onClick={agregar}>
          + {p.addProduct}
        </button>
        <button className="td-btn td-btn-linea" onClick={() => setImportar(!importar)} aria-expanded={importar}>
          {p.importOpen}
        </button>
      </div>
      {importar && <Importar w={w} dinero={dinero} locale={locale} crudo={crudo} productos={productos} categorias={categorias} onListo={() => setImportar(false)} />}
      <div className="td-productos">
        {productos.map((x) => {
          const fila = crudo?.productos?.[x.id] ?? {}
          const costo = (costos[x.id]?.costo ?? 0) / 100
          const sugerido = precioSugerido(costo, ajustes.margen, ajustes.redondeo)
          const abiertoEste = abierto === x.id
          return (
            <article key={x.id} className={`td-card td-producto ${x.visible ? '' : 'td-oculto'}`}>
              <div className="td-producto-fila">
                <Foto p={x} vendedor w={w} className="td-mini" />
                <div className="td-producto-info">
                  <b>{x.nombre}</b>
                  <small>
                    {x.precio > 0 ? dinero(x.vale) : p.noPrice}
                    {x.vale < x.precio && ` (${p.onSale})`} · {categorias.find((c) => c.id === x.categoria)?.nombre ?? p.noCategory}
                    {x.stock !== null && ` · ${p.unitsLeft({ count: x.stock })}`}
                    {!x.visible && ` · ${p.hidden}`}
                  </small>
                </div>
                <select className={`td-estado td-s-${x.estado}`} value={x.estadoGuardado} onChange={(e) => set(x.id, 'estado', e.target.value)} aria-label={p.stock}>
                  {ESTADOS_PRODUCTO.map((e) => (
                    <option key={e} value={e}>
                      {p.stockStates[e]}
                    </option>
                  ))}
                </select>
                <button className="td-btn td-btn-linea" onClick={() => setAbierto(abiertoEste ? null : x.id)} aria-expanded={abiertoEste}>
                  {abiertoEste ? p.done : p.edit}
                </button>
              </div>
              {abiertoEste && (
                <div className="td-editor">
                  <Campo label={p.fName} valor={fila.nombre ?? ''} onGuardar={(v) => set(x.id, 'nombre', v.trim())} />
                  <Campo label={p.fPrice} tipo="number" valor={x.precio || ''} onGuardar={(v) => set(x.id, 'precio', cents(numeroDe(v)))} ayuda={p.fPriceHelp} />
                  <fieldset className="td-grupo">
                    <legend>{p.fSale}</legend>
                    <small>{p.fSaleHelp}</small>
                    <div className="td-dos">
                      <Campo label={p.fSalePrice} tipo="number" valor={x.oferta || ''} onGuardar={(v) => set(x.id, 'oferta', cents(numeroDe(v)))} />
                      <Campo label={p.fSaleUntil} tipo="date" valor={fila.oferta_hasta ?? ''} onGuardar={(v) => set(x.id, 'oferta_hasta', v)} />
                    </div>
                    {x.oferta > 0 && x.oferta >= x.precio && <small className="td-alerta">{p.saleNotLower}</small>}
                  </fieldset>
                  <fieldset className="td-grupo">
                    <legend>{p.fStock}</legend>
                    <small>{p.fStockHelp}</small>
                    <Campo
                      label={p.fStockCount}
                      tipo="number"
                      placeholder={p.fStockNone}
                      valor={x.stock ?? ''}
                      onGuardar={(v) => set(x.id, 'stock', v.trim() === '' ? null : Math.min(100_000, numeroDe(v)))}
                    />
                    {x.opciones.length > 0 && (
                      <div className="td-stock-valores">
                        <span>{p.fStockValues}</span>
                        <div className="td-dos">
                          {[...new Set(x.opciones.flatMap((o) => o.crudos))].map((v) => (
                            <Campo
                              key={v}
                              label={v}
                              tipo="number"
                              placeholder={p.fStockNone}
                              valor={x.stockValores.get(v) ?? ''}
                              onGuardar={(n) => {
                                const m = new Map(x.stockValores)
                                if (n.trim() === '') m.delete(v)
                                else m.set(v, Math.min(100_000, numeroDe(n)))
                                set(x.id, 'stock_opciones', guardarStockValores(m))
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </fieldset>
                  <Campo label={p.fDesc} area valor={fila.desc ?? ''} onGuardar={(v) => set(x.id, 'desc', v.trim())} />
                  <label className="td-campo">
                    {p.fCategory}
                    <select value={x.categoria} onChange={(e) => set(x.id, 'categoria', e.target.value)}>
                      <option value="">{p.noCategory}</option>
                      {categorias.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Interruptor label={p.fVisible} ayuda={p.fVisibleHelp} on={x.visible} onChange={(on) => set(x.id, 'visible', on ? 'si' : 'no')} />
                  <fieldset className="td-grupo">
                    <legend>{p.fOptions}</legend>
                    <small>{p.fOptionsHelp}</small>
                    <div className="td-dos">
                      <Campo label={p.fOption1} placeholder={p.fOption1Ph} valor={fila.opcion ?? ''} onGuardar={(v) => set(x.id, 'opcion', v.trim())} />
                      <Campo label={p.fValues} placeholder={p.fValues1Ph} valor={fila.valores ?? ''} onGuardar={(v) => set(x.id, 'valores', valoresDe(v))} />
                      <Campo label={p.fOption2} placeholder={p.fOption2Ph} valor={fila.opcion2 ?? ''} onGuardar={(v) => set(x.id, 'opcion2', v.trim())} />
                      <Campo label={p.fValues} placeholder={p.fValues2Ph} valor={fila.valores2 ?? ''} onGuardar={(v) => set(x.id, 'valores2', valoresDe(v))} />
                    </div>
                    {x.opciones.length > 0 && (
                      <div className="td-sinstock">
                        <span>{p.fSoldOutValues}</span>
                        <div className="td-elegir">
                          <div>
                            {[...new Set(x.opciones.flatMap((o) => o.crudos))].map((v) => {
                              const sin = lista(fila.agotadas).includes(v)
                              return (
                                <button
                                  key={v}
                                  className={sin ? 'td-tachado' : 'on'}
                                  aria-pressed={!sin}
                                  onClick={() => set(x.id, 'agotadas', (sin ? lista(fila.agotadas).filter((a) => a !== v) : [...lista(fila.agotadas), v]).join(', '))}
                                >
                                  {v}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </fieldset>
                  <fieldset className="td-grupo">
                    <legend>{p.fPhoto}</legend>
                    <small>{x.foto ? p.fPhotoHas({ file: x.foto }) : p.fPhotoHelp({ name: x.nombre })}</small>
                  </fieldset>
                  <fieldset className="td-grupo">
                    <legend>{p.fCost}</legend>
                    <small>{p.fCostHelp}</small>
                    <Campo label={p.fCostLabel} tipo="number" valor={costo || ''} onGuardar={(v) => cambiarCatalogo((d) => void (d.costos[x.id] = { costo: cents(numeroDe(v)) }))} />
                    {sugerido > 0 && (
                      <div className="td-sugerido">
                        <span>{p.suggested({ price: dinero(sugerido), margin: ajustes.margen })}</span>
                        {sugerido !== x.precio && (
                          <button className="td-btn td-btn-linea" onClick={() => set(x.id, 'precio', cents(sugerido))}>
                            {p.useSuggested}
                          </button>
                        )}
                      </div>
                    )}
                  </fieldset>
                  <button className="td-link td-peligro" onClick={() => borrar(x)}>
                    {p.deleteProduct}
                  </button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      <section className="td-card td-bloque">
        <h3>{p.categoriesTitle}</h3>
        <div className="td-categorias">
          {categorias.map((c) => {
            const usada = productos.some((x) => x.categoria === c.id)
            return (
              <div key={c.id} className="td-categoria">
                <Campo
                  label={p.categoryName}
                  valor={crudo?.categorias?.[c.id]?.nombre ?? c.nombre}
                  onGuardar={(v) => v.trim() && cambiarCatalogo((d) => void (d.categorias[c.id] = { ...d.categorias[c.id], nombre: v.trim() }))}
                />
                <button className="td-link td-peligro" disabled={usada} title={usada ? p.categoryInUse : undefined} onClick={() => cambiarCatalogo((d) => void delete d.categorias[c.id])}>
                  {p.remove}
                </button>
              </div>
            )
          })}
        </div>
        <div className="td-agregar-cat">
          <input value={nuevaCat} placeholder={p.newCategory} aria-label={p.newCategory} onChange={(e) => setNuevaCat(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregarCategoria()} />
          <button className="td-btn td-btn-linea" onClick={agregarCategoria}>
            {p.addCategory}
          </button>
        </div>
      </section>
    </>
  )
}

// ── Visits ──────────────────────────────────────────────────────────────────

function Visitas({ w, productos, locale }: Props) {
  const p = w.panel
  const datos = useStore(VISITAS) as any
  const estado: any = useStoreStatus(VISITAS) ?? {}
  const { clientes } = usePedidos()
  const compraron = (id: string, dias: Set<string>) => leerPedidos(propio(clientes, id)?.pedidos, id).some((o) => o.fecha && dias.has(dia(new Date(o.fecha))))
  const r = resumirVisitas(datos?.visitantes ?? {}, compraron, PERIODO)
  const porc = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`
  const nombreDe = new Map(productos.map((x) => [x.id, x.nombre]))
  const fecha = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.visitsTitle}</h1>
        <p>{p.visitsIntro({ days: PERIODO })}</p>
      </div>
      <div className="td-kpis">
        <div className="td-card td-kpi">
          <span>{p.kpiPeople}</span>
          <b>{r.visitantes}</b>
          <small>{p.visitsCount({ count: r.visitas })}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiOpened}</span>
          <b>{r.abrieron}</b>
          <small>{p.ofPeople({ pct: porc(r.abrieron, r.visitantes) })}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiBought}</span>
          <b>{r.compraron}</b>
          <small>{p.ofPeople({ pct: porc(r.compraron, r.visitantes) })}</small>
        </div>
      </div>
      {r.visitantes === 0 ? (
        <div className="td-card td-vacio">{estado.status === 'open' ? p.noVisits : p.visitsOnLink}</div>
      ) : (
        <div className="td-dos-col">
          <section className="td-card td-bloque">
            <h3>{p.perDay}</h3>
            <Barras
              filas={r.porDia
                .slice(-14)
                .reverse()
                .map((d) => ({ id: d.dia, nombre: fecha(d.dia), n: d.visitas }))}
            />
          </section>
          <section className="td-card td-bloque">
            <h3>{p.fromWhere}</h3>
            <Barras
              vacio={p.noData}
              filas={r.origenes
                .slice(0, 8)
                .map((o) => ({ id: o.origen, nombre: propio(p.origins, o.origen) ?? o.origen, n: o.visitantes, texto: p.originRow({ people: o.visitantes, bought: o.compraron }) }))}
            />
            <h3>{p.mostSeen}</h3>
            <Barras
              vacio={p.noneOpened}
              filas={r.productos
                .filter((x) => nombreDe.has(x.id))
                .slice(0, 8)
                .map((x) => ({ id: x.id, nombre: nombreDe.get(x.id) as string, n: x.personas, texto: p.peopleCount({ count: x.personas }) }))}
            />
          </section>
        </div>
      )}
      <p className="td-aviso">{p.utmTip}</p>
    </>
  )
}

// ── The shop's details ──────────────────────────────────────────────────────

function MiTienda({ w, dinero, locale, crudo, tienda, productos, ajustes }: Props) {
  const p = w.panel
  const set = (campo: string, valor: unknown) => cambiarCatalogo((d) => void (d[campo] = valor))
  const pasos = [
    [p.stepName, Boolean(tienda.nombre)],
    [p.stepWhatsapp, Boolean(tienda.whatsapp)],
    [p.stepProducts, productos.some((x) => x.visible && x.precio > 0)],
    [p.stepPhotos, productos.filter((x) => x.visible).every((x) => x.foto)],
    [p.stepShare, false],
  ] as const
  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.shopTitle}</h1>
        <p>{p.shopIntro}</p>
      </div>
      <section className="td-card td-bloque">
        <h3>{p.startTitle}</h3>
        <ol className="td-pasos">
          {pasos.map(([t, hecho]) => (
            <li key={t} className={hecho ? 'td-hecho' : ''}>
              <span aria-hidden="true">{hecho ? '✓' : ''}</span>
              {t}
            </li>
          ))}
        </ol>
      </section>
      <section className="td-card td-bloque td-form">
        <h3>{p.aboutTitle}</h3>
        <Campo label={p.fShopName} valor={crudo?.nombre ?? ''} onGuardar={(v) => set('nombre', v.trim())} />
        <Campo label={p.fTagline} valor={crudo?.lema ?? ''} onGuardar={(v) => set('lema', v.trim())} />
        <Campo label={p.fWhatsapp} tipo="tel" valor={crudo?.whatsapp ?? ''} placeholder={p.fWhatsappPh} ayuda={p.fWhatsappHelp} onGuardar={(v) => set('whatsapp', v.replace(/[^\d+]/g, ''))} />
        <Campo label={p.fInstagram} valor={crudo?.instagram ?? ''} placeholder={p.fInstagramPh} onGuardar={(v) => set('instagram', v.replace(/^@/, '').trim())} />
        <label className="td-campo">
          {p.fColor}
          <span className="td-color">
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(tienda.color) ? tienda.color : '#777777'} onChange={(e) => set('color', e.target.value)} aria-label={p.fColor} />
            {tienda.color && (
              <button className="td-link" onClick={() => set('color', '')}>
                {p.fColorReset}
              </button>
            )}
          </span>
          <small>{p.fColorHelp}</small>
        </label>
      </section>
      <section className="td-card td-bloque td-form">
        <h3>{p.payTitle}</h3>
        <Interruptor label={w.pay.transferencia} on={crudo?.acepta_transferencia === 'si'} onChange={(on) => set('acepta_transferencia', on ? 'si' : 'no')} />
        {crudo?.acepta_transferencia === 'si' && (
          <div className="td-dos">
            <Campo label={p.fAlias} valor={crudo?.alias ?? ''} ayuda={p.fAliasHelp} onGuardar={(v) => set('alias', v.trim())} />
            <Campo label={p.fHolder} valor={crudo?.titular ?? ''} onGuardar={(v) => set('titular', v.trim())} />
          </div>
        )}
        <Interruptor label={w.pay.efectivo} on={crudo?.acepta_efectivo === 'si'} onChange={(on) => set('acepta_efectivo', on ? 'si' : 'no')} />
        <Interruptor label={w.pay.link} ayuda={p.linkHelp} on={crudo?.acepta_link === 'si'} onChange={(on) => set('acepta_link', on ? 'si' : 'no')} />
        {crudo?.acepta_link === 'si' && <LinkDePago w={w} valor={crudo?.link_pago ?? ''} onGuardar={(v) => set('link_pago', v)} />}
        <fieldset className="td-grupo">
          <legend>{p.payAdjustTitle}</legend>
          <small>{p.payAdjustHelp}</small>
          {(['transferencia', 'efectivo', 'link'] as const)
            .filter((x) => tienda.pagos.includes(x))
            .map((x) => (
              <AjustePago key={x} w={w} metodo={x} valor={tienda.ajustesPago[x]} onGuardar={(n) => set(`ajuste_${x}`, n)} />
            ))}
        </fieldset>
      </section>
      <section className="td-card td-bloque td-form">
        <h3>{p.deliveryTitle}</h3>
        <Interruptor label={w.shipping} on={crudo?.hace_envios === 'si'} onChange={(on) => set('hace_envios', on ? 'si' : 'no')} />
        {crudo?.hace_envios === 'si' && (
          <>
            <Zonas w={w} dinero={dinero} tienda={tienda} crudo={crudo} />
            <Campo label={p.fShippingNote} valor={crudo?.envio_nota ?? ''} onGuardar={(v) => set('envio_nota', v.trim())} />
          </>
        )}
        <Interruptor label={w.pickup} on={crudo?.hace_retiro === 'si'} onChange={(on) => set('hace_retiro', on ? 'si' : 'no')} />
        {crudo?.hace_retiro === 'si' && (
          <div className="td-dos">
            <Campo label={p.fPickupAddress} valor={crudo?.retiro_direccion ?? ''} placeholder={p.fPickupAddressPh} onGuardar={(v) => set('retiro_direccion', v.trim())} />
            <Campo label={p.fPickupNote} valor={crudo?.retiro_nota ?? ''} onGuardar={(v) => set('retiro_nota', v.trim())} />
          </div>
        )}
        <Interruptor label={w.toAgreeOption} ayuda={p.toAgreeHelp} on={crudo?.hace_coordinar === 'si'} onChange={(on) => set('hace_coordinar', on ? 'si' : 'no')} />
      </section>
      <Horarios w={w} locale={locale} tienda={tienda} crudo={crudo} />
      <section className="td-card td-bloque td-form">
        <h3>{p.pricesTitle}</h3>
        <small>{p.pricesHelp}</small>
        <div className="td-dos">
          <Campo
            label={p.fMargin}
            tipo="number"
            valor={ajustes.margen}
            onGuardar={(v) => cambiarCatalogo((d) => void (d.ajustes.general = { ...d.ajustes.general, margen: Math.max(0, Math.round(numeroDe(v))) }))}
          />
          <Campo
            label={p.fRounding}
            tipo="number"
            valor={ajustes.redondeo}
            onGuardar={(v) => cambiarCatalogo((d) => void (d.ajustes.general = { ...d.ajustes.general, redondeo: Math.max(1, Math.round(numeroDe(v))) }))}
          />
        </div>
      </section>
    </>
  )
}

/** The seller's payment link: kept only when it is an https address. */
function LinkDePago({ w, valor, onGuardar }: { w: W; valor: string; onGuardar: (v: string) => void }) {
  const p = w.panel
  const [error, setError] = React.useState(false)
  return (
    <>
      <Campo
        label={p.fPayLink}
        tipo="url"
        valor={valor}
        placeholder="https://"
        ayuda={p.fPayLinkHelp}
        onGuardar={(v) => {
          const ok = !v.trim() || linkSeguro(v.trim())
          setError(!ok)
          if (ok) onGuardar(v.trim() ? linkSeguro(v.trim()) : '')
        }}
      />
      {error && (
        <p className="td-error" role="alert">
          {p.fPayLinkBad}
        </p>
      )}
    </>
  )
}

/** A payment method's discount or surcharge, in percent: one box and a choice of which. */
function AjustePago({ w, metodo, valor, onGuardar }: { w: W; metodo: string; valor: number; onGuardar: (n: number) => void }) {
  const p = w.panel
  const tipo = valor < 0 ? 'menos' : valor > 0 ? 'mas' : 'nada'
  const cuanto = Math.abs(valor)
  return (
    <div className="td-ajuste">
      <b>{propio(w.pay, metodo)}</b>
      <select aria-label={p.payAdjustKind({ method: propio(w.pay, metodo) })} value={tipo} onChange={(e) => onGuardar(e.target.value === 'nada' ? 0 : (e.target.value === 'menos' ? -1 : 1) * (cuanto || 10))}>
        <option value="nada">{p.payAdjustNone}</option>
        <option value="menos">{p.payAdjustOff}</option>
        <option value="mas">{p.payAdjustMore}</option>
      </select>
      {tipo !== 'nada' && (
        <Campo label={p.payAdjustPct} tipo="number" valor={cuanto} onGuardar={(v) => onGuardar((tipo === 'menos' ? -1 : 1) * Math.min(50, numeroDe(v)))} />
      )}
    </div>
  )
}

/** Delivery zones and what each costs. */
function Zonas({ w, dinero, tienda, crudo }: { w: W; dinero: (n: number) => string; tienda: Tienda; crudo: any }) {
  const p = w.panel
  const [nombre, setNombre] = React.useState('')
  const agregar = () => {
    const n = nombre.trim().slice(0, 60)
    if (!n || tienda.zonas.length >= 30) return
    cambiarCatalogo((d) => void (d.zonas[idNuevo('z')] = { nombre: n, costo: 0, orden: tienda.zonas.length + 1 }))
    setNombre('')
  }
  return (
    <fieldset className="td-grupo">
      <legend>{p.zonesTitle}</legend>
      <small>{p.zonesHelp}</small>
      {tienda.zonas.map((z) => (
        <div key={z.id} className="td-fila-zona">
          <Campo label={p.zoneName} valor={propio(crudo?.zonas, z.id)?.nombre ?? z.nombre} onGuardar={(v) => v.trim() && cambiarCatalogo((d) => void (d.zonas[z.id] = { ...d.zonas[z.id], nombre: v.trim().slice(0, 60) }))} />
          <Campo label={p.zoneCost} tipo="number" valor={z.costo || ''} placeholder={dinero(0)} onGuardar={(v) => cambiarCatalogo((d) => void (d.zonas[z.id] = { ...d.zonas[z.id], costo: cents(numeroDe(v)) }))} />
          <button className="td-link td-peligro" onClick={() => cambiarCatalogo((d) => void delete d.zonas[z.id])}>
            {p.remove}
          </button>
        </div>
      ))}
      <div className="td-agregar-cat">
        <input value={nombre} placeholder={p.zoneNew} aria-label={p.zoneNew} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()} />
        <button className="td-btn td-btn-linea" onClick={agregar}>
          {p.addCategory}
        </button>
      </div>
    </fieldset>
  )
}

/** Opening hours by weekday (one or two times a day), days closed, and orders while closed. */
function Horarios({ w, locale, tienda, crudo }: { w: W; locale: string; tienda: Tienda; crudo: any }) {
  const p = w.panel
  const [fecha, setFecha] = React.useState('')
  // Monday first, as people read a week here.
  const semana = [1, 2, 3, 4, 5, 6, 0]
  const nombreDia = (n: number) => new Date(Date.UTC(2026, 10, 1 + n)).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' })
  const guardar = (id: string, campo: 'desde' | 'hasta', v: string) => {
    const m = minutosDe(v)
    if (m === null) return
    cambiarCatalogo((d) => void (d.horarios[id] = { ...d.horarios[id], [campo]: horaDe(m) }))
  }
  const agregarCerrado = () => {
    if (!esDia(fecha) || tienda.cerrados.length >= 60) return
    cambiarCatalogo((d) => void (d.cerrados[idNuevo('c')] = { fecha, nota: '' }))
    setFecha('')
  }
  return (
    <section className="td-card td-bloque td-form">
      <h3>{p.hoursTitle}</h3>
      <small>{p.hoursHelp}</small>
      <div className="td-horarios">
        {semana.map((n) => {
          const rangos = Object.entries(crudo?.horarios ?? {}).filter(([, h]: [string, any]) => h?.dia === n)
          return (
            <div key={n} className="td-dia">
              <b>{nombreDia(n)}</b>
              {rangos.length === 0 && <span className="td-tenue">{p.closedDay}</span>}
              {rangos.map(([id, h]: [string, any]) => (
                <React.Fragment key={`${id}-${h?.desde}-${h?.hasta}`}>
                  <div className="td-rango">
                    <input type="time" aria-label={p.hoursFrom({ day: nombreDia(n) })} defaultValue={h?.desde ?? ''} onBlur={(e) => guardar(id, 'desde', e.target.value)} />
                    <span aria-hidden="true">–</span>
                    <input type="time" aria-label={p.hoursTo({ day: nombreDia(n) })} defaultValue={h?.hasta ?? ''} onBlur={(e) => guardar(id, 'hasta', e.target.value)} />
                    <button className="td-x" aria-label={p.hoursRemove({ day: nombreDia(n) })} onClick={() => cambiarCatalogo((d) => void delete d.horarios[id])}>
                      ×
                    </button>
                  </div>
                  {/* The shop skips a time that closes before it opens: say so, or the day looks open and is not. */}
                  {(minutosDe(h?.desde) ?? 0) >= (cierreDe(h?.hasta) ?? 0) && <small className="td-alerta">{p.hoursBad}</small>}
                </React.Fragment>
              ))}
              {rangos.length < 2 && (
                <button className="td-link" onClick={() => cambiarCatalogo((d) => void (d.horarios[idNuevo('h')] = { dia: n, desde: rangos.length ? '17:00' : '10:00', hasta: rangos.length ? '20:00' : '13:00' }))}>
                  + {rangos.length ? p.hoursAddSecond : p.hoursAdd}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <Interruptor label={p.acceptClosed} ayuda={p.acceptClosedHelp} on={tienda.aceptaCerrado} onChange={(on) => cambiarCatalogo((d) => void (d.acepta_cerrado = on ? 'si' : 'no'))} />
      <fieldset className="td-grupo">
        <legend>{p.closedDaysTitle}</legend>
        <small>{p.closedDaysHelp}</small>
        {tienda.cerrados
          .slice()
          .sort((a, b) => a.fecha.localeCompare(b.fecha))
          .map((c) => (
            <div key={c.id} className="td-fila-zona">
              <span>{new Date(`${c.fecha}T12:00:00Z`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' })}</span>
              <Campo label={p.closedDayNote} valor={propio(crudo?.cerrados, c.id)?.nota ?? ''} onGuardar={(v) => cambiarCatalogo((d) => void (d.cerrados[c.id] = { ...d.cerrados[c.id], nota: v.trim().slice(0, 80) }))} />
              <button className="td-link td-peligro" onClick={() => cambiarCatalogo((d) => void delete d.cerrados[c.id])}>
                {p.remove}
              </button>
            </div>
          ))}
        <div className="td-agregar-cat">
          <input type="date" value={fecha} aria-label={p.closedDayAdd} onChange={(e) => setFecha(e.target.value)} />
          <button className="td-btn td-btn-linea" onClick={agregarCerrado} disabled={!esDia(fecha)}>
            {p.addCategory}
          </button>
        </div>
      </fieldset>
    </section>
  )
}
