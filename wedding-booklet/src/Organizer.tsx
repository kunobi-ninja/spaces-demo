import * as React from 'react'
import { MomentIcon, Sprig } from './art'
import { EVENTS, MENUS, copyText, daysUntil, freshIds, longDate, replies, shortDate, time, useLiveFeed, useNow, useRsvp, useRsvpStatus, whatsapp } from './party'
import type { Menu, Party, Reply } from './party'

/*
 * The couple's dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `wedding-booklet-rsvp` store, who is still to answer (its `invited` rows), attendance for each
 * moment, menus for the caterer, plus-ones, the dance-floor requests, messages, and how to share.
 * It is drawn with the Kunobi theme's tokens, so it follows light and dark mode.
 */

type W = Record<string, any>
type Filter = 'all' | 'yes' | 'no' | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Whether reply `r` answers for the invited name `name` (same name, accents and case aside). */
const answers = (r: Reply, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

function useCopied() {
  const [copied, setCopied] = React.useState('')
  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }
  return [copied, copy] as const
}

export function Organizer({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = useRsvp()
  const status = useRsvpStatus()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [search, setSearch] = React.useState('')
  // Long lists show their first rows; a big wedding has a hundred replies.
  const [open, setOpen] = React.useState<Record<string, boolean>>({})
  const shown = <T,>(key: string, list: T[], n: number) => (open[key] ? list : list.slice(0, n))
  const more = (key: string, list: unknown[], n: number) =>
    list.length > n && (
      <button type="button" className="oz-more" aria-expanded={!!open[key]} onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}>
        {open[key] ? w.showLess : w.showMore({ count: list.length - n })}
      </button>
    )
  const [copied, copy] = useCopied()
  const all = React.useMemo(() => replies(data), [data])
  const events = useLiveFeed(all, status.status === 'open' && !!data)
  const fresh = freshIds(events, Date.now())
  const recent = events.slice(0, 2)
  const tz = party.timeZone
  const couple = `${party.partnerA} & ${party.partnerB}`

  const yes = all.filter((r) => r.rsvp === 'yes')
  const no = all.filter((r) => r.rsvp === 'no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const people = yes.reduce((n, r) => n + r.people, 0)
  // The guests a reply just added: the big number shows them arriving.
  const lastPeople = React.useRef(people)
  const [gain, setGain] = React.useState<{ n: number; key: number } | null>(null)
  React.useEffect(() => {
    const before = lastPeople.current
    lastPeople.current = people
    if (people > before && events.length) setGain({ n: people - before, key: Date.now() })
  }, [people])
  React.useEffect(() => {
    if (!gain) return
    const t = setTimeout(() => setGain(null), 2600)
    return () => clearTimeout(t)
  }, [gain])
  const plusOnes = yes.filter((r) => r.plusOne)
  const at = (id: (typeof EVENTS)[number]) => yes.filter((r) => r[id] === 'yes').reduce((n, r) => n + r.people, 0)
  const moments = EVENTS.map((id) => ({ id, title: party.events.find((e) => e.id === id)?.title ?? id, n: at(id) }))
  const menus = MENUS.reduce((acc, m) => ({ ...acc, [m]: 0 }), {} as Record<Menu, number>)
  for (const r of yes) {
    if (r.dinner !== 'yes') continue
    menus[r.menu] += 1
    if (r.plusOne) menus[r.plusMenu] += 1
  }
  const plates = MENUS.reduce((n, m) => n + menus[m], 0)
  const allergies = yes.filter((r) => r.allergy)
  const songs = yes.filter((r) => r.song)
  const messages = all.filter((r) => r.message).slice().reverse()

  const weddingDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ couple, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, link: link || w.linkPlaceholder, rsvp: rsvpDate })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], couple, rsvp: rsvpDate, link: link || w.linkPlaceholder })
  const songList = songs.map((r, i) => `${i + 1}. ${r.song} (${r.first})`).join('\n')
  const catererText = [
    w.catererHead({ couple, date, count: plates }),
    ...MENUS.map((m) => `${w.menus[m]}: ${menus[m]}`),
    ...(allergies.length ? ['', `${w.allergiesTitle}:`, ...allergies.map((r) => `- ${r.name}: ${r.allergy}`)] : []),
  ].join('\n')
  const replied = all.length
  const invitedCount = Math.max(invited.length, replied + waiting.length)
  const ring = invitedCount ? Math.min(100, (replied / invitedCount) * 100) : 0
  const donut = (() => {
    let at = 0
    return MENUS.map((m) => {
      const share = plates ? (menus[m] / plates) * 100 : 0
      const seg = { m, share, at }
      at += share
      return seg
    })
  })()

  const rows: { key: string; name: string; reply?: Reply }[] = [
    // Newest first: the replies that just came in lead the list.
    ...all.slice().sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')).map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ]
    .filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply : row.reply?.rsvp === filter))
    .filter((row) => !search.trim() || normalize(row.name).includes(normalize(search)))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [Filter | 'plus', number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tilePeople({ count: people })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
    ['plus', plusOnes.length, w.tilePlus({ count: plusOnes.length }), ''],
  ]
  const max = Math.max(1, people)

  return (
    <div className="oz">
      <style>{CSS}</style>
      <header className="oz-head">
        <Sprig className="oz-head-sprig" length={220} bend={26} leaves={9} olives={3} seed={14} draw={false} />
        <div className="oz-head-title">
          <p className="oz-kicker">{w.kicker}</p>
          <h1>{w.title({ couple })}</h1>
          <p className="oz-sub">{date} · {time(party.start, locale, tz)} · {party.venue}</p>
          {status.status === 'open' && (
            <p className="oz-live" role="status" aria-live="polite">
              <i className="oz-dot" aria-hidden="true" />
              <b>{w.live}</b>
            </p>
          )}
          {recent.length > 0 && (
            <ul className="oz-feed" aria-label={w.live}>
              {recent.map((e) => {
                const r = all.find((x) => x.id === e.id)
                const detail = r?.rsvp === 'yes' ? [w.people({ count: r.people }), r.dinner === 'yes' ? w.menus[r.menu] : ''].filter(Boolean).join(' · ') : ''
                return (
                  <li key={e.key} className={`is-${e.kind}`}>
                    <i aria-hidden="true">{e.first.slice(0, 1)}</i>
                    <span>
                      <b>{e.kind === 'yes' ? w.liveYes({ name: e.first }) : e.kind === 'no' ? w.liveNo({ name: e.first }) : w.liveChanged({ name: e.first })}</b>
                      {detail && <small>{detail}</small>}
                    </span>
                    <em>{w.justNow}</em>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="oz-hero">
          <div className="oz-hero-main">
            <b key={people} className={gain ? 'is-bump' : ''}>{people}</b>
            {gain && <em key={gain.key} className="oz-gain" aria-hidden="true">+{gain.n}</em>}
            <span>{w.heroPeople({ count: people })}</span>
            <small>{w.tilePeopleLine({ count: yes.length })}</small>
          </div>
          <div className="oz-hero-ring">
            <svg viewBox="0 0 100 100" role="img" aria-label={w.heroReplied({ count: replied, total: invitedCount })}>
              <circle cx="50" cy="50" r="42" className="oz-ring-track" />
              <circle cx="50" cy="50" r="42" className="oz-ring-fill" pathLength={100} strokeDasharray={`${ring} 100`} />
            </svg>
            <span><b>{replied}</b><small>/ {invitedCount}</small></span>
            <em>{w.heroRepliedShort}</em>
          </div>
          <div className="oz-hero-days">
            <div><b>{Math.max(0, weddingDays)}</b><span>{weddingDays > 0 ? w.toWedding({ count: weddingDays }) : w.weddingToday}</span></div>
            <div><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span><small>{w.rsvpBy({ date: rsvpDate })}</small></div>
          </div>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => {
          const filterable = key !== 'plus'
          return (
            <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} disabled={!filterable} onClick={() => filterable && setFilter(filter === key ? 'all' : (key as Filter))}>
              <b>{n}</b>
              <span>{label}</span>
              {sub && <small>{sub}</small>}
            </button>
          )
        })}
      </section>

      <div className="oz-grid">
        <section className="oz-card">
          <h2>{w.momentsTitle}</h2>
          <p className="oz-line">{w.momentsLine}</p>
          <ul className="oz-bars">
            {moments.map((m) => (
              <li key={m.id}>
                <span className="oz-bar-label"><MomentIcon id={m.id} />{m.title}</span>
                <span className="oz-bar"><i style={{ width: `${(m.n / max) * 100}%` }} /></span>
                <b>{m.n}</b>
              </li>
            ))}
          </ul>
          <p className="oz-muted">{w.partyNote}</p>
        </section>

        <section className="oz-card">
          <div className="oz-card-head">
            <div>
              <h2>{w.menuTitle}</h2>
              <p className="oz-line">{w.menuLine({ count: plates })}</p>
            </div>
            {plates > 0 && <button type="button" className="oz-btn ghost small" onClick={() => copy('caterer', catererText)}>{copied === 'caterer' ? w.copied : w.copyCaterer}</button>}
          </div>
          <div className="oz-menu-body">
            <svg className="oz-donut" viewBox="0 0 100 100" role="img" aria-label={MENUS.map((m) => `${w.menus[m]}: ${menus[m]}`).join(', ')}>
              <circle cx="50" cy="50" r="38" className="oz-ring-track" />
              {donut.map((d) => d.share > 0 && <circle key={d.m} cx="50" cy="50" r="38" className={`oz-donut-seg is-${d.m}`} pathLength={100} strokeDasharray={`${Math.max(0, d.share - 1.2)} 100`} strokeDashoffset={-d.at} />)}
              <text x="50" y="52" textAnchor="middle" className="oz-donut-n">{plates}</text>
              <text x="50" y="66" textAnchor="middle" className="oz-donut-l">{w.plates}</text>
            </svg>
            <div className="oz-menus">
              {MENUS.map((m) => (
                <div key={m} className={`is-${m}`}><i aria-hidden="true" /><b>{menus[m]}</b><span>{w.menus[m]}</span></div>
              ))}
            </div>
          </div>
          <h3 className="oz-h3">{w.allergiesTitle}</h3>
          {allergies.length ? (
            <ul className="oz-allergies">
              {shown('allergies', allergies, 3).map((r) => <li key={r.id}><b>{r.name}</b>{r.allergy}</li>)}
            </ul>
          ) : (
            <p className="oz-muted">{w.noAllergies}</p>
          )}
          {more('allergies', allergies, 3)}
        </section>

        <section className="oz-card">
          <h2>{w.plusTitle}</h2>
          <p className="oz-line">{w.plusLine}</p>
          {plusOnes.length ? (
            <ul className="oz-list-plain">
              {shown('plus', plusOnes, 6).map((r) => (
                <li key={r.id}>
                  <b>{r.plusOne}</b>
                  <span>{w.withGuest({ name: r.name })}{r.dinner === 'yes' ? ` · ${w.menus[r.plusMenu]}` : ''}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="oz-muted">{w.noPlus}</p>
          )}
          {more('plus', plusOnes, 6)}
        </section>

        <section className="oz-card">
          <div className="oz-card-head">
            <div>
              <h2>{w.songsTitle}</h2>
              <p className="oz-line">{w.songsLine}</p>
            </div>
            {songs.length > 0 && <button type="button" className="oz-btn ghost small" onClick={() => copy('songs', songList)}>{copied === 'songs' ? w.copied : w.copySongs}</button>}
          </div>
          {songs.length ? (
            <ol className="oz-songs">
              {shown('songs', songs, 6).map((r) => <li key={r.id}><b>{r.song}</b><span>{r.first}</span></li>)}
            </ol>
          ) : (
            <p className="oz-muted">{w.noSongs}</p>
          )}
          {more('songs', songs, 6)}
        </section>
      </div>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={8} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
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

      <section className="oz-card oz-guests">
        <div className="oz-card-head">
          <h2>{w.guestsTitle}</h2>
          <input className="oz-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={w.searchGuests} aria-label={w.searchGuests} />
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
            <span role="columnheader">{w.colMoments}</span>
            <span role="columnheader">{w.colMenu}</span>
            <span role="columnheader">{w.colMessage}</span>
          </div>
          {shown('rows', rows, 12).map(({ key, name, reply }) => (
            <div key={key} className={`oz-tr ${reply ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-fresh' : ''}`} role="row">
              <span role="cell" className="oz-who">
                <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`oz-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="oz-pips">
                {reply?.rsvp === 'yes'
                  ? EVENTS.map((id) => <em key={id} className={reply[id] === 'yes' ? 'on' : ''} title={party.events.find((e) => e.id === id)?.title}>{(party.events.find((e) => e.id === id)?.title ?? id).slice(0, 1)}</em>)
                  : '—'}
              </span>
              <span role="cell" className="oz-small">
                {reply?.rsvp === 'yes'
                  ? [reply.dinner === 'yes' ? w.menus[reply.menu] : '', reply.plusOne ? `+ ${reply.plusOne}${reply.dinner === 'yes' ? ` (${w.menus[reply.plusMenu]})` : ''}` : '', reply.allergy].filter(Boolean).join(' · ') || '—'
                  : '—'}
              </span>
              <span role="cell" className="oz-msg">{reply?.message || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
        {more('rows', rows, 12)}
      </section>

      <section className="oz-wall">
        <h2>{w.wallTitle}</h2>
        <p className="oz-line">{w.wallLine}</p>
        {messages.length ? (
          <div className="oz-notes">
            {shown('notes', messages, 6).map((r) => (
              <figure key={r.id} className="oz-note">
                <blockquote>{r.message}</blockquote>
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="oz-muted">{w.noMessages}</p>
        )}
        {more('notes', messages, 6)}
      </section>
    </div>
  )
}

const CSS = `
.oz {
  --oz-accent: color-mix(in oklab, hsl(var(--success)) 58%, hsl(var(--foreground)));
  --oz-accent-soft: color-mix(in oklab, hsl(var(--success)) 14%, hsl(var(--card)));
  --oz-warm: color-mix(in oklab, hsl(var(--warning)) 14%, hsl(var(--card)));
  --oz-clay: color-mix(in oklab, hsl(var(--destructive)) 55%, hsl(var(--foreground)));
  --wb-olive-deep: var(--oz-accent);
  --wb-leaf: var(--oz-accent-soft);
  --wb-fruit: var(--oz-accent);
  --wb-paper: hsl(var(--card));
  width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 56px; box-sizing: border-box;
  font-family: 'Hanken Grotesk', system-ui, sans-serif; font-size: 15px; line-height: 1.5; color: hsl(var(--foreground)); background: hsl(var(--background));
}
.oz * { box-sizing: border-box; }
.oz h1, .oz h2 { font-family: 'Cormorant Garamond', Garamond, serif; font-weight: 600; color: hsl(var(--foreground)); }
.oz h2 { margin: 0; font-size: 26px; line-height: 1.1; }
.oz button, .oz a, .oz textarea { font-family: inherit; }
.oz :focus-visible { outline: 2px solid var(--oz-accent); outline-offset: 2px; }
.oz-head { position: relative; overflow: hidden; display: grid; gap: 24px; padding: 28px; border: 1px solid hsl(var(--border)); border-radius: 20px; background: hsl(var(--card)); }
.oz-head > div { position: relative; z-index: 1; }
.oz-head-sprig { position: absolute; right: -30px; top: -26px; width: 300px; opacity: .4; transform: rotate(-8deg); pointer-events: none; }
.oz-kicker { margin: 0; font-size: 13px; font-weight: 600; color: var(--oz-accent); }
.oz-head h1 { margin: 6px 0 2px; font-size: clamp(34px, 4.4vw, 52px); line-height: 1.02; }
.oz-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.oz-sub::first-letter { text-transform: uppercase; }
.oz-live { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 12px 0 0; font-size: 14px; }
.oz-live b { font-weight: 600; color: var(--oz-accent); }
.oz-live span { color: hsl(var(--muted-foreground)); animation: oz-flash 1.6s ease; }
.oz-dot { position: relative; width: 8px; height: 8px; border-radius: 50%; background: hsl(var(--success)); }
.oz-dot::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 1.5px solid hsl(var(--success)); animation: oz-ring 2.2s ease-out infinite; }
.oz-hero { display: grid; grid-template-columns: minmax(0, 1.2fr) auto minmax(0, 1.4fr); gap: 14px; align-items: stretch; }
.oz-hero > div { border-radius: 16px; background: hsl(var(--muted)); padding: 16px 18px; }
.oz-hero-main { display: grid; align-content: center; }
.oz { font-variant-numeric: lining-nums; }
.oz-hero-main b { margin-bottom: 6px; font-family: 'Cormorant Garamond', serif; font-size: clamp(64px, 9vw, 96px); font-weight: 600; line-height: .9; color: var(--oz-accent); }
.oz-hero-main span { font-size: 16px; font-weight: 600; }
.oz-hero-main small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-hero-ring { position: relative; display: grid; justify-items: center; align-content: center; gap: 4px; min-width: 150px; }
.oz-hero-ring svg { width: 104px; height: 104px; transform: rotate(-90deg); }
.oz-hero-ring > span { position: absolute; top: 16px; height: 104px; display: grid; place-content: center; text-align: center; line-height: 1; }
.oz-hero-ring > span b { font-family: 'Cormorant Garamond', serif; font-size: 34px; font-weight: 600; }
.oz-hero-ring > span small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-hero-ring em { font-style: normal; font-size: 13px; font-weight: 600; }
.oz-ring-track { fill: none; stroke: hsl(var(--border)); stroke-width: 9; }
.oz-ring-fill { fill: none; stroke: var(--oz-accent); stroke-width: 9; stroke-linecap: round; transition: stroke-dasharray .6s cubic-bezier(.22,1,.36,1); }
.oz-hero-days { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 !important; background: none !important; }
.oz-hero-days div { display: grid; align-content: center; padding: 14px 16px; border-radius: 16px; background: hsl(var(--muted)); }
.oz-hero-days b { font-family: 'Cormorant Garamond', serif; font-size: 44px; font-weight: 600; line-height: 1; }
.oz-hero-days span { font-size: 13px; font-weight: 600; }
.oz-hero-days small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 14px; }
.oz-tile { display: grid; justify-items: start; align-content: start; gap: 2px; padding: 16px 18px; border: 1px solid hsl(var(--border)); border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; transition: border-color .2s; }
.oz-tile:disabled { cursor: default; }
.oz-tile.on { border-color: var(--oz-accent); box-shadow: inset 0 0 0 1px var(--oz-accent); }
.oz-tile b { font-family: 'Cormorant Garamond', serif; font-size: 44px; font-weight: 600; line-height: 1; color: var(--oz-accent); }
.oz-tile.is-no b, .oz-tile.is-none b { color: hsl(var(--muted-foreground)); }
.oz-tile span { font-weight: 600; }
.oz-tile small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 14px; margin-top: 14px; }
.oz-card { padding: 22px; border: 1px solid hsl(var(--border)); border-radius: 18px; background: hsl(var(--card)); }
.oz-card-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.oz-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.oz-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.oz-h3 { margin: 18px 0 0; font-size: 12px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-bars { display: grid; gap: 12px; margin: 18px 0 0; padding: 0; list-style: none; }
.oz-bars li { display: grid; grid-template-columns: 150px 1fr 40px; align-items: center; gap: 12px; }
.oz-bar-label { display: flex; align-items: center; gap: 8px; font-weight: 600; color: hsl(var(--foreground)); }
.oz-bar-label .wb-icon { width: 26px; height: 26px; color: var(--oz-accent); }
.oz-bar { height: 12px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.oz-bar i { display: block; height: 100%; border-radius: inherit; background: var(--oz-accent); transition: width .6s cubic-bezier(.22,1,.36,1); }
.oz-bars b { font-family: 'Cormorant Garamond', serif; font-size: 26px; font-weight: 600; text-align: right; }
.oz-menu-body { display: grid; grid-template-columns: 132px 1fr; gap: 18px; align-items: center; margin-top: 16px; }
.oz-donut { width: 132px; height: 132px; }
.oz-donut circle { fill: none; stroke-width: 14; }
.oz-donut-seg { stroke: var(--c); transform: rotate(-90deg); transform-origin: 50% 50%; transition: stroke-dasharray .6s cubic-bezier(.22,1,.36,1); }
.oz-donut-n { font-family: 'Cormorant Garamond', serif; font-size: 26px; font-weight: 600; fill: hsl(var(--foreground)); }
.oz-donut-l { font-size: 9px; font-weight: 600; fill: hsl(var(--muted-foreground)); }
.oz-menus { display: grid; gap: 6px; }
.oz-menus div { display: grid; grid-template-columns: 12px 44px 1fr; align-items: center; gap: 10px; padding: 6px 12px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-menus i { width: 12px; height: 12px; border-radius: 4px; background: var(--c); }
.oz-menus b { font-family: 'Cormorant Garamond', serif; font-size: 30px; font-weight: 600; line-height: 1.05; color: var(--c); }
.oz-menus span { font-size: 14px; font-weight: 600; }
.oz .is-meat { --c: var(--oz-clay); }
.oz .is-fish { --c: color-mix(in oklab, hsl(var(--chart-2)) 70%, hsl(var(--foreground))); }
.oz .is-veg { --c: var(--oz-accent); }
.oz-allergies { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.oz-allergies li { display: grid; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); box-shadow: inset 3px 0 0 hsl(var(--warning)); }
.oz-allergies b { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-list-plain { display: grid; gap: 0; margin: 12px 0 0; padding: 0; list-style: none; }
.oz-list-plain li { display: grid; padding: 10px 0; border-top: 1px solid hsl(var(--border)); }
.oz-list-plain li:first-child { border-top: 0; }
.oz-list-plain span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-songs { margin: 12px 0 0; padding: 0; list-style: none; counter-reset: song; display: grid; }
.oz-songs li { counter-increment: song; display: grid; grid-template-columns: 30px 1fr auto; align-items: baseline; gap: 8px; padding: 9px 0; border-top: 1px solid hsl(var(--border)); }
.oz-songs li:first-child { border-top: 0; }
.oz-songs li::before { content: counter(song, decimal-leading-zero); font-family: 'Cormorant Garamond', serif; font-style: italic; color: var(--oz-accent); }
.oz-songs span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-share { margin-top: 14px; }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 9px 18px; border: 1px solid var(--oz-accent); border-radius: 999px; background: var(--oz-accent); color: hsl(var(--background)); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: var(--oz-accent); }
.oz-btn.small { min-height: 40px; padding: 6px 14px; font-size: 13px; }
.oz-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--oz-warm); font-size: 14px; }
.oz-how { margin-top: 14px; }
.oz-how summary { cursor: pointer; font-weight: 600; color: var(--oz-accent); }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.oz-guests { margin-top: 14px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { min-height: 40px; padding: 6px 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 600; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: var(--oz-accent); color: hsl(var(--background)); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 14px; }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.3fr) 120px 100px minmax(140px, 1.2fr) minmax(160px, 1.6fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.oz-th { border-top: 0; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.oz-tr.is-fresh { animation: oz-flash 2.4s ease; border-radius: 10px; }
@keyframes oz-flash { from { background: color-mix(in oklab, hsl(var(--success)) 22%, transparent); } }
@keyframes oz-ring { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.7); opacity: 0; } }
.oz-head-title { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 24px; align-items: start; }
.oz-head-title > :not(.oz-feed) { grid-column: 1; }
.oz-feed { grid-column: 2; grid-row: 1 / span 4; align-self: center; width: 320px; display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.oz-feed li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--card) / .94); box-shadow: 0 8px 24px hsl(var(--foreground) / .08); animation: oz-in .5s cubic-bezier(.2, .9, .3, 1.2); }
.oz-feed li:nth-child(2) { opacity: .8; }
.oz-feed i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--oz-accent-soft); color: var(--oz-accent); font: 600 16px 'Cormorant Garamond', serif; font-style: normal; }
.oz-feed li.is-no i { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-feed span { display: grid; min-width: 0; }
.oz-feed b { overflow: hidden; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.oz-feed small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-feed em { font-size: 11px; font-style: normal; color: var(--oz-accent); }
@keyframes oz-in { from { opacity: 0; transform: translateY(-10px) scale(.96); } }
.oz-hero-main { position: relative; }
.oz-hero-main b.is-bump { animation: oz-bump .7s cubic-bezier(.2, .9, .3, 1.4); transform-origin: left bottom; }
@keyframes oz-bump { 40% { transform: scale(1.12); } }
.oz-gain { position: absolute; top: 14px; left: 150px; padding: 4px 10px; border-radius: 999px; background: hsl(var(--success)); color: hsl(var(--background)); font: 600 15px 'Hanken Grotesk', system-ui, sans-serif; font-style: normal; animation: oz-gain 2.6s ease forwards; }
@keyframes oz-gain { 0% { opacity: 0; transform: translateY(8px); } 12%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-10px); } }
.oz-more { justify-self: start; margin-top: 10px; padding: 6px 2px; border: 0; background: none; color: var(--oz-accent); font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.oz-guests .oz-card-head { align-items: center; }
.oz-search { flex: 1 1 200px; max-width: 280px; min-height: 40px; margin-left: auto; padding: 6px 14px; border: 1px solid hsl(var(--border)); border-radius: 999px; background: hsl(var(--background)); color: hsl(var(--foreground)); font: 14px 'Hanken Grotesk', system-ui, sans-serif; }
@media (prefers-reduced-motion: reduce) { .oz *, .oz *::after { animation: none !important; transition: none !important; } }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; font-style: normal; font-family: 'Cormorant Garamond', serif; font-weight: 700; font-size: 16px; background: var(--oz-accent-soft); color: var(--oz-accent); }
.oz-tr.is-waiting .oz-who i { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 600; text-decoration: none; }
.oz-chip.is-yes { background: var(--oz-accent); color: hsl(var(--background)); }
.oz-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px var(--oz-accent); color: var(--oz-accent); }
.oz-pips { display: flex; gap: 4px; color: hsl(var(--muted-foreground)); }
.oz-pips em { width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; font-style: normal; font-size: 12px; font-weight: 700; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); opacity: .55; }
.oz-pips em.on { background: var(--oz-accent-soft); color: var(--oz-accent); opacity: 1; box-shadow: inset 0 0 0 1px var(--oz-accent); }
.oz-small { font-size: 14px; }
.oz-msg { font-size: 14px; color: hsl(var(--muted-foreground)); font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.oz-empty { padding: 12px 4px; }
.oz-wall { margin-top: 28px; }
.oz-wall h2 { font-size: 32px; }
.oz-notes { columns: 3 260px; column-gap: 14px; margin-top: 16px; }
.oz-note { break-inside: avoid; margin: 0 0 14px; padding: 20px 20px 16px; border: 1px solid hsl(var(--border)); border-radius: 4px 16px 16px 4px; background: hsl(var(--card)); box-shadow: inset 3px 0 0 var(--oz-accent-soft); }
.oz-note blockquote { margin: 0; font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: 20px; line-height: 1.35; }
.oz-note figcaption { margin-top: 10px; font-size: 13px; font-weight: 600; color: var(--oz-accent); }
@media (max-width: 860px) {
  .oz-head-title { grid-template-columns: minmax(0, 1fr); }
  .oz-feed { grid-column: 1; grid-row: auto; width: auto; margin-top: 12px; }
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-tiles { grid-template-columns: repeat(2, 1fr); }
  .oz-bars li { grid-template-columns: 1fr 34px; }
  .oz-bar { grid-column: 1 / -1; grid-row: 2; }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'pips pips' 'menu menu' 'msg msg'; gap: 4px 12px; padding: 12px 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3) { grid-area: pips; padding-left: 42px; }
  .oz-tr > :nth-child(4) { grid-area: menu; padding-left: 42px; }
  .oz-tr > :nth-child(5) { grid-area: msg; padding-left: 42px; }
  .oz-tr .oz-msg:empty { display: none; }
  .oz-head { padding: 22px 18px; }
  .oz-hero { grid-template-columns: 1fr auto; }
  .oz-hero-days { grid-column: 1 / -1; }
  .oz-hero-ring { min-width: 128px; }
  .oz-menu-body { grid-template-columns: 112px 1fr; }
  .oz-donut { width: 112px; height: 112px; }
  .oz-head-sprig { width: 200px; }
}
`
