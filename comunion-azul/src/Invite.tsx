import * as React from 'react'
import { AskHosts, Portrait, RsvpForm, calendarFile, dateParts, directions, time, useArmed, useComing } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A modern, minimal First Communion: navy and white, a geometric mark (the host as a circle over
 * a chalice of lines), big quiet type, the day as a clean timeline, the essentials in three
 * columns and a family reply. No ornaments beyond the mark.
 */

interface Essential { id: string; title: string; text: string }
type Blue = Celebration & { lead: string; invite: string; family: string; essentials: Essential[] }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#1f3a5f', '--cel-display': "'Italiana', Georgia, serif" } as React.CSSProperties

function Mark({ className = '' }: { className?: string }) {
  return (
    <svg className={`cz-mark ${className}`} viewBox="0 0 120 160" aria-hidden="true">
      <circle cx="60" cy="34" r="24" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="60" cy="34" r="16" fill="none" stroke="currentColor" strokeWidth="1" opacity=".5" />
      <path d="M24 70h72c0 26-16 44-36 44S24 96 24 70z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M60 114v28M38 148h44" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${34 + i * 2} ${78 + i * 8}h${52 - i * 4}`} stroke="currentColor" strokeWidth="1" opacity=".4" />)}
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const b = c as Blue
  const t = w.blue
  const armed = useArmed()
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)

  return (
    <div className={`cz ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <header className="cz-hero">
        <div className="cz-card">
          <p className="cz-kicker">{t.kicker}</p>
          <div className="cz-emblem"><Portrait c={c} w={w} className="cz-photo"><Mark /></Portrait></div>
          <h1>{c.hosts}</h1>
          <p className="cz-lead">{b.lead}</p>
          <div className="cz-date">
            <span>{d.weekday}</span>
            <b>{d.day}</b>
            <span>{d.month} · {d.year}</span>
          </div>
          <p className="cz-time">{time(c.start, locale, tz)} · {c.venue}</p>
        </div>
      </header>

      <section className="cz-band">
        <p>{b.invite}</p>
        <a className="cz-btn" href="#cz-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
      </section>

      <section className="cz-section">
        <h2>{t.day}</h2>
        <ol className="cz-line">
          {c.moments.map((m) => (
            <li key={m.id}>
              <time>{time(m.start, locale, tz)}</time>
              <div>
                <h3>{m.title}</h3>
                <p><b>{m.place}</b> · {m.address}</p>
                <p className="cz-soft">{m.text}</p>
                <a className="cz-link" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer">{t.directions} →</a>
              </div>
            </li>
          ))}
        </ol>
        <a className="cz-link" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="comunion.ics">{t.calendar} →</a>
      </section>

      <section className="cz-section">
        <h2>{t.essentials}</h2>
        <div className="cz-cols">
          {b.essentials.map((e) => (
            <article key={e.id}><h3>{e.title}</h3><p>{e.text}</p></article>
          ))}
        </div>
      </section>

      <section className="cz-section cz-rsvp" id="cz-rsvp">
        <div>
          <h2>{t.rsvpTitle}</h2>
          <p className="cz-soft">{t.rsvpLine}</p>
          {coming.open && coming.coming.length > 0 && (
            <p className="cz-count" aria-live="polite"><b>{coming.people}</b>{t.coming({ count: coming.people })}</p>
          )}
        </div>
        <RsvpForm c={c} w={w} locale={locale} />
      </section>

      <footer className="cz-foot">
        <Mark className="small" />
        <AskHosts c={c} w={w} />
        <p>{b.family}</p>
        {onUnlock && <button type="button" className="cz-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.cz { --navy: #1f3a5f; --navy-2: #2d4e78; --line: #d5dde7; --ink: #15253b; --sky: #eef3f8;
  --cel-accent: var(--navy); --cel-ink: var(--ink); --cel-paper: #fff; --cel-line: var(--line); --cel-display: 'Italiana', Georgia, serif; --cel-body: 'Jost', system-ui, sans-serif; --cel-radius: 2px; --cel-radius-btn: 2px; --cel-radius-card: 2px;
  min-height: 100vh; background: #fff; color: var(--ink); font-family: 'Jost', system-ui, sans-serif; font-size: 17px; line-height: 1.6; }
.cz * { box-sizing: border-box; }
.cz-hero { padding: clamp(18px, 4vw, 48px); background: linear-gradient(180deg, var(--sky), #fff); }
.cz-card { position: relative; display: grid; justify-items: center; max-width: 760px; margin: 0 auto; padding: clamp(40px, 8vw, 80px) clamp(20px, 5vw, 64px); border: 1px solid var(--navy); background: #fff; text-align: center; }
.cz-card::before { content: ''; position: absolute; inset: 8px; border: 1px solid color-mix(in oklab, var(--navy) 35%, transparent); pointer-events: none; }
.cz-kicker { margin: 0; font-size: 13px; font-weight: 500; letter-spacing: .4em; text-transform: uppercase; color: var(--navy-2); }
.cz-emblem { display: grid; place-items: center; width: clamp(120px, 26vw, 170px); aspect-ratio: 3 / 4; margin: 28px 0 22px; border-radius: 999px 999px 4px 4px; background: var(--sky); overflow: hidden; }
.cz-emblem .cz-mark { width: 52%; }
.cz-photo { width: 100%; height: 100%; object-fit: cover; }
.cz-hero h1 { margin: 0; font: 400 clamp(64px, 14vw, 140px)/.95 'Italiana', serif; letter-spacing: .01em; color: var(--navy); }
.is-armed .cz-hero h1 { animation: cz-rise 1.2s cubic-bezier(.2,.8,.2,1) both; }
@keyframes cz-rise { from { opacity: 0; transform: translateY(24px); letter-spacing: .08em; } }
.cz-lead { margin: 14px 0 0; font-size: clamp(18px, 3vw, 22px); font-weight: 300; }
.cz-mark { width: 110px; color: var(--navy); }
.cz-foot .cz-mark.small { display: block; width: 54px; margin: 0 auto; }
.is-armed .cz-emblem .cz-mark circle:first-child { stroke-dasharray: 160; stroke-dashoffset: 160; animation: cz-draw 1.6s ease .3s forwards; }
@keyframes cz-draw { to { stroke-dashoffset: 0; } }
.cz-date { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: clamp(12px, 3vw, 22px); width: min(100%, 460px); margin-top: 30px; }
.cz-date span { padding: 8px 0; border-top: 1px solid var(--navy); border-bottom: 1px solid var(--navy); font-size: 13px; letter-spacing: .26em; text-transform: uppercase; }
.cz-date b { font: 400 clamp(64px, 14vw, 92px)/1 'Italiana', serif; color: var(--navy); }
.cz-time { margin: 18px 0 0; font-size: 14px; letter-spacing: .22em; text-transform: uppercase; color: var(--navy-2); }
.cz-band { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px; max-width: 1140px; margin: 0 auto; padding: 28px clamp(18px, 5vw, 48px); }
.cz-band p { max-width: 620px; margin: 0; font-size: 20px; font-weight: 300; }
.cz-btn { display: inline-flex; align-items: center; min-height: 50px; padding: 10px 28px; background: var(--navy); color: #fff; font-size: 14px; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; text-decoration: none; }
.cz-section { max-width: 1140px; margin: 0 auto; padding: clamp(44px, 7vw, 84px) clamp(18px, 5vw, 48px) 0; }
.cz-section h2 { margin: 0 0 26px; font: 400 clamp(40px, 6vw, 64px)/1 'Italiana', serif; color: var(--navy); }
.cz-line { margin: 0 0 22px; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.cz-line li { display: grid; grid-template-columns: 160px 1fr; gap: 24px; padding: 26px 0; border-bottom: 1px solid var(--line); }
.cz-line time { font: 400 54px/1 'Italiana', serif; color: var(--navy); }
.cz-line h3 { margin: 0 0 4px; font-size: 14px; font-weight: 500; letter-spacing: .3em; text-transform: uppercase; }
.cz-line p { margin: 0 0 4px; }
.cz-soft { color: #5a6b80; }
.cz-link { color: var(--navy); font-size: 13px; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; text-decoration: none; border-bottom: 1px solid var(--navy); }
.cz-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--navy); }
.cz-cols article { padding: 20px 22px 0 0; }
.cz-cols article + article { padding-left: 22px; border-left: 1px solid var(--line); }
.cz-cols h3 { margin: 0 0 6px; font-size: 13px; font-weight: 500; letter-spacing: .3em; text-transform: uppercase; color: var(--navy-2); }
.cz-cols p { margin: 0; }
.cz-rsvp { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 40px; align-items: start; }
.cz-count { display: grid; margin-top: 24px; }
.cz-count b { font: 400 96px/1 'Italiana', serif; color: var(--navy); }
.cz-rsvp .cel-form { border: 1px solid var(--line); }
.cz-rsvp .cel-form:not(.cel-thanks) > .cel-kicker, .cz-rsvp .cel-form:not(.cel-thanks) > h3 { display: none; }
.cz-rsvp .cel-btn { letter-spacing: .2em; text-transform: uppercase; font-size: 14px; }
.cz-foot { display: grid; justify-items: center; gap: 6px; margin-top: 90px; padding: 40px 20px 100px; background: var(--sky); text-align: center; color: var(--navy); }
.cz-foot p { margin: 8px 0 0; letter-spacing: .2em; text-transform: uppercase; font-size: 13px; }
.cz-unlock { margin-top: 10px; border: 0; background: none; color: var(--navy); font: inherit; font-size: 14px; text-decoration: underline; cursor: pointer; }
@media (max-width: 760px) {
  .cz-rsvp { grid-template-columns: 1fr; }
  .cz-line li { grid-template-columns: 1fr; gap: 6px; }
  .cz-cols { grid-template-columns: 1fr; }
  .cz-cols article + article { padding-left: 0; border-left: 0; border-top: 1px solid var(--line); }
}
@media (prefers-reduced-motion: reduce) { .cz * { animation: none !important; } }
`
