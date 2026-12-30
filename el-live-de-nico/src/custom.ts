/*
 * Locks written in the data file instead of generated: a lock entry of data/live.json with
 * `"kind": "pregunta"` has its own texts (`parts`, dealt like any parts) and the answers it accepts
 * (`answers`). It takes the place of that slot's math generator for every team, so every team has the same
 * answer for it; the piece of the door word still comes from the generator at that slot. This is how a
 * teacher of another subject turns the room into theirs by changing data, not code. Pure, no React, so
 * `node --test` runs it (scripts/el-live-de-nico.test.mjs).
 */

import { checkAnswer, parseAnswer, type LockGen, type LockId } from './math.ts'

/** A lock entry of the data file that is a question with accepted answers. */
export interface CustomLock {
  kind: 'pregunta'
  parts: string[]
  answers: string[]
}

/** A lock as the page plays it: generated, or with `custom` answers from the data file. */
export interface PlayLock extends LockGen {
  /** The answers a question from the data file accepts; absent for the generated locks. */
  custom?: string[]
}

const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string' && t.trim() !== '') : [])

/** Whether a data entry is a usable question: `kind: "pregunta"`, at least one part and one answer. */
export function isCustom(entry: unknown): entry is CustomLock {
  if (!entry || typeof entry !== 'object') return false
  const e = entry as Record<string, unknown>
  return e.kind === 'pregunta' && texts(e.parts).length > 0 && texts(e.answers).length > 0
}

/**
 * The locks to play: each generated lock, or the data file's question in its place. A question with no part
 * or no answer is ignored (the generated lock stays), so a half-written entry never leaves a lock that
 * cannot open.
 */
export function resolveLocks(mathLocks: readonly LockGen[], dataLocks: Partial<Record<LockId, unknown>>): PlayLock[] {
  return mathLocks.map((gen) => {
    const entry = dataLocks[gen.lock]
    if (!isCustom(entry)) return gen
    const parts = texts(entry.parts).map((_, part) => ({ lock: gen.lock, part, facts: {} }))
    return { ...gen, parts, custom: texts(entry.answers) }
  })
}

/** Lowercase, no accents, no punctuation, single spaces, without a leading article. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(el|la|los|las|un|una|unos|unas|the|a|an) /, '')
}

/**
 * Whether `text` is one of `answers`: as words (see `normalize`), or, for an answer that is a number, as the
 * same number however it is written (decimal comma or dot, "1.810" is not 1810: dots are decimals here).
 */
export function checkCustom(answers: readonly string[], text: string): boolean {
  const said = normalize(text)
  if (!said) return false
  return answers.some((answer) => {
    if (normalize(answer) === said) return true
    const num = parseAnswer(answer).num
    return num !== undefined && checkAnswer({ kind: 'number', value: num, unit: null, tolerance: 0 }, text)
  })
}

/** Whether `text` opens `lock`. */
export const checkLock = (lock: PlayLock, text: string): boolean => (lock.custom ? checkCustom(lock.custom, text) : checkAnswer(lock.answer, text))
