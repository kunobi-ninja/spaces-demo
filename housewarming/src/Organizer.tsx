import * as React from 'react'
import { ART_CSS, Flat, Glyph } from './art'
import { Fridge } from './Invitation'
import { WISH_ROOMS, ago, copyText, daysUntil, longDate, replies, shortDate, time, useLive, useLiveFeed, useNow, useReducedMotion, useRsvp, whatsapp } from './party'
import type { Coming, LiveEvent, NoteColor, Party, Reply } from './party'

/*
 * The hosts' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `housewarming-rsvp` store, the headcount, who claimed which gift, how many plants are on their
 * way, every note on the fridge with its author, who is still to answer (the `invited` rows) with
 * a WhatsApp reminder, and how to share the link.
 */

type W = Record<string, any>
type Filter = 'all' | Coming | 'none'

// Accents stripped by hand: `String.normalize` (like `localeCompare`) hangs Kunobi's review frame.
const PLAIN: Record<string, string> = { á: 'a', à: 'a', ä: 'a', â: 'a', ã: 'a', é: 'e', è: 'e', ë: 'e', ê: 'e', í: 'i', ì: 'i', ï: 'i', î: 'i', ó: 'o', ò: 'o', ö: 'o', ô: 'o', õ: 'o', ú: 'u', ù: 'u', ü: 'u', û: 'u', ñ: 'n', ç: 'c' }
const normalize = (s: string) => s.toLowerCase().replace(/[áàäâãéèëêíìïîóòöôõúùüûñç]/g, (c) => PLAIN[c] ?? c).replace(/\s+/g, ' ').trim()
const answers = (r: Reply, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return !!a && (a === b || a.includes(b) || b.includes(a))
}

/** What just happened, with the guest's name (the hosts see names). */
const eventText = (e: LiveEvent, w: W, gift: (id: string) => string) =>
  e.kind === 'gift' ? w.evGift({ name: e.first, gift: gift(e.gift) }) : e.kind === 'note' ? w.evNote({ name: e.first }) : e.kind === 'plant' ? w.evPlant({ name: e.first }) : e.kind === 'joined' && e.coming === 'yes' ? w.evComing({ name: e.first }) : e.kind === 'joined' ? w.evReplied({ name: e.first }) : w.evChanged({ name: e.first })

export function Organizer({ party, w, wishRooms, locale }: { party: Party; w: W; wishRooms: Record<string, string>; locale: string }) {
  const { data, status } = useRsvp()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const reduced = useReducedMotion()
  const live = useLive()
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState('')
  const all = React.useMemo(() => replies(data).filter((r) => r.first), [data])
  const { events, fresh } = useLiveFeed(all, data !== undefined)
  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }
  const tz = party.timeZone

  const by = (c: Coming) => all.filter((x) => x.coming === c)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const people = yes.reduce((n, r) => n + r.people, 0)
  const maybePeople = maybe.reduce((n, r) => n + r.people, 0)
  const planters = all.filter((r) => r.plant && r.coming !== 'no')
  const notes = all.filter((r) => r.note).slice().reverse()
  const claimedBy = (id: string) => all.find((r) => r.gift === id && r.coming !== 'no')
  const claimed = party.wishlist.filter((g) => claimedBy(g.id)).length

  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ hosts: party.hosts, date: `${date}, ${time(party.start, locale, tz)}`, street: party.street, rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], hosts: party.hosts, rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })
  const giftName = (id: string) => party.wishlist.find((g) => g.id === id)?.name ?? ''
  const shopText = w.shopText({ hosts: party.hosts, date: `${date}, ${time(party.start, locale, tz)}`, street: party.street, people, maybe: maybePeople, plants: planters.length, gifts: claimed, total: party.wishlist.length })

  const rows: { key: string; name: string; reply?: Reply }[] = [
    ...all.map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply : row.reply?.coming === filter))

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
    <div className={`hw oz ${live ? 'hw-live' : ''}`}>
      <style>{ART_CSS + CSS}</style>
      <header className="oz-head">
        <div className="oz-head-text">
          <p className="oz-kicker"><Glyph name="key" size={15} />{w.kicker}</p>
          <h1>{w.title({ hosts: party.hosts })}</h1>
          <p className="oz-sub"><span className="oz-cap">{date}</span> · {time(party.start, locale, tz)} · {party.street}</p>
          <p className="oz-ticker" aria-live="polite">
            {status.status === 'open' && <span className="hw-live-dot"><i aria-hidden="true" />{w.live}</span>}
            <span key={events[0]?.key ?? 'idle'} className={events[0] ? 'is-news' : ''}>{events[0] ? `${eventText(events[0], w, giftName)} · ${ago(events[0].at, now, w)}` : w.liveIdle}</span>
          </p>
          <div className="oz-dates">
            <div className="is-main"><b>{people}</b><span>{w.headLine({ count: people })}</span><small>{w.ifMaybes({ count: maybePeople })}</small></div>
            <div><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday}</span></div>
            <div><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span><small>{w.rsvpBy({ date: shortDate(party.rsvpBy, locale, tz) })}</small></div>
          </div>
        </div>
        <div className="oz-head-art"><Flat still={reduced} notes={notes.map((n) => (n.color || 'butter') as NoteColor)} /></div>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </section>

      <div className="oz-grid">
        <section className="oz-card">
          <h2><Glyph name="people" size={20} />{w.headTitle}</h2>
          <div className="oz-big">
            <b>{people}</b>
            <span>{w.headLine({ count: people })}</span>
          </div>
          <div className="oz-bar" role="img" aria-label={`${w.headLine({ count: people })}, ${w.ifMaybes({ count: maybePeople })}`}>
            <i style={{ flexGrow: people || 0.0001, background: 'var(--hw-accent)' }} />
            <i style={{ flexGrow: maybePeople || 0.0001, background: 'var(--hw-lilac)' }} />
          </div>
          <ul className="oz-legend">
            <li><i style={{ background: 'var(--hw-accent)' }} />{w.sure({ count: people })}</li>
            <li><i style={{ background: 'var(--hw-lilac)' }} />{w.ifMaybes({ count: maybePeople })}</li>
          </ul>
          <div className="oz-ready">
            <h3>{w.shopTitle}</h3>
            <p>{shopText}</p>
            <button type="button" className="oz-btn ghost" onClick={() => copy('shop', shopText)}><Glyph name={copied === 'shop' ? 'check' : 'copy'} size={16} />{copied === 'shop' ? w.copied : w.copyShop}</button>
          </div>
        </section>

        <section className="oz-card">
          <h2><Glyph name="plant" size={20} />{w.plantsTitle}</h2>
          <div className="oz-big">
            <b>{planters.length}</b>
            <span>{w.plantsLine({ count: planters.length })}</span>
          </div>
          <div className="oz-pots" aria-hidden="true">
            {planters.map((r, i) => (
              <svg key={r.id} viewBox="0 0 32 40" width="32" height="40" style={{ '--d': `${i * 0.08}s` } as React.CSSProperties}>
                <ellipse cx="11" cy="14" rx="6" ry="10" transform="rotate(-25 11 14)" style={{ fill: 'var(--hw-sage-deep)' }} />
                <ellipse cx="21" cy="13" rx="6" ry="10" transform="rotate(25 21 13)" style={{ fill: 'var(--hw-leaf)' }} />
                <path d="M6 24h20l-3 15H9Z" style={{ fill: r.coming === 'maybe' ? 'var(--hw-lilac)' : 'var(--hw-terracotta)' }} />
              </svg>
            ))}
          </div>
          {planters.length > 0 ? <p className="oz-muted">{planters.map((r) => r.first).join(', ')}</p> : <p className="oz-muted">{w.noPlants}</p>}
        </section>
      </div>

      <section className="oz-card oz-gifts">
        <div className="oz-row-head">
          <h2><Glyph name="gift" size={20} />{w.giftsTitle}</h2>
          <p className="oz-pill">{w.giftsCount({ count: claimed, total: party.wishlist.length })}</p>
        </div>
        <p className="oz-line">{w.giftsLine}</p>
        <div className="oz-gift-rooms">
          {WISH_ROOMS.filter((r) => party.wishlist.some((g) => g.room === r)).map((room) => (
            <div key={room}>
              <h3>{wishRooms[room]}</h3>
              <ul>
                {party.wishlist.filter((g) => g.room === room).map((g) => {
                  const who = claimedBy(g.id)
                  return (
                    <li key={g.id} className={`${who ? 'is-claimed' : ''} ${who && fresh.has(who.id) ? 'is-fresh' : ''}`}>
                      <span>{g.name}</span>
                      {who ? <b>{who.name}{who.coming === 'maybe' ? ` · ${w.rsvp.maybe}` : ''}</b> : <em>{w.free}</em>}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="oz-fridge">
        <div>
          <h2><Glyph name="note" size={20} />{w.fridgeTitle}</h2>
          <p className="oz-line">{w.fridgeLine}</p>
        </div>
        <Fridge notes={notes.map((r) => ({ id: r.id, color: r.color || 'butter', text: r.note, by: r.name, fresh: fresh.has(r.id) }))} w={w} empty={w.noNotes} />
      </section>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={() => copy('share', shareText)}><Glyph name={copied === 'share' ? 'check' : 'copy'} size={16} />{copied === 'share' ? w.copied : w.copy}</button>
              <a className="oz-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer"><Glyph name="chat" size={16} />{w.openWhatsapp}</a>
            </div>
            {!link && <p className="oz-hint">{w.noLink}</p>}
          </div>
          <details className="oz-how" open>
            <summary>{w.howTitle}</summary>
            <ol>{(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}</ol>
            <p className="oz-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>

      <section className="oz-card oz-list">
        <div className="oz-row-head">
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
            <span role="columnheader">{w.colBringing}</span>
            <span role="columnheader">{w.colNote}</span>
          </div>
          {rows.map(({ key, name, reply }) => (
            <div key={key} className={`oz-tr ${reply ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-fresh' : ''}`} role="row">
              <span role="cell" className="oz-who">
                <i style={{ background: reply?.color ? `var(--hw-note-${reply.color})` : reply ? 'var(--hw-accent-wash)' : 'transparent' }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`oz-chip is-${reply.coming}`}>{w.rsvp[reply.coming]}</em> : <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="oz-num">{reply && reply.coming !== 'no' ? w.people({ count: reply.people }) : '—'}</span>
              <span role="cell" className="oz-bring">{reply && reply.coming !== 'no' ? [reply.gift ? giftName(reply.gift) : '', reply.plant ? w.aPlant : ''].filter(Boolean).join(' · ') || '—' : '—'}</span>
              <span role="cell" className="oz-msg">{reply?.note || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
      </section>
    </div>
  )
}

const CSS = `
.oz-ticker { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0 0; font-size: 14px; color: var(--hw-soft); }
.oz-ticker .hw-live-dot { margin-left: 0; }
.oz-ticker .is-news { color: var(--hw-ink); font-weight: 700; }
.hw-live .oz-ticker .is-news { animation: hw-in .45s var(--hw-ease); }
.oz-ready { margin-top: 16px; padding: 14px 16px; border-radius: 16px; border: 1.5px dashed var(--hw-line); }
.oz-ready h3 { margin: 0; font-size: 15px; }
.oz-ready p { margin: 4px 0 10px; color: var(--hw-soft); font-size: 14px; }
.hw-live .oz-tr.is-fresh, .hw-live .oz-gift-rooms li.is-fresh { animation: oz-flash 1.6s ease-out; }
@keyframes oz-flash { from { background-color: var(--hw-accent-wash); } }
.hw-live-dot { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px 3px 7px; border-radius: 999px; background: var(--hw-accent-wash); color: var(--hw-accent); font-size: 12px; font-weight: 800; }
.hw-live-dot i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.hw-live-dot i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; animation: hw-ping 1.8s ease-out infinite; }
@keyframes hw-ping { from { transform: scale(.4); opacity: .9; } to { transform: scale(1.4); opacity: 0; } }
@keyframes hw-in { from { transform: translateY(6px); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .hw-live-dot i::after, .oz-ticker .is-news, .oz-tr.is-fresh, .oz-gift-rooms li.is-fresh { animation: none !important; } }
.oz { width: 100%; max-width: 1240px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 22px) 56px; box-sizing: border-box; font-family: var(--hw-text); font-size: 15px; line-height: 1.45; color: var(--hw-ink); }
.oz * { box-sizing: border-box; }
.oz h1, .oz h2, .oz h3 { font-family: var(--hw-display); font-weight: 800; letter-spacing: -.02em; color: var(--hw-ink); }
.oz h2 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 21px; }
.oz h2 svg { color: var(--hw-accent); }
.oz button, .oz a, .oz textarea { font-family: var(--hw-text); }
.oz :focus-visible { outline: 3px solid var(--hw-accent); outline-offset: 2px; }
.oz-head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 12px 24px; padding: 26px 28px; border-radius: 28px; background: linear-gradient(135deg, var(--hw-accent-wash), color-mix(in oklab, var(--hw-peach) 50%, hsl(var(--card)))); box-shadow: 0 0 0 1px var(--hw-line); overflow: hidden; }
.oz-kicker { display: inline-flex; align-items: center; gap: 6px; margin: 0; padding: 4px 12px 4px 8px; border-radius: 999px; background: var(--hw-paper); font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--hw-accent); }
.oz-head h1 { margin: 12px 0 4px; font-size: clamp(30px, 4.6vw, 48px); line-height: 1; }
.oz-sub { margin: 0; color: var(--hw-soft); }
.oz-cap::first-letter { text-transform: uppercase; }
.oz-dates { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.oz-dates div { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center; padding: 10px 16px 10px 12px; border-radius: 18px; background: var(--hw-paper); }
.oz-dates b { grid-row: span 2; font-family: var(--hw-display); font-size: 32px; font-weight: 800; color: var(--hw-accent); line-height: 1; }
.oz-dates span { font-weight: 700; }
.oz-dates small { color: var(--hw-soft); font-size: 13px; }
.oz-dates div.is-main { background: var(--hw-accent); color: var(--hw-on-accent); }
.oz-dates div.is-main b { font-size: 44px; color: var(--hw-on-accent); }
.oz-dates div.is-main small { color: var(--hw-on-accent); opacity: .85; }
.oz-head-art { margin: -10px -10px -30px; }
.oz-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--hw-butter); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
.oz-tile { display: grid; justify-items: start; gap: 2px; padding: 16px 18px; border: 1.5px solid var(--hw-line); border-radius: 20px; background: var(--hw-paper); color: var(--hw-ink); text-align: left; cursor: pointer; transition: border-color .2s, transform .2s var(--hw-ease); }
.oz-tile:hover { transform: translateY(-1px); }
.oz-tile.on { border-color: var(--hw-accent); }
.oz-tile b { font-family: var(--hw-display); font-size: 40px; font-weight: 800; line-height: 1; color: var(--hw-accent); }
.oz-tile.is-no b, .oz-tile.is-none b { color: var(--hw-soft); }
.oz-tile span { font-weight: 700; }
.oz-tile small { color: var(--hw-soft); font-size: 13px; }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
.oz-card { padding: 22px; border-radius: 24px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); }
.oz-line { margin: 4px 0 0; color: var(--hw-soft); }
.oz-muted { margin: 12px 0 0; color: var(--hw-soft); }
.oz-big { display: flex; align-items: baseline; gap: 10px; margin-top: 14px; }
.oz-big b { font-family: var(--hw-display); font-size: 56px; font-weight: 800; line-height: 1; color: var(--hw-accent); }
.oz-big span { font-weight: 700; color: var(--hw-soft); }
.oz-bar { display: flex; gap: 3px; height: 14px; margin-top: 16px; border-radius: 999px; overflow: hidden; }
.oz-bar i { flex-basis: 0; min-width: 0; }
.oz-legend { display: flex; flex-wrap: wrap; gap: 14px; margin: 10px 0 0; padding: 0; list-style: none; font-size: 13px; color: var(--hw-soft); }
.oz-legend li { display: inline-flex; align-items: center; gap: 6px; }
.oz-legend i { width: 10px; height: 10px; border-radius: 3px; }
.oz-pots { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 12px; min-height: 40px; }
.hw-live .oz-pots svg { animation: oz-grow .5s var(--hw-ease) both; animation-delay: var(--d); }
.oz-row-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.oz-pill { margin: 0; padding: 5px 12px; border-radius: 999px; background: var(--hw-accent-wash); color: var(--hw-accent); font-weight: 700; font-size: 14px; }
.oz-gifts { margin-top: 16px; }
.oz-gift-rooms { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-top: 16px; }
.oz-gift-rooms h3 { margin: 0 0 6px; font-size: 16px; }
.oz-gift-rooms ul { margin: 0; padding: 0; list-style: none; }
.oz-gift-rooms li { display: grid; padding: 8px 0; border-top: 1px solid var(--hw-line); }
.oz-gift-rooms li span { font-weight: 600; }
.oz-gift-rooms li b { font-size: 13px; color: var(--hw-accent); }
.oz-gift-rooms li em { font-size: 13px; font-style: normal; color: var(--hw-soft); }
.oz-fridge { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 24px; align-items: start; margin-top: 28px; }
.oz-fridge .hw-fridge-door { min-height: 240px; }
.oz-fridge .hw-stickies { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
.oz-share { margin-top: 28px; }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 0; border-radius: 16px; background: var(--hw-accent-wash); color: var(--hw-ink); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-btn { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 10px 18px; border: 1.5px solid var(--hw-accent); border-radius: 999px; background: var(--hw-accent); color: var(--hw-on-accent); font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: var(--hw-accent); }
.oz-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--hw-butter); font-size: 14px; }
.oz-how { margin-top: 14px; }
.oz-how summary { cursor: pointer; font-weight: 700; color: var(--hw-accent); }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.oz-list { margin-top: 16px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { min-height: 40px; padding: 6px 14px; border: 0; border-radius: 999px; background: var(--hw-accent-wash); color: var(--hw-ink); font-size: 13px; font-weight: 700; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: var(--hw-accent); color: var(--hw-on-accent); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 14px; }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.2fr) 120px 70px minmax(140px, 1.2fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid var(--hw-line); }
.oz-th { border-top: 0; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--hw-soft); }
.oz-tr.is-waiting { color: var(--hw-soft); }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 10px; font-style: normal; font-weight: 800; font-size: 13px; color: var(--hw-ink); box-shadow: inset 0 0 0 1px var(--hw-line); }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: var(--hw-soft); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 700; text-decoration: none; }
.oz-chip.is-yes { background: var(--hw-accent); color: var(--hw-on-accent); }
.oz-chip.is-maybe { background: var(--hw-lilac); color: var(--hw-ink); }
.oz-chip.is-no { background: var(--hw-accent-wash); color: var(--hw-soft); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px var(--hw-accent); color: var(--hw-accent); }
.oz-num, .oz-bring { font-size: 14px; }
.oz-msg { font-size: 14px; color: var(--hw-soft); font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.oz-empty { padding: 12px 4px; }
@keyframes oz-grow { from { transform: translateY(8px) scale(.8); } to { transform: none; } }
@media (max-width: 860px) {
  .oz-head { grid-template-columns: 1fr; padding: 22px 18px; }
  .oz-head-art { margin: 0 -10px -24px; }
  .oz-grid, .oz-share-body, .oz-fridge { grid-template-columns: 1fr; }
  .oz-tiles { grid-template-columns: repeat(2, 1fr); }
  .oz-gift-rooms { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'num num' 'bring bring' 'msg msg'; gap: 4px 12px; padding: 12px 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3) { grid-area: num; padding-left: 42px; }
  .oz-tr > :nth-child(4) { grid-area: bring; padding-left: 42px; }
  .oz-tr > :nth-child(5) { grid-area: msg; padding-left: 42px; }
  .oz-tr .oz-msg:empty { display: none; }
}
@media (max-width: 480px) { .oz-gift-rooms { grid-template-columns: 1fr; } }
`
