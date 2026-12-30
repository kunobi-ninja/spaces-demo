/*
 * Turns a lock's text templates (data/live.json `locks`) and a part's `facts` (src/math.ts) into what a
 * student reads. No React, so `node --test` can check every template against every generator.
 */
import type { Facts, Level } from './math.ts'
import type { LockText } from './types.ts'

/** How a number is written for the reader (thousands separators, decimal comma). */
export type NumberFormat = (n: number) => string

const PLACEHOLDER = /\{\{(\w+)\}\}/g

/** The names a template asks for, in order. */
export const placeholders = (template: string): string[] => [...template.matchAll(PLACEHOLDER)].map((m) => m[1])

/**
 * One fact as text: a code through `values` (itself filled with the same facts), a number through `num`,
 * a list joined with commas. An unknown name stays as written, so a typo shows instead of vanishing.
 */
function factText(name: string, facts: Facts, values: LockText['values'], num: NumberFormat, depth: number): string | null {
  if (!(name in facts)) return null
  const value = facts[name]
  const one = (v: number | string): string => {
    const word = values?.[name]?.[String(v)]
    if (word !== undefined) return depth > 0 ? fill(word, facts, values, num, depth - 1) : word
    return typeof v === 'number' ? num(v) : v
  }
  return Array.isArray(value) ? value.map(one).join(', ') : one(value)
}

function fill(template: string, facts: Facts, values: LockText['values'], num: NumberFormat, depth: number): string {
  return template.replace(PLACEHOLDER, (whole, name: string) => factText(name, facts, values, num, depth) ?? whole)
}

/** The text of part `part` of a lock, with its facts in place. */
export function fillPart(text: LockText, part: number, facts: Facts, num: NumberFormat): string {
  return fill(text.parts[part] ?? '', facts, text.values, num, 1)
}

/** The lock's question and how to answer, at a level. */
export function askOf(text: LockText, level: Level): { question: string; unit: string } {
  const over = text.byLevel?.[level]
  return { question: over?.question ?? text.question, unit: over?.unit ?? text.unit }
}
