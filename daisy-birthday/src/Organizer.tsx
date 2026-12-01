import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import type { DaisyBirthdayRepliesStore } from '../types/daisy-birthday-replies.store'
import { ART_CSS, Garden, MiniDaisy, hueVar, useReducedMotion } from './art'
import { STORE, copyText, daysUntil, longDate, replies, shortDate, time, useNow, whatsapp } from './party'
import type { Party, Reply, Rsvp, StoreStatus } from './party'

/*
 * The family's dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `daisy-birthday-replies` store, who is still to answer (its `invited` rows), people and food
 * totals for the caterer, every message for the birthday girl, and how to share the link.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Whether reply `r` answers for the invited name `name` (same name, accents and case aside). */
const answers = (r: Reply, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

/** A ring that fills as a date comes closer (`left` of `span` days). */
function Ring({ left, span, label, sub }: { left: number; span: number; label: string; sub: string }) {
  const k = Math.max(0, Math.min(1, 1 - left / span))
  const c = 2 * Math.PI * 34
  return (
    <div className="oz-ring">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="none" stroke="var(--inv-meadow-far)" strokeWidth="8" />
        <circle cx="40" cy="40" r="34" fill="none" stroke="var(--inv-stem)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * k} ${c}`} transform="rotate(-90 40 40)" />
        <text x="40" y="47" textAnchor="middle" fontFamily="var(--inv-display)" fontWeight="400" fontSize="22" fill="var(--inv-ink)">{Math.max(0, left)}</text>
      </svg>
      <div>
        <b>{label}</b>
        <span>{sub}</span>
      </div>
    </div>
  )
}

export function Organizer({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = useStore(STORE) as DaisyBirthdayRepliesStore | undefined
  const status = (useStoreStatus(STORE) ?? {}) as StoreStatus
  // Who was invited lives in the store, per visitor: guests on the link never receive it.
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const reduced = useReducedMotion()
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState(false)
  const all = React.useMemo(() => replies(data), [data])
  const tz = party.timeZone

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const add = (list: Reply[], key: 'adults' | 'kids' | 'veg' | 'gf') => list.reduce((n, r) => n + (r[key] || 0), 0)
  const adults = add(yes, 'adults')
  const kids = add(yes, 'kids')
  const people = adults + kids
  const maybePeople = add(maybe, 'adults') + add(maybe, 'kids')
  const veg = add(yes, 'veg')
  const gf = add(yes, 'gf')
  const plain = Math.max(0, people - veg - gf)
  const allergies = yes.concat(maybe).filter((r) => r.allergy)
  const messages = all.filter((r) => r.message).slice().reverse()

  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ baby: party.baby, age: party.age, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, link: link || w.linkPlaceholder, rsvp: shortDate(party.rsvpBy, locale, tz) })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], baby: party.baby, rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })

  const rows: { key: string; name: string; reply?: Reply }[] = [
    ...all.map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply : row.reply?.rsvp === filter))

  const replied = (iso: string) => (iso ? shortDate(iso, locale, tz) : '')
  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['maybe', w.rsvp.maybe, maybe.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [string, number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tilePeople({ count: people })],
    ['maybe', maybe.length, w.tileMaybe({ count: maybe.length }), w.tileMaybePeople({ count: maybePeople })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
  ]

  return (
    <div className="dz oz">
      <style>{ART_CSS + CSS}</style>
      <header className="oz-head">
        <div>
          <p className="oz-kicker">
            <svg viewBox="-14 -14 28 28" width="18" height="18" aria-hidden="true"><MiniDaisy r={11} /></svg>
            {w.kicker}
          </p>
          <h1>{party.age === 1 ? w.titleOne({ baby: party.baby }) : w.title({ baby: party.baby })}</h1>
          <p className="oz-sub">{date} · {time(party.start, locale, tz)} · {party.venue}</p>
        </div>
        <div className="oz-rings">
          <Ring left={partyDays} span={90} label={partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday} sub={shortDate(party.start, locale, tz)} />
          <Ring left={rsvpDays} span={45} label={rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed} sub={w.rsvpBy({ date: shortDate(party.rsvpBy, locale, tz) })} />
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : (key as Filter))}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </section>

      <div className="oz-grid">
        <section className="oz-card oz-garden">
          <h2>{w.gardenTitle}</h2>
          <p className="oz-line">{w.gardenLine}</p>
          <div className="oz-garden-art"><Garden plants={all.map((r) => ({ id: r.id, first: r.first, rsvp: r.rsvp, hue: r.hue }))} youLabel="" still={reduced} /></div>
        </section>

        <div className="oz-stack">
          <section className="oz-card">
            <h2>{w.peopleTitle}</h2>
            <div className="oz-people">
              <div><b>{adults}</b><span>{w.grownUps({ count: adults })}</span></div>
              <div><b>{kids}</b><span>{w.littleOnes({ count: kids })}</span></div>
              <div className="total"><b>{people}</b><span>{w.total}</span></div>
            </div>
            <div className="oz-bar" role="img" aria-label={`${w.grownUps({ count: adults })}, ${w.littleOnes({ count: kids })}`}>
              <i style={{ flexGrow: adults || 0.0001, background: 'var(--inv-stem)' }} />
              <i style={{ flexGrow: kids || 0.0001, background: 'var(--inv-pollen)' }} />
              <i style={{ flexGrow: maybePeople || 0.0001, background: 'var(--inv-meadow-far)' }} />
            </div>
            <ul className="oz-legend">
              <li><i style={{ background: 'var(--inv-stem)' }} />{w.grownUpsShort}</li>
              <li><i style={{ background: 'var(--inv-pollen)' }} />{w.littleOnesShort}</li>
              <li><i style={{ background: 'var(--inv-meadow-far)' }} />{w.ifMaybes({ count: maybePeople })}</li>
            </ul>
          </section>

          <section className="oz-card">
            <h2>{w.foodTitle}</h2>
            <p className="oz-line">{w.foodLine}</p>
            <div className="oz-food">
              <div><b>{plain}</b><span>{w.foodPlain}</span></div>
              <div><b>{veg}</b><span>{w.veg}</span></div>
              <div><b>{gf}</b><span>{w.gf}</span></div>
            </div>
            {allergies.length > 0 ? (
              <ul className="oz-allergies">
                {allergies.map((r) => (
                  <li key={r.id}><b>{r.name}</b>{r.allergy}</li>
                ))}
              </ul>
            ) : (
              <p className="oz-muted">{w.noAllergies}</p>
            )}
          </section>
        </div>
      </div>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={async () => { if (await copyText(shareText)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copy}</button>
              <a className="oz-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="oz-hint">{w.noLink}</p>}
          </div>
          <details className="oz-how" open>
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="oz-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>

      <section className="oz-card oz-list">
        <div className="oz-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="oz-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="oz-table" role="table">
          <div className="oz-tr oz-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colPeople}</span>
            <span role="columnheader">{w.colFood}</span>
            <span role="columnheader">{w.colMessage}</span>
          </div>
          {rows.map(({ key, name, reply }) => (
            <div key={key} className={`oz-tr ${reply ? '' : 'is-waiting'}`} role="row">
              <span role="cell" className="oz-who">
                <i style={{ background: reply ? hueVar(reply.hue) : 'transparent' }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: replied(reply.at) }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`oz-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : (
                  <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>
                )}
              </span>
              <span role="cell" className="oz-num">{reply && reply.rsvp !== 'no' ? (reply.kids ? w.peopleShort({ adults: reply.adults, kids: reply.kids }) : reply.adults) : '—'}</span>
              <span role="cell" className="oz-food-cell">
                {reply && reply.rsvp !== 'no' ? [reply.veg ? `${w.veg} ${reply.veg}` : '', reply.gf ? `${w.gf} ${reply.gf}` : '', reply.allergy].filter(Boolean).join(' · ') || '—' : '—'}
              </span>
              <span role="cell" className="oz-msg">{reply?.message || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
      </section>

      <section className="oz-wall">
        <h2>{w.wallTitle({ baby: party.baby })}</h2>
        <p className="oz-line">{w.wallLine}</p>
        {messages.length ? (
          <div className="oz-notes">
            {messages.map((r, i) => (
              <figure key={r.id} className="oz-note" style={{ '--tilt': `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}>
                <svg viewBox="-14 -14 28 28" width="30" height="30" aria-hidden="true"><MiniDaisy r={12} fill={hueVar(r.hue)} /></svg>
                <blockquote>{r.message}</blockquote>
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="oz-muted">{w.noMessages}</p>
        )}
      </section>
    </div>
  )
}

const CSS = `
.oz { width: 100%; max-width: 1240px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 20px) 48px; box-sizing: border-box; font-family: var(--inv-text); font-size: 15px; line-height: 1.45; color: var(--inv-ink); }
.oz * { box-sizing: border-box; }
.oz h1, .oz h2 { font-family: var(--inv-display); font-weight: 400; color: var(--inv-leaf); }
.oz h2 { margin: 0; font-size: 22px; }
.oz button, .oz a, .oz textarea { font-family: var(--inv-text); }
.oz :focus-visible { outline: 3px solid var(--inv-leaf); outline-offset: 2px; }
.oz-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 20px; padding: 28px; border-radius: 28px; background: linear-gradient(135deg, var(--inv-butter), var(--inv-meadow-far)); }
.oz-kicker { display: inline-flex; align-items: center; gap: 6px; margin: 0; padding: 4px 12px 4px 6px; border-radius: 999px; background: var(--inv-paper); font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--inv-leaf); }
.oz-kicker svg { overflow: visible; }
.oz-head h1 { margin: 10px 0 4px; font-size: clamp(32px, 5vw, 48px); line-height: 1.05; }
.oz-sub { margin: 0; color: var(--inv-soft); }
.oz-sub::first-letter { text-transform: uppercase; }
.oz-rings { display: flex; flex-wrap: wrap; gap: 12px; }
.oz-ring { display: flex; align-items: center; gap: 10px; padding: 10px 16px 10px 10px; border-radius: 20px; background: var(--inv-paper); }
.oz-ring svg { width: 64px; height: 64px; }
.oz-ring div { display: grid; }
.oz-ring b { font-size: 15px; }
.oz-ring span { font-size: 13px; color: var(--inv-soft); }
.oz-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--inv-butter); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
.oz-tile { display: grid; justify-items: start; gap: 2px; padding: 16px 18px; border: 1.5px solid var(--inv-line); border-radius: 20px; background: var(--inv-paper); color: var(--inv-ink); text-align: left; cursor: pointer; transition: border-color .2s, transform .2s var(--inv-ease); }
.oz-tile:hover { transform: translateY(-1px); }
.oz-tile.on { border-color: var(--inv-leaf); }
.oz-tile b, .oz-people b, .oz-food b { font-weight: 400; }
.oz-tile b { font-family: var(--inv-display); font-size: 40px; line-height: 1; color: var(--inv-leaf); }
.oz-tile.is-maybe b { color: var(--inv-pollen-deep); }
.oz-tile.is-no b, .oz-tile.is-none b { color: var(--inv-soft); }
.oz-tile span { font-weight: 600; }
.oz-tile small { color: var(--inv-soft); font-size: 13px; }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 16px; margin-top: 16px; }
.oz-card { padding: 22px; border-radius: 24px; background: var(--inv-paper); box-shadow: inset 0 0 0 1px var(--inv-line); }
.oz-line { margin: 4px 0 0; color: var(--inv-soft); }
.oz-muted { margin: 12px 0 0; color: var(--inv-soft); }
.oz-garden { padding-bottom: 0; overflow: hidden; }
.oz-stack { display: grid; gap: 16px; }
.oz-share { margin-top: 16px; }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-how { margin-top: 14px; }
.oz-garden-art { margin: 14px -22px 0; }
.oz-garden-art svg { display: block; width: 100%; height: auto; }
.oz-people, .oz-food { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px; }
.oz-people div, .oz-food div { display: grid; padding: 12px 14px; border-radius: 16px; background: var(--inv-meadow-far); }
.oz-people .total { background: var(--inv-butter); }
.oz-people b, .oz-food b { font-family: var(--inv-display); font-size: 30px; line-height: 1.1; color: var(--inv-leaf); }
.oz-people span, .oz-food span { font-size: 13px; font-weight: 600; color: var(--inv-soft); }
.oz-bar { display: flex; gap: 3px; height: 14px; margin-top: 16px; border-radius: 999px; overflow: hidden; }
.oz-bar i { flex-basis: 0; min-width: 0; }
.oz-legend { display: flex; flex-wrap: wrap; gap: 14px; margin: 10px 0 0; padding: 0; list-style: none; font-size: 13px; color: var(--inv-soft); }
.oz-legend li { display: inline-flex; align-items: center; gap: 6px; }
.oz-legend i { width: 10px; height: 10px; border-radius: 3px; box-shadow: inset 0 0 0 1px var(--inv-line); }
.oz-allergies { display: grid; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.oz-allergies li { display: grid; padding: 10px 14px; border-radius: 12px; background: var(--inv-butter); box-shadow: inset 3px 0 0 var(--inv-pollen-deep); }
.oz-allergies b { font-size: 13px; color: var(--inv-soft); }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 0; border-radius: 16px; background: var(--inv-meadow-far); color: var(--inv-ink); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-btn { display: inline-flex; align-items: center; padding: 10px 18px; border: 1.5px solid var(--inv-leaf); border-radius: 999px; background: var(--inv-leaf); color: var(--inv-on-leaf); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: var(--inv-leaf); }
.oz-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--inv-butter); font-size: 14px; }
.oz-how { margin-top: 12px; }
.oz-how summary { cursor: pointer; font-weight: 600; color: var(--inv-leaf); }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.oz-list { margin-top: 16px; }
.oz-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { padding: 6px 12px; border: 0; border-radius: 999px; background: var(--inv-meadow-far); color: var(--inv-ink); font-size: 13px; font-weight: 600; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: var(--inv-leaf); color: var(--inv-on-leaf); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 14px; }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.3fr) 120px 110px minmax(120px, 1fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid var(--inv-line); }
.oz-th { border-top: 0; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--inv-soft); }
.oz-tr.is-waiting { color: var(--inv-soft); }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; font-style: normal; font-weight: 800; font-size: 13px; color: var(--inv-block-ink); box-shadow: inset 0 0 0 1.5px var(--inv-petal-edge); }
.oz-tr.is-waiting .oz-who i { color: var(--inv-soft); box-shadow: inset 0 0 0 1.5px var(--inv-line); }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: var(--inv-soft); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 600; text-decoration: none; }
.oz-chip.is-yes { background: var(--inv-leaf); color: var(--inv-on-leaf); }
.oz-chip.is-maybe { background: var(--inv-butter); color: var(--inv-pollen-deep); box-shadow: inset 0 0 0 1px var(--inv-pollen); }
.oz-chip.is-no { background: var(--inv-meadow-far); color: var(--inv-soft); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px var(--inv-leaf); color: var(--inv-leaf); }
.oz-num, .oz-food-cell { font-size: 14px; }
.oz-msg { font-size: 14px; color: var(--inv-soft); font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.oz-empty { padding: 12px 4px; }
.oz-wall { margin-top: 28px; }
.oz-wall h2 { font-size: 28px; }
.oz-notes { columns: 3 260px; column-gap: 16px; margin-top: 16px; }
.oz-note { break-inside: avoid; margin: 0 0 16px; padding: 18px 18px 14px; border-radius: 18px; background: var(--inv-paper); box-shadow: 0 14px 30px -24px var(--inv-shadow), inset 0 0 0 1px var(--inv-line); transform: rotate(var(--tilt)); }
.oz-note svg { overflow: visible; }
.oz-note blockquote { margin: 8px 0 0; font-family: var(--inv-display); font-size: 18px; line-height: 1.35; color: var(--inv-ink); }
.oz-note figcaption { margin-top: 10px; font-size: 13px; font-weight: 600; color: var(--inv-leaf); }
@media (max-width: 860px) {
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-tiles { grid-template-columns: repeat(2, 1fr); }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'num num' 'food food' 'msg msg'; gap: 4px 12px; padding: 12px 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3) { grid-area: num; padding-left: 42px; }
  .oz-tr > :nth-child(4) { grid-area: food; padding-left: 42px; }
  .oz-tr > :nth-child(5) { grid-area: msg; padding-left: 42px; }
  .oz-tr .oz-num:empty, .oz-tr .oz-msg:empty { display: none; }
  .oz-head { padding: 22px 18px; }
}
`
