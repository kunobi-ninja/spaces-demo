/*
 * The film's words in the language of its letter (film.json's `lang`), else the reader's. A timeline may only import files inside its own
 * folder, so it cannot use the shared lib/i18n.ts; this is the small part of it the film needs:
 * the exact language, then its base language, then the film's own (English) words, with
 * {{placeholders}} filled in. The locale files follow CONTRIBUTING.md ("Languages").
 */

type Entry = { text: string | string[]; from: string }
export interface Translations {
  source: string
  locales: Record<string, Record<string, Entry>>
}

const fill = (text: string, vars: Record<string, unknown> = {}) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key) => (key in vars ? String(vars[key]) : whole))

function readerTag(fallback: string) {
  if (typeof document !== "undefined" && document.documentElement?.lang) return document.documentElement.lang
  if (typeof navigator !== "undefined" && navigator.language) return navigator.language
  return fallback
}

export function filmWords<W extends Record<string, string>>(words: W, translations: Translations, lang?: string) {
  const tag = (lang || readerTag(translations.source)).toLowerCase()
  const langs = Object.keys(translations.locales)
  const chain = [langs.find((l) => l.toLowerCase() === tag), langs.find((l) => l.toLowerCase() === tag.split("-")[0])].filter(Boolean) as string[]
  const out: Record<string, unknown> = {}
  for (const [key, source] of Object.entries(words)) {
    const found = chain.map((l) => translations.locales[l][`words.${key}`]?.text).find((t) => typeof t === "string") as string | undefined
    const text = found ?? source
    out[key] = source.includes("{{") ? (vars?: Record<string, unknown>) => fill(text, vars) : text
  }
  return out as { [K in keyof W]: W[K] extends `${string}{{${string}` ? (vars?: Record<string, unknown>) => string : string }
}
