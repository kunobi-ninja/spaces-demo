import * as React from 'react'
import { MENUS, cap, copyText, daysUntil, freshIds, liveText, leaderboard, longDate, replies, shortDate, time, useAnswers, useAnswersStatus, useLiveFeed, useNow, whatsapp } from './party'
import type { Menu, Party, Quiz, Reply, Rsvp } from './party'

/*
 * The couple's dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `wedding-quiz-answers` store, menus and plus-ones for the caterer, allergies, messages, the quiz
 * results (leaderboard, how many got each question right, the one that tricked most people), who
 * is still to answer (its `invited` rows) and how to share the link. Colours come from the theme.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const answers = (r: Reply, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

interface Props { party: Party; quiz: Quiz; w: W; locale: string }

export function Organizer({ party, quiz, w, locale }: Props) {
  const data = useAnswers()
  const status = useAnswersStatus()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState('')
  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }
  const all = React.useMemo(() => replies(data), [data])
  const events = useLiveFeed(all, status.status === 'open' && !!data)
  const fresh = freshIds(events, Date.now())
  const latest = events[0]
  const tz = party.timeZone
  const names = { a: party.partnerA, b: party.partnerB }

  const replied = all.filter((r) => r.rsvp)
  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !replied.some((r) => answers(r, name)))
  const plusYes = yes.filter((r) => r.plus)
  const people = yes.length + plusYes.length
  const maybePeople = maybe.length + maybe.filter((r) => r.plus).length

  // Plates for everyone who said yes, plus-ones included.
  const menus = MENUS.map((m) => ({ m, n: yes.filter((r) => r.menu === m).length + plusYes.filter((r) => r.plusMenu === m).length }))
  const unknownMenus = Math.max(0, people - menus.reduce((a, b) => a + b.n, 0))
  const allergies = yes.concat(maybe).filter((r) => r.allergy)
  const messages = all.filter((r) => r.message).slice().reverse()

  // The quiz.
  const board = leaderboard(all)
  const players = board.length
  const average = players ? Math.round(board.reduce((a, r) => a + (r.score ?? 0), 0) / players) : 0
  const perQuestion = quiz.questions.map((q, k) => {
    const answered = board.filter((r) => q.id in r.answers)
    const right = answered.filter((r) => r.answers[q.id] === q.correct).length
    // The wrong answer most people picked: what tricked them.
    const wrong = [0, 1, 2, 3].filter((o) => o !== q.correct).map((o) => ({ o, n: answered.filter((r) => r.answers[q.id] === o).length })).sort((a, b) => b.n - a.n)[0]
    return { q, k, answered: answered.length, pct: answered.length ? Math.round((right / answered.length) * 100) : 0, trap: wrong && wrong.n ? q.options[wrong.o] : '' }
  })
  const trickiest = perQuestion.filter((p) => p.answered).sort((a, b) => a.pct - b.pct)[0]

  const partyDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ ...names, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, link: link || w.linkPlaceholder, rsvp: shortDate(party.rsvpBy, locale, tz) })
  const nudge = (name: string) => w.nudgeMessage({ ...names, name: name.split(/\s+/)[0], rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })

  const rows: { key: string; name: string; reply?: Reply }[] = [
    ...all.map((r) => ({ key: r.id, name: r.name, reply: r })),
    ...waiting.filter((name) => !all.some((r) => answers(r, name))).map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.reply?.rsvp : row.reply?.rsvp === filter))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, replied.length + waiting.length],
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
  const menuName = (m: Menu | null) => (m ? w.menus[m] : '')
  const plates = menus.reduce((a, b) => a + b.n, 0)
  const catererText = [
    w.catererHead({ ...names, date: cap(date), count: plates }),
    ...menus.map(({ m, n }) => `${w.menus[m]}: ${n}`),
    ...(unknownMenus ? [w.menuUnknown({ count: unknownMenus })] : []),
    ...(allergies.length ? ['', `${w.allergyTitle}:`, ...allergies.map((r) => `- ${r.name}: ${r.allergy}`)] : []),
  ].join('\n')
  const invitedCount = Math.max(invited.length, replied.length + waiting.length)
  const ring = invitedCount ? Math.min(100, (replied.length / invitedCount) * 100) : 0
  const maxMenu = Math.max(1, ...menus.map((x) => x.n))

  return (
    <div className="oq">
      <style>{CSS}</style>
      <header className="oq-head">
        <div className="oq-head-title">
          <p className="oq-kicker">{w.kicker}</p>
          <h1>{w.title(names)}</h1>
          <p className="oq-sub">{cap(date)}, {time(party.start, locale, tz)}. {party.venue}</p>
          {status.status === 'open' && (
            <p className="oq-live" role="status" aria-live="polite">
              <i aria-hidden="true" />
              <b>{w.live}</b>
              {latest && <span key={latest.key}>{liveText(w, latest)} · {w.justNow}</span>}
            </p>
          )}
        </div>
        <div className="oq-hero">
          <div className="oq-hero-main">
            <b>{people}</b>
            <span>{w.heroPeople({ count: people })}</span>
            <small>{maybePeople ? w.tileMaybePeople({ count: maybePeople }) : w.tilePeople({ count: people })}</small>
          </div>
          <div className="oq-hero-ring">
            <svg viewBox="0 0 100 100" role="img" aria-label={w.heroReplied({ count: replied.length, total: invitedCount })}>
              <circle cx="50" cy="50" r="42" className="oq-ring-track" />
              <circle cx="50" cy="50" r="42" className="oq-ring-fill" pathLength={100} strokeDasharray={`${ring} 100`} />
            </svg>
            <span><b>{replied.length}</b><small>/ {invitedCount}</small></span>
            <em>{w.heroRepliedShort}</em>
          </div>
          <div className="oq-dates">
            <div><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toParty({ count: partyDays }) : w.partyToday}</span></div>
            <div><b>{Math.max(0, rsvpDays)}</b><span>{rsvpDays > 0 ? w.toRsvp({ count: rsvpDays }) : w.rsvpClosed}</span></div>
            <div><b>{players}</b><span>{w.heroPlayers({ count: players })}</span></div>
          </div>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="oq-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oq-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`oq-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </section>

      <div className="oq-grid three">
        <section className="oq-card">
          <div className="oq-card-head">
            <h2>{w.menuTitle}</h2>
            {plates > 0 && <button type="button" className="oq-btn ghost small" onClick={() => copy('caterer', catererText)}>{copied === 'caterer' ? w.copied : w.copyCaterer}</button>}
          </div>
          <p className="oq-line">{w.menuLine({ count: people })}</p>
          <ul className="oq-bars">
            {menus.map(({ m, n }) => (
              <li key={m}>
                <span>{w.menus[m]}</span>
                <i><em className={`is-${m}`} style={{ width: `${(n / maxMenu) * 100}%` }} /></i>
                <b>{n}</b>
              </li>
            ))}
          </ul>
          {unknownMenus > 0 && <p className="oq-muted">{w.menuUnknown({ count: unknownMenus })}</p>}
        </section>
        <section className="oq-card">
          <h2>{w.plusTitle}</h2>
          <p className="oq-line">{w.plusLine({ count: plusYes.length })}</p>
          {plusYes.length + maybe.filter((r) => r.plus).length ? (
            <ul className="oq-list">
              {yes.concat(maybe).filter((r) => r.plus).map((r) => (
                <li key={r.id}><b>{r.plusName || w.unnamed}</b><span>{w.withGuest({ name: r.name })}{r.rsvp === 'maybe' ? ` (${w.rsvp.maybe})` : ''}</span></li>
              ))}
            </ul>
          ) : <p className="oq-muted">{w.noPlus}</p>}
        </section>
        <section className="oq-card">
          <h2>{w.allergyTitle}</h2>
          {allergies.length ? (
            <ul className="oq-list">
              {allergies.map((r) => <li key={r.id}><b>{r.name}</b><span>{r.allergy}</span></li>)}
            </ul>
          ) : <p className="oq-muted">{w.noAllergies}</p>}
        </section>
      </div>

      <section className="oq-card oq-quiz">
        <div className="oq-quiz-head">
          <div>
            <h2>{w.quizTitle}</h2>
            <p className="oq-line">{players ? w.quizLine({ count: players, average: average.toLocaleString() }) : w.quizEmpty}</p>
          </div>
          <p className="oq-crown">
            <svg viewBox="0 0 24 18" width="24" height="18" aria-hidden="true"><path d="M2 16 L1 4 L7 9 L12 1 L17 9 L23 4 L22 16 Z" fill="hsl(var(--warning))" stroke="hsl(var(--foreground))" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            {w.crown}
          </p>
        </div>
        <div className="oq-grid two">
          <div>
            <h3>{w.boardTitle}</h3>
            {board.length ? (
              <ol className="oq-board">
                {board.slice(0, 10).map((r, k) => (
                  <li key={r.id} className={`${k === 0 ? 'first' : ''} ${fresh.has(r.id) ? 'is-fresh' : ''}`}>
                    <span className="pos">{k + 1}</span>
                    <span className="who">{r.name}</span>
                    <span className="right">{r.correct ?? 0}/{quiz.questions.length}</span>
                    <b>{(r.score ?? 0).toLocaleString()}</b>
                  </li>
                ))}
              </ol>
            ) : <p className="oq-muted">{w.quizEmpty}</p>}
          </div>
          <div>
            <h3>{w.perQuestionTitle}</h3>
            <ul className="oq-qs">
              {perQuestion.map((p) => (
                <li key={p.q.id} className={trickiest && p.q.id === trickiest.q.id ? 'is-trick' : ''}>
                  <span className="q">{p.q.q}</span>
                  <i><em style={{ width: `${p.pct}%` }} /></i>
                  <b>{p.answered ? `${p.pct}%` : '—'}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {trickiest && (
          <div className="oq-trick">
            <p className="oq-trick-label">{w.trickTitle}</p>
            <p className="oq-trick-q">{trickiest.q.q}</p>
            <p>{w.trickLine({ pct: trickiest.pct, answer: trickiest.q.options[trickiest.q.correct] })}{trickiest.trap ? ` ${w.trickTrap({ trap: trickiest.trap })}` : ''}</p>
          </div>
        )}
      </section>

      <section className="oq-card oq-share">
        <h2>{w.shareTitle}</h2>
        <p className="oq-line">{w.shareLine}</p>
        <div className="oq-share-body">
          <div>
            <textarea className="oq-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="oq-actions">
              <button type="button" className="oq-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
              <a className="oq-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="oq-hint">{w.noLink}</p>}
          </div>
          <details className="oq-how" open>
            <summary>{w.howTitle}</summary>
            <ol>{(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}</ol>
            <p className="oq-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>

      <section className="oq-card">
        <div className="oq-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="oq-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="oq-table" role="table">
          <div className="oq-tr oq-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colMenu}</span>
            <span role="columnheader">{w.colQuiz}</span>
          </div>
          {rows.map(({ key, name, reply }) => (
            <div key={key} className={`oq-tr ${reply?.rsvp ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-fresh' : ''}`} role="row">
              <span role="cell" className="oq-who">
                <b>{name}</b>
                <small>{reply?.at && reply.rsvp ? w.replied({ date: shortDate(reply.at, locale, tz) }) : w.notYet}</small>
              </span>
              <span role="cell">
                {reply?.rsvp ? <em className={`oq-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : <a className="oq-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="oq-small">
                {reply?.rsvp && reply.rsvp !== 'no' ? [menuName(reply.menu), reply.plus ? `+1 ${reply.plusName}${reply.plusMenu ? ` (${menuName(reply.plusMenu)})` : ''}` : '', reply.allergy].filter(Boolean).join(' · ') || '—' : '—'}
              </span>
              <span role="cell" className="oq-small">{reply?.score !== null && reply?.score !== undefined ? w.quizCell({ score: reply.score.toLocaleString(), correct: reply.correct ?? 0, total: quiz.questions.length }) : w.notPlayed}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oq-muted oq-empty">{w.nobody}</p>}
        </div>
      </section>

      <section className="oq-card">
        <h2>{w.wallTitle(names)}</h2>
        {messages.length ? (
          <div className="oq-notes">
            {messages.map((r) => (
              <figure key={r.id} className="oq-note">
                <blockquote>{r.message}</blockquote>
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : <p className="oq-muted">{w.noMessages}</p>}
      </section>
    </div>
  )
}

const CSS = `
.oq { max-width: 1180px; margin: 0 auto; padding: 24px 16px 64px; color: hsl(var(--foreground)); font: 400 16px/1.45 'DM Sans', system-ui, sans-serif; display: grid; gap: 18px; }
.oq *, .oq *::before, .oq *::after { box-sizing: border-box; }
.oq h1, .oq h2, .oq h3 { font-family: 'Archivo Black', 'DM Sans', system-ui, sans-serif; font-weight: 400; letter-spacing: -.01em; margin: 0; }
.oq h1 { font-size: clamp(28px, 6vw, 42px); line-height: 1.05; }
.oq h2 { font-size: 22px; }
.oq h3 { font-size: 16px; margin-bottom: 10px; }
.oq-head { display: grid; gap: 18px; padding: 22px; border-radius: 24px; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); }
.oq-live { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 10px 0 0; font-size: 14px; }
.oq-live i { position: relative; width: 9px; height: 9px; border-radius: 50%; background: hsl(var(--success)); }
.oq-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid hsl(var(--success)); animation: oq-ring 2s ease-out infinite; }
.oq-live b { color: hsl(var(--success)); }
.oq-live span { color: hsl(var(--muted-foreground)); animation: oq-flash 1.6s ease; }
.oq-hero { display: grid; gap: 12px; grid-template-columns: 1fr auto; }
@media (min-width: 900px) { .oq-hero { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.5fr); } }
.oq-hero-main { display: grid; align-content: center; padding: 14px 18px; border-radius: 18px; background: hsl(var(--success) / .12); }
.oq-hero-main b { font: 400 clamp(56px, 10vw, 88px)/.95 'Archivo Black', sans-serif; letter-spacing: -.03em; }
.oq-hero-main span { font-weight: 700; }
.oq-hero-main small { color: hsl(var(--muted-foreground)); }
.oq-hero-ring { position: relative; display: grid; justify-items: center; align-content: center; gap: 2px; min-width: 128px; padding: 10px 14px; border-radius: 18px; background: hsl(var(--muted) / .6); }
.oq-hero-ring svg { width: 100px; height: 100px; transform: rotate(-90deg); }
.oq-hero-ring > span { position: absolute; top: 10px; height: 100px; display: grid; place-content: center; text-align: center; line-height: 1; }
.oq-hero-ring > span b { font: 400 28px 'Archivo Black', sans-serif; }
.oq-hero-ring > span small { color: hsl(var(--muted-foreground)); font-size: 12px; }
.oq-hero-ring em { font-style: normal; font-weight: 700; font-size: 13px; }
.oq-ring-track { fill: none; stroke: hsl(var(--border)); stroke-width: 10; }
.oq-ring-fill { fill: none; stroke: hsl(var(--success)); stroke-width: 10; stroke-linecap: round; transition: stroke-dasharray .6s ease; }
.oq-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.oq-tr.is-fresh, .oq-board li.is-fresh { animation: oq-flash 2.4s ease; }
@keyframes oq-flash { from { background: hsl(var(--success) / .25); } }
@keyframes oq-ring { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.8); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .oq *, .oq *::after { animation: none !important; transition: none !important; } }
.oq-kicker { margin: 0 0 4px; color: hsl(var(--muted-foreground)); font-weight: 600; }
.oq-sub { margin: 6px 0 0; color: hsl(var(--muted-foreground)); }
.oq-dates { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; grid-column: 1 / -1; }
@media (min-width: 900px) { .oq-dates { grid-column: auto; } }
.oq-dates div { display: grid; align-content: center; padding: 10px 14px; border-radius: 16px; background: hsl(var(--muted) / .6); min-width: 0; }
.oq-dates b { font: 400 28px/1 'Archivo Black', sans-serif; }
.oq-dates span { color: hsl(var(--muted-foreground)); font-size: 14px; }
.oq-status { margin: 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.oq-tiles { display: grid; gap: 10px; grid-template-columns: repeat(2, 1fr); }
@media (min-width: 800px) { .oq-tiles { grid-template-columns: repeat(4, 1fr); } }
.oq-tile { display: grid; gap: 2px; text-align: left; padding: 14px 16px; border-radius: 18px; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); color: hsl(var(--foreground)); cursor: pointer; font: inherit; border-top: 6px solid var(--accent); }
.oq-tile.is-yes { --accent: hsl(var(--success)); }
.oq-tile.is-maybe { --accent: hsl(var(--warning)); }
.oq-tile.is-no { --accent: hsl(var(--muted-foreground)); }
.oq-tile.is-none { --accent: hsl(var(--primary)); }
.oq-tile.on { outline: 2px solid hsl(var(--ring, var(--primary))); }
.oq-tile b { font: 400 34px/1 'Archivo Black', sans-serif; }
.oq-tile span { font-weight: 600; }
.oq-tile small { color: hsl(var(--muted-foreground)); }
.oq-grid { display: grid; gap: 18px; }
@media (min-width: 900px) { .oq-grid.three { grid-template-columns: repeat(3, 1fr); } .oq-grid.two { grid-template-columns: 1fr 1.2fr; } }
.oq-card { background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-radius: 20px; padding: 18px; min-width: 0; }
.oq-line { margin: 4px 0 14px; color: hsl(var(--muted-foreground)); }
.oq-muted { margin: 8px 0 0; color: hsl(var(--muted-foreground)); }
.oq-bars, .oq-list, .oq-qs, .oq-board { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.oq-bars li { display: grid; grid-template-columns: 70px 1fr 32px; align-items: center; gap: 10px; font-weight: 600; }
.oq-bars i, .oq-qs i { display: block; height: 12px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.oq-bars em, .oq-qs em { display: block; height: 100%; border-radius: 999px; }
.oq-bars em.is-meat { background: hsl(var(--chart-1)); }
.oq-bars em.is-fish { background: hsl(var(--chart-2)); }
.oq-bars em.is-veg { background: hsl(var(--success)); }
.oq-bars b { text-align: right; font-variant-numeric: tabular-nums; }
.oq-list li { display: grid; padding: 8px 12px; border-radius: 12px; background: hsl(var(--muted) / .6); }
.oq-list span { color: hsl(var(--muted-foreground)); font-size: 14px; }
.oq-quiz-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: start; margin-bottom: 8px; }
.oq-crown { display: inline-flex; align-items: center; gap: 8px; margin: 0; padding: 8px 14px; border-radius: 999px; background: hsl(var(--warning) / .18); font-weight: 700; }
.oq-board li { display: grid; grid-template-columns: 26px 1fr auto auto; gap: 10px; align-items: center; padding: 8px 12px; border-radius: 12px; background: hsl(var(--muted) / .6); }
.oq-board li.first { background: hsl(var(--warning) / .25); }
.oq-board .pos { font: 400 15px 'Archivo Black', sans-serif; }
.oq-board .who { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oq-board .right { color: hsl(var(--muted-foreground)); font-size: 14px; }
.oq-board b { font-variant-numeric: tabular-nums; }
.oq-qs li { display: grid; grid-template-columns: 1fr 90px 44px; gap: 10px; align-items: center; font-size: 14px; padding: 4px 6px; border-radius: 10px; }
.oq-qs li.is-trick { background: hsl(var(--destructive) / .12); }
.oq-qs .q { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oq-qs em { background: hsl(var(--primary)); }
.oq-qs b { text-align: right; font-variant-numeric: tabular-nums; }
.oq-trick { margin-top: 16px; padding: 14px 16px; border-radius: 16px; background: hsl(var(--destructive) / .1); border: 1px solid hsl(var(--destructive) / .3); }
.oq-trick p { margin: 0; }
.oq-trick-label { font-weight: 700; color: hsl(var(--destructive)); }
.oq-trick-q { font: 400 18px/1.25 'Archivo Black', sans-serif; margin: 4px 0 !important; }
.oq-share-body { display: grid; gap: 18px; }
@media (min-width: 900px) { .oq-share-body { grid-template-columns: 1fr 1fr; } }
.oq-message { width: 100%; font: 400 15px/1.45 'DM Sans', sans-serif; padding: 12px; border-radius: 12px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); resize: vertical; }
.oq-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.oq-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 9px 16px; border-radius: 999px; border: 1px solid hsl(var(--primary)); background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); font: 600 15px 'DM Sans', sans-serif; cursor: pointer; text-decoration: none; }
.oq-btn.ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.oq-btn.small { min-height: 40px; padding: 6px 14px; font-size: 14px; }
.oq-hint { margin: 8px 0 0; font-size: 14px; color: hsl(var(--muted-foreground)); }
.oq-how summary { font-weight: 700; cursor: pointer; }
.oq-how ol { padding-left: 20px; display: grid; gap: 6px; }
.oq-list-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; align-items: center; margin-bottom: 12px; }
.oq-tabs { display: flex; flex-wrap: wrap; gap: 4px; }
.oq-tabs button { min-height: 40px; padding: 6px 14px; border-radius: 999px; border: 1px solid hsl(var(--border)); background: transparent; color: hsl(var(--foreground)); font: 600 14px 'DM Sans', sans-serif; cursor: pointer; }
.oq-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oq-tabs small { opacity: .7; }
.oq-table { display: grid; }
.oq-tr { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); align-items: center; }
.oq-th { display: none; }
@media (min-width: 800px) { .oq-tr { grid-template-columns: 1.2fr 130px 1.6fr 1fr; } .oq-th { display: grid; color: hsl(var(--muted-foreground)); font-size: 13px; font-weight: 600; border-top: 0; } }
.oq-who { display: grid; }
.oq-who small { color: hsl(var(--muted-foreground)); }
.oq-small { font-size: 14px; color: hsl(var(--muted-foreground)); }
.oq-chip { display: inline-block; padding: 4px 10px; border-radius: 999px; font: 600 13px 'DM Sans', sans-serif; font-style: normal; text-decoration: none; }
.oq-chip.is-yes { background: hsl(var(--success) / .18); color: hsl(var(--foreground)); }
.oq-chip.is-maybe { background: hsl(var(--warning) / .22); color: hsl(var(--foreground)); }
.oq-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oq-chip.is-none { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); }
.oq-tr.is-waiting b { color: hsl(var(--muted-foreground)); }
.oq-empty { padding: 12px 4px; }
.oq-notes { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); margin-top: 12px; }
.oq-note { margin: 0; padding: 14px 16px; border-radius: 16px; background: hsl(var(--muted) / .6); border-left: 6px solid hsl(var(--chart-1)); }
.oq-note:nth-child(3n+2) { border-left-color: hsl(var(--chart-2)); }
.oq-note:nth-child(3n) { border-left-color: hsl(var(--warning)); }
.oq-note blockquote { margin: 0 0 8px; font-size: 16px; }
.oq-note figcaption { color: hsl(var(--muted-foreground)); font-size: 14px; font-weight: 600; }
`
