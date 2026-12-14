import * as React from 'react'
import { Crest, teamClass } from './art'
import { longDate, time } from './party'
import type { Party, Team } from './party'

/*
 * The match ticket. On the cover the guest tears its stub off, by dragging it down or with a tap
 * (or Enter), and the floodlights come on. After they reply, the same ticket comes back in the
 * colours of the club they support, with their name and their call printed on it.
 *
 * The ticket never uses a CSS `filter` (its shadow is a box-shadow on each part), so a stub that
 * flies off does not drag a filtered layer with it, and every state is drawn at rest by default.
 */

type W = Record<string, any>

interface TicketProps {
  party: Party
  w: W
  locale: string
  team?: Team
  holder?: string
  call?: string
  stub?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

/** The ticket's face, with its stub (whatever `stub` holds) at the right, past the perforation. */
export function Ticket({ party, w, locale, team = 'neutral', holder, call, stub, className = '', children }: TicketProps) {
  const tz = party.timeZone
  return (
    <div className={`wp-ticket ${teamClass(team)} ${className}`}>
      <div className="wp-ticket-main">
        <div className="wp-ticket-band">
          <span>{party.cup}</span>
          <span className="wp-ticket-admit">{w.admitOne}</span>
        </div>
        <div className="wp-ticket-match">
          <Crest side="home" size={30} />
          <p><b>{party.home.name}</b><span>{w.versus}</span><b>{party.away.name}</b></p>
          <Crest side="away" size={30} />
        </div>
        <dl className="wp-ticket-grid">
          <div><dt>{w.ticketDate}</dt><dd className="wp-cap">{longDate(party.kickoff, locale, tz)}</dd></div>
          <div><dt>{w.ticketKickoff}</dt><dd>{time(party.kickoff, locale, tz)}</dd></div>
          {holder ? (
            <>
              <div><dt>{w.ticketHolder}</dt><dd>{holder}</dd></div>
              <div><dt>{w.ticketCall}</dt><dd>{call}</dd></div>
            </>
          ) : (
            <>
              <div><dt>{w.ticketGate}</dt><dd>{w.ticketGateValue}</dd></div>
              <div><dt>{w.ticketSeat}</dt><dd>{w.ticketSeatValue}</dd></div>
            </>
          )}
        </dl>
      </div>
      <div className="wp-ticket-perf" aria-hidden="true" />
      {stub}
      {children}
    </div>
  )
}

/** The stub's face: a word and a barcode. */
function StubFace({ word }: { word: string }) {
  return (
    <>
      <span className="wp-stub-word">{word}</span>
      <svg className="wp-barcode" viewBox="0 0 20 60" preserveAspectRatio="none" aria-hidden="true">
        {[1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1].reduce<{ y: number; bars: React.ReactNode[] }>((acc, h, i) => {
          if (i % 2 === 0) acc.bars.push(<rect key={i} x="0" y={acc.y} width="20" height={h} fill="var(--wp-ink)" />)
          acc.y += h + 0.6
          return acc
        }, { y: 0, bars: [] }).bars}
      </svg>
    </>
  )
}

/** A stub that stays on: the replied guest's ticket. */
export const StaticStub = ({ word }: { word: string }) => (
  <div className="wp-stub-static">
    <StubFace word={word} />
  </div>
)

/**
 * The cover's ticket with its stub to tear off. `onTorn` runs at once (lights on), `onOpen` once the
 * stub has fallen away. Dragging down or right opens the perforation; a tap, Enter or Space tears it.
 */
export function TearTicket({ party, w, locale, reduced, onTorn, onOpen }: { party: Party; w: W; locale: string; reduced: boolean; onTorn: () => void; onOpen: () => void }) {
  const [pull, setPull] = React.useState({ x: 0, y: 0 })
  const [dragging, setDragging] = React.useState(false)
  const [torn, setTorn] = React.useState(false)
  const start = React.useRef<{ x: number; y: number } | null>(null)
  const moved = React.useRef(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>()
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const amount = (x: number, y: number) => (Math.max(0, y) * 0.8 + Math.max(0, x) * 0.5) / 110
  const progress = Math.max(0, Math.min(1, amount(pull.x, pull.y)))
  const tear = () => {
    if (torn) return
    setTorn(true)
    setDragging(false)
    onTorn()
    timer.current = setTimeout(onOpen, reduced ? 200 : 950)
  }
  const onDown = (e: React.PointerEvent) => {
    if (torn) return
    start.current = { x: e.clientX, y: e.clientY }
    moved.current = false
    setDragging(true)
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || torn) return
    const x = e.clientX - start.current.x
    const y = e.clientY - start.current.y
    if (Math.abs(x) + Math.abs(y) > 6) moved.current = true
    setPull({ x, y })
    if (amount(x, y) >= 1) tear()
  }
  const onUp = () => {
    if (!start.current) return
    start.current = null
    setDragging(false)
    if (moved.current && progress > 0.5) tear()
    else if (moved.current) setPull({ x: 0, y: 0 })
  }
  const onClick = () => {
    if (!moved.current) tear()
  }

  const stubStyle = torn || !progress
    ? undefined
    : ({ transform: `translate(${Math.max(0, pull.x) * 0.35}px, ${Math.max(0, pull.y) * 0.25}px) rotate(${progress * 38}deg)`, transition: dragging ? 'none' : undefined } as React.CSSProperties)

  return (
    <div className={`wp-tear ${torn ? 'is-torn' : ''}`}>
      <Ticket
        party={party}
        w={w}
        locale={locale}
        stub={
          <button
            type="button"
            className={`wp-stub ${torn ? 'is-off' : ''} ${!torn && !progress && !reduced ? 'is-hint' : ''}`}
            style={stubStyle}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClick={onClick}
            aria-label={w.tearLabel}
          >
            <StubFace word={w.stub} />
          </button>
        }
      />
      <p className="wp-tear-hint" aria-live="polite">
        {torn ? (
          <b>{w.tornTitle}</b>
        ) : (
          <>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 4v13m0 0-5-5m5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {w.tearHint}
          </>
        )}
      </p>
    </div>
  )
}

export const TICKET_CSS = `
.wp-ticket { position: relative; display: flex; width: min(400px, 100%); color: var(--wp-ink); font-family: var(--wp-body); text-align: left; }
.wp-ticket-main { position: relative; flex: 1; min-width: 0; padding: 0 0 14px; border-radius: 14px 0 0 14px; background: var(--wp-paper); background-image: radial-gradient(color-mix(in oklab, var(--wp-paper-2) 70%, transparent) .6px, transparent .9px); background-size: 4px 4px; overflow: hidden; box-shadow: 0 26px 40px -22px var(--wp-shadow), inset 0 0 0 1px color-mix(in oklab, var(--wp-paper-2) 80%, transparent); }
.wp-ticket-band { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 10px 14px 9px; background: var(--wp-team); color: var(--wp-ink); font: 800 19px/1 var(--wp-display); letter-spacing: .02em; }
.wp-ticket-admit { font: 700 11px var(--wp-body); letter-spacing: .06em; opacity: .75; white-space: nowrap; }
.wp-ticket-match { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; padding: 12px 14px 4px; }
.wp-ticket-match p { margin: 0; display: grid; justify-items: center; text-align: center; font: 800 17px/1.05 var(--wp-display); }
.wp-ticket-match p span { margin: 2px 0; font: 600 12px var(--wp-body); color: var(--wp-team-deep); }
.wp-ticket-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px 12px; margin: 10px 14px 0; padding-top: 10px; border-top: 1.5px dashed var(--wp-paper-2); }
.wp-ticket-grid div { min-width: 0; }
.wp-ticket-grid dt { font-size: 11px; font-weight: 600; color: color-mix(in oklab, var(--wp-ink) 60%, var(--wp-paper)); }
.wp-ticket-grid dd { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
.wp-cap::first-letter { text-transform: uppercase; }
.wp-ticket-perf { position: relative; z-index: 1; width: 0; border-left: 2px dashed var(--wp-paper-2); }
.wp-ticket-perf::before, .wp-ticket-perf::after { content: ''; position: absolute; left: -10px; width: 18px; height: 18px; border-radius: 50%; background: var(--wp-notch, var(--wp-night)); }
.wp-ticket-perf::before { top: -9px; } .wp-ticket-perf::after { bottom: -9px; }
.wp-stub, .wp-ticket > .wp-stub-static { position: relative; flex: none; width: 78px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 6px; padding: 12px 8px; border: 0; border-radius: 0 14px 14px 0; background: var(--wp-paper); color: var(--wp-ink); font-family: var(--wp-body); box-shadow: 0 26px 40px -22px var(--wp-shadow); }
.wp-stub { cursor: grab; touch-action: none; transform-origin: 0 0; transition: transform .45s var(--wp-ease); -webkit-tap-highlight-color: transparent; user-select: none; }
.wp-stub:active { cursor: grabbing; }
.wp-stub::after { content: ''; position: absolute; inset: -5px -5px -5px 2px; border-radius: 0 18px 18px 0; border: 2.5px solid var(--wp-led); opacity: 0; pointer-events: none; }
.wp-stub.is-hint { animation: wp-tug 2.6s ease-in-out .8s infinite; }
.wp-stub.is-hint::after { animation: wp-ring 2.6s ease-out .8s infinite; }
.wp-stub.is-off { animation: wp-stub-off .9s cubic-bezier(.5,0,.75,.4) forwards; }
.wp-stub-word { writing-mode: vertical-rl; transform: rotate(180deg); font: 800 15px var(--wp-display); letter-spacing: .08em; color: var(--wp-team-deep); }
.wp-barcode { width: 34px; height: 56px; }

.wp-tear { display: grid; justify-items: center; gap: 14px; width: 100%; }
.wp-tear-hint { display: inline-flex; align-items: center; gap: 8px; margin: 0; padding: 9px 16px; border-radius: 999px; background: color-mix(in oklab, var(--wp-night) 70%, transparent); box-shadow: inset 0 0 0 1px var(--wp-night-3); color: var(--wp-text); font-size: 15px; font-weight: 600; }
.wp-tear-hint svg { color: var(--wp-led); }
.wp-tear-hint b { font: 800 20px/1 var(--wp-display); letter-spacing: .02em; color: var(--wp-led); }
.wp-tear.is-torn .wp-ticket-main { animation: wp-ticket-glow .9s ease-out both; }

@keyframes wp-tug { 0%, 70%, 100% { transform: rotate(0); } 78% { transform: rotate(7deg); } 88% { transform: rotate(2deg); } }
@keyframes wp-ring { 0%, 62% { opacity: 0; transform: scale(1); } 72% { opacity: .9; } 100% { opacity: 0; transform: scale(1.12); } }
@keyframes wp-stub-off { 0% { transform: rotate(18deg); } 100% { transform: translate(70px, 360px) rotate(110deg); } }
@keyframes wp-ticket-glow { from { box-shadow: 0 0 0 4px var(--wp-led), 0 26px 40px -22px var(--wp-shadow); } to { box-shadow: 0 26px 40px -22px var(--wp-shadow); } }
@media (prefers-reduced-motion: reduce) {
  .wp-stub.is-off { animation: none; visibility: hidden; }
  .wp-tear.is-torn .wp-ticket-main { animation: none; }
}
`
