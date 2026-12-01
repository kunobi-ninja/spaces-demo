import * as React from 'react'
import type { FootballBirthdaySquadStore } from '../types/football-birthday-squad.store'

/*
 * What the invitation and the coach's board share: the palette, the squad's shape, dates and
 * countdowns, the calendar file, the scoreboard and the line-up pitch. Everything personal
 * comes from data/party.json; replies live in the `football-birthday-squad` LiveStore.
 */

export const STORE = 'football-birthday-squad'
export const POSITIONS = ['goalkeeper', 'defender', 'midfielder', 'striker'] as const
export type Position = (typeof POSITIONS)[number]
export type Rsvp = 'yes' | 'maybe' | 'no'
export type Row = FootballBirthdaySquadStore['players'][string]
export type Status = {
  status?: string
  canEdit?: boolean
  saved?: boolean
  reason?: string
  reconnecting?: boolean
  actor?: { kind: string; id: string }
  totals?: Record<string, number>
}

export interface Party {
  name: string
  age: number
  team: string
  opponent: string
  captain: { position: Position; number: number }
  start: string
  end: string
  timeZone: string
  rsvpBy: string
  invited: number
  stadium: string
  address: string
  gate: string
  kit: string
  program: { time: string; what: string }[]
  hostPhone?: string
}

export interface Player {
  id: string
  name: string
  first: string
  rsvp: Rsvp
  position: Position
  number: number
  adults: number
  kids: number
  veggie: number
  glutenFree: number
  allergy: string
  message: string
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

/** The store's rows as players, best first: coming, then maybe, by shirt number. */
export function toPlayers(data?: FootballBirthdaySquadStore): Player[] {
  const order = { yes: 0, maybe: 1, no: 2 }
  return Object.entries(data?.players ?? {})
    .filter(([, r]) => r && r.name)
    .map(([id, r]) => ({
      id,
      name: r.name ?? '',
      first: firstName(r.name ?? ''),
      rsvp: (r.rsvp ?? 'yes') as Rsvp,
      position: (r.position ?? 'midfielder') as Position,
      number: r.number ?? 0,
      adults: r.adults ?? 0,
      kids: r.kids ?? 0,
      veggie: r.veggie ?? 0,
      glutenFree: r.glutenFree ?? 0,
      allergy: r.allergy ?? '',
      message: r.message ?? '',
    }))
    .sort((a, b) => order[a.rsvp] - order[b.rsvp] || a.number - b.number || a.name.localeCompare(b.name))
}

/* ---------- time ---------- */

/** Ticks every `ms` so countdowns stay live. */
export function useNow(ms = 30000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** Whole days, hours and minutes until `to`, never negative. */
export function until(to: number, now: number) {
  const left = Math.max(0, to - now)
  return { days: Math.floor(left / 86400000), hours: Math.floor((left % 86400000) / 3600000), minutes: Math.floor((left % 3600000) / 60000), over: to <= now }
}

/** The end of the RSVP day, in the party's time zone (close enough: the day's last minute in UTC+offset of the start). */
export const rsvpDeadline = (party: Party) => new Date(`${party.rsvpBy}T23:59:00${party.start.slice(19) || 'Z'}`).getTime()

export function formats(party: Party, locale: string) {
  const tz = { timeZone: party.timeZone }
  return {
    day: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', ...tz }).format(new Date(party.start)),
    shortDay: new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', ...tz }).format(new Date(party.start)),
    time: (iso: string) => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', ...tz }).format(new Date(iso)),
    rsvpBy: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${party.rsvpBy}T12:00:00Z`)),
  }
}

/* ---------- calendar and map ---------- */

const icsText = (v: string) => v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
const icsStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')

/** A calendar file for the match, as a link the browser downloads. */
export function calendarHref(party: Party, title: string, details: string) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kunobi//Football birthday//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsStamp(party.start)}-${party.name.toLowerCase().replace(/\W+/g, '')}@kunobi`,
    `DTSTAMP:${icsStamp(new Date().toISOString())}`,
    `DTSTART:${icsStamp(party.start)}`,
    `DTEND:${icsStamp(party.end)}`,
    `SUMMARY:${icsText(title)}`,
    `LOCATION:${icsText(`${party.stadium}, ${party.address}`)}`,
    `DESCRIPTION:${icsText(details)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`
}

export const mapHref = (party: Party) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${party.stadium}, ${party.address}`)}`

/* ---------- pieces ---------- */

export function Shirt({ number, position, size = 44, label, faded, glow }: { number: number | string; position: Position; size?: number; label?: string; faded?: boolean; glow?: boolean }) {
  return (
    <svg className={`fb-shirt pos-${position}${faded ? ' is-faded' : ''}${glow ? ' is-glow' : ''}`} width={size} height={size} viewBox="0 0 48 48" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path className="fb-shirt-body" d="M16 4 L8 8 L2 18 L9 22 L12 18 L12 44 L36 44 L36 18 L39 22 L46 18 L40 8 L32 4 C30 8 26 10 24 10 C22 10 18 8 16 4 Z" />
      <path className="fb-shirt-trim" d="M16 4 C18 8 22 10 24 10 C26 10 30 8 32 4" />
      <text x="24" y="34" textAnchor="middle" className="fb-shirt-num">
        {number}
      </text>
    </svg>
  )
}

export function Scoreboard({ party, compact }: { party: Party; compact?: boolean }) {
  return (
    <div className={`fb-score${compact ? ' is-compact' : ''}`} role="img" aria-label={`${party.name} ${party.age}, ${party.opponent} 0`}>
      <div className="fb-score-team">{party.name}</div>
      <div className="fb-score-digits">
        <span className="fb-digit">{party.age}</span>
        <span className="fb-score-dash">–</span>
        <span className="fb-digit">0</span>
      </div>
      <div className="fb-score-team is-away">{party.opponent}</div>
    </div>
  )
}

/** Where each position stands on a vertical pitch, attack at the top. */
const ROW_Y: Record<Position, number> = { striker: 18, midfielder: 42, defender: 66, goalkeeper: 88 }

/** The squad on a pitch: who is coming, by position, with the birthday captain up front. */
export function Pitch({ party, players, w, highlight, empty }: { party: Party; players: Player[]; w: any; highlight?: string; empty?: string }) {
  const coming = players.filter((p) => p.rsvp === 'yes')
  const bench = players.filter((p) => p.rsvp === 'maybe')
  const captain: Player = { id: 'captain', name: party.name, first: party.name, rsvp: 'yes', position: party.captain.position, number: party.captain.number, adults: 0, kids: 0, veggie: 0, glutenFree: 0, allergy: '', message: '' }
  const rows = POSITIONS.map((pos) => ({ pos, list: [...(pos === captain.position ? [captain] : []), ...coming.filter((p) => p.position === pos)] }))
  return (
    <div className="fb-pitch-wrap">
      <div className="fb-pitch" role="list" aria-label={w.lineup}>
        <svg className="fb-pitch-lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
          <rect x="4" y="4" width="92" height="132" rx="1" />
          <line x1="4" y1="70" x2="96" y2="70" />
          <circle cx="50" cy="70" r="12" />
          <rect x="26" y="4" width="48" height="20" />
          <rect x="38" y="4" width="24" height="8" />
          <rect x="26" y="116" width="48" height="20" />
          <rect x="38" y="128" width="24" height="8" />
        </svg>
        {rows.map(({ pos, list }) => (
          <div key={pos} className="fb-pitch-row" style={{ top: `${ROW_Y[pos]}%` }}>
            {list.length === 0 && <span className="fb-pitch-open">{w.openSpot}</span>}
            {list.map((p, i) => (
              <div key={p.id} role="listitem" className={`fb-player${p.id === highlight ? ' is-me' : ''}${p.id === 'captain' ? ' is-captain' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
                <Shirt number={p.number} position={p.position} glow={p.id === highlight || p.id === 'captain'} />
                <span className="fb-player-name">
                  {p.id === 'captain' && <b className="fb-armband">C</b>}
                  {p.first}
                </span>
              </div>
            ))}
          </div>
        ))}
        {coming.length === 0 && empty && <div className="fb-pitch-empty">{empty}</div>}
      </div>
      <div className="fb-bench">
        <span className="fb-bench-label">{w.bench}</span>
        {bench.length === 0 ? (
          <span className="fb-muted">{w.benchEmpty}</span>
        ) : (
          bench.map((p) => (
            <span key={p.id} className={`fb-bench-player${p.id === highlight ? ' is-me' : ''}`}>
              <Shirt number={p.number} position={p.position} size={26} faded />
              {p.first}
            </span>
          ))
        )}
      </div>
    </div>
  )
}

export function Stepper({ label, value, min = 0, max = 10, onChange, hint }: { label: string; value: number; min?: number; max?: number; onChange: (n: number) => void; hint?: string }) {
  return (
    <div className="fb-stepper">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <div className="fb-stepper-ctrl">
        <button type="button" aria-label={`− ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`+ ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
          +
        </button>
      </div>
    </div>
  )
}

/* ---------- look ---------- */

/*
 * The art palette, mapped once onto Kunobi's theme tokens so it follows light and dark mode.
 * The stadium is always at night (--overlay is dark in both modes).
 */
export const PALETTE = `
.fb {
  --inv-night: hsl(var(--overlay));
  --inv-night-soft: color-mix(in oklab, hsl(var(--overlay)) 82%, hsl(var(--chart-2)));
  --inv-chalk: hsl(var(--overlay-foreground));
  --inv-chalk-dim: color-mix(in oklab, hsl(var(--overlay-foreground)) 62%, transparent);
  --inv-flood: hsl(var(--chart-5));
  --inv-flood-glow: color-mix(in oklab, hsl(var(--chart-5)) 45%, transparent);
  --inv-grass: color-mix(in oklab, hsl(var(--success)) 78%, hsl(var(--overlay)));
  --inv-grass-stripe: color-mix(in oklab, hsl(var(--success)) 64%, hsl(var(--overlay)));
  --inv-ticket: color-mix(in oklab, hsl(var(--chart-5)) 14%, hsl(var(--card)));
  --inv-ticket-ink: hsl(var(--card-foreground));
  --inv-led: hsl(var(--chart-5));
  --inv-led-away: hsl(var(--chart-8));
  --inv-kit: hsl(var(--chart-3));
  --inv-gk: hsl(var(--chart-5));
  --inv-def: hsl(var(--chart-2));
  --inv-mid: hsl(var(--chart-3));
  --inv-fwd: hsl(var(--chart-8));
  --inv-yes: hsl(var(--success));
  --inv-maybe: hsl(var(--warning));
  --inv-no: hsl(var(--muted-foreground));
  --inv-wait: hsl(var(--border));
}
`

export const SHARED_STYLE = `
.fb { color: hsl(var(--foreground)); font-family: Figtree, system-ui, sans-serif; box-sizing: border-box; }
.fb *, .fb *::before, .fb *::after { box-sizing: border-box; }
.fb h1, .fb h2, .fb h3 { font-family: Parkinsans, Figtree, sans-serif; margin: 0; line-height: 1.1; letter-spacing: -0.01em; }
.fb-muted { color: hsl(var(--muted-foreground)); }

.fb-shirt .fb-shirt-body { fill: var(--kit, var(--inv-kit)); stroke: color-mix(in oklab, var(--kit, var(--inv-kit)) 60%, hsl(var(--overlay))); stroke-width: 1.5; }
.fb-shirt .fb-shirt-trim { fill: none; stroke: var(--inv-chalk); stroke-width: 2; }
.fb-shirt .fb-shirt-num { font: 800 17px Parkinsans, sans-serif; fill: hsl(var(--overlay)); }
.fb-shirt.pos-goalkeeper { --kit: var(--inv-gk); }
.fb-shirt.pos-defender { --kit: var(--inv-def); }
.fb-shirt.pos-midfielder { --kit: var(--inv-mid); }
.fb-shirt.pos-striker { --kit: var(--inv-fwd); }
.fb-shirt.pos-defender .fb-shirt-num, .fb-shirt.pos-striker .fb-shirt-num { fill: var(--inv-chalk); }
.fb-shirt.is-faded { opacity: .7; }
.fb-shirt.is-glow { filter: drop-shadow(0 0 6px var(--inv-flood-glow)); }

.fb-score { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; background: var(--inv-night); color: var(--inv-chalk); border-radius: 14px; padding: 14px 16px; border: 2px solid color-mix(in oklab, var(--inv-chalk) 18%, transparent); box-shadow: inset 0 0 0 4px var(--inv-night), inset 0 0 0 5px color-mix(in oklab, var(--inv-led) 25%, transparent); }
.fb-score-team { font: 400 11px/1.5 "Press Start 2P", monospace; text-transform: uppercase; color: var(--inv-led); text-align: right; overflow-wrap: anywhere; }
.fb-score-team.is-away { color: var(--inv-led-away); text-align: left; }
.fb-score-digits { display: flex; align-items: center; gap: 8px; font: 400 34px/1 "Press Start 2P", monospace; }
.fb-digit { display: inline-block; min-width: 1.1em; text-align: center; padding: 8px 4px 6px; border-radius: 6px; background: color-mix(in oklab, var(--inv-chalk) 8%, transparent); color: var(--inv-led); text-shadow: 0 0 10px var(--inv-flood-glow); }
.fb-digit + .fb-score-dash + .fb-digit { color: var(--inv-led-away); text-shadow: none; }
.fb-score-dash { color: var(--inv-chalk-dim); }
.fb-score.is-compact { padding: 10px 12px; }
.fb-score.is-compact .fb-score-digits { font-size: 22px; }
.fb-score.is-compact .fb-score-team { font-size: 9px; }

.fb-pitch-wrap { display: grid; gap: 10px; }
.fb-pitch { position: relative; aspect-ratio: 100 / 140; max-height: 640px; width: 100%; margin: 0 auto; border-radius: 16px; overflow: hidden;
  background: repeating-linear-gradient(180deg, var(--inv-grass) 0 10%, var(--inv-grass-stripe) 10% 20%); box-shadow: inset 0 0 60px color-mix(in oklab, hsl(var(--overlay)) 45%, transparent); }
.fb-pitch-lines { position: absolute; inset: 0; width: 100%; height: 100%; }
.fb-pitch-lines * { fill: none; stroke: var(--inv-chalk-dim); stroke-width: .6; vector-effect: non-scaling-stroke; }
.fb-pitch-row { position: absolute; left: 0; right: 0; transform: translateY(-50%); display: flex; justify-content: center; flex-wrap: wrap; gap: 2px 6px; padding: 0 8px; }
.fb-player { display: grid; justify-items: center; gap: 1px; width: 62px; animation: fb-pop .5s cubic-bezier(.2,1.4,.4,1) both; }
.fb-player-name { font-size: 11px; font-weight: 700; color: var(--inv-chalk); background: color-mix(in oklab, hsl(var(--overlay)) 55%, transparent); border-radius: 99px; padding: 1px 7px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 3px; }
.fb-armband { font: 800 8px/1 Figtree, sans-serif; background: var(--inv-flood); color: hsl(var(--overlay)); border-radius: 3px; padding: 2px 3px; }
.fb-player.is-me .fb-player-name { background: var(--inv-flood); color: hsl(var(--overlay)); }
.fb-player.is-me { animation: fb-pop .5s cubic-bezier(.2,1.4,.4,1) both, fb-bob 1.6s ease-in-out .6s infinite; }
.fb-pitch-open { font-size: 11px; color: var(--inv-chalk-dim); border: 1px dashed var(--inv-chalk-dim); border-radius: 99px; padding: 3px 10px; }
.fb-pitch-empty { position: absolute; inset: auto 12px 50% 12px; text-align: center; color: var(--inv-chalk); font-weight: 600; }
.fb-bench { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 13px; padding: 10px 12px; border-radius: 12px; background: hsl(var(--muted)); }
.fb-bench-label { font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: .08em; color: hsl(var(--muted-foreground)); margin-right: 4px; }
.fb-bench-player { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }
.fb-bench-player.is-me { color: hsl(var(--primary)); }

.fb-stepper { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 6px 0; }
.fb-stepper > span { display: grid; font-weight: 600; }
.fb-stepper small { font-weight: 400; color: hsl(var(--muted-foreground)); font-size: 12px; }
.fb-stepper-ctrl { display: flex; align-items: center; gap: 4px; }
.fb-stepper-ctrl button { width: 40px; height: 40px; border-radius: 12px; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); font-size: 20px; font-weight: 700; cursor: pointer; }
.fb-stepper-ctrl button:disabled { opacity: .35; cursor: default; }
.fb-stepper-ctrl output { min-width: 32px; text-align: center; font: 800 18px Parkinsans, sans-serif; }

@keyframes fb-pop { from { opacity: 0; transform: scale(.4) translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes fb-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .fb *, .fb *::before, .fb *::after { animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
`
