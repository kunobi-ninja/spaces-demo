import * as React from 'react'
import { SlotIcon } from './art'
import { claimsBySlot, copyText, daysUntil, kilos, longDate, meatSum, replies, shortDate, time, useLiveFeed, useNow, useSignupsStore, whatsapp } from './party'
import type { Party, Reply, Rsvp } from './party'

/*
 * The hosts' dashboard, on the same page as the invitation: the Space's own people see it in Kunobi,
 * and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `asado-potluck-signups` store, who is still to answer (its `invited` rows), the headcount, how much
 * meat to buy, what is still missing on the board, the guests' notes and how to share the link.
 * It follows the app's theme (light or dark); only the slot doodles echo the invitation.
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

export function Organizer({ party, w: words, locale }: { party: Party; w: W; locale: string }) {
  const w = words.org as W
  const { data, status } = useSignupsStore()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState('')
  const all = React.useMemo(() => replies(data), [data])
  const live = status.status === 'open'
  const feed = useLiveFeed(all, live)
  const copy = async (key: string, text: string) => { if (await copyText(text)) { setCopied(key); setTimeout(() => setCopied((k) => (k === key ? '' : k)), 1800) } }
  const claims = React.useMemo(() => claimsBySlot(all), [all])
  const tz = party.timeZone

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const add = (list: Reply[], key: 'adults' | 'kids' | 'veg') => list.reduce((n, r) => n + (r[key] || 0), 0)
  const adults = add(yes, 'adults')
  const kids = add(yes, 'kids')
  const veg = add(yes, 'veg')
  const people = adults + kids
  const maybePeople = add(maybe, 'adults') + add(maybe, 'kids')
  const notes = all.filter((r) => r.note).slice().reverse()

  const meatSlot = party.slots.find((s) => s.id === party.meat.slot)
  const meatTakers = (claims[party.meat.slot] ?? []).filter((r) => r.rsvp === 'yes')
  const meat = meatSum(party, { adults, kids, veg }, meatTakers.length)
  const meatShare = meat.grams ? Math.min(1, meat.promised / meat.grams) : 1

  const slotRows = party.slots.map((slot) => {
    const takers = claims[slot.id] ?? []
    return { slot, takers, left: Math.max(0, slot.need - takers.length) }
  }).sort((a, b) => b.left - a.left)
  const stillMissing = slotRows.filter((s) => s.left > 0)

  const day = shortDate(party.start, locale, tz)
  const butcherText = w.butcherText({ date: day, kg: kilos(meat.missing, locale), people: meat.meaters })
  const missingText = [w.missingText({ date: day }), ...stillMissing.map(({ slot, left }) => `- ${slot.title}: ${w.missingSpots({ count: left })}`)].join('\n')
  const ring: [string, number][] = [['yes', yes.length], ['maybe', maybe.length], ['no', no.length], ['none', waiting.length]]
  const ringTotal = Math.max(1, ring.reduce((n, [, v]) => n + v, 0))
  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const rsvp = shortDate(party.rsvpBy, locale, tz)
  const link = party.inviteLink.trim() || w.linkPlaceholder
  const shareText = w.shareMessage({ venue: party.venue, date: `${date}, ${time(party.start, locale, tz)}`, rsvp, link })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], venue: party.venue, rsvp, link })
  const slotTitle = (id: string) => party.slots.find((s) => s.id === id)?.title ?? id

  const rows: { key: string; name: string; reply?: Reply }[] = [
    ...all.map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply : row.reply?.rsvp === filter))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['maybe', w.rsvp.maybe, maybe.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [Filter, number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tilePeople({ count: people })],
    ['maybe', maybe.length, w.tileMaybe({ count: maybe.length }), w.tileMaybePeople({ count: maybePeople })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
  ]

  return (
    <div className="op">
      <style>{CSS}</style>
      <header className="op-head">
        <div>
          <p className="op-kicker">{w.kicker}</p>
          <h1>{party.title}</h1>
          <p className="op-sub"><span className="op-cap">{date}</span>, {time(party.start, locale, tz)}. {party.venue}</p>
        </div>
        <div className="op-big">
          <p className="is-main"><b>{people}</b><span>{w.bigPeople({ count: people })}</span></p>
          <p><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday}</span></p>
          <p><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span></p>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="op-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="op-card op-replies" aria-label={w.repliesTitle}>
        <div className="op-card-head">
          <h2>{w.repliesTitle}</h2>
          {live && <span className="op-live"><i aria-hidden="true" />{w.live}</span>}
        </div>
        <div className="op-replies-body">
          <svg className="op-ring" viewBox="0 0 120 120" role="img" aria-label={w.ringLabel({ yes: yes.length, maybe: maybe.length, no: no.length, waiting: waiting.length })}>
            <circle cx="60" cy="60" r="46" className="op-ring-track" />
            {(() => {
              let at = 0
              const c = 2 * Math.PI * 46
              return ring.map(([key, v]) => {
                const len = (v / ringTotal) * c
                const seg = v ? <circle key={key} cx="60" cy="60" r="46" className={`op-ring-seg is-${key}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-at} /> : null
                at += len
                return seg
              })
            })()}
            <text x="60" y="58" textAnchor="middle" className="op-ring-n">{all.length}</text>
            <text x="60" y="76" textAnchor="middle" className="op-ring-of">{w.ringOf({ count: invited.length || all.length })}</text>
          </svg>
          <div className="op-tiles">
            {tiles.map(([key, n, label, sub]) => (
              <button key={key} type="button" className={`op-tile is-${key} ${filter === key ? 'on' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(filter === key ? 'all' : key)}>
                <b><i className={`op-swatch is-${key}`} aria-hidden="true" />{n}</b>
                <span>{label}</span>
                {sub && <small>{sub}</small>}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="op-grid">
        <section className="op-card">
          <h2>{w.headTitle}</h2>
          <p className="op-line">{w.headLine}</p>
          <div className="op-nums">
            <div><b>{adults}</b><span>{w.adults}</span></div>
            <div><b>{kids}</b><span>{w.kids}</span></div>
            <div><b>{veg}</b><span>{w.veg}</span></div>
            <div className="total"><b>{people}</b><span>{w.total}</span></div>
          </div>
          <p className="op-muted">{w.ifMaybes({ count: maybePeople })}</p>
        </section>

        <section className="op-card op-meat">
          <h2>{w.meatTitle}</h2>
          <p className="op-line">{w.meatLine({ adult: party.meat.perAdultGrams, kid: party.meat.perKidGrams })}</p>
          <div className="op-meat-nums">
            <div><span>{w.meatNeed}</span><b>{w.kg({ value: kilos(meat.grams, locale) })}</b><small>{w.meatPeople({ count: meat.meaters })}</small></div>
            <div><span>{w.meatPromised}</span><b>{w.kg({ value: kilos(meat.promised, locale) })}</b><small>{w.meatBy({ count: meatTakers.length })}{meatSlot?.kg ? ` × ${kilos(meatSlot.kg * 1000, locale)} kg` : ''}</small></div>
            <div className={meat.missing ? 'is-missing' : 'is-ok'}><span>{w.meatMissing}</span><b>{w.kg({ value: kilos(meat.missing, locale) })}</b></div>
          </div>
          <div className="op-bar" role="img" aria-label={`${w.meatPromised}: ${kilos(meat.promised, locale)} / ${kilos(meat.grams, locale)} kg`}>
            <i style={{ width: `${meatShare * 100}%` }} />
          </div>
          <p className="op-muted">{meat.missing ? w.meatChange : w.meatOk}</p>
          {meat.missing > 0 && <button type="button" className="op-btn op-copy" onClick={() => copy('butcher', butcherText)}>{copied === 'butcher' ? w.copied : w.copyButcher}</button>}
        </section>
      </div>

      <section className="op-card op-missing">
        <div className="op-card-head">
          <h2>{w.missingTitle}</h2>
          {stillMissing.length > 0 && <button type="button" className="op-btn ghost" onClick={() => copy('missing', missingText)}>{copied === 'missing' ? w.copied : w.copyMissing}</button>}
        </div>
        <p className="op-line">{stillMissing.length ? w.missingLine : w.allCovered}</p>
        <ul className="op-slots">
          {slotRows.map(({ slot, takers, left }) => (
            <li key={slot.id} className={left ? 'is-open' : 'is-done'}>
              <span className="op-slot-icon"><SlotIcon id={slot.id} size={30} /></span>
              <div className="op-slot-main">
                <b>{slot.title}</b>
                <span className="op-slot-who">{takers.map((r) => r.first + (r.rsvp === 'maybe' ? '?' : '')).join(', ') || '—'}</span>
                <span className="op-pips" aria-hidden="true">
                  {Array.from({ length: Math.max(slot.need, takers.length) }, (_, k) => <i key={k} className={`${k < takers.length ? 'on' : ''} ${k < takers.length && feed.fresh.includes(`${takers[k].id}:${slot.id}`) ? 'is-fresh' : ''}`} />)}
                </span>
              </div>
              <div className="op-slot-side">
                <em>{left ? w.missingSpots({ count: left }) : w.covered}</em>
                {left > 0 && <a className="op-mini" href={whatsapp(w.askMessage({ slot: slot.title.toLowerCase(), link }))} target="_blank" rel="noreferrer">{w.askGroup}</a>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="op-card op-list">
        <div className="op-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="op-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="op-table" role="table">
          <div className="op-tr op-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colPeople}</span>
            <span role="columnheader">{w.colBrings}</span>
            <span role="columnheader">{w.colNote}</span>
          </div>
          {rows.map(({ key, name, reply }) => (
            <div key={key} className={`op-tr ${reply ? '' : 'is-waiting'}`} role="row">
              <span role="cell" className="op-who">
                <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`op-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : <a className="op-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="op-small">
                {reply && reply.rsvp !== 'no' ? [reply.kids ? w.peopleShort({ adults: reply.adults, kids: reply.kids }) : String(reply.adults), reply.veg ? w.vegShort({ count: reply.veg }) : ''].filter(Boolean).join(', ') : '—'}
              </span>
              <span role="cell" className="op-small">{reply && reply.rsvp !== 'no' ? reply.brings.map(slotTitle).join(', ') || '—' : '—'}</span>
              <span role="cell" className="op-note-cell">{reply?.note || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="op-muted">{w.nobody}</p>}
        </div>
      </section>

      <div className="op-grid">
        <section className="op-card">
          <h2>{w.notesTitle}</h2>
          <p className="op-line">{w.notesLine}</p>
          {notes.length ? (
            <ul className="op-notes">
              {notes.map((r) => (
                <li key={r.id}><p>{r.note}</p><b>{r.name}</b></li>
              ))}
            </ul>
          ) : (
            <p className="op-muted">{w.noNotes}</p>
          )}
        </section>

        <section className="op-card">
          <h2>{w.shareTitle}</h2>
          <p className="op-line">{w.shareLine}</p>
          <textarea className="op-message" readOnly value={shareText} aria-label={w.shareTitle} rows={8} />
          <div className="op-actions">
            <button type="button" className="op-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
            <a className="op-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
          </div>
          {!party.inviteLink.trim() && <p className="op-hint">{w.noLink}</p>}
          <details className="op-how">
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="op-muted">{w.howPrivate}</p>
          </details>
        </section>
      </div>
      <div className="op-toast-slot" aria-live="polite">
        {feed.events.length > 0 && (() => {
          const e = feed.events[feed.events.length - 1]
          return (
            <p key={e.key} className="op-toast">
              <SlotIcon id={e.slots[0] ?? 'star'} size={28} />
              <span>
                <b>{e.kind === 'new' ? words.toastNew({ name: e.first }) : words.toastBrings({ name: e.first, what: e.slots.map(slotTitle).join(', ') })}</b>
                {e.kind === 'new' && e.slots.length > 0 && <small>{words.toastWith({ what: e.slots.map(slotTitle).join(', ') })}</small>}
              </span>
            </p>
          )
        })()}
      </div>
    </div>
  )
}

const CSS = `
.op { --op-accent: color-mix(in oklab, hsl(var(--warning)) 55%, hsl(var(--destructive))); --op-accent-soft: color-mix(in oklab, var(--op-accent) 14%, hsl(var(--card))); width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 48px; box-sizing: border-box; font-family: 'Atkinson Hyperlegible', system-ui, sans-serif; font-size: 15px; line-height: 1.45; color: hsl(var(--foreground)); }
.op * { box-sizing: border-box; }
.op h1, .op h2 { margin: 0; font-family: 'Cabin Sketch', 'Atkinson Hyperlegible', sans-serif; font-weight: 700; color: hsl(var(--foreground)); }
.op h2 { font-size: 24px; line-height: 1.1; }
.op button, .op a, .op textarea { font-family: inherit; }
.op :focus-visible { outline: 3px solid var(--op-accent); outline-offset: 2px; }
.op-cap { text-transform: capitalize; }
.op-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 18px; padding: 24px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); border-top: 6px solid var(--op-accent); }
.op-kicker { margin: 0; font-size: 14px; font-weight: 700; color: var(--op-accent); }
.op-head h1 { margin: 6px 0 4px; font-size: clamp(32px, 5vw, 46px); line-height: 1.02; }
.op-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.op-big { display: flex; gap: 28px; }
.op-big p { display: grid; gap: 4px; margin: 0; min-width: 84px; }
.op-big b { font-family: 'Cabin Sketch', sans-serif; font-size: 46px; line-height: .9; color: hsl(var(--muted-foreground)); }
.op-big .is-main b { font-size: 68px; color: var(--op-accent); }
.op-big span { max-width: 14ch; font-size: 13px; font-weight: 700; line-height: 1.25; color: hsl(var(--muted-foreground)); }
.op-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.op-live { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: hsl(var(--success)); }
.op-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.op-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; opacity: .5; }
@media (prefers-reduced-motion: no-preference) { .op-live i::after { animation: op-ping 1.8s ease-out infinite; } .op-pips i.is-fresh { animation: op-pop .7s cubic-bezier(.22,1,.36,1); } }
@keyframes op-ping { from { transform: scale(.5); opacity: .7; } to { transform: scale(1.6); opacity: 0; } }
@keyframes op-pop { 0% { transform: scale(.2); } 60% { transform: scale(1.4); } 100% { transform: none; } }
@keyframes op-toast-in { from { transform: translateY(24px); } to { transform: none; } }
.op-replies { margin-top: 14px; }
.op-replies-body { display: grid; grid-template-columns: 168px 1fr; gap: 24px; align-items: center; margin-top: 12px; }
.op-ring { width: 168px; height: 168px; }
.op-ring circle { fill: none; stroke-width: 14; }
.op-ring-track { stroke: hsl(var(--muted)); }
.op-ring-seg { transform: rotate(-90deg); transform-origin: 60px 60px; transition: stroke-dasharray .6s; }
.op-ring-seg.is-yes { stroke: hsl(var(--success)); } .op-swatch.is-yes { background: hsl(var(--success)); }
.op-ring-seg.is-maybe { stroke: hsl(var(--warning)); } .op-swatch.is-maybe { background: hsl(var(--warning)); }
.op-ring-seg.is-no { stroke: hsl(var(--muted-foreground) / .45); } .op-swatch.is-no { background: hsl(var(--muted-foreground) / .45); }
.op-ring-seg.is-none { stroke: hsl(var(--border)); } .op-swatch.is-none { background: hsl(var(--border)); }
.op-ring-n { font-family: 'Cabin Sketch', sans-serif; font-size: 36px; font-weight: 700; fill: hsl(var(--foreground)); }
.op-ring-of { font-size: 9px; fill: hsl(var(--muted-foreground)); }
.op-swatch { display: inline-block; width: 10px; height: 10px; margin-right: 8px; border-radius: 3px; }
.op-copy { margin-top: 14px; }
.op-toast-slot { position: fixed; left: 0; right: 0; bottom: 16px; z-index: 50; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
.op-toast { display: flex; align-items: center; gap: 12px; margin: 0; padding: 10px 18px 10px 12px; max-width: 380px; border-radius: 14px; background: hsl(var(--popover, var(--card))); color: hsl(var(--popover-foreground, var(--card-foreground))); box-shadow: 0 18px 30px -14px hsl(var(--foreground) / .35), 0 0 0 1px hsl(var(--border)); }
.op-toast > svg { flex: none; --as-board: hsl(var(--card)); color: var(--op-accent); }
.op-toast span { display: grid; line-height: 1.25; }
.op-toast small { color: hsl(var(--muted-foreground)); }
.op-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--op-accent-soft); }
.op-tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.op-tile { display: grid; justify-items: start; gap: 2px; min-height: 44px; padding: 12px 14px; border: 1.5px solid hsl(var(--border)); border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; }
.op-tile.on { border-color: var(--op-accent); }
.op-tile b { display: flex; align-items: center; font-family: 'Cabin Sketch', sans-serif; font-size: 34px; line-height: 1; color: var(--op-accent); }
.op-tile.is-maybe b { color: hsl(var(--warning)); }
.op-tile.is-no b, .op-tile.is-none b { color: hsl(var(--muted-foreground)); }
.op-tile span { font-weight: 700; }
.op-tile small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.op-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 14px; align-items: start; }
.op-card { padding: 20px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.op > .op-card { margin-top: 14px; }
.op-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.op-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.op-nums { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 14px; }
.op-nums div, .op-meat-nums div { display: grid; padding: 10px 12px; border-radius: 14px; background: hsl(var(--muted)); }
.op-nums .total { background: var(--op-accent-soft); }
.op-nums b { font-family: 'Cabin Sketch', sans-serif; font-size: 30px; line-height: 1.05; }
.op-nums span { font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.op-meat-nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px; }
.op-meat-nums span { font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.op-meat-nums b { font-family: 'Cabin Sketch', sans-serif; font-size: 28px; line-height: 1.1; }
.op-meat-nums small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.op-meat-nums .is-missing { background: var(--op-accent-soft); }
.op-meat-nums .is-missing b { color: var(--op-accent); }
.op-meat-nums .is-ok b { color: hsl(var(--success)); }
.op-bar { height: 12px; margin-top: 14px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.op-bar i { display: block; height: 100%; border-radius: 999px; background: var(--op-accent); transition: width .4s ease; }
.op-slots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; margin: 12px 0 0; padding: 0; list-style: none; }
.op-slots li { display: grid; grid-template-columns: 34px 1fr auto; gap: 10px; align-items: center; padding: 10px 0; border-top: 1px solid hsl(var(--border)); }
.op-slot-icon { --as-board: hsl(var(--card)); color: var(--op-accent); }
.op-slots li.is-done .op-slot-icon { color: hsl(var(--success)); }
.op-slot-main { display: grid; min-width: 0; }
.op-slot-who { font-size: 13px; color: hsl(var(--muted-foreground)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.op-pips { display: flex; gap: 4px; margin-top: 4px; }
.op-pips i { width: 16px; height: 6px; border-radius: 3px; background: hsl(var(--muted)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.op-pips i.on { background: hsl(var(--success)); box-shadow: none; }
.op-slot-side { display: grid; justify-items: end; gap: 4px; }
.op-slot-side em { font-style: normal; font-size: 13px; font-weight: 700; color: var(--op-accent); white-space: nowrap; }
.op-slots li.is-done em { color: hsl(var(--success)); }
.op-mini { display: inline-flex; align-items: center; min-height: 44px; font-size: 13px; font-weight: 700; color: hsl(var(--foreground)); text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; }
.op-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.op-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.op-tabs button { min-height: 44px; padding: 0 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 700; cursor: pointer; }
.op-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.op-tabs small { opacity: .7; }
.op-table { margin-top: 12px; }
.op-tr { display: grid; grid-template-columns: minmax(170px, 1.3fr) 110px 120px minmax(120px, 1.2fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.op-th { border-top: 0; font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.op-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.op-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.op-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; background: var(--op-accent-soft); font-style: normal; font-weight: 700; font-size: 13px; color: hsl(var(--foreground)); }
.op-tr.is-waiting .op-who i { background: transparent; box-shadow: inset 0 0 0 1.5px hsl(var(--border)); color: hsl(var(--muted-foreground)); }
.op-who span { display: grid; min-width: 0; }
.op-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.op-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.op-chip { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 700; text-decoration: none; }
.op-chip.is-yes { background: hsl(var(--success) / .16); color: hsl(var(--success)); }
.op-chip.is-maybe { background: hsl(var(--warning) / .18); color: color-mix(in oklab, hsl(var(--warning)) 65%, hsl(var(--foreground))); }
.op-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.op-chip.is-none { min-height: 44px; padding: 0 16px; box-shadow: inset 0 0 0 1.5px var(--op-accent); color: var(--op-accent); }
.op-small { font-size: 14px; }
.op-note-cell { font-size: 14px; color: hsl(var(--muted-foreground)); font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.op-notes { display: grid; gap: 10px; margin: 12px 0 0; padding: 0; list-style: none; }
.op-notes li { padding: 12px 14px; border-radius: 14px; background: hsl(var(--muted)); }
.op-notes p { margin: 0; }
.op-notes b { display: block; margin-top: 4px; font-size: 13px; color: hsl(var(--muted-foreground)); }
.op-message { width: 100%; margin-top: 12px; padding: 12px; border: 1px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.op-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.op-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 18px; border: 1.5px solid hsl(var(--foreground)); border-radius: 999px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.op-btn.ghost { background: transparent; color: hsl(var(--foreground)); }
.op-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--op-accent-soft); font-size: 14px; }
.op-how { margin-top: 14px; }
.op-how summary { cursor: pointer; font-weight: 700; }
.op-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
@media (max-width: 860px) {
  .op-grid, .op-slots { grid-template-columns: 1fr; }
  .op-nums { grid-template-columns: repeat(2, 1fr); }
  .op-th { display: none; }
  .op-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'num num' 'brings brings' 'note note'; gap: 4px 12px; padding: 12px 4px; }
  .op-tr > :nth-child(1) { grid-area: who; }
  .op-tr > :nth-child(2) { grid-area: reply; }
  .op-tr > :nth-child(3) { grid-area: num; padding-left: 42px; }
  .op-tr > :nth-child(4) { grid-area: brings; padding-left: 42px; }
  .op-tr > :nth-child(5) { grid-area: note; padding-left: 42px; }
  .op-tr .op-note-cell:empty { display: none; }
  .op-head { padding: 20px 16px; }
  .op-big { width: 100%; justify-content: space-between; gap: 12px; }
  .op-big .is-main b { font-size: 56px; }
  .op-replies-body { grid-template-columns: 1fr; justify-items: center; }
  .op-replies-body .op-tiles { width: 100%; }
}
@media (max-width: 420px) {
  .op-meat-nums { grid-template-columns: 1fr 1fr; }
  .op-meat-nums div:last-child { grid-column: span 2; }
}
`
