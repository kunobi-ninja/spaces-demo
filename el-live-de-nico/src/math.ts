/*
 * The math of "El live de Nico": six lock generators for 3rd year of secondary school (PBA curriculum)
 * and the checking of what students type. No imports, so `node --test` runs it directly
 * (scripts/el-live-de-nico.test.mjs). Everything comes from a seed, one per team, so copying another
 * team's answer does not help.
 *
 * Each lock splits its data into parts, one per student, so nobody can solve it alone. A part carries
 * only `facts`; the sentences around them live in the data file as `{{fact}}` templates.
 */

/* ---------- Seeded randomness ---------- */

/** A 32-bit hash of a string (FNV-1a). */
export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A seeded random number generator in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const t = out[i]
    out[i] = out[j]
    out[j] = t
  }
  return out
}

/** The seed of one team's room in one round. */
export const teamSeed = (roundSeed: number, team: string): number => hashString(`${roundSeed}:${team}`)

/** The integers from `from` to `to`, both included, every `step`. */
const span = (from: number, to: number, step = 1): number[] =>
  Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step)
const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)]
const between = (rng: () => number, from: number, to: number, step = 1) => pick(rng, span(from, to, step))

/** Picks a value first and then one way to reach it, so values with many ways do not come up more often. */
function pickByValue<T>(rng: () => number, ways: readonly T[], value: (way: T) => number): T {
  const chosen = pick(rng, [...new Set(ways.map(value))])
  return pick(rng, ways.filter((w) => value(w) === chosen))
}

/* ---------- Types ---------- */

export type Level = 'inicial' | 'medio' | 'desafio'
/** The levels, easiest first. */
export const LEVELS: readonly Level[] = ['inicial', 'medio', 'desafio']

export const LOCKS = ['wifi', 'aro', 'monitor', 'merch', 'sorteo', 'stats'] as const
export type LockId = (typeof LOCKS)[number]

/** The symbols of the wifi router: each lock uses five. The page draws them; an answer is their ids in order. */
export const SYMBOLS = ['rayo', 'estrella', 'luna', 'sol', 'corazon', 'fuego', 'gota', 'hoja'] as const

export interface Answer {
  kind: 'number' | 'order'
  value: number | string[]
  unit?: 'cm' | 'peso' | 'dia' | null
  tolerance: number
}

export type Facts = Record<string, number | string | (number | string)[]>

/** What one student sees. */
export interface Part {
  lock: LockId
  part: number
  facts: Facts
}

export interface LockGen {
  lock: LockId
  parts: Part[]
  answer: Answer
  /** This lock's fragment of the door word. */
  piece: string
}

interface Made {
  parts: Facts[]
  answer: Answer
}

const numberAnswer = (value: number, unit: Answer['unit'] = null): Answer => ({ kind: 'number', value, unit, tolerance: 0 })

/* ---------- Ranges per level ---------- */

export const RANGES = {
  inicial: {
    /** `gap`: least distance between two numbers; `close`: some pair must be at most this far apart. */
    wifi: { negatives: [0, 0], gap: 0.15, close: Infinity },
    /** `ratios` are bottle height : bottle shadow. Lengths in cm. */
    aro: { ratios: [[2, 1], [1, 2], [2, 3], [3, 2]], bottle: [18, 35], height: [100, 220], step: 5 },
    /** `slope` and `start` are [from, to, step]; `gap` is d2 − d1; `ahead` is answer − d2. */
    monitor: { slope: [10, 50, 5], start: [0, 200, 10], first: [1, 4], gap: [2, 5], ahead: [3, 18] },
    /** `unitCoefficient`: each combo has a single unit of one product. */
    merch: { coefficients: [1, 3], unitCoefficient: true, shirt: [3000, 9000], cap: [1500, 5000] },
    sorteo: { ask: 'count', repeat: [1], symbols: { 2: [4, 25], 3: [4, 9], 4: [4, 5] } },
    stats: { ask: 'median', base: [80, 400], step: 10, outlier: [850, 990] },
  },
  medio: {
    wifi: { negatives: [1, 2], gap: 0.1, close: Infinity },
    aro: { ratios: [[4, 3], [3, 4], [5, 4], [4, 5], [5, 3], [3, 5], [5, 2]], bottle: [18, 35], height: [100, 220], step: 1 },
    monitor: { slope: [15, 90, 5], start: [50, 500, 10], first: [2, 6], gap: [2, 6], ahead: [4, 22] },
    merch: { coefficients: [1, 3], unitCoefficient: false, shirt: [4000, 12000], cap: [2000, 7000] },
    sorteo: { ask: 'count', repeat: [0], symbols: { 2: [5, 25], 3: [5, 10], 4: [5, 7] } },
    stats: { ask: 'mean', base: [80, 320], step: 1, outlier: [650, 980] },
  },
  desafio: {
    wifi: { negatives: [2, 3], gap: 0.05, close: 0.2 },
    aro: { ratios: [[7, 4], [4, 7], [9, 5], [5, 9], [8, 7], [7, 8], [11, 6], [6, 5]], bottle: [18, 35], height: [100, 220], step: 1 },
    monitor: { slope: [12, 99, 1], start: [137, 900, 1], first: [3, 9], gap: [3, 8], ahead: [8, 40] },
    merch: { coefficients: [2, 4], unitCoefficient: false, shirt: [5000, 18000], cap: [2500, 9000] },
    /** `held`: how many codes the player has; `maxPercent`: the highest chance asked. */
    sorteo: { ask: 'chance', repeat: [0, 1], symbols: { 2: [4, 10], 3: [4, 10], 4: [4, 5] }, held: [2, 20], maxPercent: 25 },
    stats: { ask: 'median', base: [103, 397], step: 1, outlier: [850, 995] },
  },
} as const

/* ---------- wifi: real numbers ---------- */

interface Real {
  label: string
  value: number
  /** How its opposite is written, when a leading "−" would read as something else. */
  opposite?: string
}

const IRRATIONALS: Real[] = [
  ...[2, 3, 5, 10].map((n) => ({ label: `√${n}`, value: Math.sqrt(n) })),
  { label: 'π', value: Math.PI },
  // "−π − 1" would read as −π − 1, not as the opposite of π − 1.
  { label: 'π − 1', value: Math.PI - 1, opposite: '1 − π' },
]
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const FRACTIONS: Real[] = span(2, 5).flatMap((b) =>
  span(1, 4 * b)
    .filter((a) => gcd(a, b) === 1)
    .map((a) => ({ label: `${a}/${b}`, value: a / b })),
)
const DECIMALS: Real[] = span(50, 360)
  .filter((n) => n % 100 !== 0)
  .map((n) => ({ label: String(n / 100).replace('.', ','), value: n / 100 }))

/**
 * Order five real numbers from smallest to largest.
 * Part 0: `symbols` (five ids from SYMBOLS) and `numbers` (their labels, same positions), not in order.
 * Part 1: `order` ('asc').
 */
function wifi(rng: () => number, level: Level): Made {
  const { negatives, gap, close } = RANGES[level].wifi
  // Only a few draws are refused; the cap turns impossible ranges into an error instead of a frozen page.
  for (let attempt = 0; attempt < 1000; attempt++) {
    const irrationals = shuffle(rng, IRRATIONALS)
    const chosen = [irrationals[0], irrationals[1], pick(rng, FRACTIONS), pick(rng, DECIMALS), pick(rng, [irrationals[2], pick(rng, FRACTIONS), pick(rng, DECIMALS)])]
    const minus = between(rng, negatives[0], negatives[1])
    const numbers = shuffle(rng, chosen).map((n, i) => (i < minus ? { label: n.opposite ?? `−${n.label}`, value: -n.value } : n))
    const sorted = numbers.map((n) => n.value).sort((a, b) => a - b)
    const gaps = sorted.slice(1).map((v, i) => v - sorted[i])
    if (Math.min(...gaps) < gap || Math.min(...gaps) > close) continue

    const symbols = shuffle(rng, SYMBOLS).slice(0, 5)
    const listed = shuffle(rng, symbols.map((id, i) => ({ id, ...numbers[i] })))
    if (listed.every((n, i) => n.value === sorted[i])) listed.reverse()
    return {
      parts: [{ symbols: listed.map((n) => n.id), numbers: listed.map((n) => n.label) }, { order: 'asc' }],
      answer: { kind: 'order', value: [...listed].sort((a, b) => a.value - b.value).map((n) => n.id), unit: null, tolerance: 0 },
    }
  }
  throw new Error(`wifi: no five numbers fit the ${level} ranges`)
}

/* ---------- aro: Thales ---------- */

/**
 * The tripod's height from the shadows at the same moment: H = h·S / s.
 * Part 0: `ringShadowCm` (S). Part 1: `bottleCm` (h) and `bottleShadowCm` (s).
 */
function aro(rng: () => number, level: Level): Made {
  const { ratios, bottle, height, step } = RANGES[level].aro
  const ways = ratios.flatMap(([p, q]) =>
    span(Math.ceil(bottle[0] / p), Math.floor(bottle[1] / p)).flatMap((u) =>
      span(Math.ceil(height[0] / p), Math.floor(height[1] / p))
        .filter((v) => (p * v) % step === 0)
        .map((v) => ({ h: p * u, s: q * u, H: p * v, S: q * v })),
    ),
  )
  const { h, s, H, S } = pickByValue(rng, ways, (w) => w.H)
  return { parts: [{ ringShadowCm: S }, { bottleCm: h, bottleShadowCm: s }], answer: numberAnswer(H, 'cm') }
}

/* ---------- monitor: linear function ---------- */

/**
 * The day the subscribers reach a goal, from two points of a line subs(d) = m·d + b.
 * Part 0: the graph, points (`d1`, `s1`) and (`d2`, `s2`), axes up to `maxDay` and `maxSubs`
 * (the axis stops before the answer, so it cannot be read off the graph).
 * Part 1: `target` (subscribers to reach).
 */
function monitor(rng: () => number, level: Level): Made {
  const r = RANGES[level].monitor
  const m = between(rng, ...r.slope)
  const b = between(rng, ...r.start)
  const d1 = between(rng, ...r.first)
  const d2 = d1 + between(rng, ...r.gap)
  const day = d2 + between(rng, ...r.ahead)
  const maxDay = d2 + 1
  return {
    parts: [
      { d1, s1: m * d1 + b, d2, s2: m * d2 + b, maxDay, maxSubs: Math.ceil((m * maxDay + b) / 100) * 100 },
      { target: m * day + b },
    ],
    answer: numberAnswer(day, 'dia'),
  }
}

/* ---------- merch: 2×2 system ---------- */

/**
 * The price of a shirt or a cap from two combos.
 * Part 0 and part 1: one combo each, `shirts`, `caps` and `total` (pesos).
 * Part 2 (medio and desafio only): `ask`, 'remera' or 'gorra'. At inicial the shirt is always asked.
 */
function merch(rng: () => number, level: Level): Made {
  const r = RANGES[level].merch
  const coefficients = span(...r.coefficients)
  const combos = coefficients
    .flatMap((shirts) => coefficients.map((caps) => ({ shirts, caps })))
    .filter((c) => !r.unitCoefficient || c.shirts === 1 || c.caps === 1)
  const one = pick(rng, combos)
  const two = pick(rng, combos.filter((c) => one.shirts * c.caps !== c.shirts * one.caps))
  const shirt = between(rng, r.shirt[0], r.shirt[1], 100)
  const cap = between(rng, r.cap[0], Math.min(r.cap[1], shirt - 500), 100)
  const parts: Facts[] = [one, two].map((c) => ({ shirts: c.shirts, caps: c.caps, total: c.shirts * shirt + c.caps * cap }))
  const ask = level === 'inicial' ? 'remera' : pick(rng, ['remera', 'gorra'])
  if (level !== 'inicial') parts.push({ ask })
  return { parts, answer: numberAnswer(ask === 'remera' ? shirt : cap, 'peso') }
}

/* ---------- sorteo: counting and probability ---------- */

/**
 * Codes of the giveaway: how many there are (inicial with repetition, medio without), or the chance in %
 * of winning with some of them (desafio).
 * Part 0: `symbols` (size of the alphabet) and `repeat` (1 symbols may repeat, 0 they may not).
 * Part 1: `length` (symbols per code), `ask` ('count' or 'chance') and, for 'chance', `codes` held.
 */
function sorteo(rng: () => number, level: Level): Made {
  const r = RANGES[level].sorteo
  const spaces = Object.entries(r.symbols).flatMap(([k, [from, to]]) =>
    span(from, to).flatMap((symbols) =>
      r.repeat.map((repeat) => {
        const length = Number(k)
        const total = span(0, length - 1).reduce((n, i) => n * (repeat ? symbols : symbols - i), 1)
        return { symbols, length, repeat, total }
      }),
    ),
  )
  // Below 1000, so nobody needs a thousands separator.
  const small = spaces.filter((s) => s.total < 1000 || (r.ask === 'chance' && s.total === 1000))
  if (r.ask === 'count') {
    const { symbols, length, repeat, total } = pickByValue(rng, small, (s) => s.total)
    return { parts: [{ symbols, repeat }, { length, ask: 'count' }], answer: numberAnswer(total) }
  }
  const { held, maxPercent } = RANGES.desafio.sorteo
  // Only chances that are exact with one decimal.
  const ways = small.flatMap((s) =>
    span(...held)
      .filter((codes) => (1000 * codes) % s.total === 0 && 100 * codes <= maxPercent * s.total)
      .map((codes) => ({ ...s, codes })),
  )
  const { symbols, length, repeat, total, codes } = pickByValue(rng, ways, (w) => (1000 * w.codes) / w.total)
  return { parts: [{ symbols, repeat }, { length, ask: 'chance', codes }], answer: numberAnswer((1000 * codes) / total / 10) }
}

/* ---------- stats: median and mean ---------- */

/**
 * Seven days of views with one day far above the rest.
 * Part 0: `views` Monday to Thursday; part 1: `views` Friday to Sunday; both: `ask` ('median' or 'mean').
 */
function stats(rng: () => number, level: Level): Made {
  const { ask, base, step, outlier } = RANGES[level].stats
  const usual = span(0, 5).map(() => between(rng, base[0], base[1], step))
  const peak = between(rng, outlier[0], outlier[1], step)
  const sum = () => usual.reduce((a, b) => a + b, peak)
  // For a whole mean, move one ordinary day by what is left over.
  if (ask === 'mean') usual[0] -= sum() % 7
  const views = shuffle(rng, [...usual, peak])
  const answer = ask === 'mean' ? sum() / 7 : [...views].sort((a, b) => a - b)[3]
  return { parts: [{ views: views.slice(0, 4), ask }, { views: views.slice(4), ask }], answer: numberAnswer(answer) }
}

/* ---------- The six locks ---------- */

const GENERATORS: Record<LockId, (rng: () => number, level: Level) => Made> = { wifi, aro, monitor, merch, sorteo, stats }

/**
 * The six locks of a team, in LOCKS order, with the door word cut into one piece each.
 * Throws when the word has fewer than six characters (spaces aside): a lock would give nothing.
 */
export function makeLocks(seed: number, level: Level, doorWord: string): LockGen[] {
  const letters = [...doorWord.normalize('NFC').replace(/\s+/g, '').toUpperCase()]
  if (letters.length < LOCKS.length) throw new Error(`The door word needs at least ${LOCKS.length} characters: "${doorWord}"`)
  const cut = (i: number) => Math.floor((i * letters.length) / LOCKS.length)
  return LOCKS.map((lock, i) => {
    const made = GENERATORS[lock](mulberry32(hashString(`${seed}:${lock}`)), level)
    return {
      lock,
      parts: made.parts.map((facts, part) => ({ lock, part, facts })),
      answer: made.answer,
      piece: letters.slice(cut(i), cut(i + 1)).join(''),
    }
  })
}

const CLASS_ATTEMPTS = 1000

/**
 * The locks of every team in a round. Guarantee: for each lock, no two teams have the same answer, so an
 * answer passed to another team never opens its lock. Deterministic: teams are served in the given order,
 * each with its own seed, salted again while any of its six answers is already taken. A team's locks depend
 * on the teams before it, so every screen must pass the same list in the same order.
 * Throws when no such room is found (far more teams than the ranges have answers).
 */
export function makeClassLocks(roundSeed: number, teams: readonly string[], level: Level, doorWord: string): Record<string, LockGen[]> {
  const room: Record<string, LockGen[]> = {}
  const taken = new Set<string>()
  const keys = (locks: LockGen[]) => locks.map((l) => `${l.lock}:${JSON.stringify(l.answer.value)}`)
  for (const team of teams) {
    let attempt = 0
    let locks = makeLocks(teamSeed(roundSeed, team), level, doorWord)
    while (keys(locks).some((k) => taken.has(k))) {
      if (++attempt === CLASS_ATTEMPTS) throw new Error(`No different answers left for team "${team}" (${teams.length} teams)`)
      locks = makeLocks(teamSeed(roundSeed, `${team}:${attempt}`), level, doorWord)
    }
    keys(locks).forEach((k) => taken.add(k))
    room[team] = locks
  }
  return room
}

/* ---------- What students type ---------- */

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * The number in `text`, read for an answer in `unit`: decimal comma or dot, fractions, and only the signs
 * and units that belong to it, in Spanish or English. Only in money do dots, commas or spaces group
 * thousands: a peso answer is a whole number of at least 1500, so "4,500" and "4.500" both mean 4500 in any
 * language. A unit-less answer may end in "mil" (and "vistas"), as its text counts views in thousands.
 */
function readNumber(text: string, unit: Answer['unit']): number | undefined {
  let s = plain(text).trim().replace(/\.+$/, '')
  // "= 180", "el 12", "the 12": a leading equals sign or a bare article before the number goes.
  s = s.replace(/^=\s*/, '').replace(/^(el|la|los|las|the)\s+(?=[\d$.,\-−])/, '')
  let scale = 1
  if (unit === 'peso') s = s.replace(/^\$\s*/, '').replace(/\s*(\$|pesos?)$/, '')
  else if (unit === 'dia') s = s.replace(/^((el|the)\s+)?(dia|day)\s*/, '').replace(/\s*(dias?|days?)$/, '')
  else if (unit === 'cm') {
    if (/\d\s*(m|mts?|metros?|met(er|re)s?)$/.test(s)) scale = 100
    s = s.replace(/\s*(cm|centimetros?|centimet(er|re)s?|m|mts?|metros?|met(er|re)s?)$/, '')
  } else {
    // The views are written in thousands ("en miles"), so "250 mil" or "250 mil vistas" means 250: the
    // value stays, only the words go. "250 millones" is still refused.
    s = s.replace(/\s*(vistas|visitas|visualizaciones|views)$/, '').replace(/(\d)\s*mil$/, '$1').replace(/\s*%$/, '')
  }

  const sign = /^[-−]/.test(s) ? -1 : 1
  s = s.replace(/^[-−]\s*/, '')
  // Money may group thousands with dots, commas or spaces, then have cents after the other mark
  // ("$4.500,00", "$4,500.00"). The same mark twice ("4.500.00") is refused as unclear.
  const money = unit === 'peso' ? /^[1-9]\d{0,2}([.,\s])\d{3}(?:\1\d{3})*(?:([.,])(\d{1,2}))?$/.exec(s) : null
  if (money && money[2] !== money[1]) s = s.slice(0, money[2] ? s.lastIndexOf(money[2]) : s.length).replace(/[.,\s]/g, '') + (money[3] ? `.${money[3]}` : '')

  const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(s)
  let value: number
  if (fraction) value = Number(fraction[1]) / Number(fraction[2])
  else if (/^(\d+([.,]\d+)?|[.,]\d+)$/.test(s)) value = Number(s.replace(',', '.'))
  else return undefined
  return Number.isFinite(value) ? sign * scale * value : undefined
}

/** `num` when the text is a number (without a unit), and its words, for answers that are an order of symbols. */
export function parseAnswer(text: string): { num?: number; tokens: string[] } {
  const num = readNumber(text, null)
  const tokens = plain(text).split(/[^a-z0-9]+/).filter(Boolean)
  return num === undefined ? { tokens } : { num, tokens }
}

export function checkAnswer(answer: Answer, text: string): boolean {
  if (answer.kind === 'order') {
    const want = answer.value as string[]
    const { tokens } = parseAnswer(text)
    return tokens.length === want.length && tokens.every((t, i) => t === want[i])
  }
  const num = readNumber(text, answer.unit)
  // The 1e-9 absorbs floating point, as in 1,8 m → 180,00000000000003 cm.
  return num !== undefined && Math.abs(num - (answer.value as number)) <= answer.tolerance + 1e-9
}

/** The door opens with any of `words` (its word in each language the page ships). */
export const opensDoor = (words: readonly string[], text: string): boolean => words.some((word) => checkDoor(word, text))

/** The door word, without minding accents, case or spaces. */
export function checkDoor(word: string, text: string): boolean {
  const bare = (s: string) => plain(s).replace(/[^a-z0-9]/g, '')
  return bare(text) !== '' && bare(text) === bare(word)
}
