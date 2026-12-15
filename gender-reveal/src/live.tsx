import * as React from 'react'
import type { LiveEvent, Party } from './party'

/*
 * The live layer both views share, printed in the riso inks: a pulsing "Live" dot where shared
 * votes show, stacked initials of the voters in their team colour, short notes when other guests
 * vote while the page is open (from useLiveFeed, which compares the store's updates), and the
 * closing "made with Kunobi" card guests see.
 */

type W = Record<string, any>

export function LiveDot({ label }: { label: string }) {
  return <span className="gr-live"><i aria-hidden="true" />{label}</span>
}

export function Faces({ people, extra = 0 }: { people: { id: string; first: string; team: string }[]; extra?: number }) {
  return (
    <span className="gr-faces" aria-hidden="true">
      {people.map((p) => <i key={p.id} className={p.team ? `is-${p.team}` : ''}>{p.first.slice(0, 1).toUpperCase()}</i>)}
      {extra > 0 && <i className="is-more">+{extra}</i>}
    </span>
  )
}

export function LiveToasts({ events, party, w }: { events: LiveEvent[]; party: Party; w: W }) {
  return (
    <div className="gr-toasts" role="status" aria-live="polite">
      {events.map((e) => {
        const team = e.team ? party.teams[e.team] : null
        const text = e.kind === 'switched' ? w.liveSwitched : w.liveJoined
        return (
          <p key={e.key} className={`gr-toast ${e.team ? `is-${e.team}` : ''}`}>
            <span className="gr-toast-emoji" aria-hidden="true">{team?.emoji ?? '?'}</span>
            <span><b>{text({ name: e.first, label: team?.label ?? '' })}</b> <small>{w.justNow}</small></span>
          </p>
        )
      })}
    </div>
  )
}

export function MadeWith({ w }: { w: W }) {
  return (
    <aside className="gr-made">
      <p>{w.madeWith}</p>
      <a href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

export const LIVE_CSS = `
.gr-live { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px; border-radius: 999px; background: var(--gr-ink); color: var(--gr-stock); font: 700 12px/1.4 var(--gr-text); letter-spacing: .02em; vertical-align: middle; }
.gr-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--gr-sun); }
.gr-live i::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: var(--gr-sun); animation: gr-ping 2s cubic-bezier(.2, .8, .2, 1) infinite; }
@keyframes gr-ping { 0% { transform: scale(1); opacity: .8 } 80%, 100% { transform: scale(2.8); opacity: 0 } }
.gr-faces { display: inline-flex; flex-direction: row-reverse; justify-content: flex-end; }
.gr-faces i { display: grid; place-items: center; width: 30px; height: 30px; margin-left: -8px; border-radius: 50%; border: 2px solid var(--gr-stock); background: var(--gr-sun); color: var(--gr-ink); font: 700 13px var(--gr-text); font-style: normal; }
.gr-faces i:last-child { margin-left: 0; }
.gr-faces i.is-a { background: var(--team-a); color: var(--gr-white); }
.gr-faces i.is-b { background: var(--team-b); color: var(--gr-white); }
.gr-faces i.is-more { background: var(--gr-stock); color: var(--gr-ink); font-size: 11px; box-shadow: inset 0 0 0 2px var(--gr-ink); }
.gr-toasts { position: fixed; top: 12px; left: 50%; z-index: 60; transform: translateX(-50%); display: grid; gap: 6px; width: min(360px, calc(100% - 24px)); pointer-events: none; }
.gr-toast { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--gr-white); color: var(--gr-ink); font: 400 14px/1.35 var(--gr-text); box-shadow: 0 0 0 2px var(--gr-ink), 4px 4px 0 var(--gr-sun); animation: gr-drop .5s var(--gr-ease); }
.gr-toast.is-a { box-shadow: 0 0 0 2px var(--gr-ink), 4px 4px 0 var(--team-a); }
.gr-toast.is-b { box-shadow: 0 0 0 2px var(--gr-ink), 4px 4px 0 var(--team-b); }
.gr-toast-emoji { font-size: 22px; }
.gr-toast b { font-weight: 700; }
.gr-toast small { color: var(--gr-soft); }
@keyframes gr-drop { from { transform: translateY(-14px) rotate(-2deg) } to { transform: none } }
.gr-made { display: grid; justify-items: center; gap: 12px; width: 100%; max-width: 360px; margin: 0 auto; padding: 22px 20px; border-radius: 14px; text-align: center; background: var(--gr-white); box-shadow: 0 0 0 2px var(--gr-ink), 6px 6px 0 var(--team-b), -6px -6px 0 var(--team-a); }
.gr-made p { margin: 0; font: 400 22px/1.15 var(--gr-display); color: var(--gr-ink); }
.gr-made a { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 24px; border: 3px solid var(--gr-ink); border-radius: 999px; background: var(--gr-sun); color: var(--gr-ink); font: 700 16px var(--gr-text); text-decoration: none; box-shadow: 3px 3px 0 var(--gr-ink); }
.gr-made a:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--gr-ink); }
@media (prefers-reduced-motion: reduce) { .gr-live i::after, .gr-toast { animation: none; } }
`
