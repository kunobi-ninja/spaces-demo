import * as React from 'react'
import type { Facts, LockId } from './math.ts'
import { fillPart, type NumberFormat } from './texts.ts'
import { Glyph } from './Icons'
import type { LiveData, LockText, Words } from './types'

/*
 * One part of a lock's data, as the student who holds it sees it: the router's sticker of symbols, the
 * subscribers' graph, the shop's tickets, the raffle phone, the camera's views per day. The words come from
 * the lock's templates in data/live.json (`fillPart`); the drawings only add what a picture says better.
 * A question from the data file (`kind: "pregunta"`) is its text alone.
 */

interface Props {
  lock: LockId
  part: number
  facts: Facts
  text: LockText
  custom: boolean
  data: LiveData
  w: Words
  num: NumberFormat
  /** Whose part this is, when it is not mine (a bot teammate's, or the teammate a latecomer reads). */
  holder?: string
}

/** The numbers in a sentence, in bold. */
function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = []
  let at = 0
  for (const m of text.matchAll(/(?:\$\s?)?[−-]?\d+(?:[.,\s]\d{3})*(?:[.,]\d+)?/g)) {
    if (m.index! > at) out.push(text.slice(at, m.index))
    out.push(<b key={m.index}>{m[0]}</b>)
    at = m.index! + m[0].length
  }
  out.push(text.slice(at))
  return <>{out}</>
}

const list = (v: Facts[string] | undefined) => (Array.isArray(v) ? v : v === undefined ? [] : [v])

/** The subscribers' line through two points, axes from 0 (the post-it's goal is past the end of the axis). */
function LineGraph({ facts, text, num }: { facts: Facts; text: LockText; num: NumberFormat }) {
  const [d1, s1, d2, s2, maxDay, maxSubs] = ['d1', 's1', 'd2', 's2', 'maxDay', 'maxSubs'].map((k) => Number(facts[k]))
  if (![d1, s1, d2, s2, maxDay, maxSubs].every(Number.isFinite) || maxDay <= 0 || maxSubs <= 0 || d1 === d2) return null
  const W = 320
  const H = 200
  const L = 46
  const B = 34
  const T = 14
  const R = 14
  const x = (d: number) => L + (d / maxDay) * (W - L - R)
  const y = (s: number) => H - B - (s / maxSubs) * (H - B - T)
  const slope = (s2 - s1) / (d2 - d1)
  const at = (d: number) => s1 + slope * (d - d1)
  const yTicks = Array.from({ length: 5 }, (_, i) => (maxSubs / 4) * i)
  const step = maxDay > 12 ? 2 : 1
  const xTicks = Array.from({ length: Math.floor(maxDay / step) + 1 }, (_, i) => i * step)
  return (
    <svg className="nl-graph" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={text.labels?.subs ?? ''}>
      {yTicks.map((s) => (
        <g key={s}>
          <line x1={L} x2={W - R} y1={y(s)} y2={y(s)} className="grid" />
          <text x={L - 6} y={y(s)} textAnchor="end" dominantBaseline="middle">
            {num(Math.round(s))}
          </text>
        </g>
      ))}
      {xTicks.map((d) => (
        <text key={d} x={x(d)} y={H - B + 14} textAnchor="middle">
          {d}
        </text>
      ))}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="axis" />
      <line x1={L} x2={L} y1={T} y2={H - B} className="axis" />
      <text x={W - R} y={H - 4} textAnchor="end" className="label">
        {text.labels?.day ?? ''}
      </text>
      <text x={L} y={T - 4} className="label">
        {text.labels?.subs ?? ''}
      </text>
      <line x1={x(0)} y1={y(Math.max(0, at(0)))} x2={x(maxDay)} y2={y(Math.min(maxSubs, at(maxDay)))} className="line" />
      {[
        [d1, s1],
        [d2, s2],
      ].map(([d, s]) => (
        <g key={d}>
          <line x1={x(d)} x2={x(d)} y1={y(s)} y2={H - B} className="guide" />
          <circle cx={x(d)} cy={y(s)} r={5.5} className="dot" />
          <text x={x(d) - 8} y={y(s) - 10} textAnchor="end" className="point">
            {num(s)}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Views per day as bars, with the day under each. */
function Bars({ values, days, num }: { values: number[]; days: string[]; num: NumberFormat }) {
  const max = Math.max(1, ...values)
  return (
    <div className="nl-bars" role="list">
      {values.map((v, i) => (
        <div key={i} role="listitem" className="nl-bar">
          <span className="value">{num(v)}</span>
          <span className="fill" style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />
          <small>{days[i] ?? ''}</small>
        </div>
      ))}
    </div>
  )
}

export function PartCard({ lock, part, facts, text, custom, data, w, num, holder }: Props) {
  const filled = fillPart(text, part, facts, num)
  const kind = custom ? 'custom' : `${lock}-${part}`
  let picture: React.ReactNode = null
  if (!custom && lock === 'wifi' && part === 0) {
    const symbols = list(facts.symbols).map(String)
    const numbers = list(facts.numbers).map(String)
    picture = (
      <ul className="nl-sticker">
        {symbols.map((id, i) => (
          <li key={id}>
            <Glyph id={id} size={30} />
            <b>{numbers[i]}</b>
            <small>{text.values?.symbols?.[id] ?? id}</small>
          </li>
        ))}
      </ul>
    )
  } else if (!custom && lock === 'monitor' && part === 0) {
    picture = <LineGraph facts={facts} text={text} num={num} />
  } else if (!custom && lock === 'stats') {
    const days: string[] = Array.isArray(w.days) ? w.days : []
    picture = <Bars values={list(facts.views).map(Number)} days={part === 0 ? days.slice(0, 4) : days.slice(4)} num={num} />
  }
  return (
    <figure className={`nl-part kind-${kind}`} data-part={`${lock}.${part}`}>
      {holder && <figcaption>{w.dataOf({ name: holder })}</figcaption>}
      {picture}
      <p>
        <Rich text={filled} />
      </p>
    </figure>
  )
}
