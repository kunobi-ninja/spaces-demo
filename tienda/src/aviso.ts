import * as React from 'react'
import * as kunobi from 'kunobi'
import { leerPedidos, usePedidos } from './datos'

/*
 * A short chime when a new order arrives while the seller has the panel open. Browsers only play
 * sound after a tap on the page, so the sound is ready from the seller's first tap (turning it on is
 * one); until then a new order still shows on screen. Whether it is on is kept on this device.
 */

const useGuardado: <T>(clave: string, inicial: T) => [T, (v: T) => void] = (kunobi as any).useSavedState ?? ((_clave: string, inicial: any) => React.useState(inicial))

type Contexto = AudioContext
const crearContexto = (): Contexto | null => {
  const C = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext
  try {
    return C ? new C() : null
  } catch {
    return null
  }
}

/** Two soft notes, a fifth apart, under half a second. */
function sonar(ctx: Contexto) {
  const t = ctx.currentTime
  for (const [i, f] of [660, 990].entries()) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f
    const t0 = t + i * 0.14
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32)
    o.connect(g).connect(ctx.destination)
    o.start(t0)
    o.stop(t0 + 0.34)
  }
}

export interface Aviso {
  sonido: boolean
  setSonido: (on: boolean) => void
  /** Sound can play: the seller tapped the page since it opened. */
  listo: boolean
  /** The last order that arrived while the panel was open: its number and customer. */
  nuevo: { numero: string; nombre: string } | null
  cerrar: () => void
  probar: () => void
}

export function useAvisoPedidos(activo: boolean): Aviso {
  const { clientes } = usePedidos()
  const [sonido, setGuardado] = useGuardado<boolean>('sonido_pedidos', false)
  const [listo, setListo] = React.useState(false)
  const [nuevo, setNuevo] = React.useState<Aviso['nuevo']>(null)
  const ctx = React.useRef<Contexto | null>(null)
  const conocidos = React.useRef<Set<string> | null>(null)
  const ocultar = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(ocultar.current), [])

  const despertar = React.useCallback(() => {
    ctx.current ??= crearContexto()
    void ctx.current?.resume?.().then(() => setListo(ctx.current?.state === 'running'))
  }, [])

  // Any tap readies the sound.
  React.useEffect(() => {
    if (!activo) return
    addEventListener('pointerdown', despertar)
    addEventListener('keydown', despertar)
    return () => {
      removeEventListener('pointerdown', despertar)
      removeEventListener('keydown', despertar)
    }
  }, [activo, despertar])

  // The orders there when the panel opens are known; one that appears later is new.
  const ids = Object.entries(clientes).flatMap(([id, c]) => leerPedidos(c?.pedidos, id).map((o) => ({ id: o.id, numero: o.numero, nombre: typeof c?.nombre === 'string' ? c.nombre.slice(0, 40) : '' })))
  const firma = ids.map((o) => o.id).join('|')
  React.useEffect(() => {
    if (!activo) return
    if (!conocidos.current) {
      conocidos.current = new Set(ids.map((o) => o.id))
      return
    }
    const llegados = ids.filter((o) => !conocidos.current!.has(o.id))
    for (const o of llegados) conocidos.current.add(o.id)
    if (!llegados.length) return
    setNuevo(llegados[llegados.length - 1])
    clearTimeout(ocultar.current)
    ocultar.current = setTimeout(() => setNuevo(null), 12_000)
    if (sonido && ctx.current?.state === 'running') sonar(ctx.current)
    // `ids` is read through `firma`, which changes whenever the orders do.
  }, [activo, firma, sonido])

  return {
    sonido,
    setSonido: (on: boolean) => {
      setGuardado(on)
      if (on) despertar()
    },
    listo,
    nuevo,
    cerrar: () => setNuevo(null),
    probar: () => {
      despertar()
      if (ctx.current) sonar(ctx.current)
    },
  }
}
