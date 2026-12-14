import * as React from 'react'
import { teamClass } from './art'
import type { Pick } from './party'

/*
 * What makes the page feel live: it compares the store's rows between updates and turns what
 * changed into short news ("Martín just got a ticket"). Nothing here is timed or made up: an event
 * exists only because another guest's row arrived or changed while the page was open. The first
 * load is the baseline, so opening the page never shows old replies as news, and the reader's own
 * row is left out.
 */

type W = Record<string, any>

export type LiveKind = 'joined' | 'maybe' | 'call'
export interface LiveEvent { key: string; id: string; first: string; kind: LiveKind; at: number }

const sig = (r: Pick) => `${r.rsvp}|${r.team}|${r.home}|${r.away}|${r.scorer}`

/** The news since the page opened (newest first) and the rows that changed in the last seconds. */
export function useLiveFeed(rows: Pick[], ready: boolean, me?: string) {
  const prev = React.useRef<Map<string, string> | null>(null)
  const [events, setEvents] = React.useState<LiveEvent[]>([])
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(new Set())
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  React.useEffect(() => {
    if (!ready) return
    const next = new Map(rows.map((r) => [r.id, sig(r)]))
    const before = prev.current
    prev.current = next
    if (!before) return
    const now = Date.now()
    const found: LiveEvent[] = []
    for (const r of rows) {
      if (r.id === me) continue
      const old = before.get(r.id)
      if (old === next.get(r.id)) continue
      const oldRsvp = old?.split('|')[0]
      let kind: LiveKind | null = null
      if (r.rsvp === 'yes' && oldRsvp !== 'yes') kind = 'joined'
      else if (r.rsvp === 'maybe' && oldRsvp !== 'maybe') kind = 'maybe'
      else if (old && r.rsvp !== 'no') kind = 'call'
      if (kind) found.push({ key: `${r.id}:${now}`, id: r.id, first: r.first, kind, at: now })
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

export const eventText = (w: W, e: LiveEvent) => (e.kind === 'joined' ? w.liveJoined : e.kind === 'maybe' ? w.liveMaybe : w.liveCall)({ name: e.first })

/** A pulsing dot and the word "Live", where the page shows shared data. */
export const LiveDot = ({ label, className = '' }: { label: string; className?: string }) => (
  <span className={`wp-live ${className}`}><i aria-hidden="true" />{label}</span>
)

/** The newest event as a toast for a few seconds after it happens. */
export function LiveToast({ event, w, className = '' }: { event?: LiveEvent; w: W; className?: string }) {
  const [shown, setShown] = React.useState<LiveEvent | undefined>()
  React.useEffect(() => {
    if (!event) return
    setShown(event)
    const id = setTimeout(() => setShown(undefined), 5000)
    return () => clearTimeout(id)
  }, [event?.key])
  return (
    <div className={`wp-toast-slot ${className}`} role="status" aria-live="polite">
      {shown && (
        <p key={shown.key} className={`wp-toast ${teamClass('neutral')}`}>
          <i aria-hidden="true" />
          <span>{eventText(w, shown)}</span>
          <small>{w.justNow}</small>
        </p>
      )}
    </div>
  )
}

/** Initials of the first guests coming, overlapping, each in their club's colour. */
export function Avatars({ rows, max = 5, more }: { rows: Pick[]; max?: number; more?: (n: number) => string }) {
  const shown = rows.slice(0, max)
  const rest = rows.length - shown.length
  return (
    <span className="wp-avatars" aria-hidden="true">
      {shown.map((r) => <i key={r.id} className={teamClass(r.team)}>{r.first.slice(0, 1).toUpperCase()}</i>)}
      {rest > 0 && <i className="is-more">{more ? more(rest) : `+${rest}`}</i>}
    </span>
  )
}

export const LIVE_CSS = `
.wp-live { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; letter-spacing: .02em; }
.wp-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--wp-live); box-shadow: 0 0 0 3px color-mix(in oklab, var(--wp-live) 25%, transparent); }
.wp-live i::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: var(--wp-live); animation: wp-ping 1.8s cubic-bezier(0,0,.2,1) infinite; opacity: 0; }
.wp-toast-slot { position: fixed; left: 50%; top: 12px; z-index: 60; width: min(92vw, 420px); transform: translateX(-50%); display: grid; justify-items: center; pointer-events: none; }
.wp-toast { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 16px 10px 12px; border-radius: 999px; background: var(--wp-paper); color: var(--wp-ink); font: 600 15px/1.25 var(--wp-body); box-shadow: 0 14px 30px -12px var(--wp-shadow), inset 0 0 0 1.5px var(--wp-led); animation: wp-toast-in .5s var(--wp-ease); }
.wp-toast i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--wp-live); }
.wp-toast small { flex: none; font-size: 12px; font-weight: 600; opacity: .6; }
.wp-avatars { display: inline-flex; }
.wp-avatars i { display: grid; place-items: center; width: 32px; height: 32px; margin-left: -6px; border-radius: 50%; background: var(--wp-team); color: var(--wp-ink); font: 800 16px/1 var(--wp-display); font-style: normal; box-shadow: 0 0 0 2.5px var(--wp-night); }
.wp-avatars i:first-child { margin-left: 0; }
.wp-avatars i.is-more { background: var(--wp-night-3); color: var(--wp-text); font: 700 12px/1 var(--wp-body); }
@keyframes wp-ping { 0% { transform: scale(1); opacity: .8; } 80%, 100% { transform: scale(2.6); opacity: 0; } }
@keyframes wp-toast-in { from { transform: translateY(-140%); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .wp-live i::after, .wp-toast { animation: none; } }
`
