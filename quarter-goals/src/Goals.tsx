/**
 * Goals for the quarter: each goal has results you can count, and its progress is worked out from them, on a page
 * the team writes in together (lib/page.tsx). The goals and their results are in the `quarter-goals-page` LiveStore
 * (`goals` and `results`; a result names its goal), beside the page's title and blocks; who is here comes from the
 * `quarter-goals-here` room.
 *
 * The people and where the quarter stands are in data/quarter.json. The page's words come from index.mdx (`WORDS`),
 * already in the reader's language.
 */
import * as React from 'react'
import { DocPage, CellText, NumberCell, Pick, Bar, newId, tint, usePage, type Block, type Part, type Words } from '../../lib/page'

const STORE = 'quarter-goals-page'
const ROOM = 'quarter-goals-here'

interface Goal {
  id: string
  title: string | null
  /** A person's id, or empty for no owner. */
  owner: string | null
}
interface Result {
  id: string
  /** The id of the goal it counts towards. */
  goal: string | null
  title: string | null
  start: number | null
  target: number | null
  now: number | null
  unit: string | null
}
interface Page {
  title: string | null
  blocks: Block[]
  goals: Goal[]
  results: Result[]
}
type Send = (change: (draft: Page) => void) => void

interface Person {
  id: string
  name: string
  color: string
}
/** data/quarter.json: what the page shows that nobody edits on the page. */
export interface QuarterData {
  home: string
  title: string
  icon: string
  /** The quarter's name, as shown under the title. */
  quarter: string
  /** Where the quarter stands, fixed so the example reads the same whenever it is opened. */
  week: number
  weeks: number
  people: Person[]
}

const CSS = `
.gl-goal { border: 1px solid hsl(var(--border)); border-radius: 6px; margin-top: 10px; }
.gl-head { display: flex; align-items: center; gap: 10px; padding: 10px 12px; }
.gl-head .lr-cell { font-weight: 600; font-size: 15px; }
.gl-pct { font-variant-numeric: tabular-nums; font-weight: 600; min-width: 40px; text-align: right; }
.gl-result { display: grid; grid-template-columns: minmax(0, 1fr) 262px 112px 22px; gap: 10px; align-items: center; padding: 6px 12px; border-top: 1px solid hsl(var(--border)); font-size: 14px; }
.gl-result:hover .lr-x, .gl-head:hover .lr-x { opacity: 1; }
.gl-count { display: flex; align-items: center; gap: 3px; white-space: nowrap; }
.gl-count .gl-unit { width: 96px; text-align: left; }
.gl-pace { font-size: 12px; padding: 1px 7px; border-radius: 4px; white-space: nowrap; }
.gl-foot { padding: 0 6px 4px; border-top: 1px solid hsl(var(--border)); }
.gl-key { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; font-size: 12px; color: hsl(var(--muted-foreground)); }
.gl-key i { display: inline-block; width: 2px; height: 12px; background: hsl(var(--foreground)); vertical-align: -2px; margin-right: 5px; }
@media (max-width: 640px) { .gl-result { grid-template-columns: minmax(0, 1fr) 262px 22px; } .gl-result > [data-wide] { display: none; } }
`

/** How far a result is from its start to its target, 0 to 1. Works for results that count down too. */
export function shareOf(result: Result): number {
  const start = result.start ?? 0
  const target = result.target ?? 0
  const now = result.now ?? start
  if (target === start) return now === target ? 1 : 0
  return Math.max(0, Math.min(1, (now - start) / (target - start)))
}
const average = (shares: number[]) => (shares.length ? shares.reduce((sum, share) => sum + share, 0) / shares.length : 0)
const percent = (share: number) => `${Math.round(share * 100)}%`
const elapsedOf = (quarter: QuarterData) => (quarter.weeks > 0 ? Math.max(0, Math.min(1, quarter.week / quarter.weeks)) : 0)

type Pace = 'done' | 'on' | 'little' | 'behind'
const PACE_COLORS: Record<Pace, string> = { done: '#22a06b', on: '#22a06b', little: '#f3aa08', behind: '#e03e3e' }
/** A share of the way there, compared with the share of the quarter that has passed. */
export function paceOf(share: number, elapsed: number): Pace {
  if (share >= 1) return 'done'
  if (share >= elapsed - 0.05) return 'on'
  if (share >= elapsed - 0.25) return 'little'
  return 'behind'
}
const goalShare = (goal: Goal, results: Result[]) => average(results.filter((result) => result.goal === goal.id).map(shareOf))

function ResultLine({ result, elapsed, canEdit, send, fresh }: { result: Result; elapsed: number; canEdit: boolean; send: Send; fresh: boolean }) {
  const { w } = usePage()
  const change = (set: (item: Result) => void) =>
    send((draft) => {
      const item = draft.results.find((entry) => entry.id === result.id)
      if (item) set(item)
    })
  const share = shareOf(result)
  const pace = paceOf(share, elapsed)
  const step = (result.target ?? 0) >= (result.start ?? 0) ? 1 : -1
  return (
    <div className="gl-result" data-kunobi-node={`result-${result.id}`} aria-label={result.title || w.result}>
      <CellText value={result.title ?? ''} placeholder={w.resultHint} done={share >= 1} canEdit={canEdit} autoFocus={fresh} onCommit={(text) => change((item) => void (item.title = text))} />
      <span className="gl-count">
        {canEdit ? (
          <button type="button" className="lr-mini" aria-label={w.back} onClick={() => change((item) => void (item.now = (item.now ?? item.start ?? 0) - step))}>
            −
          </button>
        ) : null}
        <NumberCell value={result.now ?? result.start} label={w.now} canEdit={canEdit} width={44} onCommit={(value) => change((item) => void (item.now = value))} />
        {canEdit ? (
          <button type="button" className="lr-mini" aria-label={w.more} onClick={() => change((item) => void (item.now = (item.now ?? item.start ?? 0) + step))}>
            +
          </button>
        ) : null}
        <span className="lr-muted">{w.of}</span>
        <NumberCell value={result.target} label={w.target} canEdit={canEdit} width={44} onCommit={(value) => change((item) => void (item.target = value))} />
        <span className="gl-unit lr-muted">
          <CellText value={result.unit ?? ''} placeholder={w.unit} canEdit={canEdit} onCommit={(text) => change((item) => void (item.unit = text))} />
        </span>
      </span>
      <span data-wide="" className="lr-row" title={w.pace[pace]}>
        <Bar share={share} mark={elapsed} color={PACE_COLORS[pace]} width={66} />
        <span className="lr-small lr-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {percent(share)}
        </span>
      </span>
      {canEdit ? (
        <button
          type="button"
          className="lr-x"
          aria-label={w.remove({ what: result.title || w.result })}
          onClick={() =>
            send((draft) => {
              const at = draft.results.findIndex((entry) => entry.id === result.id)
              if (at >= 0) draft.results.splice(at, 1)
            })
          }
        >
          ×
        </button>
      ) : (
        <span />
      )}
    </div>
  )
}

function Goals({ quarter, data, canEdit, send }: { quarter: QuarterData; data: Page; canEdit: boolean; send: Send }) {
  const { w } = usePage()
  const elapsed = elapsedOf(quarter)
  const [fresh, setFresh] = React.useState<string | null>(null)
  const addResult = (goal: string) => {
    const id = newId('r')
    setFresh(id)
    send((draft) => void draft.results.push({ id, goal, title: '', start: 0, target: 10, now: 0, unit: '' }))
  }
  const addGoal = () => {
    const id = newId('g')
    setFresh(id)
    send((draft) => void draft.goals.push({ id, title: '', owner: '' }))
  }
  return (
    <div>
      <style>{CSS}</style>
      <div className="gl-key">
        <span>
          <i />
          {w.key({ week: quarter.week, weeks: quarter.weeks })}
        </span>
        <span>{w.keyNote}</span>
      </div>
      {data.goals.map((goal) => {
        const mine = data.results.filter((result) => result.goal === goal.id)
        const share = average(mine.map(shareOf))
        const pace = paceOf(share, elapsed)
        return (
          <section className="gl-goal" key={goal.id} data-kunobi-node={`goal-${goal.id}`} aria-label={goal.title || w.goal}>
            <div className="gl-head">
              <span className="lr-grow">
                <CellText
                  value={goal.title ?? ''}
                  placeholder={w.goalHint}
                  canEdit={canEdit}
                  autoFocus={fresh === goal.id}
                  onCommit={(text) =>
                    send((draft) => {
                      const item = draft.goals.find((entry) => entry.id === goal.id)
                      if (item) item.title = text
                    })
                  }
                />
              </span>
              <Pick
                value={goal.owner}
                options={quarter.people}
                empty={w.noOwner}
                label={w.owner}
                canEdit={canEdit}
                onChange={(value) =>
                  send((draft) => {
                    const item = draft.goals.find((entry) => entry.id === goal.id)
                    if (item) item.owner = value ?? ''
                  })
                }
              />
              {mine.length ? (
                <span className="gl-pace" style={{ background: tint(PACE_COLORS[pace], 22) }}>
                  {w.pace[pace]}
                </span>
              ) : null}
              <Bar share={share} mark={elapsed} color={PACE_COLORS[pace]} width={110} />
              <span className="gl-pct">{percent(share)}</span>
              {canEdit ? (
                <button
                  type="button"
                  className="lr-x"
                  aria-label={w.removeGoal({ what: goal.title || w.goal })}
                  title={w.removeGoalTitle}
                  onClick={() =>
                    send((draft) => {
                      const at = draft.goals.findIndex((entry) => entry.id === goal.id)
                      if (at >= 0) draft.goals.splice(at, 1)
                      for (let index = draft.results.length - 1; index >= 0; index -= 1) if (draft.results[index].goal === goal.id) draft.results.splice(index, 1)
                    })
                  }
                >
                  ×
                </button>
              ) : null}
            </div>
            {mine.map((result) => (
              <ResultLine key={result.id} result={result} elapsed={elapsed} canEdit={canEdit} send={send} fresh={fresh === result.id} />
            ))}
            {canEdit ? (
              <div className="gl-foot">
                <button type="button" className="lr-new" onClick={() => addResult(goal.id)}>
                  + {w.addResult}
                </button>
              </div>
            ) : null}
          </section>
        )
      })}
      {canEdit ? (
        <button type="button" className="lr-new" style={{ marginTop: 6 }} onClick={addGoal}>
          + {w.addGoal}
        </button>
      ) : null}
    </div>
  )
}

function People({ quarter, data }: { quarter: QuarterData; data: Page }) {
  const { w } = usePage()
  const elapsed = elapsedOf(quarter)
  return (
    <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
      {quarter.people.map((person) => {
        const mine = data.goals.filter((goal) => goal.owner === person.id)
        const share = average(mine.map((goal) => goalShare(goal, data.results)))
        return (
          <div className="lr-row" key={person.id} data-owner={person.id}>
            <span className="lr-tag" style={{ background: tint(person.color), minWidth: 84 }}>
              <span className="lr-dot" style={{ background: person.color }} />
              {person.name}
            </span>
            <Bar share={share} mark={elapsed} color={person.color} width={160} />
            <span className="lr-muted">{mine.length === 0 ? w.noGoals : w.across({ count: mine.length, percent: percent(share) })}</span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The whole page. `quarter` is data/quarter.json and `words` the page's WORDS, both in the reader's language;
 * `show` does the same for the store's data (index.mdx passes the translation helper's `data`).
 */
export function QuarterGoals({ quarter, words, locale, show }: { quarter: QuarterData; words: Words; locale: string; show: (name: string, data: Page) => Page }) {
  const w = words
  const shown = React.useCallback(
    (data: Page) => {
      const page = show('page', data)
      return { ...page, goals: page.goals ?? [], results: page.results ?? [] }
    },
    [show]
  )
  const parts = React.useMemo<Part[]>(
    () => [
      { kind: 'goals', glyph: '◎', render: ({ data, canEdit, send }) => <Goals quarter={quarter} data={data} canEdit={canEdit} send={send} /> },
      { kind: 'people', glyph: '◔', render: ({ data }) => <People quarter={quarter} data={data} /> },
    ],
    [quarter]
  )
  const properties = ({ data }: { data: Page | null }): [string, React.ReactNode][] => {
    const elapsed = elapsedOf(quarter)
    const rows: [string, React.ReactNode][] = [
      [w.props.quarter, w.quarterLine({ name: quarter.quarter, week: quarter.week, weeks: quarter.weeks })],
      [
        w.props.owners,
        quarter.people.map((person) => (
          <span className="lr-tag" key={person.id} style={{ background: tint(person.color) }}>
            <span className="lr-dot" style={{ background: person.color }} />
            {person.name}
          </span>
        )),
      ],
    ]
    if (!data) return rows
    const shares = data.goals.map((goal) => goalShare(goal, data.results))
    const all = average(shares)
    const behind = shares.filter((share) => paceOf(share, elapsed) === 'behind').length
    rows.push(
      [
        w.props.overall,
        <>
          <Bar share={all} mark={elapsed} color={PACE_COLORS[paceOf(all, elapsed)]} />
          {percent(all)}
          <span className="lr-muted">{w.gone({ percent: percent(elapsed) })}</span>
        </>,
      ],
      [w.props.behind, behind === 0 ? w.noneBehind : w.behindCount({ count: behind })]
    )
    return rows
  }
  return <DocPage store={STORE} room={ROOM} home={quarter.home} icon={quarter.icon} title={quarter.title} words={words} locale={locale} parts={parts} properties={properties} show={shown} />
}
