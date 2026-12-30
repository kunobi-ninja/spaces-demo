#!/usr/bin/env node
/**
 * Builds the catalog Kunobi reads: every page demo, the gallery's picks
 * (`gallery.json`, in its order) first and marked `gallery`, then the other
 * pages the root `index.mdx` lists (`EXAMPLES`, in its order; timelines, the
 * `*.mdx/` folders, are left out). Each demo is its entry page, every file in
 * its folder, the LiveStores its front matter names (with their view and
 * starting data) and the Fontsource CSS it imports (Latin only, font inlined).
 * A demo written in another language than English says so in `lang`
 * (front matter `lang`); its `translations` carry its title, description and
 * prompts per language, from the page's `locales/<lang>.json` (`meta.*`). Files
 * outside the demo's folder that its sources import (the shared `lib/i18n.ts`)
 * are published inside it (`trip/lib/i18n.ts`), with the imports pointing at
 * them, so the folder alone is the whole demo: "Make this mine" copies only the
 * folder into the person's space.
 * Its `category` (front matter `category`, one of `CATEGORIES`) is the shelf it sits on, and must
 * match its `kind` in `EXAMPLES`. A demo made for several people at once says how many in `players`
 * (front matter `players: { min, max? }`); one without `players` is for one person.
 * `home` is the root `index.mdx` with the files it imports. Every file is
 * written once to `<out>/objects/<sha256>`; `<out>/catalog.json` lists them.
 *
 * GitHub takes at most 1000 files per release, so a release uploads only the
 * files no earlier release holds. Given the previous catalog (`--previous`), a
 * file it lists is left out of `<out>/objects` and named with the release that
 * holds it (`release`); Kunobi downloads it from there. A version release is
 * therefore never deleted: later catalogs keep reading files from it.
 *
 *   node scripts/build-catalog.mjs --out out --release v2026.11.12 [--previous previous-catalog.json]
 */

import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, posix as posixPath, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { parse as parseYaml } from 'yaml'
import { localeDir, readLocales } from './i18n.mjs'

export const CATALOG_VERSION = 1
/** The most a gallery pick may weigh, cover included: the app downloads these ahead. */
export const DEMO_SIZE_CAP = 10 * 1024 * 1024
/** The most any other demo may weigh: the app downloads it when opened, and compiles under 32 MiB. */
export const PAGE_SIZE_CAP = 32 * 1024 * 1024
/** The oldest app that can run these demos. */
const MIN_APP_VERSION = '2.0.0'

const SKIPPED = [/\.DS_Store$/, /\.status\.json$/]
const SCRIPT = /\.(tsx?|jsx?)$/
const FONT_IMPORT = /['"](@fontsource\/[a-z0-9-]+\/[a-z0-9-]+\.css)['"]/g
// `from './x'`, `from"./x"`, `import './x'` and `import('./x')`: a relative import a page loads.
const RELATIVE_IMPORT = /(?:\bfrom\s*|\bimport(?:\s*\(\s*|\s*))['"](\.{1,2}\/[^'"]+)['"]/g
/** How an import without an extension resolves, in order. */
const IMPORT_SUFFIXES = ['', '.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mdx', '.json', '/index.ts', '/index.tsx', '/index.js']
const EXAMPLE = /\{\s*id:\s*'([^']+)',\s*href:\s*'([^']+)'([^}]*)/g
/** The gallery shelves a demo belongs to, front matter `category`; the index's `EXAMPLES` `kind`. */
export const CATEGORIES = ['life', 'work', 'ninja', 'play', 'film', 'study', 'christmas', 'invitations']

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const posix = (path) => path.split(sep).join('/')

async function walk(dir) {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...(await walk(path)))
    else if (!SKIPPED.some((skip) => skip.test(entry.name))) found.push(path)
  }
  return found
}

function frontMatter(source, id) {
  const match = source.match(/^---\n([\s\S]*?)\n---/)
  if (!match) throw new Error(`${id}: the entry page has no front matter`)
  return parseYaml(match[1]) ?? {}
}

/**
 * A demo's `translations` from its locale files: `{ es: { title, description, prompts? } }`, for
 * each language whose file translates the title and description; undefined when none does.
 */
async function readTranslations(repo, entry, id) {
  const out = {}
  for (const [lang, { entries, errors }] of Object.entries(await readLocales(repo, localeDir(entry)))) {
    if (errors.length) throw new Error(`${id}: ${errors[0]}`)
    const title = entries['meta.title']?.text
    const description = entries['meta.description']?.text
    if (typeof title !== 'string' || typeof description !== 'string') continue
    out[lang] = { title, description }
    if (Array.isArray(entries['meta.prompts']?.text)) out[lang].prompts = entries['meta.prompts'].text.map(String)
  }
  return Object.keys(out).length ? out : undefined
}

/** `code` without its comments; strings, which may hold `/*` or `//`, are kept whole. */
export function stripComments(code) {
  let out = ''
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    if (ch === '"' || ch === "'" || ch === '`') {
      const start = i
      for (i++; i < code.length && code[i] !== ch && (ch === '`' || code[i] !== '\n'); i++) if (code[i] === '\\') i++
      out += code.slice(start, i + 1)
    } else if (ch === '/' && code[i + 1] === '/') {
      const end = code.indexOf('\n', i)
      i = end < 0 ? code.length : end - 1
    } else if (ch === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2)
      i = end < 0 ? code.length : end + 1
    } else out += ch
  }
  return out
}

/**
 * The code of the file at `path` that can import: a script whole, and of an MDX page only its ESM
 * blocks (paragraphs starting with `import` or `export`, outside code fences), without comments.
 * Markdown and the page's prose import nothing, whatever they quote.
 */
export function importingCode(path, text) {
  if (SCRIPT.test(path)) return stripComments(text)
  if (!path.endsWith('.mdx')) return ''
  const blocks = []
  let fence = null
  let block = null
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})/)?.[1]
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null
    } else if (marker) {
      fence = marker
      block = null
    } else if (!line.trim()) block = null
    else if (block) block.push(line)
    else if (/^(import|export)\b/.test(line)) blocks.push((block = [line]))
  }
  return blocks.map((lines) => stripComments(lines.join('\n'))).join('\n')
}

/** Where `specifier`, imported from `from`, lives (repository-relative), or undefined. */
async function resolveImport(repo, from, specifier) {
  const path = posixPath.normalize(posixPath.join(posixPath.dirname(from), specifier))
  for (const suffix of IMPORT_SUFFIXES) {
    if ((await stat(join(repo, path + suffix)).catch(() => null))?.isFile()) return path + suffix
  }
  return undefined
}

/** Adds to `contents` every file its sources import from outside them, and what those import. */
async function addImports(repo, contents) {
  const pending = [...contents.keys()]
  while (pending.length) {
    const path = pending.pop()
    for (const [, specifier] of importingCode(path, contents.get(path).toString('utf8')).matchAll(RELATIVE_IMPORT)) {
      const target = await resolveImport(repo, path, specifier.replace(/\?.*$/, ''))
      if (!target) throw new Error(`${path}: ${specifier} is imported but missing`)
      if (contents.has(target)) continue
      contents.set(target, await readFile(join(repo, target)))
      pending.push(target)
    }
  }
}

/**
 * Moves the files `contents` imports from outside the demo's folder `own` into it, at the same
 * path under it (`lib/i18n.ts` → `trip/lib/i18n.ts`), and points the folder's imports at them.
 * `imported` are the paths `addImports` added. Their imports among themselves keep working, as
 * they all move by the same prefix.
 */
async function placeShared(repo, id, own, contents, imported) {
  const moved = new Map([...imported].filter((path) => !path.startsWith(`${own}/`)).map((path) => [path, `${own}/${path}`]))
  if (moved.size === 0) return
  for (const [path, target] of moved) {
    if (contents.has(target)) throw new Error(`${id}: ${target} would hide the shared ${path}; rename one of them`)
    for (const [, specifier] of importingCode(path, contents.get(path).toString('utf8')).matchAll(RELATIVE_IMPORT)) {
      const resolved = await resolveImport(repo, path, specifier.replace(/\?.*$/, ''))
      if (resolved && !moved.has(resolved)) throw new Error(`${id}: the shared ${path} imports ${resolved}, which it cannot reach once inside the demo`)
    }
  }
  for (const path of [...contents.keys()]) {
    if (moved.has(path)) continue
    const text = contents.get(path).toString('utf8')
    let rewritten = text
    for (const [, specifier] of importingCode(path, text).matchAll(RELATIVE_IMPORT)) {
      const [bare, query = ''] = specifier.split(/(?=\?)/)
      const resolved = await resolveImport(repo, path, bare)
      if (!moved.has(resolved)) continue
      const from = posixPath.dirname(path)
      let next = posixPath.relative(from, posixPath.join(own, posixPath.normalize(posixPath.join(from, bare))))
      if (!next.startsWith('.')) next = `./${next}`
      for (const quote of ["'", '"']) {
        rewritten = rewritten.replace(
          new RegExp(`(\\b(?:from\\s*|import(?:\\s*\\(\\s*|\\s*)))${quote}${specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${quote}`, 'g'),
          `$1${quote}${next}${query}${quote}`
        )
      }
    }
    if (rewritten !== text) contents.set(path, Buffer.from(rewritten))
  }
  for (const [path, target] of moved) {
    contents.set(target, contents.get(path))
    contents.delete(path)
  }
}

/** One `@fontsource/<family>/<weight>.css`, keeping its Latin face with the woff2 inlined. */
async function fontCss(repo, specifier) {
  const [, family, file] = specifier.split('/')
  const dir = join(repo, 'node_modules', '@fontsource', family)
  const css = await readFile(join(dir, file), 'utf8').catch(() => {
    throw new Error(`${specifier} is not installed: add @fontsource/${family} to package.json`)
  })
  const weight = file.replace(/\.css$/, '')
  // Fontsource names its faces `<family>-latin-500-normal` and, for `500-italic.css`, `<family>-latin-500-italic`.
  const marker = weight.endsWith('-italic') ? `/* ${family}-latin-${weight} */` : `/* ${family}-latin-${weight}-normal */`
  const start = css.indexOf(marker)
  if (start < 0) throw new Error(`${specifier} has no Latin face`)
  const block = css.slice(start + marker.length, css.indexOf('}', start) + 1)
  const woff2 = block.match(/url\(\.\/(files\/[^)]+\.woff2)\)/)?.[1]
  if (!woff2) throw new Error(`${specifier} has no woff2 file`)
  const data = (await readFile(join(dir, woff2))).toString('base64')
  const face = block.replace(/src:[^;]+;/, `src: url(data:font/woff2;base64,${data}) format('woff2');`)
  return `/* ${family} ${weight}, Latin subset, from @fontsource/${family} (SIL Open Font License 1.1). */\n${face.trim()}\n`
}

/** The Fontsource CSS the sources among `contents` import, added to it. */
async function addFonts(repo, contents) {
  const fonts = new Set()
  for (const [path, bytes] of contents) {
    for (const match of importingCode(path, bytes.toString('utf8')).matchAll(FONT_IMPORT)) fonts.add(match[1])
  }
  for (const specifier of [...fonts].sort()) contents.set(specifier, Buffer.from(await fontCss(repo, specifier)))
}

function recorder(objects) {
  return (path, bytes) => {
    const hash = sha256(bytes)
    objects.set(hash, bytes)
    return { path, sha256: hash, size: bytes.length }
  }
}

/** The demos to build, in catalog order: `{ id, entry, gallery, kind? }` (`kind` from `EXAMPLES`). */
async function listDemos(repo) {
  const picks = JSON.parse(await readFile(join(repo, 'gallery.json'), 'utf8'))
  if (!Array.isArray(picks) || picks.length === 0) throw new Error('gallery.json must list at least one demo id')
  const hosted = await readIds(repo, 'hosted.json')
  const embedded = await readIds(repo, 'embedded.json')
  const demos = picks.map((id) => ({ id, entry: `${id}/index.mdx`, gallery: true }))
  const index = await readFile(join(repo, 'index.mdx'), 'utf8')
  for (const [, id, href, rest] of index.matchAll(EXAMPLE)) {
    const kind = rest.match(/kind:\s*'([^']+)'/)?.[1]
    const known = demos.find((demo) => demo.id === id)
    if (known) known.kind = kind
    if (known || href.endsWith('.mdx/')) continue
    demos.push({ id, entry: href.endsWith('/') ? `${href}index.mdx` : href, gallery: false, kind })
  }
  for (const [file, ids] of [['hosted.json', hosted], ['embedded.json', embedded]]) {
    for (const id of ids) if (!demos.some((demo) => demo.id === id)) throw new Error(`${file}: ${id} is not a demo in the catalog`)
  }
  for (const demo of demos) {
    demo.hosted = hosted.includes(demo.id)
    demo.embedded = embedded.includes(demo.id)
  }
  return demos
}

/**
 * The demo ids a list file names: `hosted.json` (a hosted web version, played in a session) or
 * `embedded.json` (played inside another site's page, such as kunobi.com's ideas); none when absent.
 */
async function readIds(repo, file) {
  const text = await readFile(join(repo, file), 'utf8').catch(() => '[]')
  let ids
  try {
    ids = JSON.parse(text)
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${error.message}`)
  }
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string') || new Set(ids).size !== ids.length) {
    throw new Error(`${file} must be a list of distinct demo ids`)
  }
  return ids
}

/** The paths every store keeps its rows in (`view` and `data`), for every store in the repo. */
async function storeFiles(repo) {
  const files = new Set()
  for (const name of await readdir(join(repo, '.kunobi/stores')).catch(() => [])) {
    const definition = JSON.parse(await readFile(join(repo, '.kunobi/stores', name, 'store.json'), 'utf8'))
    for (const key of ['view', 'data']) if (typeof definition[key] === 'string') files.add(definition[key])
  }
  return files
}

// A call or an import of a desktop-only hook in code: prose that merely names one is fine. A text
// check, so an early warning rather than a gate: on the web these hooks do not exist, and a demo
// that slips past fails visibly when played.
const DESKTOP_ONLY = /\b(useCamera|useSource)\s*\(|\bimport\s*\{[^}]*\b(useCamera|useSource)\b[^}]*\}/
const nonEmpty = (value) => Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string')
const plain = (rules) => rules !== null && typeof rules === 'object' && !Array.isArray(rules)
/** A room's rules as the hosted core reads them (`own`, `host`, `once`, `turns`, `roles`), granting a write. */
function roomRulesGrant(rules) {
  if (!plain(rules) || Object.keys(rules).some((k) => !['own', 'host', 'once', 'turns', 'roles'].includes(k))) return false
  const turns = rules.turns
  const turnsOk = plain(turns) && Number.isInteger(turns.seats) && turns.seats > 0 && nonEmpty(turns.moves)
  return nonEmpty(rules.own) || nonEmpty(rules.host) || nonEmpty(rules.once) || turnsOk
}
/** A store's rules as a LiveStore reads them (`own`, `read`, `totals`, `roles`), letting visitors write their rows. */
function storeRulesGrant(rules) {
  if (!plain(rules) || Object.keys(rules).some((k) => !['own', 'read', 'totals', 'roles'].includes(k))) return false
  // A store only the page's editor writes (a teacher's reports) leaves `own` out: guests write nothing there.
  return nonEmpty(rules.own) || (plain(rules.roles) && rules.roles.editor === true)
}

/**
 * Why a demo cannot be played as a hosted web session, or nothing. A visitor has no desktop: no
 * camera, cluster or local files, no timeline, and every store or room the page writes has rules
 * (a store or room without rules refuses every visitor edit).
 */
async function checkHosted(repo, id, meta, contents) {
  const fail = (why) => {
    throw new Error(`${id}: a hosted demo ${why}`)
  }
  if (meta.presentation === 'timeline') fail('cannot be a timeline')
  if (meta.category === 'ninja') fail('cannot read a cluster (category ninja)')
  const kunobi = meta.kunobi ?? {}
  const stores = kunobi.stores ?? []
  const rooms = Object.entries(kunobi.rooms ?? {})
  const writes = stores.length > 0 || rooms.length > 0
  if (writes && kunobi.webEdits !== 'write') fail('that saves to a store or room needs kunobi.webEdits: write')
  if (!writes && !['try', 'write'].includes(kunobi.webEdits)) fail('needs kunobi.webEdits: try (or write)')
  for (const [name, room] of rooms) if (!roomRulesGrant(room?.rules)) fail(`has room ${name} without rules that let anyone write (own, host, once or turns)`)
  for (const store of stores) {
    if (!storeRulesGrant(JSON.parse(contents.get(`.kunobi/stores/${store}/store.json`).toString('utf8')).rules)) fail(`has store ${store} without rules that let a visitor write (own, or roles.editor)`)
  }
  await checkPageCode(repo, contents, fail, DESKTOP_ONLY)
}

/** `useCamera`: a camera only the desktop has, with nothing to show in its place on the web. */
const CAMERA = /\buseCamera\s*\(|\bimport\s*\{[^}]*\buseCamera\b[^}]*\}/

/**
 * Why a demo cannot be embedded in another site's page (kunobi.com's ideas), or nothing. Embedded,
 * it runs in one visitor's browser only: an edit changes that browser's copy of a store, checked
 * against the store's fields, and is gone on reload, so no store or room needs rules. A live source
 * (`useSource`, a Ninja page's cluster) answers blocked, and the page shows its sample instead, as
 * on a web link. The camera has no stand-in, and a page still never imports a store's files.
 */
async function checkEmbedded(repo, id, meta, contents) {
  const fail = (why) => {
    throw new Error(`${id}: an embedded demo ${why}`)
  }
  if (meta.presentation === 'timeline') fail('cannot be a timeline')
  if (!['try', 'write'].includes(meta.kunobi?.webEdits)) fail('needs kunobi.webEdits: try (or write)')
  await checkPageCode(repo, contents, fail, CAMERA)
}

/** Fails a page whose code calls a hook `desktopOnly` names, or imports a store file Kunobi refuses to open in a page. */
async function checkPageCode(repo, contents, fail, desktopOnly) {
  const protectedFiles = await storeFiles(repo)
  for (const [path, bytes] of contents) {
    if (!/\.(tsx?|jsx?|mdx)$/.test(path)) continue
    const text = bytes.toString('utf8')
    const code = importingCode(path, text)
    if (desktopOnly.test(code)) fail(`uses a desktop-only API (${desktopOnly === CAMERA ? 'useCamera' : 'useCamera or useSource'}) in ${path}`)
    for (const [, specifier] of code.matchAll(RELATIVE_IMPORT)) {
      const target = await resolveImport(repo, path, specifier.replace(/\?raw$/, ''))
      if (target && (protectedFiles.has(target) || target.split('/').includes('.kunobi'))) {
        fail(`imports ${target}, a store file Kunobi refuses to open in a page; read it with useStore`)
      }
    }
  }
}

/** A demo's `players` from its front matter: `{ min, max? }` with 2 ≤ min ≤ max, or undefined. */
export function readPlayers(players, id) {
  if (players === undefined) return undefined
  const { min, max, ...rest } = players ?? {}
  const count = (n) => Number.isInteger(n) && n >= 2
  if (!count(min) || (max !== undefined && (!count(max) || max < min)) || Object.keys(rest).length) {
    throw new Error(`${id}: players must be { min, max? } with 2 <= min <= max (leave it out for one person)`)
  }
  return max === undefined ? { min } : { min, max }
}

async function buildDemo(repo, { id, entry, gallery, kind, hosted, embedded }, objects) {
  const folder = join(repo, dirname(entry))
  const entryPath = join(repo, entry)
  if (!entry.endsWith('.mdx') || dirname(entry).endsWith('.mdx') || !(await stat(entryPath).catch(() => null))?.isFile()) {
    throw new Error(`${id}: not a page (a demo is a folder with an index.mdx, or an .mdx page in one)`)
  }
  const entrySource = await readFile(entryPath, 'utf8')
  const meta = frontMatter(entrySource, id)
  for (const field of ['title', 'description']) {
    if (typeof meta[field] !== 'string' || !meta[field]) throw new Error(`${id}: front matter needs a ${field}`)
  }
  const prompts = meta.prompts ?? []
  if (!Array.isArray(prompts) || (gallery && prompts.length === 0)) throw new Error(`${id}: front matter needs prompts`)
  if (meta.translations !== undefined) throw new Error(`${id}: front matter translations moved to ${localeDir(entry)}/<lang>.json`)
  const lang = meta.lang ?? 'en'
  if (typeof lang !== 'string' || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang)) throw new Error(`${id}: lang must be a language tag`)
  const translations = await readTranslations(repo, entry, id)
  const category = meta.category
  if (!CATEGORIES.includes(category)) throw new Error(`${id}: front matter needs a category, one of ${CATEGORIES.join(', ')}`)
  if (kind !== undefined && kind !== category) throw new Error(`${id}: category ${category} is not its kind ${kind} in index.mdx EXAMPLES`)
  const players = readPlayers(meta.players, id)

  /** Repository-relative path → bytes. */
  const contents = new Map()
  for (const path of await walk(folder)) contents.set(posix(relative(repo, path)), await readFile(path))

  for (const store of meta.kunobi?.stores ?? []) {
    const storePath = `.kunobi/stores/${store}/store.json`
    const storeBytes = await readFile(join(repo, storePath)).catch(() => {
      throw new Error(`${id}: store ${store} has no ${storePath}`)
    })
    contents.set(storePath, storeBytes)
    const definition = JSON.parse(storeBytes.toString('utf8'))
    for (const key of ['view', 'data', 'types']) {
      const path = definition[key]
      if (typeof path === 'string' && !contents.has(path)) contents.set(path, await readFile(join(repo, path)))
    }
  }

  const own = new Set(contents.keys())
  await addImports(repo, contents)
  if (hosted) await checkHosted(repo, id, meta, contents)
  if (embedded) await checkEmbedded(repo, id, meta, contents)
  await placeShared(repo, id, posix(relative(repo, folder)), contents, [...contents.keys()].filter((path) => !own.has(path)))
  await addFonts(repo, contents)

  // Released Kunobi gallery builds read only .ts/.tsx/.js/.jsx as code: a module with another
  // extension arrives as a plain file and its exports are undefined when the demo starts.
  const module = [...contents.keys()].find((path) => /\.(mjs|cjs|mts|cts)$/.test(path))
  if (module) throw new Error(`${id}: ${module} is not loaded as code in the gallery; name it .js or .ts`)

  const coverPath = `assets/covers/${id}.jpg`
  const cover = await readFile(join(repo, coverPath)).catch(() => {
    throw new Error(`${id}: no cover at ${coverPath}`)
  })

  const record = recorder(objects)
  const files = [...contents.keys()].sort().map((path) => record(path, contents.get(path)))
  const coverFile = record(coverPath, cover)

  const size = files.reduce((sum, file) => sum + file.size, coverFile.size)
  const cap = gallery ? DEMO_SIZE_CAP : PAGE_SIZE_CAP
  if (size > cap) throw new Error(`${id}: ${size} bytes is over the ${cap} byte cap`)

  return {
    id,
    name: meta.title,
    title: meta.title,
    description: meta.description,
    prompts: prompts.map(String),
    category,
    ...(players && { players }),
    ...(lang !== 'en' && { lang }),
    ...(translations && { translations }),
    entry,
    gallery,
    ...(hosted && { hosted: true }),
    ...(embedded && { embedded: true }),
    cover: coverFile,
    files,
    minAppVersion: MIN_APP_VERSION,
  }
}

/** The root `index.mdx` and every file it reaches through relative imports, with its fonts. */
async function buildHome(repo, objects) {
  const contents = new Map([['index.mdx', await readFile(join(repo, 'index.mdx'))]])
  await addImports(repo, contents)
  await addFonts(repo, contents)
  const record = recorder(objects)
  return { entry: 'index.mdx', files: [...contents.keys()].sort().map((path) => record(path, contents.get(path))) }
}

/** Where each file of `previous` (a catalog) lives: its own `release`, else the catalog's. */
function heldIn(previous) {
  const held = new Map()
  if (!previous) return held
  const files = [...(previous.home?.files ?? []), ...previous.demos.flatMap((demo) => [demo.cover, ...demo.files])]
  for (const file of files) held.set(file.sha256, file.release ?? previous.release)
  return held
}

export async function buildCatalog({ repo, out, release, previous }) {
  const objects = new Map()
  const demos = []
  for (const demo of await listDemos(repo)) demos.push(await buildDemo(repo, demo, objects))
  const catalog = { version: CATALOG_VERSION, release, home: await buildHome(repo, objects), demos }

  // A file an earlier release holds is named with it, not uploaded again. One this release
  // already holds (a release built again) stays in it.
  const held = heldIn(previous)
  for (const file of [...catalog.home.files, ...demos.flatMap((demo) => [demo.cover, ...demo.files])]) {
    const holder = held.get(file.sha256)
    if (holder === undefined || holder === release) continue
    file.release = holder
    objects.delete(file.sha256)
  }

  await rm(out, { recursive: true, force: true })
  await mkdir(join(out, 'objects'), { recursive: true })
  for (const [hash, bytes] of objects) await writeFile(join(out, 'objects', hash), bytes)
  await writeFile(join(out, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`)
  return catalog
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({
    options: { out: { type: 'string', default: 'out' }, release: { type: 'string' }, previous: { type: 'string' } },
  })
  if (!values.release) {
    console.error('Usage: node scripts/build-catalog.mjs --out out --release <tag> [--previous <catalog.json>]')
    process.exit(2)
  }
  const repo = resolve(import.meta.dirname, '..')
  const previous = values.previous ? JSON.parse(await readFile(resolve(values.previous), 'utf8')) : undefined
  const out = resolve(values.out)
  const catalog = await buildCatalog({ repo, out, release: values.release, previous })
  const uploads = (await readdir(join(out, 'objects'))).length
  console.log(`Built ${catalog.demos.length} demos for ${catalog.release} into ${values.out}: ${uploads} new files`)
}
