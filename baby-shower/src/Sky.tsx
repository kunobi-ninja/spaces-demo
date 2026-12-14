import * as React from 'react'
import { Balloon, Cloud, Stork } from './art'
import { WEIGHT, dayDiff, dayLabel } from './party'

/*
 * The shared guessing sky: every guess is a balloon. Across, the day it guesses (the due date in
 * the middle); up and down, the weight (lighter guesses float higher). Tapping a balloon shows
 * that guess. Once the parents enter the real numbers, a gold star marks where the baby landed.
 */

export interface SkyBalloon { id: string; label: string; date: string; grams: number; hue: string; mine: boolean; detail: string }

type W = Record<string, any>

const hash = (s: string) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export function Sky({ balloons, due, days, locale, w, real, still, rising, fresh = [] }: { balloons: SkyBalloon[]; due: string; days: number; locale: string; w: W; real?: { date: string; grams: number }; still?: boolean; rising?: string; fresh?: string[] }) {
  const [open, setOpen] = React.useState<string | null>(null)
  const span = days * 2
  const x = (date: string) => 7 + (86 * Math.max(0, Math.min(span, dayDiff(due, date) + days))) / span
  const y = (grams: number) => 30 + (52 * Math.max(0, Math.min(1, (grams - WEIGHT.min) / (WEIGHT.max - WEIGHT.min))))
  const selected = balloons.find((b) => b.id === open)
  const first = dayLabel(dueShift(due, -days), locale)
  const last = dayLabel(dueShift(due, days), locale)
  return (
    <div className="bs-sky" onClick={(e) => { if (e.target === e.currentTarget) setOpen(null) }}>
      <svg className="bs-sky-art" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="bs-sky-g" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--bs-sky-top)" />
            <stop offset=".7" stopColor="var(--bs-sky)" />
            <stop offset="1" stopColor="var(--bs-sky-low)" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bs-sky-g)" />
      </svg>
      <svg className={`bs-sky-clouds ${still ? '' : 'is-moving'}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <Cloud x={70} y={60} s={0.9} o={0.85} />
        <Cloud x={320} y={40} s={0.7} o={0.75} />
        <Cloud x={230} y={250} s={1.2} o={0.6} />
        <Cloud x={40} y={230} s={0.8} o={0.5} />
      </svg>
      <span className="bs-sky-due" style={{ left: `${x(due)}%` }}><i />{w.skyDue}</span>
      <span className="bs-sky-axis is-top">{w.skyLighter}</span>
      <span className="bs-sky-axis is-bottom">{w.skyHeavier}</span>
      {real && (
        <span className="bs-sky-real" style={{ left: `${x(real.date)}%`, top: `${y(real.grams)}%` }}>
          <Stork size={50} />
          <b>{w.skyBaby}</b>
        </span>
      )}
      {balloons.map((b, i) => {
        const jitter = ((hash(b.id) % 9) - 4) * 0.6
        return (
          <button
            key={b.id}
            type="button"
            className={`bs-balloon ${b.mine ? 'is-mine' : ''} ${open === b.id ? 'is-open' : ''} ${rising === b.id || fresh.includes(b.id) ? 'is-rising' : ''}`}
            style={{ left: `${x(b.date) + jitter}%`, top: `${y(b.grams)}%`, animationDelay: `${-(i * 0.73) % 5}s`, zIndex: b.mine ? 3 : 2 } as React.CSSProperties}
            aria-label={`${b.label}: ${b.detail}`}
            aria-expanded={open === b.id}
            onClick={() => setOpen(open === b.id ? null : b.id)}
          >
            <Balloon hue={b.hue} size={b.mine ? 40 : 34} mine={b.mine} />
            <span>{b.label}</span>
          </button>
        )
      })}
      <div className="bs-sky-ground"><span>{first}</span><span>{last}</span></div>
      {selected && (
        <p className="bs-sky-card" role="status">
          <b>{selected.label}</b> {selected.detail}
        </p>
      )}
    </div>
  )
}

const dueShift = (due: string, n: number) => new Date(Date.parse(`${due}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

export const SKY_CSS = `
.bs-sky { position: relative; height: clamp(320px, 56vh, 440px); overflow: hidden; border-radius: 22px; isolation: isolate; }
.bs-sky-art, .bs-sky-clouds { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.bs-sky-clouds.is-moving { animation: bs-drift 18s ease-in-out infinite alternate; will-change: transform; }
.bs-sky-due { position: absolute; top: 10px; bottom: 30px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; font: 600 11px var(--bs-text); color: var(--bs-soft); pointer-events: none; }
.bs-sky-due i { order: 2; flex: 1; width: 0; border-left: 1.5px dashed color-mix(in oklab, var(--bs-soft) 45%, transparent); margin-top: 4px; }
.bs-sky-axis { position: absolute; left: 10px; font: 600 11px var(--bs-text); color: var(--bs-soft); pointer-events: none; }
.bs-sky-axis.is-top { top: 12px; }
.bs-sky-axis.is-bottom { bottom: 34px; }
.bs-sky-ground { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; padding: 8px 12px; font: 600 11px var(--bs-text); color: var(--bs-soft); background: color-mix(in oklab, var(--bs-card) 55%, transparent); }
.bs-balloon { position: absolute; display: grid; justify-items: center; gap: 0; padding: 0; border: 0; background: none; cursor: pointer; transform: translate(-50%, -100%); animation: bs-bob 5s ease-in-out infinite; -webkit-tap-highlight-color: transparent; }
.bs-balloon span { margin-top: -10px; padding: 1px 7px; border-radius: 999px; background: color-mix(in oklab, var(--bs-card) 86%, transparent); color: var(--bs-ink); font: 700 11px var(--bs-text); white-space: nowrap; }
.bs-balloon.is-mine span { background: var(--bs-accent); color: var(--bs-on-accent); }
.bs-balloon.is-open span { outline: 2px solid var(--bs-accent); }
.bs-balloon.is-rising { animation: bs-rise 1.6s var(--bs-ease), bs-bob 5s 1.6s ease-in-out infinite; }
.bs-balloon.is-rising span { box-shadow: 0 0 0 3px color-mix(in oklab, hsl(var(--success)) 45%, transparent); }
.bs-balloon:focus-visible { outline: 3px solid var(--bs-accent); outline-offset: 2px; border-radius: 12px; }
.bs-sky-real { position: absolute; transform: translate(-50%, -50%); display: grid; justify-items: center; z-index: 4; pointer-events: none; }
.bs-sky-real b { margin-top: -6px; padding: 2px 8px; border-radius: 999px; background: var(--bs-gold); color: var(--bs-ink); font: 800 11px var(--bs-text); }
.bs-sky-card { position: absolute; left: 10px; right: 10px; bottom: 40px; z-index: 5; margin: 0; padding: 10px 14px; border-radius: 14px; background: var(--bs-card); color: var(--bs-ink); font: 400 14px/1.4 var(--bs-text); box-shadow: 0 12px 30px -16px color-mix(in oklab, var(--bs-ink) 60%, transparent); }
.bs-sky-card b { font-weight: 800; }
`
