import assert from 'node:assert/strict'
import { register } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'

// tienda/src/datos.ts imports React and the `kunobi` module for its hooks; these tests use the plain
// functions, so stubs will do. Its own imports have no extension, as the page's bundler allows.
register(
  `data:text/javascript,${encodeURIComponent(
    `export async function resolve(specifier, context, next) {
      if (specifier === 'react') return { url: 'data:text/javascript,export const useState = () => []', shortCircuit: true }
      if (specifier === 'kunobi') return { url: 'data:text/javascript,export const edit = () => {}; export const useStore = () => {}; export const useStoreStatus = () => {}', shortCircuit: true }
      if (specifier.startsWith('./') && !/\\.[a-z]+$/.test(specifier)) return next(specifier + '.ts', context)
      return next(specifier, context)
    }`
  )}`
)
const { FECHA_MINIMA, fechaDelPedido, leerPedidos, momentoDe } = await import(resolve(import.meta.dirname, '../tienda/src/datos.ts'))

const pedido = (fecha) => JSON.stringify([{ id: 'visitor:a:1', numero: 'T-1', fecha, items: [{ id: 'taza', n: 1, precio: 9500 }], total: 9500 }])

test("an order's date is kept one canonical way, whatever the customer wrote", () => {
  const ahora = Date.parse('2026-12-29T15:00:00.000Z')
  assert.equal(fechaDelPedido('2026-12-29T12:00:00.000Z', ahora), '2026-12-29T12:00:00.000Z')
  // Another way of writing the same moment is written the one way.
  assert.equal(fechaDelPedido('2026-12-29T09:00:00-03:00', ahora), '2026-12-29T12:00:00.000Z')
  // Not a date, not text, too long, or more than a day ahead: refused.
  for (const x of ['mañana', '', null, 42, { a: 1 }, `2026-12-29${' '.repeat(40)}`, '2099-01-01T00:00:00Z', '2026-12-31T00:00:00Z']) assert.equal(fechaDelPedido(x, ahora), null, String(x))
  // A clock a few hours fast still counts.
  assert.equal(fechaDelPedido('2026-12-29T20:00:00.000Z', ahora), '2026-12-29T20:00:00.000Z')
  // Very old: the oldest date.
  assert.equal(fechaDelPedido('1970-01-01T00:00:00Z', ahora), new Date(FECHA_MINIMA).toISOString())
})

test('leerPedidos leaves out an order without a real date and gives the same date every time', () => {
  assert.deepEqual(leerPedidos(pedido('not a date'), 'visitor:a'), [])
  assert.deepEqual(leerPedidos(pedido('2099-01-01T00:00:00Z'), 'visitor:a'), [])
  const a = leerPedidos(pedido('2026-12-20T11:10:00-03:00'), 'visitor:a')
  const b = leerPedidos(pedido('2026-12-20T11:10:00-03:00'), 'visitor:a')
  assert.equal(a[0].fecha, '2026-12-20T14:10:00.000Z')
  assert.equal(a[0].fecha, b[0].fecha)
})

test('orders sort by their moment, not by how the date text reads', () => {
  const fechas = ['2026-12-20T14:10:00.000Z', '2026-12-28T11:45:00.000Z', '']
  assert.deepEqual([...fechas].sort((x, y) => momentoDe(y) - momentoDe(x)), ['2026-12-28T11:45:00.000Z', '2026-12-20T14:10:00.000Z', ''])
})
