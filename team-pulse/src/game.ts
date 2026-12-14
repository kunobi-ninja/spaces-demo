// The pulse's rules, kept apart from the drawing: what an answer may be, how the room's answers add
// up, where the host goes next, and where each word of the cloud sits.

export type Kind = 'words' | 'poll' | 'points'

export interface Option {
  id: string
  label: string
}

export interface Slide {
  id: string
  kind: Kind
  prompt: string
  options?: Option[]
  /** A word slide's likely answers, which the bots give when someone tries the slides with bots. */
  botWords?: string[]
  /** Results start hidden: the host reveals them. */
  hidden?: boolean
}

export interface Pulse {
  title: string
  subtitle?: string
  /** Words each person may give on a word slide. */
  maxWords?: number
  /** How many points one press of a stepper moves. */
  step?: number
  slides: Slide[]
}

/** One person's answer to one slide: their words, the option id they chose, or their points per option id. */
export type Answer = string[] | string | Record<string, number>

/** A person's answers, in their own `vote.<id>` key. `run` ties them to one session of the pulse. */
export interface Vote {
  run: number
  answers: Record<string, Answer>
}

/** A slide's results: how many people answered and the total per word or option id. */
export interface Tally {
  n: number
  counts: Record<string, number>
}

/**
 * Where the pulse is. Only the host moves it, in the room's `stage` key. `at` is the slide shown:
 * -1 is the lobby and `slides.length` the summary. The stage keeps only what the host changed about
 * hiding: `hidden` lists slides the host covered, `revealed` slides the host uncovered. A slide marked
 * `hidden` in the data is covered unless the host revealed it, so marking one in the data covers it
 * at once, even while the pulse runs. `locked` holds the results of each locked slide, frozen as they
 * were when the host locked it.
 */
export interface Stage {
  run: number
  at: number
  hidden: string[]
  revealed: string[]
  locked: Record<string, Tally>
}

export const ROOM = 'team-pulse-room'
export const MAX_NAME = 20
export const MAX_WORD = 20
export const TOTAL = 100

export const maxWords = (p: Pulse) => p.maxWords ?? 3
export const stepOf = (p: Pulse) => p.step ?? 10

export const lobby = (p: Pulse, run = 1): Stage => ({ run, at: -1, hidden: [], revealed: [], locked: {} })

export const isSummary = (p: Pulse, s: Stage) => s.at >= p.slides.length
export const slideAt = (p: Pulse, s: Stage): Slide | undefined => p.slides[s.at]

export const next = (p: Pulse, s: Stage): Stage => ({ ...s, at: Math.min(s.at + 1, p.slides.length) })
export const back = (p: Pulse, s: Stage): Stage => ({ ...s, at: Math.max(s.at - 1, 0) })
export const again = (p: Pulse, s: Stage): Stage => lobby(p, s.run + 1)

/** Whether a slide's results are covered: the host hid it, or the data hides it and the host has not revealed it. */
export const isHidden = (p: Pulse, s: Stage, id: string) =>
  s.hidden.includes(id) || (!!p.slides.find((x) => x.id === id)?.hidden && !s.revealed.includes(id))

/** Covers a slide's results, or uncovers them, whichever it is not now. */
export const toggleHidden = (p: Pulse, s: Stage, id: string): Stage => {
  const without = (list: string[]) => list.filter((x) => x !== id)
  return isHidden(p, s, id)
    ? { ...s, hidden: without(s.hidden), revealed: [...without(s.revealed), id] }
    : { ...s, hidden: [...without(s.hidden), id], revealed: without(s.revealed) }
}

/** Locks a slide with its results as they are now, or unlocks it so answers count again. */
export const toggleLock = (s: Stage, id: string, now: Tally): Stage => {
  const locked = { ...s.locked }
  if (locked[id]) delete locked[id]
  else locked[id] = now
  return { ...s, locked }
}

export const cleanName = (name: unknown) => String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME)

/** A word as the cloud counts it: trimmed, single spaces, lower case, at most 20 characters. */
export const normalize = (word: unknown) =>
  String(word ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase()
    .slice(0, MAX_WORD)
    .trim()

/** A person's words with one more, unless it is empty, already there, or they have given all theirs. */
export const addWord = (words: string[], word: string, max: number) => {
  const w = normalize(word)
  if (!w || words.includes(w) || words.length >= max) return words
  return [...words, w]
}

/** A split is valid when every option gets a whole, non-negative number and they add up to 100. */
export const validSplit = (split: Record<string, number>, options: Option[]) => {
  const values = options.map((o) => split[o.id] ?? 0)
  return values.every((v) => Number.isInteger(v) && v >= 0) && values.reduce((a, b) => a + b, 0) === TOTAL
}

export const splitTotal = (split: Record<string, number>) => Object.values(split).reduce((a, b) => a + (Number(b) || 0), 0)

/** Moves one option's points by `delta`, never below 0 nor past what is left of the 100. */
export const stepSplit = (split: Record<string, number>, id: string, delta: number) => {
  const now = split[id] ?? 0
  const room = TOTAL - splitTotal(split) + now
  return { ...split, [id]: Math.max(0, Math.min(room, now + delta)) }
}

/** The answers in the room's `vote.<id>` keys that belong to this run. */
export const votesIn = (state: Record<string, unknown>, run: number): Vote[] =>
  Object.entries(state).flatMap(([key, value]) => {
    const v = value as Vote | null
    return key.startsWith('vote.') && v && v.run === run && v.answers && typeof v.answers === 'object' ? [v] : []
  })

/** Adds up one slide's answers; anything that is not a valid answer is left out. */
export const tally = (p: Pulse, slide: Slide, votes: Vote[]): Tally => {
  const counts: Record<string, number> = {}
  let n = 0
  const options = slide.options ?? []
  for (const vote of votes) {
    const a = vote.answers[slide.id]
    if (slide.kind === 'words' && Array.isArray(a)) {
      const words = [...new Set(a.map(normalize).filter(Boolean))].slice(0, maxWords(p))
      if (!words.length) continue
      n += 1
      for (const w of words) counts[w] = (counts[w] ?? 0) + 1
    } else if (slide.kind === 'poll' && typeof a === 'string' && options.some((o) => o.id === a)) {
      n += 1
      counts[a] = (counts[a] ?? 0) + 1
    } else if (slide.kind === 'points' && a && typeof a === 'object' && !Array.isArray(a) && validSplit(a, options)) {
      n += 1
      for (const o of options) counts[o.id] = (counts[o.id] ?? 0) + (a[o.id] ?? 0)
    }
  }
  return { n, counts }
}

/** Options with their totals, most first; ties keep the data's order. */
export const ranked = (slide: Slide, t: Tally) =>
  (slide.options ?? []).map((o, i) => ({ ...o, i, value: t.counts[o.id] ?? 0 })).sort((a, b) => b.value - a.value || a.i - b.i)

/** Words with their counts, most first, then alphabetically, so the same answers always give the same cloud. */
export const words = (t: Tally) =>
  Object.entries(t.counts)
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count || a.text.localeCompare(b.text))

export interface Placed {
  text: string
  count: number
  x: number
  y: number
  size: number
  w: number
  h: number
}

/**
 * The cloud's layout: the biggest word in the middle, each next one at the first free place along a
 * spiral out from it. Nothing is random, so a new answer only adds to the cloud instead of shuffling
 * it. `x` and `y` are each word's centre; the width is estimated from its length.
 */
export const layout = (list: { text: string; count: number }[], { min = 18, max = 72, limit = 60 } = {}): Placed[] => {
  const top = Math.max(1, ...list.map((l) => l.count))
  const placed: Placed[] = []
  const hits = (a: Placed) => placed.some((b) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h)
  for (const { text, count } of list.slice(0, limit)) {
    const size = Math.round(top === 1 ? (min + max) / 2.4 : min + (max - min) * Math.sqrt((count - 1) / (top - 1)))
    const w = text.length * size * 0.56 + size * 0.5
    const h = size * 1.08
    let item: Placed = { text, count, x: 0, y: 0, size, w, h }
    for (let t = 0; hits(item) && t < 400; t += 0.25) {
      const r = 6 * t
      item = { ...item, x: Math.round(r * Math.cos(t) * 1.7), y: Math.round(r * Math.sin(t)) }
    }
    placed.push(item)
  }
  return placed
}

/** The box around the cloud, never smaller than `minW` by `minH`, centred on the first word. */
export const bounds = (placed: Placed[], minW = 640, minH = 320) => {
  let w = minW / 2
  let h = minH / 2
  for (const p of placed) {
    w = Math.max(w, Math.abs(p.x) + p.w / 2 + 8)
    h = Math.max(h, Math.abs(p.y) + p.h / 2 + 8)
  }
  return { x: -w, y: -h, w: w * 2, h: h * 2 }
}

/** A stable small number for a word, which picks its colour. */
export const hue = (text: string, n = 8) => {
  let h = 7
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % n
}
