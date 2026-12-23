import * as React from 'react'
import { AskHosts, Portrait, RsvpForm, calendarFile, dateParts, directions, time, useArmed, useComing } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A classic First Communion: soft watercolour washes in sky blue and sage, a gold dove carrying an
 * olive branch, the child's name in script and a verse. Then the mass and the lunch, parents and
 * godparents, and a family reply that counts adults and children. All drawn here: no image files.
 */

type Water = Celebration & { verse: string; verseBy: string; invite: string; parents: string[]; godparents: string[]; giftText: string }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#5b7f95', '--cel-display': "'Cormorant Garamond', Garamond, serif" } as React.CSSProperties

/** A dove in flight with an olive sprig, drawn in a single gold line. */
export function Dove({ className = '' }: { className?: string }) {
  return (
    <svg className={`ca-dove ${className}`} viewBox="0 0 200 140" aria-hidden="true">
      <path d="M20 84c26-6 44-2 60 10 10-24 30-48 62-62-8 22-12 40-10 54 18-12 38-16 58-12-22 10-40 26-52 44-18 6-40 6-60-2-18 4-36 2-52-8 10-2 20-6 28-12-12-4-24-8-34-12z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="146" cy="72" r="2.4" fill="currentColor" />
      <path d="M176 72c6 2 10 6 12 10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M182 84c-14 10-26 22-30 36" fill="none" stroke="currentColor" strokeWidth="1.6" />
      {[[170, 94, -30], [162, 104, 20], [156, 114, -20], [174, 104, 40]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="7" ry="3" transform={`rotate(${r} ${x} ${y})`} fill="currentColor" opacity=".8" />
      ))}
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const a = c as Water
  const t = w.water
  const armed = useArmed()
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)

  return (
    <div className={`ca ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <div className="ca-wash" aria-hidden="true"><i /><i /><i /><i /></div>
      <main className="ca-card">
        <header className="ca-hero">
          {c.photo ? <div className="ca-photo"><Portrait c={c} w={w} /></div> : <Dove />}
          <p className="ca-kicker">{t.kicker}</p>
          <h1>{c.hosts}</h1>
          <p className="ca-invite">{a.invite}</p>
          <div className="ca-date">
            <span>{d.weekday}</span>
            <b>{d.day}</b>
            <span>{d.month} · {d.year}</span>
          </div>
          <a className="ca-btn" href="#ca-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
        </header>

        <figure className="ca-verse">
          <blockquote>{a.verse}</blockquote>
          <figcaption>{a.verseBy}</figcaption>
        </figure>

        <section className="ca-moments">
          {c.moments.map((m) => (
            <article key={m.id}>
              <p className="ca-time">{time(m.start, locale, tz)}</p>
              <h2>{m.title}</h2>
              <p><b>{m.place}</b><br />{m.address}</p>
              <p className="ca-soft">{m.text}</p>
              <a className="ca-link" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            </article>
          ))}
        </section>
        <p className="ca-center"><a className="ca-link" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="comunion.ics">{t.calendar}</a></p>

        <section className="ca-family">
          <div><h2>{t.parents}</h2>{a.parents.map((p) => <p key={p}>{p}</p>)}</div>
          <div><h2>{t.godparents}</h2>{a.godparents.map((p) => <p key={p}>{p}</p>)}</div>
        </section>

        <p className="ca-gift">{a.giftText}</p>

        <section className="ca-rsvp" id="ca-rsvp">
          <RsvpForm c={c} w={w} locale={locale} />
          {coming.open && coming.coming.length > 0 && (
            <p className="ca-coming" aria-live="polite">{t.coming({ count: coming.coming.length, people: coming.people })}</p>
          )}
        </section>

        <footer className="ca-foot">
          <Dove className="small" />
          <p>{t.thanks}</p>
          <AskHosts c={c} w={w} />
          {onUnlock && <button type="button" className="ca-unlock" onClick={onUnlock}>{t.unlock}</button>}
        </footer>
      </main>
    </div>
  )
}

const CSS = `
.ca-photo { width: min(200px, 52vw); aspect-ratio: 1; margin: 0 auto 10px; padding: 6px; border: 1px solid #c9a96a; border-radius: 50%; }
.ca-photo .cel-photo { border-radius: 50%; }

.ca { --sky: #9fc1d6; --sage: #a9c2a7; --gold: #b8975a; --ink: #2f3d47; --blue: #5b7f95;
  --cel-accent: var(--blue); --cel-ink: var(--ink); --cel-paper: #ffffffd9; --cel-line: #d8e2e6; --cel-display: 'Cormorant Garamond', serif; --cel-body: 'Cormorant Garamond', serif; --cel-radius: 999px; --cel-radius-card: 20px;
  position: relative; min-height: 100vh; overflow: hidden; background: #f7f6f1; color: var(--ink); font-family: 'Cormorant Garamond', serif; font-size: 20px; line-height: 1.5; font-variant-numeric: lining-nums; }
.ca * { box-sizing: border-box; }
.ca .cel-form input, .ca .cel-form textarea { border-radius: 14px !important; }
.ca-wash { position: absolute; inset: 0; pointer-events: none; filter: blur(40px); }
.ca-wash i { position: absolute; border-radius: 47% 53% 61% 39% / 44% 38% 62% 56%; opacity: .55; }
.ca-wash i:nth-child(1) { left: -8%; top: -6%; width: 56vw; height: 40vh; background: var(--sky); }
.ca-wash i:nth-child(2) { right: -10%; top: 18%; width: 44vw; height: 46vh; background: var(--sage); }
.ca-wash i:nth-child(3) { left: -6%; top: 62%; width: 40vw; height: 40vh; background: var(--sage); opacity: .4; }
.ca-wash i:nth-child(4) { right: -4%; bottom: -6%; width: 50vw; height: 34vh; background: var(--sky); opacity: .45; }
.is-armed .ca-wash i { animation: ca-breathe 12s ease-in-out infinite alternate; }
@keyframes ca-breathe { to { transform: scale(1.12) rotate(8deg); } }
.ca-card { position: relative; width: min(760px, 100%); margin: 0 auto; padding: clamp(40px, 7vw, 80px) clamp(18px, 5vw, 56px) 40px; text-align: center; }
.ca-dove { display: block; width: 150px; margin: 0 auto; color: var(--gold); }
.ca-dove.small { width: 80px; }
.is-armed .ca-hero .ca-dove path { stroke-dasharray: 900; stroke-dashoffset: 900; animation: ca-draw 3s ease forwards; }
@keyframes ca-draw { to { stroke-dashoffset: 0; } }
.ca-kicker { margin: 10px 0 0; font: 400 15px 'Marcellus', serif; letter-spacing: .34em; text-transform: uppercase; color: var(--blue); }
.ca-hero h1 { margin: 0; font: 400 clamp(84px, 17vw, 140px)/1.05 'Pinyon Script', cursive; color: var(--ink); }
.ca-invite { max-width: 480px; margin: 0 auto; font-style: italic; font-size: 22px; }
.ca-date { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; max-width: 420px; margin: 26px auto 30px; font: 400 14px 'Marcellus', serif; letter-spacing: .24em; text-transform: uppercase; }
.ca-date span { padding: 8px 0; border-top: 1px solid var(--gold); border-bottom: 1px solid var(--gold); }
.ca-date b { font: 400 64px/1 'Marcellus', serif; color: var(--blue); }
.ca-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 10px 32px; border-radius: 999px; background: var(--blue); color: #fff; font: 400 14px 'Marcellus', serif; letter-spacing: .2em; text-transform: uppercase; text-decoration: none; }
.ca-verse { margin: clamp(44px, 7vw, 70px) auto 0; max-width: 540px; }
.ca-verse blockquote { margin: 0; font-style: italic; font-size: 24px; line-height: 1.45; }
.ca-verse figcaption { margin-top: 8px; font: 400 13px 'Marcellus', serif; letter-spacing: .2em; text-transform: uppercase; color: var(--gold); }
.ca-moments { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-top: clamp(44px, 7vw, 70px); }
.ca-moments article { padding: 30px 22px; border-radius: 24px; background: rgba(255,255,255,.72); backdrop-filter: blur(8px); box-shadow: 0 12px 40px rgba(47, 61, 71, .08); }
.ca-time { margin: 0; font: 400 40px/1 'Marcellus', serif; color: var(--blue); }
.ca-moments h2 { margin: 6px 0 10px; font: 400 15px 'Marcellus', serif; letter-spacing: .3em; text-transform: uppercase; }
.ca-moments p { margin: 0 0 8px; }
.ca-soft { font-style: italic; color: #5f6d77; }
.ca-link { color: var(--blue); font: 400 13px 'Marcellus', serif; letter-spacing: .2em; text-transform: uppercase; }
.ca-center { margin: 22px 0 0; }
.ca-family { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: clamp(44px, 7vw, 70px); }
.ca-family h2 { margin: 0 0 8px; font: 400 14px 'Marcellus', serif; letter-spacing: .3em; text-transform: uppercase; color: var(--gold); }
.ca-family p { margin: 0; font-size: 23px; }
.ca-gift { margin: 40px 0 0; font-style: italic; color: #5f6d77; }
.ca-rsvp { margin-top: 40px; text-align: left; }
.ca-rsvp .cel-form { backdrop-filter: blur(8px); box-shadow: 0 20px 50px rgba(47, 61, 71, .1); }
.ca-rsvp .cel-form h3 { font-family: 'Pinyon Script', cursive; font-size: 50px; text-align: center; }
.ca-rsvp .cel-kicker, .ca-rsvp .cel-by { text-align: center; font-family: 'Marcellus', serif; }
.ca-coming { margin: 18px 0 0; text-align: center; font-style: italic; }
.ca-foot { display: grid; justify-items: center; gap: 6px; margin-top: 60px; padding-bottom: 100px; }
.ca-unlock { border: 0; background: none; color: #5f6d77; font: inherit; font-size: 15px; text-decoration: underline; cursor: pointer; }
@media (max-width: 560px) { .ca-family { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .ca * { animation: none !important; } }
`
