import * as React from 'react'
import { AskHosts, PhotoTag, RsvpForm, copyText, dateParts, directions, calendarFile, time, useArmed, useComing, useNow, daysUntil } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A warm, modern wedding in arches: terracotta, mocha and sand stacked like a doorway with the sun
 * setting inside it, the couple's names written by hand, and copy that talks like they do. The
 * weekend is three arch-topped cards, the practical questions sit in a short FAQ, and the reply
 * card closes the page. Everything is drawn here (no image files).
 */

interface Faq { id: string; q: string; a: string }
type Arch = Celebration & {
  partnerA: string
  partnerB: string
  headline: string
  intro: string
  signature: string
  faq: Faq[]
  giftTitle: string
  giftText: string
  giftLabel: string
  giftValue: string
  giftHolder: string
}

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#b4603f', '--cel-display': "'Fraunces', Georgia, serif" } as React.CSSProperties

/** Stacked arches around a setting sun: the page's doorway. */
function Doorway({ armed, photo }: { armed: boolean; photo?: string }) {
  return (
    <svg className={`ga-door ${armed ? 'is-armed' : ''}`} viewBox="0 0 400 480" aria-hidden="true">
      <defs>
        <linearGradient id="ga-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9bd" />
          <stop offset=".6" stopColor="#eab894" />
          <stop offset="1" stopColor="#d98b66" />
        </linearGradient>
        <clipPath id="ga-inner"><path d="M110 480V250a90 90 0 0 1 180 0v230z" /></clipPath>
      </defs>
      <path d="M20 480V200a180 180 0 0 1 360 0v280z" fill="#e7d3bc" />
      <path d="M50 480V215a150 150 0 0 1 300 0v265z" fill="#c9805e" />
      <path d="M80 480V232a120 120 0 0 1 240 0v248z" fill="#7a4e3c" />
      <path d="M110 480V250a90 90 0 0 1 180 0v230z" fill="url(#ga-sky)" />
      <g clipPath="url(#ga-inner)">
        <circle className="ga-sun" cx="200" cy="330" r="46" fill="#f7e9d4" />
        <path d="M100 392c30-14 62-16 100-6s70 8 100-4v100H100z" fill="#a8654a" opacity=".55" />
        <path d="M100 414c40-10 70-6 104 2s66 6 96-2v70H100z" fill="#6b4434" opacity=".8" />
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${112 + i * 28} 480 L${190 + i * 4} 420`} stroke="#4e3127" strokeWidth="2" opacity=".55" />
        ))}
        {photo && <image href={photo} x="110" y="160" width="180" height="320" preserveAspectRatio="xMidYMid slice" />}
      </g>
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const a = c as Arch
  const t = w.arch
  const armed = useArmed()
  const now = useNow(60000)
  const coming = useComing()
  const [open, setOpen] = React.useState<string | null>(a.faq[0]?.id ?? null)
  const [copied, setCopied] = React.useState(false)
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const days = daysUntil(c.start, now)

  const copyGift = async () => {
    if (await copyText(a.giftValue)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="ga">
      <style>{CSS}</style>
      <header className="ga-hero">
        <div className="ga-hero-art">
          <Doorway armed={armed} photo={c.photo} />
          <p className="ga-names" aria-label={c.hosts}>
            <span>{a.partnerA}</span>
            <i>&amp;</i>
            <span>{a.partnerB}</span>
          </p>
        </div>
        <div className="ga-hero-copy">
          <p className="ga-kicker">{t.kicker}</p>
          <h1>{a.headline}</h1>
          <p className="ga-intro">{a.intro}</p>
          <p className="ga-sign">— {a.signature}</p>
          <div className="ga-when">
            <b>{d.day}<small>{d.monthShort}</small></b>
            <span>{d.weekday} · {time(c.start, locale, tz)}<br />{c.venue}, {c.address.split(',').slice(-1)[0]?.trim()}</span>
          </div>
          <div className="ga-ctas">
            <a className="ga-btn" href="#ga-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
            <span className="ga-days">{days > 0 ? t.daysLeft({ count: days }) : t.today}</span>
          </div>
        </div>
      </header>

      <section className="ga-section">
        <p className="ga-kicker">{t.weekendKicker}</p>
        <h2>{t.weekendTitle}</h2>
        <div className="ga-cards">
          {c.moments.map((m, i) => {
            const md = dateParts(m.start, locale, tz)
            return (
              <article key={m.id} className={`ga-card tone${i % 3}`}>
                <p className="ga-card-day">{md.weekday}</p>
                <b className="ga-card-num">{md.day}</b>
                <h3>{m.title}</h3>
                <p className="ga-card-time">{time(m.start, locale, tz)} · {m.place}</p>
                <p>{m.text}</p>
              </article>
            )
          })}
        </div>
        <div className="ga-row">
          <a className="ga-btn ghost" href={directions(`${c.venue}, ${c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
          <a className="ga-btn ghost" href={calendarFile(c, t.calendarTitle({ hosts: c.hosts }))} download="boda.ics">{t.calendar}</a>
        </div>
      </section>

      <section className="ga-section ga-faq">
        <p className="ga-kicker">{t.faqKicker}</p>
        <h2>{t.faqTitle}</h2>
        <div className="ga-faq-list">
          {a.faq.map((f) => (
            <div key={f.id} className={`ga-q ${open === f.id ? 'open' : ''}`}>
              <button type="button" aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)}>
                {f.q}<i aria-hidden="true">{open === f.id ? '−' : '+'}</i>
              </button>
              {open === f.id && <p>{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="ga-section ga-gift">
        <div>
          <h2>{a.giftTitle}</h2>
          <p>{a.giftText}</p>
        </div>
        <div className="ga-gift-box">
          <small>{a.giftLabel}</small>
          <b>{a.giftValue}</b>
          <span>{a.giftHolder}</span>
          <button type="button" className="ga-btn" onClick={copyGift}>{copied ? t.copied : t.copy}</button>
        </div>
      </section>

      <section className="ga-section ga-rsvp" id="ga-rsvp">
        <RsvpForm c={c} w={w} locale={locale} />
        {coming.open && coming.coming.length > 0 && (
          <aside className="ga-coming" aria-live="polite">
            <p className="ga-hand">{t.coming({ count: coming.people })}</p>
            <ul>
              {coming.coming.slice(-18).reverse().map((r) => (
                <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      <section className="ga-section"><PhotoTag c={c} w={w} className="ga-tag" /></section>

      <footer className="ga-foot">
        <p className="ga-hand big">{t.see}</p>
        <AskHosts c={c} w={w} />
        {onUnlock && <button type="button" className="ga-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.ga-tag { --cel-line: transparent; border-radius: 220px 220px 24px 24px; padding-top: 64px; background: #ead7c2; }
.ga-tag .cel-tag-name { font: italic 400 clamp(32px, 7vw, 46px)/1.1 'Fraunces', serif; color: var(--mocha); }

.ga { --mocha: #5b3b2f; --terra: #b4603f; --sand: #ead9c4; --cream: #f7efe5; --olive: #6f6b45; --ink: #3a2a23;
  --cel-accent: var(--terra); --cel-ink: var(--ink); --cel-paper: #fffaf3; --cel-line: #e5d4c1; --cel-display: 'Fraunces', Georgia, serif; --cel-body: 'Jost', system-ui, sans-serif; --cel-radius: 14px; --cel-radius-card: 220px 220px 24px 24px;
  min-height: 100vh; background: var(--cream); color: var(--ink); font-family: 'Jost', system-ui, sans-serif; font-size: 17px; line-height: 1.55; overflow-x: hidden; }
.ga * { box-sizing: border-box; }
.ga-hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: clamp(20px, 5vw, 72px); align-items: center; max-width: 1180px; margin: 0 auto; padding: clamp(28px, 6vw, 72px) clamp(18px, 5vw, 48px); }
.ga-hero-art { position: relative; }
.ga-door { display: block; width: 100%; max-width: 460px; margin: 0 auto; }
.ga-door.is-armed path, .ga-door.is-armed circle { animation: ga-up 1.1s cubic-bezier(.2,.8,.2,1) both; }
.ga-door.is-armed path:nth-of-type(2) { animation-delay: .12s; }
.ga-door.is-armed path:nth-of-type(3) { animation-delay: .24s; }
.ga-door.is-armed .ga-sun { animation: ga-sun 2.4s cubic-bezier(.2,.8,.2,1) .4s both; }
@keyframes ga-up { from { transform: translateY(40px); opacity: 0; } }
@keyframes ga-sun { from { transform: translateY(70px); } }
.ga-names { position: absolute; left: 0; right: 0; top: 28%; display: grid; justify-items: center; margin: 0; font: 400 clamp(46px, 7vw, 74px)/.85 'Caveat', cursive; color: #fff7ec; text-shadow: 0 2px 14px rgba(91, 59, 47, .45); transform: rotate(-4deg); }
.ga-names i { font: italic 400 .5em 'Fraunces', serif; }
.ga-kicker { margin: 0 0 8px; font-size: 13px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: var(--terra); }
.ga-hero h1 { margin: 0; font: 400 clamp(46px, 7vw, 86px)/.98 'Fraunces', Georgia, serif; font-style: italic; letter-spacing: -.02em; color: var(--mocha); }
.ga-intro { max-width: 480px; margin: 22px 0 0; font-size: 19px; }
.ga-sign { margin: 6px 0 0; font: 400 30px 'Caveat', cursive; color: var(--terra); }
.ga-when { display: flex; align-items: center; gap: 18px; margin-top: 26px; padding: 16px 0; border-top: 1px solid #dcc7b0; border-bottom: 1px solid #dcc7b0; }
.ga-when b { font: 500 clamp(40px, 6vw, 58px)/1 'Fraunces', serif; letter-spacing: -.02em; color: var(--mocha); font-variant-numeric: lining-nums; }
.ga-when b small { display: block; margin-top: 4px; font: 600 13px 'Jost', sans-serif; letter-spacing: .24em; text-transform: uppercase; text-align: center; color: var(--terra); }
.ga-when span { font-size: 15px; line-height: 1.4; }
.ga-when span::first-letter { text-transform: uppercase; }
.ga-ctas { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin-top: 24px; }
.ga-days { font: 400 26px 'Caveat', cursive; color: var(--olive); }
.ga-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 10px 26px; border: 1.5px solid var(--terra); border-radius: 999px; background: var(--terra); color: #fff7ec; font: 600 15px 'Jost', sans-serif; letter-spacing: .04em; text-decoration: none; cursor: pointer; }
.ga-btn.ghost { background: transparent; color: var(--terra); }
.ga-section { max-width: 1180px; margin: 0 auto; padding: clamp(40px, 7vw, 80px) clamp(18px, 5vw, 48px) 0; }
.ga-section h2 { margin: 0 0 26px; font: 400 clamp(34px, 5vw, 52px)/1.05 'Fraunces', serif; font-style: italic; color: var(--mocha); }
.ga-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.ga-card { padding: 54px 24px 26px; border-radius: 200px 200px 22px 22px; text-align: center; }
.ga-card.tone0 { background: var(--sand); }
.ga-card.tone1 { background: var(--terra); color: #fff7ec; }
.ga-card.tone2 { background: #d7c7a3; }
.ga-card-day { margin: 0; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; }
.ga-card-num { display: block; font: 400 72px/1 'Fraunces', serif; font-variant-numeric: lining-nums; }
.ga-card h3 { margin: 6px 0 4px; font: italic 500 28px 'Fraunces', serif; }
.ga-card-time { margin: 0 0 10px; font-weight: 600; font-size: 15px; }
.ga-card p { margin: 0 0 6px; }
.ga-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.ga-faq-list { display: grid; gap: 10px; max-width: 760px; }
.ga-q { border-radius: 18px; background: #fffaf3; border: 1px solid #ead9c4; }
.ga-q button { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 56px; padding: 14px 20px; border: 0; background: none; color: var(--mocha); font: italic 500 22px 'Fraunces', serif; text-align: left; cursor: pointer; }
.ga-q button i { font-style: normal; font-size: 26px; color: var(--terra); }
.ga-q p { margin: 0; padding: 0 20px 18px; }
.ga-gift { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 28px; align-items: center; }
.ga-gift-box { display: grid; justify-items: start; gap: 4px; padding: 26px; border-radius: 22px; background: var(--mocha); color: #f7efe5; }
.ga-gift-box small { font-size: 12px; letter-spacing: .22em; text-transform: uppercase; opacity: .75; }
.ga-gift-box b { font: 500 26px 'Fraunces', serif; letter-spacing: .02em; word-break: break-all; }
.ga-gift-box span { margin-bottom: 12px; opacity: .8; }
.ga-gift-box .ga-btn { background: #f7efe5; color: var(--mocha); border-color: #f7efe5; }
.ga-rsvp { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 28px; align-items: start; }
.ga-rsvp .cel-form { padding-top: 80px; background: #fffaf3; border: 1px solid #ead9c4; }
.ga-rsvp .cel-form h3 { font-style: italic; color: var(--mocha); font-size: 40px; text-align: center; }
.ga-rsvp .cel-kicker, .ga-rsvp .cel-by { text-align: center; }
.ga-coming { position: sticky; top: 20px; padding: 26px; border-radius: 22px; background: var(--sand); }
.ga-hand { margin: 0 0 12px; font: 400 28px/1.1 'Caveat', cursive; color: var(--mocha); }
.ga-hand.big { font-size: 46px; }
.ga-coming ul { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; padding: 0; list-style: none; font: 400 24px 'Caveat', cursive; color: var(--terra); }
.ga-coming li.is-fresh { animation: ga-fresh 2.4s ease; }
@keyframes ga-fresh { from { color: var(--olive); transform: scale(1.15); } }
.ga-foot { display: grid; justify-items: center; gap: 8px; padding: 70px 20px 100px; text-align: center; }
.ga-unlock { border: 0; background: none; color: var(--olive); font: inherit; font-size: 14px; text-decoration: underline; cursor: pointer; }
@media (max-width: 820px) {
  .ga-hero, .ga-gift, .ga-rsvp { grid-template-columns: 1fr; }
  .ga-cards { grid-template-columns: 1fr; }
  .ga-door { max-width: 340px; }
  .ga-coming { position: static; }
}
@media (prefers-reduced-motion: reduce) { .ga * { animation: none !important; } }
`
