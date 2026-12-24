import * as React from 'react'
import { AskHosts, RsvpForm, calendarFile, directions, longDate, time, useArmed, useComing } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A First Communion told like a picture book: a hand-drawn hill with the chapel, the sun, wheat and
 * grapes, and five little doves hidden in the drawing for children to find. Three short pages tell
 * the day in the child's words, then where to go and a family reply that counts adults and children.
 */

interface Page { id: string; title: string; text: string }
type Story = Celebration & { pages: Page[]; game: string; gameDone: string }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#d0703f', '--cel-display': "'Fredoka', system-ui, sans-serif" } as React.CSSProperties

/** Where the five doves hide in the drawing (viewBox 0 0 800 460), and how big each one is. */
const DOVES = [
  { x: 120, y: 70, s: 1, r: -8 },
  { x: 640, y: 120, s: 0.8, r: 10 },
  { x: 470, y: 200, s: 0.6, r: -4 },
  { x: 230, y: 300, s: 0.7, r: 6 },
  { x: 700, y: 330, s: 0.75, r: -12 },
]

function DoveMark({ found }: { found: boolean }) {
  return (
    <g className={found ? 'is-found' : ''}>
      <path d="M-22 4c10-2 18 0 24 4 4-10 12-18 24-24-3 8-4 15-3 20 7-4 14-5 21-4-8 4-15 10-19 16-8 3-17 3-25 0-7 2-14 0-20-4 4-1 8-3 11-5-5-1-9-2-13-3z" fill="#fff" stroke="#3b2f2a" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="20" cy="2" r="1.6" fill="#3b2f2a" />
    </g>
  )
}

function Scene({ found, onFind }: { found: boolean[]; onFind: (i: number) => void }) {
  return (
    <svg className="cc-scene" viewBox="0 0 800 460" role="img" aria-label="">
      <defs>
        <pattern id="cc-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#e9c98f" /></pattern>
      </defs>
      <rect width="800" height="460" fill="#fdf3df" />
      <circle cx="660" cy="80" r="52" fill="#f6c454" stroke="#3b2f2a" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return <path key={i} d={`M${660 + Math.cos(a) * 64} ${80 + Math.sin(a) * 64}L${660 + Math.cos(a) * 82} ${80 + Math.sin(a) * 82}`} stroke="#e5a72f" strokeWidth="5" strokeLinecap="round" />
      })}
      <path d="M0 330C120 250 260 230 400 260s280 10 400-30v230H0z" fill="#a8c686" stroke="#3b2f2a" strokeWidth="3" />
      <path d="M0 380c160-40 300-50 420-20s260 20 380-10v110H0z" fill="#8fb36d" stroke="#3b2f2a" strokeWidth="3" />
      <path d="M0 380c160-40 300-50 420-20s260 20 380-10v110H0z" fill="url(#cc-dots)" opacity=".5" />
      <g transform="translate(340 150)">
        <path d="M0 110V40l50-38 50 38v70z" fill="#fff8ea" stroke="#3b2f2a" strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 2V-34M36-20h28" stroke="#3b2f2a" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 110V76a12 12 0 0 1 24 0v34" fill="#d0703f" stroke="#3b2f2a" strokeWidth="3" />
        <circle cx="50" cy="44" r="10" fill="#9fc1d6" stroke="#3b2f2a" strokeWidth="2.5" />
      </g>
      {[80, 110, 140, 600, 630, 660].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i < 3 ? 350 : 360}) rotate(${i % 2 ? 6 : -6})`}>
          <path d="M0 0v-70" stroke="#b9822f" strokeWidth="3" />
          {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={k % 2 ? 7 : -7} cy={-46 - k * 8} rx="6" ry="10" fill="#e8b456" stroke="#3b2f2a" strokeWidth="1.6" transform={`rotate(${k % 2 ? 30 : -30} ${k % 2 ? 7 : -7} ${-46 - k * 8})`} />)}
        </g>
      ))}
      <g transform="translate(520 330)">
        <path d="M0-40c10 0 16 6 16 6" fill="none" stroke="#3b2f2a" strokeWidth="2.5" />
        {[[0, 0], [14, 0], [28, 0], [7, 12], [21, 12], [14, 24]].map(([x, y], k) => <circle key={k} cx={x} cy={y - 26} r="8" fill="#8a5aa8" stroke="#3b2f2a" strokeWidth="2" />)}
        <path d="M14-42c10-14 26-10 28-2-10 4-18 4-28 2z" fill="#8fb36d" stroke="#3b2f2a" strokeWidth="2" />
      </g>
      {DOVES.map((d, i) => (
        <g key={i} transform={`translate(${d.x} ${d.y}) rotate(${d.r}) scale(${d.s})`}>
          <g className="cc-dove-hit" role="button" tabIndex={0} aria-label={`${i + 1}`} onClick={() => onFind(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onFind(i)}>
            <circle r="62" fill="transparent" />
            <DoveMark found={found[i]} />
          </g>
        </g>
      ))}
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const s = c as Story
  const t = w.story
  const armed = useArmed()
  const coming = useComing()
  const [found, setFound] = React.useState<boolean[]>(() => DOVES.map(() => false))
  const tz = c.timeZone
  const count = found.filter(Boolean).length
  const done = count === DOVES.length
  const find = (i: number) => setFound((f) => f.map((v, k) => (k === i ? true : v)))

  return (
    <div className={`cc ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <header className="cc-hero">
        <p className="cc-kicker">{t.kicker}</p>
        <h1>{c.hosts}</h1>
        <p className="cc-date">{longDate(c.start, locale, tz)} · {time(c.start, locale, tz)}</p>
        <div className="cc-frame">
          <Scene found={found} onFind={find} />
          {done && <div className="cc-confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${(i % 8) * 0.08}s` }} />)}</div>}
        </div>
        <p className="cc-game" aria-live="polite">{done ? s.gameDone : `${s.game} ${t.found({ count, total: DOVES.length })}`}</p>
      </header>

      <main className="cc-book">
        {s.pages.map((p, i) => (
          <section key={p.id} className="cc-page">
            <span className="cc-num">{i + 1}</span>
            <h2>{p.title}</h2>
            <p>{p.text}</p>
          </section>
        ))}

        <section className="cc-where">
          {c.moments.map((m) => (
            <article key={m.id}>
              <h3>{m.title}</h3>
              <p className="cc-time">{time(m.start, locale, tz)}</p>
              <p><b>{m.place}</b><br />{m.address}</p>
              <a className="cc-btn ghost" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            </article>
          ))}
        </section>
        <p className="cc-center"><a className="cc-btn ghost" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="comunion.ics">{t.calendar}</a></p>

        <section className="cc-rsvp" id="cc-rsvp">
          <RsvpForm c={c} w={w} locale={locale} />
          {coming.open && coming.coming.length > 0 && (
            <div className="cc-coming" aria-live="polite">
              <p>{t.coming({ count: coming.people })}</p>
              <ul>{coming.coming.slice(-12).reverse().map((r) => <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>)}</ul>
            </div>
          )}
        </section>
      </main>

      <footer className="cc-foot">
        <p>{t.thanks}</p>
        <AskHosts c={c} w={w} />
        {onUnlock && <button type="button" className="cc-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.cc { --paper: #fdf3df; --ink: #3b2f2a; --orange: #d0703f; --green: #6f9a52; --blue: #9fc1d6;
  --cel-accent: var(--orange); --cel-ink: var(--ink); --cel-paper: #fffaf0; --cel-line: #e7d3ad; --cel-display: 'Fredoka', system-ui, sans-serif; --cel-body: 'Fredoka', system-ui, sans-serif; --cel-radius: 16px; --cel-radius-card: 28px;
  min-height: 100vh; background: #f6e7c8; color: var(--ink); font-family: 'Fredoka', system-ui, sans-serif; font-size: 18px; line-height: 1.5; }
.cc * { box-sizing: border-box; }
.cc-hero { max-width: 980px; margin: 0 auto; padding: clamp(30px, 6vw, 60px) clamp(14px, 4vw, 30px) 10px; text-align: center; }
.cc-kicker { margin: 0; font: 400 28px 'Gochi Hand', cursive; color: var(--green); }
.cc-hero h1 { margin: 0; font-weight: 600; font-size: clamp(64px, 13vw, 120px); line-height: .95; color: var(--orange); text-shadow: 3px 3px 0 var(--ink); -webkit-text-stroke: 2px var(--ink); letter-spacing: .01em; }
.cc-date { margin: 10px 0 20px; font-weight: 500; font-size: 20px; }
.cc-date::first-letter { text-transform: uppercase; }
.cc-frame { position: relative; overflow: hidden; border: 4px solid var(--ink); border-radius: 26px; box-shadow: 8px 8px 0 var(--ink); background: var(--paper); }
.cc-scene { display: block; width: 100%; }
.cc-dove-hit { cursor: pointer; outline: none; }
.cc-dove-hit:focus-visible circle { stroke: var(--orange); stroke-width: 4; }
.cc-dove-hit .is-found path { fill: #ffe8a3; }
.cc-dove-hit .is-found { animation: cc-pop .5s ease; transform-origin: center; }
@keyframes cc-pop { 50% { transform: scale(1.5); } }
.is-armed .cc-scene > circle { animation: cc-sun 6s ease-in-out infinite alternate; transform-origin: 660px 80px; }
@keyframes cc-sun { to { transform: scale(1.06); } }
.cc-game { margin: 16px 0 0; font: 400 24px 'Gochi Hand', cursive; }
.cc-confetti i { position: absolute; top: -10px; width: 10px; height: 16px; border-radius: 3px; background: var(--orange); animation: cc-fall 1.8s ease-in forwards; }
.cc-confetti i:nth-child(3n) { background: var(--green); }
.cc-confetti i:nth-child(4n) { background: #f6c454; }
@keyframes cc-fall { to { transform: translateY(520px) rotate(540deg); } }
.cc-book { max-width: 860px; margin: 0 auto; padding: 20px clamp(14px, 4vw, 30px) 0; }
.cc-page { position: relative; margin-top: 34px; padding: 28px 28px 24px 74px; border: 3px solid var(--ink); border-radius: 24px; background: var(--paper); box-shadow: 6px 6px 0 var(--ink); }
.cc-page:nth-child(2) { transform: rotate(-.8deg); }
.cc-page:nth-child(3) { transform: rotate(.6deg); }
.cc-num { position: absolute; left: 18px; top: 22px; display: grid; place-items: center; width: 40px; height: 40px; border: 3px solid var(--ink); border-radius: 50%; background: var(--orange); color: #fff; font-weight: 600; }
.cc-page h2 { margin: 0 0 6px; font-weight: 600; font-size: 28px; }
.cc-page p { margin: 0; font-size: 19px; }
.cc-where { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-top: 40px; }
.cc-where article { padding: 24px; border: 3px solid var(--ink); border-radius: 24px; background: #fff; text-align: center; }
.cc-where h3 { margin: 0; font: 400 30px 'Gochi Hand', cursive; color: var(--green); }
.cc-time { margin: 0; font-weight: 600; font-size: 40px; color: var(--orange); }
.cc-where p { margin: 0 0 12px; }
.cc-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 8px 20px; border: 3px solid var(--ink); border-radius: 999px; background: var(--orange); color: #fff; font: 600 16px 'Fredoka', sans-serif; text-decoration: none; box-shadow: 3px 3px 0 var(--ink); }
.cc-btn.ghost { background: #fff; color: var(--ink); }
.cc-center { margin: 22px 0 0; text-align: center; }
.cc-rsvp { margin-top: 44px; }
.cc-rsvp .cel-form { border: 3px solid var(--ink); box-shadow: 8px 8px 0 var(--ink); }
.cc-rsvp .cel-form h3 { font-weight: 600; color: var(--orange); }
.cc-rsvp .cel-btn { border: 3px solid var(--ink); box-shadow: 3px 3px 0 var(--ink); }
.cc-coming { margin-top: 24px; text-align: center; }
.cc-coming p { margin: 0 0 10px; font: 400 24px 'Gochi Hand', cursive; }
.cc-coming ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
.cc-coming li { padding: 4px 12px; border: 2px solid var(--ink); border-radius: 999px; background: #fff; font-weight: 500; }
.cc-coming li.is-fresh { animation: cc-fresh 2.4s ease; }
@keyframes cc-fresh { from { background: #f6c454; } }
.cc-foot { display: grid; justify-items: center; gap: 8px; padding: 60px 20px 100px; text-align: center; font: 400 26px 'Gochi Hand', cursive; }
.cc-foot .cel-ask { font-family: 'Fredoka', sans-serif; }
.cc-unlock { border: 0; background: none; color: inherit; font: 500 15px 'Fredoka', sans-serif; text-decoration: underline; cursor: pointer; }
@media (max-width: 560px) { .cc-page { padding-left: 24px; padding-top: 70px; } }
@media (prefers-reduced-motion: reduce) { .cc * { animation: none !important; } .cc-page { transform: none !important; } }
`
