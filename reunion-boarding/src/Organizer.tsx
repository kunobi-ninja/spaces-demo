import * as React from 'react'
import { useVotes } from './store'
import { candidates, copyText, daysUntil, guests, longDate, shortDate, tally, time, useNow, whatsapp } from './party'
import { Avatars, LIVE_CSS, LiveDot, LiveToast, useLiveFeed } from './live'
import type { Guest, Party, Rsvp, Store } from './party'

/*
 * The organizers' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Step one, the date poll's
 * results with the best date suggested and a button to lock it (the store's `locked` field, which
 * guests cannot change). Step two, once locked: who is coming, everyone's "then and now" line, the
 * memories for the slideshow, the guest list with reminders, and how to share the link.
 * It uses only the theme's colours, so it follows light and dark mode. `lw` are the invitation's
 * words, for the live news it shares with the invitation.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'voted' | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const answers = (g: Guest, name: string) => {
  const a = normalize(g.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

/** A ring chart of the answers, with the number answered in the middle. */
function Donut({ slices, center, label }: { slices: { key: string; n: number; cls: string }[]; center: number; label: string }) {
  const total = slices.reduce((n, s) => n + s.n, 0) || 1
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg className="oz-donut" viewBox="0 0 140 140" role="img" aria-label={`${center} ${label}`}>
      <circle cx="70" cy="70" r={r} className="oz-donut-track" />
      {slices.filter((s) => s.n > 0).map((s) => {
        const len = (s.n / total) * c
        const el = <circle key={s.key} cx="70" cy="70" r={r} className={`oz-donut-seg ${s.cls}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
        offset += len
        return el
      })}
      <text x="70" y="70" textAnchor="middle" className="oz-donut-n">{center}</text>
      <text x="70" y="92" textAnchor="middle" className="oz-donut-l">{label}</text>
    </svg>
  )
}

export function Organizer({ party, w, lw, locale }: { party: Party; w: W; lw: W; locale: string }) {
  const { data, status, edit } = useVotes()
  const now = useNow()
  const tz = party.timeZone
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const all = React.useMemo(() => guests(data), [data])
  const dates = candidates(party)
  const date = dates.find((d) => d.id === data?.locked)
  const locked = !!date
  const [filter, setFilter] = React.useState<Filter>('all')
  const [confirm, setConfirm] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const [copied, setCopied] = React.useState('')
  const listRef = React.useRef<HTMLElement>(null)
  const { fresh, latest } = useLiveFeed(all, status.status === 'open')

  const tallies = tally(party, all)
  const best = tallies.find((t) => t.best)
  const maxVotes = Math.max(1, ...tallies.map((t) => t.yes + t.ifneeded + t.no))
  const voters = all.filter((g) => Object.keys(g.votes).length > 0)
  const byRsvp = (r: Rsvp) => all.filter((g) => g.rsvp === r)
  const yes = byRsvp('yes')
  const maybe = byRsvp('maybe')
  const no = byRsvp('no')
  const plusOnes = yes.reduce((n, g) => n + g.plusOne, 0)
  const waiting = invited.filter((name) => !all.some((g) => answers(g, name) && (locked ? g.rsvp : Object.keys(g.votes).length)))
  const nowLines = all.filter((g) => g.now)
  const memories = all.filter((g) => g.memory)

  const day = (iso: string) => `${longDate(iso, locale, tz)} · ${time(iso, locale, tz)}`
  const link = party.inviteLink.trim() || w.linkPlaceholder
  const shareText = date
    ? w.shareLocked({ year: party.classOf, years: party.years, date: day(date.start), venue: party.venue, rsvp: shortDate(party.rsvpBy, locale, tz), link })
    : w.sharePoll({ year: party.classOf, years: party.years, vote: shortDate(party.voteBy, locale, tz), link })
  const nudge = (name: string) => (date ? w.nudgeRsvp : w.nudgeVote)({ name: name.split(/\s+/)[0], year: party.classOf, date: date ? shortDate(date.start, locale, tz) : '', by: shortDate(date ? party.rsvpBy : party.voteBy, locale, tz), link })

  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    }
  }

  const setLocked = async (id: string) => {
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    setBusy(true)
    setError('')
    const result = await edit((draft: Store) => {
      draft.locked = id
    })
    setBusy(false)
    setConfirm('')
    if (result?.status !== 'applied' && result?.status !== 'unchanged') setError(w.lockError({ reason: result?.reason || '' }))
  }

  const rows: { key: string; name: string; g?: Guest }[] = [
    ...all.map((g) => ({ key: g.id, name: g.name, g })),
    ...invited.filter((name) => !all.some((g) => answers(g, name))).map((name) => ({ key: `wait:${name}`, name })),
  ].filter(({ g }) => {
    if (filter === 'all') return true
    if (filter === 'none') return locked ? !g?.rsvp : !g || !Object.keys(g.votes).length
    if (filter === 'voted') return !!g && Object.keys(g.votes).length > 0
    return g?.rsvp === filter
  })
  const everyone = all.length + invited.filter((n) => !all.some((g) => answers(g, n))).length
  const tabs: [Filter, string, number][] = locked
    ? [['all', w.all, everyone], ['yes', w.rsvp.yes, yes.length], ['maybe', w.rsvp.maybe, maybe.length], ['no', w.rsvp.no, no.length], ['none', w.noReply, waiting.length]]
    : [['all', w.all, everyone], ['voted', w.voted, voters.length], ['none', w.notVoted, waiting.length]]

  const voteDays = daysUntil(party.voteBy, now)
  const partyDays = date ? daysUntil(date.start, now) : 0
  const bestDate = best ? dates.find((d) => d.id === best.id) : undefined
  const answered = locked ? yes.length + maybe.length + no.length : voters.length
  const total = Math.max(invited.length, everyone)

  // The donut: the share of each answer, with the classmates still to answer.
  const slices: { key: Filter; label: string; n: number; cls: string }[] = locked
    ? [
        { key: 'yes', label: w.rsvp.yes, n: yes.length, cls: 'yes' },
        { key: 'maybe', label: w.rsvp.maybe, n: maybe.length, cls: 'if' },
        { key: 'no', label: w.rsvp.no, n: no.length, cls: 'no' },
        { key: 'none', label: w.noReply, n: waiting.length, cls: 'none' },
      ]
    : [
        { key: 'voted', label: w.voted, n: voters.length, cls: 'yes' },
        { key: 'none', label: w.notVoted, n: waiting.length, cls: 'none' },
      ]
  const pickFilter = (key: Filter) => {
    setFilter(filter === key ? 'all' : key)
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The latest answers, newest first.
  const rel = React.useMemo(() => { try { return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }) } catch { return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }) } }, [locale])
  const ago = (iso: string) => {
    const min = Math.round((new Date(iso).getTime() - now) / 60000)
    if (Math.abs(min) < 60) return rel.format(min, 'minute')
    const h = Math.round(min / 60)
    if (Math.abs(h) < 24) return rel.format(h, 'hour')
    return rel.format(Math.round(h / 24), 'day')
  }
  const activity = [...all].filter((g) => g.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  const act = (g: Guest) => ({ yes: w.actYes, maybe: w.actMaybe, no: w.actNo }[g.rsvp ?? ''] ?? w.actVoted)({ name: g.first })

  // Copy-ready text: the poll so far for the committee, or the headcount for the venue.
  const people = yes.length + plusOnes
  const summary = date
    ? w.venueText({ year: party.classOf, date: longDate(date.start, locale, tz), hours: `${time(date.start, locale, tz)}–${time(date.end, locale, tz)}`, venue: party.venue, gate: party.gate, people, coming: yes.length, plus: plusOnes, maybe: maybe.length })
    : w.committeeText({ year: party.classOf, voters: voters.length, invited: invited.length, lines: [...tallies].sort((a, b) => b.score - a.score).map((t) => w.committeeLine({ date: longDate(dates.find((d) => d.id === t.id)!.start, locale, tz), yes: t.yes, ifneeded: t.ifneeded, no: t.no })).join('\n') })

  return (
    <div className="oz">
      <style>{LIVE_CSS + CSS}</style>
      <LiveToast event={latest} w={lw} />
      <header className="oz-head">
        <div className="oz-head-top">
          <div>
            <p className="oz-kicker">{w.kicker}</p>
            <h1>{w.title({ year: party.classOf, years: party.years })}</h1>
            <p className="oz-sub">{party.school} · {party.venue}</p>
          </div>
          <div className="oz-state">
            {status.status === 'open' && <LiveDot label={lw.live} />}
            <span className={`oz-pill ${date ? 'on' : ''}`}>{date ? w.pollLocked({ date: shortDate(date.start, locale, tz) }) : w.pollOpen}</span>
          </div>
        </div>
        <div className="oz-big" aria-label={w.repliesTitle}>
          {locked ? (
            <>
              <div><b>{people}</b><span>{w.tileComing({ count: people })}</span><small>{w.tileMaybeSub({ count: maybe.length })}</small></div>
              <div><b>{answered}<em>/{total}</em></b><span>{w.bigReplied({ count: answered })}</span><small>{waiting.length ? w.tileWaitingCount({ count: waiting.length }) : w.allAnswered}</small></div>
              <div className="is-clock"><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.bigDaysParty({ count: partyDays }) : w.partyToday}</span><small>{w.rsvpBy({ date: shortDate(party.rsvpBy, locale, tz) })}</small></div>
            </>
          ) : (
            <>
              <div><b>{voters.length}<em>/{total}</em></b><span>{w.tileVoted({ count: voters.length })}</span><small>{waiting.length ? w.tileWaitingCount({ count: waiting.length }) : w.allAnswered}</small></div>
              <div><b>{best ? best.yes : 0}</b><span>{bestDate ? w.tileBest({ date: shortDate(bestDate.start, locale, tz) }) : w.tileNoBest}</span>{best && <small>{w.tileBestSub({ count: best.ifneeded })}</small>}</div>
              <div className="is-clock"><b>{Math.max(0, voteDays)}</b><span>{voteDays > 0 ? w.bigDaysVote({ count: voteDays }) : w.voteClosed}</span><small>{w.voteBy({ date: shortDate(party.voteBy, locale, tz) })}</small></div>
            </>
          )}
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <div className="oz-grid">
        <section className="oz-card">
          <h2>{w.repliesTitle}</h2>
          {total > 0 ? (
            <div className="oz-donut-wrap">
              <Donut slices={slices} center={answered} label={locked ? w.donutReplied : w.donutVoted} />
              <ul className="oz-legend">
                {slices.map((s) => (
                  <li key={s.key}>
                    <button type="button" aria-pressed={filter === s.key} onClick={() => pickFilter(s.key)}>
                      <i className={s.cls} aria-hidden="true" />
                      <span>{s.label}</span>
                      <b>{s.n}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="oz-muted">{w.nobody}</p>
          )}
        </section>
        <section className="oz-card">
          <div className="oz-card-head">
            <h2>{w.activityTitle}</h2>
            {all.length > 0 && <Avatars rows={locked ? yes : voters} max={5} />}
          </div>
          {activity.length ? (
            <ul className="oz-activity">
              {activity.map((g) => (
                <li key={g.id} className={fresh.has(g.id) ? 'is-fresh' : ''}>
                  <i className={g.rsvp === 'yes' || (!g.rsvp && Object.keys(g.votes).length) ? 'yes' : g.rsvp === 'maybe' ? 'if' : 'no'} aria-hidden="true" />
                  <span>{act(g)}</span>
                  <small>{ago(g.at)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="oz-muted">{w.noActivity}</p>
          )}
        </section>
      </div>

      <section className="oz-card oz-poll">
        <h2>{w.pollTitle}</h2>
        <p className="oz-line">{locked ? w.pollLineLocked : w.pollLine}</p>
        {error && <p className="oz-error" role="alert">{error}</p>}
        <ol className="oz-dates">
          {dates.map((d) => {
            const t = tallies.find((x) => x.id === d.id)!
            const isLocked = d.id === data?.locked
            return (
              <li key={d.id} className={`${t.best ? 'is-best' : ''} ${isLocked ? 'is-locked' : ''}`}>
                <div className="oz-date">
                  <b className="oz-cap">{longDate(d.start, locale, tz)}</b>
                  <span>{time(d.start, locale, tz)}</span>
                  {t.best && !locked && <em className="oz-badge">{w.best}</em>}
                  {isLocked && <em className="oz-badge on">{w.lockedTag}</em>}
                </div>
                <div className="oz-bars" role="img" aria-label={w.tallyAria({ yes: t.yes, ifneeded: t.ifneeded, no: t.no })}>
                  <i className="yes" style={{ width: `${(t.yes / maxVotes) * 100}%` }} />
                  <i className="if" style={{ width: `${(t.ifneeded / maxVotes) * 100}%` }} />
                  <i className="no" style={{ width: `${(t.no / maxVotes) * 100}%` }} />
                </div>
                <p className="oz-counts"><span><i className="yes" />{t.yes} {w.tallyYes}</span><span><i className="if" />{t.ifneeded} {w.tallyIf}</span><span><i className="no" />{t.no} {w.tallyNo}</span></p>
                {!locked && (
                  confirm === d.id ? (
                    <div className="oz-confirm">
                      <p>{w.confirmLock({ date: shortDate(d.start, locale, tz) })}</p>
                      <div className="oz-actions">
                        <button type="button" className="oz-btn" disabled={busy} onClick={() => setLocked(d.id)}>{w.confirmYes}</button>
                        <button type="button" className="oz-btn ghost" onClick={() => setConfirm('')}>{w.confirmNo}</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className={`oz-btn ${t.best ? '' : 'ghost'} oz-lock`} onClick={() => setConfirm(d.id)}>{w.lockThis}</button>
                  )
                )}
              </li>
            )
          })}
        </ol>
        {locked && <button type="button" className="oz-text-btn" disabled={busy} onClick={() => setLocked('')}>{w.reopen}</button>}
      </section>

      <div className="oz-grid">
        <section className="oz-card">
          <h2>{w.thenNowTitle}</h2>
          <p className="oz-line">{w.thenNowLine}</p>
          {nowLines.length ? (
            <ul className="oz-now">
              {nowLines.map((g) => <li key={g.id}><b>{g.name}</b><span>{g.now}</span></li>)}
            </ul>
          ) : (
            <p className="oz-muted">{locked ? w.thenNowEmpty : w.afterLock}</p>
          )}
        </section>
        <section className="oz-card">
          <div className="oz-card-head">
            <div>
              <h2>{w.memoriesTitle}</h2>
              <p className="oz-line">{w.memoriesLine}</p>
            </div>
            {memories.length > 0 && <button type="button" className="oz-btn ghost" onClick={() => copy('memories', memories.map((g) => `“${g.memory}” — ${g.name}`).join('\n\n'))}>{copied === 'memories' ? w.copied : w.copyMemories}</button>}
          </div>
          {memories.length ? (
            <div className="oz-memories">
              {memories.map((g) => (
                <figure key={g.id}>
                  <blockquote>{g.memory}</blockquote>
                  <figcaption>{g.name}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="oz-muted">{locked ? w.memoriesEmpty : w.afterLock}</p>
          )}
        </section>
      </div>

      <section className="oz-card oz-summary">
        <h2>{w.summaryTitle}</h2>
        <p className="oz-line">{locked ? w.summaryLineLocked : w.summaryLinePoll}</p>
        <pre className="oz-receipt">{summary}</pre>
        <div className="oz-actions">
          <button type="button" className="oz-btn" onClick={() => copy('summary', summary)}>{copied === 'summary' ? w.copied : w.copySummary}</button>
          <a className="oz-btn ghost" href={whatsapp(summary)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
        </div>
      </section>

      <section className="oz-card oz-list" ref={listRef}>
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
            <span role="columnheader">{w.colVotes}</span>
            <span role="columnheader">{w.colReply}</span>
          </div>
          {rows.map(({ key, name, g }) => {
            const pending = locked ? !g?.rsvp : !g || !Object.keys(g.votes).length
            return (
              <div key={key} className={`oz-tr ${g ? '' : 'is-waiting'}`} role="row">
                <span role="cell" className="oz-who">
                  <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                  <span>
                    <b>{name}</b>
                    <small>{g?.at ? w.replied({ date: shortDate(g.at, locale, tz) }) : w.notYet}</small>
                  </span>
                </span>
                <span role="cell" className="oz-dots">
                  {dates.map((d) => {
                    const v = g?.votes[d.id]
                    return <i key={d.id} className={v ? `is-${v}` : ''} title={`${shortDate(d.start, locale, tz)}: ${v ? w.votes[v] : '—'}`} />
                  })}
                </span>
                <span role="cell" className="oz-reply">
                  {g?.rsvp && <em className={`oz-chip is-${g.rsvp}`}>{w.rsvp[g.rsvp]}{g.rsvp !== 'no' && g.plusOne ? ` ${w.plusOne}` : ''}</em>}
                  {pending && <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
                </span>
              </div>
            )
          })}
          {rows.length === 0 && <p className="oz-muted">{w.nobody}</p>}
        </div>
      </section>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{locked ? w.shareLineLocked : w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={8} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={() => copy('share', shareText)}>{copied === 'share' ? w.copied : w.copy}</button>
              <a className="oz-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!party.inviteLink.trim() && <p className="oz-hint">{w.noLink}</p>}
          </div>
          <details className="oz-how" open>
            <summary>{w.howTitle}</summary>
            <ol>{(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}</ol>
            <p className="oz-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>
    </div>
  )
}

const CSS = `
.oz {
  --oz-accent: hsl(var(--primary));
  /* The live pieces (toast, dot, initials) come from live.tsx; here they take the theme's colours. */
  --rb-live: hsl(var(--primary)); --rb-orange: hsl(var(--primary)); --rb-sky: hsl(var(--primary) / .55); --rb-flap-amber: hsl(var(--muted-foreground));
  --rb-paper: hsl(var(--card)); --rb-ink: hsl(var(--foreground)); --rb-night: hsl(var(--card)); --rb-flap: hsl(var(--muted)); --rb-flap-ink: hsl(var(--foreground));
  --rb-shadow: hsl(var(--foreground) / .25); --rb-text: 'Barlow', system-ui, sans-serif; --rb-display: 'Barlow Condensed', system-ui, sans-serif; --rb-ease: cubic-bezier(.22, 1, .36, 1);
 width: 100%; max-width: 1180px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 24px) 56px; box-sizing: border-box; font-family: 'Barlow', system-ui, sans-serif; font-size: 15px; line-height: 1.45; color: hsl(var(--foreground)); }
.oz * { box-sizing: border-box; }
.oz h1, .oz h2 { margin: 0; font-family: 'Barlow Condensed', system-ui, sans-serif; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; }
.oz h2 { font-size: 24px; }
.oz button, .oz a, .oz textarea { font-family: inherit; }
.oz :focus-visible { outline: 3px solid hsl(var(--ring)); outline-offset: 2px; }
.oz-cap::first-letter { text-transform: uppercase; }
.oz-head { padding: 24px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.oz-head-top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px 16px; }
.oz-big { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 20px; }
.oz-big > div { display: grid; align-content: start; gap: 2px; padding: 16px 18px; border-radius: 16px; background: hsl(var(--muted) / .6); }
.oz-big b { font: 700 clamp(40px, 6vw, 60px)/1 'Barlow Condensed', system-ui, sans-serif; letter-spacing: -.01em; }
.oz-big b em { font-style: normal; font-size: .5em; color: hsl(var(--muted-foreground)); }
.oz-big span { font-weight: 600; }
.oz-big small { color: hsl(var(--muted-foreground)); font-size: 13px; }
.oz-big .is-clock { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oz-big .is-clock small { color: hsl(var(--background) / .7); }
.oz-kicker { margin: 0; font: 700 12px/1 'Space Mono', monospace; letter-spacing: .12em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-head h1 { margin-top: 8px; font-size: clamp(32px, 5vw, 48px); line-height: 1; }
.oz-sub { margin: 6px 0 0; color: hsl(var(--muted-foreground)); }
.oz-state { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.oz-pill { padding: 6px 14px; border-radius: 999px; background: hsl(var(--muted)); font: 700 13px/1.3 'Space Mono', monospace; letter-spacing: .06em; text-transform: uppercase; }
.oz-pill.on { background: var(--oz-accent); color: hsl(var(--primary-foreground)); }
.oz-status, .oz-error, .oz-hint { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }
.oz-error { background: hsl(var(--destructive) / .12); color: hsl(var(--destructive)); font-weight: 600; }
.oz-card { margin-top: 16px; padding: 22px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.oz-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.oz-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); }
.oz-dates { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin: 16px 0 0; padding: 0; list-style: none; }
.oz-dates li { display: grid; gap: 10px; align-content: start; padding: 16px; border-radius: 16px; background: hsl(var(--muted) / .5); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.oz-dates li.is-best { box-shadow: inset 0 0 0 2px var(--oz-accent); }
.oz-dates li.is-locked { background: hsl(var(--primary) / .1); box-shadow: inset 0 0 0 2px var(--oz-accent); }
.oz-date { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.oz-date b { font-size: 16px; }
.oz-date span { color: hsl(var(--muted-foreground)); }
.oz-badge { padding: 2px 8px; border-radius: 999px; background: hsl(var(--background)); box-shadow: inset 0 0 0 1px var(--oz-accent); color: hsl(var(--foreground)); font: 700 11px/1.5 'Space Mono', monospace; font-style: normal; letter-spacing: .06em; text-transform: uppercase; }
.oz-badge.on { background: var(--oz-accent); color: hsl(var(--primary-foreground)); }
.oz-bars { display: flex; gap: 2px; height: 12px; border-radius: 999px; overflow: hidden; background: hsl(var(--background)); }
.oz-bars i, .oz-counts i { display: block; }
.oz-bars i { height: 100%; transition: width .6s cubic-bezier(.22, 1, .36, 1); }
.oz .yes { background: var(--oz-accent); }
.oz .if { background: hsl(var(--primary) / .4); }
.oz .no { background: hsl(var(--muted-foreground) / .35); }
.oz-counts { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 0; font-size: 13px; color: hsl(var(--muted-foreground)); }
.oz-counts span { display: inline-flex; align-items: center; gap: 6px; }
.oz-counts i { width: 10px; height: 10px; border-radius: 3px; }
.oz-confirm p { margin: 0; font-weight: 600; }
.oz-lock { justify-self: start; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 9px 18px; border: 1.5px solid var(--oz-accent); border-radius: 999px; background: var(--oz-accent); color: hsl(var(--primary-foreground)); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.oz-btn:disabled { opacity: .6; }
.oz-text-btn { min-height: 44px; margin-top: 8px; border: 0; background: none; color: hsl(var(--muted-foreground)); text-decoration: underline; cursor: pointer; font-size: 14px; }
.oz-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; align-items: stretch; }
.oz-grid > .oz-card { display: flex; flex-direction: column; }
.oz-donut-wrap { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 20px; align-items: center; margin-top: 12px; }
.oz-donut { width: 150px; height: 150px; }
.oz-donut-track { fill: none; stroke: hsl(var(--muted)); stroke-width: 18; }
.oz-donut-seg { fill: none; stroke-width: 18; transition: stroke-dasharray .6s cubic-bezier(.22, 1, .36, 1); }
.oz-donut-seg.yes { stroke: var(--oz-accent); }
.oz-donut-seg.if { stroke: hsl(var(--primary) / .4); }
.oz-donut-seg.no { stroke: hsl(var(--muted-foreground) / .45); }
.oz-donut-n { font: 700 38px/1 'Barlow Condensed', system-ui, sans-serif; fill: hsl(var(--foreground)); }
.oz-donut-l { font: 600 12px/1 'Barlow', system-ui, sans-serif; fill: hsl(var(--muted-foreground)); }
.oz-legend { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.oz-legend button { display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 6px 10px; border: 0; border-radius: 12px; background: transparent; color: hsl(var(--foreground)); font-size: 15px; text-align: left; cursor: pointer; }
.oz-legend button[aria-pressed='true'] { background: hsl(var(--muted)); }
.oz-legend i { width: 12px; height: 12px; border-radius: 4px; }
.oz-legend .none, .oz-activity .none { background: hsl(var(--muted)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.oz-legend b { font: 700 22px/1 'Barlow Condensed', system-ui, sans-serif; }
.oz-activity { display: grid; margin: 12px 0 0; padding: 0; list-style: none; }
.oz-activity li { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 44px; padding: 6px 8px; border-top: 1px solid hsl(var(--border)); border-radius: 8px; }
.oz-activity li:first-child { border-top: 0; }
.oz-activity li.is-fresh { background: hsl(var(--primary) / .1); animation: oz-in .5s cubic-bezier(.22, 1, .36, 1); }
.oz-activity i { width: 10px; height: 10px; border-radius: 50%; }
.oz-activity small { color: hsl(var(--muted-foreground)); font-size: 13px; white-space: nowrap; }
@keyframes oz-in { from { transform: translateY(-8px); } }
.oz-receipt { margin: 14px 0 0; padding: 16px; border-radius: 14px; background: hsl(var(--muted) / .5); box-shadow: inset 0 0 0 1px hsl(var(--border)); font: 500 14px/1.55 'Space Mono', ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; color: hsl(var(--foreground)); }
.oz-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.oz-now { display: grid; margin: 12px 0 0; padding: 0; list-style: none; }
.oz-now li { display: grid; gap: 2px; padding: 10px 0; border-top: 1px solid hsl(var(--border)); }
.oz-now b { font-size: 14px; }
.oz-now span { color: hsl(var(--muted-foreground)); }
.oz-memories { display: grid; gap: 10px; margin-top: 12px; }
.oz-memories figure { margin: 0; padding: 14px 16px; border-radius: 14px; background: hsl(var(--muted) / .6); box-shadow: inset 3px 0 0 var(--oz-accent); }
.oz-memories blockquote { margin: 0; font-size: 16px; }
.oz-memories figcaption { margin-top: 6px; font-size: 13px; font-weight: 600; color: hsl(var(--muted-foreground)); }
.oz-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-tabs button { min-height: 40px; padding: 6px 14px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 600; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.oz-tabs small { opacity: .7; }
.oz-table { margin-top: 12px; }
.oz-tr { display: grid; grid-template-columns: minmax(0, 1.4fr) 120px minmax(0, 1fr); gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.oz-th { border-top: 0; font: 700 11px/1 'Space Mono', monospace; letter-spacing: .1em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.oz-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.oz-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.oz-who i { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px; background: hsl(var(--muted)); font: 700 13px/1 'Space Mono', monospace; font-style: normal; }
.oz-who span { display: grid; min-width: 0; }
.oz-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oz-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.oz-dots { display: flex; gap: 5px; }
.oz-dots i { width: 14px; height: 14px; border-radius: 4px; background: hsl(var(--muted)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.oz-dots i.is-yes { background: var(--oz-accent); box-shadow: none; }
.oz-dots i.is-ifneeded { background: hsl(var(--primary) / .4); box-shadow: none; }
.oz-dots i.is-no { background: hsl(var(--muted-foreground) / .35); box-shadow: none; }
.oz-reply { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-start; }
.oz-chip { display: inline-flex; align-items: center; min-height: 32px; padding: 3px 12px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 600; text-decoration: none; }
.oz-chip.is-yes { background: var(--oz-accent); color: hsl(var(--primary-foreground)); }
.oz-chip.is-maybe { background: hsl(var(--primary) / .15); color: hsl(var(--foreground)); }
.oz-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-chip.is-none { box-shadow: inset 0 0 0 1.5px hsl(var(--border)); color: hsl(var(--foreground)); }
.oz-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.oz-message { width: 100%; margin-top: 14px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 14px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.oz-how { margin-top: 14px; }
.oz-how summary { cursor: pointer; font-weight: 600; }
.oz-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
@media (max-width: 860px) {
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'who reply' 'dots dots'; gap: 6px 12px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: dots; padding-left: 42px; }
  .oz-tr > :nth-child(3) { grid-area: reply; justify-content: flex-end; }
  .oz-head { padding: 20px 18px; }
  .oz-big { grid-template-columns: 1fr 1fr; gap: 8px; }
  .oz-big > div { padding: 12px 14px; }
  .oz-big .is-clock { grid-column: 1 / -1; }
  .oz-donut-wrap { grid-template-columns: 120px minmax(0, 1fr); gap: 14px; }
  .oz-donut { width: 120px; height: 120px; }
}
@media (prefers-reduced-motion: reduce) { .oz-bars i, .oz-donut-seg { transition: none; } .oz-activity li.is-fresh { animation: none; } }
`
