/**
 * A page people write in together. The page is one list of blocks kept in a LiveStore (`title` and `blocks`):
 * text, headings, to-dos, and the page's own live parts, which are blocks too. Everyone who has the page open edits
 * the same blocks; who is here comes from the page's room. Text is kept per block: two people can type in different
 * blocks at once, and in the same block the last one to stop typing wins.
 *
 * A demo passes `DocPage` its store, its room, its words (the page's `WORDS`, in the reader's language), its live
 * parts and the rows of properties under the title. Used by launch-room, this-week, study-group and quarter-goals.
 */
import * as React from 'react'
import { useStore, useStoreStatus, useSession, edit } from 'kunobi'

export const DAY = 86_400_000
type Kind = string
export interface Block {
  id: string
  kind: Kind | null
  text: string | null
  done: 'no' | 'yes' | null
}
/** What the page's store holds: the title, the blocks, and whatever the page's live parts keep. */
export interface Doc {
  title: string | null
  blocks: Block[]
  [field: string]: any
}
export type Send<D = any> = (change: (draft: D) => void) => void
/** What a live part and the properties are drawn with. */
export interface PartContext<D = any> {
  data: D
  canEdit: boolean
  send: Send<D>
}
/** A live part of a page: a block kind of its own, offered in the block menu. Its name and hint are `words.kinds[kind]`. */
export interface Part {
  kind: string
  glyph: string
  render: (context: PartContext) => React.ReactNode
}
interface KindItem {
  kind: Kind
  glyph: string
  live?: boolean
}
export type Words = Record<string, any>
interface Env {
  w: Words
  locale: string
  store: string
  room: string
  parts: Part[]
  kinds: KindItem[]
}
const EnvContext = React.createContext<Env | null>(null)
/** The page's words and the reader's locale, for a live part. */
export const usePage = () => React.useContext(EnvContext) as Env

/** A colour as a light background. */
export const tint = (color: string, share = 15) => `color-mix(in srgb, ${color} ${share}%, transparent)`

/** What a block can be typed as. A page's live parts are added after these. */
const BASE_KINDS: KindItem[] = [
  { kind: 'text', glyph: 'Aa' },
  { kind: 'h1', glyph: 'H1' },
  { kind: 'h2', glyph: 'H2' },
  { kind: 'todo', glyph: '☐' },
  { kind: 'bullet', glyph: '•' },
  { kind: 'quote', glyph: '❝' },
  { kind: 'callout', glyph: '💡' },
  { kind: 'divider', glyph: '—' },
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

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
export const toDate = (iso: string) => new Date(`${iso}T12:00:00`)

export function shortDate(iso: string | null, locale: string): string {
  if (!iso) return ''
  const date = toDate(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** Keep getting the pointer's moves while it is held, where the pointer can be held. */
export function capture(event: React.PointerEvent<HTMLElement>) {
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    /* A pointer that is already gone: the press still counts as a click. */
  }
}

/** The store's data as the reader sees it (`show` puts untouched starting text in their language), and its state. */
function useDoc(store: string, show?: (data: Doc) => Doc) {
  const status = useStoreStatus(store)
  const live = useStore(store) as Doc | undefined
  const state = status?.status
  const has = Boolean(live && (state === 'open' || state === 'paused' || state === 'revoked'))
  const data = React.useMemo<Doc | null>(() => {
    if (!has || !live) return null
    const shown = show ? show(live) : live
    return { ...shown, title: shown.title ?? '', blocks: shown.blocks ?? [] }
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
function useSend(store: string) {
  const [problem, setProblem] = React.useState<string | null>(null)
  const send = React.useCallback<Send>((change) => {
    setProblem(null)
    Promise.resolve(edit(store, (draft: Doc) => void change(draft)))
      .then((answer: { status?: string; reason?: string } | undefined) => {
        const status = answer?.status
        if (status && status !== 'applied' && status !== 'unchanged') setProblem(answer?.reason || status)
      })
      .catch((error: unknown) => setProblem(String((error as Error)?.message ?? error)))
  }, [store])
  return { send, problem }
}

/**
 * A text someone types in, kept in the store. The box shows what is typed at once and sends it shortly after the
 * last key. What comes back from the store replaces the box only when it is someone else's change: the page's own
 * edits come back too, sometimes after more was typed, and must not undo that.
 */
export function useLiveText(remote: string, commit: (text: string) => void) {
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

.lr-tabs { display: flex; gap: 16px; }
.lr-tabs button { border: 0; background: transparent; padding: 6px 1px; font-size: 14px; cursor: pointer; color: hsl(var(--muted-foreground)); border-bottom: 2px solid transparent; margin-bottom: -1px; }
.lr-tabs button[aria-pressed='true'] { color: hsl(var(--foreground)); border-bottom-color: hsl(var(--foreground)); font-weight: 500; }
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
.lr-x:focus-visible, .lr-row:hover .lr-x, .lr-card2:hover .lr-x { opacity: 1; }
.lr-x:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.lr-new { border: 0; background: transparent; color: hsl(var(--muted-foreground)); cursor: pointer; padding: 6px 8px; font-size: 14px; border-radius: 4px; text-align: left; width: 100%; }
.lr-new:hover { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.lr-problem { color: #c0392b; font-size: 13px; padding: 8px 0; }
.lr-num { text-align: right; font-variant-numeric: tabular-nums; padding: 1px 4px; border-radius: 4px; background: hsl(var(--muted) / 0.6); }
.lr-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.lr-grow { flex: 1; min-width: 0; }
.lr-card2 { border: 1px solid hsl(var(--border)); border-radius: 6px; padding: 10px 12px; }
.lr-mini { border: 0; background: transparent; color: hsl(var(--muted-foreground)); cursor: pointer; padding: 0 5px; border-radius: 4px; font-size: 13px; }
.lr-mini:hover:not(:disabled) { background: hsl(var(--muted)); color: hsl(var(--foreground)); }
@media (max-width: 620px) {
  .lr { padding-left: 30px; }
  .lr-title { font-size: 30px; }
}
`

/* ---------- Cells a live part is built from ---------- */

export function CellText({ value, placeholder, done, canEdit, autoFocus, onCommit }: { value: string; placeholder: string; done?: boolean; canEdit: boolean; autoFocus?: boolean; onCommit: (text: string) => void }) {
  const live = useLiveText(value, onCommit)
  return (
    <input
      type="text"
      className="lr-cell"
      data-done={done ? 'yes' : undefined}
      value={live.value}
      title={live.value || undefined}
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
  const { w } = usePage()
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

function KindMenu({ items, active, title, onPick, extra }: { items: KindItem[]; active: number; title?: string; onPick: (kind: Kind) => void; extra?: React.ReactNode }) {
  const { w } = usePage()
  const basic = items.filter((item) => !item.live)
  const live = items.filter((item) => item.live)
  const row = (item: KindItem) => (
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

function Blocks({ data, canEdit, send }: { data: Doc; canEdit: boolean; send: Send<Doc> }) {
  const { w, kinds: KINDS, parts } = usePage()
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
        const part = parts.find((item) => item.kind === kind)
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
            {part ? <div className="lr-embed">{part.render({ data, canEdit, send })}</div> : null}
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
  const { w, room: roomName } = usePage()
  const room = useSession(roomName)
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

function Title({ data, canEdit, send }: { data: Doc; canEdit: boolean; send: Send<Doc> }) {
  const { w } = usePage()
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

/* ---------- More cells for live parts ---------- */

/** A whole number someone types in. */
export function NumberCell({ value, label, canEdit, onCommit, width = 56 }: { value: number | null; label: string; canEdit: boolean; onCommit: (value: number) => void; width?: number }) {
  const live = useLiveText(String(value ?? 0), (text) => {
    const next = Number.parseInt(text, 10)
    if (Number.isFinite(next)) onCommit(next)
  })
  return (
    <input
      type="text"
      inputMode="numeric"
      className="lr-cell lr-num"
      style={{ width }}
      value={live.value}
      aria-label={label}
      readOnly={!canEdit}
      onChange={(event) => live.type(event.target.value.replace(/[^0-9-]/g, ''))}
      onBlur={live.flush}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
    />
  )
}

/** One choice out of a few, shown as a coloured tag. `empty` is what to call no choice, when that is allowed. */
export function Pick({ value, options, empty, label, canEdit, onChange }: { value: string | null; options: { id: string; name: string; color?: string }[]; empty?: string; label: string; canEdit: boolean; onChange: (value: string | null) => void }) {
  const chosen = options.find((option) => option.id === value)
  return (
    <select
      className="lr-pick"
      style={{ background: chosen?.color ? tint(chosen.color, 20) : 'hsl(var(--muted))' }}
      value={chosen?.id ?? ''}
      disabled={!canEdit}
      aria-label={label}
      onChange={(event) => onChange(event.target.value || null)}
    >
      {empty !== undefined || !chosen ? <option value="">{empty ?? ''}</option> : null}
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  )
}

/** A box to tick. */
export function Check({ done, label, canEdit, onToggle }: { done: boolean; label: string; canEdit: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" className="lr-check" aria-checked={done} aria-label={label} disabled={!canEdit} onClick={onToggle}>
      ✓
    </button>
  )
}

/** A bar filled to `share` (0 to 1), with an optional mark at `mark`. */
export function Bar({ share, mark, color = '#22a06b', width = 120 }: { share: number; mark?: number; color?: string; width?: number | string }) {
  const clamp = (value: number) => Math.max(0, Math.min(1, value))
  return (
    <span className="lr-bar" style={{ width, position: 'relative', overflow: 'visible' }} aria-hidden="true">
      <span style={{ width: `${clamp(share) * 100}%`, background: color, borderRadius: 3 }} />
      {mark !== undefined ? <i style={{ position: 'absolute', left: `${clamp(mark) * 100}%`, top: -3, bottom: -3, width: 2, background: 'hsl(var(--foreground))', borderRadius: 1 }} /> : null}
    </span>
  )
}

/* ---------- The page ---------- */

export interface DocPageProps {
  /** The LiveStore holding `title`, `blocks` and the live parts' data. */
  store: string
  /** The room that says who is here. */
  room: string
  /** Where the page sits: `Flat 3B` in `Flat 3B / This week`. The page's own name there is `words.crumb`. */
  home: string
  icon: string
  /** The title to show while the store is not open. */
  title: string
  /** The page's `WORDS`, in the reader's language. */
  words: Words
  locale: string
  parts?: Part[]
  /** The rows under the title: a label and what to show for it. `data` is null while the store is not open. */
  properties?: (context: PartContext<any | null>) => [string, React.ReactNode][]
  /** Shows the store's data to the reader (the translation helper's `data`). Keep it the same function between draws. */
  show?: (data: any) => any
  /** What to show under the note when the store cannot be opened. */
  closed?: React.ReactNode
}

const nothing: Send = () => undefined
const NO_PARTS: Part[] = []

export function DocPage({ store, room, home, icon, title, words, locale, parts = NO_PARTS, properties, show, closed }: DocPageProps) {
  const env = React.useMemo<Env>(
    () => ({ w: words, locale, store, room, parts, kinds: [...BASE_KINDS, ...parts.map((part) => ({ kind: part.kind, glyph: part.glyph, live: true }))] }),
    [words, locale, store, room, parts]
  )
  const { data, canEdit, saved, away } = useDoc(store, show)
  const { send, problem } = useSend(store)
  const w = words
  const rows = properties ? properties(data ? { data, canEdit, send } : { data: null, canEdit: false, send: nothing }) : []
  const props = rows.length ? (
    <dl className="lr-props">
      {rows.map(([label, value]) => (
        <React.Fragment key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  ) : (
    <div style={{ height: 18 }} />
  )
  return (
    <EnvContext.Provider value={env}>
      <div className="lr">
        <style>{CSS}</style>
        <div className="lr-top">
          <span className="lr-crumb">
            {home} / <b>{w.crumb}</b>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
            <Faces />
            {data ? <span className="lr-muted">{saved ? w.saved : w.saving}</span> : null}
          </span>
        </div>
        <div className="lr-icon" aria-hidden="true">
          {icon}
        </div>
        {data ? (
          <>
            <Title data={data} canEdit={canEdit} send={send} />
            {props}
            {problem ? <div className="lr-problem">{w.notSaved({ problem })}</div> : null}
            <Blocks data={data} canEdit={canEdit} send={send} />
          </>
        ) : (
          <>
            <h1 className="lr-title">{title}</h1>
            {props}
            <p className="lr-note">{away ? w.unavailable : w.loading}</p>
            {closed}
          </>
        )}
      </div>
    </EnvContext.Provider>
  )
}
