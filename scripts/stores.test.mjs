import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

const repo = resolve(import.meta.dirname, '..')
const stores = join(repo, '.kunobi/stores')
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))

/** Why a store refuses `value` in a value field, as Kunobi does; undefined when it takes it. `null` clears a field. */
function refused(kind, value) {
  if (value === null) return undefined
  switch (kind.kind) {
    case 'text':
      return typeof value === 'string' && Buffer.byteLength(value) <= 4096 ? undefined : 'is text of at most 4096 bytes'
    case 'longtext':
      return typeof value === 'string' && Buffer.byteLength(value) <= 256 * 1024 ? undefined : 'is text of at most 262144 bytes'
    case 'enum':
      return kind.values.includes(value) ? undefined : `is one of: ${kind.values.join(', ')}`
    case 'int':
      return Number.isSafeInteger(value) && value >= (kind.min ?? -Infinity) && value <= (kind.max ?? Infinity)
        ? undefined
        : `is a whole number from ${kind.min ?? 'any'} to ${kind.max ?? 'any'}`
    case 'money':
      return Number.isSafeInteger(value) ? undefined : 'is a whole number'
    default:
      return `is a ${kind.kind}, which this test does not check yet`
  }
}

/** Every value of `data` the store's `fields` refuse, each once with how many rows hold it. */
function problems(fields, data) {
  const found = new Map()
  const note = (name, why, value) => {
    const text = `${name} ${why} (holds ${JSON.stringify(value)})`
    found.set(text, (found.get(text) ?? 0) + 1)
  }
  for (const [name, value] of Object.entries(data)) {
    const field = fields[name]
    if (!field) note(name, 'is not a field of the store', value)
    else if (field.kind === 'rows' || field.kind === 'ordered') {
      const rows = field.kind === 'rows' ? Object.values(value) : value.map(({ id: _, ...row }) => row)
      for (const row of rows) {
        for (const [key, cell] of Object.entries(row)) {
          const why = field.fields[key] ? refused(field.fields[key], cell) : 'is not a field of the row'
          if (why) note(`${name}.${key}`, why, cell)
        }
      }
    } else if (field.kind === 'counters') {
      for (const by of Object.values(value)) if (!Number.isSafeInteger(by)) note(name, 'counts whole numbers', by)
    } else {
      const why = refused(field, value)
      if (why) note(name, why, value)
    }
  }
  return [...found].map(([text, rows]) => `${text}, ${rows} times`)
}

// Kunobi refuses a whole file for one value its store does not take, and then the demo cannot be hosted.
for (const name of readdirSync(stores)) {
  const store = json(join(stores, name, 'store.json'))
  for (const file of [store.data, store.view].filter(Boolean)) {
    test(`${name} takes every value in ${file}`, () => {
      assert.deepEqual(problems(store.fields, json(join(repo, file))), [])
    })
  }
}
