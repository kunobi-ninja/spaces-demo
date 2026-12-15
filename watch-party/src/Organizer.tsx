import * as React from 'react'
import type { WatchPartyPicksStore } from '../types/watch-party-picks.store'
import { usePicks } from './store'
import { ART_CSS, Crest, DotText, Popcorn, teamClass } from './art'
import { Avatars, LIVE_CSS, LiveDot, LiveToast, useLiveFeed } from './live'
import { NO_GOALS, copyText, daysUntil, finalScore, longDate, picks, playerById, points, ranking, shortDate, time, useNow, whatsapp } from './party'
import type { Party, Pick, Rsvp, Side, Team } from './party'

/*
 * The hosts' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies and headcount
 * from the `watch-party-picks` store, a map of everyone's calls, who brings which snack and a list
 * ready for the shop, the full-time result (plain fields only the owner and the editor role may
 * write) with the ranking it gives, who is still to answer (its `invited` rows), and how to share
 * the link. Everything uses the app's theme; only the clubs' colours and the LED come from the art.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const answers = (r: Pick, name: string) => {
  const a = normalize(r.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}
const MAX_GOALS = 4

function Stepper({ label, value, onChange, less, more, disabled }: { label: string; value: number; onChange: (v: number) => void; less: string; more: string; disabled?: boolean }) {
  return (
    <div className="ow-stepper">
      <button type="button" aria-label={`${less}: ${label}`} disabled={disabled || value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>−</button>
      <output aria-label={label}>{value}</output>
      <button type="button" aria-label={`${more}: ${label}`} disabled={disabled || value >= 30} onClick={() => onChange(Math.min(30, value + 1))}>+</button>
    </div>
  )
}

/** A copy button that says "Copied!" for a moment. */
function CopyButton({ text, label, done, ghost }: { text: string; label: string; done: string; ghost?: boolean }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button type="button" className={`ow-btn ${ghost ? 'ghost' : ''}`} onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>
      {copied ? done : label}
    </button>
  )
}

/** The replies as a ring: coming, maybe, can't, still to reply. Each part filters the guest list. */
function Donut({ parts, center, sub, label }: { parts: { key: string; n: number; cls: string }[]; center: number; sub: string; label: string }) {
  const total = parts.reduce((n, p) => n + p.n, 0) || 1
  const r = 42
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg className="ow-donut" viewBox="0 0 110 110" role="img" aria-label={label}>
      <circle cx="55" cy="55" r={r} className="ow-donut-track" />
      {parts.map((p) => {
        const len = (p.n / total) * c
        const seg = <circle key={p.key} cx="55" cy="55" r={r} className={`ow-donut-seg ${p.cls}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-offset} />
        offset += len
        return seg
      })}
      <text x="55" y="56" className="ow-donut-n">{center}</text>
      <text x="55" y="72" className="ow-donut-sub">{sub}</text>
    </svg>
  )
}

export function Organizer({ party, w, lw, locale }: { party: Party; w: W; lw: W; locale: string }) {
  const { data, status, edit } = usePicks()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const all = React.useMemo(() => picks(data as WatchPartyPicksStore | undefined), [data])
  const final = finalScore(data)
  const tz = party.timeZone
  const { fresh, latest } = useLiveFeed(all, status.status === 'open' && !!data, undefined)
  const listRef = React.useRef<HTMLElement>(null)

  // The full-time entry: a draft until the host saves it.
  const [ft, setFt] = React.useState({ home: final?.home ?? 0, away: final?.away ?? 0, scorer: final?.scorer ?? '' })
  const [ftEditing, setFtEditing] = React.useState(false)
  const [ftError, setFtError] = React.useState('')
  const [ftSaving, setFtSaving] = React.useState(false)
  const scorerOk = (id: string) => {
    if (!id) return true
    if (id === NO_GOALS) return ft.home + ft.away === 0
    const p = playerById(party, id)
    return !!p && (p.team === 'home' ? ft.home > 0 : ft.away > 0)
  }
  const saveFinal = async (clear = false) => {
    if (!clear && !scorerOk(ft.scorer)) return setFtError(w.ftScorerError)
    setFtSaving(true)
    setFtError('')
    const result = await edit((d: WatchPartyPicksStore) => {
      d.finalHome = clear ? null : ft.home
      d.finalAway = clear ? null : ft.away
      d.finalScorer = clear ? '' : ft.home + ft.away === 0 ? NO_GOALS : ft.scorer
      d.finalAt = clear ? '' : new Date().toISOString()
    })
    setFtSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setFtError(result?.reason || w.ftNotSaved)
    setFtEditing(false)
  }

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((r) => answers(r, name)))
  const people = yes.reduce((n, r) => n + r.people, 0)
  const maybePeople = maybe.reduce((n, r) => n + r.people, 0)
  const live = yes.concat(maybe)
  const fans = (t: Team) => live.filter((r) => r.team === t).length
  const snacks = live.filter((r) => r.snack)

  const partyDays = daysUntil(party.kickoff, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.kickoff, locale, tz)
  const link = party.inviteLink.trim()
  const rsvp = shortDate(party.rsvpBy, locale, tz)
  const shareText = w.shareMessage({ cup: party.cup, home: party.home.name, away: party.away.name, date, doors: time(party.start, locale, tz), kickoff: time(party.kickoff, locale, tz), venue: party.venue, rsvp, link: link || w.linkPlaceholder })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], cup: party.cup, rsvp, link: link || w.linkPlaceholder })
  const scorerName = (id: string) => (id === NO_GOALS ? w.noGoals : playerById(party, id)?.name ?? '—')
  const clubShort = (t: Team) => (t === 'home' ? party.home.short : t === 'away' ? party.away.short : '')

  const ranked = final ? ranking(all, final) : all.map((pick) => ({ pick, points: 0, scorer: false, rank: 0 }))
  const leaders = final ? ranked.filter((r) => r.rank === 1 && r.points > 0) : []

  // How everyone called it: a grid of final scores, 0 to 4 goals a side; wilder calls are counted apart.
  const matrix = React.useMemo(() => {
    const cells = new Map<string, number>()
    let wild = 0
    all.forEach((r) => {
      if (r.home > MAX_GOALS || r.away > MAX_GOALS) wild++
      else cells.set(`${r.home}:${r.away}`, (cells.get(`${r.home}:${r.away}`) ?? 0) + 1)
    })
    return { cells, wild, top: Math.max(1, ...cells.values()) }
  }, [all])
  const homeWins = all.filter((r) => r.home > r.away).length
  const draws = all.filter((r) => r.home === r.away).length
  const awayWins = all.filter((r) => r.home < r.away).length

  // A list for the shop and the group chat: headcount, seats and who brings what.
  const shopText = [
    w.shopHead({ cup: party.cup, date }),
    w.shopPeople({ people, all: people + maybePeople }),
    '',
    snacks.length ? w.shopBring : w.noSnacks,
    ...snacks.map((r) => `• ${r.snack} (${r.name}${r.rsvp === 'maybe' ? `, ${w.rsvp.maybe.toLowerCase()}` : ''})`),
  ].join('\n')

  // The latest replies, newest first, with how long ago they came in.
  const rel = (() => { try { return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }) } catch { return undefined } })()
  const agoText = (iso: string) => {
    const mins = Math.round((new Date(iso).getTime() - now) / 60000)
    if (!rel || Number.isNaN(mins)) return shortDate(iso, locale, tz)
    if (Math.abs(mins) < 60) return rel.format(mins, 'minute')
    if (Math.abs(mins) < 60 * 24) return rel.format(Math.round(mins / 60), 'hour')
    return rel.format(Math.round(mins / 1440), 'day')
  }
  const activity = [...all].filter((r) => r.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)

  const rows: { key: string; name: string; reply?: Pick }[] = [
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
  const ring: { key: Filter; n: number; cls: string; label: string }[] = [
    { key: 'yes', n: yes.length, cls: 'is-yes', label: w.rsvp.yes },
    { key: 'maybe', n: maybe.length, cls: 'is-maybe', label: w.rsvp.maybe },
    { key: 'no', n: no.length, cls: 'is-no', label: w.rsvp.no },
    { key: 'none', n: waiting.length, cls: 'is-none', label: w.noReply },
  ]
  const showList = (f: Filter) => {
    setFilter(f)
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const replies = yes.length + maybe.length + no.length
  const loading = status.status === 'opening'

  return (
    <div className="wp-art ow">
      <style>{ART_CSS + LIVE_CSS + CSS}</style>
      <LiveToast event={latest} w={lw} />
      <header className="ow-head">
        <div className="ow-head-top">
          <div>
            <p className="ow-kicker">{w.kicker}</p>
            <h1>{w.title({ cup: party.cup })}</h1>
            <p className="ow-sub"><span className="ow-cap">{date}</span>, {time(party.kickoff, locale, tz)}. {party.venue}</p>
          </div>
          {status.status === 'open' && <LiveDot label={lw.live} className="ow-live" />}
        </div>
        <div className="ow-bignums">
          <div><b>{people}</b><span>{w.tilePeople({ count: people })}</span><small>{maybePeople ? w.tileMaybePeople({ count: maybePeople }) : ' '}</small></div>
          <div><b>{replies}<i>/{replies + waiting.length}</i></b><span>{w.bigReplies({ count: replies })}</span><small>{waiting.length ? w.tileWaitingCount({ count: waiting.length }) : w.allReplied}</small></div>
          <div className="is-clock"><b>{Math.max(0, partyDays)}</b><span>{partyDays > 0 ? w.toKickoff({ count: partyDays }) : w.matchDay}</span><small>{rsvpDays > 0 ? w.toRsvpShort({ count: rsvpDays, date: rsvp }) : w.rsvpClosed}</small></div>
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="ow-status">{loading ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <div className="ow-grid">
        <section className="ow-card">
          <h2>{w.repliesTitle}</h2>
          <div className="ow-ring">
            <Donut parts={ring} center={replies} sub={w.ringSub({ count: replies })} label={ring.map((p) => `${p.label}: ${p.n}`).join(', ')} />
            <ul className="ow-ring-legend">
              {ring.map((p) => (
                <li key={p.key}>
                  <button type="button" className={filter === p.key ? 'on' : ''} onClick={() => showList(p.key)}>
                    <i className={p.cls} aria-hidden="true" /><span>{p.label}</span><b>{p.n}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {!all.length && !loading && <p className="ow-empty">{w.noRepliesYet}</p>}
        </section>

        <section className="ow-card">
          <h2>{w.crowdTitle}</h2>
          <div className="ow-crowd">
            <Avatars rows={[...yes].reverse()} max={7} />
            <p><b>{people}</b> {w.peopleComing({ count: people })} · <b>{people + maybePeople}</b> {w.ifMaybes}</p>
          </div>
          <div className="ow-fans" role="img" aria-label={w.fansLabel({ home: fans('home'), away: fans('away'), neutral: fans('neutral') })}>
            <i style={{ flexGrow: fans('home') || 0.0001 }} className="is-home" />
            <i style={{ flexGrow: fans('neutral') || 0.0001 }} className="is-neutral" />
            <i style={{ flexGrow: fans('away') || 0.0001 }} className="is-away" />
          </div>
          <ul className="ow-legend">
            <li><Crest side="home" size={16} />{party.home.name}: <b>{fans('home')}</b></li>
            <li><Popcorn size={16} />{w.neutral}: <b>{fans('neutral')}</b></li>
            <li><Crest side="away" size={16} />{party.away.name}: <b>{fans('away')}</b></li>
          </ul>
          <h3 className="ow-h3">{w.activityTitle}</h3>
          {activity.length ? (
            <ol className="ow-activity">
              {activity.map((r) => (
                <li key={r.id} className={fresh.has(r.id) ? 'is-fresh' : ''}>
                  <i className={`ow-dot is-${r.rsvp}`} aria-hidden="true" />
                  <span>{w.act[r.rsvp]({ name: r.name })}</span>
                  <small>{agoText(r.at)}</small>
                </li>
              ))}
            </ol>
          ) : (
            <p className="ow-empty">{w.noRepliesYet}</p>
          )}
        </section>
      </div>

      <div className="ow-grid">
        <section className="ow-card ow-ft">
          <h2>{w.ftTitle}</h2>
          {final && !ftEditing ? (
            <>
              <div className="ow-ft-score">
                <Crest side="home" size={36} /><span>{party.home.short}</span><DotText className="glow" text={`${final.home}:${final.away}`} height={52} label={`${final.home}–${final.away}`} /><span>{party.away.short}</span><Crest side="away" size={36} />
              </div>
              <p className="ow-line">{w.ftScorer({ name: scorerName(final.scorer) })}</p>
              <p className="ow-lead">{!leaders.length ? w.ftNoLeaders : (leaders.length > 1 ? w.ftLeadersShared : w.ftLeaders)({ names: leaders.map((r) => r.pick.name).join(', '), count: leaders[0].points })}</p>
              {status.canEdit && (
                <div className="ow-actions">
                  <button type="button" className="ow-btn ghost" onClick={() => { setFt({ home: final.home, away: final.away, scorer: final.scorer }); setFtEditing(true) }}>{w.ftChange}</button>
                  <button type="button" className="ow-btn ghost" onClick={() => saveFinal(true)} disabled={ftSaving}>{w.ftClear}</button>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="ow-line">{w.ftLine}</p>
              <div className="ow-ft-entry">
                {(['home', 'away'] as Side[]).map((side) => (
                  <div key={side} className="ow-ft-team">
                    <Crest side={side} size={30} />
                    <span>{party[side].name}</span>
                    <Stepper label={w.ftGoals({ club: party[side].name })} value={ft[side]} disabled={!status.canEdit} less={w.less} more={w.more} onChange={(v) => setFt((f) => ({ ...f, [side]: v, scorer: f.home + f.away === 0 || f.scorer === NO_GOALS ? '' : f.scorer }))} />
                  </div>
                ))}
              </div>
              <label className="ow-field">
                <span>{w.ftScorerLabel}</span>
                <select className="ow-select" value={ft.home + ft.away === 0 ? NO_GOALS : ft.scorer} disabled={!status.canEdit || ft.home + ft.away === 0} onChange={(e) => setFt((f) => ({ ...f, scorer: e.target.value }))}>
                  <option value="">{w.ftScorerUnknown}</option>
                  {party.players.filter((p) => (p.team === 'home' ? ft.home : ft.away) > 0).map((p) => <option key={p.id} value={p.id}>{p.number} · {p.name} ({clubShort(p.team)})</option>)}
                  <option value={NO_GOALS} disabled={ft.home + ft.away > 0}>{w.noGoals}</option>
                </select>
              </label>
              {ftError && <p className="ow-error" role="alert">{ftError}</p>}
              {status.canEdit ? (
                <div className="ow-actions">
                  <button type="button" className="ow-btn" onClick={() => saveFinal()} disabled={ftSaving}>{ftSaving ? w.ftSaving : w.ftSave}</button>
                  {ftEditing && <button type="button" className="ow-btn ghost" onClick={() => setFtEditing(false)}>{w.cancel}</button>}
                </div>
              ) : (
                <p className="ow-muted">{w.ftReadOnly}</p>
              )}
              <p className="ow-muted">{w.ftPrivate}</p>
            </>
          )}
        </section>

        <section className="ow-card">
          <h2><Popcorn size={24} /> {w.shopTitle}</h2>
          <p className="ow-line">{w.shopLine}</p>
          <ul className="ow-snacks">
            {snacks.map((r) => <li key={r.id} className={fresh.has(r.id) ? 'is-fresh' : ''}><b>{r.snack}</b><span>{r.name}{r.rsvp === 'maybe' ? ` (${w.rsvp.maybe.toLowerCase()})` : ''}</span></li>)}
          </ul>
          {!snacks.length && <p className="ow-empty">{w.noSnacks}</p>}
          <pre className="ow-receipt" aria-label={w.shopTitle}>{shopText}</pre>
          <div className="ow-actions">
            <CopyButton text={shopText} label={w.copyList} done={w.copied} />
            <a className="ow-btn ghost" href={whatsapp(shopText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
          </div>
        </section>
      </div>

      <section className="ow-card ow-preds">
        <div className="ow-preds-head">
          <div>
            <h2>{w.matrixTitle}</h2>
            <p className="ow-line">{w.matrixLine}</p>
          </div>
          <ul className="ow-split" aria-label={w.splitLabel}>
            <li><Crest side="home" size={18} /><b>{homeWins}</b><span>{w.splitWin({ club: party.home.short })}</span></li>
            <li><b>{draws}</b><span>{w.splitDraw}</span></li>
            <li><Crest side="away" size={18} /><b>{awayWins}</b><span>{w.splitWin({ club: party.away.short })}</span></li>
          </ul>
        </div>
        <div className="ow-preds-body">
          <div className="ow-matrix-wrap">
            <div className="ow-matrix" role="table" aria-label={w.matrixTitle}>
              <span className="ow-axis-corner" aria-hidden="true"><Crest side="home" size={18} /><span>↓</span> <Crest side="away" size={18} /><span>→</span></span>
              {Array.from({ length: MAX_GOALS + 1 }, (_, a) => <span key={`h${a}`} className="ow-axis" role="columnheader">{a}</span>)}
              {Array.from({ length: MAX_GOALS + 1 }, (_, h) => (
                <React.Fragment key={h}>
                  <span className="ow-axis" role="rowheader">{h}</span>
                  {Array.from({ length: MAX_GOALS + 1 }, (_, a) => {
                    const n = matrix.cells.get(`${h}:${a}`) ?? 0
                    const isFinal = final && final.home === h && final.away === a
                    return (
                      <span key={a} role="cell" className={`ow-cell ${n ? 'has' : ''} ${isFinal ? 'is-final' : ''} ${h > a ? 'is-h' : h < a ? 'is-a' : 'is-d'}`} style={{ '--k': n / matrix.top } as React.CSSProperties} aria-label={w.cellLabel({ home: party.home.short, away: party.away.short, h, a, count: n })}>
                        {n || ''}
                      </span>
                    )
                  })}
                </React.Fragment>
              ))}
            </div>
            <p className="ow-axis-note">{w.matrixAxes({ home: party.home.name, away: party.away.name })}{matrix.wild ? ` ${w.matrixWild({ count: matrix.wild })}` : ''}</p>
          </div>
          <div className="ow-table ow-ptable" role="table">
            <div className="ow-tr ow-th" role="row">
              <span role="columnheader">#</span>
              <span role="columnheader">{w.colName}</span>
              <span role="columnheader">{w.colCall}</span>
              <span role="columnheader">{w.colScorer}</span>
              <span role="columnheader">{w.colPoints}</span>
            </div>
            {ranked.map((r) => (
              <div key={r.pick.id} className={`ow-tr ${fresh.has(r.pick.id) ? 'is-fresh' : ''}`} role="row">
                <span role="cell" className="ow-rank">{final ? r.rank : ''}</span>
                <span role="cell" className="ow-who"><i className={teamClass(r.pick.team)} aria-hidden="true" /><b>{r.pick.name}</b></span>
                <span role="cell" className="ow-call">{party.home.short} {r.pick.home}–{r.pick.away} {party.away.short}</span>
                <span role="cell" className={r.scorer ? 'ow-hit' : ''}>{scorerName(r.pick.scorer)}</span>
                <span role="cell">{final ? <em className={`ow-pts is-${points(r.pick, final)}`}>{w.points({ count: r.points })}</em> : <small className="ow-muted-inline">{w.pending}</small>}</span>
              </div>
            ))}
            {ranked.length === 0 && <p className="ow-empty">{w.noCallsYet}</p>}
          </div>
        </div>
        <p className="ow-muted">{final ? w.predsLineFinal : w.predsLine} {w.rules}</p>
      </section>

      <section className="ow-card ow-list" ref={listRef}>
        <div className="ow-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="ow-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="ow-table ow-gtable" role="table">
          <div className="ow-tr ow-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colPeople}</span>
            <span role="columnheader">{w.colSnack}</span>
          </div>
          {rows.map(({ key, name, reply }) => (
            <div key={key} className={`ow-tr ${reply ? '' : 'is-waiting'} ${reply && fresh.has(reply.id) ? 'is-fresh' : ''}`} role="row">
              <span role="cell" className="ow-who">
                <i className={reply ? teamClass(reply.team) : 'is-empty'} aria-hidden="true" />
                <span>
                  <b>{name}</b>
                  <small>{reply ? w.replied({ date: reply.at ? shortDate(reply.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {reply ? <em className={`ow-chip is-${reply.rsvp}`}>{w.rsvp[reply.rsvp]}</em> : (
                  <a className="ow-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>
                )}
              </span>
              <span role="cell" className="ow-num">{reply && reply.rsvp !== 'no' ? w.peopleCount({ count: reply.people }) : '—'}</span>
              <span role="cell" className="ow-snack-cell">{reply?.snack || '—'}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="ow-empty">{w.nobody}</p>}
        </div>
      </section>

      <section className="ow-card ow-share">
        <h2>{w.shareTitle}</h2>
        <p className="ow-line">{w.shareLine}</p>
        <div className="ow-share-body">
          <div>
            <textarea className="ow-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="ow-actions">
              <CopyButton text={shareText} label={w.copy} done={w.copied} />
              <a className="ow-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="ow-hint">{w.noLink}</p>}
          </div>
          <details className="ow-how" open>
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="ow-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>
    </div>
  )
}

const CSS = `
.ow { width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px clamp(12px, 3vw, 28px) 64px; box-sizing: border-box; font-family: var(--wp-body); font-size: 15px; line-height: 1.45; color: hsl(var(--foreground)); }
.ow * { box-sizing: border-box; }
.ow h1, .ow h2 { font-family: var(--wp-display); font-weight: 800; letter-spacing: .005em; }
.ow h2 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 26px; line-height: 1.05; }
.ow button, .ow a, .ow textarea, .ow select { font-family: var(--wp-body); }
.ow :focus-visible { outline: 3px solid hsl(var(--ring, var(--primary))); outline-offset: 2px; }
.ow .wp-toast-slot { top: 64px; }

.ow-head { position: relative; padding: 24px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); overflow: hidden; }
.ow-head::before { content: ''; position: absolute; inset: 0 0 auto; height: 5px; background: linear-gradient(90deg, var(--wp-home) 0 50%, var(--wp-away) 50% 100%); }
.ow-head-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.ow-kicker { margin: 0; font-size: 14px; font-weight: 600; color: hsl(var(--muted-foreground)); }
.ow-head h1 { margin: 6px 0 4px; font-size: clamp(34px, 5vw, 54px); line-height: .98; }
.ow-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.ow-cap::first-letter { text-transform: uppercase; }
.ow-live { flex: none; padding: 6px 12px; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.ow-bignums { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 22px; }
.ow-bignums div { display: grid; align-content: start; gap: 2px; padding: 14px 16px; border-radius: 14px; background: hsl(var(--muted)); }
.ow-bignums b { font: 800 clamp(40px, 6vw, 60px)/.95 var(--wp-display); }
.ow-bignums b i { font-style: normal; font-size: .5em; color: hsl(var(--muted-foreground)); }
.ow-bignums span { font-weight: 700; }
.ow-bignums small { font-size: 13px; color: hsl(var(--muted-foreground)); }
.ow-bignums .is-clock { background: var(--wp-board); background-image: radial-gradient(circle, var(--wp-led-off) 1px, transparent 1.4px); background-size: 6px 6px; color: var(--wp-flood); }
.ow-bignums .is-clock b { color: var(--wp-led); text-shadow: 0 0 16px color-mix(in oklab, var(--wp-led) 50%, transparent); }
.ow-bignums .is-clock small { color: var(--wp-mute); }
.ow-status { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); }

.ow-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 14px; margin-top: 14px; }
.ow-card { padding: 22px; border-radius: 20px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.ow-line { margin: 4px 0 0; color: hsl(var(--muted-foreground)); }
.ow-muted { margin: 12px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.ow-muted-inline { color: hsl(var(--muted-foreground)); }
.ow-empty { margin: 12px 0 0; padding: 14px; border-radius: 12px; border: 1.5px dashed hsl(var(--border)); color: hsl(var(--muted-foreground)); font-size: 14px; text-align: center; }

.ow-ring { display: grid; grid-template-columns: minmax(130px, 170px) minmax(0, 1fr); align-items: center; gap: 18px; margin-top: 14px; }
.ow-donut { width: 100%; height: auto; }
.ow-donut circle { fill: none; stroke-width: 14; transform: rotate(-90deg); transform-origin: 55px 55px; }
.ow-donut-track { stroke: hsl(var(--muted)); }
.ow-donut-seg { transition: stroke-dasharray .8s var(--wp-ease), stroke-dashoffset .8s var(--wp-ease); }
.ow-donut-seg.is-yes, .ow-ring-legend .is-yes, .ow-dot.is-yes { stroke: hsl(var(--foreground)); background: hsl(var(--foreground)); }
.ow-donut-seg.is-maybe, .ow-ring-legend .is-maybe, .ow-dot.is-maybe { stroke: var(--wp-led); background: var(--wp-led); }
.ow-donut-seg.is-no, .ow-ring-legend .is-no, .ow-dot.is-no { stroke: hsl(var(--muted-foreground) / .45); background: hsl(var(--muted-foreground) / .45); }
.ow-donut-seg.is-none, .ow-ring-legend .is-none { stroke: hsl(var(--border)); background: hsl(var(--border)); }
.ow-donut-n { font: 800 30px var(--wp-display); fill: hsl(var(--foreground)); text-anchor: middle; }
.ow-donut-sub { font: 600 9px var(--wp-body); fill: hsl(var(--muted-foreground)); text-anchor: middle; }
.ow-ring-legend { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.ow-ring-legend button { display: grid; grid-template-columns: 12px 1fr auto; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 12px; border: 0; border-radius: 12px; background: transparent; color: hsl(var(--foreground)); font-size: 15px; text-align: left; cursor: pointer; }
.ow-ring-legend button:hover, .ow-ring-legend button.on { background: hsl(var(--muted)); }
.ow-ring-legend i { width: 12px; height: 12px; border-radius: 4px; }
.ow-ring-legend b { font: 800 22px/1 var(--wp-display); }

.ow-crowd { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 14px; }
.ow-crowd p { margin: 0; color: hsl(var(--muted-foreground)); }
.ow-crowd b { color: hsl(var(--foreground)); font: 800 20px var(--wp-display); }
.ow .wp-avatars i { box-shadow: 0 0 0 2.5px hsl(var(--card)); }
.ow-fans { display: flex; gap: 3px; height: 14px; margin-top: 16px; border-radius: 999px; overflow: hidden; }
.ow-fans i { flex-basis: 0; min-width: 0; transition: flex-grow .8s var(--wp-ease); }
.ow-fans .is-home { background: var(--wp-home); } .ow-fans .is-away { background: var(--wp-away); } .ow-fans .is-neutral { background: hsl(var(--muted-foreground) / .35); }
.ow-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 8px 0 0; padding: 0; list-style: none; font-size: 13px; color: hsl(var(--muted-foreground)); }
.ow-legend li { display: inline-flex; align-items: center; gap: 5px; }
.ow-legend b { color: hsl(var(--foreground)); }
.ow-h3 { display: flex; align-items: center; gap: 6px; margin: 22px 0 0; font-size: 16px; }
.ow-activity { display: grid; margin: 8px 0 0; padding: 0; list-style: none; }
.ow-activity li { display: grid; grid-template-columns: 10px 1fr auto; align-items: center; gap: 10px; padding: 9px 4px; border-top: 1px solid hsl(var(--border)); }
.ow-activity li:first-child { border-top: 0; }
.ow-activity small { color: hsl(var(--muted-foreground)); font-size: 13px; white-space: nowrap; }
.ow-dot { width: 10px; height: 10px; border-radius: 50%; }
.is-fresh { animation: ow-fresh 2.4s ease-out; }

.ow-ft { box-shadow: inset 0 0 0 1px hsl(var(--border)), inset 4px 0 0 var(--wp-led); }
.ow-ft-score { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 16px 0 8px; padding: 14px; border-radius: 14px; background: var(--wp-board); background-image: radial-gradient(circle, var(--wp-led-off) 1px, transparent 1.4px); background-size: 6px 6px; color: var(--wp-led); font: 900 22px var(--wp-led-font); }
.ow-lead { margin: 10px 0 0; font: 800 22px/1.15 var(--wp-display); }
.ow-ft-entry { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
.ow-ft-team { display: grid; justify-items: center; gap: 6px; padding: 12px 8px; border-radius: 14px; background: hsl(var(--muted)); text-align: center; }
.ow-ft-team > span { font-weight: 700; line-height: 1.15; }
.ow-stepper { display: inline-flex; align-items: center; gap: 4px; }
.ow-stepper button { width: 44px; height: 44px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--card)); color: hsl(var(--foreground)); font-size: 20px; cursor: pointer; }
.ow-stepper button:disabled { opacity: .35; cursor: default; }
.ow-stepper output { min-width: 46px; text-align: center; font: 800 34px/1 var(--wp-display); }
.ow-field { display: grid; gap: 6px; margin-top: 14px; font-weight: 600; }
.ow-select { min-height: 44px; padding: 10px 12px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 15px; }
.ow-error { margin: 12px 0 0; padding: 10px 12px; border-radius: 12px; background: hsl(var(--destructive) / .12); color: hsl(var(--foreground)); }

.ow-snacks { display: grid; gap: 6px; margin: 14px 0 0; padding: 0; list-style: none; }
.ow-snacks li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 12px; background: hsl(var(--muted)); }
.ow-snacks span { color: hsl(var(--muted-foreground)); text-align: right; }
.ow-receipt { margin: 14px 0 0; padding: 14px 16px; border-radius: 12px; border: 1.5px dashed hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); font: 500 13.5px/1.55 var(--wp-body); white-space: pre-wrap; }

.ow-preds, .ow-share, .ow-list { margin-top: 14px; }
.ow-preds-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; }
.ow-split { display: flex; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ow-split li { display: grid; grid-template-columns: auto auto; align-items: center; column-gap: 6px; padding: 8px 12px; border-radius: 12px; background: hsl(var(--muted)); }
.ow-split li > :not(svg):not(b) { grid-column: 1 / -1; font-size: 12px; color: hsl(var(--muted-foreground)); }
.ow-split b { font: 800 24px/1 var(--wp-display); }
.ow-preds-body { display: grid; grid-template-columns: minmax(0, 330px) minmax(0, 1fr); gap: 28px; align-items: start; margin-top: 16px; }
.ow-matrix { display: grid; grid-template-columns: 54px repeat(${MAX_GOALS + 1}, minmax(0, 1fr)); gap: 4px; }
.ow-axis-corner { display: flex; align-items: center; justify-content: center; gap: 1px; font-size: 11px; color: hsl(var(--muted-foreground)); }
.ow-axis { display: grid; place-items: center; font: 800 16px var(--wp-display); color: hsl(var(--muted-foreground)); }
.ow-cell { display: grid; place-items: center; aspect-ratio: 1; border-radius: 8px; background: hsl(var(--muted)); font: 800 18px var(--wp-display); color: hsl(var(--foreground)); }
.ow-cell.has { background: color-mix(in oklab, var(--wp-led) calc(25% + var(--k) * 75%), hsl(var(--muted))); color: var(--wp-ink); }
.ow-cell.is-final { box-shadow: 0 0 0 3px hsl(var(--foreground)); }
.ow-axis-note { margin: 10px 0 0; font-size: 13px; color: hsl(var(--muted-foreground)); }
.ow-table { margin-top: 0; }
.ow-tr { display: grid; gap: 12px; align-items: center; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.ow-ptable .ow-tr { grid-template-columns: 30px minmax(120px, 1.4fr) 110px minmax(100px, 1fr) 120px; }
.ow-gtable .ow-tr { grid-template-columns: minmax(180px, 1.4fr) 130px 90px minmax(120px, 1.2fr); }
.ow-th { border-top: 0; font-size: 13px; font-weight: 700; color: hsl(var(--muted-foreground)); }
.ow-rank { font: 800 20px var(--wp-display); }
.ow-call { font: 800 18px var(--wp-display); letter-spacing: .02em; white-space: nowrap; }
.ow-hit { font-weight: 700; }
.ow-hit::after { content: ' ✓'; }
.ow-pts { display: inline-block; padding: 2px 10px; border-radius: 999px; background: hsl(var(--muted)); font-style: normal; font-weight: 700; font-size: 13px; }
.ow-pts.is-3 { background: var(--wp-led); color: var(--wp-ink); }
.ow-pts.is-1 { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.ow-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ow-who > i { flex: none; width: 12px; height: 28px; border-radius: 4px; background: var(--wp-team); }
.ow-who > i.is-empty { background: transparent; box-shadow: inset 0 0 0 1.5px hsl(var(--border)); }
.ow-who span { display: grid; min-width: 0; }
.ow-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ow-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.ow-tr.is-waiting { color: hsl(var(--muted-foreground)); }
.ow-chip { display: inline-flex; align-items: center; min-height: 30px; padding: 3px 12px; border-radius: 999px; font-style: normal; font-size: 13px; font-weight: 700; text-decoration: none; }
.ow-chip.is-yes { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.ow-chip.is-maybe { background: var(--wp-led); color: var(--wp-ink); }
.ow-chip.is-no { color: hsl(var(--muted-foreground)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.ow-chip.is-none { min-height: 36px; background: hsl(var(--muted)); color: hsl(var(--foreground)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.ow-message { width: 100%; margin-top: 12px; padding: 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 14px; line-height: 1.5; resize: vertical; }
.ow-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.ow-btn { display: inline-flex; align-items: center; min-height: 44px; padding: 10px 18px; border: 1.5px solid hsl(var(--foreground)); border-radius: 12px; background: hsl(var(--foreground)); color: hsl(var(--background)); font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.ow-btn.ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.ow-btn:disabled { opacity: .5; cursor: wait; }
.ow-hint { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); font-size: 14px; }
.ow-share-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.ow-how { margin-top: 12px; }
.ow-how summary { cursor: pointer; font-weight: 700; }
.ow-how ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
.ow-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.ow-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.ow-tabs button { min-height: 36px; padding: 6px 12px; border: 0; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; font-weight: 700; cursor: pointer; }
.ow-tabs button[aria-selected='true'] { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.ow-tabs small { opacity: .7; }
.ow-gtable { margin-top: 12px; }
@keyframes ow-fresh { 0%, 30% { background: color-mix(in oklab, var(--wp-live) 22%, transparent); } 100% { background: transparent; } }
@media (prefers-reduced-motion: reduce) { .is-fresh { animation: none; } }
@media (max-width: 980px) { .ow-preds-body { grid-template-columns: 1fr; } .ow-matrix-wrap { max-width: 380px; } }
@media (max-width: 860px) {
  .ow-grid, .ow-share-body { grid-template-columns: 1fr; }
  .ow-th { display: none; }
  .ow-ptable .ow-tr { grid-template-columns: 26px 1fr auto; grid-template-areas: 'rank who pts' '. call call' '. scorer scorer'; gap: 2px 10px; }
  .ow-ptable .ow-tr > :nth-child(1) { grid-area: rank; }
  .ow-ptable .ow-tr > :nth-child(2) { grid-area: who; }
  .ow-ptable .ow-tr > :nth-child(3) { grid-area: call; }
  .ow-ptable .ow-tr > :nth-child(4) { grid-area: scorer; font-size: 14px; color: hsl(var(--muted-foreground)); }
  .ow-ptable .ow-tr > :nth-child(5) { grid-area: pts; }
  .ow-gtable .ow-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'num snack'; gap: 4px 12px; }
  .ow-gtable .ow-tr > :nth-child(1) { grid-area: who; }
  .ow-gtable .ow-tr > :nth-child(2) { grid-area: reply; }
  .ow-gtable .ow-tr > :nth-child(3) { grid-area: num; padding-left: 22px; font-size: 14px; color: hsl(var(--muted-foreground)); }
  .ow-gtable .ow-tr > :nth-child(4) { grid-area: snack; font-size: 14px; color: hsl(var(--muted-foreground)); text-align: right; }
  .ow-head { padding: 22px 16px 16px; }
  .ow-card { padding: 18px 16px; }
  .ow-bignums { grid-template-columns: 1fr 1fr; gap: 8px; }
  .ow-bignums div { padding: 12px; }
  .ow-bignums .is-clock { grid-column: 1 / -1; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; }
  .ow-bignums .is-clock b { grid-row: span 2; }
  .ow-ring { grid-template-columns: 130px minmax(0, 1fr); gap: 12px; }
}
`
