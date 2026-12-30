import * as React from 'react'
import { cents, lista, propio } from './datos'
import type { Categoria, Producto } from './datos'
import { cambiarCatalogo, idNuevo } from './controles'
import { MAX_BYTES, MAX_FILAS, aCSV, clave, descargar, leerCSV, precioDeTexto, separadorPara } from './planilla'

/*
 * A catalog from a spreadsheet: the seller pastes it or uploads it as CSV, sees each row with what
 * will happen (add, update, or why not) and then adds them in one go. A row updates the product with
 * the same name (or id); only the columns the sheet has change.
 */

type W = Record<string, any>
const MAX_PRODUCTOS = 500

/** Each column the import knows, and the headers people give it. */
const COLUMNAS: Record<string, string[]> = {
  id: ['id', 'codigo', 'sku'],
  nombre: ['nombre', 'producto', 'name', 'product', 'titulo'],
  precio: ['precio', 'price', 'valor'],
  categoria: ['categoria', 'category', 'rubro'],
  desc: ['descripcion', 'desc', 'description', 'detalle'],
  opcion: ['opcion', 'opcion1', 'option', 'option1'],
  valores: ['valores', 'valores1', 'values', 'values1'],
  opcion2: ['opcion2', 'option2'],
  valores2: ['valores2', 'values2'],
  stock: ['stock', 'cantidad', 'unidades'],
  oferta: ['oferta', 'preciooferta', 'sale', 'saleprice'],
}

interface Fila {
  n: number
  nombre: string
  accion: 'nuevo' | 'actualizar' | 'error'
  errores: string[]
  /** The fields to write, as the store keeps them. */
  campos: Record<string, unknown>
  categoria: string
  existente?: string
}

export function Importar({
  w,
  dinero,
  locale,
  crudo,
  productos,
  categorias,
  onListo,
}: {
  w: W
  dinero: (n: number) => string
  locale: string
  crudo: any
  productos: Producto[]
  categorias: Categoria[]
  onListo: () => void
}) {
  const p = w.panel
  const [texto, setTexto] = React.useState('')
  const [aviso, setAviso] = React.useState('')

  const filas = React.useMemo((): { filas: Fila[]; sinNombre: boolean; recortado: boolean } => {
    const celdas = leerCSV(texto)
    if (celdas.length < 2) return { filas: [], sinNombre: false, recortado: false }
    const cab = celdas[0].map(clave)
    const col = (k: string) => cab.findIndex((h) => COLUMNAS[k].includes(h))
    const idx = Object.fromEntries(Object.keys(COLUMNAS).map((k) => [k, col(k)]))
    if (idx.nombre < 0) return { filas: [], sinNombre: true, recortado: false }
    const porNombre = new Map(productos.map((x) => [clave(propio(crudo?.productos, x.id)?.nombre ?? x.nombre), x.id]))
    const porId = new Set(productos.map((x) => x.id))
    const vistos = new Set<string>()
    const salida = celdas.slice(1, MAX_FILAS + 1).map((c, i): Fila => {
      const v = (k: string) => (idx[k] >= 0 ? (c[idx[k]] ?? '').trim() : undefined)
      const errores: string[] = []
      const nombre = (v('nombre') ?? '').slice(0, 120)
      const campos: Record<string, unknown> = {}
      if (!nombre) errores.push(p.importNoName)
      else campos.nombre = nombre
      const precio = v('precio')
      if (precio !== undefined && precio !== '') {
        const n = precioDeTexto(precio)
        if (n === null || n <= 0) errores.push(p.importBadPrice({ value: precio.slice(0, 20) }))
        else campos.precio = cents(n)
      }
      const oferta = v('oferta')
      if (oferta !== undefined && oferta !== '') {
        const n = precioDeTexto(oferta)
        if (n === null) errores.push(p.importBadPrice({ value: oferta.slice(0, 20) }))
        else campos.oferta = cents(n)
      }
      const stock = v('stock')
      if (stock !== undefined && stock !== '') {
        if (!/^\d{1,6}$/.test(stock)) errores.push(p.importBadStock({ value: stock.slice(0, 20) }))
        else campos.stock = Number(stock)
      }
      const desc = v('desc')
      if (desc !== undefined) campos.desc = desc.slice(0, 1000)
      for (const k of ['opcion', 'opcion2'] as const) {
        const x = v(k)
        if (x !== undefined) campos[k] = x.slice(0, 40)
      }
      for (const k of ['valores', 'valores2'] as const) {
        const x = v(k)
        if (x !== undefined)
          campos[k] = lista(x.replace(/[;/|]/g, ','))
            .slice(0, 30)
            .map((s) => s.slice(0, 40))
            .join(', ')
      }
      const id = v('id')
      const existente = id && porId.has(id) ? id : nombre ? porNombre.get(clave(nombre)) : undefined
      const llave = existente ?? clave(nombre)
      if (nombre && vistos.has(llave)) errores.push(p.importRepeated)
      vistos.add(llave)
      if (!existente && nombre && campos.precio === undefined && !errores.length) errores.push(p.importNeedPrice)
      return { n: i + 2, nombre, accion: errores.length ? 'error' : existente ? 'actualizar' : 'nuevo', errores, campos, categoria: v('categoria') ?? '', existente }
    })
    return { filas: salida, sinNombre: false, recortado: celdas.length - 1 > MAX_FILAS }
  }, [texto, productos, crudo, p])

  const nuevos = filas.filas.filter((f) => f.accion === 'nuevo')
  const cambios = filas.filas.filter((f) => f.accion === 'actualizar')
  const sobra = productos.length + nuevos.length > MAX_PRODUCTOS

  const leerArchivo = async (f: File | undefined) => {
    setAviso('')
    if (!f) return
    if (f.size > MAX_BYTES) return setAviso(p.importTooBig)
    if (/\.xlsx?$/i.test(f.name)) return setAviso(p.importNotCsv)
    setTexto(await f.text())
  }

  const aplicar = () => {
    if (sobra || !(nuevos.length + cambios.length)) return
    const porNombreCat = new Map(categorias.map((c) => [clave(propio(crudo?.categorias, c.id)?.nombre ?? c.nombre), c.id]))
    cambiarCatalogo((d) => {
      let orden = productos.length
      let ordenCat = categorias.length
      const categoriaDe = (nombre: string) => {
        if (!nombre) return undefined
        const k = clave(nombre)
        const ya = porNombreCat.get(k) ?? (Object.hasOwn(d.categorias, k) ? k : undefined)
        if (ya) return ya
        const id = k.slice(0, 40) || idNuevo('c')
        d.categorias[id] = { nombre: nombre.slice(0, 40), orden: ++ordenCat }
        porNombreCat.set(k, id)
        return id
      }
      for (const f of [...nuevos, ...cambios]) {
        const categoria = categoriaDe(f.categoria)
        if (f.existente) {
          d.productos[f.existente] = { ...d.productos[f.existente], ...f.campos, ...(categoria ? { categoria } : {}) }
        } else {
          d.productos[idNuevo('p')] = {
            nombre: '',
            desc: '',
            precio: 0,
            categoria: categoria ?? '',
            foto: '',
            estado: 'nuevo',
            visible: 'si',
            opcion: '',
            valores: '',
            opcion2: '',
            valores2: '',
            agotadas: '',
            orden: ++orden,
            ...f.campos,
          }
        }
      }
    })
    setAviso(p.importDone({ added: nuevos.length, updated: cambios.length }))
    setTexto('')
  }

  const ejemplo = () => {
    const txt = aCSV([p.importExampleHeader, p.importExampleRow1, p.importExampleRow2], separadorPara(locale))
    if (!descargar('catalogo-ejemplo.csv', txt)) {
      void navigator.clipboard?.writeText(txt)
      setAviso(p.csvCopied)
    }
  }

  return (
    <section className="td-card td-bloque td-form td-importar">
      <h3>{p.importTitle}</h3>
      <small>{p.importHelp}</small>
      <div className="td-acciones">
        <label className="td-btn td-btn-linea">
          {p.importFile}
          <input type="file" accept=".csv,.txt,text/csv,text/plain" className="td-sr" onChange={(e) => void leerArchivo(e.target.files?.[0])} />
        </label>
        <button className="td-link" onClick={ejemplo}>
          {p.importExample}
        </button>
      </div>
      <label className="td-campo">
        {p.importPaste}
        <textarea rows={5} value={texto} maxLength={MAX_BYTES} placeholder={p.importPastePh} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
      </label>
      {aviso && (
        <p className="td-aviso" role="status">
          {aviso}
        </p>
      )}
      {filas.sinNombre && (
        <p className="td-error" role="alert">
          {p.importNoNameColumn}
        </p>
      )}
      {filas.filas.length > 0 && (
        <>
          <p>
            <b>{p.importSummary({ added: nuevos.length, updated: cambios.length, errors: filas.filas.length - nuevos.length - cambios.length })}</b>
          </p>
          {filas.recortado && <p className="td-alerta">{p.importTooMany({ count: MAX_FILAS })}</p>}
          {sobra && <p className="td-alerta">{p.importCatalogFull({ count: MAX_PRODUCTOS })}</p>}
          <ol className="td-vista-previa">
            {filas.filas.map((f) => (
              <li key={f.n} className={`td-ip-${f.accion}`}>
                <span className="td-tenue">{p.importRow({ n: f.n })}</span>
                <b>{f.nombre || '—'}</b>
                <span>
                  {typeof f.campos.precio === 'number' && dinero((f.campos.precio as number) / 100)}
                  {f.categoria && ` · ${f.categoria}`}
                  {typeof f.campos.stock === 'number' && ` · ${p.unitsLeft({ count: f.campos.stock })}`}
                </span>
                <span className={f.accion === 'error' ? 'td-alerta' : 'td-tenue'}>{f.accion === 'error' ? f.errores.join(' · ') : p.importActions[f.accion]}</span>
              </li>
            ))}
          </ol>
          <div className="td-acciones">
            <button className="td-btn td-btn-acento" onClick={aplicar} disabled={sobra || !(nuevos.length + cambios.length)}>
              {p.importApply({ count: nuevos.length + cambios.length })}
            </button>
            <button
              className="td-btn td-btn-linea"
              onClick={() => {
                setTexto('')
                onListo()
              }}
            >
              {p.cancel}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
