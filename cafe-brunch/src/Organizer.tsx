import * as React from 'react'
import { ART_CSS, DrinkIcon, MilkIcon, PastryIcon } from './art'
import { LiveDot, LiveToast, RAIL_CSS, Ticket } from './Rail'
import { DRINKS, NO_MILK, PASTRIES, copyText, daysUntil, longDate, menuItem, orders, shortDate, ticketNo, time, useLiveFeed, useNow, useOrdersStore, whatsapp } from './party'
import type { Drink, Order, Party, Rsvp } from './party'

/*
 * The hosts' barista prep sheet, on the same page as the invitation: the Space's own people see
 * it in Kunobi, and on the web link whoever unlocks the link's `editor` role. Live orders from the
 * `cafe-brunch-orders` store, who is still to answer (its `invited` rows), what to make and buy,
 * pastries to bake or order, the order rail, every note for the hosts, and how to share the link.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

/** Millilitres of milk each drink takes; espresso and juice take none. */
const MILK_ML: Record<Drink, number> = { espresso: 0, flatwhite: 150, cappuccino: 120, matcha: 200, chai: 200, juice: 0 }
/** Grams of coffee per drink made with espresso. */
const COFFEE_G: Record<Drink, number> = { espresso: 18, flatwhite: 18, cappuccino: 18, matcha: 0, chai: 0, juice: 0 }

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const answers = (r: Order, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

export function Organizer({ party, w: all, locale }: { party: Party; w: W; locale: string }) {
  const w = all.org as W
  const { data, status } = useOrdersStore()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState('')
  const [bought, setBought] = React.useState<Record<string, boolean>>({})
  const list = React.useMemo(() => orders(data), [data])
  const live = status.status === 'open'
  const feed = useLiveFeed(list, live)
  const copy = async (key: string, text: string) => { if (await copyText(text)) { setCopied(key); setTimeout(() => setCopied((k) => (k === key ? '' : k)), 1800) } }
  const tz = party.timeZone

  const by = (r: Rsvp) => list.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !list.some((r) => answers(r, name)))
  const friends = yes.reduce((n, r) => n + r.friends, 0)
  const maybeFriends = maybe.reduce((n, r) => n + r.friends, 0)
  const cups = yes.length + friends

  const countOf = <K extends 'drink' | 'pastry'>(rows: Order[], key: K, id: string) => rows.filter((r) => r[key] === id).length
  const drinkRows = DRINKS.map((id) => ({ id, yes: countOf(yes, 'drink', id), maybe: countOf(maybe, 'drink', id) }))
  const pastryRows = PASTRIES.map((id) => ({ id, item: menuItem(party.pastries, id), yes: countOf(yes, 'pastry', id), maybe: countOf(maybe, 'pastry', id) }))
  const maxDrink = Math.max(1, ...drinkRows.map((d) => d.yes + d.maybe))
  const milkMl = (kind: 'whole' | 'oat') => yes.filter((r) => r.milk === kind && !NO_MILK.includes(r.drink)).reduce((n, r) => n + MILK_ML[r.drink], 0)
  // Friends' orders are unknown: plan each of them a flat white on whole milk and a croissant.
  const wholeL = Math.ceil(((milkMl('whole') + friends * MILK_ML.flatwhite) * 1.2) / 500) / 2
  const oatL = Math.ceil((milkMl('oat') * 1.2) / 500) / 2
  const coffeeG = Math.ceil(((yes.reduce((n, r) => n + COFFEE_G[r.drink], 0) + friends * 18) * 2) / 50) * 50
  const num = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)
  const juices = countOf(yes, 'drink', 'juice')
  const matchas = countOf(yes, 'drink', 'matcha')
  const chais = countOf(yes, 'drink', 'chai')
  const shopping: { id: string; label: string; amount: string; milk?: 'whole' | 'oat' }[] = [
    { id: 'whole', label: w.buyWhole, amount: w.litres({ count: num(wholeL) }), milk: 'whole' },
    { id: 'oat', label: w.buyOat, amount: w.litres({ count: num(oatL) }), milk: 'oat' },
    { id: 'coffee', label: w.buyCoffee, amount: w.grams({ count: coffeeG }) },
    ...(juices ? [{ id: 'oranges', label: w.buyOranges, amount: w.pieces({ count: juices * 3 + 3 }) }] : []),
    ...(matchas ? [{ id: 'matcha', label: w.buyMatcha, amount: w.grams({ count: Math.max(20, matchas * 4) }) }] : []),
    ...(chais ? [{ id: 'chai', label: w.buyChai, amount: w.pieces({ count: chais * 2 + 2 }) }] : []),
  ]
  const bakery = pastryRows.filter((p) => p.item.source === 'order').map((p) => ({ ...p, count: p.yes + (p.id === 'croissant' ? friends : 0) })).filter((p) => p.count > 0)
  const shopText = [w.shopText({ date: shortDate(party.start, locale, tz) }), ...shopping.map((s) => `- ${s.label}: ${s.amount}`)].join('\n')
  const bakeryText = [w.bakeryText({ date: shortDate(party.start, locale, tz) }), ...bakery.map((p) => `- ${p.item.name}: ${p.count}`)].join('\n')
  const people = yes.length + friends
  const replied = list.length
  const ring: [string, number][] = [['yes', yes.length], ['maybe', maybe.length], ['no', no.length], ['none', waiting.length]]
  const ringTotal = Math.max(1, ring.reduce((n, [, v]) => n + v, 0))
  const diets = yes.concat(maybe).filter((r) => r.diet)
  const notes = list.filter((r) => r.note).slice().reverse()

  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ host: party.host, date: `${date}, ${time(party.start, locale, tz)}`, link: link || w.linkPlaceholder, rsvp: shortDate(party.rsvpBy, locale, tz) })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], host: party.host, rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })

  const rows: { key: string; name: string; order?: Order }[] = [
    ...list.map((r) => ({ key: r.id, name: r.name, order: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.order : row.order?.rsvp === filter))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, list.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['maybe', w.rsvp.maybe, maybe.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [Filter, number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tileCups({ count: cups })],
    ['maybe', maybe.length, w.tileMaybe({ count: maybe.length }), w.tileMaybePeople({ count: maybe.length + maybeFriends })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
  ]
  const orderLine = (o: Order) => {
    const drink = menuItem(party.drinks, o.drink).name
    const milk = NO_MILK.includes(o.drink) || o.milk === 'none' ? '' : `, ${all.milkShort[o.milk]}`
    return `${drink}${milk} · ${menuItem(party.pastries, o.pastry).name}`
  }

  return (
    <div className="cf op">
      <style>{ART_CSS + RAIL_CSS + CSS}</style>
      <header className="op-head">
        <div>
          <p className="op-kicker">{w.kicker}</p>
          <h1>{w.title({ cafe: party.cafe })}</h1>
          <p className="op-sub"><span className="op-cap">{date}</span>, {time(party.start, locale, tz)}. {party.venue}</p>
        </div>
        <div className="op-nums">
          <p className="is-main"><b>{people}</b><span>{w.heroPeople({ count: people })}</span></p>
          <p><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday}</span></p>
          <p><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span></p>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="op-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="op-card op-replies" aria-label={w.repliesTitle}>
        <div className="op-card-head">
          <h2>{w.repliesTitle}</h2>
          {live && <LiveDot label={w.live} />}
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
            <text x="60" y="58" textAnchor="middle" className="op-ring-n">{replied}</text>
            <text x="60" y="76" textAnchor="middle" className="op-ring-of">{w.ringOf({ count: invited.length || replied })}</text>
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
          <h2>{w.drinksTitle}</h2>
          <p className="op-line">{w.drinksLine}</p>
          <ul className="op-bars">
            {drinkRows.map((d) => (
              <li key={d.id}>
                <span className="op-ico"><DrinkIcon drink={d.id} size={30} /></span>
                <span className="op-bar-label">{menuItem(party.drinks, d.id).name}</span>
                <span className="op-bar" aria-hidden="true">
                  <i style={{ width: `${(d.yes / maxDrink) * 100}%` }} />
                  <i className="maybe" style={{ width: `${(d.maybe / maxDrink) * 100}%` }} />
                </span>
                <b>{d.yes}</b>
                {d.maybe > 0 && <small>{w.plusMaybe({ count: d.maybe })}</small>}
              </li>
            ))}
          </ul>
        </section>

        <section className="op-card">
          <h2>{w.shopTitle}</h2>
          <p className="op-line">{w.shopLine}</p>
          <ul className="op-shop">
            {shopping.map((s) => (
              <li key={s.id}>
                <label>
                  <input type="checkbox" checked={!!bought[s.id]} onChange={(e) => setBought((b) => ({ ...b, [s.id]: e.target.checked }))} />
                  {s.milk ? <MilkIcon milk={s.milk} size={24} /> : <span className="op-ico-gap" />}
                  <span>{s.label}</span>
                  <b>{s.amount}</b>
                </label>
              </li>
            ))}
          </ul>
          <p className="op-muted">{w.shopNote}</p>
          <button type="button" className="op-btn op-copy" onClick={() => copy('shop', shopText)}>{copied === 'shop' ? w.copied : w.copyList}</button>
        </section>

        <section className="op-card">
          <h2>{w.pastryTitle}</h2>
          <p className="op-line">{w.pastryLine}</p>
          <ul className="op-pastries">
            {pastryRows.map((p) => (
              <li key={p.id}>
                <span className="op-ico"><PastryIcon pastry={p.id} size={32} /></span>
                <span className="op-p-name"><b>{p.item.name}</b><small>{p.item.source === 'order' ? w.fromBakery : w.bakeHome}</small></span>
                <span className="op-p-count"><b>{p.yes + (p.id === 'croissant' ? friends : 0)}</b>{p.maybe > 0 && <small>{w.plusMaybe({ count: p.maybe })}</small>}</span>
              </li>
            ))}
          </ul>
          {bakery.length > 0 && <button type="button" className="op-btn op-copy" onClick={() => copy('bakery', bakeryText)}>{copied === 'bakery' ? w.copied : w.copyBakery}</button>}
        </section>

        <section className="op-card">
          <h2>{w.dietTitle}</h2>
          {diets.length ? (
            <ul className="op-diets">
              {diets.map((r) => <li key={r.id}><b>{r.name}</b>{r.diet}</li>)}
            </ul>
          ) : (
            <p className="op-muted">{w.noDiets}</p>
          )}
        </section>
      </div>

      <section className="op-rail">
        <div className="op-card-head">
          <h2>{w.railTitle}</h2>
          {live && <LiveDot label={w.live} />}
        </div>
        <p className="op-line">{w.railLine}</p>
        <div className="cf-rail">
          <div className="cf-wire" aria-hidden="true" />
          {list.some((o) => o.rsvp !== 'no') ? (
            <ul className="cf-tickets">
              {list.filter((o) => o.rsvp !== 'no').map((o) => <Ticket key={o.id} order={o} number={ticketNo(list.indexOf(o))} party={party} w={all} fresh={feed.fresh.includes(o.id)} />)}
            </ul>
          ) : (
            <p className="cf-rail-empty">{all.railEmpty}</p>
          )}
        </div>
      </section>

      <section className="op-card op-share">
        <h2>{w.shareTitle}</h2>
        <p className="op-line">{w.shareLine}</p>
        <div className="op-share-body">
          <div>
            <textarea className="op-message" readOnly value={shareText} aria-label={w.shareTitle} rows={8} />
            <div className="op-actions">
              <button type="button" className="op-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
              <a className="op-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="op-hint">{w.noLink}</p>}
          </div>
          <details className="op-how" open>
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="op-muted">{w.howPrivate}</p>
          </details>
        </div>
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
            <span role="columnheader">{w.colOrder}</span>
            <span role="columnheader">{w.colExtra}</span>
          </div>
          {rows.map(({ key, name, order }) => (
            <div key={key} className={`op-tr ${order ? '' : 'is-waiting'}`} role="row">
              <span role="cell" className="op-who">
                <i aria-hidden="true">{order ? <DrinkIcon drink={order.drink} size={24} /> : name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{order ? w.cupSays({ cup: order.cup }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {order ? <em className={`op-chip is-${order.rsvp}`}>{w.rsvp[order.rsvp]}</em> : (
                  <a className="op-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>
                )}
              </span>
              <span role="cell" className="op-small">{order && order.rsvp !== 'no' ? orderLine(order) : ''}</span>
              <span role="cell" className="op-small op-soft">{order && order.rsvp !== 'no' ? [order.friends ? w.friendsShort({ count: order.friends }) : '', order.diet].filter(Boolean).join(' · ') : ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="op-muted">{w.nobody}</p>}
        </div>
      </section>

      <section className="op-wall">
        <h2>{w.wallTitle}</h2>
        <p className="op-line">{w.wallLine}</p>
        {notes.length ? (
          <div className="op-notes">
            {notes.map((r) => (
              <figure key={r.id} className="op-note">
                <blockquote>{r.note}</blockquote>
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="op-muted">{w.noMessages}</p>
        )}
      </section>
      <LiveToast events={feed.events} party={party} w={all} />
    </div>
  )
}

const CSS = `
.op { width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 56px; box-sizing: border-box; font-family: var(--cf-text); font-size: 15px; line-height: 1.45; color: hsl(var(--foreground)); }
.op * { box-sizing: border-box; }
.op h1, .op h2 { font-family: var(--cf-display); font-weight: 600; color: hsl(var(--foreground)); }
.op h2 { margin: 0; font-size: 22px; }
.op button, .op a, .op textarea, .op input { font-family: var(--cf-text); }
.op :focus-visible { outline: 3px solid hsl(var(--ring, var(--primary))); outline-offset: 2px; }
.op-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 8px 0 22px; border-bottom: 2px solid hsl(var(--foreground)); }
.op-kicker { margin: 0; font-size: 14px; color: hsl(var(--muted-foreground)); }
.op-head h1 { margin: 4px 0 2px; font-size: clamp(30px, 5vw, 44px); line-height: 1.05; }
.op-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.op-cap::first-letter { text-transform: uppercase; }
.op-nums { display: flex; gap: 28px; }
.op-nums p { display: grid; gap: 4px; margin: 0; min-width: 84px; }
.op-nums b { font-family: var(--cf-display); font-size: 44px; font-weight: 600; line-height: .9; color: hsl(var(--muted-foreground)); }
.op-nums .is-main b { font-size: 64px; color: hsl(var(--foreground)); }
.op-nums span { max-width: 13ch; font-size: 13px; line-height: 1.25; color: hsl(var(--muted-foreground)); }
.op-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.op .cf-live { color: hsl(var(--foreground)); }
.op-replies { margin-top: 18px; }
.op-replies-body { display: grid; grid-template-columns: 168px 1fr; gap: 24px; align-items: center; margin-top: 12px; }
.op-ring { width: 168px; height: 168px; }
.op-ring circle { fill: none; stroke-width: 14; }
.op-ring-track { stroke: hsl(var(--muted)); }
.op-ring-seg { transform: rotate(-90deg); transform-origin: 60px 60px; stroke-linecap: butt; transition: stroke-dasharray .6s; }
.op-ring-seg.is-yes, .op-swatch.is-yes { stroke: hsl(var(--foreground)); background: hsl(var(--foreground)); }
.op-ring-seg.is-maybe, .op-swatch.is-maybe { stroke: hsl(var(--foreground) / .45); background: hsl(var(--foreground) / .45); }
.op-ring-seg.is-no, .op-swatch.is-no { stroke: hsl(var(--muted-foreground) / .3); background: hsl(var(--muted-foreground) / .3); }
.op-ring-seg.is-none, .op-swatch.is-none { stroke: hsl(var(--border)); background: hsl(var(--border)); }
.op-ring-n { font-family: var(--cf-display); font-size: 34px; font-weight: 600; fill: hsl(var(--foreground)); }
.op-ring-of { font-size: 9px; fill: hsl(var(--muted-foreground)); }
.op-swatch { display: inline-block; width: 10px; height: 10px; margin-right: 8px; border-radius: 3px; vertical-align: middle; }
.op-copy { margin-top: 14px; }
.op .cf-toast { background: hsl(var(--popover, var(--card))); color: hsl(var(--popover-foreground, var(--card-foreground))); box-shadow: 0 18px 30px -14px hsl(var(--foreground) / .35), 0 0 0 1px hsl(var(--border)); }
.op .cf-toast small { color: hsl(var(--muted-foreground)); }
.op-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 10px; background: hsl(var(--muted)); }
.op-tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.op-tile { display: grid; justify-items: start; gap: 2px; min-height: 44px; padding: 12px 14px; border: 1.5px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--card)); color: hsl(var(--card-foreground)); text-align: left; cursor: pointer; transition: border-color .2s; }
.op-tile.on { border-color: hsl(var(--foreground)); }
.op-tile b { display: flex; align-items: center; font-family: var(--cf-display); font-size: 34px; font-weight: 600; line-height: 1; }
.op-tile.is-no b, .op-tile.is-none b { color: hsl(var(--muted-foreground)); }
.op-tile span { font-weight: 600; }
.op-tile small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.op-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 16px; align-items: start; }
.op-card { padding: 20px; border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--card-foreground)); border: 1px solid hsl(var(--border)); }
.op-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.op-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.op-ico { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: var(--cf-paper); box-shadow: inset 0 0 0 1px var(--cf-paper-edge); }
.op-bars { display: grid; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.op-bars li { display: grid; grid-template-columns: 40px minmax(90px, 1fr) 2fr 28px; align-items: center; gap: 10px; }
.op-bars li small { grid-column: 3 / -1; margin-top: -6px; font-size: 12px; color: hsl(var(--muted-foreground)); }
.op-bar-label { font-weight: 600; }
.op-bar { display: flex; height: 10px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.op-bar i { display: block; height: 100%; background: hsl(var(--foreground)); }
.op-bar i.maybe { background: hsl(var(--muted-foreground) / .45); }
.op-bars b, .op-p-count b { font-family: var(--cf-display); font-size: 22px; text-align: right; }
.op-shop { display: grid; gap: 4px; margin: 12px 0 0; padding: 0; list-style: none; }
.op-shop label { display: grid; grid-template-columns: 20px 26px 1fr auto; align-items: center; gap: 10px; min-height: 44px; padding: 6px 4px; border-bottom: 1px dashed hsl(var(--border)); cursor: pointer; }
.op-shop input { width: 18px; height: 18px; accent-color: hsl(var(--foreground)); }
.op-shop input:checked ~ span, .op-shop input:checked ~ b { text-decoration: line-through; color: hsl(var(--muted-foreground)); }
.op-shop b { font-family: var(--cf-display); font-size: 17px; }
.op-pastries { display: grid; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.op-pastries li { display: grid; grid-template-columns: 40px 1fr auto; align-items: center; gap: 12px; }
.op-p-name { display: grid; }
.op-p-name small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.op-p-count { display: grid; justify-items: end; }
.op-p-count small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.op-diets { display: grid; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.op-diets li { display: grid; padding: 10px 14px; border-radius: 10px; background: hsl(var(--muted)); }
.op-diets b { font-size: 13px; color: hsl(var(--muted-foreground)); }
.op-rail { margin-top: 28px; }
.op-rail .cf-rail { margin: 16px 0 0; padding: 0; border-radius: 16px; background: var(--cf-wall); }
.op-rail .cf-rail-empty { color: var(--cf-on-wall-soft); }
.op-rail .cf-tickets { padding-top: 0; }
.op-share { margin-top: 16px; }
.op-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.op-message { width: 100%; margin-top: 14px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.op-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.op-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 18px; border: 1.5px solid hsl(var(--foreground)); border-radius: 999px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
.op-btn.ghost { background: transparent; color: hsl(var(--foreground)); }
.op-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 10px; background: hsl(var(--muted)); font-size: 14px; }
.op-how { margin-top: 14px; }
.op-how summary { cursor: pointer; font-weight: 700; }
.op-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.op-list { margin-top: 16px; }
.op-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.op-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.op-tabs button { min-height: 44px; padding: 0 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 600; cursor: pointer; }
.op-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.op-tabs small { opacity: .7; }
.op-table { margin-top: 12px; }
.op-tr { display: grid; grid-template-columns: minmax(200px, 1.3fr) 120px minmax(160px, 1.4fr) minmax(140px, 1fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.op-th { border-top: 0; font-size: 13px; font-weight: 600; color: hsl(var(--muted-foreground)); }
.op-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.op-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.op-who > i { flex: none; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; background: var(--cf-paper); font-style: normal; font-weight: 700; font-size: 13px; color: var(--cf-soft); box-shadow: inset 0 0 0 1px var(--cf-paper-edge); }
.op-who > span { display: grid; min-width: 0; }
.op-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.op-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.op-chip { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 600; text-decoration: none; }
.op-chip.is-yes { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.op-chip.is-maybe { background: hsl(var(--muted)); color: hsl(var(--foreground)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.op-chip.is-no { background: transparent; color: hsl(var(--muted-foreground)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.op-chip.is-none { min-height: 44px; padding: 0 16px; box-shadow: inset 0 0 0 1.5px hsl(var(--foreground)); color: hsl(var(--foreground)); }
.op-small { font-size: 14px; }
.op-soft { color: hsl(var(--muted-foreground)); }
.op-wall { margin-top: 28px; }
.op-notes { columns: 3 260px; column-gap: 16px; margin-top: 14px; }
.op-note { break-inside: avoid; margin: 0 0 16px; padding: 16px 18px; border-radius: 4px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); }
.op-note blockquote { margin: 0; font-family: var(--cf-hand); font-size: 24px; line-height: 1.2; color: hsl(var(--foreground)); }
.op-note figcaption { margin-top: 8px; font-size: 13px; font-weight: 600; color: hsl(var(--muted-foreground)); }
@media (max-width: 860px) {
  .op-grid, .op-share-body { grid-template-columns: 1fr; }
  .op-replies-body { grid-template-columns: 1fr; justify-items: center; }
  .op-replies-body .op-tiles { width: 100%; }
  .op-nums { width: 100%; justify-content: space-between; gap: 12px; }
  .op-nums .is-main b { font-size: 54px; }
  .op-th { display: none; }
  .op-tr { grid-template-columns: 1fr auto; gap: 4px 12px; }
  .op-tr > :nth-child(3), .op-tr > :nth-child(4) { grid-column: 1 / -1; padding-left: 44px; }
  .op-tr > :empty { display: none; }
}
`

