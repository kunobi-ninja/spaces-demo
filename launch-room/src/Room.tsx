/**
 * The Launch room page. The page is one list of blocks kept in the `launch-room-page` LiveStore: text, headings,
 * to-dos and the live parts (the checklist, the open decisions, the decisions made, the other pages). Everyone who
 * has the page open edits the same blocks; who is here comes from the `launch-room-here` room. Text is kept per
 * block: two people can type in different blocks at once, and in the same block the last one to stop typing wins.
 *
 * The people, the launch day, the two disagreements and the list of pages are in data/room.json. The page's words
 * come from index.mdx (`WORDS`), already in the reader's language.
 */
import * as React from 'react'
import { useStore, useStoreStatus, useSession, edit } from 'kunobi'

const STORE = 'launch-room-page'
const ROOM = 'launch-room-here'
const DAY = 86_400_000

type Status = 'todo' | 'doing' | 'done'
type Kind = 'text' | 'h1' | 'h2' | 'todo' | 'bullet' | 'quote' | 'callout' | 'divider' | 'checklist' | 'decide' | 'decisions' | 'pages'
interface Block {
  id: string
  kind: Kind | null
  text: string | null
  done: 'no' | 'yes' | null
}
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
type Words = Record<string, any>
interface Env {
  room: RoomData
  w: Words
  locale: string
}
const EnvContext = React.createContext<Env | null>(null)
const useEnv = () => React.useContext(EnvContext) as Env

/** A person's colour as a light background. */
const tint = (color: string, share = 15) => `color-mix(in srgb, ${color} ${share}%, transparent)`

const STATUSES: Status[] = ['todo', 'doing', 'done']

/** What a block can be. The first group is typed in; the `live` ones show a part of the launch. */
const KINDS: { kind: Kind; glyph: string; live?: boolean }[] = [
  { kind: 'text', glyph: 'Aa' },
  { kind: 'h1', glyph: 'H1' },
  { kind: 'h2', glyph: 'H2' },
  { kind: 'todo', glyph: '☐' },
  { kind: 'bullet', glyph: '•' },
  { kind: 'quote', glyph: '❝' },
  { kind: 'callout', glyph: '💡' },
  { kind: 'divider', glyph: '—' },
  { kind: 'checklist', glyph: '▦', live: true },
  { kind: 'decide', glyph: '⇄', live: true },
  { kind: 'decisions', glyph: '✓', live: true },
  { kind: 'pages', glyph: '▤', live: true },
]
const TYPED = new Set<Kind>(['text', 'h1', 'h2', 'todo', 'bullet', 'quote', 'callout'])
const kindOf = (block: Block): Kind => block.kind ?? 'text'
const isTyped = (block: Block) => TYPED.has(kindOf(block))
const kindLabel = (w: Words, kind: Kind): string => w.kinds?.[kind]?.[0] ?? kind
const kindHint = (w: Words, kind: Kind): string => w.kinds?.[kind]?.[1] ?? ''
const placeholderOf = (w: Words, kind: Kind): string | undefined => w.placeholders?.[kind]
/** What typed at the start of a plain text block turns it into. */
const SHORTCUTS: [string, Kind][] = [
  ['# ', 'h1'],
  ['## ', 'h2'],
  ['- ', 'bullet'],
  ['* ', 'bullet'],
  ['[] ', 'todo'],
  ['[ ] ', 'todo'],
  ['> ', 'quote'],
]

/* Who the reader is trying the page as. It only labels what they add; it is not saved. */
let actingAs: string | null = null
const actingListeners = new Set<() => void>()
function setActingAs(id: string) {
  actingAs = id
  actingListeners.forEach((listener) => listener())
}
function useMe(): Person {
  const { room } = useEnv()
  const picked = React.useSyncExternalStore(
    (listener) => {
      actingListeners.add(listener)
      return () => actingListeners.delete(listener)
    },
    () => actingAs
  )
  return room.people.find((person) => person.id === picked) ?? room.people[0]
}

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const toDate = (iso: string) => new Date(`${iso}T12:00:00`)

function shortDate(iso: string | null, locale: string): string {
  if (!iso) return ''
  const date = toDate(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** Keep getting the pointer's moves while it is held, where the pointer can be held. */
function capture(event: React.PointerEvent<HTMLElement>) {
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    /* A pointer that is already gone: the press still counts as a click. */
  }
}

/** The store's data as the reader sees it (`show` puts untouched starting text in their language), and its state. */
function useLaunch(show: (data: Launch) => Launch) {
  const status = useStoreStatus(STORE)
  const live = useStore(STORE) as Launch | undefined
  const state = status?.status
  const has = Boolean(live && (state === 'open' || state === 'paused' || state === 'revoked'))
  const data = React.useMemo<Launch | null>(() => {
    if (!has || !live) return null
    const shown = show(live)
    return { title: shown.title ?? '', blocks: shown.blocks ?? [], checklist: shown.checklist ?? [], decisions: shown.decisions ?? [] }
  }, [has, live, show])
  return {
    data,
    canEdit: Boolean(state === 'open' && status?.canEdit),
    saved: status?.saved !== false,
    /** The store cannot be opened here (a preview, or live editing is off). */
    away: !has && (state === 'refused' || state === 'closed'),
  }
}

/** Send one change to the store, and say so on the page when the store refuses it. */
function useSend() {
  const [problem, setProblem] = React.useState<string | null>(null)
  const send = React.useCallback<Send>((change) => {
    setProblem(null)
    Promise.resolve(edit(STORE, (draft: Launch) => void change(draft)))
      .then((answer: { status?: string; reason?: string } | undefined) => {
        const status = answer?.status
        if (status && status !== 'applied' && status !== 'unchanged') setProblem(answer?.reason || status)
      })
      .catch((error: unknown) => setProblem(String((error as Error)?.message ?? error)))
  }, [])
  return { send, problem }
}

/**
 * A text someone types in, kept in the store. The box shows what is typed at once and sends it shortly after the
 * last key. What comes back from the store replaces the box only when it is someone else's change: the page's own
 * edits come back too, sometimes after more was typed, and must not undo that.
 */
function useLiveText(remote: string, commit: (text: string) => void) {
  const [value, setValue] = React.useState(remote)
  const latest = React.useRef(value)
  const sent = React.useRef<string[]>([])
  const dirty = React.useRef(false)
  const timer = React.useRef<number | undefined>(undefined)
  const commitRef = React.useRef(commit)
  commitRef.current = commit
  React.useEffect(() => {
    const own = sent.current.lastIndexOf(remote)
    if (own >= 0) {
      sent.current = sent.current.slice(own)
      return
    }
    if (dirty.current) return
    latest.current = remote
    setValue(remote)
  }, [remote])
  const flush = React.useCallback(() => {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    sent.current.push(latest.current)
    if (sent.current.length > 40) sent.current.shift()
    commitRef.current(latest.current)
  }, [])
  /** What the person typed. `hold` keeps it in the box without sending it yet. */
  const type = React.useCallback(
    (text: string, hold = false) => {
      latest.current = text
      setValue(text)
      dirty.current = true
      window.clearTimeout(timer.current)
      if (!hold) timer.current = window.setTimeout(flush, 350)
    },
    [flush]
  )
  /** Text the page itself puts in the box, because the change that sets it in the store is already on its way. */
  const force = React.useCallback((text: string) => {
    window.clearTimeout(timer.current)
    dirty.current = false
    latest.current = text
    sent.current.push(text)
    setValue(text)
  }, [])
  React.useEffect(() => flush, [flush])
  return { value, type, flush, force }
}

const CSS = `
.lr { color: hsl(var(--foreground)); font-size: 16px; line-height: 1.55; max-width: var(--kunobi-prose-width, 760px); margin: 0 auto 80px; padding-left: 44px; }
.lr *, .lr *::before, .lr *::after { box-sizing: border-box; }
.lr :where(button, input, select, textarea) { font: inherit; color: inherit; }
.lr-muted { color: hsl(var(--muted-foreground)); }
.lr-small { font-size: 13px; }
.lr :focus-visible { outline: 2px solid hsl(var(--ring, var(--foreground))); outline-offset: 1px; border-radius: 4px; }
.lr textarea:focus-visible, .lr input[type='text']:focus-visible, .lr input[type='date']:focus-visible { outline: 0; }

.lr-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 13px; padding: 4px 0 26px; }
.lr-crumb { color: hsl(var(--muted-foreground)); }
.lr-crumb b { font-weight: 500; color: hsl(var(--foreground)); }
.lr-faces { display: inline-flex; align-items: center; padding-left: 6px; }
.lr-face { width: 24px; height: 24px; border-radius: 50%; display: inline-grid; place-items: center; color: #fff; font-weight: 700; font-size: 11px; margin-left: -6px; border: 2px solid hsl(var(--background)); }
.lr-icon { font-size: 56px; line-height: 1; margin-bottom: 10px; }
.lr-title { display: block; width: 100%; border: 0; background: transparent; resize: none; overflow: hidden; padding: 0; margin: 0; font-size: 38px; font-weight: 700; line-height: 1.2; letter-spacing: -0.01em; }
.lr-title::placeholder { color: hsl(var(--muted-foreground)); opacity: 0.5; }
.lr-note { font-size: 14px; padding: 8px 12px; margin: 0 0 16px; border-radius: 6px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.lr-h { font-size: 21px; font-weight: 600; line-height: 1.3; margin: 18px 0 4px; }

.lr-props { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 4px 10px; margin: 14px 0 18px; padding-bottom: 16px; border-bottom: 1px solid hsl(var(--border)); font-size: 14px; }
.lr-props dt { color: hsl(var(--muted-foreground)); padding: 4px 0; margin: 0; }
.lr-props dd { margin: 0; padding: 4px 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; min-width: 0; }
.lr-tag { display: inline-flex; align-items: center; gap: 6px; padding: 1px 8px; border-radius: 4px; font-size: 13px; white-space: nowrap; }
.lr-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.lr-bar { width: 120px; height: 6px; border-radius: 3px; background: hsl(var(--muted)); overflow: hidden; }
.lr-bar > span { display: block; height: 100%; background: #22a06b; }
.lr-seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 6px; background: hsl(var(--muted)); }
.lr-seg button { border: 0; background: transparent; padding: 1px 10px; border-radius: 4px; font-size: 13px; cursor: pointer; color: hsl(var(--muted-foreground)); }
.lr-seg button[aria-pressed='true'] { background: hsl(var(--background)); color: hsl(var(--foreground)); box-shadow: 0 0 0 1px hsl(var(--border)); }

.lr-block { position: relative; display: flex; align-items: flex-start; gap: 8px; padding: 1px 0; }
.lr-block[data-kind='h1'] { margin-top: 26px; }
.lr-block[data-kind='h2'] { margin-top: 18px; }
.lr-block[data-kind='callout'] { background: hsl(var(--muted)); border-radius: 6px; padding: 10px 14px; margin: 4px 0; }
.lr-block[data-kind='quote'] > .lr-area { border-left: 3px solid hsl(var(--foreground)); padding-left: 14px; }
.lr-block[data-drop='before']::before, .lr-block[data-drop='after']::after { content: ''; position: absolute; left: 0; right: 0; height: 3px; border-radius: 2px; background: hsl(var(--primary, 210 90% 55%)); opacity: 0.7; }
.lr-block[data-drop='before']::before { top: -2px; }
.lr-block[data-drop='after']::after { bottom: -2px; }
.lr-block[data-dragging] { opacity: 0.4; }
.lr-gutter { position: absolute; left: -44px; top: 4px; width: 42px; display: flex; justify-content: flex-end; gap: 1px; opacity: 0; transition: opacity 0.1s; }
.lr-block[data-kind='h1'] > .lr-gutter { top: 8px; }
.lr-block[data-kind='callout'] > .lr-gutter { left: -58px; top: 12px; }
.lr-block:hover > .lr-gutter, .lr-block[data-open] > .lr-gutter, .lr-block[data-dragging] > .lr-gutter { opacity: 1; }
.lr-gbtn { width: 20px; height: 24px; border: 0; background: transparent; border-radius: 4px; padding: 0; display: grid; place-items: center; font-size: 15px; line-height: 1; color: hsl(var(--muted-foreground)); cursor: pointer; }
.lr-gbtn:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.lr-grip { cursor: grab; touch-action: none; letter-spacing: -2px; font-size: 13px; }
.lr-area { display: block; flex: 1; min-width: 0; width: 100%; border: 0; background: transparent; resize: none; overflow: hidden; padding: 3px 2px; line-height: 1.55; }
.lr-area::placeholder { color: transparent; }
.lr-area:focus::placeholder { color: hsl(var(--muted-foreground)); opacity: 0.6; }
.lr-block[data-kind='h1'] .lr-area { font-size: 28px; font-weight: 700; line-height: 1.25; }
.lr-block[data-kind='h2'] .lr-area { font-size: 21px; font-weight: 600; line-height: 1.3; }
.lr-block[data-kind='h1'] .lr-area::placeholder, .lr-block[data-kind='h2'] .lr-area::placeholder { color: hsl(var(--muted-foreground)); opacity: 0.45; }
.lr-block[data-done='yes'] .lr-area { text-decoration: line-through; color: hsl(var(--muted-foreground)); }
.lr-mark { flex: none; width: 22px; height: 31px; display: grid; place-items: center; }
.lr-check { width: 16px; height: 16px; border-radius: 3px; border: 1.5px solid hsl(var(--muted-foreground)); background: transparent; padding: 0; display: grid; place-items: center; font-size: 11px; font-weight: 700; line-height: 1; cursor: pointer; color: transparent; }
.lr-check[aria-checked='true'] { background: #2383c4; border-color: #2383c4; color: #fff; }
.lr-check:disabled { cursor: default; }
.lr-rule { flex: 1; height: 1px; background: hsl(var(--border)); margin: 14px 0; }
.lr-embed { flex: 1; min-width: 0; padding: 4px 0 8px; }
.lr-tail { min-height: 120px; cursor: text; }
.lr-empty { padding: 3px 2px; color: hsl(var(--muted-foreground)); cursor: text; }

.lr-menu { position: absolute; z-index: 30; top: 100%; left: 0; width: 290px; max-height: 330px; overflow: auto; padding: 6px; border-radius: 8px; background: hsl(var(--popover, var(--card))); border: 1px solid hsl(var(--border)); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22); font-size: 14px; }
.lr-menu-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: hsl(var(--muted-foreground)); padding: 6px 8px 4px; }
.lr-item { display: flex; align-items: center; gap: 10px; width: 100%; border: 0; background: transparent; text-align: left; padding: 5px 8px; border-radius: 5px; cursor: pointer; }
.lr-item[data-active], .lr-item:hover { background: hsl(var(--muted)); }
.lr-glyph { flex: none; width: 30px; height: 30px; border-radius: 5px; border: 1px solid hsl(var(--border)); display: grid; place-items: center; font-size: 13px; font-weight: 600; background: hsl(var(--background)); }
.lr-item small { display: block; font-size: 12px; color: hsl(var(--muted-foreground)); }

.lr-db-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 1px solid hsl(var(--border)); }
.lr-tabs { display: flex; gap: 16px; }
.lr-tabs button { border: 0; background: transparent; padding: 6px 1px; font-size: 14px; cursor: pointer; color: hsl(var(--muted-foreground)); border-bottom: 2px solid transparent; margin-bottom: -1px; }
.lr-tabs button[aria-pressed='true'] { color: hsl(var(--foreground)); border-bottom-color: hsl(var(--foreground)); font-weight: 500; }
.lr-table { font-size: 14px; }
.lr-tr { display: grid; grid-template-columns: minmax(0, 1fr) 118px 104px 142px 26px; border-bottom: 1px solid hsl(var(--border)); align-items: stretch; }
.lr-tr > * { padding: 5px 8px; min-width: 0; display: flex; align-items: center; border-left: 1px solid hsl(var(--border)); }
.lr-tr > *:first-child, .lr-tr > *:last-child { border-left: 0; }
.lr-th { font-size: 13px; color: hsl(var(--muted-foreground)); }
.lr-group { display: flex; align-items: center; gap: 8px; padding: 14px 0 6px; font-size: 14px; font-weight: 600; border-bottom: 1px solid hsl(var(--border)); }
.lr-cell { width: 100%; border: 0; background: transparent; padding: 0; min-width: 0; }
.lr-cell[data-done='yes'] { text-decoration: line-through; color: hsl(var(--muted-foreground)); }
.lr-cell::placeholder { color: hsl(var(--muted-foreground)); opacity: 0.6; }
.lr-pick { appearance: none; -webkit-appearance: none; border: 0; background: transparent; padding: 1px 8px; border-radius: 4px; font-size: 13px; cursor: pointer; max-width: 100%; }
.lr-pick:disabled { cursor: default; opacity: 1; }
.lr-pick[data-status='todo'] { background: hsl(var(--muted)); }
.lr-pick[data-status='doing'] { background: rgba(243, 170, 8, 0.24); }
.lr-pick[data-status='done'] { background: rgba(34, 160, 107, 0.24); }
.lr-date { border: 0; background: transparent; padding: 0; font-size: 13px; color-scheme: light dark; max-width: 100%; }
.lr-x { border: 0; background: transparent; color: hsl(var(--muted-foreground)); cursor: pointer; padding: 0 4px; border-radius: 4px; opacity: 0; }
.lr-tr:hover .lr-x, .lr-card:hover .lr-x, .lr-x:focus-visible { opacity: 1; }
.lr-x:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.lr-new { border: 0; background: transparent; color: hsl(var(--muted-foreground)); cursor: pointer; padding: 6px 8px; font-size: 14px; border-radius: 4px; text-align: left; width: 100%; }
.lr-new:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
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
.lr-problem { color: #c0392b; font-size: 13px; padding: 8px 0; }
@media (max-width: 620px) {
  .lr { padding-left: 30px; }
  .lr-title { font-size: 30px; }
  .lr-tr { grid-template-columns: minmax(0, 1fr) 92px 26px; }
  .lr-tr > .lr-c-owner, .lr-tr > .lr-c-due { display: none; }
  .lr-board { grid-template-columns: 1fr; }
  .lr-dtr { grid-template-columns: 1fr; gap: 0; }
}
`

/* ---------- The launch checklist: one set of rows, shown as a table, a board, or by person ---------- */

function CellText({ value, placeholder, done, canEdit, autoFocus, onCommit }: { value: string; placeholder: string; done?: boolean; canEdit: boolean; autoFocus?: boolean; onCommit: (text: string) => void }) {
  const live = useLiveText(value, onCommit)
  return (
    <input
      type="text"
      className="lr-cell"
      data-done={done ? 'yes' : undefined}
      value={live.value}
      placeholder={placeholder}
      aria-label={placeholder}
      readOnly={!canEdit}
      autoFocus={autoFocus}
      onChange={(event) => live.type(event.target.value)}
      onBlur={live.flush}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
    />
  )
}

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
    <div className="lr-embed">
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
    <div className="lr-embed">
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
    <div className="lr-embed">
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
    <div className="lr-embed">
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

/* ---------- The blocks of the page ---------- */

interface Handle {
  element: () => HTMLTextAreaElement | null
  force: (text: string) => void
}
interface MenuState {
  id: string
  mode: 'slash' | 'grip'
  filter: string
  index: number
}
interface BlockOps {
  setText: (id: string, text: string) => void
  split: (id: string, before: string, after: string) => void
  mergeUp: (id: string, text: string) => void
  turnInto: (id: string, kind: Kind, text?: string) => void
  step: (id: string, by: -1 | 1) => boolean
  slash: (id: string, filter: string | null) => void
  menuKey: (id: string, key: string) => boolean
}

function TextBlock({ block, canEdit, ops, handles, tick }: { block: Block; canEdit: boolean; ops: BlockOps; handles: React.MutableRefObject<Map<string, Handle>>; tick: number }) {
  const { w } = useEnv()
  const kind = kindOf(block)
  const live = useLiveText(block.text ?? '', (text) => ops.setText(block.id, text))
  const area = React.useRef<HTMLTextAreaElement | null>(null)
  React.useLayoutEffect(() => {
    const element = area.current
    if (!element) return
    element.style.height = '0px'
    element.style.height = `${element.scrollHeight}px`
  }, [live.value, kind, tick])
  React.useEffect(() => {
    const map = handles.current
    map.set(block.id, { element: () => area.current, force: live.force })
    return () => void map.delete(block.id)
  }, [block.id, handles, live.force])
  return (
    <textarea
      ref={area}
      className="lr-area"
      rows={1}
      value={live.value}
      readOnly={!canEdit}
      placeholder={placeholderOf(w, kind)}
      aria-label={placeholderOf(w, kind) ?? kindLabel(w, 'text')}
      spellCheck
      onChange={(event) => {
        const text = event.target.value
        if (kind === 'text') {
          const hit = SHORTCUTS.find(([prefix]) => text.startsWith(prefix) && !live.value.startsWith(prefix))
          if (hit) {
            const rest = text.slice(hit[0].length)
            live.force(rest)
            ops.turnInto(block.id, hit[1], rest)
            return
          }
          if (text === '---') {
            live.force('')
            ops.turnInto(block.id, 'divider', '')
            return
          }
        }
        const command = /^\/[^\s/]{0,20}$/.test(text)
        live.type(text, command)
        ops.slash(block.id, command ? text.slice(1) : null)
      }}
      onBlur={() => {
        live.flush()
        ops.slash(block.id, null)
      }}
      onKeyDown={(event) => {
        if (!canEdit || event.nativeEvent.isComposing) return
        if (ops.menuKey(block.id, event.key)) {
          event.preventDefault()
          return
        }
        const element = event.currentTarget
        const start = element.selectionStart
        const end = element.selectionEnd
        const text = live.value
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          if (text === '' && kind !== 'text') {
            ops.turnInto(block.id, 'text', '')
            return
          }
          const before = text.slice(0, start)
          const after = text.slice(end)
          if (!(before === '' && after !== '')) live.force(before)
          ops.split(block.id, before, after)
        } else if (event.key === 'Backspace' && start === 0 && end === 0) {
          event.preventDefault()
          live.flush()
          if (kind !== 'text') ops.turnInto(block.id, 'text')
          else ops.mergeUp(block.id, text)
        } else if (event.key === 'ArrowUp' && start === 0 && end === 0) {
          if (ops.step(block.id, -1)) event.preventDefault()
        } else if (event.key === 'ArrowDown' && start === text.length && end === text.length) {
          if (ops.step(block.id, 1)) event.preventDefault()
        }
      }}
    />
  )
}

function KindMenu({ items, active, title, onPick, extra }: { items: typeof KINDS; active: number; title?: string; onPick: (kind: Kind) => void; extra?: React.ReactNode }) {
  const { w } = useEnv()
  const basic = items.filter((item) => !item.live)
  const live = items.filter((item) => item.live)
  const row = (item: (typeof KINDS)[number]) => (
    <button
      type="button"
      className="lr-item"
      key={item.kind}
      data-active={items.indexOf(item) === active ? '' : undefined}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onPick(item.kind)}
    >
      <span className="lr-glyph" aria-hidden="true">
        {item.glyph}
      </span>
      <span>
        {kindLabel(w, item.kind)}
        <small>{kindHint(w, item.kind)}</small>
      </span>
    </button>
  )
  return (
    <div className="lr-menu" role="menu">
      {extra}
      {basic.length ? <div className="lr-menu-title">{title ?? w.blocks}</div> : null}
      {basic.map(row)}
      {live.length ? <div className="lr-menu-title">{w.liveParts}</div> : null}
      {live.map(row)}
      {items.length === 0 && !extra ? <div className="lr-menu-title">{w.noMatch}</div> : null}
    </div>
  )
}

function Blocks({ data, canEdit, send }: { data: Launch; canEdit: boolean; send: Send }) {
  const { w } = useEnv()
  const blocks = data.blocks
  const handles = React.useRef(new Map<string, Handle>())
  const rows = React.useRef(new Map<string, HTMLDivElement>())
  const wanted = React.useRef<{ id: string; at: number | 'end' } | null>(null)
  const [menu, setMenu] = React.useState<MenuState | null>(null)
  const [drag, setDrag] = React.useState<{ id: string; to: number } | null>(null)
  const press = React.useRef<{ id: string; y: number; moved: boolean } | null>(null)
  const [tick, setTick] = React.useState(0)
  const blocksRef = React.useRef(blocks)
  blocksRef.current = blocks

  React.useEffect(() => {
    const onResize = () => setTick((n) => n + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  /** Put the caret in a block, now if it is on the page, otherwise once it has been drawn. */
  const place = React.useCallback(() => {
    const want = wanted.current
    if (!want) return
    const element = handles.current.get(want.id)?.element()
    if (!element) return
    wanted.current = null
    element.focus()
    const at = want.at === 'end' ? element.value.length : Math.min(want.at, element.value.length)
    element.setSelectionRange(at, at)
  }, [])
  React.useEffect(place)
  const focus = (id: string, at: number | 'end') => {
    wanted.current = { id, at }
    window.requestAnimationFrame(place)
  }

  React.useEffect(() => {
    if (!menu || menu.mode !== 'grip') return
    const close = (event: MouseEvent) => {
      if (!(event.target as Element).closest?.('.lr-menu, .lr-gbtn')) setMenu(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const typedBefore = (index: number) => {
    for (let i = index - 1; i >= 0; i--) if (isTyped(blocksRef.current[i])) return blocksRef.current[i]
    return null
  }
  const typedAfter = (index: number) => {
    for (let i = index + 1; i < blocksRef.current.length; i++) if (isTyped(blocksRef.current[i])) return blocksRef.current[i]
    return null
  }
  const indexOf = (id: string) => blocksRef.current.findIndex((block) => block.id === id)

  const addAfter = (id: string | null, kind: Kind = 'text') => {
    const fresh = newId('b')
    send((draft) => {
      const at = id ? draft.blocks.findIndex((block) => block.id === id) : draft.blocks.length - 1
      draft.blocks.splice(at + 1, 0, { id: fresh, kind, text: '', done: 'no' })
    })
    focus(fresh, 0)
  }
  const remove = (id: string) => {
    const before = typedBefore(indexOf(id))
    send((draft) => {
      const at = draft.blocks.findIndex((block) => block.id === id)
      if (at >= 0) draft.blocks.splice(at, 1)
    })
    if (before) focus(before.id, 'end')
  }
  const move = (id: string, to: number) => {
    send((draft) => {
      const from = draft.blocks.findIndex((block) => block.id === id)
      if (from < 0 || to === from || to === from + 1) return
      const [row] = draft.blocks.splice(from, 1)
      draft.blocks.splice(to > from ? to - 1 : to, 0, row)
    })
  }
  /** Make a block another kind. A live part or a divider cannot be typed in, so a text block follows it. */
  const become = (id: string, kind: Kind, text?: string) => {
    const typed = TYPED.has(kind)
    const fresh = typed ? null : newId('b')
    send((draft) => {
      const at = draft.blocks.findIndex((block) => block.id === id)
      if (at < 0) return
      const block = draft.blocks[at]
      block.kind = kind
      if (text !== undefined) block.text = text
      if (kind !== 'todo') block.done = 'no'
      if (fresh) {
        block.text = ''
        draft.blocks.splice(at + 1, 0, { id: fresh, kind: 'text', text: '', done: 'no' })
      }
    })
    focus(fresh ?? id, typed ? 'end' : 0)
  }

  const slashItems = (filter: string) => KINDS.filter((item) => kindLabel(w, item.kind).toLowerCase().includes(filter.toLowerCase()))
  const pickSlash = (id: string, kind: Kind) => {
    handles.current.get(id)?.force('')
    setMenu(null)
    become(id, kind, '')
  }

  const ops: BlockOps = {
    setText: (id, text) =>
      send((draft) => {
        const block = draft.blocks.find((item) => item.id === id)
        if (block) block.text = text
      }),
    split: (id, before, after) => {
      const fresh = newId('b')
      const above = before === '' && after !== ''
      send((draft) => {
        const at = draft.blocks.findIndex((block) => block.id === id)
        if (at < 0) return
        const block = draft.blocks[at]
        if (above) {
          draft.blocks.splice(at, 0, { id: fresh, kind: 'text', text: '', done: 'no' })
          return
        }
        block.text = before
        const kind = block.kind === 'todo' || block.kind === 'bullet' ? block.kind : 'text'
        draft.blocks.splice(at + 1, 0, { id: fresh, kind, text: after, done: 'no' })
      })
      if (!above) focus(fresh, 0)
    },
    mergeUp: (id, text) => {
      const at = indexOf(id)
      if (at <= 0) return
      const above = blocksRef.current[at - 1]
      if (isTyped(above)) {
        const joined = (above.text ?? '') + text
        const caret = (above.text ?? '').length
        handles.current.get(above.id)?.force(joined)
        send((draft) => {
          const target = draft.blocks.find((block) => block.id === above.id)
          const from = draft.blocks.findIndex((block) => block.id === id)
          if (!target || from < 0) return
          target.text = joined
          draft.blocks.splice(from, 1)
        })
        focus(above.id, caret)
      } else if (kindOf(above) === 'divider') {
        send((draft) => {
          const gone = draft.blocks.findIndex((block) => block.id === above.id)
          if (gone >= 0) draft.blocks.splice(gone, 1)
        })
      } else if (text === '' && typedAfter(at)) {
        remove(id)
      }
    },
    turnInto: (id, kind, text) => become(id, kind, text),
    step: (id, by) => {
      const at = indexOf(id)
      const next = by < 0 ? typedBefore(at) : typedAfter(at)
      if (!next) return false
      focus(next.id, by < 0 ? 'end' : 0)
      return true
    },
    slash: (id, filter) =>
      setMenu((now) => {
        if (filter === null) return now?.mode === 'slash' && now.id === id ? null : now
        return { id, mode: 'slash', filter, index: now?.id === id && now.mode === 'slash' && now.filter === filter ? now.index : 0 }
      }),
    menuKey: (id, key) => {
      if (!menu || menu.mode !== 'slash' || menu.id !== id) return false
      const items = slashItems(menu.filter)
      if (key === 'Escape') {
        setMenu(null)
        return true
      }
      if (items.length === 0) return false
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        const index = (menu.index + (key === 'ArrowDown' ? 1 : items.length - 1)) % items.length
        setMenu({ ...menu, index })
        return true
      }
      if (key === 'Enter') {
        pickSlash(id, items[Math.min(menu.index, items.length - 1)].kind)
        return true
      }
      return false
    },
  }

  const dropIndex = (y: number) => {
    const list = blocksRef.current
    for (let i = 0; i < list.length; i++) {
      const box = rows.current.get(list[i].id)?.getBoundingClientRect()
      if (box && y < box.top + box.height / 2) return i
    }
    return list.length
  }
  const toggleGrip = (id: string) => setMenu((was) => (was?.id === id && was.mode === 'grip' ? null : { id, mode: 'grip', filter: '', index: -1 }))

  const last = blocks[blocks.length - 1]
  return (
    <div>
      {blocks.map((block, index) => {
        const kind = kindOf(block)
        const typed = isTyped(block)
        const open = menu?.id === block.id
        const drop = drag && drag.id !== block.id ? (drag.to === index ? 'before' : drag.to === blocks.length && index === blocks.length - 1 ? 'after' : undefined) : undefined
        const actions: [string, boolean, () => void][] = [
          [w.moveUp, index > 0, () => move(block.id, index - 1)],
          [w.moveDown, index < blocks.length - 1, () => move(block.id, index + 2)],
          [w.del, true, () => remove(block.id)],
        ]
        return (
          <div
            className="lr-block"
            key={block.id}
            ref={(element) => {
              if (element) rows.current.set(block.id, element)
              else rows.current.delete(block.id)
            }}
            data-kind={kind}
            data-done={kind === 'todo' ? (block.done ?? 'no') : undefined}
            data-open={open ? '' : undefined}
            data-drop={drop}
            data-dragging={drag?.id === block.id ? '' : undefined}
            data-kunobi-node={typed ? `block-${block.id}` : undefined}
            aria-label={typed ? (block.text || placeholderOf(w, kind) || kindLabel(w, kind)).slice(0, 80) : undefined}
          >
            {canEdit ? (
              <div className="lr-gutter">
                <button type="button" className="lr-gbtn" aria-label={w.addBelow} title={w.addBelow} onClick={() => addAfter(block.id)}>
                  +
                </button>
                <button
                  type="button"
                  className="lr-gbtn lr-grip"
                  aria-label={w.grip}
                  title={w.grip}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    capture(event)
                    press.current = { id: block.id, y: event.clientY, moved: false }
                  }}
                  onPointerMove={(event) => {
                    const now = press.current
                    if (!now) return
                    if (!now.moved && Math.abs(event.clientY - now.y) < 5) return
                    now.moved = true
                    setDrag({ id: now.id, to: dropIndex(event.clientY) })
                  }}
                  onPointerUp={(event) => {
                    const now = press.current
                    press.current = null
                    setDrag(null)
                    if (!now) return
                    if (now.moved) move(now.id, dropIndex(event.clientY))
                    else toggleGrip(now.id)
                  }}
                  onPointerCancel={() => {
                    press.current = null
                    setDrag(null)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      toggleGrip(block.id)
                    }
                  }}
                >
                  ⋮⋮
                </button>
              </div>
            ) : null}
            {kind === 'todo' ? (
              <span className="lr-mark">
                <button
                  type="button"
                  role="checkbox"
                  className="lr-check"
                  aria-checked={block.done === 'yes'}
                  aria-label={w.doneBox}
                  disabled={!canEdit}
                  onClick={() =>
                    send((draft) => {
                      const row = draft.blocks.find((item) => item.id === block.id)
                      if (row) row.done = row.done === 'yes' ? 'no' : 'yes'
                    })
                  }
                >
                  ✓
                </button>
              </span>
            ) : null}
            {kind === 'bullet' ? (
              <span className="lr-mark" aria-hidden="true">
                •
              </span>
            ) : null}
            {kind === 'callout' ? (
              <span className="lr-mark" aria-hidden="true">
                💡
              </span>
            ) : null}
            {typed ? <TextBlock block={block} canEdit={canEdit} ops={ops} handles={handles} tick={tick} /> : null}
            {kind === 'divider' ? <div className="lr-rule" role="separator" /> : null}
            {kind === 'checklist' ? <Checklist data={data} canEdit={canEdit} send={send} /> : null}
            {kind === 'decide' ? <Decide decisions={data.decisions} canEdit={canEdit} send={send} /> : null}
            {kind === 'decisions' ? <Decisions data={data} /> : null}
            {kind === 'pages' ? <Pages /> : null}
            {open && menu.mode === 'slash' ? <KindMenu items={slashItems(menu.filter)} active={menu.index} onPick={(next) => pickSlash(block.id, next)} /> : null}
            {open && menu.mode === 'grip' ? (
              <KindMenu
                items={typed ? KINDS.filter((item) => !item.live && item.kind !== 'divider' && item.kind !== kind) : []}
                active={-1}
                title={w.turnInto}
                onPick={(next) => {
                  setMenu(null)
                  become(block.id, next)
                }}
                extra={actions.map(([label, enabled, run]) =>
                  enabled ? (
                    <button
                      type="button"
                      className="lr-item"
                      key={label}
                      onClick={() => {
                        setMenu(null)
                        run()
                      }}
                    >
                      {label}
                    </button>
                  ) : null
                )}
              />
            ) : null}
          </div>
        )
      })}
      {canEdit ? (
        <div
          className="lr-tail"
          onClick={() => {
            if (last && kindOf(last) === 'text' && !(last.text ?? '')) focus(last.id, 0)
            else addAfter(last?.id ?? null)
          }}
        >
          {blocks.length === 0 ? <div className="lr-empty">{w.start}</div> : null}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- The top of the page ---------- */

function Faces() {
  const { w } = useEnv()
  const room = useSession(ROOM)
  if (room.status === 'opening') return <span className="lr-muted">{w.connecting}</span>
  const listed = room.status === 'open' || room.status === 'paused' ? (room.participants ?? []) : []
  const people = listed.filter((p: { role?: string }) => p.role !== 'reader')
  const watching = listed.length - people.length
  const faces = people.length ? people : [{ id: 'self', kind: 'person', self: true, hue: 205 }]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span className="lr-faces">
        {faces.map((p: { id: string; kind: string; name?: string; self?: boolean; hue: number }) => {
          const label: string = p.self ? w.you : (p.name ?? (p.kind === 'visitor' ? w.guest : w.someone))
          return (
            <span className="lr-face" key={`${p.kind}:${p.id}`} style={{ background: `hsl(${p.hue} 70% 42%)` }} title={label} aria-label={label}>
              {label.slice(0, 1).toUpperCase()}
            </span>
          )
        })}
      </span>
      <span className="lr-muted">
        {faces.length === 1 ? w.onlyYou : w.here({ count: faces.length })}
        {watching > 0 ? ` · ${w.watching({ count: watching })}` : ''}
      </span>
    </span>
  )
}

function Title({ data, canEdit, send }: { data: Launch; canEdit: boolean; send: Send }) {
  const { w } = useEnv()
  const live = useLiveText(data.title ?? '', (text) => send((draft) => void (draft.title = text)))
  const area = React.useRef<HTMLTextAreaElement | null>(null)
  React.useLayoutEffect(() => {
    const element = area.current
    if (!element) return
    element.style.height = '0px'
    element.style.height = `${element.scrollHeight}px`
  }, [live.value])
  return (
    <textarea
      ref={area}
      className="lr-title"
      rows={1}
      value={live.value}
      readOnly={!canEdit}
      placeholder={w.untitled}
      aria-label={w.pageTitle}
      onChange={(event) => live.type(event.target.value.replace(/\n/g, ' '))}
      onBlur={live.flush}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    />
  )
}

function Properties({ data }: { data: Launch | null }) {
  const { room, w, locale } = useEnv()
  const me = useMe()
  const days = Math.max(0, Math.round((toDate(room.launch).getTime() - toDate(room.today).getTime()) / DAY))
  const total = data?.checklist.length ?? 0
  const done = data?.checklist.filter((task) => task.status === 'done').length ?? 0
  const open = room.clashes.filter((clash) => !data?.decisions.some((decision) => decision.clash === clash.id)).length
  return (
    <dl className="lr-props">
      <dt>{w.props.launch}</dt>
      <dd>
        {toDate(room.launch).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}
        <span className="lr-muted">{w.daysToGo({ count: days })}</span>
      </dd>
      <dt>{w.props.owners}</dt>
      <dd>
        {room.people.map((person) => (
          <span className="lr-tag" key={person.id} style={{ background: tint(person.color) }}>
            <span className="lr-dot" style={{ background: person.color }} />
            {person.name}
            <span className="lr-muted">{w.withAi({ role: person.role, ai: person.ai })}</span>
          </span>
        ))}
      </dd>
      {data ? (
        <>
          <dt>{w.props.checklist}</dt>
          <dd>
            <span className="lr-bar" aria-hidden="true">
              <span style={{ width: total ? `${(100 * done) / total}%` : '0%' }} />
            </span>
            {w.doneOf({ done, total })}
          </dd>
        </>
      ) : null}
      <dt>{w.props.decide}</dt>
      <dd>{open === 0 ? w.nothingLeft : w.openCount({ count: open })}</dd>
      {data ? (
        <>
          <dt>{w.props.tryAs}</dt>
          <dd>
            <span className="lr-seg" role="group" aria-label={w.props.tryAs}>
              {room.people.map((person) => (
                <button key={person.id} type="button" aria-pressed={me?.id === person.id} onClick={() => setActingAs(person.id)}>
                  {person.name}
                </button>
              ))}
            </span>
            <span className="lr-small lr-muted">{w.tryNote}</span>
          </dd>
        </>
      ) : null}
    </dl>
  )
}

const nothing: Send = () => undefined

/**
 * The whole page. `room` is data/room.json and `words` the page's WORDS, both in the reader's language; `show`
 * does the same for the store's data (index.mdx passes the translation helper's `data`).
 */
export function Room({ room, words, locale, show }: { room: RoomData; words: Words; locale: string; show: (name: string, data: Launch) => Launch }) {
  const env = React.useMemo<Env>(() => ({ room, w: words, locale }), [room, words, locale])
  const shown = React.useCallback((data: Launch) => show('page', data), [show])
  const { data, canEdit, saved, away } = useLaunch(shown)
  const { send, problem } = useSend()
  const w = words
  return (
    <EnvContext.Provider value={env}>
      <div className="lr">
        <style>{CSS}</style>
        <div className="lr-top">
          <span className="lr-crumb">
            {room.company} / <b>{w.crumb}</b>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
            <Faces />
            {data ? <span className="lr-muted">{saved ? w.saved : w.saving}</span> : null}
          </span>
        </div>
        <div className="lr-icon" aria-hidden="true">
          {room.icon}
        </div>
        {data ? (
          <>
            <Title data={data} canEdit={canEdit} send={send} />
            <Properties data={data} />
            {problem ? <div className="lr-problem">{w.notSaved({ problem })}</div> : null}
            <Blocks data={data} canEdit={canEdit} send={send} />
          </>
        ) : (
          <>
            <h1 className="lr-title">{room.title}</h1>
            <Properties data={null} />
            <p className="lr-note">{away ? w.unavailable : w.loading}</p>
            <div className="lr-h">{w.props.decide}</div>
            <Decide decisions={[]} canEdit={false} send={nothing} />
            <div className="lr-h">{w.pagesHead}</div>
            <Pages />
          </>
        )}
      </div>
    </EnvContext.Provider>
  )
}
