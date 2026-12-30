import * as React from 'react'
import { FOTOS } from './fotos'
import type { Producto } from './datos'

/** The shop's initials, from its name: "La Tiendita" → "LT". */
export const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p))
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || nombre.slice(0, 2).toUpperCase()

/** The shop's mark: its initials in a circle of the shop's colour. */
export function Marca({ nombre, size = 40 }: { nombre: string; size?: number }) {
  return (
    <span className="td-marca" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {iniciales(nombre)}
    </span>
  )
}

/**
 * A product's picture, or a clear empty slot while it has none. The seller sees "Add your photo";
 * a customer sees a quiet tag shape, never a broken image.
 */
export function Foto({ p, vendedor, w, className = '' }: { p: Producto; vendedor?: boolean; w: any; className?: string }) {
  const src = p.foto ? FOTOS[p.foto] : undefined
  if (src) return <img className={`td-foto ${className}`} src={src} alt={p.nombre} loading="lazy" />
  return (
    <span className={`td-foto td-sinfoto ${className}`} role="img" aria-label={vendedor ? w.addPhoto : p.nombre}>
      <svg viewBox="0 0 64 64" width="38%" aria-hidden="true">
        {vendedor ? (
          <>
            <rect x="8" y="18" width="48" height="34" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M22 18 l4 -6 h12 l4 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="32" cy="35" r="9" fill="none" stroke="currentColor" strokeWidth="3" />
          </>
        ) : (
          <>
            <path d="M10 30 L30 10 H52 V32 L32 52 Z" fill="currentColor" opacity=".18" />
            <path d="M10 30 L30 10 H52 V32 L32 52 Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="43" cy="19" r="4" fill="currentColor" />
          </>
        )}
      </svg>
      {vendedor && <small>{w.addPhoto}</small>}
    </span>
  )
}

/** The hero's soft shapes, in the shop's colour. */
export function Formas() {
  return (
    <svg className="td-formas" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="320" cy="70" r="120" fill="var(--td-acento)" opacity=".22" />
      <circle cx="60" cy="340" r="90" fill="var(--td-acento)" opacity=".14" />
      <rect x="150" y="250" width="150" height="150" rx="40" fill="var(--td-acento)" opacity=".1" transform="rotate(-12 225 325)" />
    </svg>
  )
}

export const IconoCarrito = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l-1.4 11.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8z" />
    <path d="M9 8a3 3 0 0 1 6 0" />
  </svg>
)
export const IconoBuscar = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
)
export const IconoWhatsapp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5Zm0 17.2a7.7 7.7 0 0 1-3.9-1.1l-.3-.2-2.8.8.8-2.7-.2-.3A7.7 7.7 0 1 1 12 19.7Zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.3 6.3 0 0 1-3.1-2.7c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
  </svg>
)
export const IconoCompartir = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
)
