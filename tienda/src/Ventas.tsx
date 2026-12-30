import * as React from 'react'
import { datosDeCliente, leerCumple, propio, waDe } from './datos'
import { Barras } from './controles'
import { useLibro, vendido } from './libro'
import type { Orden } from './libro'
import type { PanelProps } from './Panel'
import { aCSV, descargar, separadorPara } from './planilla'
import { momentoEn, sumarDias } from './reglas'

/*
 * Sales and customers, both from the order book: what was sold is what the seller took (never
 * cancelled ones), as they took it, so a later change in the catalog or by a customer does not
 * rewrite the past.
 */

type Periodo = 'hoy' | 'semana' | 'mes' | 'rango'

/** The day an order was sent, where the shop is. */
const diaDe = (o: Orden, zona: string) => (Number.isFinite(Date.parse(o.fecha)) ? momentoEn(zona, new Date(o.fecha)).dia : '')

export function Ventas(props: PanelProps) {
  const { w, dinero, locale, tienda, hoy } = props
  const p = w.panel
  const { todos } = useLibro(props)
  const [periodo, setPeriodo] = React.useState<Periodo>('mes')
  const [desde, setDesde] = React.useState(sumarDias(hoy, -30))
  const [hasta, setHasta] = React.useState(hoy)
  const [copiado, setCopiado] = React.useState(false)
  const [inicio, fin] =
    periodo === 'hoy' ? [hoy, hoy] : periodo === 'semana' ? [sumarDias(hoy, -6), hoy] : periodo === 'mes' ? [`${hoy.slice(0, 7)}-01`, hoy] : [desde <= hasta ? desde : hasta, desde <= hasta ? hasta : desde]
  const ventas = todos.filter((o) => {
    const d = diaDe(o, tienda.zonaHoraria)
    return vendido(o) && d >= inicio && d <= fin
  })
  const total = ventas.reduce((s, o) => s + o.total, 0)

  // Maps, not objects: product ids, options and customer ids come from customers' rows.
  const porPago = new Map<string, number>()
  const porProducto = new Map<string, { nombre: string; unidades: number; monto: number; opciones: Map<string, number> }>()
  const porCliente = new Map<string, { nombre: string; pedidos: number; monto: number }>()
  for (const o of ventas) {
    porPago.set(o.pago || '', (porPago.get(o.pago || '') ?? 0) + o.total)
    for (const l of o.lineas) {
      const x = porProducto.get(l.id) ?? { nombre: l.nombre, unidades: 0, monto: 0, opciones: new Map() }
      porProducto.set(l.id, x)
      x.unidades += l.n
      x.monto += l.precio * l.n
      if (l.opciones) x.opciones.set(l.opciones, (x.opciones.get(l.opciones) ?? 0) + l.n)
    }
    const c = porCliente.get(o.cliente) ?? { nombre: o.nombre, pedidos: 0, monto: 0 }
    porCliente.set(o.cliente, c)
    c.pedidos += 1
    c.monto += o.total
  }
  const productos = [...porProducto].sort((a, b) => b[1].unidades - a[1].unidades).slice(0, 10)
  const clientes = [...porCliente].sort((a, b) => b[1].monto - a[1].monto).slice(0, 10)

  const csv = () =>
    aCSV(
      [
      p.csvHeader,
      ...ventas.flatMap((o) =>
        o.lineas.map((l) => [
          diaDe(o, tienda.zonaHoraria),
          o.numero,
          o.nombre,
          o.telefono,
          l.nombre,
          l.opciones,
          l.n,
          l.precio,
          o.subtotal,
          o.descuentoCupon,
          o.cupon,
          o.ajustePago,
          o.envio ?? '',
          o.total,
          propio(w.pay, o.pago) ?? '',
          propio(p.deliveryKinds, o.entrega) ?? '',
          propio(p.filters, o.estado) ?? '',
          o.pagado ? p.yes : p.no,
        ]),
      ),
      ],
      separadorPara(locale),
    )
  const exportar = () => {
    const txt = csv()
    if (!descargar(`ventas-${inicio}-${fin}.csv`, txt)) {
      void navigator.clipboard?.writeText(txt)
      setCopiado(true)
    }
  }
  const fecha = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.salesTitle}</h1>
        <p>{p.salesIntro}</p>
      </div>
      <nav className="td-filtros" aria-label={p.period}>
        {(['hoy', 'semana', 'mes', 'rango'] as const).map((k) => (
          <button key={k} className={periodo === k ? 'on' : ''} aria-pressed={periodo === k} onClick={() => setPeriodo(k)}>
            {p.periods[k]}
          </button>
        ))}
      </nav>
      {periodo === 'rango' && (
        <div className="td-dos td-rango-fechas">
          <label className="td-campo">
            {p.from}
            <input type="date" value={desde} max={hoy} onChange={(e) => e.target.value && setDesde(e.target.value)} />
          </label>
          <label className="td-campo">
            {p.until}
            <input type="date" value={hasta} max={hoy} onChange={(e) => e.target.value && setHasta(e.target.value)} />
          </label>
        </div>
      )}
      <p className="td-tenue">{inicio === fin ? fecha(inicio) : p.range({ from: fecha(inicio), to: fecha(fin) })}</p>
      <div className="td-kpis">
        <div className="td-card td-kpi">
          <span>{p.kpiOrders}</span>
          <b>{ventas.length}</b>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiTotalSold}</span>
          <b>{dinero(total)}</b>
        </div>
        <div className="td-card td-kpi">
          <span>{p.kpiAverage}</span>
          <b>{dinero(ventas.length ? total / ventas.length : 0)}</b>
        </div>
      </div>
      {ventas.length === 0 ? (
        <div className="td-card td-vacio">{p.noSales}</div>
      ) : (
        <div className="td-dos-col">
          <section className="td-card td-bloque">
            <h3>{p.byPayment}</h3>
            <Barras filas={[...porPago].map(([k, n]) => ({ id: k || '-', nombre: propio(w.pay, k) ?? p.noPayment, n, texto: dinero(n) }))} />
            <h3>{p.topCustomers}</h3>
            <Barras filas={clientes.map(([id, c]) => ({ id, nombre: c.nombre || p.noName, n: c.monto, texto: p.customerRow({ count: c.pedidos, total: dinero(c.monto) }) }))} />
          </section>
          <section className="td-card td-bloque">
            <h3>{p.topProducts}</h3>
            <ul className="td-ranking">
              {productos.map(([id, x]) => (
                <li key={id}>
                  <div>
                    <b>{x.nombre}</b>
                    <span>{p.unitsSold({ count: x.unidades, total: dinero(x.monto) })}</span>
                  </div>
                  {x.opciones.size > 0 && (
                    <small>
                      {[...x.opciones]
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 6)
                        .map(([op, n]) => `${op}: ${n}`)
                        .join(' · ')}
                    </small>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <div className="td-acciones">
        <button className="td-btn td-btn-linea" onClick={exportar} disabled={!ventas.length}>
          {p.exportCsv}
        </button>
        {copiado && <span className="td-tenue">{p.csvCopied}</span>}
      </div>
    </>
  )
}

/** One person who bought or left their details: from their row and the orders the seller took. */
interface Cliente {
  id: string
  nombre: string
  telefono: string
  cumple: string
  pedidos: number
  gastado: number
  ultimo: string
}

export function Clientes(props: PanelProps) {
  const { w, dinero, locale, tienda, hoy } = props
  const p = w.panel
  const { todos, clientes: filas } = useLibro(props)
  const [filtro, setFiltro] = React.useState<'todos' | 'cumple'>('todos')
  const [q, setQ] = React.useState('')
  const libro = new Map<string, Cliente>()
  for (const [id, c] of Object.entries(filas)) {
    const { nombre, telefono } = datosDeCliente(c)
    if (!nombre) continue
    libro.set(id, { id, nombre, telefono, cumple: leerCumple(c?.cumple), pedidos: 0, gastado: 0, ultimo: '' })
  }
  for (const o of todos) {
    if (!vendido(o)) continue
    const c = libro.get(o.cliente) ?? { id: o.cliente, nombre: o.nombre, telefono: o.telefono, cumple: '', pedidos: 0, gastado: 0, ultimo: '' }
    libro.set(o.cliente, c)
    c.pedidos += 1
    c.gastado += o.total
    if (o.fecha > c.ultimo) c.ultimo = o.fecha
  }
  const mes = hoy.slice(5, 7)
  const t = q.trim().toLocaleLowerCase()
  const lista = [...libro.values()]
    .filter((c) => (filtro === 'todos' || c.cumple.startsWith(`${mes}-`)) && (!t || `${c.nombre} ${c.telefono}`.toLocaleLowerCase().includes(t)))
    .sort((a, b) => (filtro === 'cumple' ? a.cumple.localeCompare(b.cumple) : b.gastado - a.gastado))
  const fecha = (f: string) => (Number.isFinite(Date.parse(f)) ? new Date(f).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '')
  // A leap year, so 29 February is a day too.
  const cumple = (c: string) => new Date(`2024-${c}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.customersTitle}</h1>
        <p>{p.customersIntro}</p>
      </div>
      <div className="td-acciones">
        <nav className="td-filtros" aria-label={p.filter}>
          {(['todos', 'cumple'] as const).map((k) => (
            <button key={k} className={filtro === k ? 'on' : ''} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
              {p.customerFilters[k]}
            </button>
          ))}
        </nav>
        <label className="td-buscar td-buscar-panel">
          <input type="search" placeholder={p.customerSearch} aria-label={p.customerSearch} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      {lista.length === 0 ? (
        <div className="td-card td-vacio">{filtro === 'cumple' ? p.noBirthdays : p.noCustomers}</div>
      ) : (
        <div className="td-clientes">
          {lista.map((c) => {
            const wa = waDe(c.telefono)
            const cumpleMes = c.cumple.startsWith(`${mes}-`)
            const texto = cumpleMes ? p.birthdayText({ name: c.nombre.split(' ')[0], shop: tienda.nombre }) : p.helloText({ name: c.nombre.split(' ')[0], shop: tienda.nombre })
            return (
              <article key={c.id} className="td-card td-cliente">
                <div>
                  <b>{c.nombre}</b>
                  <small>
                    {p.customerOrders({ count: c.pedidos })} · {dinero(c.gastado)}
                    {c.ultimo && ` · ${p.lastOrder({ date: fecha(c.ultimo) })}`}
                  </small>
                  {c.cumple && <small className={cumpleMes ? 'td-quedan' : 'td-tenue'}>{p.birthdayOn({ date: cumple(c.cumple) })}</small>}
                </div>
                {wa ? (
                  <a className="td-btn td-btn-wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer">
                    {cumpleMes ? p.sayHappyBirthday : p.writeWhatsapp}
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
