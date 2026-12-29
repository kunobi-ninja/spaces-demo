import * as React from 'react'
import { edit, useStore, useStoreStatus } from 'kunobi'
import { Foto } from './art'
import { CATALOGO, PEDIDOS, VISITAS, cents, comoLoMando, guardarTomado, leerCarrito, leerPedidos, leerTomado, lineaDelCatalogo, lista, precioSugerido, propio, usePedidos, waDe } from './datos'
import type { Categoria, LineaVista, Producto, Tienda, Tomado } from './datos'
import { dia, resumirVisitas } from './visitas'

/*
 * The seller's side of the same page: orders and their state, products (price, stock, options,
 * photos), visits and where they come from, and the shop's own details. Only the seller gets here:
 * in Kunobi, or on the link with the Editor password. Every change goes straight to the stores, and
 * the shop's link shows it at once.
 */

type W = Record<string, any>
interface Props {
  w: W
  dinero: (pesos: number) => string
  locale: string
  tienda: Tienda
  crudo: any
  productos: Producto[]
  categorias: Categoria[]
  costos: Record<string, { costo?: number | null }>
  ajustes: { margen: number; redondeo: number }
  seccion: string
}

const ESTADOS = ['nuevo', 'confirmado', 'pagado', 'enviado', 'entregado', 'cancelado'] as const
const COBRADO = new Set(['pagado', 'enviado', 'entregado'])
const PERIODO = 30

/** A text box that saves when you leave it (or press Enter), not on every key. */
function Campo({
  label,
  valor,
  onGuardar,
  tipo = 'text',
  placeholder,
  ayuda,
  area,
}: {
  label: string
  valor: string | number
  onGuardar: (v: string) => void
  tipo?: string
  placeholder?: string
  ayuda?: string
  area?: boolean
}) {
  const [v, setV] = React.useState(String(valor ?? ''))
  React.useEffect(() => setV(String(valor ?? '')), [valor])
  const guardar = () => v !== String(valor ?? '') && onGuardar(v)
  // A number box is a text box that keeps only digits: "15.000" is 15000, never 15.
  const numero = tipo === 'number'
  const props = {
    value: v,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV(numero ? e.target.value.replace(/\D/g, '') : e.target.value),
    onBlur: guardar,
    onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && !area && (e.target as HTMLElement).blur(),
  }
  return (
    <label className="td-campo">
      {label}
      {area ? <textarea rows={3} {...props} /> : <input type={numero ? 'text' : tipo} inputMode={numero ? 'numeric' : undefined} {...props} />}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )
}

function Interruptor({ label, on, onChange, ayuda }: { label: string; on: boolean; onChange: (on: boolean) => void; ayuda?: string }) {
  return (
    <label className="td-interruptor">
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <b>{label}</b>
        {ayuda && <small>{ayuda}</small>}
      </span>
    </label>
  )
}

const cambiarCatalogo = (f: (d: any) => void) => void edit(CATALOGO, f)
/** A number box's value in whole units, whatever was typed ("$15.000" is 15000); an empty one is 0. */
const numeroDe = (v: string) => Number(v.replace(/\D/g, '')) || 0
export function Panel(props: Props) {
  const { seccion } = props
  return (
    <div className="td-panel">
      <div className="td-wrap">
        {seccion === 'pedidos' && <Pedidos {...props} />}
        {seccion === 'productos' && <Productos {...props} />}
        {seccion === 'visitas' && <Visitas {...props} />}
        {seccion === 'tienda' && <MiTienda {...props} />}
      </div>
    </div>
  )
}

// ── Orders ──────────────────────────────────────────────────────────────────

/** An order's lines, delivery, payment, note and total, as `t` has them. */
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
      <footer>
        <span>
          {t.entrega === 'envio' ? p.shipTo({ address: t.direccion }) : t.entrega === 'retiro' ? p.pickup : p.noDelivery} · {propio(w.pay, t.pago) ?? p.noPayment}
          {t.nota && <em> · “{t.nota}”</em>}
        </span>
        <b>{dinero(t.total)}</b>
      </footer>
    </>
  )
}

function Pedidos({ w, dinero, locale, tienda, productos }: Props) {
  const p = w.panel
  const { clientes, estados, estado } = usePedidos()
  const [filtro, setFiltro] = React.useState('activos')
  const delCatalogo = new Map(productos.map((x) => [x.id, x]))
  // Each order as the seller should read it. Its customer wrote it, so a new order is read against
  // today's catalog: its prices, names and options come from the catalog (by product id and the
  // chosen values), and whatever only the customer says is marked. Once the seller takes it (any
  // other state), it is shown as they took it (`Tomado`, kept in the seller's own row), whatever the
  // catalog or the customer's row say afterwards (number, date, name and phone too); a later change by
  // the customer shows beside it, and one they delete stays, marked.
  const leidos = Object.entries(clientes).flatMap(([id, c]) => {
    const nombre = typeof c?.nombre === 'string' ? c.nombre.slice(0, 80) : ''
    const telefono = typeof c?.telefono === 'string' ? c.telefono.slice(0, 40) : ''
    return leerPedidos(c?.pedidos, id).map((o) => {
      const lineas = o.items.map((it) => lineaDelCatalogo(it, delCatalogo.get(it.id)))
      const total = lineas.reduce((s, it) => s + it.precio * it.n, 0)
      const hoy: Tomado = { enviado: comoLoMando(o), numero: o.numero, fecha: o.fecha, nombre, telefono, lineas, total, entrega: o.entrega, pago: o.pago, direccion: o.direccion, nota: o.nota }
      const distinto = o.total !== total || lineas.some((it, i) => it.deCliente || it.precio !== o.items[i].precio)
      return { id: o.id, hoy, totalEnviado: o.total, distinto }
    })
  })
  const tomadoDe = (id: string) => {
    const g = propio(estados, id)
    const estado = (ESTADOS as readonly string[]).includes(g?.estado) ? (g.estado as string) : 'nuevo'
    const tomado = estado !== 'nuevo' ? leerTomado(g?.pedido) : undefined
    return tomado ? { estado, tomado } : undefined
  }
  const vistos = new Set(leidos.map((o) => o.id))
  const todos = [
    ...leidos.map((o) => {
      const t = tomadoDe(o.id)
      return {
        ...(t?.tomado ?? o.hoy),
        id: o.id,
        hoy: o.hoy as Tomado | undefined,
        tomado: t?.tomado,
        totalEnviado: o.totalEnviado,
        distinto: !t && o.distinto,
        cambiado: Boolean(t) && t!.tomado.enviado !== o.hoy.enviado,
        borrado: false,
        estado: t?.estado ?? 'nuevo',
      }
    }),
    // Taken orders the customer's row no longer has: shown as taken, so they never just vanish.
    ...Object.keys(estados)
      .filter((id) => !vistos.has(id))
      .flatMap((id) => {
        const t = tomadoDe(id)
        return t ? [{ ...t.tomado, id, hoy: undefined, tomado: t.tomado, totalEnviado: t.tomado.total, distinto: false, cambiado: false, borrado: true, estado: t.estado }] : []
      }),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const suma = (xs: typeof todos) => xs.reduce((s, o) => s + o.total, 0)
  const nuevos = todos.filter((o) => o.estado === 'nuevo')
  const porCobrar = todos.filter((o) => o.estado === 'nuevo' || o.estado === 'confirmado')
  const cobrados = todos.filter((o) => COBRADO.has(o.estado))
  const carritos = Object.values(clientes).filter((c) => Object.keys(leerCarrito(c?.carrito)).length > 0)
  const ejemplos = Object.keys(clientes).filter((id) => id.startsWith('muestra-'))
  const mostrados = todos.filter((o) => (filtro === 'todos' ? true : filtro === 'activos' ? !['entregado', 'cancelado'].includes(o.estado) : o.estado === filtro))

  // Taking an order keeps it as shown now; one taken already keeps what was taken then. Back to new,
  // it is read against the catalog again.
  const cambiarEstado = (o: (typeof todos)[number], e: string) =>
    void edit(PEDIDOS, (d: any) => {
      const tomar = o.tomado ?? o.hoy
      if (!tomar || (e === 'nuevo' && o.borrado)) return
      d.estados[o.id] = { ...propio(d.estados, o.id), estado: e, pedido: e === 'nuevo' ? null : guardarTomado(tomar) }
    })
  const borrarEjemplos = () =>
    void edit(PEDIDOS, (d: any) => {
      for (const id of ejemplos) {
        for (const o of Object.keys(d.estados)) if (o.startsWith(`${id}:`)) delete d.estados[o]
        delete d.clientes[id]
      }
    })
  const fecha = (f: string) => (f ? new Date(f).toLocaleDateString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.ordersTitle}</h1>
        <p>{p.ordersIntro}</p>
      </div>
      {!tienda.whatsapp && <p className="td-aviso">{p.noWhatsapp}</p>}
      <div className="td-kpis">
        <div className="td-card td-kpi">
          <span>{p.kpiNew}</span>
          <b>{nuevos.length}</b>
          <small>{p.kpiNewHint}</small>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiPending}</span>
          <b>{dinero(suma(porCobrar))}</b>
          <small>{p.kpiPendingHint}</small>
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
        {['activos', ...ESTADOS, 'todos'].map((k) => (
          <button key={k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>
            {p.filters[k]}
            {ESTADOS.includes(k as any) ? ` (${todos.filter((o) => o.estado === k).length})` : ''}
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
            return (
              <article key={o.id} className={`td-card td-pedido td-e-${o.estado}`}>
                <header>
                  <div>
                    <b>{o.numero}</b> · {o.nombre || p.noName}
                    <small>{fecha(o.fecha)}</small>
                  </div>
                  <select className="td-estado" value={o.estado} onChange={(e) => cambiarEstado(o, e.target.value)} disabled={!estado.canEdit} aria-label={p.state}>
                    {ESTADOS.map((e) => (
                      <option key={e} value={e} disabled={e === 'nuevo' && o.borrado}>
                        {p.filters[e]}
                      </option>
                    ))}
                  </select>
                </header>
                <Lineas w={w} dinero={dinero} t={o} />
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
                {wa ? (
                  <a className="td-btn td-btn-wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(hola)}`} target="_blank" rel="noreferrer">
                    {p.reply}
                  </a>
                ) : (
                  <small className="td-tenue">{p.noPhone}</small>
                )}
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

function Productos({ w, dinero, crudo, productos, categorias, costos, ajustes }: Props) {
  const p = w.panel
  const [abierto, setAbierto] = React.useState<string | null>(null)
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
      <button className="td-btn td-btn-acento" onClick={agregar}>
        + {p.addProduct}
      </button>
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
                    {x.precio > 0 ? dinero(x.precio) : p.noPrice} · {categorias.find((c) => c.id === x.categoria)?.nombre ?? p.noCategory}
                    {!x.visible && ` · ${p.hidden}`}
                  </small>
                </div>
                <select className={`td-estado td-s-${x.estado}`} value={x.estado} onChange={(e) => set(x.id, 'estado', e.target.value)} aria-label={p.stock}>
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
                      <Campo label={p.fValues} placeholder={p.fValues1Ph} valor={fila.valores ?? ''} onGuardar={(v) => set(x.id, 'valores', lista(v).join(', '))} />
                      <Campo label={p.fOption2} placeholder={p.fOption2Ph} valor={fila.opcion2 ?? ''} onGuardar={(v) => set(x.id, 'opcion2', v.trim())} />
                      <Campo label={p.fValues} placeholder={p.fValues2Ph} valor={fila.valores2 ?? ''} onGuardar={(v) => set(x.id, 'valores2', lista(v).join(', '))} />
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

function Barras({ filas, vacio }: { filas: { id: string; nombre: string; n: number; texto?: string }[]; vacio?: string }) {
  if (!filas.length) return <div className="td-vacio">{vacio}</div>
  const max = Math.max(1, ...filas.map((f) => f.n))
  return (
    <div className="td-barras">
      {filas.map((f) => (
        <div className="td-barra" key={f.id}>
          <span title={f.nombre}>{f.nombre}</span>
          <span className="td-barra-t">
            <span style={{ width: `${(f.n / max) * 100}%` }} />
          </span>
          <span>{f.texto ?? f.n}</span>
        </div>
      ))}
    </div>
  )
}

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

function MiTienda({ w, crudo, tienda, productos, ajustes }: Props) {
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
      </section>
      <section className="td-card td-bloque td-form">
        <h3>{p.deliveryTitle}</h3>
        <Interruptor label={w.shipping} on={crudo?.hace_envios === 'si'} onChange={(on) => set('hace_envios', on ? 'si' : 'no')} />
        {crudo?.hace_envios === 'si' && <Campo label={p.fShippingNote} valor={crudo?.envio_nota ?? ''} onGuardar={(v) => set('envio_nota', v.trim())} />}
        <Interruptor label={w.pickup} on={crudo?.hace_retiro === 'si'} onChange={(on) => set('hace_retiro', on ? 'si' : 'no')} />
        {crudo?.hace_retiro === 'si' && <Campo label={p.fPickupNote} valor={crudo?.retiro_nota ?? ''} onGuardar={(v) => set('retiro_nota', v.trim())} />}
      </section>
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
