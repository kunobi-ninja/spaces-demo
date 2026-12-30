import * as React from 'react'
import { cents, propio } from './datos'
import { useLibro } from './libro'
import type { PanelProps } from './Panel'
import { Campo, Interruptor, cambiarCatalogo, idNuevo, numeroDe } from './controles'
import { enFechas, normalizarCupon } from './reglas'

/*
 * Promos the shop shows (a banner with a title, a line, a product and dates) and the seller's
 * coupons. Coupons are in a part of the catalog only the seller reads, so a customer cannot list
 * them: the customer types a code and the panel checks it when the order comes in.
 */

const MAX_PROMOS = 20
const MAX_CUPONES = 50

export function Promos(props: PanelProps) {
  const { w, dinero, locale, tienda, crudo, productos, hoy } = props
  const p = w.panel
  const { usos } = useLibro(props)
  const [codigo, setCodigo] = React.useState('')
  const fecha = (d: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '')
  const setPromo = (id: string, campo: string, valor: unknown) => cambiarCatalogo((d) => void (d.promos[id] = { ...d.promos[id], [campo]: valor }))
  const setCupon = (id: string, campo: string, valor: unknown) => cambiarCatalogo((d) => void (d.cupones[id] = { ...d.cupones[id], [campo]: valor }))
  const cupones = Object.entries((crudo?.cupones ?? {}) as Record<string, any>)
  const existe = (c: string) => cupones.some(([, x]) => normalizarCupon(x?.codigo) === c)
  const nuevoCodigo = normalizarCupon(codigo)

  const agregarPromo = () => {
    if (tienda.promos.length >= MAX_PROMOS) return
    cambiarCatalogo((d) => void (d.promos[idNuevo('promo')] = { titulo: p.promoNew, texto: '', producto: '', desde: hoy, hasta: '', activa: 'si' }))
  }
  const agregarCupon = () => {
    if (!nuevoCodigo || existe(nuevoCodigo) || cupones.length >= MAX_CUPONES) return
    cambiarCatalogo((d) => void (d.cupones[idNuevo('cupon')] = { codigo: nuevoCodigo, tipo: 'porcentaje', porcentaje: 10, monto: 0, minimo: 0, vence: '', max_usos: 0, activo: 'si' }))
    setCodigo('')
  }

  return (
    <>
      <div className="td-panel-cab">
        <h1>{p.promosTitle}</h1>
        <p>{p.promosIntro}</p>
      </div>

      <section className="td-card td-bloque td-form">
        <h3>{p.promosBanner}</h3>
        <small>{p.promosBannerHelp}</small>
        {tienda.promos.map((x) => {
          const fila = propio(crudo?.promos, x.id) ?? {}
          const vigente = x.activa && enFechas(hoy, x.desde, x.hasta)
          return (
            <fieldset key={x.id} className="td-grupo">
              <legend>
                {x.titulo || p.promoNew} <span className={`td-chip ${vigente ? 'td-chip-nuevo' : 'td-chip-agotado'}`}>{vigente ? p.promoLive : p.promoOff}</span>
              </legend>
              <Campo label={p.promoTitle} valor={fila.titulo ?? ''} onGuardar={(v) => setPromo(x.id, 'titulo', v.trim().slice(0, 80))} />
              <Campo label={p.promoText} valor={fila.texto ?? ''} onGuardar={(v) => setPromo(x.id, 'texto', v.trim().slice(0, 240))} />
              <label className="td-campo">
                {p.promoProduct}
                <select value={x.producto} onChange={(e) => setPromo(x.id, 'producto', e.target.value)}>
                  <option value="">{p.promoNoProduct}</option>
                  {productos.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <div className="td-dos">
                <Campo label={p.from} tipo="date" valor={fila.desde ?? ''} onGuardar={(v) => setPromo(x.id, 'desde', v)} />
                <Campo label={p.until} tipo="date" valor={fila.hasta ?? ''} onGuardar={(v) => setPromo(x.id, 'hasta', v)} />
              </div>
              <Interruptor label={p.promoActive} on={x.activa} onChange={(on) => setPromo(x.id, 'activa', on ? 'si' : 'no')} />
              <button className="td-link td-peligro" onClick={() => cambiarCatalogo((d) => void delete d.promos[x.id])}>
                {p.remove}
              </button>
            </fieldset>
          )
        })}
        <button className="td-btn td-btn-linea" onClick={agregarPromo} disabled={tienda.promos.length >= MAX_PROMOS}>
          + {p.promoAdd}
        </button>
      </section>

      <section className="td-card td-bloque td-form">
        <h3>{p.couponsTitle}</h3>
        <small>{p.couponsHelp}</small>
        {cupones.map(([id, c]) => {
          const cod = normalizarCupon(c?.codigo)
          const fijo = c?.tipo === 'fijo'
          const usados = usos(cod)
          const vencido = typeof c?.vence === 'string' && c.vence && hoy > c.vence
          return (
            <fieldset key={id} className="td-grupo">
              <legend>
                <code>{cod}</code> · {p.couponUses({ count: usados })}
                {Number.isInteger(c?.max_usos) && c.max_usos > 0 && ` / ${c.max_usos}`}
                {vencido && <span className="td-chip td-chip-agotado"> {p.couponExpired}</span>}
              </legend>
              <div className="td-dos">
                <label className="td-campo">
                  {p.couponKind}
                  <select value={fijo ? 'fijo' : 'porcentaje'} onChange={(e) => setCupon(id, 'tipo', e.target.value)}>
                    <option value="porcentaje">{p.couponPercent}</option>
                    <option value="fijo">{p.couponFixed}</option>
                  </select>
                </label>
                {fijo ? (
                  <Campo label={p.couponAmount} tipo="number" valor={(c?.monto ?? 0) / 100 || ''} onGuardar={(v) => setCupon(id, 'monto', cents(numeroDe(v)))} />
                ) : (
                  <Campo label={p.couponPct} tipo="number" valor={c?.porcentaje ?? ''} onGuardar={(v) => setCupon(id, 'porcentaje', Math.min(100, numeroDe(v)))} />
                )}
                <Campo label={p.couponMin} tipo="number" valor={(c?.minimo ?? 0) / 100 || ''} placeholder={dinero(0)} onGuardar={(v) => setCupon(id, 'minimo', cents(numeroDe(v)))} />
                <Campo label={p.couponMax} tipo="number" valor={c?.max_usos || ''} placeholder={p.couponNoLimit} onGuardar={(v) => setCupon(id, 'max_usos', Math.min(100_000, numeroDe(v)))} />
                <Campo label={p.couponUntil} tipo="date" valor={c?.vence ?? ''} onGuardar={(v) => setCupon(id, 'vence', v)} />
              </div>
              <Interruptor label={p.couponActive} on={c?.activo !== 'no'} onChange={(on) => setCupon(id, 'activo', on ? 'si' : 'no')} />
              {c?.vence && <small className="td-tenue">{p.couponValidUntil({ date: fecha(c.vence) })}</small>}
              <button className="td-link td-peligro" onClick={() => cambiarCatalogo((d) => void delete d.cupones[id])}>
                {p.remove}
              </button>
            </fieldset>
          )
        })}
        <div className="td-agregar-cat">
          <input
            value={codigo}
            placeholder={p.couponNew}
            aria-label={p.couponNew}
            maxLength={24}
            autoCapitalize="characters"
            onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && agregarCupon()}
          />
          <button className="td-btn td-btn-linea" onClick={agregarCupon} disabled={!nuevoCodigo || existe(nuevoCodigo)}>
            {p.addCategory}
          </button>
        </div>
        {nuevoCodigo && existe(nuevoCodigo) && <small className="td-alerta">{p.couponExists}</small>}
      </section>
    </>
  )
}
