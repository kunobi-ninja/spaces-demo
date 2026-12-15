import * as React from 'react'
import { Clip, DrinkIcon, PastryIcon, Stamp } from './art'
import { NO_MILK, menuItem } from './party'
import type { LiveEvent, Order, Party } from './party'

/* The order rail: a wire across the counter with every order's ticket clipped to it. */

type W = Record<string, any>

/** One ticket on the order rail. */
export function Ticket({ order, number, party, w, mine, fresh }: { order: Pick<Order, 'cup' | 'rsvp' | 'drink' | 'milk' | 'pastry'>; number: string; party: Party; w: W; mine?: boolean; fresh?: boolean }) {
  const drink = menuItem(party.drinks, order.drink)
  const pastry = menuItem(party.pastries, order.pastry)
  return (
    <li className={`cf-ticket ${mine ? 'is-mine' : ''} ${fresh ? 'is-fresh' : ''} is-${order.rsvp}`}>
      <Clip />
      <div className="cf-ticket-paper">
        <p className="cf-t-no"><span>#{number}</span>{mine && <b>{w.you}</b>}</p>
        <p className="cf-t-cup">{order.cup}</p>
        <p className="cf-t-line"><DrinkIcon drink={order.drink} size={22} /><span>{drink.name}{order.milk !== 'none' && !NO_MILK.includes(order.drink) ? `, ${w.milkShort[order.milk]}` : ''}</span></p>
        <p className="cf-t-line"><PastryIcon pastry={order.pastry} size={22} /><span>{pastry.name}</span></p>
        {order.rsvp === 'maybe' && <Stamp className="cf-t-stamp" text={w.stampMaybe} size={64} color="var(--cf-sage)" />}
      </div>
    </li>
  )
}

/** A small pulsing dot that says the numbers around it update by themselves. */
export function LiveDot({ label }: { label: string }) {
  return <span className="cf-live"><i aria-hidden="true" />{label}</span>
}

/** The latest thing other guests did while the page was open, as a ticket sliding in. */
export function LiveToast({ events, party, w }: { events: LiveEvent[]; party: Party; w: W }) {
  const last = events[events.length - 1]
  return (
    <div className="cf-toast-slot" aria-live="polite">
      {last && (
        <p key={last.key} className="cf-toast">
          <DrinkIcon drink={last.drink} size={30} />
          <span>
            <b>{last.kind === 'new' ? w.toastNew({ name: last.cup }) : w.toastChange({ name: last.cup })}</b>
            <small>{menuItem(party.drinks, last.drink).name}</small>
          </span>
          <i className="cf-toast-dot" aria-hidden="true" />
        </p>
      )}
    </div>
  )
}

export const RAIL_CSS = `
/* Live: the dot, and the toast for other guests' orders */
.cf-live { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-family: var(--cf-text); font-size: 13px; font-weight: 600; color: var(--cf-sage); }
.cf-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.cf-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; opacity: .5; }
@media (prefers-reduced-motion: no-preference) { .cf-live i::after { animation: cf-ping 1.8s ease-out infinite; } }
@keyframes cf-ping { from { transform: scale(.5); opacity: .7; } to { transform: scale(1.6); opacity: 0; } }
.cf-toast-slot { position: fixed; left: 0; right: 0; bottom: var(--cf-toast-bottom, 16px); z-index: 50; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
.cf-toast { position: relative; display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 18px 12px 12px; max-width: 360px; background: var(--cf-paper); color: var(--cf-ink); font-family: var(--cf-text); box-shadow: 0 18px 30px -14px rgb(30 18 10 / .6), 0 0 0 1px var(--cf-paper-edge); -webkit-mask: radial-gradient(circle at 5px 100%, transparent 4px, #000 4.5px) -5px 0 / 10px 100% repeat-x; mask: radial-gradient(circle at 5px 100%, transparent 4px, #000 4.5px) -5px 0 / 10px 100% repeat-x; }
.cf-toast span { display: grid; line-height: 1.25; }
.cf-toast b { font-size: 15px; }
.cf-toast small { font-size: 13px; color: var(--cf-soft); }
.cf-toast-dot { position: absolute; top: 8px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: var(--cf-sage); }
@media (prefers-reduced-motion: no-preference) { .cf-toast { animation: cf-toast-in .5s var(--cf-ease); } }
@keyframes cf-toast-in { from { transform: translateY(24px) rotate(-2deg); } to { transform: none; } }

/* The order rail */
.cf-rail-section { margin-top: 52px; }
.cf-rail { position: relative; margin: 20px -14px 0; padding: 0 0 8px; }
.cf-wire { position: absolute; left: 0; right: 0; top: 14px; height: 4px; background: linear-gradient(180deg, #b9aa97, #8b7c69); box-shadow: 0 2px 2px rgb(0 0 0 / .2); }
.cf-tickets { position: relative; display: flex; gap: 12px; margin: 0; padding: 0 18px 22px; list-style: none; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: thin; }
.cf-ticket { position: relative; flex: none; width: 150px; padding-top: 2px; scroll-snap-align: start; display: grid; justify-items: center; transform-origin: 50% 0; }
@media (prefers-reduced-motion: no-preference) { .cf-ticket { animation: cf-sway 5s ease-in-out infinite; } .cf-tickets .cf-ticket.is-fresh { animation: cf-drop 1s var(--cf-ease); } }
.cf-ticket:nth-child(2n) { animation-delay: -1.6s; }
.cf-ticket:nth-child(3n) { animation-delay: -3.1s; }
.cf-clip { position: relative; z-index: 2; }
.cf-ticket-paper { position: relative; width: 100%; margin-top: -14px; padding: 18px 12px 14px; background: var(--cf-paper); font-size: 13px; line-height: 1.3; color: var(--cf-ink); box-shadow: 0 14px 20px -14px rgb(59 37 25 / .7); -webkit-mask: radial-gradient(circle at 6px 100%, transparent 5px, #000 5.5px) -6px 0 / 12px 100% repeat-x; mask: radial-gradient(circle at 6px 100%, transparent 5px, #000 5.5px) -6px 0 / 12px 100% repeat-x; padding-bottom: 18px; }
.cf-ticket.is-mine .cf-ticket-paper { background: var(--cf-paper); box-shadow: inset 0 0 0 2px var(--cf-terra), 0 14px 20px -14px rgb(59 37 25 / .7); }
.cf-t-no { display: flex; justify-content: space-between; margin: 0; font-family: var(--cf-mono); font-size: 12px; color: var(--cf-soft); }
.cf-t-no b { padding: 0 6px; border-radius: 4px; background: var(--cf-terra); color: #fff; font-family: var(--cf-text); font-size: 11px; }
.cf-t-cup { margin: 4px 0 8px; font-family: var(--cf-hand); font-size: 30px; font-weight: 700; line-height: 1; color: var(--cf-terra-deep); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cf-t-line { display: grid; grid-template-columns: 22px 1fr; gap: 6px; align-items: center; margin: 4px 0 0; }
.cf-t-stamp { position: absolute; right: -6px; bottom: -4px; transform: rotate(-16deg); }
.cf-ticket.is-maybe .cf-ticket-paper > :not(.cf-t-stamp) { opacity: .75; }
.cf-rail-empty { position: relative; margin: 0; padding: 44px 18px 30px; text-align: center; font-family: var(--cf-hand); font-size: 26px; color: var(--cf-on-wall-soft); }
@keyframes cf-sway { 0%, 100% { transform: rotate(-1deg); } 50% { transform: rotate(1.2deg); } }
@keyframes cf-drop { 0% { transform: translateY(-90px) rotate(-8deg); } 60% { transform: translateY(6px) rotate(3deg); } 100% { transform: none; } }
`
