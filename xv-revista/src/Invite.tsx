import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, calendarFile, dateParts, daysUntil, directions, time, useArmed, useComing, useNow } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A quinceañera as a magazine's special issue: a hot-pink cover with the masthead, her name and
 * the cover lines, then the inside pages: her letter from the editor, the night's agenda, fifteen
 * questions (four, really), the dress code, and the reply as a subscription to the party.
 */

interface Item { id: string; time: string; title: string; text: string }
interface QA { id: string; q: string; a: string }
type Mag = Celebration & { issue: string; coverLines: string[]; letter: string; qa: QA[]; agenda: Item[]; dressCode: string; dressText: string; giftTitle: string; giftText: string }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#e11d74', '--cel-display': "'Bodoni Moda', Didot, serif" } as React.CSSProperties

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const m = c as Mag
  const t = w.mag
  const armed = useArmed()
  const now = useNow(60000)
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const days = daysUntil(c.start, now)

  return (
    <div className={`xr ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <header className="xr-cover">
        <div className="xr-top">
          <span>{m.issue}</span>
          <span>{d.day} {d.monthShort} {d.year}</span>
        </div>
        <p className="xr-mast">QUINCE</p>
        <div className="xr-figure" aria-hidden="true">
          <span className="xr-fifteen">15</span>
          <Portrait c={c} w={w} className="xr-photo">
            <svg viewBox="0 0 200 260">
              <path d="M40 260C30 200 42 152 50 112C56 62 78 30 100 30s44 32 50 82c8 40 20 88 10 148z" fill="#111" />
              <path d="M58 140c-4 30-6 60 0 96M142 140c4 30 6 60 0 96M70 160c-2 24 0 50 4 74M130 160c2 24 0 50-4 74" fill="none" stroke="#3a3a3a" strokeWidth="2" strokeLinecap="round" />
              <path d="M18 260c4-58 32-90 70-100h24c38 10 66 42 70 100z" fill="#f6d3c4" />
              <path d="M88 116c1 20 0 34-6 46h36c-6-12-7-26-6-46z" fill="#eebfae" />
              <path d="M12 260c6-32 18-50 38-60 16 6 32 16 50 28 18-12 34-22 50-28 20 10 32 28 38 60z" fill="#111" />
              <path d="M50 200c16 6 32 16 50 28 18-12 34-22 50-28" fill="none" stroke="#fff" strokeWidth="2.5" />
              <path d="M84 168q16 18 32 0" fill="none" stroke="#fff" strokeWidth="2" />
              <circle cx="100" cy="178" r="4" fill="#fff" />
              <path d="M100 46c24 0 34 20 33 42-1 24-15 40-33 40s-32-16-33-40c-1-22 9-42 33-42z" fill="#f6d3c4" />
              <path d="M66 96c-4-36 14-58 36-58 26 0 40 22 34 60-4-20-14-34-28-40-12 16-28 28-42 38z" fill="#111" />
              <path d="M80 92q7 5 14 0M106 92q7 5 14 0" fill="none" stroke="#111" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M80 92l-3 3M84 94l-1 4M118 94l1 4M120 92l3 3" stroke="#111" strokeWidth="1.6" strokeLinecap="round" />
              <ellipse cx="80" cy="104" rx="7" ry="4" fill="#ff2e88" opacity=".28" />
              <ellipse cx="120" cy="104" rx="7" ry="4" fill="#ff2e88" opacity=".28" />
              <path d="M92 112q8-4 16 0q-8 7-16 0z" fill="#d81b6e" />
              <path d="M74 40l8-18 9 13 9-19 9 19 9-13 8 18c-16-6-36-6-52 0z" fill="#fff" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="100" cy="22" r="3.2" fill="#ff2e88" />
              <circle cx="68" cy="110" r="3" fill="#fff" />
              <circle cx="132" cy="110" r="3" fill="#fff" />
            </svg>
          </Portrait>
        </div>
        <h1>{c.hosts}</h1>
        <ul className="xr-lines">
          {m.coverLines.map((line, i) => <li key={i} className={`l${i}`}>{line}</li>)}
        </ul>
        <div className="xr-bottom">
          <a className="xr-btn" href="#xr-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
          <span className="xr-barcode" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ width: (i * 5) % 3 + 1 }} />)}</span>
        </div>
      </header>

      <main className="xr-inside">
        <section className="xr-letter">
          <p className="xr-kicker">{t.letterKicker}</p>
          <p className="xr-drop">{m.letter}</p>
          <p className="xr-sign">{c.hosts}</p>
        </section>

        <section className="xr-agenda">
          <h2><span>{t.agendaKicker}</span>{t.agenda}</h2>
          <div className="xr-agenda-head">
            <b>{d.weekday} {d.day} {d.month}</b>
            <span>{c.venue} · {c.address}</span>
            <span className="xr-days">{days > 0 ? t.daysLeft({ count: days }) : t.today}</span>
          </div>
          <ol>
            {m.agenda.map((a) => (
              <li key={a.id}><time>{a.time}</time><b>{a.title}</b><span>{a.text}</span></li>
            ))}
          </ol>
          <div className="xr-row">
            <a className="xr-btn dark" href={directions(`${c.venue}, ${c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            <a className="xr-btn ghost" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="xv.ics">{t.calendar}</a>
          </div>
        </section>

        <section className="xr-qa">
          <h2><span>{t.qaKicker}</span>{t.qa({ name: c.hosts })}</h2>
          <div className="xr-qa-grid">
            {m.qa.map((x, i) => (
              <article key={x.id}>
                <b className="xr-n">{String(i + 1).padStart(2, '0')}</b>
                <h3>{x.q}</h3>
                <p>{x.a}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="xr-dress">
          <div>
            <h2><span>{t.dressKicker}</span>{m.dressCode}</h2>
            <p>{m.dressText}</p>
          </div>
          <div className="xr-gift">
            <h3>{m.giftTitle}</h3>
            <p>{m.giftText}</p>
          </div>
        </section>

        <section className="xr-rsvp" id="xr-rsvp">
          <div>
            <h2><span>{t.rsvpKicker}</span>{t.rsvpTitle}</h2>
            <p>{t.rsvpLine}</p>
            {coming.open && coming.coming.length > 0 && (
              <div className="xr-readers" aria-live="polite">
                <b>{coming.people}</b>
                <span>{t.coming({ count: coming.people })}</span>
                <ul>{coming.coming.slice(-10).reverse().map((r) => <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>)}</ul>
              </div>
            )}
          </div>
          <RsvpForm c={c} w={w} locale={locale} />
        </section>
      </main>

      <div className="xr-tagwrap"><PhotoTag c={c} w={w} className="xr-tag" /></div>

      <footer className="xr-foot">
        <p className="xr-mast small">QUINCE</p>
        <AskHosts c={c} w={w} />
        <p>{m.issue} · {c.hosts}</p>
        {onUnlock && <button type="button" className="xr-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.xr { --pink: #ff2e88; --hot: #e11d74; --ink: #111; --paper: #fff8fb;
  --cel-accent: var(--hot); --cel-ink: var(--ink); --cel-paper: #fff; --cel-line: #f1c9dc; --cel-display: 'Bodoni Moda', Didot, serif; --cel-body: 'Manrope', system-ui, sans-serif; --cel-radius: 0; --cel-radius-btn: 0; --cel-radius-card: 0;
  min-height: 100vh; background: var(--paper); color: var(--ink); font-family: 'Manrope', system-ui, sans-serif; font-size: 17px; line-height: 1.55; overflow-x: hidden; }
.xr * { box-sizing: border-box; }
.xr-cover { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); grid-template-areas: 'top top' 'mast mast' 'lines figure' 'name name' 'bottom bottom'; align-items: center; min-height: min(100vh, 980px); max-width: 820px; margin: 0 auto; padding: 18px clamp(16px, 4vw, 34px) 24px; background: var(--pink); }
.xr-top { grid-area: top; display: flex; justify-content: space-between; font: 800 12px 'Manrope', sans-serif; letter-spacing: .18em; text-transform: uppercase; }
.xr-mast { grid-area: mast; position: relative; z-index: 2; margin: 8px 0 0; font: 900 clamp(90px, 21vw, 168px)/.82 'Bodoni Moda', Didot, serif; letter-spacing: -.04em; text-align: center; color: #fff; }
.xr-mast.small { margin: 0 0 10px; font-size: 54px; line-height: 1; color: var(--hot); }
.xr-figure { grid-area: figure; position: relative; display: grid; place-items: end center; min-height: 320px; align-self: end; }
.xr-figure svg { position: relative; z-index: 1; width: min(300px, 62vw); }
.xr-figure .xr-photo { position: relative; z-index: 1; width: min(320px, 70vw); aspect-ratio: 4 / 5; height: auto; object-fit: cover; filter: contrast(1.05); }
.xr-fifteen { position: absolute; top: -20px; left: 50%; transform: translateX(-50%); font: 900 clamp(220px, 48vw, 380px)/.8 'Bodoni Moda', serif; color: transparent; -webkit-text-stroke: 3px #fff; }
.is-armed .xr-fifteen { animation: xr-in 1.2s cubic-bezier(.2,.8,.2,1) both; }
.is-armed .xr-lines li { animation: xr-in .8s cubic-bezier(.2,.8,.2,1) both; }
.is-armed .xr-lines li.l1 { animation-delay: .15s; } .is-armed .xr-lines li.l2 { animation-delay: .3s; } .is-armed .xr-lines li.l3 { animation-delay: .45s; }
@keyframes xr-in { from { opacity: 0; transform: translate(-50%, 30px); } }
.is-armed .xr-lines li { animation-name: xr-in2; }
@keyframes xr-in2 { from { opacity: 0; transform: translateX(-20px); } }
.xr-cover h1 { grid-area: name; position: relative; z-index: 2; margin: -70px 0 0; font: 400 clamp(76px, 17vw, 140px)/.9 'Playfair Display', serif; font-style: italic; text-align: center; color: #fff; text-shadow: 0 4px 24px rgba(0,0,0,.25); }
.xr-lines { grid-area: lines; position: relative; z-index: 2; display: grid; gap: 16px; margin: 0; padding: 0 12px 0 0; list-style: none; }
.xr-lines li { font: 400 clamp(15px, 2.4vw, 20px)/1.1 'Archivo Black', sans-serif; text-transform: uppercase; }
.xr-lines li.l0 { color: #fff; }
.xr-lines li.l2 { font-size: clamp(22px, 3.4vw, 30px); }
.xr-bottom { grid-area: bottom; display: flex; align-items: end; justify-content: space-between; gap: 14px; margin-top: 18px; }
.xr-barcode { display: flex; gap: 2px; height: 46px; padding: 6px; background: #fff; }
.xr-barcode i { display: block; height: 100%; background: #111; }
.xr-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 10px 24px; border: 2px solid #111; background: #111; color: #fff; font: 800 14px 'Manrope', sans-serif; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; cursor: pointer; }
.xr-btn.ghost { background: transparent; color: #111; }
.xr-btn.dark { background: var(--hot); border-color: var(--hot); }
.xr-inside { max-width: 1080px; margin: 0 auto; padding: 0 clamp(16px, 5vw, 40px); }
.xr-inside section { padding: clamp(44px, 7vw, 80px) 0 0; }
.xr-kicker, .xr h2 span { display: block; margin: 0 0 10px; font: 800 12px 'Manrope', sans-serif; letter-spacing: .24em; text-transform: uppercase; color: var(--hot); }
.xr h2 { margin: 0 0 20px; font: 900 clamp(40px, 6vw, 68px)/.95 'Bodoni Moda', serif; letter-spacing: -.02em; }
.xr-letter { max-width: 760px; margin: 0 auto; }
.xr-drop { margin: 0; font: italic 400 clamp(22px, 3vw, 30px)/1.4 'Playfair Display', serif; }
.xr-drop::first-letter { float: left; margin: 6px 10px 0 0; font: 900 92px/.8 'Bodoni Moda', serif; font-style: normal; color: var(--hot); }
.xr-sign { margin: 14px 0 0; font: 900 18px 'Manrope', sans-serif; letter-spacing: .2em; text-transform: uppercase; }
.xr-agenda-head { display: grid; gap: 2px; padding: 16px 0; border-top: 3px solid #111; border-bottom: 1px solid #111; }
.xr-agenda-head b { font: 900 26px 'Bodoni Moda', serif; }
.xr-agenda-head b::first-letter { text-transform: uppercase; }
.xr-days { font-weight: 800; color: var(--hot); }
.xr-agenda ol { margin: 0; padding: 0; list-style: none; }
.xr-agenda li { display: grid; grid-template-columns: 80px minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: baseline; padding: 14px 0; border-bottom: 1px solid #e8c7d7; }
.xr-agenda time { font: 900 22px 'Bodoni Moda', serif; color: var(--hot); }
.xr-agenda li b { font: 400 22px 'Archivo Black', sans-serif; text-transform: uppercase; }
.xr-agenda li span { color: #555; }
.xr-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.xr-qa-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.xr-qa article { padding: 22px; background: #fff; border-top: 6px solid var(--pink); }
.xr-n { font: 900 46px/1 'Bodoni Moda', serif; color: var(--pink); }
.xr-qa h3 { margin: 6px 0; font: 400 20px 'Archivo Black', sans-serif; text-transform: uppercase; }
.xr-qa p { margin: 0; font: italic 400 20px 'Playfair Display', serif; }
.xr-dress { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 28px; align-items: end; }
.xr-gift { padding: 22px; background: #111; color: #fff; }
.xr-gift h3 { margin: 0 0 6px; font: 400 20px 'Archivo Black', sans-serif; text-transform: uppercase; color: var(--pink); }
.xr-gift p { margin: 0; }
.xr-rsvp { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 32px; align-items: start; }
.xr-readers { margin-top: 18px; padding: 20px; background: var(--pink); }
.xr-readers > b { display: block; font: 900 64px/1 'Bodoni Moda', serif; color: #fff; }
.xr-readers > span { font-weight: 800; }
.xr-readers ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; }
.xr-readers li { padding: 3px 10px; background: #fff; font-weight: 700; font-size: 14px; }
.xr-readers li.is-fresh { animation: xr-fresh 2.4s ease; }
@keyframes xr-fresh { from { background: #111; color: #fff; } }
.xr-rsvp .cel-form { border: 3px solid #111; }
.xr-rsvp .cel-form h3 { font-weight: 900; }
.xr-rsvp .cel-btn { background: #111; border-color: #111; letter-spacing: .14em; text-transform: uppercase; font-size: 14px; }
.xr-tagwrap { max-width: 1080px; margin: 0 auto; padding: clamp(44px, 7vw, 80px) clamp(16px, 5vw, 40px) 0; }
.xr-tag { --cel-line: #111; --cel-radius-card: 0; --cel-radius-btn: 0; border-width: 3px; background: #fff; }
.xr-tag .cel-tag-name { font-weight: 900; color: var(--hot); }
.xr-tag .cel-tag-copy { background: #111; border-color: #111; color: #fff; letter-spacing: .14em; text-transform: uppercase; font-size: 13px; }
.xr-foot { display: grid; justify-items: center; gap: 6px; margin-top: 80px; padding: 40px 20px 100px; border-top: 3px solid #111; text-align: center; }
.xr-foot p { margin: 0; }
.xr-unlock { border: 0; background: none; color: inherit; font: inherit; font-size: 14px; text-decoration: underline; cursor: pointer; }
@media (max-width: 760px) {
  .xr-qa-grid, .xr-dress, .xr-rsvp { grid-template-columns: 1fr; }
  .xr-agenda li { grid-template-columns: 64px 1fr; }
  .xr-agenda li span { grid-column: 2; }
  .xr-cover { grid-template-columns: 1fr; grid-template-areas: 'top' 'mast' 'figure' 'name' 'lines' 'bottom'; }
  .xr-lines { padding: 0; margin-top: 14px; }
  .xr-cover h1 { margin-top: -40px; }
}
@media (prefers-reduced-motion: reduce) { .xr * { animation: none !important; } }
`
