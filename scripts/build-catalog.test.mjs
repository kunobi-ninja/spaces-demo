import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { buildCatalog, CATEGORIES, importingCode, readPlayers, stripComments } from './build-catalog.mjs'

const repo = resolve(import.meta.dirname, '..')
let out
let catalog

before(async () => {
  out = await mkdtemp(join(tmpdir(), 'catalog-'))
  catalog = await buildCatalog({ repo, out, release: 'test' })
})
after(() => rm(out, { recursive: true, force: true }))

const demo = (id) => catalog.demos.find((d) => d.id === id)
const paths = (id) => demo(id).files.map((f) => f.path)

const GALLERY = ['dino-snack', 'week-quest', 'cat-chase', 'trip', 'event']

test('catalog lists the gallery picks first, then every other page in the index order', () => {
  assert.equal(catalog.version, 1)
  assert.equal(catalog.release, 'test')
  assert.deepEqual(
    catalog.demos.map((d) => d.id),
    [
      ...GALLERY,
      'home-hunt', 'team', 'expenses', 'meals', 'flat-tour', 'this-week', 'monthly-report', 'hiring', 'content-calendar',
      'projects', 'tienda', 'estudio-belleza', 'launch-room', 'quarter-goals', 'team-pulse', 'cluster-dashboard', 'runbook', 'incident', 'blast-radius', 'on-call-handover',
      'quiz-night', 'music-jam', 'scan-viewer', 'study-group', 'castillos', 'kunobitos', 'juego-de-la-oca', 'live-quiz', 'pasalacabra',
      'close-enough', 'make-believe', 'where-in-the-world', 'relay-team', 'timeline-shuffle', 'harbor-builders', 'el-live-de-nico',
      'advent-calendar', 'christmas-card', 'santa-letter', 'family-quiz', 'catch-the-presents', 'daisy-birthday',
      'superhero-birthday', 'cat-dollhouse-birthday', 'dino-birthday', 'football-birthday',
      'wedding-booklet', 'wedding-quiz', 'boda-jardin', 'boda-arco', 'boda-disco', 'xv-mariposas', 'xv-pase-vip', 'xv-revista',
      'comunion-acuarela', 'comunion-cuento', 'comunion-azul', 'gender-reveal', 'baby-shower', 'cafe-brunch', 'nineties-forty',
      'asado-potluck', 'housewarming', 'watch-party', 'reunion-boarding',
    ]
  )
  for (const d of catalog.demos) assert.equal(d.gallery, GALLERY.includes(d.id), d.id)
})

test('a page that is not its folder index keeps its own entry', () => {
  assert.equal(demo('projects').entry, 'team/projects.mdx')
  assert.ok(paths('projects').includes('team/projects.mdx'))
  assert.equal(demo('projects').cover.path, 'assets/covers/projects.jpg')
})

test('an import with a query (an SVG drawn as a picture) still finds its file', () => {
  assert.ok(paths('christmas-card').includes('christmas-card/film.mdx/photos/sledding.svg'))
})

test('every demo lists 2 to 4 prompts; a large page stays out of the gallery', () => {
  for (const d of catalog.demos) assert.ok(d.prompts.length >= 2 && d.prompts.length <= 4, `${d.id} has ${d.prompts.length} prompts`)
  assert.equal(demo('scan-viewer').gallery, false)
})

test('the home page carries the index, the covers it shows and its fonts', () => {
  assert.equal(catalog.home.entry, 'index.mdx')
  const files = catalog.home.files.map((f) => f.path)
  for (const path of ['index.mdx', 'assets/covers/trip.jpg', 'assets/covers/birthday-film.jpg', '@fontsource/parkinsans/800.css']) {
    assert.ok(files.includes(path), `missing ${path}`)
  }
})

test('metadata comes from the entry front matter', () => {
  const trip = demo('trip')
  assert.equal(trip.entry, 'trip/index.mdx')
  assert.equal(trip.name, 'Lisbon weekend')
  assert.equal(trip.title, 'Lisbon weekend')
  assert.match(trip.description, /Lisbon/)
  assert.ok(trip.prompts.length >= 2)
  assert.equal(trip.cover.path, 'assets/covers/trip.jpg')
  // A page whose front matter was added for the gallery.
  assert.equal(demo('week-quest').title, 'Week Quest')
})

test('files include the entry folder, named stores and their starting data', () => {
  const files = paths('event')
  for (const path of [
    'event/index.mdx',
    'event/src/EventPlan.tsx',
    '.kunobi/stores/event-guests/store.json',
    'event/data/guests.start.json',
    'event/data/guests.json',
  ]) {
    assert.ok(files.includes(path), `missing ${path}`)
  }
  assert.ok(!files.some((p) => p.endsWith('.DS_Store') || p.endsWith('.status.json')))
})

test('fontsource imports are resolved to a Latin css with the font inlined', async () => {
  for (const [id, specifier, family] of [
    ['trip', '@fontsource/figtree/400.css', 'Figtree'],
    ['week-quest', '@fontsource/press-start-2p/400.css', 'Press Start 2P'],
    ['dino-snack', '@fontsource/fredoka/700.css', 'Fredoka'],
    // An italic weight: Fontsource names its face `fraunces-latin-500-italic`, not `…-normal`.
    ['castillos', '@fontsource/fraunces/500-italic.css', 'Fraunces'],
  ]) {
    const font = demo(id).files.find((f) => f.path === specifier)
    assert.ok(font, `${id}: ${specifier} missing`)
    const css = await readFile(join(out, 'objects', font.sha256), 'utf8')
    assert.match(css, new RegExp(`font-family: '${family}'`))
    assert.match(css, /url\(data:font\/woff2;base64,/)
    assert.doesNotMatch(css, /latin-ext/)
  }
})

test('objects are content addressed', async () => {
  for (const d of catalog.demos) {
    for (const file of [d.cover, ...d.files]) {
      const bytes = await readFile(join(out, 'objects', file.sha256))
      assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256)
      assert.equal(bytes.length, file.size)
    }
  }
  const written = JSON.parse(await readFile(join(out, 'catalog.json'), 'utf8'))
  assert.deepEqual(written, catalog)
})

test('a file an earlier release holds is named with it and not written again', async () => {
  // The previous catalog lacks trip, and one of its files names the older release that holds it.
  const previous = structuredClone({ ...catalog, release: 'v1', demos: catalog.demos.filter((d) => d.id !== 'trip') })
  const older = previous.demos[0]
  older.cover.release = 'v0'
  const again = await mkdtemp(join(tmpdir(), 'catalog-again-'))
  try {
    const next = await buildCatalog({ repo, out: again, release: 'v2', previous })
    const written = new Set(readdirSync(join(again, 'objects')))
    const reused = next.demos.find((d) => d.id === 'cat-chase').files[0]
    assert.equal(reused.release, 'v1')
    assert.ok(!written.has(reused.sha256))
    assert.equal(next.demos.find((d) => d.id === older.id).cover.release, 'v0')
    const tripOnly = next.demos
      .find((d) => d.id === 'trip')
      .files.filter((f) => !previous.demos.some((d) => [d.cover, ...d.files].some((p) => p.sha256 === f.sha256)))
    assert.ok(tripOnly.length > 0)
    for (const file of tripOnly) {
      assert.equal(file.release, undefined)
      assert.ok(written.has(file.sha256))
    }
    // Built again as the release that already holds them, files stay in it.
    const same = await buildCatalog({ repo, out: again, release: 'v1', previous })
    assert.equal(same.demos.find((d) => d.id === 'cat-chase').files[0].release, undefined)
  } finally {
    await rm(again, { recursive: true, force: true })
  }
})

async function withGallery(ids, run) {
  const copy = await mkdtemp(join(tmpdir(), 'demo-repo-'))
  try {
    await cp(repo, copy, { recursive: true, filter: (src) => !src.includes(`${repo}/out`) })
    await writeFile(join(copy, 'gallery.json'), JSON.stringify(ids))
    // A smaller gallery drops gallery picks from the catalog, and hosted.json may name them.
    await writeFile(join(copy, 'hosted.json'), '[]')
    await run(copy)
  } finally {
    await rm(copy, { recursive: true, force: true })
  }
}

test('rejects a demo over 10 MB', async () => {
  await withGallery(['big'], async (copy) => {
    await mkdir(join(copy, 'big'))
    await writeFile(join(copy, 'big', 'index.mdx'), '---\ntitle: Big\ndescription: Too big\ncategory: play\nprompts: [Hi]\n---\n')
    await writeFile(join(copy, 'big', 'blob.json'), Buffer.alloc(11 * 1024 * 1024))
    await cp(join(copy, 'assets/covers/trip.jpg'), join(copy, 'assets/covers/big.jpg'))
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /big: \d+ bytes is over the/)
  })
})

test('rejects a module the gallery would not load as code', async () => {
  await withGallery(['esm'], async (copy) => {
    await mkdir(join(copy, 'esm'))
    await writeFile(join(copy, 'esm', 'index.mdx'), "---\ntitle: Esm\ndescription: Uses .mjs\nprompts: [Hi]\ncategory: play\n---\n\nimport { x } from './rules.mjs'\n\n{x}\n")
    await writeFile(join(copy, 'esm', 'rules.mjs'), 'export const x = 1\n')
    await cp(join(copy, 'assets/covers/trip.jpg'), join(copy, 'assets/covers/esm.jpg'))
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /esm: esm\/rules\.mjs is not loaded as code/)
  })
})

test('rejects an id that is not a page', async () => {
  await withGallery(['pitch-deck'], async (copy) => {
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /pitch-deck: not a page/)
  })
})

test('translations come from the locale files, prompts included', () => {
  assert.deepEqual(demo('trip').translations.es, {
    title: 'Fin de semana en Lisboa',
    description: demo('trip').translations.es.description,
    prompts: ['Añade el Oceanário el domingo a las 15:00, de parte de Leo', 'Marca las entradas de los Jerónimos como reservadas'],
  })
  assert.match(demo('trip').translations.es.description, /Lisboa/)
  assert.equal(demo('hiring').translations.es.title, 'Contratación en Linden & Co')
  assert.equal(demo('hiring').translations.es.prompts.length, demo('hiring').prompts.length)
  // English pages carry no lang; the pages written in Spanish say so.
  const spanish = [
    'castillos', 'kunobitos', 'juego-de-la-oca', 'pasalacabra', 'boda-jardin', 'boda-arco', 'boda-disco',
    'xv-mariposas', 'xv-pase-vip', 'xv-revista', 'comunion-acuarela', 'comunion-cuento', 'comunion-azul',
    'tienda', 'estudio-belleza', 'el-live-de-nico',
  ]
  for (const d of catalog.demos) assert.equal(d.lang, spanish.includes(d.id) ? 'es' : undefined, d.id)
})

const published = (id, path) => readFileSync(join(out, 'objects', demo(id).files.find((f) => f.path === path).sha256), 'utf8')

test('the shared i18n helper ships inside every demo that imports it, which imports it from there', () => {
  assert.ok(paths('trip').includes('trip/lib/i18n.ts'))
  assert.ok(paths('trip').includes('trip/locales/es.json'))
  assert.match(published('trip', 'trip/index.mdx'), /from '\.\/lib\/i18n'/)
  assert.equal(published('trip', 'trip/lib/i18n.ts'), readFileSync(join(repo, 'lib/i18n.ts'), 'utf8'))
  // A page deeper in the folder reaches the same copy.
  assert.match(published('team', 'team/wiki/index.mdx'), /from '\.\.\/lib\/i18n'/)
  // The home page is the repository root: it keeps the original where it is.
  assert.ok(catalog.home.files.some((f) => f.path === 'lib/i18n.ts'))
})

test('every demo is its folder alone, as "Make this mine" copies only the folder', () => {
  for (const d of catalog.demos) {
    const folder = d.entry.slice(0, d.entry.lastIndexOf('/') + 1)
    for (const f of d.files) {
      assert.ok(f.path.startsWith(folder) || f.path.startsWith('.kunobi/') || f.path.startsWith('@fontsource/'), `${d.id}: ${f.path}`)
    }
  }
})

test('rejects a shared file that a demo file of the same path would hide', async () => {
  await withGallery(['trip'], async (copy) => {
    await mkdir(join(copy, 'trip', 'lib'))
    await writeFile(join(copy, 'trip', 'lib', 'i18n.ts'), 'export {}\n')
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /trip: trip\/lib\/i18n\.ts would hide the shared lib\/i18n\.ts/)
  })
})

async function withPage(frontMatter, locales, run) {
  await withGallery(['tiny'], async (copy) => {
    await mkdir(join(copy, 'tiny', 'locales'), { recursive: true })
    await writeFile(join(copy, 'tiny', 'index.mdx'), `---\ntitle: Tiny\ndescription: A tiny page\ncategory: play\nprompts: [Hi]\n${frontMatter}---\n`)
    for (const [lang, entries] of Object.entries(locales)) await writeFile(join(copy, 'tiny', 'locales', `${lang}.json`), JSON.stringify(entries))
    await cp(join(copy, 'assets/covers/trip.jpg'), join(copy, 'assets/covers/tiny.jpg'))
    await run(() => buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }))
  })
}

const t = (text) => ({ text, from: '00000000' })

test('a page in another language says so; a language without a title and description is left out', async () => {
  await withPage('lang: es\n', { en: { 'meta.title': t('Tiny'), 'meta.description': t('A tiny page'), 'meta.prompts': t(['Hi']) }, fr: { 'meta.title': t('Petit') } }, async (build) => {
    const tiny = (await build()).demos.find((d) => d.id === 'tiny')
    assert.equal(tiny.lang, 'es')
    assert.deepEqual(tiny.translations, { en: { title: 'Tiny', description: 'A tiny page', prompts: ['Hi'] } })
  })
  await withPage('', {}, async (build) => {
    const tiny = (await build()).demos.find((d) => d.id === 'tiny')
    assert.ok(!('translations' in tiny) && !('lang' in tiny))
  })
})

test('rejects front matter translations, a bad lang and a broken locale file', async () => {
  for (const [yaml, locales, error] of [
    ['translations:\n  es:\n    title: Mini\n', {}, /tiny: front matter translations moved to tiny\/locales/],
    ['lang: Spanish\n', {}, /tiny: lang must be a language tag/],
    ['', { es: { 'meta.title': 'Mini' } }, /tiny: es.json: meta.title must be/],
  ]) {
    await withPage(yaml, locales, (build) => assert.rejects(build(), error))
  }
})

test('only code imports: an MDX page\'s ESM blocks and scripts, never prose, code fences or Markdown', () => {
  const page = [
    '---',
    'title: P',
    '---',
    "import a from './a.json'",
    "export { b } from './b'",
    '',
    "To use it, write import x from './prose' in your page.",
    '',
    '```js',
    "import c from './fenced'",
    '```',
    '',
    "{/* import d from './jsx-comment' */}",
  ].join('\n')
  const specifiers = (path, text) => [...importingCode(path, text).matchAll(/from\s+'([^']+)'/g)].map((match) => match[1])
  assert.deepEqual(specifiers('p/index.mdx', page), ['./a.json', './b'])
  assert.deepEqual(specifiers('p/notes.md', "import e from './e'"), [])
  assert.deepEqual(specifiers('p/src/x.ts', "// import f from './f'\nimport g from './g'"), ['./g'])
})

test('comments go, strings that look like comments stay', () => {
  const code = "const glob = 'src/**/*.ts'\nimport a from './a'\n/* import b from './b' */\nconst url = \"http://x\" // trailing\nimport c from './c' // */"
  assert.equal(stripComments(code), "const glob = 'src/**/*.ts'\nimport a from './a'\n\nconst url = \"http://x\" \nimport c from './c' ")
})

test('every demo has a category, the same as its kind in the index', async () => {
  const index = await readFile(join(repo, 'index.mdx'), 'utf8')
  for (const d of catalog.demos) {
    assert.ok(CATEGORIES.includes(d.category), d.id)
    const kind = index.match(new RegExp(`id: '${d.id}',[^}]*?kind: '([a-z]+)'`))?.[1]
    if (kind) assert.equal(d.category, kind, d.id)
  }
  assert.equal(demo('week-quest').category, 'play')
  assert.equal(demo('cluster-dashboard').category, 'ninja')
  assert.equal(demo('advent-calendar').category, 'christmas')
  assert.equal(demo('daisy-birthday').category, 'invitations')
})

test('only demos made for several people at once carry players', () => {
  const multiplayer = Object.fromEntries(catalog.demos.filter((d) => d.players).map((d) => [d.id, d.players]))
  assert.deepEqual(multiplayer, {
    'cat-chase': { min: 2 },
    'home-hunt': { min: 2, max: 2 },
    'flat-tour': { min: 2 },
    'quiz-night': { min: 2 },
    'music-jam': { min: 2 },
    castillos: { min: 2, max: 4 },
    'juego-de-la-oca': { min: 2, max: 4 },
    'live-quiz': { min: 2 },
    pasalacabra: { min: 2, max: 2 },
    'close-enough': { min: 2 },
    'make-believe': { min: 2 },
    'where-in-the-world': { min: 2 },
    'relay-team': { min: 2 },
    'timeline-shuffle': { min: 2 },
    'team-pulse': { min: 2 },
    'harbor-builders': { min: 2 },
    'family-quiz': { min: 2 },
    'el-live-de-nico': { min: 3, max: 30 },
  })
})

test('players must be a sensible range', () => {
  assert.equal(readPlayers(undefined, 'x'), undefined)
  assert.deepEqual(readPlayers({ min: 2, max: 4 }, 'x'), { min: 2, max: 4 })
  for (const bad of [null, {}, { min: 1 }, { min: 3, max: 2 }, { min: 2.5 }, { min: 2, people: 3 }]) {
    assert.throws(() => readPlayers(bad, 'x'), /x: players must be/, JSON.stringify(bad))
  }
})

test('rejects a demo whose category is missing or differs from the index', async () => {
  await withGallery(['trip'], async (copy) => {
    const page = join(copy, 'trip', 'index.mdx')
    const source = await readFile(page, 'utf8')
    await writeFile(page, source.replace('category: life\n', ''))
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /trip: front matter needs a category/)
    await writeFile(page, source.replace('category: life', 'category: work'))
    await assert.rejects(buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' }), /trip: category work is not its kind life/)
  })
})

const HOSTED = [
  'cat-chase',
  'event',
  'quiz-night',
  'castillos',
  'pasalacabra',
  'juego-de-la-oca',
  'dino-snack',
  'week-quest',
  'kunobitos',
  'monthly-report',
  'live-quiz',
  'team-pulse',
  'close-enough',
  'make-believe',
  'where-in-the-world',
  'relay-team',
  'timeline-shuffle',
  'family-quiz',
  'harbor-builders',
  'el-live-de-nico',
]

test('hosted demos carry hosted: true and the others leave it out', () => {
  assert.deepEqual(JSON.parse(readFileSync(join(repo, 'hosted.json'), 'utf8')), HOSTED)
  for (const d of catalog.demos) assert.equal(d.hosted, HOSTED.includes(d.id) ? true : undefined, d.id)
})

/** Builds a copy of the repo after `change(copy)`, with `hosted` as its hosted.json. */
async function buildHosted(hosted, change = async () => {}) {
  const copy = await mkdtemp(join(tmpdir(), 'demo-repo-'))
  try {
    await cp(repo, copy, { recursive: true, filter: (src) => !src.includes(`${repo}/out`) })
    await writeFile(join(copy, 'hosted.json'), JSON.stringify(hosted))
    // A demo made hosted here leaves embedded.json, so each test sees only the checks it is about.
    await writeFile(join(copy, 'embedded.json'), JSON.stringify(EMBEDDED.filter((id) => !hosted.includes(id))))
    await change(copy)
    return await buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' })
  } finally {
    await rm(copy, { recursive: true, force: true })
  }
}

const edit = (path, change) => async (copy) => {
  const file = join(copy, path)
  await writeFile(file, change(await readFile(file, 'utf8')))
}

const EMBEDDED = JSON.parse(readFileSync(join(repo, 'embedded.json'), 'utf8'))

test('embedded demos carry embedded: true, are not hosted, and the others leave it out', () => {
  for (const d of catalog.demos) {
    assert.equal(d.embedded, EMBEDDED.includes(d.id) ? true : undefined, d.id)
  }
})

test('rejects an embedded id that is not in the catalog', async () => {
  await assert.rejects(buildHosted(HOSTED, async (copy) => writeFile(join(copy, 'embedded.json'), '["nope"]')), /embedded\.json: nope is not a demo in the catalog/)
})

test('a hosted demo may be embedded too, and passes both checks', async () => {
  const both = await buildHosted(HOSTED, async (copy) => writeFile(join(copy, 'embedded.json'), '["close-enough"]'))
  const demo = both.demos.find((d) => d.id === 'close-enough')
  assert.equal(demo.hosted, true)
  assert.equal(demo.embedded, true)
})

test('an embedded demo needs webEdits, and no camera or store file import', async () => {
  await assert.rejects(
    buildHosted(HOSTED, edit('daisy-birthday/index.mdx', (s) => s.replace('  webEdits: write\n', ''))),
    /daisy-birthday: an embedded demo needs kunobi.webEdits: try/
  )
  await assert.rejects(
    buildHosted(HOSTED, edit('daisy-birthday/index.mdx', (s) => `${s}\n{/* */}\nexport const cam = () => useCamera({ facing: 'user' })\n`)),
    /daisy-birthday: an embedded demo uses a desktop-only API \(useCamera\)/
  )
})

test('an embedded demo needs no store rules, and may read a cluster it shows a sample of', async () => {
  const catalog = await buildHosted(HOSTED, async (copy) => {
    await writeFile(join(copy, 'embedded.json'), JSON.stringify(['trip', 'on-call-handover']))
  })
  for (const id of ['trip', 'on-call-handover']) assert.equal(catalog.demos.find((d) => d.id === id).embedded, true, id)
})

test('rejects a hosted id that is not in the catalog', async () => {
  await assert.rejects(buildHosted(['nope']), /hosted\.json: nope is not a demo in the catalog/)
})

test('rejects a hosted demo that saves without webEdits: write', async () => {
  await assert.rejects(buildHosted(['cat-chase'], edit('cat-chase/index.mdx', (s) => s.replace('  webEdits: write\n', ''))), /cat-chase: a hosted demo that saves .*webEdits: write/)
})

test('rejects a hosted demo with a room or store without rules', async () => {
  await assert.rejects(
    buildHosted(['cat-chase'], edit('cat-chase/index.mdx', (s) => s.replace(/      rules:\n        own: \[cat, meow, kick\]\n        once: \[catch\]\n/, ''))),
    /cat-chase: a hosted demo has room cat-chase-room without rules/
  )
  await assert.rejects(
    buildHosted(['quiz-night'], edit('.kunobi/stores/quiz-night-scores/store.json', (s) => s.replace(/"rules": \{[^}]*\},\s*/, ''))),
    /quiz-night: a hosted demo has store quiz-night-scores without rules/
  )
})

test('rejects a hosted demo that imports a store file', async () => {
  await assert.rejects(
    buildHosted(['quiz-night'], edit('quiz-night/index.mdx', (s) => s.replace("import quiz from", "import scores from './data/scores.json'\nimport quiz from"))),
    /quiz-night: a hosted demo imports quiz-night\/data\/scores\.json/
  )
})

test('rejects a hosted timeline, ninja page or desktop-only API', async () => {
  await assert.rejects(buildHosted(['event'], edit('event/index.mdx', (s) => s.replace('category: life', 'presentation: timeline\ncategory: life'))), /event: a hosted demo cannot be a timeline/)
  await assert.rejects(buildHosted(['cluster-dashboard']), /cluster-dashboard: a hosted demo cannot read a cluster/)
  await assert.rejects(buildHosted(['event'], edit('event/index.mdx', (s) => `${s}\n{/* */}\nexport const cam = () => useCamera({ facing: 'user' })\n`)), /event: a hosted demo uses a desktop-only API/)
})

test('a hosted demo may name a desktop-only hook in prose', async () => {
  const catalog = await buildHosted(['event'], edit('event/index.mdx', (s) => `${s}\nThis page needs no useCamera or useSource at all.\n`))
  assert.equal(catalog.demos.find((d) => d.id === 'event').hosted, true)
})

test('rejects compact and dynamic imports of a store file', async () => {
  await assert.rejects(
    buildHosted(['quiz-night'], edit('quiz-night/index.mdx', (s) => s.replace('import quiz from', 'import scores from"./data/scores.json"\nimport quiz from'))),
    /quiz-night: a hosted demo imports quiz-night\/data\/scores\.json/
  )
  await assert.rejects(
    buildHosted(['quiz-night'], edit('quiz-night/src/QuizNight.tsx', (s) => `${s}\nexport const scores = () => import('../data/scores.json')\n`)),
    /quiz-night: a hosted demo imports quiz-night\/data\/scores\.json/
  )
})

test('rejects rules that let nobody write', async () => {
  await assert.rejects(
    buildHosted(['cat-chase'], edit('cat-chase/index.mdx', (s) => s.replace(/        own: \[cat, meow, kick\]\n        once: \[catch\]\n/, '        own: []\n'))),
    /cat-chase: a hosted demo has room cat-chase-room without rules/
  )
  await assert.rejects(
    buildHosted(['quiz-night'], edit('.kunobi/stores/quiz-night-scores/store.json', (s) => s.replace('"own"', '"owner"'))),
    /quiz-night: a hosted demo has store quiz-night-scores without rules/
  )
  await assert.rejects(
    buildHosted(['quiz-night'], edit('.kunobi/stores/quiz-night-scores/store.json', (s) => s.replace(/"rules": \{[^}]*\}/, '"rules": ["nights"]'))),
    /quiz-night: a hosted demo has store quiz-night-scores without rules/
  )
})

test('a compact shared import is rewritten to the copy inside the demo', async () => {
  const copy = await mkdtemp(join(tmpdir(), 'demo-repo-'))
  try {
    await cp(repo, copy, { recursive: true, filter: (src) => !src.includes(`${repo}/out`) })
    const page = join(copy, 'event/index.mdx')
    await writeFile(page, (await readFile(page, 'utf8')).replace("from '../lib/i18n'", 'from"../lib/i18n"'))
    const built = await buildCatalog({ repo: copy, out: join(copy, 'out'), release: 'x' })
    const file = built.demos.find((d) => d.id === 'event').files.find((f) => f.path === 'event/index.mdx')
    assert.match(await readFile(join(copy, 'out', 'objects', file.sha256), 'utf8'), /from"\.\/lib\/i18n"/)
  } finally {
    await rm(copy, { recursive: true, force: true })
  }
})
