import * as React from 'react'
import { Balloon, hueVar } from './art'
import type { LiveEvent } from './party'

/*
 * The live layer both views share: a pulsing "Live" dot where shared data shows, stacked initials
 * of who said yes, short notes when other guests reply while the page is open (from useLiveFeed,
 * which compares the store's updates), a burst of pearls for the guest's own reply, and the
 * closing "made with Kunobi" card guests see.
 */

type W = Record<string, any>

export function LiveDot({ label }: { label: string }) {
  return <span className="bs-live"><i aria-hidden="true" />{label}</span>
}

export function Faces({ people, extra = 0 }: { people: { id: string; first: string; hue: string }[]; extra?: number }) {
  return (
    <span className="bs-faces" aria-hidden="true">
      {people.map((p) => <i key={p.id} style={{ background: hueVar(p.hue) }}>{p.first.slice(0, 1).toUpperCase()}</i>)}
      {extra > 0 && <i className="is-more">+{extra}</i>}
    </span>
  )
}

export function LiveToasts({ events, w }: { events: LiveEvent[]; w: W }) {
  return (
    <div className="bs-toasts" role="status" aria-live="polite">
      {events.map((e) => (
        <p key={e.key} className="bs-toast">
          <i aria-hidden="true" />
          <span><b>{e.kind === 'yes' ? w.liveYes({ name: e.first }) : e.kind === 'joined' ? w.liveJoined({ name: e.first }) : w.liveChanged({ name: e.first })}</b> <small>{w.justNow}</small></span>
        </p>
      ))}
    </div>
  )
}

/** Pearls and tiny hearts bursting from the centre once; nothing is left behind if it never runs. */
export function Burst() {
  const bits = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.2
    const r = 70 + (i % 4) * 22
    return { x: Math.cos(a) * r, y: Math.sin(a) * r - 20, heart: i % 3 === 0, hue: ['blush', 'sky', 'butter', 'lilac', 'mint'][i % 5], d: (i % 5) * 40 }
  })
  return (
    <span className="bs-burst" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className={b.heart ? 'is-heart' : ''} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--c': hueVar(b.hue), animationDelay: `${b.d}ms` } as React.CSSProperties} />
      ))}
    </span>
  )
}

export function MadeWith({ w }: { w: W }) {
  return (
    <aside className="bs-made">
      <span className="bs-made-art" aria-hidden="true"><Balloon hue="blush" size={22} /><Balloon hue="sky" size={18} /><Balloon hue="butter" size={20} /></span>
      <p>{w.madeWith}</p>
      <a href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

export const LIVE_CSS = `
.bs-live { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px; border-radius: 999px; background: color-mix(in oklab, hsl(var(--success)) 14%, var(--bs-card)); color: color-mix(in oklab, hsl(var(--success)) 60%, var(--bs-ink)); font: 800 12px/1.4 var(--bs-text); letter-spacing: .02em; }
.bs-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: hsl(var(--success)); }
.bs-live i::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: hsl(var(--success)); animation: bs-ping 2s var(--bs-ease) infinite; }
@keyframes bs-ping { 0% { transform: scale(1); opacity: .7 } 80%, 100% { transform: scale(2.8); opacity: 0 } }
.bs-faces { display: inline-flex; flex-direction: row-reverse; justify-content: flex-end; }
.bs-faces i { display: grid; place-items: center; width: 30px; height: 30px; margin-left: -8px; border-radius: 50%; border: 2px solid var(--bs-card); color: var(--bs-ink); font: 800 13px var(--bs-text); font-style: normal; }
.bs-faces i:last-child { margin-left: 0; }
.bs-faces i.is-more { background: var(--bs-card); color: var(--bs-soft); font-size: 11px; box-shadow: inset 0 0 0 1px var(--bs-line); }
.bs-toasts { position: fixed; top: 12px; left: 50%; z-index: 60; transform: translateX(-50%); display: grid; gap: 6px; width: min(360px, calc(100% - 24px)); pointer-events: none; }
.bs-toast { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 14px; border-radius: 16px; background: var(--bs-card); color: var(--bs-ink); font: 400 14px/1.35 var(--bs-text); box-shadow: 0 0 0 1px var(--bs-line), 0 16px 30px -18px color-mix(in oklab, var(--bs-satin-deep) 80%, transparent); animation: bs-drop .5s var(--bs-ease); }
.bs-toast i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: hsl(var(--success)); }
.bs-toast b { font-weight: 800; }
.bs-toast small { color: var(--bs-soft); }
@keyframes bs-drop { from { transform: translateY(-14px) scale(.96) } to { transform: none } }
.bs-burst { position: absolute; left: 50%; top: 40%; width: 0; height: 0; pointer-events: none; }
.bs-burst i { position: absolute; left: -5px; top: -5px; width: 10px; height: 10px; border-radius: 50%; background: var(--c); opacity: 0; animation: bs-burst 1.3s var(--bs-ease) both; }
.bs-burst i.is-heart { border-radius: 2px 50% 50% 50%; transform: rotate(45deg); }
@keyframes bs-burst { 0% { opacity: 1; transform: translate(0, 0) scale(.4) rotate(45deg) } 70% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1) rotate(45deg) } }
.bs-made { display: grid; justify-items: center; gap: 10px; margin: 0 auto; max-width: 340px; padding: 22px 22px 20px; border-radius: 26px 26px 26px 26px / 22px 22px 22px 22px; text-align: center; background: radial-gradient(120% 90% at 50% 0%, var(--bs-sky), var(--bs-card) 70%); box-shadow: 0 0 0 1px var(--bs-line), 0 0 0 5px var(--bs-card), 0 0 0 6px var(--bs-pearl-shade); }
.bs-made-art { display: flex; align-items: flex-end; gap: 2px; height: 44px; }
.bs-made p { margin: 0; font: 500 italic 21px/1.3 var(--bs-display); color: var(--bs-ink); }
.bs-made a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 22px; border-radius: 999px; background: var(--bs-ink); color: var(--bs-card); font: 800 15px var(--bs-text); text-decoration: none; }
.bs-made a:hover { background: var(--bs-accent); }
`
