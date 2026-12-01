import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import {
  AVATAR_CSS, Emblem, formatDay, formatShort, formatTime, HeroAvatar, PALETTE, POWERS, PowerIcon, STORE, useCountdown,
  type Coming, type Hero, type Party,
} from './art'

/*
 * Mission control, the hosts' view of the invitation: every reply in the `superhero-birthday-team`
 * store (the Space's people, and link visitors holding the `editor` role, read every row), counts,
 * people and food totals for the caterer, the hero roster, the wall of messages, countdowns and
 * the share panel.
 */

type W = Record<string, any>
type Row = Hero & { id: string }
type Filter = 'all' | Coming

function useCopy() {
  const [copied, setCopied] = React.useState('')
  const timer = React.useRef<ReturnType<typeof setTimeout>>()
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
    } catch {
      setCopied('error')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(''), 2200)
  }
  return { copied, copy }
}

function Clock({ iso, label, w, tone }: { iso: string; label: string; w: W; tone: 'party' | 'rsvp' }) {
  const c = useCountdown(iso)
  return (
    <div className={`mc-clock mc-clock-${tone}`}>
      <span className="mc-clock-label">{label}</span>
      {c.done ? <strong className="mc-clock-done">{tone === 'party' ? w.partyNow : w.rsvpClosed}</strong> : (
        <div className="mc-clock-digits">
          <span><strong>{c.days}</strong>{w.d}</span>
          <span><strong>{c.hours}</strong>{w.h}</span>
          <span><strong>{c.minutes}</strong>{w.m}</span>
        </div>
      )}
    </div>
  )
}

export function MissionControl({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = useStore(STORE) as { team?: Record<string, Hero> } | undefined
  const status = (useStoreStatus(STORE) ?? {}) as { status?: string; reason?: string }
  const [filter, setFilter] = React.useState<Filter>('all')
  const [link, setLink] = React.useState('')
  const copy = useCopy()

  const rows: Row[] = React.useMemo(
    () => Object.entries(data?.team ?? {}).map(([id, h]) => ({ id, ...h })).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')),
    [data],
  )
  const by = (c: Coming) => rows.filter((r) => r.coming === c)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const noReply = Math.max(0, party.invited - rows.length)
  const sum = (list: Row[], key: 'adults' | 'kids' | 'veg' | 'glutenFree') => list.reduce((n, r) => n + (r[key] ?? 0), 0)
  const kids = sum(yes, 'kids')
  const adults = sum(yes, 'adults')
  const maybePeople = sum(maybe, 'kids') + sum(maybe, 'adults')
  const veg = sum(yes, 'veg')
  const gf = sum(yes, 'glutenFree')
  const plain = Math.max(0, kids + adults - veg - gf)
  const allergies = yes.concat(maybe).filter((r) => (r.allergy ?? '').trim())
  const messages = rows.filter((r) => (r.message ?? '').trim())
  const powerCounts = POWERS.map((p) => ({ p, n: rows.filter((r) => r.coming !== 'no' && r.power === p).length })).sort((a, b) => b.n - a.n)
  const topPower = powerCounts[0]?.n ? powerCounts[0].p : null
  const shown = filter === 'all' ? rows : by(filter)

  const day = formatDay(party.start, locale, party.timeZone)
  const time = formatTime(party.start, locale, party.timeZone)
  const deadline = formatShort(party.rsvpBy, locale, party.timeZone)
  const message = w.whatsappText({ hero: party.heroTitle, name: party.kid, age: party.age, day, time, venue: party.venue.name, deadline, link: link.trim() || w.linkPlaceholder })
  const replied = (iso?: string | null) => (iso ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(iso)) : '')

  const segments: [string, number, string][] = [
    [w.coming.yes, yes.length, 'yes'], [w.coming.maybe, maybe.length, 'maybe'], [w.coming.no, no.length, 'no'], [w.noReply, noReply, 'none'],
  ]
  const total = Math.max(1, segments.reduce((n, s) => n + s[1], 0))

  return (
    <div className="sh-root mc">
      <style>{PALETTE + AVATAR_CSS + CSS}</style>

      <header className="mc-head sh-halftone-light">
        <Emblem size={64} className="mc-emblem" />
        <div className="mc-head-text">
          <span className="mc-kicker">{w.kicker}</span>
          <h1 className="sh-comic-type">{w.title}</h1>
          <p>{w.subtitle({ hero: party.heroTitle, day, time, venue: party.venue.name })}</p>
        </div>
        <div className="mc-clocks">
          <Clock iso={party.start} label={w.toParty} w={w} tone="party" />
          <Clock iso={party.rsvpBy} label={w.toDeadline({ date: deadline })} w={w} tone="rsvp" />
        </div>
      </header>

      {status.status && status.status !== 'open' && <p className="mc-banner">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="mc-tiles" aria-label={w.repliesTitle}>
        {segments.map(([label, n, key]) => (
          <div key={key} className={`mc-tile mc-tile-${key}`}>
            <strong>{n}</strong>
            <span>{label}</span>
            <small>{key === 'none' ? w.ofInvited({ count: party.invited }) : w.families({ count: n })}</small>
          </div>
        ))}
        <div className="mc-bar" role="img" aria-label={segments.map(([l, n]) => `${l}: ${n}`).join(', ')}>
          {segments.map(([, n, key]) => n > 0 && <span key={key} className={`mc-seg mc-seg-${key}`} style={{ flexGrow: n / total }} />)}
        </div>
      </section>

      <div className="mc-grid">
        <section className="mc-card">
          <h2>{w.peopleTitle}</h2>
          <div className="mc-people">
            <div><strong>{kids}</strong><span>{w.kids}</span></div>
            <div><strong>{adults}</strong><span>{w.adults}</span></div>
            <div className="mc-people-total"><strong>{kids + adults}</strong><span>{w.totalPeople}</span></div>
          </div>
          {maybePeople > 0 && <p className="mc-muted">{w.maybePeople({ count: maybePeople })}</p>}
        </section>

        <section className="mc-card">
          <h2>{w.foodTitle}</h2>
          <p className="mc-muted">{w.foodLine}</p>
          <ul className="mc-food">
            <li><span>{w.noNeeds}</span><strong>{plain}</strong></li>
            <li><span>{w.vegetarian}</span><strong>{veg}</strong></li>
            <li><span>{w.glutenFree}</span><strong>{gf}</strong></li>
          </ul>
          {allergies.length > 0 && (
            <div className="mc-allergies">
              <span className="mc-allergy-title">{w.allergies}</span>
              {allergies.map((r) => <p key={r.id}><strong>{r.name}:</strong> {r.allergy}</p>)}
            </div>
          )}
        </section>

        <section className="mc-card">
          <h2>{w.powersTitle}</h2>
          {topPower && <p className="mc-muted">{w.topPower({ power: w.powers[topPower] })}</p>}
          <ul className="mc-powers">
            {powerCounts.map(({ p, n }) => (
              <li key={p}>
                <span className="mc-power-name"><PowerIcon power={p} size={18} />{w.powers[p]}</span>
                <span className="mc-power-bar"><span style={{ width: `${(n / Math.max(1, powerCounts[0].n)) * 100}%` }} /></span>
                <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mc-card mc-roster">
        <div className="mc-roster-head">
          <h2>{w.rosterTitle}</h2>
          <div className="mc-filters" role="group" aria-label={w.filter}>
            {(['all', 'yes', 'maybe', 'no'] as Filter[]).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? w.all({ count: rows.length }) : `${w.coming[f]} · ${by(f).length}`}
              </button>
            ))}
          </div>
        </div>
        {rows.length === 0 && status.status === 'open' && <p className="mc-muted">{w.noRepliesYet}</p>}
        <ul className="mc-list">
          {shown.map((r) => (
            <li key={r.id}>
              <HeroAvatar hero={r} size={46} />
              <div className="mc-who">
                <strong>{r.name || '?'}</strong>
                <span>{r.heroName}{r.power ? ` · ${w.powers[r.power]}` : ''}</span>
              </div>
              <span className={`mc-pill mc-pill-${r.coming ?? 'none'}`}>{r.coming ? w.coming[r.coming] : w.noReply}</span>
              <div className="mc-detail">
                {r.coming !== 'no' && <span>{w.partySize({ adults: w.adultsN({ count: r.adults ?? 0 }), kids: w.kidsN({ count: r.kids ?? 0 }) })}</span>}
                {r.coming !== 'no' && (r.veg || r.glutenFree) ? <span>{[r.veg ? `${w.vegetarian} ${r.veg}` : '', r.glutenFree ? `${w.glutenFree} ${r.glutenFree}` : ''].filter(Boolean).join(' · ')}</span> : null}
                {r.allergy ? <span className="mc-warn">{r.allergy}</span> : null}
                {r.message ? <span className="mc-msg">“{r.message}”</span> : null}
              </div>
              <span className="mc-when">{replied(r.at)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mc-card">
        <h2>{w.wallTitle({ name: party.kid })}</h2>
        <p className="mc-muted">{w.wallLine}</p>
        <div className="mc-wall">
          {messages.map((r, i) => (
            <figure key={r.id} className="mc-note" style={{ '--tilt': `${((i * 7) % 5) - 2}deg` } as React.CSSProperties}>
              <blockquote>{r.message}</blockquote>
              <figcaption><HeroAvatar hero={r} size={30} /><span><strong>{r.heroName}</strong> {r.first}</span></figcaption>
            </figure>
          ))}
        </div>
        {messages.length === 0 && <p className="mc-muted">{w.noMessages}</p>}
      </section>

      <section className="mc-card mc-share">
        <h2>{w.shareTitle}</h2>
        <div className="mc-share-grid">
          <div>
            <ol className="mc-steps">
              {(w.shareSteps as string[]).map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            <label className="mc-field">
              <span>{w.pasteLink}</span>
              <input className="mc-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder={w.linkInputPlaceholder} inputMode="url" />
            </label>
            <div className="mc-private">
              <strong>{w.privacyTitle}</strong>
              <ul>{(w.privacy as string[]).map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          </div>
          <div>
            <span className="mc-field-label">{w.whatsappTitle}</span>
            <pre className="mc-message">{message}</pre>
            <div className="mc-actions">
              <button type="button" className="sh-btn mc-copy" onClick={() => copy.copy('msg', message)}>
                {copy.copied === 'msg' ? w.copied : copy.copied === 'error' ? w.copyFailed : w.copyMessage}
              </button>
              <a className="mc-wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link.trim() && <p className="mc-muted">{w.linkMissing}</p>}
          </div>
        </div>
      </section>

      <section className="mc-card mc-change">
        <h2>{w.changeTitle}</h2>
        <p className="mc-muted">{w.changeLine}</p>
        <ul>{(w.changePrompts as string[]).map((p, i) => <li key={i}>{p}</li>)}</ul>
      </section>
    </div>
  )
}

const CSS = `
.mc { max-width: 1180px; margin: 0 auto; padding: 8px 0 48px; }
.mc *, .mc *::before, .mc *::after { box-sizing: border-box; }
.mc h2 { margin: 0 0 6px; font-size: 19px; font-weight: 700; }
.mc-muted { margin: 0 0 10px; color: hsl(var(--muted-foreground)); font-size: 14px; line-height: 1.4; }
.mc-head { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; padding: 18px; border-radius: 20px; background-color: var(--inv-night-2); color: var(--inv-light); border: 4px solid var(--inv-ink); box-shadow: 5px 5px 0 var(--inv-ink); }
.mc-kicker { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; opacity: .8; }
.mc-head h1 { margin: 2px 0 4px; font-size: clamp(28px, 7vw, 46px); color: var(--inv-gold); text-shadow: 3px 3px 0 var(--inv-ink); }
.mc-head p { margin: 0; opacity: .9; line-height: 1.35; }
.mc-clocks { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.mc-clock { padding: 10px 12px; border-radius: 14px; background: color-mix(in oklab, var(--inv-light) 12%, transparent); border: 2px solid color-mix(in oklab, var(--inv-light) 25%, transparent); }
.mc-clock-label { display: block; font-size: 12px; opacity: .85; margin-bottom: 4px; }
.mc-clock-digits { display: flex; gap: 10px; }
.mc-clock-digits span { font-size: 12px; opacity: .85; }
.mc-clock-digits strong { font-size: 24px; margin-right: 2px; opacity: 1; }
.mc-clock-party strong { color: var(--inv-gold); }
.mc-clock-done { font-size: 16px; }
.mc-banner { margin: 14px 0 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.mc-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
.mc-tile { padding: 14px; border-radius: 16px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); border-top: 6px solid var(--tone); display: grid; }
.mc-tile strong { font-size: 34px; line-height: 1; }
.mc-tile span { font-weight: 700; margin-top: 4px; }
.mc-tile small { color: hsl(var(--muted-foreground)); }
.mc-tile-yes, .mc-seg-yes, .mc-pill-yes { --tone: hsl(var(--success)); --tone-fg: hsl(var(--success-foreground)); }
.mc-tile-maybe, .mc-seg-maybe, .mc-pill-maybe { --tone: hsl(var(--warning)); --tone-fg: hsl(var(--warning-foreground)); }
.mc-tile-no, .mc-seg-no, .mc-pill-no { --tone: hsl(var(--destructive)); --tone-fg: hsl(var(--destructive-foreground)); }
.mc-tile-none, .mc-seg-none, .mc-pill-none { --tone: hsl(var(--muted-foreground)); --tone-fg: hsl(var(--background)); }
.mc-bar { grid-column: 1 / -1; display: flex; gap: 3px; height: 14px; border-radius: 999px; overflow: hidden; background: hsl(var(--muted)); }
.mc-seg { background: var(--tone); flex-basis: 0; transition: flex-grow .6s ease; }
.mc-grid { display: grid; gap: 14px; margin-top: 14px; }
.mc-card { padding: 18px; border-radius: 18px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); margin-top: 14px; }
.mc-grid .mc-card { margin-top: 0; }
.mc-people { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
.mc-people div { display: grid; padding: 10px; border-radius: 12px; background: hsl(var(--muted)); text-align: center; }
.mc-people strong { font-size: 28px; line-height: 1.1; }
.mc-people span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.mc-people-total { background: var(--inv-ui-accent) !important; color: var(--inv-ui-accent-fg); }
.mc-people-total span { color: inherit !important; opacity: .85; }
.mc-food { list-style: none; margin: 0; padding: 0; }
.mc-food li { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid hsl(var(--border)); }
.mc-food strong { font-size: 18px; }
.mc-allergies { margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: color-mix(in oklab, hsl(var(--warning)) 16%, hsl(var(--card))); }
.mc-allergy-title { font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: .06em; }
.mc-allergies p { margin: 4px 0 0; font-size: 14px; }
.mc-powers { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
.mc-powers li { display: grid; grid-template-columns: 9.5em 1fr 1.6em; align-items: center; gap: 8px; font-size: 14px; }
.mc-power-name { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mc-power-bar { height: 10px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.mc-power-bar span { display: block; height: 100%; border-radius: inherit; background: var(--inv-ui-accent); }
.mc-powers strong { text-align: right; }
.mc-roster-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.mc-filters { display: flex; flex-wrap: wrap; gap: 6px; }
.mc-filters button { font: inherit; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 999px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); cursor: pointer; }
.mc-filters button[aria-pressed="true"] { background: var(--inv-ui-accent); color: var(--inv-ui-accent-fg); border-color: transparent; }
.mc-list { list-style: none; margin: 0; padding: 0; }
.mc-list li { display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: "av who pill" "av detail detail" "av when when"; gap: 4px 12px; align-items: start; padding: 12px 0; border-top: 1px solid hsl(var(--border)); }
.mc-list .sh-avatar { grid-area: av; }
.mc-who { grid-area: who; display: grid; min-width: 0; }
.mc-who span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.mc-pill { grid-area: pill; padding: 3px 10px; border-radius: 999px; background: var(--tone); color: var(--tone-fg); font-size: 12px; font-weight: 700; white-space: nowrap; }
.mc-detail { grid-area: detail; display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 13px; }
.mc-warn { color: hsl(var(--warning-text)); font-weight: 600; }
.mc-msg { color: hsl(var(--muted-foreground)); font-style: italic; flex-basis: 100%; }
.mc-when { grid-area: when; font-size: 12px; color: hsl(var(--muted-foreground)); }
.mc-wall { columns: 1; column-gap: 14px; }
.mc-note { break-inside: avoid; margin: 0 0 14px; padding: 14px 14px 10px; border-radius: 18px; background: var(--inv-paper); color: var(--inv-ink); border: 3px solid var(--inv-ink); box-shadow: 4px 4px 0 var(--inv-ink); transform: rotate(var(--tilt)); position: relative; }
.mc-note blockquote { margin: 0 0 10px; font-size: 15px; line-height: 1.35; font-weight: 600; }
.mc-note figcaption { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.mc-note .sh-avatar { border-width: 2px; box-shadow: 2px 2px 0 var(--inv-ink); }
.mc-share-grid { display: grid; gap: 18px; }
.mc-steps { margin: 6px 0 14px; padding-left: 22px; line-height: 1.5; list-style: decimal; }
.mc-steps li { margin-bottom: 4px; }
.mc-field { display: grid; gap: 6px; font-weight: 600; font-size: 14px; }
.mc-field-label { display: block; font-weight: 600; font-size: 14px; margin-bottom: 6px; }
.mc-input { width: 100%; font: inherit; font-weight: 400; font-size: 15px; padding: 10px 12px; border-radius: 10px; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); }
.mc-private { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: hsl(var(--muted)); font-size: 14px; }
.mc-private ul { margin: 6px 0 0; padding-left: 18px; line-height: 1.45; list-style: disc; }
.mc-message { margin: 0; white-space: pre-wrap; font: inherit; font-size: 14px; line-height: 1.45; padding: 14px; border-radius: 14px 14px 4px 14px; background: color-mix(in oklab, hsl(var(--success)) 14%, hsl(var(--card))); border: 1px solid hsl(var(--border)); }
.mc-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 12px 0 8px; }
.mc-copy { font-size: 14px; }
.mc-wa { padding: 10px 14px; border-radius: 12px; background: hsl(var(--success)); color: hsl(var(--success-foreground)); font-weight: 700; text-decoration: none; font-size: 14px; }
.mc-change ul { margin: 0; padding-left: 18px; line-height: 1.5; list-style: disc; }

@media (min-width: 720px) {
  .mc-head { grid-template-columns: auto 1fr auto; padding: 22px 26px; }
  .mc-clocks { grid-column: auto; grid-template-columns: auto auto; }
  .mc-tiles { grid-template-columns: repeat(4, 1fr); }
  .mc-grid { grid-template-columns: repeat(3, 1fr); }
  .mc-list li { grid-template-columns: auto minmax(180px, 1.1fr) auto 2fr auto; grid-template-areas: "av who pill detail when"; align-items: center; }
  .mc-wall { columns: 2; }
  .mc-share-grid { grid-template-columns: 1fr 1fr; }
}
@media (min-width: 1100px) { .mc-wall { columns: 3; } }
`
