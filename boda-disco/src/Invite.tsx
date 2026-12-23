import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, startMusic, calendarFile, dateParts, directions, time, useArmed, useComing } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * The wedding as a record: the invitation is an album sleeve, and the guest slides the vinyl out
 * to start it spinning. The night's programme is the tracklist (side A, side B), the details are
 * the liner notes, and the reply doubles as a song request for the dance floor. Drawn in CSS and
 * SVG, so there are no image files.
 */

interface Track { id: string; side: 'A' | 'B'; time: string; title: string; text: string }
interface Note { id: string; title: string; text: string }
type Record_ = Celebration & { partnerA: string; partnerB: string; album: string; label: string; intro: string; tracks: Track[]; notes: Note[] }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#e8573a', '--cel-display': "'Bricolage Grotesque', system-ui, sans-serif" } as React.CSSProperties

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const r = c as Record_
  const t = w.record
  const armed = useArmed()
  const [out, setOut] = React.useState(!armed)
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const sides = (['A', 'B'] as const).map((side) => ({ side, tracks: r.tracks.filter((x) => x.side === side) }))

  return (
    <div className="gd">
      <style>{CSS}</style>
      <header className="gd-hero">
        <div className={`gd-deck ${out ? 'is-out' : ''}`}>
          <button type="button" className="gd-sleeve" onClick={() => { setOut(true); startMusic() }} aria-label={t.pull} disabled={out}>
            <Portrait c={c} w={w} className="gd-photo"><span className="gd-sun" aria-hidden="true" /></Portrait>
            <span className="gd-stripes" aria-hidden="true"><i /><i /><i /><i /></span>
            <span className="gd-title">
              <b>{r.partnerA}</b>
              <em>&amp;</em>
              <b>{r.partnerB}</b>
            </span>
            <span className="gd-album">{r.album}</span>
            <span className="gd-cat">{d.day}·{d.monthShort}·{d.year}</span>
          </button>
          <div className="gd-vinyl" aria-hidden="true">
            <span className="gd-label">
              <small>{t.sideA}</small>
              <b>{r.partnerA.slice(0, 1)}&amp;{r.partnerB.slice(0, 1)}</b>
              <small>{d.day}.{d.monthShort}</small>
            </span>
          </div>
        </div>
        <div className="gd-copy">
          <p className="gd-kicker">{t.kicker}</p>
          <h1>{t.headline}</h1>
          <p>{r.intro}</p>
          <dl className="gd-facts">
            <div><dt>{t.date}</dt><dd>{d.weekday} {d.day} {d.month}</dd></div>
            <div><dt>{t.time}</dt><dd>{time(c.start, locale, tz)}</dd></div>
            <div><dt>{t.where}</dt><dd>{c.venue}</dd></div>
          </dl>
          <div className="gd-ctas">
            {!out && <button type="button" className="gd-btn" onClick={() => { setOut(true); startMusic() }}>{t.pull}</button>}
            <a className={`gd-btn ${out ? '' : 'ghost'}`} href="#gd-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
          </div>
        </div>
      </header>

      <section className="gd-section">
        <h2>{t.tracklist}</h2>
        <div className="gd-sides">
          {sides.map(({ side, tracks }) => (
            <div key={side} className="gd-side">
              <h3>{side === 'A' ? t.sideATitle : t.sideBTitle}</h3>
              <ol>
                {tracks.map((x, i) => (
                  <li key={x.id}>
                    <span className="gd-n">{side}{i + 1}</span>
                    <span className="gd-track"><b>{x.title}</b><small>{x.text}</small></span>
                    <time>{x.time}</time>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="gd-section gd-notes">
        <h2>{t.notes}</h2>
        <div className="gd-notes-grid">
          {c.moments.map((m) => (
            <article key={m.id}>
              <h3>{m.title} · {time(m.start, locale, tz)}</h3>
              <p><b>{m.place}</b><br />{m.address}</p>
              <p>{m.text}</p>
              <a className="gd-link" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer">{t.directions} →</a>
            </article>
          ))}
          {r.notes.map((n) => (
            <article key={n.id}>
              <h3>{n.title}</h3>
              <p>{n.text}</p>
            </article>
          ))}
        </div>
        <a className="gd-btn ghost light" href={calendarFile(c, t.calendarTitle({ hosts: c.hosts }))} download="boda.ics">{t.calendar}</a>
      </section>

      <section className="gd-section gd-rsvp" id="gd-rsvp">
        <div className="gd-rsvp-head">
          <h2>{t.rsvpTitle}</h2>
          <p>{t.rsvpLine}</p>
          {coming.open && coming.coming.length > 0 && (
            <div className="gd-meter" aria-live="polite">
              <b>{coming.people}</b>
              <span>{t.coming({ count: coming.people })}</span>
              <div className="gd-eq" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 7) * 0.11}s` }} />)}</div>
              {coming.latest && coming.latest.kind === 'yes' && <p className="gd-latest" key={coming.latest.key}>{t.justJoined({ name: coming.latest.first })}</p>}
            </div>
          )}
        </div>
        <RsvpForm c={c} w={w} locale={locale} />
      </section>

      <PhotoTag c={c} w={w} className="gd-tag" />

      <footer className="gd-foot">
        <AskHosts c={c} w={w} />
        <p>{r.label}</p>
        {onUnlock && <button type="button" className="gd-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.gd { --navy: #16203a; --navy-2: #1f2b4a; --cream: #f6ecd7; --coral: #e8573a; --mustard: #f2b134; --teal: #3a8f8a;
  --cel-accent: var(--coral); --cel-ink: #1c2236; --cel-paper: var(--cream); --cel-line: #d9c9a8; --cel-display: 'Bricolage Grotesque', system-ui, sans-serif; --cel-body: 'Bricolage Grotesque', system-ui, sans-serif; --cel-radius: 10px; --cel-radius-card: 18px;
  min-height: 100vh; background: var(--navy); color: var(--cream); font-family: 'Bricolage Grotesque', system-ui, sans-serif; font-size: 17px; line-height: 1.5; overflow-x: hidden; }
.gd * { box-sizing: border-box; }
.gd-hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 64px); align-items: center; max-width: 1200px; margin: 0 auto; padding: clamp(28px, 6vw, 80px) clamp(18px, 5vw, 48px); }
.gd-deck { position: relative; width: min(440px, 74vw); aspect-ratio: 1; margin: 0 auto; container-type: inline-size; transition: transform .9s cubic-bezier(.3,.8,.3,1); }
.gd-deck.is-out { transform: translateX(-16%); }
.gd-sleeve { position: absolute; inset: 0; z-index: 2; display: grid; align-content: end; justify-items: start; gap: 1.6cqw; padding: 7.5cqw; border: 0; border-radius: 6px; background: var(--cream); color: var(--navy); text-align: left; overflow: hidden; cursor: pointer; box-shadow: 0 30px 60px rgba(0,0,0,.45); }
.gd-sleeve:disabled { cursor: default; }
.gd-sun { position: absolute; top: 7%; right: 8%; width: 40%; aspect-ratio: 1; border-radius: 50%; background: var(--coral); }
.gd-stripes { position: absolute; left: 0; right: 0; top: 24%; display: grid; gap: 1.2cqw; }
.gd-stripes i { display: block; height: 2.4cqw; }
.gd-photo { position: absolute; inset: 0 0 42% 0; width: 100%; height: 58%; object-fit: cover; filter: grayscale(1) contrast(1.1); mix-blend-mode: multiply; }
.gd-sleeve:has(.gd-photo)::before { content: ''; position: absolute; inset: 0 0 42% 0; background: var(--coral); }
.gd-stripes i:nth-child(1) { background: var(--mustard); }
.gd-stripes i:nth-child(2) { background: var(--coral); }
.gd-stripes i:nth-child(3) { background: var(--teal); }
.gd-stripes i:nth-child(4) { background: var(--navy); }
.gd-title { position: relative; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 10px; font-weight: 800; font-size: 13.5cqw; line-height: .9; letter-spacing: -.04em; }
.gd-title em { font: italic 400 .7em 'Fraunces', serif; color: var(--coral); }
.gd-album { position: relative; font-family: 'Fraunces', serif; font-style: italic; font-size: 4.8cqw; }
.gd-cat { position: relative; font-family: 'Space Mono', monospace; font-size: 3cqw; letter-spacing: .1em; text-transform: uppercase; opacity: .75; }
.gd-vinyl { position: absolute; z-index: 1; top: 3%; left: 3%; width: 94%; aspect-ratio: 1; border-radius: 50%; background: repeating-radial-gradient(circle, #111 0 2px, #1b1b1b 2px 4px); box-shadow: 0 10px 30px rgba(0,0,0,.4); transition: transform .9s cubic-bezier(.3,.8,.3,1); }
.gd-vinyl::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 30deg, transparent 0 20%, rgba(255,255,255,.12) 25%, transparent 32% 70%, rgba(255,255,255,.08) 76%, transparent 82%); }
.is-out .gd-vinyl { transform: translateX(42%); }
.is-out .gd-label { animation: gd-spin 3.2s linear infinite .9s; }
.is-out .gd-vinyl::after { animation: none; }
.gd-label { position: absolute; z-index: 1; left: 33%; top: 33%; width: 34%; aspect-ratio: 1; display: grid; place-content: center; justify-items: center; border-radius: 50%; background: var(--coral); color: var(--cream); text-align: center; }
.gd-label b { font-size: 6.4cqw; font-weight: 800; letter-spacing: -.03em; }
.gd-label small { font-family: 'Space Mono', monospace; font-size: 2.4cqw; text-transform: uppercase; }
@keyframes gd-spin { to { transform: rotate(360deg); } }
.gd-kicker { margin: 0 0 10px; font-family: 'Space Mono', monospace; font-size: 13px; letter-spacing: .14em; text-transform: uppercase; color: var(--mustard); }
.gd-copy h1 { margin: 0 0 16px; font-weight: 800; font-size: clamp(42px, 6vw, 72px); line-height: .95; letter-spacing: -.04em; }
.gd-copy > p { max-width: 460px; margin: 0; font-size: 18px; opacity: .9; }
.gd-facts { display: grid; grid-template-columns: repeat(3, auto); justify-content: start; gap: 22px; margin: 26px 0 0; }
.gd-facts dt { font-family: 'Space Mono', monospace; font-size: 12px; text-transform: uppercase; color: var(--mustard); }
.gd-facts dd { margin: 2px 0 0; font-weight: 700; font-size: 18px; }
.gd-facts dd::first-letter { text-transform: uppercase; }
.gd-ctas { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.gd-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 10px 26px; border: 2px solid var(--coral); border-radius: 999px; background: var(--coral); color: var(--cream); font: 700 16px 'Bricolage Grotesque', sans-serif; text-decoration: none; cursor: pointer; }
.gd-btn.ghost { background: transparent; color: var(--coral); }
.gd-btn.light { margin-top: 24px; }
.gd-section { max-width: 1200px; margin: 0 auto; padding: clamp(36px, 6vw, 72px) clamp(18px, 5vw, 48px) 0; }
.gd-section h2 { margin: 0 0 24px; font-weight: 800; font-size: clamp(34px, 5vw, 56px); letter-spacing: -.04em; line-height: 1; }
.gd-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.gd-side { padding: 24px; border-radius: 18px; background: var(--navy-2); }
.gd-side h3 { margin: 0 0 12px; font-family: 'Space Mono', monospace; font-size: 14px; letter-spacing: .14em; text-transform: uppercase; color: var(--mustard); }
.gd-side ol { margin: 0; padding: 0; list-style: none; }
.gd-side li { display: grid; grid-template-columns: 38px 1fr auto; gap: 14px; align-items: baseline; padding: 14px 0; border-top: 1px solid rgba(246,236,215,.12); }
.gd-side li:first-child { border-top: 0; }
.gd-n { font-family: 'Space Mono', monospace; color: var(--coral); }
.gd-track { display: grid; }
.gd-track b { font-size: 20px; }
.gd-track small { opacity: .7; }
.gd-side time { font-family: 'Space Mono', monospace; font-size: 15px; color: var(--mustard); }
.gd-notes-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.gd-notes-grid article { padding: 22px; border-radius: 16px; background: var(--cream); color: var(--navy); }
.gd-notes-grid h3 { margin: 0 0 8px; font-weight: 800; font-size: 20px; }
.gd-notes-grid p { margin: 0 0 8px; }
.gd-link { color: var(--coral); font-weight: 700; text-decoration: none; }
.gd-rsvp { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 32px; align-items: start; }
.gd-rsvp-head p { font-size: 18px; opacity: .9; }
.gd-meter { position: relative; margin-top: 18px; padding: 22px; border-radius: 18px; background: var(--navy-2); }
.gd-meter > b { display: block; font-size: 64px; font-weight: 800; line-height: 1; color: var(--mustard); letter-spacing: -.04em; }
.gd-eq { display: flex; align-items: end; gap: 4px; height: 40px; margin-top: 14px; }
.gd-eq i { flex: 1; height: 30%; border-radius: 3px; background: var(--coral); animation: gd-eq 1s ease-in-out infinite alternate; }
.gd-eq i:nth-child(3n) { background: var(--mustard); }
.gd-eq i:nth-child(4n) { background: var(--teal); }
@keyframes gd-eq { to { height: 100%; } }
.gd-latest { margin: 12px 0 0; font-weight: 700; color: var(--mustard); animation: gd-in .5s ease; }
@keyframes gd-in { from { opacity: 0; transform: translateY(6px); } }
.gd-rsvp .cel-form h3 { font-weight: 800; letter-spacing: -.03em; }
.gd-tag { --cel-line: rgba(246,236,215,.25); --cel-ink: var(--cream); margin-top: clamp(48px, 8vw, 80px); background: var(--navy-2); }
.gd-tag .cel-tag-name { font-weight: 800; letter-spacing: -.03em; color: var(--mustard); }
.gd-foot { display: grid; justify-items: center; gap: 8px; padding: 64px 20px 96px; text-align: center; font-family: 'Space Mono', monospace; font-size: 13px; }
.gd-foot p { margin: 0; opacity: .7; }
.gd-unlock { border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
@media (max-width: 820px) {
  .gd-hero, .gd-sides, .gd-rsvp { grid-template-columns: 1fr; }
  .gd-deck { width: min(360px, 78vw); }
  .gd-deck.is-out { transform: translateX(-12%); }
  .gd-tag { margin-left: 18px; margin-right: 18px; }
  .gd-facts { grid-template-columns: 1fr 1fr; }
}
@media (prefers-reduced-motion: reduce) { .gd * { animation: none !important; transition: none !important; } }
`
