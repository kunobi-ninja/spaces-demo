import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, calendarFile, dateParts, daysUntil, directions, useArmed, useComing, useNow } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A quinceañera as the collector's issue of an international fashion magazine: an ivory cover with
 * a Didone masthead behind her profile, cover lines and a barcode; then the inside pages: the
 * contents, her letter, the night hour by hour, the interview, the dress code, and the reply as a
 * subscription card. Her photo, when the data has one, takes the illustration's place.
 */

interface Item { id: string; time: string; title: string; text: string }
interface QA { id: string; q: string; a: string }
type Mag = Celebration & { city: string; issue: string; coverLines: string[]; letter: string; qa: QA[]; agenda: Item[]; dressCode: string; dressText: string; giftTitle: string; giftText: string }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#b3264f', '--cel-display': "'Bodoni Moda', Didot, serif" } as React.CSSProperties

/** Her profile in black ink, pearls and a rose gown: the cover's art when there is no photo. */
function Profile() {
  return (
    <svg className="xr-profile" viewBox="0 0 330 420" aria-hidden="true">
      <defs>
        <linearGradient id="xr-gown" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9587c" />
          <stop offset="1" stopColor="#8f1d3f" />
        </linearGradient>
      </defs>
      <circle cx="226" cy="78" r="30" fill="#111" />
      <path d="M160 74c-14 6-22 20-20 34 0 6-6 10-10 18-2 4 2 7 6 7-2 3 2 5 1 8-2 3 2 5 1 8-1 4 2 9 8 11 6 2 10 4 10 12 1 18-2 38-6 60-26 8-54 18-76 30-18 10-30 38-36 68l-4 70h290l-4-70c-6-30-16-58-34-70-22-12-48-20-62-28-4-18-6-36-4-54 14-8 26-28 26-50 0-28-22-52-52-54-8 0-14 2-20 4z" fill="#111" />
      <path d="M48 300c40-22 92-16 128 10 36-26 88-32 130-10 8 30 12 62 14 100H34c2-38 6-70 14-100z" fill="url(#xr-gown)" />
      <path d="M78 300c30-10 64-6 98 16M176 316c34-22 70-28 104-18" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10
        return <circle key={i} cx={154 + t * 52} cy={236 + Math.sin(t * Math.PI) * 14} r="3.6" fill="#fbf7f2" />
      })}
      <circle cx="196" cy="156" r="5" fill="#fbf7f2" />
      <path d="M196 146v5" stroke="#fbf7f2" strokeWidth="1.6" />
      <path d="M176 72l6-16 6 12 8-18 7 18 6-12 6 16" fill="none" stroke="#d6b46a" strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const m = c as Mag
  const t = w.mag
  const armed = useArmed()
  const now = useNow(60000)
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const days = daysUntil(c.start, now)
  const [lead, ...lines] = m.coverLines
  const contents = [
    ['xr-letter', t.letterKicker],
    ['xr-agenda', t.agendaTitle],
    ['xr-qa', t.qa({ name: c.hosts })],
    ['xr-style', t.dressKicker],
    ['xr-rsvp', t.rsvpKicker],
  ] as const

  return (
    <div className={`xr ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <header className="xr-cover">
        <div className="xr-top">
          <span>{m.issue}</span>
          <span>{d.month} {d.year} · {m.city}</span>
        </div>
        <p className="xr-mast" aria-hidden="true">XV</p>
        <div className="xr-art">
          <Portrait c={c} w={w} className="xr-photo"><Profile /></Portrait>
        </div>
        <div className="xr-lines">
          <p className="xr-lead"><small>{t.exclusive}</small>{lead}</p>
          {lines.map((line, i) => <p key={i} className={`xr-line l${i}`}>{line}</p>)}
        </div>
        <h1 className="xr-name">{c.hosts}</h1>
        <div className="xr-bottom">
          <a className="xr-cta" href="#xr-rsvp">{coming.mine ? t.seeReply : t.reply} <span aria-hidden="true">→</span></a>
          <span className="xr-barcode" aria-hidden="true">
            <span>{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ width: (i * 7) % 3 + 1 }} />)}</span>
            <small>{d.day} · {d.monthShort} · {d.year}</small>
          </span>
        </div>
      </header>

      <main className="xr-inside">
        <nav className="xr-contents" aria-label={t.inIssue}>
          <p className="xr-kicker">{t.inIssue}</p>
          <ol>
            {contents.map(([id, label], i) => (
              <li key={id}><a href={`#${id}`}><b>{String(4 + i * 6).padStart(2, '0')}</b><span>{label}</span></a></li>
            ))}
          </ol>
        </nav>

        <section className="xr-letter" id="xr-letter">
          <p className="xr-kicker">{t.letterKicker}</p>
          <p className="xr-drop">{m.letter}</p>
          <p className="xr-sign">— {c.hosts}</p>
        </section>

        <section className="xr-agenda" id="xr-agenda">
          <p className="xr-kicker">{t.agendaKicker}</p>
          <h2>{t.agendaTitle}</h2>
          <div className="xr-when">
            <b>{d.weekday} {d.day} {d.month}</b>
            <span>{c.venue} · {c.address}</span>
            <em>{days > 0 ? t.daysLeft({ count: days }) : t.today}</em>
          </div>
          <ol>
            {m.agenda.map((a) => (
              <li key={a.id}><time>{a.time}</time><div><b>{a.title}</b><span>{a.text}</span></div></li>
            ))}
          </ol>
          <div className="xr-row">
            <a className="xr-btn" href={directions(`${c.venue}, ${c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            <a className="xr-btn ghost" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="xv.ics">{t.calendar}</a>
          </div>
        </section>

        <section className="xr-qa" id="xr-qa">
          <p className="xr-kicker">{t.qaKicker}</p>
          <h2>{t.qa({ name: c.hosts })}</h2>
          <div className="xr-qa-list">
            {m.qa.map((x, i) => (
              <article key={x.id}>
                <b className="xr-n">{String(i + 1).padStart(2, '0')}</b>
                <h3>{x.q}</h3>
                <p>“{x.a}”</p>
              </article>
            ))}
          </div>
        </section>

        <section className="xr-style" id="xr-style">
          <p className="xr-kicker">{t.dressKicker}</p>
          <h2>{m.dressCode}</h2>
          <p>{m.dressText}</p>
          <div className="xr-swatches" aria-hidden="true"><i /><i /><i /><i /></div>
          <aside className="xr-gift"><b>{m.giftTitle}</b><span>{m.giftText}</span></aside>
        </section>

        <section className="xr-rsvp" id="xr-rsvp">
          <div className="xr-rsvp-head">
            <p className="xr-kicker">{t.rsvpKicker}</p>
            <h2>{t.rsvpTitle}</h2>
            <p>{t.rsvpLine}</p>
            {coming.open && coming.coming.length > 0 && (
              <div className="xr-readers" aria-live="polite">
                <b>{coming.people}</b>
                <span>{t.coming({ count: coming.people })}</span>
                <ul>{coming.coming.slice(-10).reverse().map((r) => <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>)}</ul>
              </div>
            )}
          </div>
          <div className="xr-card"><RsvpForm c={c} w={w} locale={locale} /></div>
        </section>

        <PhotoTag c={c} w={w} className="xr-tag" />
      </main>

      <footer className="xr-foot">
        <p className="xr-mast small">XV</p>
        <p>{m.issue} · {c.hosts} · {m.city}</p>
        <AskHosts c={c} w={w} />
        {onUnlock && <button type="button" className="xr-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.xr { --ivory: #f5efe7; --paper: #fbf8f3; --ink: #111; --rose: #b3264f; --blush: #ecd3cc; --gold: #b8954a; --muted: #6d6460;
  --cel-accent: var(--rose); --cel-ink: var(--ink); --cel-paper: #fff; --cel-line: #e3d6cc; --cel-display: 'Bodoni Moda', Didot, serif; --cel-body: 'Manrope', system-ui, sans-serif; --cel-radius: 0; --cel-radius-btn: 0; --cel-radius-card: 0;
  min-height: 100vh; background: var(--paper); color: var(--ink); font-family: 'Manrope', system-ui, sans-serif; font-size: 17px; line-height: 1.6; overflow-x: hidden; }
.xr * { box-sizing: border-box; }
.xr-cover { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); grid-template-rows: auto auto 1fr auto auto; grid-template-areas: 'top top' 'mast mast' 'lines art' 'name name' 'bottom bottom'; max-width: 820px; min-height: min(100svh, 1060px); margin: 0 auto; padding: 18px clamp(18px, 4vw, 36px) 22px; overflow: hidden; background: radial-gradient(120% 80% at 70% 60%, #f3dcd4 0%, var(--ivory) 60%); }
.xr-top { grid-area: top; position: relative; z-index: 3; display: flex; justify-content: space-between; gap: 12px; padding-bottom: 8px; border-bottom: 1px solid var(--ink); font: 700 11px 'Manrope', sans-serif; letter-spacing: .22em; text-transform: uppercase; }
.xr-mast { grid-area: mast; position: relative; z-index: 1; margin: 2px 0 0; font: 400 clamp(190px, 46vw, 360px)/.78 'Bodoni Moda', Didot, serif; letter-spacing: -.06em; text-align: center; color: var(--ink); }
.xr-art { grid-area: 2 / 2 / 5 / 3; position: relative; z-index: 2; display: grid; align-items: end; justify-items: end; margin-right: calc(-1 * clamp(18px, 4vw, 36px)); }
.xr-profile { width: min(430px, 100%); height: auto; filter: drop-shadow(0 30px 40px rgba(80, 20, 40, .18)); }
.xr-photo { width: 100%; aspect-ratio: 4 / 5; height: auto; object-fit: cover; }
.is-armed .xr-art { animation: xr-rise 1.4s cubic-bezier(.2,.8,.2,1) both; }
@keyframes xr-rise { from { opacity: 0; transform: translateY(30px); } }
.xr-lines { grid-area: lines; position: relative; z-index: 3; display: grid; align-content: start; gap: 18px; padding: 10px 0 40px; }
.xr-lead { margin: 0; font: italic 400 clamp(24px, 3.6vw, 32px)/1.1 'Playfair Display', serif; }
.xr-lead small { display: block; margin-bottom: 6px; font: 800 11px 'Manrope', sans-serif; font-style: normal; letter-spacing: .26em; text-transform: uppercase; color: var(--rose); }
.xr-line { margin: 0; padding-top: 12px; border-top: 1px solid rgba(17,17,17,.25); font: 700 clamp(13px, 1.8vw, 15px)/1.3 'Manrope', sans-serif; letter-spacing: .12em; text-transform: uppercase; }
.xr-line.l1 { font: 400 clamp(20px, 2.8vw, 26px)/1.15 'Bodoni Moda', serif; letter-spacing: 0; text-transform: none; }
.is-armed .xr-lines > * { animation: xr-in .9s cubic-bezier(.2,.8,.2,1) both; }
.is-armed .xr-lines > :nth-child(2) { animation-delay: .12s; } .is-armed .xr-lines > :nth-child(3) { animation-delay: .24s; } .is-armed .xr-lines > :nth-child(4) { animation-delay: .36s; }
@keyframes xr-in { from { opacity: 0; transform: translateX(-16px); } }
.xr-name { grid-area: name; position: relative; z-index: 3; margin: -0.3em 0 0; font: italic 400 clamp(84px, 17vw, 150px)/.9 'Playfair Display', serif; letter-spacing: -.02em; color: var(--ink); text-shadow: 0 2px 30px rgba(245, 239, 231, .8); }
.xr-bottom { grid-area: bottom; position: relative; z-index: 3; display: flex; align-items: end; justify-content: space-between; gap: 16px; margin-top: 14px; }
.xr-cta { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; padding: 10px 22px; background: var(--ink); color: #fff; font: 700 12px 'Manrope', sans-serif; letter-spacing: .2em; text-transform: uppercase; text-decoration: none; }
.xr-barcode { display: grid; gap: 3px; padding: 6px 8px 4px; background: #fff; }
.xr-barcode > span { display: flex; gap: 2px; height: 40px; }
.xr-barcode i { display: block; height: 100%; background: #111; }
.xr-barcode small { font: 700 9px 'Manrope', sans-serif; letter-spacing: .2em; text-align: center; text-transform: uppercase; }
.xr-inside { max-width: 1040px; margin: 0 auto; padding: 0 clamp(18px, 5vw, 40px); }
.xr-inside > section, .xr-contents { padding-top: clamp(56px, 9vw, 104px); }
.xr-kicker { margin: 0 0 14px; font: 800 11px 'Manrope', sans-serif; letter-spacing: .3em; text-transform: uppercase; color: var(--rose); }
.xr h2 { margin: 0 0 24px; font: 400 clamp(44px, 7vw, 84px)/.95 'Bodoni Moda', serif; letter-spacing: -.03em; }
.xr-contents ol { margin: 0; padding: 0; list-style: none; border-top: 2px solid var(--ink); }
.xr-contents li { border-bottom: 1px solid #ded3ca; }
.xr-contents a { display: grid; grid-template-columns: 64px 1fr auto; align-items: baseline; gap: 16px; padding: 14px 0; color: inherit; text-decoration: none; }
.xr-contents a::after { content: '→'; color: var(--rose); }
.xr-contents b { font: 400 30px 'Bodoni Moda', serif; color: var(--rose); }
.xr-contents span { font: 400 clamp(22px, 3vw, 28px) 'Playfair Display', serif; }
.xr-letter { max-width: 760px; margin: 0 auto; }
.xr-drop { margin: 0; font: italic 400 clamp(24px, 3.2vw, 32px)/1.45 'Playfair Display', serif; }
.xr-drop::first-letter { float: left; margin: 8px 14px 0 0; font: 400 118px/.72 'Bodoni Moda', serif; font-style: normal; color: var(--rose); }
.xr-sign { margin: 22px 0 0; font: 800 12px 'Manrope', sans-serif; letter-spacing: .3em; text-transform: uppercase; }
.xr-when { display: grid; gap: 4px; padding: 18px 0; border-top: 2px solid var(--ink); border-bottom: 1px solid var(--ink); }
.xr-when b { font: 400 30px 'Bodoni Moda', serif; }
.xr-when b::first-letter { text-transform: uppercase; }
.xr-when span { color: var(--muted); }
.xr-when em { font: 800 12px 'Manrope', sans-serif; font-style: normal; letter-spacing: .2em; text-transform: uppercase; color: var(--rose); }
.xr-agenda ol { margin: 0; padding: 0; list-style: none; }
.xr-agenda li { display: grid; grid-template-columns: minmax(120px, 180px) 1fr; align-items: baseline; gap: 20px; padding: 18px 0; border-bottom: 1px solid #ded3ca; }
.xr-agenda time { font: 400 clamp(40px, 6vw, 60px)/1 'Bodoni Moda', serif; letter-spacing: -.03em; font-variant-numeric: lining-nums; }
.xr-agenda li div { display: grid; }
.xr-agenda li b { font: 700 13px 'Manrope', sans-serif; letter-spacing: .22em; text-transform: uppercase; }
.xr-agenda li span { font: italic 400 20px 'Playfair Display', serif; color: var(--muted); }
.xr-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
.xr-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 10px 24px; border: 1px solid var(--ink); background: var(--ink); color: #fff; font: 700 12px 'Manrope', sans-serif; letter-spacing: .2em; text-transform: uppercase; text-decoration: none; }
.xr-btn.ghost { background: transparent; color: var(--ink); }
.xr-qa-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 48px; }
.xr-qa article { padding: 24px 0; border-top: 1px solid var(--ink); }
.xr-n { font: 400 15px 'Bodoni Moda', serif; color: var(--rose); }
.xr-qa h3 { margin: 6px 0 10px; font: 700 13px/1.4 'Manrope', sans-serif; letter-spacing: .2em; text-transform: uppercase; }
.xr-qa p { margin: 0; font: italic 400 clamp(24px, 3vw, 30px)/1.25 'Playfair Display', serif; }
.xr-style { margin: clamp(56px, 9vw, 104px) calc(-1 * clamp(18px, 5vw, 40px)) 0; padding: clamp(48px, 8vw, 88px) clamp(18px, 5vw, 40px) !important; background: var(--ink); color: #fff; text-align: center; }
.xr-style h2 { max-width: 14ch; margin: 0 auto 18px; }
.xr-style > p:not(.xr-kicker) { max-width: 560px; margin: 0 auto; font: italic 400 20px/1.5 'Playfair Display', serif; color: #e9dfd8; }
.xr-style .xr-kicker { color: #e58aa6; }
.xr-swatches { display: flex; justify-content: center; gap: 10px; margin: 28px 0; }
.xr-swatches i { width: 38px; height: 38px; border-radius: 50%; }
.xr-swatches i:nth-child(1) { background: #111; box-shadow: inset 0 0 0 1px rgba(255,255,255,.5); } .xr-swatches i:nth-child(2) { background: #b3264f; } .xr-swatches i:nth-child(3) { background: #ecd3cc; } .xr-swatches i:nth-child(4) { background: linear-gradient(135deg, #b8954a, #f0dca8); }
.xr-gift { display: grid; gap: 4px; max-width: 520px; margin: 0 auto; padding-top: 22px; border-top: 1px solid rgba(255,255,255,.25); }
.xr-gift b { font: 800 11px 'Manrope', sans-serif; letter-spacing: .3em; text-transform: uppercase; color: var(--gold); }
.xr-gift span { color: #e9dfd8; }
.xr-rsvp { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 40px; align-items: start; }
.xr-rsvp-head > p:not(.xr-kicker) { margin: 0; color: var(--muted); }
.xr-readers { margin-top: 26px; padding-top: 18px; border-top: 2px solid var(--ink); }
.xr-readers > b { display: block; font: 400 84px/1 'Bodoni Moda', serif; color: var(--rose); }
.xr-readers > span { font: 700 12px 'Manrope', sans-serif; letter-spacing: .2em; text-transform: uppercase; }
.xr-readers ul { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 14px 0 0; padding: 0; list-style: none; font: italic 400 19px 'Playfair Display', serif; }
.xr-readers li.is-fresh { color: var(--rose); }
.xr-card { position: relative; padding: 10px; background: var(--ivory); }
.xr-card::before { content: ''; position: absolute; inset: 4px; border: 1px dashed #c9b8ad; pointer-events: none; }
.xr-card .cel-form { position: relative; background: #fff; }
.xr-card .cel-form h3 { font-weight: 400; }
.xr-card .cel-btn { background: var(--ink); border-color: var(--ink); letter-spacing: .2em; text-transform: uppercase; font-size: 12px; }
.xr-tag { --cel-line: var(--ink); margin-top: clamp(56px, 9vw, 104px); background: var(--ivory); }
.xr-tag .cel-tag-name { font-family: 'Bodoni Moda', serif; }
.xr-tag .cel-tag-copy { background: var(--ink); border-color: var(--ink); color: #fff; letter-spacing: .2em; text-transform: uppercase; font-size: 12px; }
.xr-foot { display: grid; justify-items: center; gap: 8px; margin-top: 90px; padding: 44px 20px 110px; border-top: 2px solid var(--ink); text-align: center; }
.xr-foot p { margin: 0; font-size: 14px; color: var(--muted); }
.xr-mast.small { margin: 0; font-size: 96px; line-height: .8; color: var(--ink); }
.xr-unlock { border: 0; background: none; color: inherit; font: inherit; font-size: 14px; text-decoration: underline; cursor: pointer; }
@media (max-width: 720px) {
  .xr-cover { grid-template-columns: 1fr 1fr; grid-template-rows: auto auto auto auto auto auto; grid-template-areas: 'top top' 'mast mast' 'art art' 'name name' 'lines lines' 'bottom bottom'; min-height: 0; }
  .xr-art { grid-area: art; justify-items: center; margin: -26vw 0 0; }
  .xr-profile { width: 92vw; max-width: 420px; }
  .xr-photo { width: 86vw; }
  .xr-name { margin-top: -0.62em; text-align: center; }
  .xr-lines { grid-template-columns: 1fr 1fr; gap: 14px 18px; padding: 18px 0 0; border-top: 1px solid var(--ink); }
  .xr-lead { grid-column: 1 / -1; }
  .xr-line { padding-top: 10px; }
  .xr-mast { font-size: 50vw; }
  .xr-lines { gap: 12px; }
  .xr-line { font-size: 11px; letter-spacing: .1em; }
  .xr-line.l1 { font-size: 18px; }
  .xr-lead { font-size: 21px; }
  .xr-name { font-size: 24vw; }
  .xr-qa-list, .xr-rsvp { grid-template-columns: 1fr; }
  .xr-agenda li { grid-template-columns: 96px 1fr; gap: 14px; }
  .xr-agenda time { font-size: 34px; }
}
@media (prefers-reduced-motion: reduce) { .xr * { animation: none !important; } }
`
