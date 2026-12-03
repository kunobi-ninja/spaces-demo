/**
 * Study group planner: the assignments of three people who take the same courses, as a list by due date, a month,
 * or by course, on a page they all write in (lib/page.tsx). The assignments are in the `study-group-page`
 * LiveStore (`work`), beside the page's title and blocks; who is here comes from the `study-group-here` room.
 *
 * The people, the courses and the kinds of work are in data/group.json. The page's words come from index.mdx
 * (`WORDS`), already in the reader's language.
 */
import * as React from 'react'
import { DocPage, CellText, Pick, Bar, DAY, newId, tint, toDate, usePage, type Block, type Part, type Words } from '../../lib/page'

const STORE = 'study-group-page'
const ROOM = 'study-group-here'

type Status = 'todo' | 'doing' | 'done'
interface Work {
  id: string
  title: string | null
  /** A course's id. */
  course: string | null
  /** A kind of work's id. */
  type: string | null
  /** The day it is due, as 2026-12-18, or empty. */
  due: string | null
  status: Status | null
  /** A person's id, or empty for everyone. */
  who: string | null
}
interface Page {
  title: string | null
  blocks: Block[]
  work: Work[]
}
type Send = (change: (draft: Page) => void) => void

interface Named {
  id: string
  name: string
  color?: string
}
/** data/group.json: what the page shows that nobody edits on the page. */
export interface GroupData {
  home: string
  title: string
  icon: string
  /** The day the page counts as today, so the example reads the same whenever it is opened. */
  today: string
  people: Named[]
  courses: Named[]
  /** The kinds of work. `exam` marks the ones the "Next exam" row looks for. */
  types: (Named & { exam?: boolean })[]
}

const STATUS_COLORS: Record<Status, string> = { todo: '#8a8f98', doing: '#f3aa08', done: '#22a06b' }
const LATE = '#e03e3e'

const CSS = `
.st-group { margin-top: 10px; }
.st-group > h4 { margin: 0; padding: 6px 2px; font-size: 13px; font-weight: 600; display: flex; gap: 8px; align-items: baseline; }
.st-line { padding: 6px 2px 7px; border-top: 1px solid hsl(var(--border)); font-size: 14px; }
.st-line:hover .lr-x { opacity: 1; }
.st-top { display: flex; align-items: center; gap: 10px; }
.st-meta { display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap; }
.st-due { width: 118px; flex: none; font-variant-numeric: tabular-nums; font-size: 13px; color: hsl(var(--muted-foreground)); color-scheme: light dark; }
.st-when { flex: none; font-size: 13px; white-space: nowrap; }
.st-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-left: 1px solid hsl(var(--border)); border-top: 1px solid hsl(var(--border)); margin-top: 4px; font-size: 12px; }
.st-cal > div { border-right: 1px solid hsl(var(--border)); border-bottom: 1px solid hsl(var(--border)); min-height: 78px; padding: 4px; min-width: 0; }
.st-cal > .st-wd { min-height: 0; color: hsl(var(--muted-foreground)); text-align: center; }
.st-cal > [data-out] { background: hsl(var(--muted) / 0.35); }
.st-n { display: inline-grid; place-items: center; min-width: 20px; height: 20px; border-radius: 10px; color: hsl(var(--muted-foreground)); }
.st-n[data-today] { background: ${LATE}; color: #fff; font-weight: 600; }
.st-chip { display: block; margin-top: 3px; padding: 1px 5px; border-radius: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.st-chip[data-done] { text-decoration: line-through; opacity: 0.6; }
.st-courses { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; margin-top: 10px; }
`

const isDate = (text: string | null): text is string => Boolean(text && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toDate(text).getTime()))
const GROUPS = ['late', 'week', 'next', 'later', 'undated', 'done'] as const

/** What the page works out from the group's data and the reader's language. */
function useGroup(group: GroupData) {
  const { w, locale } = usePage()
  return React.useMemo(() => {
    const daysTo = (iso: string) => Math.round((toDate(iso).getTime() - toDate(group.today).getTime()) / DAY)
    /** The week runs Monday to Sunday. */
    const weekday = (toDate(group.today).getDay() + 6) % 7
    return {
      w,
      locale,
      dayName: (iso: string) => toDate(iso).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }),
      /** How far off an open assignment is, in words. */
      when(work: Work): string {
        if (!isDate(work.due) || work.status === 'done') return ''
        const days = daysTo(work.due)
        if (days < 0) return w.late({ count: -days })
        if (days === 0) return w.today
        if (days === 1) return w.tomorrow
        return w.inDays({ count: days })
      },
      /** Which heading of the list an assignment goes under. */
      groupOf(work: Work): (typeof GROUPS)[number] {
        if (work.status === 'done') return 'done'
        if (!isDate(work.due)) return 'undated'
        const days = daysTo(work.due)
        if (days < 0) return 'late'
        if (days <= 6 - weekday) return 'week'
        if (days <= 13 - weekday) return 'next'
        return 'later'
      },
    }
  }, [group, w, locale])
}
type Helpers = ReturnType<typeof useGroup>

function Line({ work, group, helpers, canEdit, send, fresh }: { work: Work; group: GroupData; helpers: Helpers; canEdit: boolean; send: Send; fresh: boolean }) {
  const { w } = helpers
  const change = (set: (item: Work) => void) =>
    send((draft) => {
      const item = draft.work.find((entry) => entry.id === work.id)
      if (item) set(item)
    })
  const late = helpers.groupOf(work) === 'late'
  const statuses = (['todo', 'doing', 'done'] as const).map((id) => ({ id, name: w.statuses[id], color: STATUS_COLORS[id] }))
  return (
    <div className="st-line" data-kunobi-node={`work-${work.id}`} aria-label={work.title || w.assignment}>
      <div className="st-top">
        <span className="lr-grow">
          <CellText value={work.title ?? ''} placeholder={w.assignment} done={work.status === 'done'} canEdit={canEdit} autoFocus={fresh} onCommit={(text) => change((item) => void (item.title = text))} />
        </span>
        <span className={late ? 'st-when' : 'st-when lr-muted'} style={{ color: late ? LATE : undefined }}>
          {helpers.when(work)}
        </span>
        <input type="date" className="lr-cell st-due" value={isDate(work.due) ? work.due : ''} aria-label={w.cols.due} readOnly={!canEdit} onChange={(event) => change((item) => void (item.due = event.target.value))} />
        <Pick value={work.status ?? 'todo'} options={statuses} label={w.cols.status} canEdit={canEdit} onChange={(value) => change((item) => void (item.status = (value as Status | null) ?? 'todo'))} />
        {canEdit ? (
          <button
            type="button"
            className="lr-x"
            aria-label={w.remove({ what: work.title || w.assignment })}
            onClick={() =>
              send((draft) => {
                const at = draft.work.findIndex((entry) => entry.id === work.id)
                if (at >= 0) draft.work.splice(at, 1)
              })
            }
          >
            ×
          </button>
        ) : null}
      </div>
      <div className="st-meta">
        <Pick value={work.course} options={group.courses} label={w.cols.course} canEdit={canEdit} onChange={(value) => change((item) => void (item.course = value ?? ''))} />
        <Pick value={work.type} options={group.types} label={w.cols.type} canEdit={canEdit} onChange={(value) => change((item) => void (item.type = value ?? ''))} />
        <Pick value={work.who} options={group.people} empty={w.everyone} label={w.cols.who} canEdit={canEdit} onChange={(value) => change((item) => void (item.who = value ?? ''))} />
      </div>
    </div>
  )
}

function List({ work, group, helpers, canEdit, send, fresh }: { work: Work[]; group: GroupData; helpers: Helpers; canEdit: boolean; send: Send; fresh: string | null }) {
  const { w } = helpers
  const byDue = [...work].sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))
  return (
    <div>
      {GROUPS.map((id) => {
        const rows = byDue.filter((item) => helpers.groupOf(item) === id)
        if (rows.length === 0) return null
        return (
          <section className="st-group" key={id} data-group={id}>
            <h4 style={{ color: id === 'late' ? LATE : undefined }}>
              {w.groups[id]}
              <span className="lr-muted" style={{ fontWeight: 400 }}>
                {rows.length}
              </span>
            </h4>
            {rows.map((item) => (
              <Line key={item.id} work={item} group={group} helpers={helpers} canEdit={canEdit} send={send} fresh={fresh === item.id} />
            ))}
          </section>
        )
      })}
    </div>
  )
}

/** The month today is in, Monday first. */
function Month({ work, group, helpers }: { work: Work[]; group: GroupData; helpers: Helpers }) {
  const { w, locale } = helpers
  const today = toDate(group.today)
  const year = today.getFullYear()
  const month = today.getMonth()
  const lead = (new Date(year, month, 1, 12).getDay() + 6) % 7
  const length = new Date(year, month + 1, 0).getDate()
  const cells = Math.ceil((lead + length) / 7) * 7
  const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  // 5 January 2026 is a Monday.
  const weekdays = Array.from({ length: 7 }, (_, index) => new Date(2026, 0, 5 + index, 12).toLocaleDateString(locale, { weekday: 'short' }))
  return (
    <div>
      <div className="lr-small lr-muted" style={{ marginTop: 10 }}>
        {today.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
      </div>
      <div className="st-cal">
        {weekdays.map((day) => (
          <div className="st-wd" key={day}>
            {day}
          </div>
        ))}
        {Array.from({ length: cells }, (_, index) => {
          const date = new Date(year, month, 1 - lead + index, 12)
          const key = iso(date)
          return (
            <div key={key} data-day={key} data-out={date.getMonth() === month ? undefined : ''}>
              <span className="st-n" data-today={key === group.today ? '' : undefined}>
                {date.getDate()}
              </span>
              {work
                .filter((item) => item.due === key)
                .map((item) => {
                  const course = group.courses.find((entry) => entry.id === item.course)
                  return (
                    <span className="st-chip" key={item.id} data-done={item.status === 'done' ? '' : undefined} style={{ background: tint(course?.color ?? '#8a8f98', 22) }} title={`${item.title ?? ''}${course ? ` · ${course.name}` : ''}`}>
                      {item.title || w.assignment}
                    </span>
                  )
                })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Courses({ work, group, helpers }: { work: Work[]; group: GroupData; helpers: Helpers }) {
  const { w } = helpers
  return (
    <div className="st-courses">
      {group.courses.map((course) => {
        const mine = work.filter((item) => item.course === course.id)
        const done = mine.filter((item) => item.status === 'done').length
        const next = mine.filter((item) => item.status !== 'done' && isDate(item.due)).sort((a, b) => (a.due as string).localeCompare(b.due as string))[0]
        return (
          <section className="lr-card2" key={course.id} data-course={course.id} style={{ borderTop: `3px solid ${course.color ?? '#8a8f98'}` }}>
            <div style={{ fontWeight: 600 }}>{course.name}</div>
            <div className="lr-row lr-small lr-muted" style={{ margin: '6px 0 8px' }}>
              <Bar share={mine.length ? done / mine.length : 0} color={course.color} width={90} />
              {mine.length === 0 ? w.nothingYet : w.handedIn({ done, total: mine.length })}
            </div>
            <div className="lr-small">
              {next ? (
                <>
                  <span className="lr-muted">{w.next} </span>
                  {next.title}
                  <span className="lr-muted">
                    , {helpers.dayName(next.due as string)} ({helpers.when(next)})
                  </span>
                </>
              ) : (
                <span className="lr-muted">{w.nothingDue}</span>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Assignments({ group, data, canEdit, send }: { group: GroupData; data: Page; canEdit: boolean; send: Send }) {
  const helpers = useGroup(group)
  const { w } = helpers
  const [view, setView] = React.useState<'list' | 'month' | 'course'>('list')
  const [fresh, setFresh] = React.useState<string | null>(null)
  const add = () => {
    const id = newId('w')
    setFresh(id)
    setView('list')
    send((draft) => void draft.work.push({ id, title: '', course: group.courses[0]?.id ?? '', type: group.types[0]?.id ?? '', due: '', status: 'todo', who: '' }))
  }
  return (
    <div>
      <style>{CSS}</style>
      <div className="lr-row" style={{ borderBottom: '1px solid hsl(var(--border))' }}>
        <div className="lr-tabs" role="group" aria-label={w.showAs}>
          {(['list', 'month', 'course'] as const).map((id) => (
            <button type="button" key={id} aria-pressed={view === id} onClick={() => setView(id)}>
              {w.views[id]}
            </button>
          ))}
        </div>
        <span className="lr-grow" />
        <span className="lr-small lr-muted">{w.handedIn({ done: data.work.filter((item) => item.status === 'done').length, total: data.work.length })}</span>
      </div>
      {view === 'list' ? <List work={data.work} group={group} helpers={helpers} canEdit={canEdit} send={send} fresh={fresh} /> : null}
      {view === 'month' ? <Month work={data.work} group={group} helpers={helpers} /> : null}
      {view === 'course' ? <Courses work={data.work} group={group} helpers={helpers} /> : null}
      {canEdit ? (
        <button type="button" className="lr-new" style={{ marginTop: 4 }} onClick={add}>
          + {w.add}
        </button>
      ) : null}
    </div>
  )
}

/** The rows under the title. A component, so it can use what the page works out in the reader's language. */
function Due({ group, data }: { group: GroupData; data: Page }) {
  const helpers = useGroup(group)
  const { w } = helpers
  const open = data.work.filter((item) => item.status !== 'done')
  const late = open.filter((item) => helpers.groupOf(item) === 'late').length
  const week = open.filter((item) => helpers.groupOf(item) === 'week').length
  return (
    <>
      {late > 0 ? <span style={{ color: LATE }}>{w.lateCount({ count: late })}</span> : null}
      <span>{w.weekCount({ count: week })}</span>
      <span className="lr-muted">{w.openCount({ count: open.length })}</span>
    </>
  )
}
function NextExam({ group, data }: { group: GroupData; data: Page }) {
  const helpers = useGroup(group)
  const exams = new Set(group.types.filter((type) => type.exam).map((type) => type.id))
  const exam = data.work.filter((item) => item.status !== 'done' && exams.has(item.type ?? '') && isDate(item.due)).sort((a, b) => (a.due as string).localeCompare(b.due as string))[0]
  return <>{exam ? helpers.w.examLine({ title: exam.title ?? '', day: helpers.dayName(exam.due as string), when: helpers.when(exam) }) : helpers.w.noExam}</>
}

/**
 * The whole page. `group` is data/group.json and `words` the page's WORDS, both in the reader's language; `show`
 * does the same for the store's data (index.mdx passes the translation helper's `data`).
 */
export function Study({ group, words, locale, show }: { group: GroupData; words: Words; locale: string; show: (name: string, data: Page) => Page }) {
  const w = words
  const shown = React.useCallback(
    (data: Page) => {
      const page = show('page', data)
      return { ...page, work: page.work ?? [] }
    },
    [show]
  )
  const parts = React.useMemo<Part[]>(() => [{ kind: 'assignments', glyph: '▦', render: ({ data, canEdit, send }) => <Assignments group={group} data={data} canEdit={canEdit} send={send} /> }], [group])
  const properties = ({ data }: { data: Page | null }): [string, React.ReactNode][] => {
    const rows: [string, React.ReactNode][] = [
      [
        w.props.group,
        group.people.map((person) => (
          <span className="lr-tag" key={person.id} style={{ background: tint(person.color ?? '#8a8f98') }}>
            <span className="lr-dot" style={{ background: person.color ?? '#8a8f98' }} />
            {person.name}
          </span>
        )),
      ],
    ]
    if (data) rows.push([w.props.due, <Due group={group} data={data} />], [w.props.exam, <NextExam group={group} data={data} />])
    return rows
  }
  return <DocPage store={STORE} room={ROOM} home={group.home} icon={group.icon} title={group.title} words={words} locale={locale} parts={parts} properties={properties} show={shown} />
}
