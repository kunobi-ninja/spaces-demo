/**
 * This week: one to-do list a household shares, laid out by day, on a page everyone in it writes in (lib/page.tsx).
 * The to-dos are in the `this-week-page` LiveStore (`tasks`), beside the page's title and blocks; who is here comes
 * from the `this-week-here` room.
 *
 * The people and the week's dates are in data/week.json. The page's words come from index.mdx (`WORDS`), already in
 * the reader's language.
 */
import * as React from 'react'
import { DocPage, CellText, Check, Bar, DAY, newId, tint, toDate, usePage, type Block, type Part, type Words } from '../../lib/page'

const STORE = 'this-week-page'
const ROOM = 'this-week-here'
/** A to-do's day: one of the week's seven, or not this week. */
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'later'] as const
type Day = (typeof DAYS)[number]

interface Task {
  id: string
  text: string | null
  day: Day | null
  done: 'no' | 'yes' | null
  /** A person's id, or empty for nobody yet. */
  who: string | null
}
interface Page {
  title: string | null
  blocks: Block[]
  tasks: Task[]
}
type Send = (change: (draft: Page) => void) => void

interface Person {
  id: string
  name: string
  color: string
}
/** data/week.json: what the page shows that nobody edits on the page. */
export interface WeekData {
  home: string
  title: string
  icon: string
  /** The Monday the week starts on. */
  monday: string
  /** The day the page counts as today, so the example reads the same whenever it is opened. */
  today: string
  people: Person[]
}

const CSS = `
.wk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.wk-day { border: 1px solid hsl(var(--border)); border-radius: 6px; padding: 8px 8px 4px; min-height: 96px; font-size: 14px; }
.wk-day[data-today] { border-color: hsl(var(--foreground)); box-shadow: 0 0 0 1px hsl(var(--foreground)); }
.wk-day[data-past] { background: hsl(var(--muted) / 0.4); }
.wk-head { display: flex; align-items: baseline; gap: 6px; padding: 0 2px 6px; }
.wk-head b { font-weight: 600; }
.wk-task { padding: 2px 2px; }
.wk-task .lr-x { display: none; }
.wk-task:hover .lr-x, .wk-task:focus-within .lr-x { display: inline-block; }
.wk-who { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1px dashed hsl(var(--border)); background: transparent; padding: 0; font-size: 10px; font-weight: 700; cursor: pointer; color: hsl(var(--muted-foreground)); }
.wk-who[data-set] { border: 0; color: #fff; }
.wk-who:disabled { cursor: default; }
`

/** The date of a day of the week, or null for "later". */
function dateOf(week: WeekData, day: Day): Date | null {
  const at = DAYS.indexOf(day)
  return at < 7 ? new Date(toDate(week.monday).getTime() + at * DAY) : null
}
/** Which day of the week today is, or -1 when today is outside it. */
function todayAt(week: WeekData): number {
  const at = Math.round((toDate(week.today).getTime() - toDate(week.monday).getTime()) / DAY)
  return at >= 0 && at < 7 ? at : -1
}
const dayOf = (task: Task): Day => (task.day && DAYS.includes(task.day) ? task.day : 'later')

function WeekGrid({ week, data, canEdit, send }: { week: WeekData; data: Page; canEdit: boolean; send: Send }) {
  const { w, locale } = usePage()
  const [fresh, setFresh] = React.useState<string | null>(null)
  const change = (id: string, set: (task: Task) => void) =>
    send((draft) => {
      const task = draft.tasks.find((item) => item.id === id)
      if (task) set(task)
    })
  const add = (day: Day) => {
    const id = newId('t')
    setFresh(id)
    send((draft) => void draft.tasks.push({ id, text: '', day, done: 'no', who: '' }))
  }
  const today = todayAt(week)
  const nameOf = (day: Day) => dateOf(week, day)?.toLocaleDateString(locale, { weekday: 'long' }) ?? w.later
  return (
    <div>
      <style>{CSS}</style>
      <div className="wk-grid">
        {DAYS.map((day, index) => {
          const mine = data.tasks.filter((task) => dayOf(task) === day)
          const left = mine.filter((task) => task.done !== 'yes').length
          const next = DAYS[index + 1]
          const date = dateOf(week, day)?.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) ?? ''
          return (
            <section className="wk-day" key={day} data-day={day} data-today={index === today ? '' : undefined} data-past={index < today ? '' : undefined}>
              <div className="wk-head">
                <b>{nameOf(day)}</b>
                <span className="lr-small lr-muted">{index === today ? w.todayMark({ date }) : date}</span>
                <span className="lr-grow" />
                <span className="lr-small lr-muted">{mine.length === 0 ? '' : left === 0 ? w.allDone : w.left({ count: left })}</span>
              </div>
              {mine.map((task) => {
                const who = week.people.find((person) => person.id === task.who)
                return (
                  <div className="lr-row wk-task" key={task.id} data-kunobi-node={`task-${task.id}`} aria-label={task.text || w.todo}>
                    <Check done={task.done === 'yes'} label={w.doneBox} canEdit={canEdit} onToggle={() => change(task.id, (item) => void (item.done = item.done === 'yes' ? 'no' : 'yes'))} />
                    <span className="lr-grow">
                      <CellText value={task.text ?? ''} placeholder={w.todo} done={task.done === 'yes'} canEdit={canEdit} autoFocus={fresh === task.id} onCommit={(text) => change(task.id, (item) => void (item.text = text))} />
                    </span>
                    <button
                      type="button"
                      className="wk-who"
                      data-set={who ? '' : undefined}
                      style={who ? { background: who.color } : undefined}
                      disabled={!canEdit}
                      title={who ? w.whoTitle({ name: who.name }) : w.nobodyTitle}
                      aria-label={who ? w.forWho({ name: who.name }) : w.forNobody}
                      onClick={() =>
                        change(task.id, (item) => {
                          const at = week.people.findIndex((person) => person.id === item.who)
                          item.who = at + 1 < week.people.length ? week.people[at + 1].id : ''
                        })
                      }
                    >
                      {who ? who.name.slice(0, 1) : '+'}
                    </button>
                    {canEdit && next ? (
                      <button type="button" className="lr-mini lr-x" title={w.moveTo({ day: nameOf(next) })} aria-label={w.moveTo({ day: nameOf(next) })} onClick={() => change(task.id, (item) => void (item.day = next))}>
                        →
                      </button>
                    ) : null}
                    {canEdit ? (
                      <button
                        type="button"
                        className="lr-x"
                        aria-label={w.remove({ what: task.text || w.todo })}
                        onClick={() =>
                          send((draft) => {
                            const at = draft.tasks.findIndex((item) => item.id === task.id)
                            if (at >= 0) draft.tasks.splice(at, 1)
                          })
                        }
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                )
              })}
              {canEdit ? (
                <button type="button" className="lr-new" onClick={() => add(day)}>
                  + {w.add}
                </button>
              ) : null}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function Tally({ week, data }: { week: WeekData; data: Page }) {
  const { w } = usePage()
  const known = new Set(week.people.map((person) => person.id))
  const rows = [
    ...week.people.map((person) => ({ ...person, mine: data.tasks.filter((task) => task.who === person.id) })),
    { id: '', name: w.nobody, color: '#8a8f98', mine: data.tasks.filter((task) => !known.has(task.who ?? '')) },
  ]
  return (
    <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
      {rows.map((row) => {
        const done = row.mine.filter((task) => task.done === 'yes').length
        return (
          <div className="lr-row" key={row.id}>
            <span className="lr-tag" style={{ background: tint(row.color), minWidth: 104 }}>
              <span className="lr-dot" style={{ background: row.color }} />
              {row.name}
            </span>
            <Bar share={row.mine.length ? done / row.mine.length : 0} color={row.color} width={160} />
            <span className="lr-muted">{row.mine.length === 0 ? w.nothing : w.tallyDone({ done, total: row.mine.length })}</span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The whole page. `week` is data/week.json and `words` the page's WORDS, both in the reader's language; `show`
 * does the same for the store's data (index.mdx passes the translation helper's `data`).
 */
export function Week({ week, words, locale, show }: { week: WeekData; words: Words; locale: string; show: (name: string, data: Page) => Page }) {
  const w = words
  const shown = React.useCallback(
    (data: Page) => {
      const page = show('page', data)
      return { ...page, tasks: page.tasks ?? [] }
    },
    [show]
  )
  const parts = React.useMemo<Part[]>(
    () => [
      { kind: 'week', glyph: '▦', render: ({ data, canEdit, send }) => <WeekGrid week={week} data={data} canEdit={canEdit} send={send} /> },
      { kind: 'tally', glyph: '◔', render: ({ data }) => <Tally week={week} data={data} /> },
    ],
    [week]
  )
  const properties = ({ data }: { data: Page | null }): [string, React.ReactNode][] => {
    const long = (date: Date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'long' })
    const monday = toDate(week.monday)
    const rows: [string, React.ReactNode][] = [
      [w.props.week, w.range({ from: long(monday), to: long(new Date(monday.getTime() + 6 * DAY)) })],
      [
        w.props.sharedBy,
        week.people.map((person) => (
          <span className="lr-tag" key={person.id} style={{ background: tint(person.color) }}>
            <span className="lr-dot" style={{ background: person.color }} />
            {person.name}
          </span>
        )),
      ],
    ]
    if (!data) return rows
    const done = data.tasks.filter((task) => task.done === 'yes').length
    rows.push([
      w.props.done,
      <>
        <Bar share={data.tasks.length ? done / data.tasks.length : 0} />
        {w.doneOf({ done, total: data.tasks.length })}
      </>,
    ])
    const at = todayAt(week)
    if (at >= 0) {
      const day = toDate(week.today).toLocaleDateString(locale, { weekday: 'long' })
      const left = data.tasks.filter((task) => dayOf(task) === DAYS[at] && task.done !== 'yes').length
      rows.push([w.props.today, left === 0 ? w.nothingLeftToday({ day }) : w.leftToday({ count: left, day })])
    }
    return rows
  }
  return <DocPage store={STORE} room={ROOM} home={week.home} icon={week.icon} title={week.title} words={words} locale={locale} parts={parts} properties={properties} show={shown} />
}
