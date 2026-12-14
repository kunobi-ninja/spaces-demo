import * as React from 'react'
import type { Guest } from './party'

/*
 * What makes the page feel live: it compares the store's rows between updates and turns what
 * changed into short news ("Julián just voted"). Nothing here is timed or made up: an event exists
 * only because another classmate's row arrived or changed while the page was open. The first load
 * is the baseline, so opening the page never shows old replies as news, and the reader's own row
 * is left out.
 */

type W = Record<string, any>

export type LiveKind = 'voted' | 'revoted' | 'in' | 'maybe'
export interface LiveEvent { key: string; id: string; first: string; kind: LiveKind; at: number }

const voteSig = (g: Guest) => Object.entries(g.votes).sort().map(([k, v]) => `${k}${v}`).join(',')

/** The news since the page opened (newest first) and the rows that changed in the last seconds. */
export function useLiveFeed(rows: Guest[], ready: boolean, me?: string) {
  const prev = React.useRef<Map<string, { votes: string; rsvp: string }> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(new Set())
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  React.useEffect(() => {
    if (!ready) return
    const next = new Map(rows.map((g) => [g.id, { votes: voteSig(g), rsvp: g.rsvp ?? '' }]))
    const before = prev.current
    prev.current = next
    if (!before) return
    const now = Date.now()
    const found: LiveEvent[] = []
    for (const g of rows) {
      if (g.id === me) continue
      const old = before.get(g.id)
      const cur = next.get(g.id)!
      let kind: LiveKind | null = null
      if (cur.rsvp === 'yes' && old?.rsvp !== 'yes') kind = 'in'
      else if (cur.rsvp === 'maybe' && old?.rsvp !== 'maybe') kind = 'maybe'
      else if (cur.votes && !old?.votes) kind = 'voted'
      else if (cur.votes && old && cur.votes !== old.votes) kind = 'revoted'
      if (kind) found.push({ key: `${g.id}:${now}`, id: g.id, first: g.first, kind, at: now })
    }
    if (!found.length) return
    setEvents((list) => [...found, ...list].slice(0, 8))
    const ids = found.map((e) => e.id)
    setFresh((s) => new Set([...s, ...ids]))
    timers.current.push(
      setTimeout(() => setFresh((s) => {
        const n = new Set(s)
        ids.forEach((id) => n.delete(id))
        return n
      }), 6000)
    )
  }, [rows, ready, me])

  return { events, fresh, latest: events[0] }
}

/** "just now", "3 min ago": how long ago an event happened, ticking every 30 s. */
export function useAgo(w: W) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  return (at: number) => {
    const min = Math.floor((now - at) / 60000)
    return min < 1 ? w.justNow : w.minAgo({ count: min })
  }
}

const TEXT: Record<LiveKind, string> = { voted: 'liveVoted', revoted: 'liveRevoted', in: 'liveIn', maybe: 'liveMaybe' }
export const eventText = (w: W, e: LiveEvent) => w[TEXT[e.kind]]({ name: e.first })

/** A pulsing dot and the word "Live", where the page shows shared data. */
export const LiveDot = ({ label, className = '' }: { label: string; className?: string }) => (
  <span className={`rb-live ${className}`}><i aria-hidden="true" />{label}</span>
)

/** The newest event as a toast for a few seconds after it happens. */
export function LiveToast({ event, w }: { event?: LiveEvent; w: W }) {
  const [shown, setShown] = React.useState<LiveEvent | undefined>()
  React.useEffect(() => {
    if (!event) return
    setShown(event)
    const id = setTimeout(() => setShown(undefined), 5000)
    return () => clearTimeout(id)
  }, [event?.key])
  return (
    <div className="rb-toast-slot" role="status" aria-live="polite">
      {shown && (
        <p key={shown.key} className="rb-toast">
          <i aria-hidden="true" />
          <span>{eventText(w, shown)}</span>
          <small>{w.justNow}</small>
        </p>
      )}
    </div>
  )
}

/** Initials of the first classmates, overlapping, like seats filling in. */
export function Avatars({ rows, max = 5 }: { rows: Guest[]; max?: number }) {
  const shown = rows.slice(0, max)
  const rest = rows.length - shown.length
  return (
    <span className="rb-avatars" aria-hidden="true">
      {shown.map((g, i) => <i key={g.id} className={`t${i % 3}`}>{g.first.slice(0, 1).toUpperCase()}</i>)}
      {rest > 0 && <i className="is-more">+{rest}</i>}
    </span>
  )
}

/** The live pieces' look. The palette is the invitation's own (`--rb-*`), set in art.tsx. */
export const LIVE_CSS = `
.rb-live { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; letter-spacing: .02em; }
.rb-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--rb-live); box-shadow: 0 0 0 3px color-mix(in oklab, var(--rb-live) 25%, transparent); }
.rb-live i::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: var(--rb-live); animation: rb-ping 1.8s cubic-bezier(0,0,.2,1) infinite; opacity: 0; }
.rb-toast-slot { position: fixed; left: 50%; top: 12px; z-index: 60; width: min(92vw, 420px); transform: translateX(-50%); display: grid; justify-items: center; pointer-events: none; }
.rb-toast { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 16px 10px 12px; border-radius: 999px; background: var(--rb-paper); color: var(--rb-ink); font: 600 15px/1.25 var(--rb-text); box-shadow: 0 14px 30px -12px var(--rb-shadow), inset 0 0 0 1.5px var(--rb-orange); animation: rb-toast-in .5s var(--rb-ease); }
.rb-toast i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--rb-live); }
.rb-toast small { flex: none; font-size: 12px; font-weight: 600; opacity: .6; }
.rb-avatars { display: inline-flex; }
.rb-avatars i { display: grid; place-items: center; width: 32px; height: 32px; margin-left: -7px; border-radius: 50%; color: var(--rb-paper); font: 700 16px/1 var(--rb-display); font-style: normal; box-shadow: 0 0 0 2.5px var(--rb-night); }
.rb-avatars i:first-child { margin-left: 0; }
.rb-avatars i.t0 { background: var(--rb-orange); }
.rb-avatars i.t1 { background: var(--rb-sky); }
.rb-avatars i.t2 { background: var(--rb-flap-amber); color: var(--rb-night); }
.rb-avatars i.is-more { background: var(--rb-flap); color: var(--rb-flap-ink); font: 700 12px/1 var(--rb-text); }
@keyframes rb-ping { 0% { transform: scale(1); opacity: .8; } 80%, 100% { transform: scale(2.6); opacity: 0; } }
@keyframes rb-toast-in { from { transform: translateY(-140%); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .rb-live i::after, .rb-toast { animation: none; } }
`
