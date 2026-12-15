import * as React from 'react'
import { ART_CSS, Confetti, MiniBalloon, QuestionBalloon, TugOfWar, useReducedMotion } from './art'
import { LockedCard, ScratchCard } from './Scratch'
import { Faces, LIVE_CSS, LiveDot, LiveToasts, MadeWith } from './live'
import { useVotes } from './store'
import { SIGNS, TEAMS, calendarFile, copyText, countdown, dayParts, directions, firstName, googleCalendar, longDate, reveal, shortDate, teamVars, time, useLiveFeed, useNow, votes, whatsapp } from './party'
import type { Party, Rsvp, Sign, TeamId, Vote } from './party'

/*
 * The invitation guests open from a web link: they pop a big question-mark balloon, find the
 * details, reply and pick a team with their hunch, and watch the tug-of-war of the votes. Each
 * reply is the guest's own row of the `gender-reveal-votes` store. When the parents reveal, the
 * locked scratch card turns into one the guest rubs to uncover the answer.
 */

// The page's words (see index.mdx `WORDS`), with placeholders already turned into functions.
type W = Record<string, any>

interface Form {
  name: string
  rsvp: Rsvp | ''
  people: number
  team: TeamId | ''
  sign: Sign | ''
  hunch: string
  babyName: string
  message: string
}

const EMPTY: Form = { name: '', rsvp: '', people: 1, team: '', sign: '', hunch: '', babyName: '', message: '' }
const fromVote = (v: Vote): Form => ({ name: v.name, rsvp: v.rsvp, people: Math.max(1, v.people), team: v.team, sign: v.sign, hunch: v.hunch, babyName: v.babyName, message: v.message })

/** Names as "Ana, Bea and 3 more" in the reader's language. */
function nameList(names: string[], locale: string, more: (o: { count: number }) => string, max = 6) {
  const shown = names.length > max ? [...names.slice(0, max - 1), more({ count: names.length - (max - 1) })] : names
  try {
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(shown)
  } catch {
    return shown.join(', ')
  }
}

function scratchedKey(at: string) {
  return `gender-reveal:scratched:${at}`
}

function readScratched(at: string) {
  try {
    return !!at && localStorage.getItem(scratchedKey(at)) === '1'
  } catch {
    return false
  }
}

interface Proof { live: boolean; a: number; b: number; faces: Vote[] }

/** The live split under the balloon: each team's count on a two-ink bar, and who already voted. */
function ProofLine({ proof, party, w }: { proof: Proof; party: Party; w: W }) {
  if (!proof.live) return null
  const total = proof.a + proof.b
  return (
    <div className="gr-proof">
      {total > 0 ? (
        <>
          <div className="gr-proof-bar" role="img" aria-label={`${party.teams.a.label}: ${w.votes({ count: proof.a })}. ${party.teams.b.label}: ${w.votes({ count: proof.b })}.`}>
            <span className="is-a" style={{ flexGrow: Math.max(proof.a, 0.4) }}><i aria-hidden="true">{party.teams.a.emoji}</i>{proof.a}</span>
            <span className="is-b" style={{ flexGrow: Math.max(proof.b, 0.4) }}>{proof.b}<i aria-hidden="true">{party.teams.b.emoji}</i></span>
          </div>
          <p className="gr-proof-line">
            <Faces people={proof.faces.map((v) => ({ id: v.id, first: v.first, team: v.team }))} extra={Math.max(0, total - proof.faces.length)} />
            <span>{w.coverVoted({ count: total })}</span>
            <LiveDot label={w.live} />
          </p>
        </>
      ) : (
        <p className="gr-proof-line"><span>{w.coverFirst}</span><LiveDot label={w.live} /></p>
      )}
    </div>
  )
}

/** The cover: a big question-mark balloon the guest pops to open the invitation. */
function Cover({ party, w, onOpen, reduced, proof }: { party: Party; w: W; onOpen: () => void; reduced: boolean; proof: Proof }) {
  const [popped, setPopped] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>()
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const pop = () => {
    if (popped) return
    setPopped(true)
    timer.current = setTimeout(onOpen, reduced ? 200 : 1200)
  }
  return (
    <div className={`gr-cover ${popped ? 'is-popped' : ''}`}>
      <span className="gr-cover-blob is-a" aria-hidden="true" />
      <span className="gr-cover-blob is-b" aria-hidden="true" />
      <div className="gr-cover-top">
        <p className="gr-cover-secret">{w.secret({ parents: party.parents })}</p>
        <h1 className="gr-cover-title" aria-label={w.headline}>
          <span className="gr-headline-b" aria-hidden="true">{w.headline}</span>
          <span className="gr-headline-a" aria-hidden="true">{w.headline}</span>
        </h1>
      </div>
      <button type="button" className="gr-pop" onClick={pop} aria-label={w.popLabel}>
        <span className="gr-pop-ring" aria-hidden="true" />
        <QuestionBalloon />
        {popped && <span className="gr-pop-word" aria-hidden="true">{w.pop}</span>}
      </button>
      {popped && !reduced && <Confetti burst colors={['var(--team-a)', 'var(--team-b)', 'var(--gr-sun)']} count={44} />}
      <div className="gr-cover-foot">
        <p className="gr-cover-hint">{w.popHint}</p>
        <ProofLine proof={proof} party={party} w={w} />
      </div>
      <button type="button" className="gr-skip" onClick={onOpen}>{w.skip}</button>
    </div>
  )
}

/** Small line icons for the details, in the ink colour. */
function Glyph({ name }: { name: 'calendar' | 'pin' | 'copy' | 'cake' | 'kids' | 'shirt' | 'star' }) {
  const d: Record<string, React.ReactNode> = {
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    pin: <><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    cake: <><path d="M4 20h16M5 20v-7h14v7M5 16c2 1.5 4 1.5 7 0s5-1.5 7 0M12 13V9M12 6.5c-1-1 0-2.5 0-3 .9.8 1.5 2 0 3Z" /></>,
    kids: <><circle cx="9" cy="7" r="2.5" /><circle cx="16.5" cy="9" r="2" /><path d="M4.5 20c0-3.5 2-6 4.5-6s4.5 2.5 4.5 6M13 20c.3-2.6 1.6-4.5 3.5-4.5S20 17.4 20 20" /></>,
    shirt: <><path d="M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3c-.5 1.5-2 2.5-4 2.5S8.5 5.5 8 4Z" /></>,
    star: <><path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6Z" /></>,
  }
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d[name]}</svg>
}

function Counter({ label, value, min = 1, max = 20, onChange, less, more }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string }) {
  return (
    <div className="gr-counter">
      <span>{label}</span>
      <div className="gr-counter-ctrl">
        <button type="button" aria-label={less} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={more} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

export function Invitation({ party, w, locale, onUnlock, guest, opened = false }: { party: Party; w: W; locale: string; onUnlock?: () => void; guest: boolean; opened?: boolean }) {
  const { data, status, edit } = useVotes()
  const reduced = useReducedMotion()
  const [stage, setStage] = React.useState<'cover' | 'open'>(opened ? 'open' : 'cover')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const voteRef = React.useRef<HTMLElement>(null)
  const now = useNow(15000)

  // The guest's own vote, shown at once while the store saves it.
  const [pending, setPending] = React.useState<Vote | null>(null)
  const [cheer, setCheer] = React.useState(0)
  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const stored = React.useMemo(() => votes(data), [data])
  const all = React.useMemo(() => (pending ? [...stored.filter((v) => v.id !== pending.id), pending] : stored), [stored, pending])
  const mine = actorId ? all.find((r) => r.id === actorId) : undefined
  const feed = useLiveFeed(stored, open && !!data, actorId)
  const teamA = all.filter((v) => v.team === 'a').length
  const teamB = all.filter((v) => v.team === 'b').length
  const proof: Proof = { live: open, a: teamA, b: teamB, faces: all.filter((v) => v.team).slice().reverse().slice(0, 4) }
  const parts = dayParts(party.start, locale, party.timeZone)
  const showForm = !mine || editing

  // The reveal: the answer reaches this page only once the parents have pressed "Reveal now".
  const result = reveal(data)
  const [scratched, setScratched] = React.useState(() => readScratched(result.at))
  const [burst, setBurst] = React.useState(0)
  React.useEffect(() => setScratched(readScratched(result.at)), [result.at, result.revealed])
  const onScratched = React.useCallback(() => {
    try { localStorage.setItem(scratchedKey(result.at), '1') } catch { /* private mode: it just asks again next time */ }
    setScratched(true)
    setBurst((n) => n + 1)
  }, [result.at])

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const hours = w.fromTo({ start: time(party.start, locale, tz), end: time(party.end, locale, tz) })
  const revealTime = time(party.revealAt, locale, tz)
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const left = countdown(party.revealAt, now)
  const calTitle = w.calendarTitle({ parents: party.parents })
  const calText = `${party.welcome}\n\n${w.revealAtLine({ time: revealTime })}`
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const label = (t: TeamId | '') => (t ? party.teams[t].label : '')

  const team = (t: TeamId) => all.filter((v) => v.team === t).map((v) => (v.id === actorId ? w.you : v.first))
  const freshNames = all.filter((v) => feed.fresh.includes(v.id) || (cheer > 0 && v.id === actorId)).map((v) => (v.id === actorId ? w.you : v.first))
  const hunches = all.filter((v) => v.team && (v.hunch || v.babyName || v.sign)).slice().reverse()
  const winners = result.answer ? all.filter((v) => v.team === result.answer).map((v) => (v.id === actorId ? w.you : v.first)) : []

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (!form.team) return setError(w.errTeam)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const row = {
      name: form.name.trim(),
      first: firstName(form.name),
      rsvp: form.rsvp as Rsvp,
      people: form.rsvp === 'no' ? 0 : form.people,
      team: form.team as TeamId,
      sign: form.sign,
      hunch: form.hunch.trim(),
      babyName: form.babyName.trim(),
      message: form.message.trim(),
      at: new Date().toISOString(),
    }
    // Optimistic: the vote lands on the rope and the thank-you shows before the store answers.
    setPending({ id, ...row })
    setEditing(false)
    setCheer((n) => n + 1)
    setTimeout(() => toSection(voteRef.current), 50)
    const saved = await edit((draft) => {
      draft.guests[id] = { ...row, sign: (row.sign || null) as never }
    })
    setSaving(false)
    setPending(null)
    if (saved?.status !== 'applied' && saved?.status !== 'unchanged') {
      setEditing(true)
      setError(saved?.reason || w.notSaved)
    }
  }

  const startEdit = () => {
    if (mine) setForm(fromVote(mine))
    setEditing(true)
  }

  const summary: [string, string][] = mine
    ? ([
        [w.sumReply, w.rsvp[mine.rsvp]],
        mine.rsvp !== 'no' ? [w.sumPeople, w.people({ count: mine.people })] : null,
        mine.team ? [w.sumTeam, `${party.teams[mine.team].emoji} ${label(mine.team)}`] : null,
        mine.sign || mine.hunch ? [w.sumHunch, [mine.sign ? w.signs[mine.sign] : '', mine.hunch].filter(Boolean).join(': ')] : null,
        mine.babyName ? [w.sumName, mine.babyName] : null,
        mine.message ? [w.sumMessage, mine.message] : null,
      ].filter(Boolean) as [string, string][])
    : []

  const answerTeam = result.answer ? party.teams[result.answer] : null

  return (
    <div className="gr gr-inv" ref={rootRef} style={teamVars(party)}>
      <style>{ART_CSS + LIVE_CSS + CSS}</style>
      <div className="gr-stage" aria-hidden="true">
        <span className="gr-stage-dots" />
        <QuestionBalloon className="gr-stage-balloon is-left" />
        <QuestionBalloon className="gr-stage-balloon is-right" />
      </div>
      <LiveToasts events={feed.events} party={party} w={w} />
      <div className="gr-card">
        {stage === 'cover' ? (
          <Cover party={party} w={w} reduced={reduced} proof={proof} onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }} />
        ) : (
          <>
            <header className="gr-hero">
              {!reduced && <Confetti colors={['var(--team-a)', 'var(--team-b)', 'var(--gr-sun)']} count={28} />}
              <p className="gr-hero-for">{w.partyFor({ parents: party.parents })}</p>
              <h1 className="gr-headline" data-text={w.headline}>
                <span className="gr-headline-b" aria-hidden="true">{w.headline}</span>
                <span className="gr-headline-a">{w.headline}</span>
              </h1>
              <p className="gr-versus">
                <span className="is-a"><span aria-hidden="true">{party.teams.a.emoji}</span> {party.teams.a.label}</span>
                <span className="gr-versus-or">{w.or}</span>
                <span className="is-b">{party.teams.b.label} <span aria-hidden="true">{party.teams.b.emoji}</span></span>
              </p>
              <p className="gr-lead">{party.welcome}</p>
              <button type="button" className="gr-btn gr-hero-cta" onClick={() => toSection(voteRef.current)}>{mine ? w.seeVote : w.pickTeam}</button>
              <div className="gr-hero-proof"><ProofLine proof={proof} party={party} w={w} /></div>
              <QuestionBalloon className="gr-hero-balloon" />
            </header>

            <section className="gr-count" aria-label={w.untilReveal}>
              {result.revealed ? (
                <p className="gr-count-done">{w.revealDone}</p>
              ) : left.done || left.days === 0 && left.hours === 0 && left.minutes === 0 ? (
                <p className="gr-count-done">{w.revealToday}</p>
              ) : (
                <>
                  <p className="gr-count-title">{w.untilReveal}</p>
                  <div className="gr-count-units">
                    {([['days', left.days], ['hours', left.hours], ['minutes', left.minutes]] as [string, number][]).map(([k, n]) => (
                      <div key={k}>
                        <b>{n}</b>
                        <span>{w[k]({ count: n })}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            <section className="gr-section gr-reveal" aria-labelledby="gr-reveal-title">
              <h2 className="gr-h2" id="gr-reveal-title">{w.cardTitle}</h2>
              {result.revealed && answerTeam && result.answer ? (
                <>
                  <div className={`gr-reveal-stage is-${result.answer}`}>
                    <ScratchCard team={answerTeam} w={w} reduced={reduced} done={scratched} onDone={onScratched} />
                    {burst > 0 && !reduced && <Confetti key={burst} burst colors={[answerTeam.color, answerTeam.color, 'var(--gr-sun)']} count={56} />}
                  </div>
                  {scratched && (
                    <div className={`gr-winners is-${result.answer}`} aria-live="polite">
                      <p className="gr-winners-title">{w.guessedRight({ label: answerTeam.label })}</p>
                      <p>{winners.length ? w.winners({ names: nameList(winners, locale, w.andMore) }) : w.noWinners}</p>
                    </div>
                  )}
                </>
              ) : (
                <LockedCard w={w} date={shortDate(party.revealAt, locale, tz)} time={revealTime} parents={party.parents} />
              )}
            </section>

            <section className="gr-section gr-details">
              <div className="gr-when">
                <div className="gr-date-tile" aria-hidden="true"><small>{parts.month}</small><b>{parts.day}</b></div>
                <div>
                  <h3 className="gr-cap">{when}</h3>
                  <p className="gr-sub">{hours}</p>
                  <p className="gr-reveal-at"><MiniBalloon size={14} /> {w.revealAtLine({ time: revealTime })}</p>
                </div>
              </div>
              <div className="gr-actions">
                <a className="gr-chip-btn" href={calendarFile(party, calTitle, calText)} download="baby-reveal-party.ics"><Glyph name="calendar" />{w.addCalendar}</a>
                <a className="gr-chip-btn" href={googleCalendar(party, calTitle, calText)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
              </div>
              <div className="gr-where">
                <span className="gr-glyph"><Glyph name="pin" /></span>
                <div>
                  <h3>{party.venue}</h3>
                  <p className="gr-sub">{party.address}</p>
                </div>
              </div>
              <div className="gr-actions">
                <a className="gr-chip-btn" href={directions(party)} target="_blank" rel="noreferrer"><Glyph name="pin" />{w.directions}</a>
                <button type="button" className="gr-chip-btn" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}><Glyph name="copy" />{copied ? w.copied : w.copyAddress}</button>
              </div>
              <ul className="gr-notes">
                {party.details.map((d, i) => (
                  <li key={d.id} className={i % 2 ? 'is-b' : 'is-a'}>
                    <span className="gr-glyph"><Glyph name={d.id === 'food' ? 'cake' : d.id === 'kids' ? 'kids' : d.id === 'wear' ? 'shirt' : 'star'} /></span>
                    <div><h3>{d.title}</h3><p>{d.text}</p></div>
                  </li>
                ))}
              </ul>
            </section>

            <section className={`gr-section gr-vote ${showForm ? '' : 'is-done'}`} ref={voteRef} id="gr-vote">
              {showForm ? (
                <>
                  <h2 className="gr-h2">{w.voteTitle}</h2>
                  <p className="gr-section-line">{w.voteLine({ date: rsvpDate })}</p>
                  {status.status === 'opening' && <p className="gr-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="gr-note">{w.readOnly}</p>}
                  <form className="gr-form" onSubmit={(e) => { e.preventDefault(); void send() }} noValidate>
                    <div className="gr-field">
                      <label htmlFor="gr-name">{w.yourName}</label>
                      <input id="gr-name" className="gr-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>
                    <div className="gr-field">
                      <span id="gr-coming">{w.coming}</span>
                      <div className="gr-choice" role="radiogroup" aria-labelledby="gr-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} onClick={() => set('rsvp', r)}>{w.rsvp[r]}</button>
                        ))}
                      </div>
                    </div>
                    {(form.rsvp === 'yes' || form.rsvp === 'maybe') && (
                      <Counter label={w.howMany} value={form.people} onChange={(v) => set('people', v)} less={w.less} more={w.more} />
                    )}
                    <div className="gr-field">
                      <span id="gr-team">{w.yourGuess}</span>
                      <div className="gr-teams" role="radiogroup" aria-labelledby="gr-team">
                        {TEAMS.map((t) => (
                          <button key={t} type="button" role="radio" className={`is-${t}`} aria-checked={form.team === t} onClick={() => set('team', t)}>
                            <span className="gr-team-emoji" aria-hidden="true">{party.teams[t].emoji}</span>
                            <span className="gr-team-name">{w.teamName({ label: party.teams[t].label })}</span>
                          </button>
                        ))}
                      </div>
                      <small>{w.guessNote}</small>
                    </div>
                    <div className="gr-field">
                      <span id="gr-sign">{w.signTitle} <small>({w.optional})</small></span>
                      <div className="gr-signs" role="radiogroup" aria-labelledby="gr-sign">
                        {SIGNS.map((s) => (
                          <button key={s} type="button" role="radio" aria-checked={form.sign === s} onClick={() => set('sign', form.sign === s ? '' : s)}>{w.signs[s]}</button>
                        ))}
                      </div>
                    </div>
                    <div className="gr-field">
                      <label htmlFor="gr-hunch">{w.hunch} <small>({w.optional})</small></label>
                      <input id="gr-hunch" className="gr-input gr-hand" value={form.hunch} onChange={(e) => set('hunch', e.target.value)} placeholder={w.hunchPlaceholder} maxLength={140} />
                    </div>
                    {form.team && (
                      <div className="gr-field">
                        <label htmlFor="gr-babyname">{w.babyName({ label: label(form.team) })} <small>({w.optional})</small></label>
                        <input id="gr-babyname" className="gr-input" value={form.babyName} onChange={(e) => set('babyName', e.target.value)} placeholder={w.babyNamePlaceholder} maxLength={40} />
                      </div>
                    )}
                    <div className="gr-field">
                      <label htmlFor="gr-message">{w.message({ parents: party.parents })} <small>({w.optional})</small></label>
                      <textarea id="gr-message" className="gr-input" rows={3} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={w.messagePlaceholder} />
                      <small>{w.messageNote}</small>
                    </div>
                    {error && <p className="gr-error" role="alert">{error}</p>}
                    <div className="gr-send-row gr-sticky">
                      <button type="submit" className={`gr-btn gr-send ${form.team ? `is-${form.team}` : ''}`} disabled={saving}>{saving ? w.saving : form.rsvp === 'no' ? w.sendNo : w.send}</button>
                      {mine && <button type="button" className="gr-link" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                    </div>
                  </form>
                </>
              ) : mine ? (
                <div className={`gr-thanks ${mine.team ? `is-${mine.team}` : ''}`}>
                  {cheer > 0 && !reduced && <Confetti key={cheer} burst colors={[mine.team ? `var(--team-${mine.team})` : 'var(--gr-sun)', 'var(--gr-sun)', 'var(--gr-ink)']} count={40} />}
                  <div className={`gr-ticket ${cheer > 0 ? 'is-stamped' : ''}`} aria-hidden="true">
                    <span>{mine.team ? party.teams[mine.team].emoji : '?'}</span>
                  </div>
                  {mine.team && <p className="gr-stamp" aria-hidden="true">{w.stamp({ label: label(mine.team) })}</p>}
                  <h2 className="gr-h2">{(mine.rsvp === 'yes' ? w.thanksYes : mine.rsvp === 'maybe' ? w.thanksMaybe : w.thanksNo)({ name: mine.first })}</h2>
                  <p className="gr-section-line">{(mine.rsvp === 'no' ? w.thanksNoLine : w.thanksLine)({ label: label(mine.team), date: shortDate(party.revealAt, locale, tz) })}</p>
                  <dl className="gr-summary">
                    {summary.map(([k, v]) => (
                      <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                  <button type="button" className="gr-btn ghost" onClick={startEdit}>{w.change}</button>
                  {guest && <div className="gr-made-slot"><MadeWith w={w} /></div>}
                </div>
              ) : null}
            </section>

            <section className="gr-section gr-split">
              <div className="gr-h2-row"><h2 className="gr-h2">{w.splitTitle}</h2>{open && <LiveDot label={w.live} />}</div>
              <p className="gr-section-line">{w.splitLine}</p>
              <TugOfWar
                fresh={freshNames}
                a={team('a')}
                b={team('b')}
                labels={[party.teams.a.label, party.teams.b.label]}
                emoji={[party.teams.a.emoji, party.teams.b.emoji]}
                you={mine ? w.you : undefined}
                empty={w.splitEmpty}
                votes={(n) => w.votes({ count: n })}
              />
            </section>

            {hunches.length > 0 && (
              <section className="gr-section gr-hunches">
                <h2 className="gr-h2">{w.hunchesTitle}</h2>
                <p className="gr-section-line">{w.hunchesLine}</p>
                <ul className="gr-hunch-list">
                  {hunches.map((v, i) => (
                    <li key={v.id} className={`is-${v.team}`} style={{ '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties}>
                      <span className="gr-hunch-who">{v.team ? party.teams[v.team].emoji : ''} {v.id === actorId ? w.you : v.first}</span>
                      {v.sign && <span className="gr-hunch-sign">{w.signs[v.sign]}</span>}
                      {v.hunch && <p className="gr-hand">{v.hunch}</p>}
                      {v.babyName && <span className="gr-hunch-name">{w.nameIdea({ name: v.babyName })}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <footer className="gr-foot">
              <p className="gr-signed">{w.signed({ parents: party.parents })}</p>
              <a className="gr-link" href={whatsapp(w.questionText, party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>
              {guest && showForm && <MadeWith w={w} />}
              {onUnlock && <button type="button" className="gr-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
          </>
        )}
      </div>
    </div>
  )
}

const CSS = `
.gr-inv { --gr-screen: min(800px, calc(100vh - 40px)); position: relative; display: grid; justify-items: center; padding: clamp(0px, 4vh, 32px) 12px 48px; color: var(--gr-ink); font-family: var(--gr-text); font-size: 17px; line-height: 1.5; background-color: var(--gr-stock-deep); background-image: var(--gr-grain); overflow-x: clip; }
.gr-inv * { box-sizing: border-box; }
.gr-inv button, .gr-inv a, .gr-inv input, .gr-inv textarea { font-family: var(--gr-text); }
.gr-inv :focus-visible { outline: 3px solid var(--gr-ink); outline-offset: 3px; }
.gr-card { position: relative; z-index: 1; width: min(460px, 100%); min-height: var(--gr-screen); overflow: hidden; border-radius: 6px; background-color: var(--gr-stock); background-image: var(--gr-grain); box-shadow: 0 0 0 2px var(--gr-ink), 10px 10px 0 var(--team-b), -10px -10px 0 var(--team-a); }

/* Desktop: a printed poster wall behind the card */
.gr-stage { display: none; }
@media (min-width: 820px) {
  .gr-stage { display: block; position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
  .gr-stage-dots { position: absolute; inset: -10%; background-image: radial-gradient(circle, color-mix(in oklab, var(--team-a) 55%, transparent) 2.2px, transparent 2.6px), radial-gradient(circle, color-mix(in oklab, var(--team-b) 45%, transparent) 2.2px, transparent 2.6px); background-size: 22px 22px, 22px 22px; background-position: 0 0, 11px 11px; mask-image: radial-gradient(70% 70% at 50% 50%, transparent 32%, #000 70%); -webkit-mask-image: radial-gradient(70% 70% at 50% 50%, transparent 32%, #000 70%); }
  .gr-stage-balloon { position: absolute; width: 210px; height: auto; }
  .gr-stage-balloon.is-left { left: max(3vw, calc(50% - 540px)); top: 14vh; transform: rotate(-12deg); }
  .gr-stage-balloon.is-right { right: max(3vw, calc(50% - 520px)); top: 42vh; width: 160px; transform: rotate(10deg); }
  .gr-inv { padding-top: 40px; }
}
@media (max-width: 480px) { .gr-inv { --gr-screen: 100svh; padding: 0 0 40px; } .gr-card { border-radius: 0; box-shadow: none; } }

/* Cover: pop the balloon */
.gr-cover { position: relative; min-height: var(--gr-screen); display: grid; grid-template-rows: auto 1fr auto; justify-items: center; gap: 8px; padding: 46px 20px 28px; text-align: center; overflow: hidden; isolation: isolate; background-image: radial-gradient(circle, color-mix(in oklab, var(--gr-ink) 14%, transparent) 1.3px, transparent 1.7px); background-size: 12px 12px; }
.gr-cover-blob { position: absolute; z-index: -1; width: 70%; aspect-ratio: 1; border-radius: 46% 54% 60% 40% / 52% 40% 60% 48%; mix-blend-mode: multiply; opacity: .9; }
.gr-cover-blob.is-a { left: -26%; bottom: 6%; background: var(--gr-a-wash); }
.gr-cover-blob.is-b { right: -24%; top: 16%; background: var(--gr-b-wash); }
.gr-cover-top { display: grid; justify-items: center; gap: 4px; }
.gr-cover-secret { margin: 0; padding: 6px 14px; border-radius: 999px; background: var(--gr-ink); color: var(--gr-stock); font: 700 15px/1.3 var(--gr-text); transform: rotate(-2deg); }
.gr-cover-title { display: grid; margin: 10px 0 0; font-family: var(--gr-display); font-weight: 400; font-size: clamp(58px, 18vw, 86px); line-height: .88; letter-spacing: -.01em; text-wrap: balance; }
.gr-cover-title > span, .gr-headline > span { grid-area: 1 / 1; mix-blend-mode: multiply; }
.gr-pop { position: relative; align-self: center; display: grid; place-items: center; border: 0; padding: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.gr-pop .gr-balloon { position: relative; width: min(230px, 56vw); height: auto; transform-origin: 50% 40%; animation: gr-bob 4s ease-in-out infinite; }
.gr-pop-ring { position: absolute; top: 4%; width: 78%; aspect-ratio: 1; border-radius: 50%; border: 3px dashed var(--gr-ink); opacity: .5; animation: gr-ring 2.4s ease-out infinite; }
@keyframes gr-ring { 0% { transform: scale(.92); opacity: .55 } 100% { transform: scale(1.22); opacity: 0 } }
.gr-cover.is-popped .gr-pop-ring { display: none; }
.gr-cover.is-popped .gr-pop .gr-balloon { animation: gr-burst-balloon .32s cubic-bezier(.5, 0, .9, .4) forwards; }
.gr-pop-word { position: absolute; left: 50%; top: 36%; transform: translate(-50%, -50%) rotate(-8deg); font-family: var(--gr-display); font-size: 72px; color: var(--gr-ink); animation: gr-pop-word .7s var(--gr-ease) .2s both; }
.gr-cover-foot { display: grid; justify-items: center; gap: 14px; width: 100%; }
.gr-cover-hint { margin: 0; padding: 10px 20px; border: 3px solid var(--gr-ink); border-radius: 999px; background: var(--gr-sun); color: var(--gr-ink); font-size: 16px; font-weight: 700; box-shadow: 3px 3px 0 var(--gr-ink); }
.gr-cover.is-popped .gr-cover-hint, .gr-cover.is-popped .gr-skip, .gr-cover.is-popped .gr-proof { opacity: 0; transition: opacity .2s; }
.gr-skip { position: absolute; top: 10px; right: 10px; min-height: 40px; padding: 4px 10px; border: 0; background: none; color: var(--gr-ink); font-size: 14px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
@keyframes gr-bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-12px) rotate(2deg); } }
@keyframes gr-burst-balloon { 0% { transform: scale(1); } 60% { transform: scale(1.18, 1.1); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
@keyframes gr-pop-word { from { transform: translate(-50%, -50%) rotate(-8deg) scale(.3); opacity: 0; } to { transform: translate(-50%, -50%) rotate(-8deg) scale(1); opacity: 1; } }

/* The live split */
.gr-proof { display: grid; gap: 8px; width: min(320px, 100%); }
.gr-proof-bar { display: flex; height: 34px; border-radius: 999px; overflow: hidden; box-shadow: 0 0 0 3px var(--gr-ink); }
.gr-proof-bar span { display: flex; align-items: center; gap: 6px; padding: 0 12px; color: var(--gr-white); font: 400 18px var(--gr-display); transition: flex-grow .9s var(--gr-ease); flex-basis: 0; }
.gr-proof-bar span.is-a { background: var(--team-a); }
.gr-proof-bar span.is-b { justify-content: flex-end; background: var(--team-b); }
.gr-proof-bar i { font-style: normal; font-size: 16px; }
.gr-proof-line { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 10px; margin: 0; font-size: 14px; font-weight: 700; }

/* Hero */
.gr-hero { position: relative; overflow: hidden; padding: 36px 24px 30px; border-bottom: 3px solid var(--gr-ink); }
.gr-hero-for { position: relative; z-index: 1; margin: 0; font-size: 15px; font-weight: 700; color: var(--gr-soft); }
.gr-headline { position: relative; z-index: 1; display: grid; margin: 10px 0 0; font-family: var(--gr-display); font-weight: 400; font-size: clamp(56px, 17vw, 82px); line-height: .9; letter-spacing: -.01em; }
.gr-headline-a { color: var(--team-a); }
.gr-headline-b { color: var(--team-b); transform: translate(4px, 3px); }
.gr-versus { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 18px 0 0; font-family: var(--gr-display); font-size: 24px; line-height: 1; }
.gr-versus .is-a { padding: 8px 14px; border-radius: 999px; background: var(--team-a); color: var(--gr-stock); }
.gr-versus .is-b { padding: 8px 14px; border-radius: 999px; background: var(--team-b); color: var(--gr-stock); }
.gr-versus-or { font-family: var(--gr-hand); font-size: 26px; color: var(--gr-soft); }
.gr-lead { position: relative; z-index: 1; margin: 18px 0 0; max-width: min(30ch, calc(100% - 64px)); font-size: 17px; }
.gr-hero-cta { position: relative; z-index: 1; min-height: 52px; margin-top: 20px; font-size: 17px; }
.gr-hero-proof { position: relative; z-index: 1; margin-top: 18px; display: grid; justify-items: start; }
.gr-hero-proof .gr-proof-line { justify-content: flex-start; }
.gr-hero-balloon { position: absolute; right: -30px; top: 150px; width: 112px; height: auto; opacity: .9; transform: rotate(12deg); }

/* Countdown */
.gr-count { padding: 18px 24px 20px; background: var(--gr-ink); color: var(--gr-stock); text-align: center; }
.gr-count-title { margin: 0; font-size: 14px; font-weight: 700; color: var(--gr-sun); }
.gr-count-units { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.gr-count-units div { display: grid; }
.gr-count-units b { font-family: var(--gr-display); font-weight: 400; font-size: 44px; line-height: 1; }
.gr-count-units span { font-size: 14px; opacity: .8; }
.gr-count-done { margin: 0; font-family: var(--gr-display); font-size: 26px; color: var(--gr-sun); }

/* Sections */
.gr-section { position: relative; padding: 28px 24px; border-bottom: 2px dashed color-mix(in oklab, var(--gr-ink) 30%, transparent); }
.gr-h2 { margin: 0; font-family: var(--gr-display); font-weight: 400; font-size: 30px; line-height: 1.05; }
.gr-section-line { margin: 6px 0 0; color: var(--gr-soft); font-size: 16px; }
.gr-note { margin: 12px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--gr-stock-deep); font-size: 15px; }

/* Scratch card */
.gr-reveal-stage { position: relative; margin-top: 14px; }
.gr-scratch { position: relative; display: grid; margin-top: 14px; }
.gr-reveal-stage .gr-scratch { margin-top: 0; }
.gr-scratch-answer, .gr-scratch-foil, .gr-locked { grid-area: 1 / 1; width: 100%; height: 220px; border-radius: 14px; }
.gr-scratch-answer { display: grid; place-content: center; justify-items: center; gap: 2px; background: var(--gr-a-wash); box-shadow: inset 0 0 0 3px var(--gr-ink); text-align: center; }
.is-b .gr-scratch-answer { background: var(--gr-b-wash); }
.gr-scratch-its { font-family: var(--gr-hand); font-size: 22px; color: var(--gr-soft); }
.gr-scratch-emoji { font-size: 52px; line-height: 1.1; }
.gr-scratch-label { font-family: var(--gr-display); font-weight: 400; font-size: 48px; line-height: 1; }
.is-a .gr-scratch-label { color: var(--gr-a-ink); }
.is-b .gr-scratch-label { color: var(--gr-b-ink); }
.gr-scratch.is-done .gr-scratch-answer { animation: gr-stamp .6s var(--gr-ease); }
.gr-scratch-foil { display: block; touch-action: none; cursor: grab; box-shadow: inset 0 0 0 3px var(--gr-ink); }
.gr-scratch-auto { justify-self: center; margin-top: 12px; }
.gr-locked { display: grid; place-content: center; justify-items: center; gap: 4px; padding: 18px; text-align: center; background: repeating-linear-gradient(-45deg, var(--gr-stock-deep) 0 12px, var(--gr-stock) 12px 24px); box-shadow: inset 0 0 0 3px var(--gr-ink); }
.gr-locked strong { font-family: var(--gr-display); font-weight: 400; font-size: 34px; line-height: 1; }
.gr-locked span { font-weight: 700; }
.gr-locked small { max-width: 28ch; color: var(--gr-soft); font-size: 14px; }
.gr-winners { margin-top: 16px; padding: 16px 18px; border-radius: 14px; color: var(--gr-stock); }
.gr-winners.is-a { background: var(--gr-a-ink); }
.gr-winners.is-b { background: var(--gr-b-ink); }
.gr-winners p { margin: 0; }
.gr-winners-title { font-family: var(--gr-display); font-size: 26px; line-height: 1.1; margin-bottom: 4px !important; }
@keyframes gr-stamp { from { transform: scale(1.08) rotate(-2deg); } to { transform: none; } }

/* Details: scannable in five seconds */
.gr-details { display: grid; gap: 14px; }
.gr-when { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: center; }
.gr-date-tile { display: grid; justify-items: center; width: 80px; padding: 4px 0 6px; border-radius: 10px; background: var(--gr-white); box-shadow: 0 0 0 3px var(--gr-ink), 4px 4px 0 var(--team-a); transform: rotate(-3deg); }
.gr-date-tile small { width: 100%; padding-bottom: 2px; border-bottom: 2px solid var(--gr-ink); text-align: center; font-weight: 700; font-size: 13px; text-transform: capitalize; }
.gr-date-tile b { font: 400 46px/1.05 var(--gr-display); }
.gr-when h3, .gr-where h3 { margin: 0; font-size: 20px; line-height: 1.2; font-weight: 700; }
.gr-when p, .gr-where p { margin: 2px 0 0; }
.gr-cap::first-letter { text-transform: uppercase; }
.gr-sub { color: var(--gr-soft); font-size: 16px; }
.gr-reveal-at { display: inline-flex; align-items: center; gap: 6px; margin-top: 6px !important; padding: 3px 10px; border-radius: 999px; background: var(--gr-sun); font-size: 14px; font-weight: 700; }
.gr-where { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; margin-top: 10px; }
.gr-glyph { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--gr-white); box-shadow: 0 0 0 2px var(--gr-ink); color: var(--gr-ink); }
.gr-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.gr-chip-btn { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 16px; border: 2px solid var(--gr-ink); border-radius: 999px; background: var(--gr-white); color: var(--gr-ink); font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; }
.gr-chip-btn:hover { background: var(--gr-sun); }
.gr-notes { display: grid; gap: 10px; margin: 10px 0 0; padding: 0; list-style: none; }
.gr-notes li { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: start; padding: 12px 14px; border-radius: 10px; }
.gr-notes li.is-a { background: var(--gr-a-wash); }
.gr-notes li.is-b { background: var(--gr-b-wash); }
.gr-notes h3 { margin: 0; font-size: 17px; font-weight: 700; }
.gr-notes p { margin: 2px 0 0; font-size: 16px; color: var(--gr-soft); }
.gr-link { padding: 0; border: 0; background: none; color: var(--gr-ink); font-size: 15px; font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-decoration-color: var(--team-a); text-underline-offset: 4px; cursor: pointer; }
.gr-h2-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }

/* Form */
.gr-form { display: grid; gap: 18px; margin-top: 18px; }
.gr-field { display: grid; gap: 6px; }
.gr-field > label, .gr-field > span, .gr-counter > span { font-weight: 700; font-size: 16px; }
.gr-field small { font-weight: 400; color: var(--gr-soft); font-size: 14px; }
.gr-input { width: 100%; padding: 12px 14px; border: 2px solid var(--gr-ink); border-radius: 10px; background: var(--gr-white); color: var(--gr-ink); font-size: 17px; }
.gr-input::placeholder { color: color-mix(in oklab, var(--gr-soft) 70%, transparent); }
textarea.gr-input { resize: vertical; }
.gr-hand { font-family: var(--gr-hand) !important; font-size: 20px; }
.gr-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.gr-choice button, .gr-signs button { min-height: 48px; padding: 10px 8px; border: 2px solid var(--gr-ink); border-radius: 10px; background: transparent; color: var(--gr-ink); font-size: 15px; font-weight: 700; cursor: pointer; }
.gr-choice button[aria-checked='true'], .gr-signs button[aria-checked='true'] { background: var(--gr-ink); color: var(--gr-stock); }
.gr-signs { display: flex; flex-wrap: wrap; gap: 6px; }
.gr-signs button { min-height: 40px; padding: 7px 12px; border-radius: 999px; font-weight: 500; }
.gr-teams { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.gr-teams button { position: relative; display: grid; justify-items: center; gap: 4px; padding: 16px 8px 14px; border: 3px solid var(--gr-ink); border-radius: 14px; background: var(--gr-stock); color: var(--gr-ink); cursor: pointer; transition: transform .2s var(--gr-ease); }
.gr-teams button.is-a { background: var(--gr-a-wash); }
.gr-teams button.is-b { background: var(--gr-b-wash); }
.gr-teams button[aria-checked='true'] { transform: rotate(-2deg) translateY(-2px); color: var(--gr-stock); }
.gr-teams button.is-a[aria-checked='true'] { background: var(--team-a); box-shadow: 5px 5px 0 var(--gr-ink); }
.gr-teams button.is-b[aria-checked='true'] { background: var(--team-b); box-shadow: 5px 5px 0 var(--gr-ink); transform: rotate(2deg) translateY(-2px); }
.gr-team-emoji { font-size: 38px; line-height: 1; }
.gr-team-name { font-family: var(--gr-display); font-size: 20px; line-height: 1.1; }
.gr-counter { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.gr-counter-ctrl { display: inline-flex; align-items: center; gap: 10px; }
.gr-counter-ctrl button { width: 40px; height: 40px; border: 2px solid var(--gr-ink); border-radius: 50%; background: transparent; color: var(--gr-ink); font-size: 22px; line-height: 1; cursor: pointer; }
.gr-counter-ctrl button:disabled { opacity: .3; cursor: default; }
.gr-counter-ctrl output { min-width: 2ch; text-align: center; font-family: var(--gr-display); font-size: 26px; }
.gr-error { margin: 0; padding: 10px 12px; border-radius: 8px; background: color-mix(in oklab, var(--team-a) 20%, var(--gr-stock)); font-weight: 700; }
.gr-sticky { position: sticky; bottom: 0; z-index: 5; margin: 0 -24px; padding: 14px 24px 16px; background: linear-gradient(180deg, transparent, var(--gr-stock) 30%); }
.gr-send-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
.gr-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 12px 22px; border: 3px solid var(--gr-ink); border-radius: 999px; background: var(--gr-ink); color: var(--gr-stock); font-size: 16px; font-weight: 700; text-decoration: none; cursor: pointer; box-shadow: 4px 4px 0 var(--gr-sun); }
.gr-btn:disabled { opacity: .6; cursor: default; }
.gr-btn.ghost { background: transparent; color: var(--gr-ink); box-shadow: none; }
.gr-send { min-width: 60%; font-size: 18px; }
.gr-send.is-a { box-shadow: 4px 4px 0 var(--team-a); }
.gr-send.is-b { box-shadow: 4px 4px 0 var(--team-b); }

/* Thanks */
.gr-thanks { position: relative; display: grid; justify-items: start; gap: 6px; }
.gr-ticket.is-stamped { animation: gr-stamp-in .6s var(--gr-ease); }
@keyframes gr-stamp-in { from { transform: rotate(-30deg) scale(1.8) } to { transform: rotate(-8deg) scale(1) } }
.gr-stamp { margin: 0 0 4px; padding: 2px 12px; border: 3px solid var(--gr-ink); border-radius: 6px; font: 400 18px/1.3 var(--gr-display); transform: rotate(-3deg); animation: gr-stamp-in .6s .2s var(--gr-ease) backwards; }
.gr-thanks.is-a .gr-stamp { color: var(--gr-a-ink); border-color: var(--gr-a-ink); }
.gr-thanks.is-b .gr-stamp { color: var(--gr-b-ink); border-color: var(--gr-b-ink); }
.gr-made-slot { width: 100%; margin-top: 28px; }
.gr-ticket { display: grid; place-items: center; width: 74px; height: 74px; margin-bottom: 6px; border-radius: 50%; background: var(--gr-sun); box-shadow: 0 0 0 3px var(--gr-ink); font-size: 38px; transform: rotate(-8deg); }
.gr-thanks.is-a .gr-ticket { background: var(--team-a); }
.gr-thanks.is-b .gr-ticket { background: var(--team-b); }
.gr-summary { display: grid; gap: 6px; width: 100%; margin: 10px 0 12px; }
.gr-summary div { display: grid; grid-template-columns: 7.5em 1fr; gap: 10px; padding-top: 6px; border-top: 1px solid color-mix(in oklab, var(--gr-ink) 18%, transparent); }
.gr-summary dt { color: var(--gr-soft); font-size: 15px; }
.gr-summary dd { margin: 0; font-weight: 500; }

/* Hunches */
.gr-hunch-list { display: grid; gap: 12px; margin: 16px 0 0; padding: 0; list-style: none; }
.gr-hunch-list li { display: grid; gap: 4px; padding: 12px 14px; border-radius: 4px; transform: rotate(var(--tilt)); background: var(--gr-stock-deep); }
.gr-hunch-list li.is-a { background: var(--gr-a-wash); box-shadow: inset 4px 0 0 var(--team-a); }
.gr-hunch-list li.is-b { background: var(--gr-b-wash); box-shadow: inset 4px 0 0 var(--team-b); }
.gr-hunch-who { font-weight: 700; }
.gr-hunch-sign { font-size: 14px; color: var(--gr-soft); }
.gr-hunch-list p { margin: 0; font-size: 21px; line-height: 1.2; }
.gr-hunch-name { font-size: 14px; font-weight: 700; }

/* Footer */
.gr-foot { display: grid; justify-items: center; gap: 16px; padding: 34px 24px 44px; text-align: center; }
.gr-signed { margin: 0; font-family: var(--gr-hand); font-size: 26px; }
.gr-unlock { min-height: 40px; padding: 4px 8px; border: 0; background: none; color: var(--gr-soft); font-size: 13px; text-decoration: underline; cursor: pointer; }

@media (prefers-reduced-motion: reduce) {
  .gr-pop .gr-balloon, .gr-cover.is-popped .gr-pop .gr-balloon, .gr-pop-word, .gr-scratch.is-done .gr-scratch-answer, .gr-pop-ring, .gr-ticket.is-stamped, .gr-stamp { animation: none; }
  .gr-proof-bar span { transition: none; }
  .gr-teams button { transition: none; }
}
`
