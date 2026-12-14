import * as React from 'react'
import { LookIcon } from './art'
import { LOOKS, ago, copyText, daysUntil, longDate, replies, shortDate, sides, time, tracklist, useLiveFeed, useMixtape, useNow, whatsapp } from './party'
import type { LiveEvent, MixtapeStore, Party, Reply, Rsvp } from './party'

/*
 * The hosts' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `nineties-forty-mixtape` store, the whole mixtape in play order for the DJ (drag a song, or use
 * its arrows, to move it: the order is saved as each row's `track`), the outfit tally, who is
 * still to answer (the store's `invited` rows) with a WhatsApp reminder, every dedication, and how
 * to share the link. Colours come from the Kunobi theme, so it follows light and dark mode.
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

const move = (ids: string[], id: string, to: number) => {
  const rest = ids.filter((x) => x !== id)
  rest.splice(Math.max(0, Math.min(rest.length, to)), 0, id)
  return rest
}

/** What just happened, in one line. */
const eventText = (e: LiveEvent, w: W) =>
  e.kind === 'song' ? w.evSong({ name: e.first, song: e.song }) : e.kind === 'joined' && e.rsvp === 'yes' ? w.evComing({ name: e.first }) : e.kind === 'joined' ? w.evReplied({ name: e.first }) : w.evChanged({ name: e.first })

/** The replies as a ring: coming, maybe, can't come and still to reply, with the people coming in the middle. */
function Donut({ parts, center, label }: { parts: { key: string; n: number }[]; center: number; label: string }) {
  const total = parts.reduce((n, p) => n + p.n, 0)
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg className="ox-donut" viewBox="0 0 140 140" role="img" aria-label={label}>
      <circle cx="70" cy="70" r={r} className="ox-donut-track" />
      {total > 0 && parts.map((p) => {
        const len = (p.n / total) * c
        const el = p.n > 0 ? <circle key={p.key} cx="70" cy="70" r={r} className={`ox-seg is-${p.key}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-offset} /> : null
        offset += len
        return el
      })}
      <text x="70" y="72" className="ox-donut-n">{center}</text>
      <text x="70" y="94" className="ox-donut-l">{label}</text>
    </svg>
  )
}

export function Organizer({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const { data, status, edit } = useMixtape()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState('')
  const [preview, setPreview] = React.useState<string[] | null>(null)
  const [dragId, setDragId] = React.useState<string | null>(null)
  const [error, setError] = React.useState('')
  const rows = React.useRef(new Map<string, HTMLLIElement>())
  const all = React.useMemo(() => replies(data), [data])
  const songs = React.useMemo(() => tracklist(all), [all])
  const byId = React.useMemo(() => new Map(all.map((r) => [r.id, r])), [all])
  const tz = party.timeZone
  const { events, fresh } = useLiveFeed(all, data !== undefined)
  const live = status.status === 'open'

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const people = yes.length + yes.reduce((n, r) => n + r.plus, 0)
  const maybePeople = maybe.length + maybe.reduce((n, r) => n + r.plus, 0)
  const going = all.filter((r) => r.rsvp !== 'no')
  const looks = LOOKS.map((l) => ({ look: l, n: going.filter((r) => r.look === l).length }))
  const lookMax = Math.max(1, ...looks.map((l) => l.n))
  const dedications = all.filter((r) => r.dedication).slice().reverse()

  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const rsvp = shortDate(party.rsvpBy, locale, tz)
  const shareText = w.shareMessage({ name: party.name, age: party.age, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, link: link || w.linkPlaceholder, rsvp })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], birthday: party.name, rsvp, link: link || w.linkPlaceholder })

  // The tracklist, as the DJ will play it (or as it is being dragged).
  const order = preview ?? songs.map((r) => r.id)
  const ordered = order.map((id) => byId.get(id)).filter((r): r is Reply => !!r)
  const { a: sideA } = sides(ordered)
  const placed = songs.some((r) => r.track > 0)

  const save = async (ids: string[]) => {
    setError('')
    if (!status.canEdit) return setError(w.cantEdit)
    const result = await edit((draft: MixtapeStore) => {
      ids.forEach((id, i) => {
        const g = draft.guests[id]
        if (g) g.track = i + 1
      })
    })
    if (result?.status !== 'applied' && result?.status !== 'unchanged') setError(result?.reason || w.notSaved)
  }
  const byTime = async () => {
    setError('')
    if (!status.canEdit) return setError(w.cantEdit)
    await edit((draft: MixtapeStore) => {
      for (const g of Object.values(draft.guests)) if (g && g.track) g.track = 0
    })
  }

  const onDown = (e: React.PointerEvent, id: string) => {
    e.preventDefault()
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    setDragId(id)
    setPreview(songs.map((r) => r.id))
  }
  const onMove = (e: React.PointerEvent) => {
    if (!dragId || !preview) return
    const others = preview.filter((id) => id !== dragId)
    let to = 0
    for (const id of others) {
      const rect = rows.current.get(id)?.getBoundingClientRect()
      if (rect && e.clientY > rect.top + rect.height / 2) to++
    }
    const next = move(preview, dragId, to)
    if (next.join() !== preview.join()) setPreview(next)
  }
  const onUp = () => {
    if (!dragId) return
    const ids = preview
    setDragId(null)
    setPreview(null)
    if (ids && ids.join() !== songs.map((r) => r.id).join()) void save(ids)
  }
  const step = (id: string, by: number) => {
    const ids = songs.map((r) => r.id)
    const at = ids.indexOf(id)
    if (at + by < 0 || at + by >= ids.length) return
    void save(move(ids, id, at + by))
  }

  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }
  const tracklistText = ordered
    .map((r, i) => `${i < sideA.length ? 'A' : 'B'}${i < sideA.length ? i + 1 : i + 1 - sideA.length}. ${r.song}${r.artist ? ` · ${r.artist}` : ''} (${r.first})`)
    .join('\n')

  const catererText = w.catererText({ name: party.name, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, people, maybe: maybePeople })

  const list: { key: string; name: string; reply?: Reply }[] = [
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
    <div className="ox">
      <style>{CSS}</style>
      <header className="ox-head">
        <div>
          <p className="ox-kicker">{w.kicker}</p>
          <h1>{w.title({ name: party.name, age: party.age })}</h1>
          <p className="ox-sub"><span className="ox-cap">{date}</span> · {time(party.start, locale, tz)} · {party.venue}</p>
          <p className="ox-ticker" aria-live="polite">
            {live && <span className="ox-live"><i aria-hidden="true" />{w.live}</span>}
            <span key={events[0]?.key ?? 'idle'} className={events[0] ? 'is-news' : ''}>{events[0] ? `${eventText(events[0], w)} · ${ago(events[0].at, now, w)}` : w.liveIdle}</span>
          </p>
        </div>
        <div className="ox-counts">
          <div className="is-main"><b>{people}</b><span>{w.peopleComing({ count: people })}</span><small>{w.ifMaybes({ count: maybePeople })}</small></div>
          <div><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday}</span><small>{rsvpDays > 0 ? `${w.rsvpBy({ date: rsvp })}` : w.rsvpClosed}</small></div>
          <div><b>{songs.length}</b><span>{w.songsOnTape({ count: songs.length })}</span><small>{w.side({ side: 'A' })} + {w.side({ side: 'B' })}</small></div>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="ox-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="ox-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`ox-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </section>

      <div className="ox-grid">
        <section className="ox-card ox-dj">
          <div className="ox-card-head">
            <div>
              <h2>{w.djTitle}</h2>
              <p className="ox-line">{w.djLine}</p>
            </div>
            <div className="ox-actions">
              <button type="button" className="ox-btn" onClick={() => copy('tracks', tracklistText)} disabled={!ordered.length}>{copied === 'tracks' ? w.copied : w.copyTracks}</button>
              {placed && <button type="button" className="ox-btn ghost" onClick={byTime}>{w.byTime}</button>}
            </div>
          </div>
          {error && <p className="ox-error" role="alert">{error}</p>}
          {ordered.length ? (
            <ol className={`ox-tracks ${dragId ? 'is-dragging' : ''}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              {ordered.map((r, i) => {
                const side = i < sideA.length ? 'A' : 'B'
                const n = side === 'A' ? i + 1 : i + 1 - sideA.length
                return (
                  <React.Fragment key={r.id}>
                    {(i === 0 || i === sideA.length) && <li className="ox-side" aria-hidden="true">{w.side({ side })}</li>}
                    <li ref={(el) => { if (el) rows.current.set(r.id, el); else rows.current.delete(r.id) }} className={`ox-track ${dragId === r.id ? 'is-held' : ''} is-${r.rsvp} ${fresh.has(r.id) ? 'is-new' : ''}`}>
                      <button type="button" className="ox-handle" aria-label={w.dragLabel({ song: r.song })} onPointerDown={(e) => onDown(e, r.id)}>
                        <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">{[3, 8, 13].map((y) => <g key={y}><circle cx="2.5" cy={y} r="1.5" /><circle cx="7.5" cy={y} r="1.5" /></g>)}</svg>
                      </button>
                      <span className="ox-tn">{side}{n}</span>
                      <span className="ox-tt">
                        <b>{r.song}</b>
                        <small>{[r.artist, w.addedBy({ name: r.name })].filter(Boolean).join(' · ')}{r.rsvp === 'no' ? ` · ${w.notComing}` : ''}</small>
                      </span>
                      <span className="ox-arrows">
                        <button type="button" aria-label={w.moveUp({ song: r.song })} disabled={i === 0} onClick={() => step(r.id, -1)}>↑</button>
                        <button type="button" aria-label={w.moveDown({ song: r.song })} disabled={i === ordered.length - 1} onClick={() => step(r.id, 1)}>↓</button>
                      </span>
                    </li>
                  </React.Fragment>
                )
              })}
            </ol>
          ) : (
            <p className="ox-muted">{w.noSongs}</p>
          )}
          <p className="ox-muted small">{placed ? w.orderedNote : w.timeNote}</p>
        </section>

        <div className="ox-stack">
          <section className="ox-card">
            <h2>{w.looksTitle}</h2>
            <p className="ox-line">{w.looksLine}</p>
            <ul className="ox-looks">
              {looks.map(({ look, n }) => (
                <li key={look}>
                  <span className="ox-look-icon"><LookIcon look={look} size={40} /></span>
                  <span>{w.looks[look]}</span>
                  <i><b style={{ width: `${(n / lookMax) * 100}%` }} /></i>
                  <output>{n}</output>
                </li>
              ))}
            </ul>
          </section>
          <section className="ox-card">
            <h2>{w.crowdTitle}</h2>
            <div className="ox-crowd">
              <Donut parts={[{ key: 'yes', n: yes.length }, { key: 'maybe', n: maybe.length }, { key: 'no', n: no.length }, { key: 'none', n: waiting.length }]} center={people} label={w.total} />
              <ul className="ox-legend">
                <li className="is-yes"><i />{w.rsvp.yes}<b>{yes.length}</b></li>
                <li className="is-maybe"><i />{w.rsvp.maybe}<b>{maybe.length}</b></li>
                <li className="is-no"><i />{w.rsvp.no}<b>{no.length}</b></li>
                <li className="is-none"><i />{w.noReply}<b>{waiting.length}</b></li>
              </ul>
            </div>
            <div className="ox-people">
              <div><b>{yes.length}</b><span>{w.guests({ count: yes.length })}</span></div>
              <div><b>{people - yes.length}</b><span>{w.plusOnes({ count: people - yes.length })}</span></div>
              <div className="total"><b>{people}</b><span>{w.total}</span></div>
            </div>
            <div className="ox-ready">
              <h3>{w.catererTitle}</h3>
              <p>{catererText}</p>
              <button type="button" className="ox-btn ghost" onClick={() => copy('caterer', catererText)}>{copied === 'caterer' ? w.copied : w.copyCaterer}</button>
            </div>
          </section>
        </div>
      </div>

      <section className="ox-card ox-list">
        <div className="ox-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="ox-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="ox-table" role="table">
          <div className="ox-tr ox-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colPlus}</span>
            <span role="columnheader">{w.colSong}</span>
            <span role="columnheader">{w.colLook}</span>
          </div>
          {list.map(({ key, name, reply }) => (
            <div key={key} className={`ox-tr ${reply ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-new' : ''}`} role="row">
              <span role="cell" className="ox-who">
                <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`ox-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : (
                  <a className="ox-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>
                )}
              </span>
              <span role="cell" className="ox-plain">{reply && reply.rsvp !== 'no' ? (reply.plus ? w.withPlus : w.alone) : '—'}</span>
              <span role="cell" className="ox-plain">{reply?.song ? `${reply.song}${reply.artist ? ` · ${reply.artist}` : ''}` : '—'}</span>
              <span role="cell" className="ox-plain">{reply && reply.rsvp !== 'no' ? w.looks[reply.look] : '—'}</span>
            </div>
          ))}
          {list.length === 0 && <p className="ox-muted">{w.nobody}</p>}
        </div>
      </section>

      <section className="ox-wall">
        <h2>{w.wallTitle({ name: party.name })}</h2>
        <p className="ox-line">{w.wallLine}</p>
        {dedications.length ? (
          <div className="ox-notes">
            {dedications.map((r, i) => (
              <figure key={r.id} className="ox-note" style={{ '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties}>
                <blockquote>{r.dedication}</blockquote>
                <figcaption>{r.name}{r.song ? <small> · {r.song}</small> : null}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="ox-muted">{w.noDedications}</p>
        )}
      </section>

      <section className="ox-card ox-share">
        <h2>{w.shareTitle}</h2>
        <p className="ox-line">{w.shareLine}</p>
        <div className="ox-share-body">
          <div>
            <textarea className="ox-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="ox-actions">
              <button type="button" className="ox-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
              <a className="ox-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="ox-hint">{w.noLink}</p>}
          </div>
          <details className="ox-how" open>
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            <p className="ox-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>
    </div>
  )
}

const CSS = `
.ox { --ox-accent: hsl(var(--chart-6, var(--primary))); --ox-accent-2: hsl(var(--chart-2, var(--primary))); width: 100%; max-width: 1240px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 56px; box-sizing: border-box; font-family: 'Space Grotesk', system-ui, sans-serif; font-size: 15px; line-height: 1.45; color: hsl(var(--foreground)); }
.ox * { box-sizing: border-box; }
.ox h1, .ox h2 { margin: 0; font-family: 'Bungee', 'Space Grotesk', sans-serif; font-weight: 400; }
.ox h2 { font-size: 19px; letter-spacing: .01em; }
.ox button, .ox a, .ox textarea { font-family: inherit; }
.ox :focus-visible { outline: 3px solid hsl(var(--ring, var(--primary))); outline-offset: 2px; }
.ox-cap::first-letter { text-transform: uppercase; }
.ox-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 18px; padding: 24px; border-radius: 22px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.ox-kicker { display: block; margin: 0; font-family: 'VT323', monospace; font-size: 19px; line-height: 1.1; letter-spacing: .06em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.ox-ticker { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 12px 0 0; font-size: 14px; color: hsl(var(--muted-foreground)); }
.ox-ticker .is-news { color: hsl(var(--foreground)); font-weight: 600; animation: ox-in .45s ease-out; }
.ox-live { display: inline-flex; align-items: center; gap: 7px; padding: 3px 10px 3px 8px; border-radius: 999px; background: hsl(var(--destructive) / .12); color: hsl(var(--destructive)); font-weight: 700; font-size: 13px; }
.ox-live i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.ox-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; animation: ox-ping 1.8s ease-out infinite; }
@keyframes ox-ping { from { transform: scale(.4); opacity: .9 } to { transform: scale(1.4); opacity: 0 } }
@keyframes ox-in { from { transform: translateY(6px) } to { transform: none } }
.ox-tr.is-new, .ox-track.is-new { animation: ox-flash 1.6s ease-out; }
@keyframes ox-flash { from { background-color: hsl(var(--primary) / .18) } }
.ox-crowd { display: grid; grid-template-columns: 140px 1fr; gap: 18px; align-items: center; margin-top: 12px; }
.ox-donut { width: 140px; height: 140px; }
.ox-donut circle { fill: none; stroke-width: 16; transform: rotate(-90deg); transform-origin: 70px 70px; }
.ox-donut-track { stroke: hsl(var(--muted)); }
.ox-seg.is-yes { stroke: var(--ox-accent); }
.ox-seg.is-maybe { stroke: var(--ox-accent-2); }
.ox-seg.is-no { stroke: hsl(var(--muted-foreground)); }
.ox-seg.is-none { stroke: hsl(var(--border)); }
.ox-donut-n { text-anchor: middle; font-family: 'VT323', monospace; font-size: 46px; fill: hsl(var(--foreground)); }
.ox-donut-l { text-anchor: middle; font-size: 12px; font-weight: 600; fill: hsl(var(--muted-foreground)); }
.ox-legend { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
.ox-legend li { display: grid; grid-template-columns: 12px 1fr auto; gap: 8px; align-items: center; }
.ox-legend i { width: 12px; height: 12px; border-radius: 4px; }
.ox-legend .is-yes i { background: var(--ox-accent); }
.ox-legend .is-maybe i { background: var(--ox-accent-2); }
.ox-legend .is-no i { background: hsl(var(--muted-foreground)); }
.ox-legend .is-none i { background: hsl(var(--border)); }
.ox-legend b { font-family: 'VT323', monospace; font-weight: 400; font-size: 22px; line-height: 1; }
.ox-ready { margin-top: 16px; padding: 14px 16px; border-radius: 14px; border: 1.5px dashed hsl(var(--border)); }
.ox-ready h3 { margin: 0; font-size: 15px; }
.ox-ready p { margin: 4px 0 10px; color: hsl(var(--muted-foreground)); font-size: 14px; }
@media (prefers-reduced-motion: reduce) { .ox-live i::after, .ox-ticker .is-news, .ox-tr.is-new, .ox-track.is-new { animation: none !important; } }
.ox-head h1 { margin: 6px 0 4px; font-size: clamp(26px, 4.4vw, 40px); line-height: 1.05; }
.ox-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.ox-counts { display: flex; flex-wrap: wrap; gap: 10px; }
.ox-counts div { display: grid; align-content: start; min-width: 140px; padding: 12px 16px; border-radius: 16px; background: hsl(var(--muted)); }
.ox-counts div.is-main { background: var(--ox-accent); color: hsl(var(--background)); }
.ox-counts div.is-main small { color: hsl(var(--background) / .8); }
.ox-counts b { font-family: 'VT323', monospace; font-size: 56px; font-weight: 400; line-height: .85; }
.ox-counts span { font-weight: 600; font-size: 14px; }
.ox-counts small { color: hsl(var(--muted-foreground)); font-size: 12px; }
.ox-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.ox-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 14px; }
.ox-tile { display: grid; justify-items: start; gap: 2px; padding: 14px 16px; border: 1.5px solid hsl(var(--border)); border-radius: 18px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; }
.ox-tile.on { border-color: hsl(var(--foreground)); }
.ox-tile b { font-family: 'VT323', monospace; font-weight: 400; font-size: 48px; line-height: .85; color: var(--ox-accent); }
.ox-tile.is-maybe b { color: hsl(var(--warning, var(--primary))); }
.ox-tile.is-no b, .ox-tile.is-none b { color: hsl(var(--muted-foreground)); }
.ox-tile span { font-weight: 700; }
.ox-tile small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.ox-grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: start; gap: 14px; margin-top: 14px; }
.ox-stack { display: grid; gap: 14px; }
.ox-card { padding: 20px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.ox-card-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; align-items: flex-start; }
.ox-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.ox-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); }
.ox-muted.small { font-size: 13px; }
.ox-error { margin: 10px 0 0; padding: 8px 12px; border-radius: 10px; background: hsl(var(--destructive) / .12); color: hsl(var(--destructive)); }
.ox-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.ox-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 8px 14px; border: 1.5px solid hsl(var(--foreground)); border-radius: 10px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.ox-btn.ghost { background: transparent; color: hsl(var(--foreground)); }
.ox-btn:disabled { opacity: .5; cursor: default; }
.ox-tracks { margin: 14px 0 0; padding: 0; list-style: none; user-select: none; }
.ox-side { margin: 10px 0 4px; font-family: 'Bungee', sans-serif; font-size: 13px; color: var(--ox-accent); }
.ox-track { display: grid; grid-template-columns: 30px 40px minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 8px 6px; border-radius: 12px; background: hsl(var(--muted) / .5); margin-bottom: 6px; transition: background .15s, box-shadow .15s; }
.ox-track.is-no { opacity: .75; }
.ox-track.is-held { background: hsl(var(--card)); box-shadow: 0 8px 22px -10px hsl(var(--foreground) / .45), inset 0 0 0 1.5px var(--ox-accent); }
.ox-handle { display: grid; place-items: center; width: 30px; height: 44px; border: 0; border-radius: 8px; background: transparent; color: hsl(var(--muted-foreground)); fill: currentColor; cursor: grab; touch-action: none; }
.ox-tracks.is-dragging, .ox-tracks.is-dragging .ox-handle { cursor: grabbing; }
.ox-tn { font-family: 'VT323', monospace; font-size: 24px; line-height: 1; color: hsl(var(--muted-foreground)); }
.ox-tt { display: grid; min-width: 0; }
.ox-tt b { font-family: 'Permanent Marker', cursive; font-weight: 400; font-size: 17px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ox-tt small { color: hsl(var(--muted-foreground)); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ox-arrows { display: flex; gap: 4px; }
.ox-arrows button { width: 40px; height: 40px; border: 1px solid hsl(var(--border)); border-radius: 8px; background: hsl(var(--card)); color: hsl(var(--foreground)); cursor: pointer; }
.ox-arrows button:disabled { opacity: .35; cursor: default; }
.ox-looks { display: grid; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; }
.ox-looks li { display: grid; grid-template-columns: 34px minmax(0, 10em) 1fr 26px; gap: 10px; align-items: center; }
.ox-look-icon { display: grid; place-items: center; height: 44px; border-radius: 10px; background: hsl(var(--muted)); }
.ox-looks i { height: 10px; border-radius: 5px; background: hsl(var(--muted)); overflow: hidden; }
.ox-looks b { display: block; height: 100%; border-radius: 5px; background: var(--ox-accent); }
.ox-looks output { font-family: 'VT323', monospace; font-size: 24px; text-align: right; }
.ox-people { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
.ox-people div { display: grid; padding: 10px 12px; border-radius: 14px; background: hsl(var(--muted)); }
.ox-people .total { background: hsl(var(--accent, var(--muted))); }
.ox-people b { font-family: 'VT323', monospace; font-weight: 400; font-size: 36px; line-height: .9; }
.ox-people span { font-size: 13px; font-weight: 600; color: hsl(var(--muted-foreground)); }
.ox-list { margin-top: 14px; }
.ox-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.ox-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.ox-tabs button { min-height: 40px; padding: 6px 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 600; cursor: pointer; }
.ox-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.ox-tabs small { opacity: .7; }
.ox-table { margin-top: 12px; }
.ox-tr { display: grid; grid-template-columns: minmax(180px, 1.3fr) 120px 110px minmax(160px, 1.5fr) 140px; gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.ox-th { border-top: 0; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.ox-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.ox-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ox-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px; background: hsl(var(--muted)); font-style: normal; font-weight: 800; font-size: 13px; }
.ox-who span { display: grid; min-width: 0; }
.ox-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ox-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.ox-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 700; text-decoration: none; }
.ox-chip.is-yes { background: var(--ox-accent); color: hsl(var(--background)); }
.ox-chip.is-maybe { background: hsl(var(--warning, var(--muted)) / .25); color: hsl(var(--foreground)); box-shadow: inset 0 0 0 1px hsl(var(--warning, var(--border))); }
.ox-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.ox-chip.is-none { box-shadow: inset 0 0 0 1.5px hsl(var(--foreground)); color: hsl(var(--foreground)); }
.ox-plain { font-size: 14px; overflow: hidden; text-overflow: ellipsis; }
.ox-wall { margin-top: 26px; }
.ox-wall h2 { font-size: 24px; }
.ox-notes { columns: 3 260px; column-gap: 14px; margin-top: 14px; }
.ox-note { break-inside: avoid; margin: 0 0 14px; padding: 16px 16px 12px; border-radius: 4px; background: hsl(var(--card)); box-shadow: 0 12px 26px -20px hsl(var(--foreground) / .6), inset 0 0 0 1px hsl(var(--border)), inset 0 4px 0 var(--ox-accent); transform: rotate(var(--tilt)); }
.ox-note blockquote { margin: 0; font-family: 'Permanent Marker', cursive; font-size: 17px; line-height: 1.4; }
.ox-note figcaption { margin-top: 10px; font-size: 13px; font-weight: 700; }
.ox-note figcaption small { font-weight: 400; color: hsl(var(--muted-foreground)); }
.ox-share { margin-top: 14px; }
.ox-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 22px; align-items: start; }
.ox-message { width: 100%; margin: 12px 0 10px; padding: 12px; border: 0; border-radius: 14px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.ox-hint { margin: 12px 0 0; padding: 10px 12px; border-radius: 12px; background: hsl(var(--muted)); font-size: 14px; }
.ox-how { margin-top: 12px; }
.ox-how summary { cursor: pointer; font-weight: 700; }
.ox-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
@media (max-width: 860px) {
  .ox-grid, .ox-share-body { grid-template-columns: 1fr; }
  .ox-tiles { grid-template-columns: repeat(2, 1fr); }
  .ox-th { display: none; }
  .ox-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'plus plus' 'song song' 'look look'; gap: 2px 12px; }
  .ox-tr > :nth-child(1) { grid-area: who; }
  .ox-tr > :nth-child(2) { grid-area: reply; }
  .ox-tr > :nth-child(3) { grid-area: plus; padding-left: 42px; }
  .ox-tr > :nth-child(4) { grid-area: song; padding-left: 42px; }
  .ox-tr > :nth-child(5) { grid-area: look; padding-left: 42px; }
  .ox-head { padding: 18px; }
  .ox-counts { width: 100%; display: grid; grid-template-columns: 1fr 1fr; }
  .ox-counts div { min-width: 0; }
  .ox-counts div.is-main { grid-column: 1 / -1; }
  .ox-crowd { grid-template-columns: 120px 1fr; gap: 14px; }
  .ox-donut { width: 120px; height: 120px; }
}
`
