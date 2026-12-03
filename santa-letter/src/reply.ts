/*
 * Santa's reply, built from the letter and the templates in data/santa.json. No network and no
 * AI: each line is picked from its list by a seed made from the letter, so the same letter always
 * gets the same reply and two children rarely get the same one.
 */

export interface Letter {
  name: string
  age: number | null
  /** 0 (a little naughty) to 100 (an angel, almost). */
  goodness: number
  wishes: string[]
  message: string
  /** The child's drawing as a PNG data URL, if they made one. */
  drawing?: string | null
}

export interface Santa {
  greeting: string
  openings: string[]
  ages: string[]
  goodness: { min: number; line: string }[]
  wishIntro: string
  wishLines: string[]
  psDrawing: string[]
  psMessage: string[]
  psWish: string[]
  closings: string[]
  signoff: string
  signature: string
  place: string
}

export interface Reply {
  greeting: string
  opening: string
  age: string | null
  goodness: string
  wishIntro: string
  wishes: string[]
  ps: string
  closing: string
  signoff: string
  signature: string
  place: string
}

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key) => (key in vars ? String(vars[key]) : whole))

/** A small, stable hash of the letter: the same letter always picks the same lines. */
function seedOf(letter: Letter): number {
  const text = `${letter.name}|${letter.age ?? ''}|${letter.wishes.join('|')}|${letter.message}`
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** The longest message a P.S. quotes; a longer one is cut at a word and given an ellipsis. */
const QUOTE_MAX = 90

function quote(message: string): string {
  const clean = message.trim().replace(/\s+/g, ' ')
  if (clean.length <= QUOTE_MAX) return clean
  const cut = clean.slice(0, QUOTE_MAX)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40))}…`
}

export function buildReply(letter: Letter, santa: Santa): Reply {
  let seed = seedOf(letter)
  const pick = <T,>(list: T[]): T => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0
    return list[seed % list.length]
  }
  const name = letter.name.trim()
  const wishes = letter.wishes.map((w) => w.trim()).filter(Boolean)
  // Each wish gets its own line: walk the list from a seeded start so no two wishes repeat a line.
  const start = pick(santa.wishLines.map((_, i) => i))
  const goodness = [...santa.goodness].sort((a, b) => b.min - a.min).find((g) => letter.goodness >= g.min) ?? santa.goodness[0]
  const message = letter.message.trim()
  const ps = letter.drawing
    ? pick(santa.psDrawing)
    : message
      ? fill(pick(santa.psMessage), { message: quote(message) })
      : pick(santa.psWish)

  return {
    greeting: fill(santa.greeting, { name }),
    opening: pick(santa.openings),
    age: letter.age ? fill(pick(santa.ages), { age: letter.age }) : null,
    goodness: goodness.line,
    wishIntro: santa.wishIntro,
    wishes: wishes.map((wish, i) => fill(santa.wishLines[(start + i) % santa.wishLines.length], { wish })),
    ps,
    closing: pick(santa.closings),
    signoff: santa.signoff,
    signature: santa.signature,
    place: santa.place,
  }
}
