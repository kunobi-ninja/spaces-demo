import * as React from 'react'
import { ART_CSS, MiniBalloon, TugOfWar } from './art'
import { LIVE_CSS, LiveDot, LiveToasts } from './live'
import { useVotes } from './store'
import { TEAMS, copyText, daysUntil, longDate, reveal, shortDate, teamVars, time, useLiveFeed, useNow, votes, whatsapp } from './party'
import type { Party, Rsvp, TeamId, Vote } from './party'

/*
 * The parents' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies and headcount,
 * the team split, every hunch and message, the reveal control, the guest list with reminders, and
 * how to share the link.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Whether vote `v` answers for the invited name `name` (same name, accents and case aside). */
const answers = (v: Vote, name: string) => {
  const a = normalize(v.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

/**
 * The reveal control. Why the answer is written only now, and never before:
 * every guest's page reads the store's plain fields (`revealed`, `answer`, `revealedAt`), and the
 * rules cannot hide a plain field from them. If the answer sat in the store, or in data/party.json,
 * ahead of time, anyone curious could read it from the page's data before the party. So the
 * parents keep it in their heads until they press "Reveal now"; only then is it written, and every
 * open invitation turns into a scratch card at that moment. Guests cannot write these fields
 * (their rules only let them change their own row); the owner in Kunobi and the link's `editor` can.
 */
function RevealControl({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const { data, status, edit } = useVotes()
  const result = reveal(data)
  const [pick, setPick] = React.useState<TeamId | ''>('')
  const [confirm, setConfirm] = React.useState<'' | 'reveal' | 'undo'>('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const tz = party.timeZone
  const canEdit = status.status === 'open' && !!status.canEdit

  const save = async (change: Parameters<typeof edit>[0]) => {
    setBusy(true)
    setError('')
    const r = await edit(change)
    setBusy(false)
    if (r?.status !== 'applied' && r?.status !== 'unchanged') return setError(w.revealFailed({ reason: r?.reason || r?.status || '' }))
    setConfirm('')
    setPick('')
  }
  const doReveal = () =>
    pick &&
    save((d) => {
      d.answer = pick
      d.revealed = 'yes'
      d.revealedAt = new Date().toISOString()
    })
  const undo = () =>
    save((d) => {
      d.answer = 'none'
      d.revealed = 'no'
      d.revealedAt = ''
    })

  if (result.revealed && result.answer) {
    const team = party.teams[result.answer]
    return (
      <div className={`oz-reveal is-revealed is-${result.answer}`}>
        <p className="oz-reveal-done">
          <span aria-hidden="true">{team.emoji}</span>
          {w.revealedLine({ label: team.label, date: result.at ? shortDate(result.at, locale, tz) : '', time: result.at ? time(result.at, locale, tz) : '' })}
        </p>
        {confirm === 'undo' ? (
          <div className="oz-confirm" role="alertdialog" aria-labelledby="oz-undo-q">
            <b id="oz-undo-q">{w.undoConfirm}</b>
            <p>{w.undoConfirmLine}</p>
            <div className="oz-actions">
              <button type="button" className="oz-btn danger" disabled={busy} onClick={undo}>{busy ? w.revealSaving : w.undoYes}</button>
              <button type="button" className="oz-btn ghost" onClick={() => setConfirm('')}>{w.undoNo}</button>
            </div>
          </div>
        ) : (
          <button type="button" className="oz-btn ghost" disabled={!canEdit} onClick={() => setConfirm('undo')}>{w.undo}</button>
        )}
        {error && <p className="oz-error" role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <div className="oz-reveal">
      <span className="oz-label" id="oz-pick">{w.revealPick}</span>
      <div className="oz-pick" role="radiogroup" aria-labelledby="oz-pick">
        {TEAMS.map((t) => (
          <button key={t} type="button" role="radio" className={`is-${t}`} aria-checked={pick === t} disabled={!canEdit} onClick={() => { setPick(t); setConfirm('') }}>
            <span aria-hidden="true">{party.teams[t].emoji}</span> {party.teams[t].label}
          </button>
        ))}
      </div>
      {confirm === 'reveal' && pick ? (
        <div className="oz-confirm" role="alertdialog" aria-labelledby="oz-reveal-q">
          <b id="oz-reveal-q">{w.revealConfirm({ label: party.teams[pick].label })}</b>
          <p>{w.revealConfirmLine}</p>
          <div className="oz-actions">
            <button type="button" className={`oz-btn team is-${pick}`} disabled={busy} onClick={doReveal}>{busy ? w.revealSaving : w.revealYes}</button>
            <button type="button" className="oz-btn ghost" onClick={() => setConfirm('')}>{w.revealNo}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="oz-btn big" disabled={!canEdit} onClick={() => (pick ? setConfirm('reveal') : setError(w.revealPickFirst))}>
          <MiniBalloon size={16} color="currentColor" /> {w.revealNow}
        </button>
      )}
      {!canEdit && status.status === 'open' && <p className="oz-muted">{w.readOnly}</p>}
      {error && <p className="oz-error" role="alert">{error}</p>}
    </div>
  )
}

/** The replies as a ring: coming, maybe, can't come and still to reply. */
function Donut({ parts, label, center, sub }: { parts: { n: number; tone: string; text: string }[]; label: string; center: number; sub: string }) {
  const total = parts.reduce((n, p) => n + p.n, 0)
  const r = 42
  const c = 2 * Math.PI * r
  let at = 0
  return (
    <figure className="oz-donut" role="img" aria-label={`${label}: ${parts.map((p) => `${p.n} ${p.text}`).join(', ')}`}>
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <circle cx="55" cy="55" r={r} className="oz-donut-track" />
        {total > 0 && parts.map((p) => {
          const len = (p.n / total) * c
          const el = p.n > 0 && <circle key={p.tone} cx="55" cy="55" r={r} className={`oz-donut-arc is-${p.tone}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-at} />
          at += len
          return el
        })}
      </svg>
      <figcaption><b>{center}</b><span>{sub}</span></figcaption>
    </figure>
  )
}

function CopyRow({ glyph, title, text, w }: { glyph: string; title: string; text: string; w: W }) {
  const [done, setDone] = React.useState(false)
  return (
    <div className="oz-ready-row">
      <span className="oz-ready-icon" aria-hidden="true">{glyph}</span>
      <div><b>{title}</b><p>{text}</p></div>
      <button type="button" className="oz-btn ghost" onClick={async () => { if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1800) } }}>{done ? w.copied : w.copyShort}</button>
    </div>
  )
}

export function Organizer({ party, w: words, locale }: { party: Party; w: W; locale: string }) {
  const w = words.org as W
  const { data, status } = useVotes()
  // Who was invited lives in the store, per visitor: guests on the link never receive it.
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState(false)
  const all = React.useMemo(() => votes(data), [data])
  const tz = party.timeZone

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const people = yes.reduce((n, r) => n + r.people, 0)
  const maybePeople = maybe.reduce((n, r) => n + r.people, 0)
  const hunches = all.filter((r) => r.sign || r.hunch || r.babyName).slice().reverse()
  const messages = all.filter((r) => r.message).slice().reverse()

  const feed = useLiveFeed(all, status.status === 'open' && !!data)
  const countA = all.filter((r) => r.team === 'a').length
  const countB = all.filter((r) => r.team === 'b').length
  const lead = countA === countB ? w.leadTie : w.leadTeam({ label: party.teams[countA > countB ? 'a' : 'b'].label })
  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ a: party.teams.a.label, b: party.teams.b.label, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, reveal: time(party.revealAt, locale, tz), link: link || w.linkPlaceholder, rsvp: shortDate(party.rsvpBy, locale, tz) })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })

  const rows: { key: string; name: string; vote?: Vote }[] = [
    ...all.map((r) => ({ key: r.id, name: r.name, vote: r })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.vote : row.vote?.rsvp === filter))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['maybe', w.rsvp.maybe, maybe.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const cateringText = w.readyCateringText({ people, maybe: maybePeople, date: shortDate(party.start, locale, tz) })
  const names = all.filter((r) => r.babyName).map((r) => `${r.babyName} (${r.team ? party.teams[r.team].label : ''})`)
  const namesText = names.length ? w.readyNamesText({ count: names.length, list: names.join(', ') }) : w.readyNamesNone
  const tiles: [Filter, number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tilePeople({ count: people })],
    ['maybe', maybe.length, w.tileMaybe({ count: maybe.length }), w.tileMaybePeople({ count: maybePeople })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
  ]

  return (
    <div className="gr oz" style={teamVars(party)}>
      <style>{ART_CSS + LIVE_CSS + CSS}</style>
      <LiveToasts events={feed.events} party={party} w={words} />
      <header className="oz-head">
        <div className="oz-head-top">
          <div>
            <p className="oz-kicker"><MiniBalloon size={14} /> {w.kicker}</p>
            <h1>{w.title}</h1>
            <p className="oz-sub">{date}, {time(party.start, locale, tz)}. {party.venue}</p>
          </div>
          {status.status === 'open' && <LiveDot label={words.live} />}
        </div>
        <dl className="oz-big">
          <div><dt>{w.bigPeople}</dt><dd>{people}</dd><small>{w.bigFamilies({ count: yes.length })}{maybePeople ? `, ${w.tileMaybePeople({ count: maybePeople })}` : ''}</small></div>
          <div><dt>{w.bigReplies}</dt><dd>{all.length}<em>/{Math.max(all.length, invited.length)}</em></dd><small>{w.bigWaiting({ count: waiting.length })}</small></div>
          <div><dt>{w.bigDays}</dt><dd>{Math.max(0, partyDays)}</dd><small>{partyDays > 0 ? (rsvpDays > 0 ? w.bigRsvp({ count: rsvpDays }) : w.rsvpClosed) : w.partyToday}</small></div>
          <div className="oz-big-split"><dt>{w.bigSplit}</dt><dd><span className="is-a">{countA}</span><em>:</em><span className="is-b">{countB}</span></dd><small>{lead}</small></div>
        </dl>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oz-replies">
      <div className="oz-card oz-donut-card">
        <h2>{w.repliesTitle}</h2>
        <Donut label={w.repliesTitle} center={all.length} sub={w.tileInvited({ count: Math.max(all.length, invited.length) })} parts={[{ n: yes.length, tone: 'yes', text: w.rsvp.yes }, { n: maybe.length, tone: 'maybe', text: w.rsvp.maybe }, { n: no.length, tone: 'no', text: w.rsvp.no }, { n: waiting.length, tone: 'none', text: w.noReply }]} />
      </div>
      <div className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </div>
      </section>

      <section className="oz-card oz-ready">
        <h2>{w.readyTitle}</h2>
        <p className="oz-line">{w.readyLine}</p>
        <CopyRow glyph="🍰" title={w.readyCatering} text={cateringText} w={w} />
        <CopyRow glyph="✍️" title={w.readyNames} text={namesText} w={w} />
      </section>

      <div className="oz-grid">
        <section className="oz-card oz-reveal-card">
          <h2>{w.revealTitle}</h2>
          <p className="oz-line">{w.revealLine}</p>
          <RevealControl party={party} w={w} locale={locale} />
        </section>
        <section className="oz-card">
          <div className="oz-h2-row"><h2>{w.splitTitle}</h2>{status.status === 'open' && <LiveDot label={words.live} />}</div>
          <p className="oz-line">{w.splitLine}</p>
          <div className="oz-tug">
            <TugOfWar
              fresh={all.filter((r) => feed.fresh.includes(r.id)).map((r) => r.first)}
              a={all.filter((r) => r.team === 'a').map((r) => r.first)}
              b={all.filter((r) => r.team === 'b').map((r) => r.first)}
              labels={[party.teams.a.label, party.teams.b.label]}
              emoji={[party.teams.a.emoji, party.teams.b.emoji]}
              empty={words.splitEmpty}
              votes={(n) => words.votes({ count: n })}
            />
          </div>
        </section>
      </div>

      <div className="oz-grid">
        <section className="oz-card">
          <h2>{w.hunchesTitle}</h2>
          {hunches.length ? (
            <ul className="oz-hunches">
              {hunches.map((r) => (
                <li key={r.id} className={r.team ? `is-${r.team}` : ''}>
                  <b>{r.team ? party.teams[r.team].emoji : ''} {r.name}</b>
                  {r.sign && <small>{words.signs[r.sign]}</small>}
                  {r.hunch && <p className="gr-hand">{r.hunch}</p>}
                  {r.babyName && <small>{words.nameIdea({ name: r.babyName })}</small>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="oz-muted">{w.noHunches}</p>
          )}
        </section>
        <section className="oz-card">
          <h2>{w.wallTitle}</h2>
          <p className="oz-line">{w.wallLine}</p>
          {messages.length ? (
            <ul className="oz-messages">
              {messages.map((r) => (
                <li key={r.id}>
                  <blockquote>{r.message}</blockquote>
                  <span>{r.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="oz-muted">{w.noMessages}</p>
          )}
        </section>
      </div>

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
            <span role="columnheader">{w.colTeam}</span>
            <span role="columnheader">{w.colMessage}</span>
          </div>
          {rows.map(({ key, name, vote }) => (
            <div key={key} className={`oz-tr ${vote ? '' : 'is-waiting'}`} role="row">
              <span role="cell" className="oz-who">
                <i className={vote?.team ? `is-${vote.team}` : ''} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{vote ? w.replied({ date: vote.at ? shortDate(vote.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {vote ? <em className={`oz-chip is-${vote.rsvp}`}>{w.rsvp[vote.rsvp]}</em> : (
                  <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>
                )}
              </span>
              <span role="cell" className="oz-num">{vote && vote.rsvp !== 'no' ? vote.people : '—'}</span>
              <span role="cell" className="oz-team">{vote?.team ? `${party.teams[vote.team].emoji} ${party.teams[vote.team].label}` : '—'}</span>
              <span role="cell" className="oz-msg">{vote?.message || ''}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
      </section>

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
    </div>
  )
}

const CSS = `
.oz {
  --gr-stock: hsl(var(--card));
  --gr-stock-deep: hsl(var(--muted));
  --gr-ink: hsl(var(--foreground));
  --gr-soft: hsl(var(--muted-foreground));
  --gr-a-wash: color-mix(in oklab, var(--team-a) 18%, hsl(var(--card)));
  --gr-b-wash: color-mix(in oklab, var(--team-b) 18%, hsl(var(--card)));
  --gr-a-ink: color-mix(in oklab, var(--team-a) 80%, hsl(var(--foreground)));
  --gr-b-ink: color-mix(in oklab, var(--team-b) 80%, hsl(var(--foreground)));
  --gr-white: hsl(var(--card));
  --gr-sun: hsl(var(--warning));
  width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 20px) 48px; box-sizing: border-box;
  font-family: var(--gr-text); font-size: 15px; line-height: 1.45; color: hsl(var(--foreground));
}
.oz * { box-sizing: border-box; }
.oz .gr-tug-fill, .oz .gr-balloon .gr-ink-a, .oz .gr-balloon .gr-ink-b { mix-blend-mode: normal; }
.oz h1, .oz h2 { font-family: var(--gr-display); font-weight: 400; margin: 0; }
.oz h2 { font-size: 22px; }
.oz button, .oz a, .oz textarea { font-family: var(--gr-text); }
.oz :focus-visible { outline: 3px solid hsl(var(--ring)); outline-offset: 2px; }
.oz-head { position: relative; overflow: hidden; padding: 24px; border-radius: 20px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); background-image: radial-gradient(circle, color-mix(in oklab, var(--team-a) 30%, transparent) 1.6px, transparent 2px), radial-gradient(circle, color-mix(in oklab, var(--team-b) 26%, transparent) 1.6px, transparent 2px); background-size: 18px 18px; background-position: 0 0, 9px 9px; }
.oz-head-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
.oz-head-top > div { padding: 4px 10px 6px 0; background: hsl(var(--card)); border-radius: 8px; }
.oz-kicker { display: inline-flex; align-items: center; gap: 6px; margin: 0; font-size: 14px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.oz-head h1 { margin: 8px 0 4px; font-size: clamp(30px, 5vw, 44px); line-height: 1.05; }
.oz-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.oz-sub::first-letter { text-transform: uppercase; }
.oz-big { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0 0; }
.oz-big > div { display: grid; align-content: start; padding: 14px 16px; border-radius: 16px; background: hsl(var(--card)); box-shadow: 0 0 0 1px hsl(var(--border)); }
.oz-big dt { order: 1; font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.oz-big dd { order: 0; display: flex; align-items: baseline; gap: 4px; margin: 0; font: 400 clamp(38px, 6vw, 54px)/1 var(--gr-display); }
.oz-big dd em { font-style: normal; font-size: .45em; color: hsl(var(--muted-foreground)); }
.oz-big small { order: 2; margin-top: 4px; font-size: 13px; line-height: 1.35; color: hsl(var(--muted-foreground)); }
.oz-big small::first-letter { text-transform: uppercase; }
.oz-big-split dd .is-a { color: var(--gr-a-ink); }
.oz-big-split dd .is-b { color: var(--gr-b-ink); }
.oz-replies { display: grid; grid-template-columns: minmax(220px, 300px) 1fr; gap: 12px; margin-top: 16px; }
.oz-replies .oz-tiles { margin: 0; grid-template-columns: 1fr 1fr; }
.oz-donut { position: relative; width: 170px; margin: 12px auto 0; }
.oz-donut svg { display: block; width: 100%; transform: rotate(-90deg); }
.oz-donut-track { fill: none; stroke: hsl(var(--muted)); stroke-width: 12; }
.oz-donut-arc { fill: none; stroke-width: 12; stroke-linecap: round; }
.oz-donut-arc.is-yes { stroke: hsl(var(--success)); }
.oz-donut-arc.is-maybe { stroke: hsl(var(--warning)); }
.oz-donut-arc.is-no { stroke: hsl(var(--muted-foreground)); }
.oz-donut-arc.is-none { stroke: hsl(var(--border)); }
.oz-donut figcaption { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
.oz-donut figcaption b { font: 400 40px/1 var(--gr-display); }
.oz-donut figcaption span { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-tile::before { content: ''; width: 10px; height: 10px; margin-bottom: 6px; border-radius: 50%; }
.oz-tile.is-yes::before { background: hsl(var(--success)); }
.oz-tile.is-maybe::before { background: hsl(var(--warning)); }
.oz-tile.is-no::before { background: hsl(var(--muted-foreground)); }
.oz-tile.is-none::before { background: hsl(var(--border)); }
.oz-ready { margin-top: 16px; }
.oz-ready-row { display: grid; grid-template-columns: auto 1fr auto; gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid hsl(var(--border)); }
.oz-ready-row p { margin: 2px 0 0; font-size: 14px; color: hsl(var(--muted-foreground)); }
.oz-ready-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: hsl(var(--muted)); font-size: 20px; }
.oz-h2-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.oz .gr-live { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oz .gr-toasts { top: 64px; }
.oz-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.oz-tile { display: grid; justify-items: start; gap: 2px; padding: 16px 18px; border: 1.5px solid hsl(var(--border)); border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; }
.oz-tile.on { border-color: hsl(var(--foreground)); }
.oz-tile b { font-family: var(--gr-display); font-weight: 400; font-size: 40px; line-height: 1; }
.oz-tile.is-no b, .oz-tile.is-none b { color: hsl(var(--muted-foreground)); }
.oz-tile span { font-weight: 700; }
.oz-tile small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 16px; margin-top: 16px; }
.oz-card { padding: 22px; border-radius: 18px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); }
.oz-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.oz-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); }
.oz-tug { margin-top: 18px; }
.oz-reveal-card { border-width: 2px; border-color: hsl(var(--foreground) / .5); }
.oz-reveal { display: grid; gap: 12px; margin-top: 16px; }
.oz-label { font-weight: 700; }
.oz-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.oz-pick button { padding: 14px 10px; border: 2px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--card)); color: hsl(var(--foreground)); font-family: var(--gr-display); font-size: 20px; cursor: pointer; }
.oz-pick button.is-a[aria-checked='true'] { border-color: var(--team-a); background: var(--gr-a-wash); }
.oz-pick button.is-b[aria-checked='true'] { border-color: var(--team-b); background: var(--gr-b-wash); }
.oz-pick button:disabled { opacity: .5; cursor: default; }
.oz-confirm { padding: 14px 16px; border-radius: 14px; background: hsl(var(--muted)); }
.oz-confirm b { font-size: 17px; }
.oz-confirm p { margin: 4px 0 10px; color: hsl(var(--muted-foreground)); }
.oz-reveal-done { display: flex; align-items: center; gap: 10px; margin: 0; padding: 14px 16px; border-radius: 14px; font-weight: 700; }
.oz-reveal-done span { font-size: 30px; }
.oz-reveal.is-a .oz-reveal-done { background: var(--gr-a-wash); }
.oz-reveal.is-b .oz-reveal-done { background: var(--gr-b-wash); }
.oz-reveal > .oz-btn { justify-self: start; }
.oz-error { margin: 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--destructive) / .12); color: hsl(var(--foreground)); }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-confirm .oz-actions { margin-top: 0; }
.oz-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px 18px; border: 1.5px solid hsl(var(--foreground)); border-radius: 999px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.oz-btn:disabled { opacity: .5; cursor: default; }
.oz-btn.ghost { background: transparent; color: hsl(var(--foreground)); }
.oz-btn.big { padding: 14px 26px; font-size: 17px; }
.oz-btn.team.is-a { background: var(--team-a); border-color: var(--team-a); color: var(--gr-white); }
.oz-btn.team.is-b { background: var(--team-b); border-color: var(--team-b); color: var(--gr-white); }
.oz-btn.danger { background: hsl(var(--destructive)); border-color: hsl(var(--destructive)); color: hsl(var(--destructive-foreground)); }
.oz-hunches, .oz-messages { display: grid; gap: 10px; margin: 14px 0 0; padding: 0; list-style: none; }
.oz-hunches li { display: grid; gap: 2px; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-hunches li.is-a { background: var(--gr-a-wash); box-shadow: inset 4px 0 0 var(--team-a); }
.oz-hunches li.is-b { background: var(--gr-b-wash); box-shadow: inset 4px 0 0 var(--team-b); }
.oz-hunches small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.oz-hunches p { margin: 0; font-family: var(--gr-hand); font-size: 20px; line-height: 1.25; }
.oz-messages li { padding: 12px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-messages blockquote { margin: 0; font-size: 16px; }
.oz-messages span { display: block; margin-top: 6px; font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.oz-share, .oz-list { margin-top: 16px; }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); font-size: 14px; }
.oz-how { margin-top: 14px; }
.oz-how summary { cursor: pointer; font-weight: 700; }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.oz-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { min-height: 36px; padding: 6px 12px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 700; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 14px; }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.3fr) 120px 80px 130px minmax(160px, 1.8fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.oz-th { border-top: 0; font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.oz-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; font-style: normal; font-weight: 700; font-size: 13px; background: hsl(var(--muted)); }
.oz-who i.is-a { background: var(--gr-a-wash); color: var(--gr-a-ink); }
.oz-who i.is-b { background: var(--gr-b-wash); color: var(--gr-b-ink); }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 700; text-decoration: none; }
.oz-chip.is-yes { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oz-chip.is-maybe { box-shadow: inset 0 0 0 1.5px hsl(var(--foreground)); }
.oz-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px hsl(var(--foreground)); color: hsl(var(--foreground)); }
.oz-num, .oz-team { font-size: 14px; }
.oz-msg { font-size: 14px; color: hsl(var(--muted-foreground)); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.oz-empty { padding: 12px 4px; }
@media (max-width: 860px) {
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-tiles { grid-template-columns: repeat(2, 1fr); }
  .oz-big { grid-template-columns: 1fr 1fr; }
  .oz-replies { grid-template-columns: 1fr; }
  .oz-ready-row { grid-template-columns: auto 1fr; }
  .oz-ready-row .oz-btn { grid-column: 2; justify-self: start; }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'num num' 'team team' 'msg msg'; gap: 4px 12px; padding: 12px 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3) { display: none; }
  .oz-tr > :nth-child(4) { grid-area: team; padding-left: 42px; }
  .oz-tr > :nth-child(5) { grid-area: msg; padding-left: 42px; }
  .oz-tr .oz-msg:empty { display: none; }
  .oz-head { padding: 20px 16px; }
}
`
