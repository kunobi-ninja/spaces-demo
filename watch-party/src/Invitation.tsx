import * as React from 'react'
import type { WatchPartyPicksStore } from '../types/watch-party-picks.store'
import { usePicks } from './store'
import { ART_CSS, Crest, DotText, Floodlights, LivingRoom, Popcorn, teamClass, useReducedMotion } from './art'
import { StaticStub, TearTicket, Ticket, TICKET_CSS } from './Ticket'
import { Avatars, LIVE_CSS, LiveDot, LiveToast, eventText, useAgo, useLiveFeed } from './live'
import { NO_GOALS, calendarFile, copyText, countdown, dayParts, directions, finalScore, firstName, googleCalendar, longDate, picks, playerById, ranking, shortDate, time, useNow, useWhistle, whatsapp } from './party'
import type { Final, Party, Pick, Rsvp, Side, Team } from './party'

/*
 * The invitation guests open from a web link: a stadium at night with a match ticket whose stub
 * they tear off, then the same stage with the LED scoreboard counting down to kickoff, the details,
 * and the reply, which is also their call for the final (the score with a stepper per club, and who
 * scores first). Each reply is the guest's own row of the `watch-party-picks` store. Of the others
 * the store's rules give only first names, replies, the club they support and their call: the
 * cover's crowd, the live news and the predictions wall show those.
 */

type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  people: number
  team: Team | ''
  home: number
  away: number
  scorer: string
  snack: string
}

const EMPTY: Form = { name: '', rsvp: '', people: 1, team: '', home: 0, away: 0, scorer: NO_GOALS, snack: '' }
const fromPick = (p: Pick): Form => ({ name: p.name, rsvp: p.rsvp, people: Math.max(1, p.people), team: p.team, home: p.home, away: p.away, scorer: p.scorer, snack: p.snack })
const pad = (n: number) => String(n).padStart(2, '0')
const KUNOBI = 'https://kunobi.ninja'

/** The LED scoreboard: the clubs, the score (0–0 until the hosts enter the final), and the clock. */
export function Scoreboard({ party, w, locale, final, tick = 1000 }: { party: Party; w: W; locale: string; final?: Final; tick?: number }) {
  const now = useNow(tick)
  const tz = party.timeZone
  const c = countdown(party.kickoff, now)
  const over = now >= new Date(party.end).getTime()
  const ticker = w.ticker({ cup: party.cup, date: shortDate(party.kickoff, locale, tz), doors: time(party.start, locale, tz), kickoff: time(party.kickoff, locale, tz), venue: party.venue })
  return (
    <div className="wp-board" role="group" aria-label={w.boardLabel}>
      <div className="wp-board-ticker wp-glow" aria-hidden="true"><span>{ticker}{ticker}</span></div>
      <div className="wp-board-row">
        <div className="wp-board-team wp-glow"><Crest side="home" />{party.home.short}</div>
        <div className="wp-board-score">
          <DotText className="glow" text={`${final?.home ?? 0}:${final?.away ?? 0}`} height={60} label={final ? w.boardFinal({ home: party.home.name, away: party.away.name, h: final.home, a: final.away }) : `${party.home.name} 0, ${party.away.name} 0`} />
        </div>
        <div className="wp-board-team away wp-glow">{party.away.short}<Crest side="away" /></div>
      </div>
      <div className="wp-board-clock">
        {final ? (
          <p className="wp-board-big wp-glow">{w.boardFullTime}</p>
        ) : !c.done ? (
          <>
            <p className="wp-glow">{w.kickoffIn}</p>
            <div className="wp-cells wp-glow" role="timer" aria-label={w.countdownLabel({ days: c.days, hours: c.hours, minutes: c.minutes })}>
              <div><DotText className="glow" text={String(c.days)} height={30} /><small>{w.cellDays({ count: c.days })}</small></div>
              <div><DotText className="glow" text={pad(c.hours)} height={30} /><small>{w.cellHours}</small></div>
              <div><DotText className="glow" text={pad(c.minutes)} height={30} /><small>{w.cellMinutes}</small></div>
              <div><DotText className="glow" text={pad(c.seconds)} height={30} /><small>{w.cellSeconds}</small></div>
            </div>
          </>
        ) : (
          <p className="wp-board-big wp-glow">{over ? w.boardOver : w.boardLive}</p>
        )}
      </div>
    </div>
  )
}

function Stepper({ label, value, min = 0, max = 15, onChange, less, more, disabled, big }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string; disabled?: boolean; big?: boolean }) {
  return (
    <div className={`wp-stepper ${big ? 'is-big' : ''}`}>
      <button type="button" aria-label={`${less}: ${label}`} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <output aria-live="polite" aria-label={label}><span className="wp-sr-only">{value}</span><DotText className="glow" text={String(value)} height={big ? 42 : 24} /></output>
      <button type="button" aria-label={`${more}: ${label}`} disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  )
}

/** One guest's call as a tiny scoreboard on the wall; a fresh one drops in like a ticket. */
function MiniBoard({ party, w, pick, mine, fresh, pts, scorerHit }: { party: Party; w: W; pick: Pick; mine: boolean; fresh: boolean; pts?: number; scorerHit?: boolean }) {
  const scorer = pick.scorer === NO_GOALS ? w.noGoals : playerById(party, pick.scorer)?.name
  return (
    <li className={`wp-mini ${teamClass(pick.team)} ${mine ? 'is-mine' : ''} ${fresh ? 'is-fresh' : ''}`}>
      <div className="wp-mini-head">
        <b>{mine ? w.you : pick.first}</b>
        {!!pts && <em className={`wp-pts is-${pts}`}>{w.pointsShort({ count: pts })}</em>}
        {fresh && !pts && <em className="wp-pts is-new">{w.justNow}</em>}
      </div>
      <div className="wp-mini-score">
        <span>{party.home.short}</span><DotText className="glow" text={`${pick.home}:${pick.away}`} height={24} label={`${pick.home}–${pick.away}`} /><span>{party.away.short}</span>
      </div>
      <p className="wp-mini-scorer">{scorer ? w.firstGoalIs({ name: scorer }) : w.noScorer}{scorerHit ? ` ${w.scorerHit}` : ''}</p>
    </li>
  )
}

type IconName = 'calendar' | 'door' | 'whistle' | 'pin' | 'shirt' | 'screen' | 'food' | 'game' | 'star'

/** Line icons for the details, drawn in the scoreboard's amber. */
function Icon({ name }: { name: IconName }) {
  const d: Record<IconName, React.ReactNode> = {
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    door: <><path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21M3.5 21h17" /><circle cx="14.5" cy="12.5" r="1" /></>,
    whistle: <><path d="M3 12a5 5 0 1 0 10 0h8V8H8a5 5 0 0 0-5 4Z" /><circle cx="8" cy="12" r="1.6" /></>,
    pin: <><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
    shirt: <path d="M8.5 3.5 4 6l1.8 4 2-1V20h8.4V9l2 1L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0Z" />,
    screen: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9 20.5h6M12 16.5v4" /></>,
    food: <><path d="M5 9h14l-1.6 11H6.6Z" /><path d="M8 9a2.4 2.4 0 0 1 2-3.5 2.6 2.6 0 0 1 4 0A2.4 2.4 0 0 1 16 9" /></>,
    game: <><path d="M7 4h10v4a5 5 0 0 1-10 0Z" /><path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.4M17 6h2.5a2.5 2.5 0 0 1-2.6 3.4M12 13v4M8.5 20.5h7" /></>,
    star: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9Z" />,
  }
  return <svg className="wp-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{d[name]}</svg>
}
const DETAIL_ICONS: Record<string, IconName> = { colours: 'shirt', screen: 'screen', food: 'food', game: 'game' }

/** Confetti in the club's colours, thrown once when a reply is saved. */
function Confetti() {
  const bits = React.useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.3
    const r = 120 + ((i * 37) % 90)
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 60, rot: (i * 73) % 360, delay: (i % 5) * 0.03, kind: i % 3 }
  }), [])
  return (
    <div className="wp-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className={`k${b.kind}`} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.rot}deg`, animationDelay: `${b.delay}s` } as React.CSSProperties} />
      ))}
    </div>
  )
}

/** The closing card, for guests only: who made this and where to make one. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="wp-made">
      <div className="wp-made-main">
        <p>{w.madeWith}</p>
        <a href={KUNOBI} target="_blank" rel="noopener">{w.makeYours}</a>
      </div>
      <div className="wp-made-stub" aria-hidden="true"><Popcorn size={30} /></div>
    </aside>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest, startOpen }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest?: boolean; startOpen?: boolean }) {
  const { data, status, edit } = usePicks()
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const whistle = useWhistle(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>(startOpen ? 'open' : 'cover')
  const [lit, setLit] = React.useState(false)
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [pending, setPending] = React.useState<Pick | null>(null)
  const [copied, setCopied] = React.useState(false)
  const [justPrinted, setJustPrinted] = React.useState(false)
  const [float, setFloat] = React.useState(false)
  const heroRef = React.useRef<HTMLElement>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const wallRef = React.useRef<HTMLElement>(null)
  const now = useNow()
  const ago = useAgo(w)

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => picks(data as WatchPartyPicksStore | undefined), [data])
  const final = finalScore(data)
  const saved = actorId ? all.find((r) => r.id === actorId) : undefined
  // The guest's own reply shows at once; the store's copy replaces it as soon as it arrives.
  const mine = saved ?? pending ?? undefined
  const showForm = !mine || editing
  const locked = now >= new Date(party.kickoff).getTime()
  const { fresh, latest } = useLiveFeed(all, open && !!data, actorId)
  React.useEffect(() => { if (saved) setPending(null) }, [saved])

  // The sticky "Get your seat" shows only once the stage has scrolled away, and hides while the form is on screen.
  React.useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const hero = heroRef.current?.getBoundingClientRect()
      const rsvp = rsvpRef.current?.getBoundingClientRect()
      const vh = window.innerHeight
      setFloat(!!hero && hero.bottom < 0 && !(rsvp && rsvp.top < vh && rsvp.bottom > 0))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure) }
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [stage])

  const tz = party.timeZone
  const when = longDate(party.kickoff, locale, tz)
  const day = dayParts(party.kickoff, locale, tz)
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const calTitle = w.calendarTitle({ cup: party.cup })
  const calText = `${party.home.name} ${w.versus} ${party.away.name}. ${w.kickoffAt({ time: time(party.kickoff, locale, tz) })} ${party.welcome}`
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const clubName = (team: Team) => (team === 'home' ? party.home.name : team === 'away' ? party.away.name : w.neutral)

  // A club predicted to score nothing has no first scorer; a 0–0 call has "no goals".
  const scorerOk = (f: Form, id: string) => {
    if (id === NO_GOALS) return f.home + f.away === 0
    const p = playerById(party, id)
    return !!p && (p.team === 'home' ? f.home > 0 : f.away > 0)
  }
  const setGoals = (side: Side, value: number) =>
    setForm((f) => {
      const next = { ...f, [side]: value }
      if (next.home + next.away === 0) next.scorer = NO_GOALS
      else if (next.scorer && !scorerOk(next, next.scorer)) next.scorer = ''
      return next
    })

  const coming = all.filter((r) => r.rsvp === 'yes')
  const comingCount = status.totals?.coming ?? coming.length
  const people = status.totals?.people ?? coming.reduce((n, r) => n + r.people, 0)
  const live = all.filter((r) => r.rsvp !== 'no')
  const homeFans = status.totals?.homeFans ?? live.filter((r) => r.team === 'home').length
  const awayFans = status.totals?.awayFans ?? live.filter((r) => r.team === 'away').length
  const neutrals = live.filter((r) => r.team === 'neutral').length
  const ranked = final ? ranking(all, final) : undefined
  const leaders = ranked?.filter((r) => r.rank === 1 && r.points > 0) ?? []
  const leadNames = leaders.map((r) => (r.pick.id === actorId ? w.you : r.pick.first)).join(', ')
  const leadCount = leaders[0]?.points ?? 0
  const leadLine = !leaders.length
    ? w.noLeaders
    : leaders.length > 1
      ? w.leadersShared({ names: leadNames, count: leadCount })
      : leaders[0].pick.id === actorId
        ? w.leadersYou({ count: leadCount })
        : w.leaders({ names: leadNames, count: leadCount })

  // "Caro, Fede, Juli and 2 more": the newest first names of the guests coming.
  const crowd = [...coming].reverse()
  const names = (() => {
    const list = crowd.slice(0, 3).map((r) => (r.id === actorId ? w.you : r.first))
    if (crowd.length > 3) list.push(w.andMore({ count: crowd.length - 3 }))
    try { return new Intl.ListFormat(locale, { type: 'conjunction' }).format(list) } catch { return list.join(', ') }
  })()

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (form.rsvp !== 'no' && !form.team) return setError(w.errTeam)
    if (!locked && (!form.scorer || !scorerOk(form, form.scorer))) return setError(w.errScorer)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const going = form.rsvp !== 'no'
    // After kickoff the call is kept as it was: only the reply and the snack can change.
    const call = locked && mine ? { home: mine.home, away: mine.away, scorer: mine.scorer } : { home: form.home, away: form.away, scorer: form.scorer || NO_GOALS }
    const row = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as Rsvp,
      people: going ? form.people : 0,
      team: (form.team || 'neutral') as Team,
      homeGoals: call.home,
      awayGoals: call.away,
      firstScorer: call.scorer,
      snack: going ? form.snack.trim() : '',
      at: new Date().toISOString(),
    }
    const previous = pending
    setPending({ id, name: row.name, first: row.first, rsvp: row.rsvp, people: row.people, team: row.team, home: row.homeGoals, away: row.awayGoals, scorer: row.firstScorer, snack: row.snack, at: row.at })
    setEditing(false)
    setJustPrinted(true)
    whistle('cheer')
    setTimeout(() => toSection(rsvpRef.current), 50)
    const result = await edit((draft: WatchPartyPicksStore) => { draft.guests[id] = row })
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') {
      setPending(previous)
      setJustPrinted(false)
      setEditing(true)
      setError(result?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromPick(mine))
    setEditing(true)
    setJustPrinted(false)
  }

  const callText = (p: { home: number; away: number }) => `${party.home.short} ${p.home}–${p.away} ${party.away.short}`
  const scorerName = (id: string) => (id === NO_GOALS ? w.noGoals : playerById(party, id)?.name ?? '')
  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.rsvp]],
        ...(mine.rsvp !== 'no' ? ([[w.sumPeople, String(mine.people)]] as [string, string][]) : []),
        [w.sumTeam, clubName(mine.team)],
        [w.sumCall, callText(mine)],
        [w.sumScorer, scorerName(mine.scorer)],
        ...(mine.snack ? ([[w.sumSnack, mine.snack]] as [string, string][]) : []),
      ]
    : []

  const preview = (form.team || 'neutral') as Team
  const isCover = stage === 'cover'
  const openUp = () => {
    setLit(true)
    setStage('open')
    rootRef.current?.scrollIntoView({ block: 'start' })
  }

  const proof = open && data ? (
    <div className="wp-proof">
      {crowd.length > 0 && <Avatars rows={crowd} max={4} />}
      <p>
        <b>{comingCount ? w.proof({ count: comingCount }) : w.proofEmpty}</b>
        <span><LiveDot label={w.live} className="wp-proof-live" />{latest ? `${eventText(w, latest)}, ${ago(latest.at)}` : crowd.length ? names : w.proofFirst}</span>
      </p>
    </div>
  ) : null

  return (
    <div className="wp-art wp-inv" ref={rootRef}>
      <style>{ART_CSS + TICKET_CSS + LIVE_CSS + INVITATION_CSS}</style>
      <LiveToast event={latest} w={w} />
      <button type="button" className={`wp-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} aria-label={sound ? w.soundOn : w.soundOff} title={sound ? w.soundOn : w.soundOff} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
      </button>

      <header className={`wp-stage ${isCover ? 'is-cover' : 'is-open'} ${lit || !isCover ? 'wp-lit' : ''} ${lit ? 'wp-flicker' : ''}`} ref={heroRef}>
        <div className="wp-stage-sky" aria-hidden="true"><Floodlights /></div>
        <div className="wp-stage-crowd" aria-hidden="true" />
        <div className="wp-stage-pitch" aria-hidden="true" />
        <div className="wp-stage-in">
          <p className="wp-from">{w.from({ hosts: party.hosts })}</p>
          <h1 className="wp-cup">{party.cup}</h1>
          {isCover && (
            <p className="wp-fixture">
              <Crest side="home" size={26} /><b>{party.home.name}</b><span>{w.versus}</span><b>{party.away.name}</b><Crest side="away" size={26} />
            </p>
          )}
          <div className="wp-feature">
            {isCover ? (
              <TearTicket party={party} w={w} locale={locale} reduced={reduced} onTorn={() => { setLit(true); whistle('whistle'); setTimeout(() => whistle('cheer'), 600) }} onOpen={openUp} />
            ) : (
              <Scoreboard party={party} w={w} locale={locale} final={final} />
            )}
          </div>
          {!isCover && <p className="wp-lead">{party.welcome}</p>}
          {proof && <div className="wp-proof-slot">{proof}</div>}
          {!isCover && (
            <div className="wp-hero-cta">
              {!mine && <button type="button" className="wp-primary" onClick={() => toSection(rsvpRef.current)}>{w.heroCta}</button>}
              <button type="button" className="wp-ghost" onClick={() => toSection(wallRef.current)}>{w.seeWall}</button>
            </div>
          )}
        </div>
        {isCover && <button type="button" className="wp-skip" onClick={openUp}>{w.skip}</button>}
      </header>

      {!isCover && (
        <>
          <div className="wp-room-strip"><div><LivingRoom home={party.home.short} away={party.away.short} still={reduced} /></div></div>

          <section className="wp-details">
            <div className="wp-col wide">
              <div className="wp-key">
                <article className="wp-card wp-when">
                  <div className="wp-datebox" aria-hidden="true">
                    <small>{day.weekday}</small>
                    <b>{day.day}</b>
                    <small>{day.month}</small>
                  </div>
                  <div className="wp-card-body">
                    <h2>{w.when}</h2>
                    <p className="wp-cap wp-strong">{when}</p>
                    <ul className="wp-times">
                      <li><Icon name="door" /><span>{w.doorsOpen}</span><b>{time(party.start, locale, tz)}</b></li>
                      <li><Icon name="whistle" /><span>{w.ticketKickoff}</span><b>{time(party.kickoff, locale, tz)}</b></li>
                    </ul>
                    <div className="wp-actions">
                      <a className="wp-link is-solid" href={calendarFile(party, calTitle, calText)} download="watch-party.ics"><Icon name="calendar" />{w.addCalendar}</a>
                      <a className="wp-link" href={googleCalendar(party, calTitle, calText)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                    </div>
                  </div>
                </article>
                <article className="wp-card wp-where">
                  <div className="wp-pinbox" aria-hidden="true"><Icon name="pin" /></div>
                  <div className="wp-card-body">
                    <h2>{w.where}</h2>
                    <p className="wp-strong">{party.venue}</p>
                    <p className="wp-sub">{party.address}</p>
                    <div className="wp-actions">
                      <a className="wp-link is-solid" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
                      <button type="button" className="wp-link" onClick={async () => { if (await copyText(party.address)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
                    </div>
                  </div>
                </article>
              </div>
              <div className="wp-more">
                {party.details.map((d) => (
                  <article key={d.id} className="wp-detail">
                    <Icon name={DETAIL_ICONS[d.id] ?? 'star'} />
                    <h3>{d.title}</h3>
                    <p>{d.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className={`wp-rsvp ${showForm ? '' : 'is-done'}`} ref={rsvpRef} id="wp-rsvp">
            <div className="wp-col">
              {showForm ? (
                <>
                  <h2 className="wp-h2">{w.rsvpTitle}</h2>
                  <p className="wp-line">{w.rsvpLine({ date: rsvpDate })}</p>
                  {status.status === 'opening' && <p className="wp-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="wp-note">{w.readOnly}</p>}
                  <form className="wp-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <div className="wp-field">
                      <label htmlFor="wp-name">{w.yourName}</label>
                      <input id="wp-name" className="wp-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>

                    <div className="wp-field">
                      <span id="wp-coming">{w.coming}</span>
                      <div className="wp-choice" role="radiogroup" aria-labelledby="wp-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" className={`is-${r}`} aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>{w.rsvp[r]}</button>
                        ))}
                      </div>
                    </div>

                    {form.rsvp !== 'no' && (
                      <>
                        {form.rsvp && (
                          <div className="wp-field wp-row">
                            <span id="wp-people">{w.howMany}</span>
                            <Stepper label={w.howMany} value={form.people} min={1} max={20} onChange={(v) => set('people', v)} less={w.less} more={w.more} />
                          </div>
                        )}
                        <div className="wp-field">
                          <span id="wp-team">{w.teamQuestion}</span>
                          <div className="wp-teams" role="radiogroup" aria-labelledby="wp-team">
                            {(['home', 'away', 'neutral'] as Team[]).map((t) => (
                              <button key={t} type="button" role="radio" className={teamClass(t)} aria-checked={form.team === t} onClick={() => set('team', t)}>
                                {t === 'neutral' ? <Popcorn size={34} /> : <Crest side={t} size={30} />}
                                <span>{t === 'neutral' ? w.neutral : clubName(t)}</span>
                              </button>
                            ))}
                          </div>
                          <small>{w.teamNote}</small>
                        </div>
                      </>
                    )}

                    <fieldset className="wp-call" disabled={locked}>
                      <legend>{w.callTitle}</legend>
                      <p className="wp-call-line">{locked ? w.callLocked : w.callLine}</p>
                      <div className="wp-call-board">
                        {(['home', 'away'] as Side[]).map((side) => (
                          <div key={side} className="wp-call-team">
                            <Crest side={side} size={34} />
                            <span>{party[side].name}</span>
                            <Stepper big label={w.goalsFor({ club: party[side].name })} value={form[side]} onChange={(v) => setGoals(side, v)} less={w.less} more={w.more} disabled={locked} />
                          </div>
                        ))}
                      </div>
                      <span className="wp-call-label" id="wp-scorer">{w.scorerQuestion}</span>
                      <div className="wp-scorers" role="radiogroup" aria-labelledby="wp-scorer">
                        {party.players.map((p) => {
                          const ok = scorerOk(form, p.id)
                          return (
                            <button key={p.id} type="button" role="radio" className={teamClass(p.team)} aria-checked={form.scorer === p.id} disabled={locked || !ok} onClick={() => set('scorer', p.id)}>
                              <i>{p.number}</i>{p.name}
                            </button>
                          )
                        })}
                        <button type="button" role="radio" className="wp-team-neutral" aria-checked={form.scorer === NO_GOALS} disabled={locked || !scorerOk(form, NO_GOALS)} onClick={() => set('scorer', NO_GOALS)}>
                          <i>0</i>{w.noGoals}
                        </button>
                      </div>
                      {!locked && form.home + form.away > 0 && <small className="wp-call-hint">{w.scorerHint}</small>}
                    </fieldset>

                    {form.rsvp !== 'no' && (
                      <div className="wp-field">
                        <label htmlFor="wp-snack"><Popcorn size={20} /> {w.snack} <small>({w.optional})</small></label>
                        <input id="wp-snack" className="wp-input" value={form.snack} onChange={(e) => set('snack', e.target.value)} placeholder={w.snackPlaceholder} />
                        <div className="wp-ideas">
                          {(w.snackIdeas as string[]).map((idea) => (
                            <button key={idea} type="button" aria-pressed={form.snack === idea} onClick={() => set('snack', form.snack === idea ? '' : idea)}>{idea}</button>
                          ))}
                        </div>
                        <small>{w.snackNote}</small>
                      </div>
                    )}

                    {form.rsvp && form.rsvp !== 'no' && (
                      <div className="wp-preview" aria-hidden="true">
                        <Ticket party={party} w={w} locale={locale} team={preview} holder={firstName(form.name) || w.you} call={callText(form)} stub={<StaticStub word={w.stubFor[form.rsvp]} />} />
                      </div>
                    )}

                    {error && <p className="wp-error" role="alert">{error}</p>}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="wp-primary wp-send" onClick={send} disabled={saving}>
                      {saving ? w.saving : form.rsvp === 'no' ? w.sendNo : w.send}
                    </button>
                    {editing && <button type="button" className="wp-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                  </form>
                </>
              ) : (
                mine && (
                  <div className={`wp-done ${teamClass(mine.team)}`}>
                    <div className="wp-done-stage">
                      {justPrinted && !reduced && <Confetti />}
                      <Ticket party={party} w={w} locale={locale} team={mine.team} holder={mine.first} call={callText(mine)} stub={<StaticStub word={w.stubFor[mine.rsvp]} />} className={justPrinted ? 'wp-done-ticket is-new' : 'wp-done-ticket'}>
                        {mine.rsvp !== 'no' && <span className={`wp-stamp ${justPrinted ? 'is-new' : ''}`} aria-hidden="true">{w.stamp}</span>}
                      </Ticket>
                    </div>
                    <h2 className="wp-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="wp-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${time(party.start, locale, tz)}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine}</p>
                    <dl className="wp-summary">
                      {summary.map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                    <div className="wp-actions center">
                      <button type="button" className="wp-link is-solid" onClick={() => toSection(wallRef.current)}>{w.seeWall}</button>
                      <button type="button" className="wp-link" onClick={startEdit}>{w.change}</button>
                    </div>
                    {guest && <MadeWith w={w} />}
                  </div>
                )
              )}
            </div>
          </section>

          <section className="wp-wall" ref={wallRef}>
            <div className="wp-col wide">
              <div className="wp-wall-head">
                <h2 className="wp-h2">{w.wallTitle}</h2>
                {open && <LiveDot label={w.live} />}
              </div>
              <p className="wp-line">{final ? w.wallFinal({ home: party.home.name, away: party.away.name, h: final.home, a: final.away }) : w.wallLine}</p>
              {final && ranked && (
                <div className="wp-podium">
                  <p className="wp-podium-lead">{leadLine}</p>
                  <ol>
                    {ranked.slice(0, 5).map((r) => (
                      <li key={r.pick.id} className={r.pick.id === actorId ? 'is-mine' : ''}>
                        <span className="wp-rank">{r.rank}</span>
                        <b>{r.pick.id === actorId ? w.you : r.pick.first}</b>
                        <span>{callText(r.pick)}</span>
                        <em>{w.points({ count: r.points })}</em>
                      </li>
                    ))}
                  </ol>
                  <p className="wp-rules">{w.rules}</p>
                </div>
              )}
              <div className="wp-fans">
                <p className="wp-fans-count">{w.peopleComing({ count: people })}</p>
                <div className="wp-fans-bar" role="img" aria-label={w.fansLabel({ home: homeFans, away: awayFans, neutral: neutrals })}>
                  <i className="home" style={{ flexGrow: homeFans || 0.0001 }} />
                  <i className="neutral" style={{ flexGrow: neutrals || 0.0001 }} />
                  <i className="away" style={{ flexGrow: awayFans || 0.0001 }} />
                </div>
                <div className="wp-fans-legend">
                  <span><Crest side="home" size={18} />{w.fans({ count: homeFans, club: party.home.nickname })}</span>
                  <span>{w.fans({ count: awayFans, club: party.away.nickname })}<Crest side="away" size={18} /></span>
                </div>
              </div>
              {status.status === 'opening' && <p className="wp-note">{w.connectingShort}</p>}
              {open && all.length === 0 && <p className="wp-note">{w.wallEmpty}</p>}
              <ul className="wp-minis">
                {(ranked ? ranked.map((r) => r.pick) : [...all].reverse()).map((p) => (
                  <MiniBoard key={p.id} party={party} w={w} pick={p} mine={p.id === actorId} fresh={fresh.has(p.id)} pts={final ? ranked?.find((r) => r.pick.id === p.id)?.points : undefined} scorerHit={!!final?.scorer && p.scorer === final.scorer} />
                ))}
              </ul>
            </div>
          </section>

          <footer className="wp-foot">
            {guest && showForm && <div className="wp-col"><MadeWith w={w} /></div>}
            <p>{w.signed({ hosts: party.hosts })}</p>
            {party.whatsapp && <a href={whatsapp(w.questionText, party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
            {onUnlock && <button type="button" className="wp-unlock" onClick={onUnlock}>{w.unlock}</button>}
          </footer>
        </>
      )}
      {!isCover && !mine && float && (
        <div className="wp-float">
          <button type="button" className="wp-primary" onClick={() => toSection(rsvpRef.current)}>{w.float}</button>
        </div>
      )}
    </div>
  )
}

export const INVITATION_CSS = `
.wp-inv { --wp-screen: max(620px, min(920px, 100vh)); position: relative; min-height: 100vh; background: var(--wp-night); color: var(--wp-text); font-family: var(--wp-body); font-size: 17px; line-height: 1.5; overflow-x: clip; }
.wp-inv * { box-sizing: border-box; }
.wp-inv button, .wp-inv a, .wp-inv input { font-family: var(--wp-body); }
.wp-inv :focus-visible { outline: 3px solid var(--wp-led); outline-offset: 3px; }
.wp-col { width: min(580px, 100%); margin: 0 auto; padding: 0 20px; }
.wp-col.wide { width: min(1040px, 100%); }
.wp-sound { position: fixed; right: 12px; top: 12px; z-index: 50; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: color-mix(in oklab, var(--wp-night-2) 85%, transparent); color: var(--wp-mute); cursor: pointer; box-shadow: inset 0 0 0 1px var(--wp-night-3); }
.wp-sound.is-on { background: var(--wp-led); color: var(--wp-ink); }
.wp-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

/* The stage: cover and hero are one stadium at night */
.wp-stage { position: relative; min-height: var(--wp-screen); overflow: hidden; display: grid; background: radial-gradient(140% 75% at 50% -5%, var(--wp-night-2), var(--wp-night) 62%); }
.wp-stage-sky { position: absolute; inset: 40px 0 auto; display: flex; justify-content: center; pointer-events: none; }
.wp-stage-sky .wp-floods { width: max(100%, 420px); max-width: 1400px; height: auto; flex: none; }
.wp-stage-crowd { position: absolute; left: -5%; right: -5%; bottom: 14%; height: 120px; pointer-events: none;
  background:
    radial-gradient(1.6px 1.6px at 12% 30%, var(--wp-led-hot) 98%, transparent), radial-gradient(1.4px 1.4px at 31% 55%, var(--wp-flood) 98%, transparent), radial-gradient(1.6px 1.6px at 47% 22%, var(--wp-led-hot) 98%, transparent), radial-gradient(1.4px 1.4px at 66% 48%, var(--wp-flood) 98%, transparent), radial-gradient(1.6px 1.6px at 83% 28%, var(--wp-led-hot) 98%, transparent), radial-gradient(1.4px 1.4px at 93% 60%, var(--wp-flood) 98%, transparent),
    radial-gradient(14px 16px at 12px 100%, var(--wp-night-3) 98%, transparent) 0 100% / 26px 44px repeat-x,
    radial-gradient(13px 15px at 13px 100%, var(--wp-night-2) 98%, transparent) 9px 70% / 26px 44px repeat-x,
    linear-gradient(transparent 40%, var(--wp-night-2) 40%) 0 100% / 100% 40% no-repeat; }
.wp-stage-pitch { position: absolute; left: 0; right: 0; bottom: 0; height: 14.5%; pointer-events: none; background: repeating-linear-gradient(90deg, var(--wp-turf-deep) 0 44px, var(--wp-turf-deep-2) 44px 88px); box-shadow: inset 0 3px 0 color-mix(in oklab, var(--wp-flood) 55%, transparent), inset 0 40px 50px -20px var(--wp-shadow); }
.wp-stage-in { position: relative; width: min(1120px, 100%); margin: 0 auto; padding: 64px 20px 32px; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: center; gap: 0; text-align: center; }
.wp-from { margin: 0; font-weight: 600; font-size: 16px; color: var(--wp-mute); }
.wp-cup { margin: 8px 0 0; max-width: 11ch; font: 800 clamp(56px, 16vw, 112px)/.86 var(--wp-display); letter-spacing: -.01em; color: var(--wp-flood); text-wrap: balance; text-shadow: 0 0 40px color-mix(in oklab, var(--wp-flood) 22%, transparent); }
.wp-lit .wp-cup { text-shadow: 0 0 44px color-mix(in oklab, var(--wp-led) 40%, transparent); }
.wp-fixture { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 8px; margin: 14px 0 0; font: 800 19px/1.1 var(--wp-display); letter-spacing: .02em; color: var(--wp-text); }
.wp-fixture span { font: 600 14px var(--wp-body); color: var(--wp-led); }
.wp-feature { width: 100%; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; margin-top: 22px; }
.wp-feature > * { min-width: 0; max-width: 100%; }
.wp-stage.is-open .wp-board { width: min(460px, 100%); }
.wp-lead { margin: 18px auto 0; max-width: 34ch; font-size: 18px; color: var(--wp-mute); }
.wp-proof-slot { width: 100%; display: grid; justify-items: center; margin-top: 18px; }
.wp-proof { display: flex; align-items: center; gap: 12px; max-width: 100%; padding: 10px 14px 10px 10px; border-radius: 18px; background: color-mix(in oklab, var(--wp-night) 82%, transparent); box-shadow: inset 0 0 0 1px var(--wp-night-3); text-align: left; }
.wp-proof p { display: grid; min-width: 0; margin: 0; line-height: 1.25; }
.wp-proof b { font: 800 19px/1.1 var(--wp-display); letter-spacing: .01em; color: var(--wp-flood); }
.wp-proof p > span { margin-top: 3px; font-size: 14px; color: var(--wp-mute); }
.wp-proof-live { margin-right: 8px; color: var(--wp-live); font-size: 13px; vertical-align: 1px; }
.wp-hero-cta { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 22px; }
.wp-skip { position: absolute; top: 18px; left: 14px; padding: 8px; border: 0; background: none; color: var(--wp-mute); font: 400 14px var(--wp-body); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.wp-primary { display: inline-flex; justify-content: center; align-items: center; min-height: 50px; padding: 14px 28px; border: 0; border-radius: 12px; background: var(--wp-led); color: var(--wp-ink); font-size: 17px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 28px -12px color-mix(in oklab, var(--wp-led) 80%, transparent); transition: transform .2s; }
.wp-primary:hover { transform: translateY(-1px); }
.wp-primary:disabled { opacity: .65; cursor: wait; }
.wp-ghost { min-height: 50px; padding: 13px 22px; border: 1.5px solid var(--wp-night-3); border-radius: 12px; background: color-mix(in oklab, var(--wp-night) 70%, transparent); color: var(--wp-text); font-size: 16px; font-weight: 600; cursor: pointer; }
.wp-ghost:hover { border-color: var(--wp-mute); }
@media (min-width: 900px) {
  .wp-stage-in { grid-template-columns: minmax(0, 1fr) minmax(0, 470px); column-gap: 64px; justify-items: start; text-align: left; padding: 72px 48px 56px; }
  .wp-stage-in > :not(.wp-feature) { grid-column: 1; }
  .wp-feature { grid-column: 2; grid-row: 1 / span 6; align-self: center; margin-top: 0; }
  .wp-cup { max-width: 9ch; font-size: clamp(88px, 9vw, 128px); }
  .wp-fixture { justify-content: flex-start; }
  .wp-proof-slot { justify-items: start; }
  .wp-hero-cta { justify-content: flex-start; }
  .wp-lead { margin-left: 0; }
  .wp-stage.is-open .wp-board { width: 100%; }
  .wp-stage-sky { left: 46%; }
  .wp-stage-sky .wp-floods { width: 100%; min-width: 0; }
  .wp-tear .wp-ticket { width: 100%; }
}

/* Living room strip */
.wp-room-strip { background: var(--wp-night-2); border-top: 1px solid var(--wp-night-3); }
.wp-room-strip > div { width: min(720px, 100%); margin: 0 auto; }

/* Details */
.wp-details { padding: 44px 0 48px; background: var(--wp-night); }
.wp-key { display: grid; gap: 12px; }
.wp-card { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; padding: 18px; border-radius: 18px; background: var(--wp-night-2); box-shadow: inset 0 0 0 1px var(--wp-night-3); }
.wp-card h2 { margin: 0; font: 600 14px var(--wp-body); color: var(--wp-mute); }
.wp-card-body > p { margin: 0; }
.wp-card-body > .wp-strong { margin-top: 2px; font: 800 24px/1.1 var(--wp-display); letter-spacing: .01em; color: var(--wp-flood); }
.wp-card-body > .wp-sub { margin-top: 4px; color: var(--wp-mute); }
.wp-datebox { align-self: start; display: grid; justify-items: center; align-content: center; width: 72px; padding: 8px 0 10px; border-radius: 14px; background: var(--wp-board); box-shadow: inset 0 0 0 2px var(--wp-night-3); text-align: center; }
.wp-datebox small { font-size: 12px; font-weight: 600; line-height: 1.1; color: var(--wp-mute); }
.wp-datebox small::first-letter { text-transform: uppercase; }
.wp-datebox b { font: 800 44px/1 var(--wp-display); color: var(--wp-led); text-shadow: 0 0 14px color-mix(in oklab, var(--wp-led) 45%, transparent); }
.wp-pinbox { align-self: start; display: grid; place-items: center; width: 72px; height: 72px; border-radius: 14px; background: var(--wp-board); box-shadow: inset 0 0 0 2px var(--wp-night-3); }
.wp-pinbox .wp-icon { width: 32px; height: 32px; }
.wp-icon { flex: none; fill: none; stroke: var(--wp-led); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.wp-times { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 10px 0 0; padding: 0; list-style: none; }
.wp-times li { display: inline-flex; align-items: center; gap: 7px; font-size: 15px; color: var(--wp-mute); }
.wp-times b { font: 800 20px/1 var(--wp-display); color: var(--wp-flood); }
.wp-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.wp-actions.center { justify-content: center; }
.wp-link { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 10px 16px; border-radius: 12px; border: 1.5px solid var(--wp-night-3); background: var(--wp-night); color: var(--wp-text); font-size: 15px; font-weight: 600; text-decoration: none; cursor: pointer; transition: border-color .2s; }
.wp-link:hover { border-color: var(--wp-led); }
.wp-link .wp-icon { width: 18px; height: 18px; stroke: currentColor; }
.wp-link.is-solid { background: var(--wp-led); border-color: var(--wp-led); color: var(--wp-ink); }
.wp-more { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 12px; }
.wp-detail { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 12px; padding: 16px 18px 18px; border-radius: 18px; box-shadow: inset 0 0 0 1px var(--wp-night-3); }
.wp-detail > .wp-icon { grid-row: span 2; margin-top: 1px; }
.wp-detail h3 { margin: 0 0 4px; font: 800 22px/1.05 var(--wp-display); color: var(--wp-flood); letter-spacing: .01em; }
.wp-detail p { margin: 0; font-size: 15.5px; color: var(--wp-mute); }
@media (min-width: 760px) { .wp-key { grid-template-columns: 1fr 1fr; } }

/* RSVP: the form is on the pitch */
.wp-rsvp { padding: 52px 0 56px; background: repeating-linear-gradient(90deg, var(--wp-turf-deep) 0 56px, var(--wp-turf-deep-2) 56px 112px); box-shadow: inset 0 3px 0 color-mix(in oklab, var(--wp-flood) 70%, transparent); }
.wp-h2 { margin: 0; font: 800 clamp(42px, 11vw, 60px)/.95 var(--wp-display); color: var(--wp-flood); }
.wp-line { margin: 10px 0 0; color: color-mix(in oklab, var(--wp-flood) 82%, transparent); }
.wp-form { display: grid; gap: 24px; margin-top: 28px; }
.wp-field { display: grid; gap: 8px; }
.wp-field > span, .wp-field > label, .wp-call-label { display: inline-flex; align-items: center; gap: 6px; font-size: 16px; font-weight: 700; color: var(--wp-flood); }
.wp-field small, .wp-field label small { font-weight: 400; font-size: 14px; color: color-mix(in oklab, var(--wp-flood) 75%, transparent); }
.wp-row { grid-template-columns: 1fr auto; align-items: center; }
.wp-input { width: 100%; min-height: 52px; padding: 14px 16px; border-radius: 12px; border: 2px solid transparent; background: var(--wp-paper); font-size: 17px; color: var(--wp-ink); }
.wp-input::placeholder { color: color-mix(in oklab, var(--wp-ink) 45%, var(--wp-paper)); }
.wp-input:focus { outline: none; border-color: var(--wp-led); }
.wp-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.wp-choice button { min-height: 56px; padding: 12px 6px; border: 2px solid color-mix(in oklab, var(--wp-flood) 18%, transparent); border-radius: 14px; background: color-mix(in oklab, var(--wp-night) 55%, transparent); color: var(--wp-flood); font-size: 16px; font-weight: 700; line-height: 1.2; cursor: pointer; transition: background .2s, color .2s, transform .15s; }
.wp-choice button:active { transform: scale(.97); }
.wp-choice button[aria-checked='true'] { border-color: var(--wp-led); background: var(--wp-led); color: var(--wp-ink); }
.wp-stepper { display: inline-flex; align-items: center; gap: 4px; padding: 4px; border-radius: 12px; background: var(--wp-board); }
.wp-stepper button { width: 44px; height: 44px; border: 0; border-radius: 9px; background: var(--wp-night-2); color: var(--wp-led); font-size: 22px; font-weight: 700; cursor: pointer; }
.wp-stepper button:disabled { opacity: .3; cursor: default; }
.wp-stepper output { display: grid; place-items: center; min-width: 40px; padding: 0 6px; }
.wp-stepper.is-big output { min-width: 60px; }
.wp-teams { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.wp-teams button { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 14px 6px; border: 2px solid color-mix(in oklab, var(--wp-flood) 18%, transparent); border-radius: 14px; background: color-mix(in oklab, var(--wp-night) 55%, transparent); color: var(--wp-flood); font-size: 14px; font-weight: 700; line-height: 1.15; cursor: pointer; transition: background .2s, border-color .2s; }
.wp-teams button svg { height: 38px; width: auto; }
.wp-teams button[aria-checked='true'] { border-color: var(--wp-team); background: color-mix(in oklab, var(--wp-team) 30%, var(--wp-night)); }
.wp-call { margin: 0; padding: 18px 16px; border: 0; border-radius: 18px; background: var(--wp-board); background-image: radial-gradient(circle, var(--wp-led-off) 1px, transparent 1.4px); background-size: 6px 6px; box-shadow: inset 0 0 0 3px var(--wp-night-3); }
.wp-call legend { float: left; width: 100%; padding: 0; font: 800 30px/1 var(--wp-display); color: var(--wp-led); }
.wp-call-line { clear: both; margin: 6px 0 0; font-size: 15px; color: var(--wp-mute); }
.wp-call-board { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 16px 0 18px; }
.wp-call-team { display: grid; justify-items: center; gap: 6px; text-align: center; }
.wp-call-team > span { font: 800 17px/1.05 var(--wp-display); color: var(--wp-text); min-height: 2.1em; display: grid; place-items: center; }
.wp-call-label { color: var(--wp-text); }
.wp-scorers { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.wp-scorers button { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 7px 14px 7px 8px; border: 1.5px solid var(--wp-night-3); border-radius: 999px; background: var(--wp-night); color: var(--wp-text); font-size: 14px; font-weight: 600; cursor: pointer; }
.wp-scorers button i { display: grid; place-items: center; min-width: 26px; height: 26px; padding: 0 4px; border-radius: 999px; background: var(--wp-team); color: var(--wp-ink); font: 900 13px var(--wp-led-font); font-style: normal; }
.wp-scorers button[aria-checked='true'] { border-color: var(--wp-team); background: color-mix(in oklab, var(--wp-team) 30%, var(--wp-night)); }
.wp-scorers button:disabled { opacity: .35; cursor: default; }
.wp-call-hint { display: block; margin-top: 10px; font-size: 13px; color: var(--wp-mute); }
.wp-ideas { display: flex; flex-wrap: wrap; gap: 6px; }
.wp-ideas button { min-height: 40px; padding: 6px 14px; border: 1.5px solid color-mix(in oklab, var(--wp-flood) 35%, transparent); border-radius: 999px; background: transparent; color: var(--wp-flood); font-size: 14px; font-weight: 600; cursor: pointer; }
.wp-ideas button[aria-pressed='true'] { background: var(--wp-popcorn); border-color: var(--wp-popcorn); color: var(--wp-ink); }
.wp-preview { display: grid; justify-items: center; padding-top: 4px; --wp-notch: var(--wp-turf-deep); }
.wp-error, .wp-note { margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--wp-paper); color: var(--wp-ink); font-size: 15px; font-weight: 600; box-shadow: inset 4px 0 0 var(--wp-led); }
.wp-note { margin-top: 14px; }
.wp-send { width: 100%; min-height: 58px; font-size: 18px; }
.wp-text-btn { justify-self: center; min-height: 44px; padding: 10px; border: 0; background: none; color: var(--wp-flood); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* Replied */
.wp-rsvp.is-done { background: radial-gradient(90% 60% at 50% 0%, var(--wp-night-2), var(--wp-night)); box-shadow: none; }
.wp-done { display: grid; justify-items: center; text-align: center; --wp-notch: var(--wp-night-2); }
.wp-done-stage { position: relative; width: 100%; display: grid; justify-items: center; }
.wp-done-ticket { text-align: left; }
.wp-done-ticket.is-new { animation: wp-print .9s var(--wp-ease); }
.wp-stamp { position: absolute; right: 4px; top: 50%; margin-top: -18px; padding: 5px 8px; border: 3px solid var(--wp-team-deep); border-radius: 8px; background: color-mix(in oklab, var(--wp-paper) 70%, transparent); color: var(--wp-team-deep); font: 800 17px/1 var(--wp-display); letter-spacing: .06em; transform: rotate(-24deg); }
.wp-stamp.is-new { animation: wp-stamp .5s cubic-bezier(.2, 1.6, .4, 1) .55s backwards; }
.wp-confetti { position: absolute; left: 50%; top: 45%; width: 0; height: 0; pointer-events: none; z-index: 2; }
.wp-confetti i { position: absolute; width: 8px; height: 12px; border-radius: 2px; background: var(--wp-team); opacity: 0; animation: wp-burst 1.3s cubic-bezier(.15, .7, .3, 1) .2s; }
.wp-confetti i.k1 { background: var(--wp-led); width: 6px; height: 6px; border-radius: 50%; }
.wp-confetti i.k2 { background: var(--wp-flood); }
.wp-done .wp-h2 { margin-top: 28px; font-size: clamp(36px, 10vw, 52px); }
.wp-done .wp-line { max-width: 32ch; color: var(--wp-mute); }
.wp-summary { width: 100%; margin: 24px 0 0; padding: 4px 16px; border-radius: 14px; background: var(--wp-night-2); text-align: left; }
.wp-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 11px 0; font-size: 15px; }
.wp-summary div + div { border-top: 1px solid var(--wp-night-3); }
.wp-summary dt { flex: none; color: var(--wp-mute); }
.wp-summary dd { margin: 0; text-align: right; font-weight: 600; }
.wp-done .wp-actions { margin-top: 18px; }

/* Made with Kunobi: a season-pass stub */
.wp-made { display: flex; width: 100%; margin-top: 32px; text-align: left; }
.wp-made-main { flex: 1; display: grid; gap: 12px; justify-items: start; padding: 18px; border-radius: 16px 0 0 16px; background: var(--wp-night-2); box-shadow: inset 0 0 0 1px var(--wp-night-3); }
.wp-made-main p { margin: 0; font: 800 21px/1.1 var(--wp-display); letter-spacing: .01em; color: var(--wp-flood); }
.wp-made-main a { display: inline-flex; align-items: center; min-height: 44px; padding: 10px 18px; border-radius: 12px; background: var(--wp-flood); color: var(--wp-ink); font-size: 15px; font-weight: 700; text-decoration: none; }
.wp-made-stub { display: grid; place-items: center; width: 64px; border-radius: 0 16px 16px 0; border-left: 2px dashed var(--wp-night-3); background: var(--wp-night-2); }

/* Predictions wall */
.wp-wall { padding: 52px 0 44px; background: var(--wp-night); border-top: 1px solid var(--wp-night-3); }
.wp-wall-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px; }
.wp-wall-head .wp-live { color: var(--wp-live); }
.wp-fans { margin-top: 22px; }
.wp-fans-bar { display: flex; gap: 3px; height: 14px; border-radius: 999px; overflow: hidden; }
.wp-fans-bar i { flex-basis: 0; min-width: 0; transition: flex-grow .8s var(--wp-ease); }
.wp-fans-bar .home { background: var(--wp-home); } .wp-fans-bar .away { background: var(--wp-away); } .wp-fans-bar .neutral { background: var(--wp-night-3); }
.wp-fans-legend { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 8px; font-size: 14px; font-weight: 600; color: var(--wp-mute); }
.wp-fans-legend span { display: inline-flex; align-items: center; gap: 6px; }
.wp-fans-count { margin: 0 0 8px; font: 800 22px/1.1 var(--wp-display); color: var(--wp-text); }
.wp-minis { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin: 20px 0 0; padding: 0; list-style: none; }
.wp-mini { position: relative; padding: 10px 12px 10px 14px; border-radius: 12px; background: var(--wp-board); background-image: radial-gradient(circle, var(--wp-led-off) .9px, transparent 1.3px); background-size: 5px 5px; box-shadow: inset 4px 0 0 var(--wp-team), inset 0 0 0 1px var(--wp-night-3); }
.wp-mini.is-mine { box-shadow: inset 4px 0 0 var(--wp-team), inset 0 0 0 2px var(--wp-led); }
.wp-mini.is-fresh { animation: wp-drop .8s var(--wp-ease); box-shadow: inset 4px 0 0 var(--wp-team), inset 0 0 0 2px var(--wp-live); }
.wp-mini-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.wp-mini-head b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
.wp-pts { flex: none; padding: 1px 7px; border-radius: 999px; background: var(--wp-night-3); font-style: normal; font-size: 12px; font-weight: 700; }
.wp-pts.is-3 { background: var(--wp-led); color: var(--wp-ink); } .wp-pts.is-1 { background: var(--wp-flood); color: var(--wp-ink); }
.wp-pts.is-new { background: var(--wp-live); color: var(--wp-ink); }
.wp-mini-score { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 4px 0 2px; font: 900 15px var(--wp-led-font); color: var(--wp-led); }
.wp-mini-scorer { margin: 0; font-size: 12.5px; line-height: 1.3; color: var(--wp-mute); text-align: center; }
.wp-podium { margin-top: 20px; padding: 18px; border-radius: 16px; background: var(--wp-night-2); box-shadow: inset 0 0 0 1px var(--wp-night-3); }
.wp-podium-lead { margin: 0; font: 800 26px/1.1 var(--wp-display); color: var(--wp-led); }
.wp-podium ol { margin: 12px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.wp-podium li { display: grid; grid-template-columns: 30px 1fr auto auto; gap: 10px; align-items: center; padding: 8px 4px; border-top: 1px solid var(--wp-night-3); font-size: 15px; }
.wp-podium li.is-mine b { color: var(--wp-led); }
.wp-podium li span:nth-child(3) { color: var(--wp-mute); font-size: 14px; }
.wp-podium em { font-style: normal; font-weight: 700; }
.wp-rank { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--wp-board); font: 900 14px var(--wp-led-font); color: var(--wp-led); }
.wp-rules { margin: 10px 0 0; font-size: 13px; color: var(--wp-mute); }

.wp-foot { padding: 12px 0 104px; text-align: center; font-size: 15px; color: var(--wp-mute); background: var(--wp-night); }
.wp-foot .wp-made { margin: 0 0 28px; }
.wp-foot p { margin: 0 0 6px; }
.wp-foot a { color: var(--wp-led); font-weight: 600; }
.wp-unlock { display: block; margin: 14px auto 0; min-height: 44px; padding: 6px 10px; border: 0; background: none; color: var(--wp-mute); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.wp-float { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: grid; padding: 18px 14px calc(12px + env(safe-area-inset-bottom)); background: linear-gradient(transparent, var(--wp-night) 45%); }
.wp-float .wp-primary { width: 100%; min-height: 54px; }
@media (min-width: 760px) { .wp-float { left: auto; right: 18px; bottom: 18px; padding: 0; background: none; } .wp-float .wp-primary { width: auto; } }

@keyframes wp-print { from { transform: translateY(-28px) rotate(-3deg); } to { transform: none; } }
@keyframes wp-stamp { from { transform: rotate(-24deg) scale(1.9); } to { transform: rotate(-24deg) scale(1); } }
@keyframes wp-burst { 0% { opacity: 1; transform: translate(0, 0) rotate(0); } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), calc(var(--y) + 80px)) rotate(var(--r)); } }
@keyframes wp-drop { 0% { transform: translateY(-36px) rotate(-5deg); } 60% { transform: translateY(4px) rotate(1deg); } 100% { transform: none; } }
@media (prefers-reduced-motion: reduce) { .wp-done-ticket.is-new, .wp-stamp.is-new, .wp-mini.is-fresh { animation: none; } }
@media (max-width: 380px) { .wp-cells div { min-width: 50px; } .wp-teams button { font-size: 13px; } }
`
