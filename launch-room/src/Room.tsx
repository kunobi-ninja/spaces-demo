/**
 * The Launch room page: a page two people write in together (lib/page.tsx) with four live parts of its own, the
 * checklist, the open decisions, the decisions made and the other pages. The blocks, the checklist and the decisions
 * are in the `launch-room-page` LiveStore; who is here comes from the `launch-room-here` room.
 *
 * The people, the launch day, the two disagreements and the list of pages are in data/room.json. The page's words
 * come from index.mdx (`WORDS`), already in the reader's language.
 */
import * as React from 'react'
import { DocPage, CellText, DAY, capture, newId, shortDate, tint, toDate, usePage, type Block, type Part, type Words } from '../../lib/page'

const STORE = 'launch-room-page'
const ROOM = 'launch-room-here'

type Status = 'todo' | 'doing' | 'done'
interface Task {
  id: string
  title: string | null
  owner: string | null
  status: Status | null
  due: string | null
}
interface Decision {
  id: string
  topic: string | null
  outcome: string | null
  by: string | null
  date: string | null
  clash: string | null
}
interface Launch {
  title: string | null
  blocks: Block[]
  checklist: Task[]
  decisions: Decision[]
}
type Send = (change: (draft: Launch) => void) => void

interface Person {
  id: string
  name: string
  role: string
  ai: string
  color: string
}
interface Clash {
  id: string
  title: string
  sides: Record<string, string>
  options: string[]
}
/** data/room.json: what the page shows that nobody edits on the page. */
export interface RoomData {
  company: string
  title: string
  icon: string
  launch: string
  /** The day the page counts from, so the example reads the same whenever it is opened. */
  today: string
  people: Person[]
  clashes: Clash[]
  pages: { href: string; title: string; note: string }[]
}
const RoomContext = React.createContext<RoomData | null>(null)
/** The room's data, with the page's words and the reader's locale. */
const useEnv = () => ({ ...usePage(), room: React.useContext(RoomContext) as RoomData })

const STATUSES: Status[] = ['todo', 'doing', 'done']

/* Who the reader is trying the page as. It only labels what they add; it is not saved. */
let actingAs: string | null = null
const actingListeners = new Set<() => void>()
function setActingAs(id: string) {
  actingAs = id
  actingListeners.forEach((listener) => listener())
}
function useActing(room: RoomData): Person {
  const picked = React.useSyncExternalStore(
    (listener) => {
      actingListeners.add(listener)
      return () => actingListeners.delete(listener)
    },
    () => actingAs
  )
  return room.people.find((person) => person.id === picked) ?? room.people[0]
}
const useMe = () => useActing(useEnv().room)

/** What only this page draws; the rest of the page's look is in lib/page.tsx. */
const CSS = `
.lr-db-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 1px solid hsl(var(--border)); }
.lr-table { font-size: 14px; }
.lr-tr { display: grid; grid-template-columns: minmax(0, 1fr) 118px 104px 142px 26px; border-bottom: 1px solid hsl(var(--border)); align-items: stretch; }
.lr-tr > * { padding: 5px 8px; min-width: 0; display: flex; align-items: center; border-left: 1px solid hsl(var(--border)); }
.lr-tr > *:first-child, .lr-tr > *:last-child { border-left: 0; }
.lr-th { font-size: 13px; color: hsl(var(--muted-foreground)); }
.lr-group { display: flex; align-items: center; gap: 8px; padding: 14px 0 6px; font-size: 14px; font-weight: 600; border-bottom: 1px solid hsl(var(--border)); }
.lr-board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding-top: 10px; }
.lr-col { border-radius: 6px; padding: 6px; background: hsl(var(--muted) / 0.5); min-height: 90px; }
.lr-col[data-over] { box-shadow: inset 0 0 0 2px hsl(var(--primary, 210 90% 55%)); }
.lr-col-head { display: flex; align-items: center; gap: 8px; padding: 2px 4px 8px; font-size: 13px; }
.lr-card { background: hsl(var(--card, var(--background))); border: 1px solid hsl(var(--border)); border-radius: 6px; padding: 8px 10px; margin-bottom: 6px; font-size: 14px; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.lr-card[data-dragging] { opacity: 0.45; }
.lr-card-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; font-size: 12px; color: hsl(var(--muted-foreground)); }

.lr-clash { border: 1px solid hsl(var(--border)); border-radius: 6px; padding: 12px 14px; margin-bottom: 10px; font-size: 15px; }
.lr-clash-head { display: flex; justify-content: space-between; gap: 12px; font-weight: 600; }
.lr-sides { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin: 10px 0; }
.lr-side { border-radius: 4px; padding: 8px 10px; border-left: 3px solid; font-size: 14px; }
.lr-option { display: flex; align-items: center; gap: 10px; width: 100%; border: 0; background: transparent; text-align: left; padding: 5px 8px; border-radius: 5px; cursor: pointer; font-size: 14px; }
.lr-option:hover:not(:disabled) { background: hsl(var(--muted)); }
.lr-option:disabled { cursor: default; }
.lr-radio { flex: none; width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid hsl(var(--muted-foreground)); }
.lr-decided { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-radius: 4px; padding: 8px 10px; background: rgba(34, 160, 107, 0.16); font-size: 14px; }
.lr-link { border: 0; background: transparent; padding: 2px 6px; border-radius: 4px; cursor: pointer; font-size: 13px; color: hsl(var(--muted-foreground)); text-decoration: underline; }
.lr-dtr { display: grid; grid-template-columns: 70px minmax(0, 1fr) minmax(0, 1.4fr) 120px; gap: 10px; padding: 6px 8px; border-bottom: 1px solid hsl(var(--border)); font-size: 14px; }
.lr-page { display: flex; align-items: baseline; gap: 8px; padding: 4px 6px; border-radius: 5px; text-decoration: none; color: inherit; }
.lr-page:hover { background: hsl(var(--muted)); }
.lr-page b { font-weight: 500; text-decoration: underline; text-decoration-color: hsl(var(--border)); text-underline-offset: 3px; }
.lr-tr:hover .lr-x, .lr-card:hover .lr-x { opacity: 1; }
@media (max-width: 620px) {
  .lr-tr { grid-template-columns: minmax(0, 1fr) 92px 26px; }
  .lr-tr > .lr-c-owner, .lr-tr > .lr-c-due { display: none; }
  .lr-board { grid-template-columns: 1fr; }
  .lr-dtr { grid-template-columns: 1fr; gap: 0; }
}
`

/* ---------- The launch checklist: one set of rows, shown as a table, a board, or by person ---------- */

function OwnerPick({ task, canEdit, send }: { task: Task; canEdit: boolean; send: Send }) {
  const { room, w } = useEnv()
  const owner = room.people.find((person) => person.id === task.owner)
  return (
    <select
      className="lr-pick"
      style={{ background: owner ? tint(owner.color, 16) : undefined }}
      value={owner?.id ?? ''}
      disabled={!canEdit}
      aria-label={w.cols.owner}
      onChange={(event) => {
        const next = event.target.value || null
        send((draft) => {
          const row = draft.checklist.find((item) => item.id === task.id)
          if (row) row.owner = next
        })
      }}
    >
      <option value="">{w.nobody}</option>
      {room.people.map((person) => (
        <option key={person.id} value={person.id}>
          {person.name}
        </option>
      ))}
    </select>
  )
}

function StatusPick({ task, canEdit, send }: { task: Task; canEdit: boolean; send: Send }) {
  const { w } = useEnv()
  const status = task.status ?? 'todo'
  return (
    <select
      className="lr-pick"
      data-status={status}
      value={status}
      disabled={!canEdit}
      aria-label={w.cols.status}
      onChange={(event) => {
        const next = event.target.value as Status
        send((draft) => {
          const row = draft.checklist.find((item) => item.id === task.id)
          if (row) row.status = next
        })
      }}
    >
      {STATUSES.map((id) => (
        <option key={id} value={id}>
          {w.statuses[id]}
        </option>
      ))}
    </select>
  )
}

function RemoveTask({ task, send }: { task: Task; send: Send }) {
  const { w } = useEnv()
  return (
    <button
      type="button"
      className="lr-x"
      aria-label={w.removeItem({ what: task.title || w.item })}
      onClick={() =>
        send((draft) => {
          const at = draft.checklist.findIndex((item) => item.id === task.id)
          if (at >= 0) draft.checklist.splice(at, 1)
        })
      }
    >
      ×
    </button>
  )
}

function TaskRows({ tasks, canEdit, send, fresh }: { tasks: Task[]; canEdit: boolean; send: Send; fresh: string | null }) {
  const { w } = useEnv()
  return (
    <>
      {tasks.map((task) => (
        <div className="lr-tr" key={task.id} data-kunobi-node={`task-${task.id}`} aria-label={task.title || w.item}>
          <div>
            <CellText
              value={task.title ?? ''}
              placeholder={w.untitled}
              done={task.status === 'done'}
              canEdit={canEdit}
              autoFocus={fresh === task.id}
              onCommit={(text) =>
                send((draft) => {
                  const row = draft.checklist.find((item) => item.id === task.id)
                  if (row) row.title = text
                })
              }
            />
          </div>
          <div className="lr-c-owner">
            <OwnerPick task={task} canEdit={canEdit} send={send} />
          </div>
          <div>
            <StatusPick task={task} canEdit={canEdit} send={send} />
          </div>
          <div className="lr-c-due">
            <input
              type="date"
              className="lr-date"
              value={task.due ?? ''}
              disabled={!canEdit}
              aria-label={w.cols.due}
              onChange={(event) => {
                const due = event.target.value || null
                send((draft) => {
                  const row = draft.checklist.find((item) => item.id === task.id)
                  if (row) row.due = due
                })
              }}
            />
          </div>
          <div style={{ padding: 0, justifyContent: 'center' }}>{canEdit ? <RemoveTask task={task} send={send} /> : null}</div>
        </div>
      ))}
    </>
  )
}

function TableHead() {
  const { w } = useEnv()
  return (
    <div className="lr-tr lr-th">
      <div>{w.cols.task}</div>
      <div className="lr-c-owner">{w.cols.owner}</div>
      <div>{w.cols.status}</div>
      <div className="lr-c-due">{w.cols.due}</div>
      <div />
    </div>
  )
}

function Board({ tasks, canEdit, send, add }: { tasks: Task[]; canEdit: boolean; send: Send; add: (values: Partial<Task>) => void }) {
  const { w, locale } = useEnv()
  const [drag, setDrag] = React.useState<{ id: string; over: Status | null } | null>(null)
  const press = React.useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null)
  const columnAt = (x: number, y: number): Status | null =>
    (document.elementFromPoint(x, y)?.closest('[data-col]')?.getAttribute('data-col') as Status | null) ?? null
  return (
    <div className="lr-board">
      {STATUSES.map((status) => {
        const cards = tasks.filter((task) => (task.status ?? 'todo') === status)
        return (
          <div className="lr-col" key={status} data-col={status} data-over={drag?.over === status ? '' : undefined}>
            <div className="lr-col-head">
              <span className="lr-pick" data-status={status} style={{ cursor: 'default' }}>
                {w.statuses[status]}
              </span>
              <span className="lr-muted">{cards.length}</span>
            </div>
            {cards.map((task) => (
              <div
                className="lr-card"
                key={task.id}
                data-dragging={drag?.id === task.id ? '' : undefined}
                data-kunobi-node={`task-${task.id}`}
                aria-label={task.title || w.item}
                onPointerDown={(event) => {
                  if (!canEdit || (event.target as Element).closest('button, select, input')) return
                  capture(event)
                  press.current = { id: task.id, x: event.clientX, y: event.clientY, moved: false }
                }}
                onPointerMove={(event) => {
                  const now = press.current
                  if (!now) return
                  if (!now.moved && Math.hypot(event.clientX - now.x, event.clientY - now.y) < 5) return
                  now.moved = true
                  setDrag({ id: now.id, over: columnAt(event.clientX, event.clientY) })
                }}
                onPointerUp={(event) => {
                  const now = press.current
                  press.current = null
                  setDrag(null)
                  if (!now?.moved) return
                  const to = columnAt(event.clientX, event.clientY)
                  if (!to || to === status) return
                  send((draft) => {
                    const row = draft.checklist.find((item) => item.id === now.id)
                    if (row) row.status = to
                  })
                }}
                onPointerCancel={() => {
                  press.current = null
                  setDrag(null)
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span>{task.title || w.untitled}</span>
                  {canEdit ? <RemoveTask task={task} send={send} /> : null}
                </div>
                <div className="lr-card-foot">
                  <OwnerPick task={task} canEdit={canEdit} send={send} />
                  <span>{shortDate(task.due, locale)}</span>
                </div>
              </div>
            ))}
            {canEdit ? (
              <button type="button" className="lr-new" onClick={() => add({ status })}>
                + {w.add}
              </button>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function Checklist({ data, canEdit, send }: { data: Launch; canEdit: boolean; send: Send }) {
  const { room, w } = useEnv()
  const me = useMe()
  const [view, setView] = React.useState<'table' | 'board' | 'person'>('table')
  const [fresh, setFresh] = React.useState<string | null>(null)
  const add = (values: Partial<Task>) => {
    const id = newId('c')
    setFresh(id)
    send((draft) => void draft.checklist.push({ id, title: '', owner: me.id, status: 'todo', due: null, ...values }))
  }
  const done = data.checklist.filter((task) => task.status === 'done').length
  return (
    <div>
      <div className="lr-db-head">
        <div className="lr-tabs" role="group" aria-label={w.showAs}>
          {(['table', 'board', 'person'] as const).map((id) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {w.views[id]}
            </button>
          ))}
        </div>
        <span className="lr-small lr-muted" style={{ paddingBottom: 6 }}>
          {w.doneOf({ done, total: data.checklist.length })}
        </span>
      </div>
      {view === 'table' ? (
        <div className="lr-table">
          <TableHead />
          <TaskRows tasks={data.checklist} canEdit={canEdit} send={send} fresh={fresh} />
          {canEdit ? (
            <button type="button" className="lr-new" onClick={() => add({})}>
              + {w.add}
            </button>
          ) : null}
        </div>
      ) : null}
      {view === 'board' ? <Board tasks={data.checklist} canEdit={canEdit} send={send} add={add} /> : null}
      {view === 'person' ? (
        <div className="lr-table">
          {room.people.map((person) => {
            const tasks = data.checklist.filter((task) => task.owner === person.id)
            return (
              <div key={person.id}>
                <div className="lr-group">
                  <span className="lr-dot" style={{ background: person.color }} />
                  {person.name}
                  <span className="lr-muted" style={{ fontWeight: 400 }}>
                    {person.role} · {tasks.length}
                  </span>
                </div>
                <TaskRows tasks={tasks} canEdit={canEdit} send={send} fresh={fresh} />
                {canEdit ? (
                  <button type="button" className="lr-new" onClick={() => add({ owner: person.id })}>
                    + {w.add}
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- The places where the two pages disagree, each settled by a person ---------- */

function Decide({ decisions, canEdit, send }: { decisions: Decision[]; canEdit: boolean; send: Send }) {
  const { room, w, locale } = useEnv()
  const me = useMe()
  return (
    <div>
      {room.clashes.map((clash) => {
        const decided = decisions.find((decision) => decision.clash === clash.id)
        return (
          <div className="lr-clash" key={clash.id} data-kunobi-node={`clash-${clash.id}`} aria-label={clash.title}>
            <div className="lr-clash-head">
              <span>{clash.title}</span>
              <span className="lr-small lr-muted" style={{ fontWeight: 400 }}>
                {decided ? w.decided : w.open}
              </span>
            </div>
            <div className="lr-sides">
              {room.people.map((person) =>
                clash.sides[person.id] ? (
                  <div className="lr-side" key={person.id} style={{ background: tint(person.color), borderLeftColor: person.color }}>
                    <div className="lr-small" style={{ fontWeight: 600 }}>
                      {person.name}
                    </div>
                    {clash.sides[person.id]}
                  </div>
                ) : null
              )}
            </div>
            {decided ? (
              <div className="lr-decided">
                <span>
                  <strong>{decided.outcome}</strong>
                  <span className="lr-muted"> · {w.decidedBy({ by: decided.by ?? '', date: shortDate(decided.date, locale) })}</span>
                </span>
                {canEdit ? (
                  <button
                    type="button"
                    className="lr-link"
                    onClick={() =>
                      send((draft) => {
                        const at = draft.decisions.findIndex((decision) => decision.id === decided.id)
                        if (at >= 0) draft.decisions.splice(at, 1)
                      })
                    }
                  >
                    {w.reopen}
                  </button>
                ) : null}
              </div>
            ) : (
              <div>
                {canEdit ? (
                  <div className="lr-small lr-muted" style={{ padding: '0 8px 2px' }}>
                    {w.pick({ name: me.name })}
                  </div>
                ) : null}
                {clash.options.map((option) => (
                  <button
                    type="button"
                    className="lr-option"
                    key={option}
                    disabled={!canEdit}
                    onClick={() =>
                      send((draft) => {
                        if (draft.decisions.some((decision) => decision.clash === clash.id)) return
                        draft.decisions.push({ id: newId('d'), topic: clash.title, outcome: option, by: me.name, date: room.today, clash: clash.id })
                      })
                    }
                  >
                    <span className="lr-radio" aria-hidden="true" />
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Decisions({ data }: { data: Launch }) {
  const { w, locale } = useEnv()
  const rows = [...data.decisions].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
  return (
    <div>
      <div className="lr-dtr lr-th" style={{ borderTop: '1px solid hsl(var(--border))' }}>
        <span>{w.dcols.date}</span>
        <span>{w.dcols.what}</span>
        <span>{w.dcols.outcome}</span>
        <span>{w.dcols.by}</span>
      </div>
      {rows.length === 0 ? <div className="lr-dtr lr-muted">{w.noDecisions}</div> : null}
      {rows.map((decision) => (
        <div className="lr-dtr" key={decision.id} data-kunobi-node={`decision-${decision.id}`} aria-label={decision.topic || w.decision}>
          <span className="lr-muted">{shortDate(decision.date, locale)}</span>
          <span style={{ fontWeight: 500 }}>{decision.topic}</span>
          <span>{decision.outcome}</span>
          <span className="lr-muted">{decision.by}</span>
        </div>
      ))}
    </div>
  )
}

function Pages() {
  const { room } = useEnv()
  return (
    <div>
      {room.pages.map((page) => (
        <a className="lr-page" key={page.href} href={page.href}>
          <span aria-hidden="true">📄</span>
          <b>{page.title}</b>
          <span className="lr-small lr-muted">{page.note}</span>
        </a>
      ))}
    </div>
  )
}

/* ---------- The page ---------- */

const PARTS: Part[] = [
  { kind: 'checklist', glyph: '▦', render: ({ data, canEdit, send }) => <Checklist data={data} canEdit={canEdit} send={send} /> },
  { kind: 'decide', glyph: '⇄', render: ({ data, canEdit, send }) => <Decide decisions={data.decisions} canEdit={canEdit} send={send} /> },
  { kind: 'decisions', glyph: '✓', render: ({ data }) => <Decisions data={data} /> },
  { kind: 'pages', glyph: '▤', render: () => <Pages /> },
]

const nothing: Send = () => undefined

/**
 * The whole page. `room` is data/room.json and `words` the page's WORDS, both in the reader's language; `show`
 * does the same for the store's data (index.mdx passes the translation helper's `data`).
 */
export function Room({ room, words, locale, show }: { room: RoomData; words: Words; locale: string; show: (name: string, data: Launch) => Launch }) {
  const w = words
  const me = useActing(room)
  const shown = React.useCallback(
    (data: Launch) => {
      const page = show('page', data)
      return { ...page, checklist: page.checklist ?? [], decisions: page.decisions ?? [] }
    },
    [show]
  )
  const properties = ({ data }: { data: Launch | null }): [string, React.ReactNode][] => {
    const days = Math.max(0, Math.round((toDate(room.launch).getTime() - toDate(room.today).getTime()) / DAY))
    const total = data?.checklist.length ?? 0
    const done = data?.checklist.filter((task) => task.status === 'done').length ?? 0
    const open = room.clashes.filter((clash) => !data?.decisions.some((decision) => decision.clash === clash.id)).length
    const rows: [string, React.ReactNode][] = [
      [
        w.props.launch,
        <>
          {toDate(room.launch).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}
          <span className="lr-muted">{w.daysToGo({ count: days })}</span>
        </>,
      ],
      [
        w.props.owners,
        room.people.map((person) => (
          <span className="lr-tag" key={person.id} style={{ background: tint(person.color) }}>
            <span className="lr-dot" style={{ background: person.color }} />
            {person.name}
            <span className="lr-muted">{w.withAi({ role: person.role, ai: person.ai })}</span>
          </span>
        )),
      ],
    ]
    if (data)
      rows.push([
        w.props.checklist,
        <>
          <span className="lr-bar" aria-hidden="true">
            <span style={{ width: total ? `${(100 * done) / total}%` : '0%' }} />
          </span>
          {w.doneOf({ done, total })}
        </>,
      ])
    rows.push([w.props.decide, open === 0 ? w.nothingLeft : w.openCount({ count: open })])
    if (data)
      rows.push([
        w.props.tryAs,
        <>
          <span className="lr-seg" role="group" aria-label={w.props.tryAs}>
            {room.people.map((person) => (
              <button key={person.id} type="button" aria-pressed={me?.id === person.id} onClick={() => setActingAs(person.id)}>
                {person.name}
              </button>
            ))}
          </span>
          <span className="lr-small lr-muted">{w.tryNote}</span>
        </>,
      ])
    return rows
  }
  return (
    <RoomContext.Provider value={room}>
      <style>{CSS}</style>
      <DocPage
        store={STORE}
        room={ROOM}
        home={room.company}
        icon={room.icon}
        title={room.title}
        words={words}
        locale={locale}
        parts={PARTS}
        properties={properties}
        show={shown}
        closed={
          <>
            <div className="lr-h">{w.props.decide}</div>
            <Decide decisions={[]} canEdit={false} send={nothing} />
            <div className="lr-h">{w.pagesHead}</div>
            <Pages />
          </>
        }
      />
    </RoomContext.Provider>
  )
}
