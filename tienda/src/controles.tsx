import * as React from 'react'
import { edit } from 'kunobi'
import { CATALOGO } from './datos'

/* The panel's form controls, shared by its sections. */

/** A text box that saves when you leave it (or press Enter), not on every key. */
export function Campo({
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

export function Interruptor({ label, on, onChange, ayuda, disabled }: { label: string; on: boolean; onChange: (on: boolean) => void; ayuda?: string; disabled?: boolean }) {
  return (
    <label className="td-interruptor">
      <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <b>{label}</b>
        {ayuda && <small>{ayuda}</small>}
      </span>
    </label>
  )
}

export const cambiarCatalogo = (f: (d: any) => void) => void edit(CATALOGO, f)
/** A number box's value in whole units, whatever was typed ("$15.000" is 15000); an empty one is 0. */
export const numeroDe = (v: string) => Number(v.replace(/\D/g, '')) || 0
/** A row id nobody else will pick: `z-k3f9q2`. */
export const idNuevo = (prefijo: string) => `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`


/** Horizontal bars: a name, a bar as long as its share of the largest, and a number. */
export function Barras({ filas, vacio }: { filas: { id: string; nombre: string; n: number; texto?: string }[]; vacio?: string }) {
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
