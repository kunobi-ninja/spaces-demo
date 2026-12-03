import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { FootballBirthdaySquadStore } from '../types/football-birthday-squad.store'
import { STORE, PALETTE, SHARED_STYLE, Pitch, Scoreboard, Shirt, formats, rsvpDeadline, toPlayers, until, useNow } from './shared'
import type { Party, Player, Status } from './shared'

/*
 * The host's page, never part of the guests' link: every reply, the headcount and food for the
 * caterer, the birthday messages, two countdowns and the message to send with the link.
 */

export function CoachBoard({ party, w, locale }: { party: Party; w: any; locale: string }) {
  const live = useStore(STORE) as FootballBirthdaySquadStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as Status
  const ready = (status.status === 'open' || status.status === 'paused') && !!live?.players
  const players = React.useMemo(() => toPlayers(ready ? live : undefined), [ready, live])
  const now = useNow()
  const f = formats(party, locale)
  const kick = until(new Date(party.start).getTime(), now)
  const replyBy = until(rsvpDeadline(party), now)

  const yes = players.filter((p) => p.rsvp === 'yes')
  const maybe = players.filter((p) => p.rsvp === 'maybe')
  const no = players.filter((p) => p.rsvp === 'no')
  const waiting = Math.max(0, party.invited - players.length)
  const sum = (list: Player[], key: 'kids' | 'adults' | 'veggie' | 'glutenFree') => list.reduce((n, p) => n + p[key], 0)
  const kids = sum(yes, 'kids')
  const adults = sum(yes, 'adults')
  const veggie = sum(yes, 'veggie')
  const glutenFree = sum(yes, 'glutenFree')
  const plates = kids + adults
  const maybeHeads = sum(maybe, 'kids') + sum(maybe, 'adults')
  const allergies = players.filter((p) => p.rsvp !== 'no' && p.allergy)
  const messages = players.filter((p) => p.message)

  // Two players in the same shirt: the coach sorts it out.
  const clashes = React.useMemo(() => {
    const byNumber = new Map<number, Player[]>()
    for (const p of players) if (p.rsvp !== 'no') byNumber.set(p.number, [...(byNumber.get(p.number) ?? []), p])
    const captain = party.captain.number
    return [...byNumber.entries()].filter(([n, list]) => list.length > 1 || n === captain).map(([n, list]) => ({ number: n, names: [...(n === captain ? [party.name] : []), ...list.map((p) => p.first)] }))
  }, [players, party])

  const order = [
    { key: 'yes', n: yes.length, label: w.coming, tone: 'yes' },
    { key: 'maybe', n: maybe.length, label: w.maybe, tone: 'maybe' },
    { key: 'no', n: no.length, label: w.cantCome, tone: 'no' },
    { key: 'wait', n: waiting, label: w.noReply, tone: 'wait' },
  ]

  return (
    <div className="fb fb-coach">
      <style>{PALETTE + SHARED_STYLE + STYLE}</style>
      <header className="fb-c-head">
        <div>
          <p className="fb-c-kicker">{w.kicker}</p>
          <h1>{w.title}</h1>
          <p className="fb-muted fb-c-sub">
            <span className="fb-cap">{f.day}</span> · {f.time(party.start)} · {party.stadium}
          </p>
        </div>
        <Scoreboard party={party} compact />
      </header>

      {!ready && <p className="fb-c-status">{status.status === 'refused' || status.status === 'closed' ? w.unavailable({ reason: status.reason ?? '' }) : w.connecting}</p>}

      <section className="fb-c-tiles" aria-label={w.replies}>
        <Clock label={w.toKickoff} left={kick} w={w} done={w.matchDay} />
        <Clock label={w.toDeadline({ date: f.rsvpBy })} left={replyBy} w={w} done={w.deadlineDone} warn={!replyBy.over && replyBy.days < 3} />
        {order.map((o) => (
          <div key={o.key} className={`fb-c-tile tone-${o.tone}`}>
            <b>{o.n}</b>
            <span>{o.label}</span>
          </div>
        ))}
      </section>

      <div className="fb-c-bar" role="img" aria-label={order.map((o) => `${o.label}: ${o.n}`).join(', ')}>
        {order.map((o) => (
          <i key={o.key} className={`tone-${o.tone}`} style={{ flex: o.n }} />
        ))}
      </div>
      <p className="fb-muted fb-c-small">{w.invitedLine({ count: party.invited })}</p>

      <div className="fb-c-grid">
        <section className="fb-card fb-c-lineup" aria-labelledby="fb-c-lineup">
          <div className="fb-card-head">
            <h2 id="fb-c-lineup">{w.lineup}</h2>
            <span className="fb-pill">{w.players({ count: yes.length })}</span>
          </div>
          <Pitch party={party} players={players} w={w} />
          {clashes.length > 0 && (
            <div className="fb-c-warn" role="status">
              <b>{w.clashTitle}</b>
              {clashes.map((c) => (
                <span key={c.number}>{w.clash({ number: c.number, names: c.names.join(' & ') })}</span>
              ))}
            </div>
          )}
        </section>

        <div className="fb-c-stack">
          <section className="fb-card" aria-labelledby="fb-c-heads">
            <h2 id="fb-c-heads">{w.headcount}</h2>
            <div className="fb-c-heads">
              <div>
                <b>{kids}</b>
                <span>{w.kids}</span>
              </div>
              <div>
                <b>{adults}</b>
                <span>{w.adults}</span>
              </div>
              <div className="is-total">
                <b>{plates}</b>
                <span>{w.total}</span>
              </div>
            </div>
            {maybeHeads > 0 && <p className="fb-muted fb-c-small">{w.maybeHeads({ count: maybeHeads })}</p>}
          </section>

          <section className="fb-card" aria-labelledby="fb-c-food">
            <h2 id="fb-c-food">{w.catering}</h2>
            <ul className="fb-c-food">
              <li>
                <span>{w.standard}</span>
                <b>{Math.max(0, plates - veggie - glutenFree)}</b>
              </li>
              <li>
                <span>{w.veggie}</span>
                <b>{veggie}</b>
              </li>
              <li>
                <span>{w.glutenFree}</span>
                <b>{glutenFree}</b>
              </li>
            </ul>
            <h3 className="fb-c-h3">{w.allergies}</h3>
            {allergies.length === 0 ? (
              <p className="fb-muted">{w.noAllergies}</p>
            ) : (
              <ul className="fb-c-notes">
                {allergies.map((p) => (
                  <li key={p.id}>
                    <b>{p.first}</b> {p.allergy}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="fb-card" aria-labelledby="fb-c-squad">
        <div className="fb-card-head">
          <h2 id="fb-c-squad">{w.squad}</h2>
          <span className="fb-muted fb-c-small">{w.squadLine({ count: players.length })}</span>
        </div>
        {players.length === 0 ? (
          <p className="fb-muted">{w.nobodyYet}</p>
        ) : (
          <div className="fb-c-table" role="table" aria-label={w.squad}>
            <div className="fb-c-row is-head" role="row">
              <span role="columnheader">{w.colPlayer}</span>
              <span role="columnheader">{w.colAnswer}</span>
              <span role="columnheader">{w.colPeople}</span>
              <span role="columnheader">{w.colFood}</span>
              <span role="columnheader">{w.colMessage}</span>
            </div>
            {players.map((p) => (
              <div key={p.id} className={`fb-c-row rsvp-${p.rsvp}`} role="row">
                <span role="cell" className="fb-c-player">
                  <Shirt number={p.number} position={p.position} size={34} faded={p.rsvp !== 'yes'} />
                  <span>
                    <b>{p.name}</b>
                    <small>{w.pos[p.position]}</small>
                  </span>
                </span>
                <span role="cell">
                  <i className={`fb-c-tag tone-${p.rsvp}`}>{w.answer[p.rsvp]}</i>
                </span>
                <span role="cell" className="fb-c-people">{p.rsvp === 'no' ? '—' : w.people({ kids: p.kids, adults: p.adults })}</span>
                <span role="cell" className="fb-c-foodcell">
                  {[p.veggie ? `${w.veggie} ${p.veggie}` : '', p.glutenFree ? `${w.glutenFree} ${p.glutenFree}` : '', p.allergy].filter(Boolean).join(' · ') || <span className="fb-muted">—</span>}
                </span>
                <span role="cell" className="fb-c-msg">{p.message || <span className="fb-muted">—</span>}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="fb-card" aria-labelledby="fb-c-wall">
        <h2 id="fb-c-wall">{w.wall({ name: party.name })}</h2>
        {messages.length === 0 ? (
          <p className="fb-muted">{w.noMessages}</p>
        ) : (
          <div className="fb-c-wall">
            {messages.map((p, i) => (
              <figure key={p.id} className="fb-c-note" style={{ ['--r' as any]: `${((i * 37) % 5) - 2}deg` }}>
                <blockquote>{p.message}</blockquote>
                <figcaption>
                  <Shirt number={p.number} position={p.position} size={22} /> {p.first}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      <SharePanel party={party} w={w} f={f} />
    </div>
  )
}

function Clock({ label, left, w, done, warn }: { label: string; left: ReturnType<typeof until>; w: any; done: string; warn?: boolean }) {
  return (
    <div className={`fb-c-tile is-clock${warn ? ' is-warn' : ''}`}>
      {left.over ? (
        <b className="is-text">{done}</b>
      ) : (
        <b>
          {left.days}
          <small>{w.d}</small> {left.hours}
          <small>{w.h}</small>
        </b>
      )}
      <span>{label}</span>
    </div>
  )
}

function SharePanel({ party, w, f }: { party: Party; w: any; f: ReturnType<typeof formats> }) {
  const text = w.whatsapp({ name: party.name, age: party.age, day: f.day, time: f.time(party.start), stadium: party.stadium, address: party.address, date: f.rsvpBy, link: w.linkSlot })
  const [copied, setCopied] = React.useState(false)
  const box = React.useRef<HTMLTextAreaElement>(null)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      box.current?.select()
      document.execCommand?.('copy')
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }
  return (
    <section className="fb-card fb-c-share" aria-labelledby="fb-c-share">
      <h2 id="fb-c-share">{w.shareTitle}</h2>
      <div className="fb-c-share-grid">
        <div className="fb-c-share-msg">
          <label htmlFor="fb-c-wa" className="fb-c-h3">
            {w.shareMessage}
          </label>
          <textarea id="fb-c-wa" ref={box} className="fb-c-wa" readOnly value={text} rows={9} />
          <div className="fb-c-share-actions">
            <button type="button" className="fb-c-btn" onClick={copy}>
              {copied ? w.copied : w.copy}
            </button>
            <a className="fb-c-btn is-ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
              {w.openWhatsapp}
            </a>
          </div>
        </div>
        <div>
          <h3 className="fb-c-h3">{w.howTitle}</h3>
          <ol className="fb-c-steps">
            {w.howSteps.map((s: string, i: number) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <h3 className="fb-c-h3">{w.privateTitle}</h3>
          <ul className="fb-c-private">
            {w.privateLines.map((s: string, i: number) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const STYLE = `
.fb-coach { width: 100%; max-width: 1200px; margin: 0 auto; padding: 16px 16px 48px; display: grid; gap: 16px; }
.fb-cap::first-letter { text-transform: uppercase; }
.fb-c-head { display: grid; gap: 14px; align-items: center; }
@media (min-width: 760px) { .fb-c-head { grid-template-columns: 1fr minmax(300px, 400px); } }
.fb-c-kicker { margin: 0 0 6px; font: 400 10px/1.6 "Press Start 2P", monospace; color: hsl(var(--primary)); text-transform: uppercase; }
.fb-c-head h1 { font-size: clamp(30px, 6vw, 44px); font-weight: 800; }
.fb-c-sub { margin: 6px 0 0; }
.fb-c-status { margin: 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.fb-c-small { font-size: 13px; margin: 0; }
.fb-c-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (min-width: 760px) { .fb-c-tiles { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.fb-c-tile { display: grid; gap: 2px; padding: 14px; border-radius: 16px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-top: 4px solid var(--tone, hsl(var(--border))); }
.fb-c-tile b { font: 800 30px/1.05 Parkinsans, sans-serif; font-variant-numeric: tabular-nums; }
.fb-c-tile b small { font-size: 14px; font-weight: 600; color: hsl(var(--muted-foreground)); margin-left: 1px; }
.fb-c-tile b.is-text { font-size: 20px; }
.fb-c-tile span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.fb-c-tile.is-clock { background: var(--inv-night); color: var(--inv-chalk); border-color: var(--inv-night); border-top-color: var(--inv-flood); }
.fb-c-tile.is-clock b { color: var(--inv-led); }
.fb-c-tile.is-clock span, .fb-c-tile.is-clock b small { color: var(--inv-chalk-dim); }
.fb-c-tile.is-warn { border-top-color: var(--inv-fwd); }
.tone-yes { --tone: var(--inv-yes); } .tone-maybe { --tone: var(--inv-maybe); } .tone-no { --tone: var(--inv-no); } .tone-wait { --tone: var(--inv-wait); }
.fb-c-bar { display: flex; height: 12px; border-radius: 99px; overflow: hidden; gap: 2px; background: hsl(var(--muted)); }
.fb-c-bar i { background: var(--tone); transition: flex .5s ease; }

.fb-c-grid { display: grid; gap: 16px; }
@media (min-width: 900px) { .fb-c-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; } }
.fb-c-lineup .fb-pitch { max-height: 560px; }
.fb-c-stack { display: grid; gap: 16px; }
.fb-card { background: hsl(var(--card)); color: hsl(var(--card-foreground)); border: 1px solid hsl(var(--border)); border-radius: 20px; padding: 20px; display: grid; gap: 14px; align-content: start; min-width: 0; }
.fb-card h2 { font-size: 21px; font-weight: 800; }
.fb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.fb-pill { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 99px; background: color-mix(in oklab, var(--inv-yes) 18%, transparent); color: var(--inv-yes); }
.fb-c-h3 { display: block; font: 700 14px Figtree, sans-serif; margin: 4px 0 6px; }
.fb-c-warn { display: grid; gap: 4px; padding: 10px 12px; border-radius: 12px; background: color-mix(in oklab, var(--inv-maybe) 16%, transparent); font-size: 14px; }
.fb-c-heads { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.fb-c-heads div { display: grid; gap: 2px; padding: 12px; border-radius: 14px; background: hsl(var(--muted)); }
.fb-c-heads b { font: 800 30px Parkinsans, sans-serif; }
.fb-c-heads span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.fb-c-heads .is-total { background: color-mix(in oklab, hsl(var(--primary)) 14%, hsl(var(--card))); }
.fb-c-food { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.fb-c-food li { display: flex; justify-content: space-between; padding: 8px 12px; border-radius: 10px; background: hsl(var(--muted)); }
.fb-c-food b { font: 800 18px Parkinsans, sans-serif; }
.fb-c-notes { margin: 0; padding-left: 18px; display: grid; gap: 4px; }

.fb-c-table { display: grid; }
.fb-c-row { display: grid; grid-template-columns: minmax(170px, 1.3fr) 110px 120px minmax(120px, 1fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-bottom: 1px solid hsl(var(--border)); font-size: 14px; }
.fb-c-row.is-head { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: hsl(var(--muted-foreground)); padding-top: 0; }
.fb-c-row.rsvp-no { opacity: .7; }
.fb-c-player { display: flex; align-items: center; gap: 8px; min-width: 0; }
.fb-c-player > span { display: grid; min-width: 0; }
.fb-c-player small { color: hsl(var(--muted-foreground)); font-size: 12px; }
.fb-c-tag { font-style: normal; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 99px; background: color-mix(in oklab, var(--tone) 18%, transparent); color: hsl(var(--foreground)); border: 1px solid var(--tone); white-space: nowrap; }
.fb-c-msg { color: hsl(var(--foreground)); }
@media (max-width: 759px) {
  .fb-c-row { grid-template-columns: 1fr auto; gap: 4px 10px; padding: 12px 0; }
  .fb-c-row.is-head { display: none; }
  .fb-c-people, .fb-c-foodcell, .fb-c-msg { grid-column: 1 / -1; font-size: 13px; padding-left: 42px; }
  .fb-c-people { color: hsl(var(--muted-foreground)); }
}

.fb-c-wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.fb-c-note { margin: 0; padding: 16px; border-radius: 14px; background: var(--inv-night); color: var(--inv-chalk); transform: rotate(var(--r)); box-shadow: 0 8px 20px color-mix(in oklab, hsl(var(--overlay)) 20%, transparent); display: grid; gap: 10px; }
.fb-c-note blockquote { margin: 0; font: 600 16px/1.35 Figtree, sans-serif; }
.fb-c-note figcaption { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--inv-led); font-weight: 700; }

.fb-c-share-grid { display: grid; gap: 18px; }
@media (min-width: 900px) { .fb-c-share-grid { grid-template-columns: 1fr 1fr; } }
.fb-c-wa { width: 100%; font: 14px/1.45 Figtree, sans-serif; padding: 12px 14px; border-radius: 12px; border: 1px solid hsl(var(--input)); background: hsl(var(--background)); color: hsl(var(--foreground)); resize: vertical; }
.fb-c-share-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
.fb-c-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 8px 16px; border-radius: 12px; border: 1px solid transparent; background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); font: 700 14px Figtree, sans-serif; text-decoration: none; cursor: pointer; }
.fb-c-btn.is-ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.fb-c-steps, .fb-c-private { margin: 0 0 12px; padding-left: 20px; display: grid; gap: 6px; font-size: 14px; }
`
