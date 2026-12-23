import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, calendarFile, countdown, dateParts, directions, time, useArmed, useComing, useNow } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A classic gala quinceañera: a violet night sky with silver sparkles and butterflies flying
 * across it, a crown over the XV and her name in script. Below: her words, her parents and
 * godparents, the mass and the party, the dress code, the envelope rain and a live countdown,
 * then the reply (with the surprise choreography question) and who is coming.
 */

type Gala = Celebration & {
  message: string
  parents: string[]
  godparents: string[]
  dressCode: string
  dressText: string
  giftTitle: string
  giftText: string
}

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#a8823d', '--cel-display': "'Cormorant Garamond', Garamond, serif" } as React.CSSProperties

/** A butterfly with flapping wings; `hue` shifts its lilac. */
function Butterfly({ hue = 0, className = '', style }: { hue?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={`xm-fly ${className}`} viewBox="-30 -24 60 48" aria-hidden="true" style={{ ...style, opacity: 1 - Math.abs(hue) / 200 }}>
      <g className="xm-wing l">
        <path d="M-2 -2C-14 -24-30-16-24-2-20 6-8 4-2 0z" fill="url(#xm-foil)" fillOpacity=".22" stroke="url(#xm-foil)" strokeWidth="1.1" />
        <path d="M-2 2C-16 4-22 16-12 18-6 19-3 10-2 4z" fill="url(#xm-foil)" fillOpacity=".14" stroke="url(#xm-foil)" strokeWidth="1.1" />
        <path d="M-6 -6C-14 -14-22 -10-20 -4M-5 -2C-12 -6-18 -4-19 -1" fill="none" stroke="url(#xm-foil)" strokeWidth=".7" />
      </g>
      <g className="xm-wing r">
        <path d="M2 -2C14 -24 30-16 24-2 20 6 8 4 2 0z" fill="url(#xm-foil)" fillOpacity=".22" stroke="url(#xm-foil)" strokeWidth="1.1" />
        <path d="M2 2C16 4 22 16 12 18 6 19 3 10 2 4z" fill="url(#xm-foil)" fillOpacity=".14" stroke="url(#xm-foil)" strokeWidth="1.1" />
        <path d="M6 -6C14 -14 22 -10 20 -4M5 -2C12 -6 18 -4 19 -1" fill="none" stroke="url(#xm-foil)" strokeWidth=".7" />
      </g>
      <defs><linearGradient id="xm-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6e3b0" /><stop offset=".5" stopColor="#c9a45c" /><stop offset="1" stopColor="#8a6a2f" /></linearGradient></defs>
      <path d="M0-8v18" stroke="#d9bb78" strokeWidth="2" strokeLinecap="round" />
      <path d="M0-8-4-15M0-8 4-15" stroke="#d9bb78" strokeWidth=".9" fill="none" />
    </svg>
  )
}

function Crown() {
  return (
    <svg className="xm-crown" viewBox="0 0 120 60" aria-hidden="true">
      <path d="M10 50 18 16 40 34 60 6 80 34 102 16 110 50z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M12 56h96" stroke="currentColor" strokeWidth="2.5" />
      {[18, 60, 102].map((x, i) => <circle key={x} cx={x} cy={i === 1 ? 6 : 16} r="4" fill="currentColor" />)}
    </svg>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const g = c as Gala
  const t = w.gala
  const armed = useArmed()
  const now = useNow(1000)
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const left = countdown(c.start, now)
  const sparkles = React.useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 61) % 100, s: 1 + ((i * 7) % 3), delay: (i % 9) * 0.4 })), [])

  return (
    <div className="xm">
      <style>{CSS}</style>
      <header className={`xm-hero ${armed ? 'is-armed' : ''}`}>
        <div className="xm-sky" aria-hidden="true">
          {sparkles.map((p, i) => <i key={i} style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s * 2, height: p.s * 2, animationDelay: `${p.delay}s` }} />)}
        </div>
        <Butterfly className="f1" />
        <Butterfly className="f2" hue={-20} />
        <Butterfly className="f3" hue={18} />
        <Butterfly className="f4" hue={-8} />
        <div className="xm-hero-in">
          <Crown />
          <p className="xm-mis">{t.myFifteen}</p>
          <h1>{c.hosts}</h1>
          <p className="xm-xv" aria-hidden="true">XV</p>
          <div className="xm-date">
            <span>{d.weekday}</span>
            <b>{d.day}</b>
            <span>{d.month} {d.year}</span>
          </div>
          <a className="xm-btn" href="#xm-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
        </div>
      </header>

      <section className="xm-section xm-words">
        {c.photo && <div className="xm-photo"><Portrait c={c} w={w} /></div>}
        <Butterfly className="xm-small" />
        <blockquote>{g.message}</blockquote>
        <p className="xm-sign">{c.hosts}</p>
      </section>

      <section className="xm-section xm-family">
        <div>
          <h2>{t.parents}</h2>
          {g.parents.map((p) => <p key={p}>{p}</p>)}
        </div>
        <div>
          <h2>{t.godparents}</h2>
          {g.godparents.map((p) => <p key={p}>{p}</p>)}
        </div>
      </section>

      <section className="xm-section">
        <h2 className="xm-h">{t.whenWhere}</h2>
        <div className="xm-moments">
          {c.moments.map((m) => (
            <article key={m.id}>
              <p className="xm-time">{time(m.start, locale, tz)}</p>
              <h3>{m.title}</h3>
              <p><b>{m.place}</b><br />{m.address}</p>
              <p className="xm-soft">{m.text}</p>
              <a className="xm-btn ghost" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            </article>
          ))}
        </div>
        <a className="xm-link" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="xv.ics">{t.calendar}</a>
      </section>

      <section className="xm-count" aria-label={t.countLabel}>
        <p>{t.countLabel}</p>
        <div role="timer">
          {([['days', left.days], ['hours', left.hours], ['minutes', left.minutes], ['seconds', left.seconds]] as const).map(([k, v]) => (
            <span key={k}><b>{String(v).padStart(2, '0')}</b><small>{t.units[k]}</small></span>
          ))}
        </div>
      </section>

      <section className="xm-section xm-two">
        <div>
          <h2 className="xm-h">{t.dress}</h2>
          <p className="xm-big">{g.dressCode}</p>
          <p className="xm-soft">{g.dressText}</p>
        </div>
        <div>
          <h2 className="xm-h">{g.giftTitle}</h2>
          <p className="xm-soft">{g.giftText}</p>
        </div>
      </section>

      <section className="xm-section xm-rsvp" id="xm-rsvp">
        <RsvpForm c={c} w={w} locale={locale} />
        {coming.open && coming.coming.length > 0 && (
          <div className="xm-coming" aria-live="polite">
            <p>{t.coming({ count: coming.people })}</p>
            <ul>{coming.coming.slice(-16).reverse().map((r) => <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>)}</ul>
          </div>
        )}
      </section>

      <section className="xm-tagwrap"><PhotoTag c={c} w={w} className="xm-tag" /></section>

      <footer className="xm-foot">
        <Crown />
        <AskHosts c={c} w={w} />
        <p>{t.thanks}</p>
        {onUnlock && <button type="button" className="xm-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.xm-tagwrap { padding: clamp(48px, 8vw, 80px) 18px 0; }
.xm-tag { --cel-line: rgba(201,164,92,.4); --cel-ink: var(--ink); --cel-accent: var(--gold); background: rgba(255,255,255,.03); }
.xm-tag .cel-tag-name { font-family: 'Cinzel', serif; font-size: max(18px, min(34px, calc(min(100vw, 560px) * 1.05 / var(--len, 14)))); letter-spacing: .02em; background: var(--foil); -webkit-background-clip: text; background-clip: text; color: transparent; }
.xm-photo { width: min(220px, 56vw); aspect-ratio: 1; margin: 0 auto 18px; padding: 6px; border-radius: 50%; background: var(--foil); box-shadow: 0 16px 40px -18px rgba(0,0,0,.7); }
.xm-photo .cel-photo { border-radius: 50%; }

.xm { --night: #08070b; --violet: #efe6d2; --plum: #c9a45c; --gold: #c9a45c; --lilac: #e6cf9c; --silver: #efe9dc; --ink: #f3eee4; --foil: linear-gradient(100deg, #8a6a2f, #e9d29a 30%, #fff4d6 50%, #c9a45c 70%, #8a6a2f);
  --cel-accent: #a8823d; --cel-ink: #1b1712; --cel-paper: #fbf7ef; --cel-line: #e5dac4; --cel-display: 'Cormorant Garamond', serif; --cel-body: 'Cormorant Garamond', serif; --cel-radius: 999px; --cel-radius-card: 24px;
  min-height: 100vh; background: radial-gradient(80% 50% at 50% 0%, #1d1a24 0%, transparent 70%), #0c0b10; color: var(--ink); font-family: 'Cormorant Garamond', serif; font-size: 20px; line-height: 1.5; font-variant-numeric: lining-nums; overflow-x: hidden; }
.xm * { box-sizing: border-box; }
.xm .cel-form { font-size: 18px; }
.xm .cel-form input, .xm .cel-form textarea { border-radius: 14px !important; }
.xm-hero { position: relative; overflow: hidden; min-height: min(100vh, 860px); display: grid; place-items: center; padding: 70px 20px; background: radial-gradient(ellipse at 50% 105%, rgba(201,164,92,.35) 0%, rgba(60,46,22,.35) 30%, transparent 62%), radial-gradient(ellipse at 50% 40%, #17141d 0%, #08070b 75%); color: var(--silver); text-align: center; }
.xm-sky { position: absolute; inset: 0; }
.xm-sky i { position: absolute; border-radius: 50%; background: #f6e3b0; box-shadow: 0 0 8px #e9d29a; opacity: .7; animation: xm-twinkle 3.2s ease-in-out infinite; }
@keyframes xm-twinkle { 50% { opacity: .15; transform: scale(.6); } }
.xm-hero-in { position: relative; z-index: 2; display: grid; justify-items: center; }
.xm-crown { width: 92px; color: #d9bb78; }
.xm-mis { margin: 10px 0 18px; font: 500 15px 'Cinzel', serif; letter-spacing: .4em; text-transform: uppercase; color: var(--lilac); }
.xm-hero h1 { margin: 0; padding: 0 .12em; font: 400 clamp(84px, 16vw, 150px)/1.05 'Great Vibes', cursive; background: var(--foil); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 0 24px rgba(201,164,92,.35)); }
.is-armed .xm-hero h1 { animation: xm-foil 6s ease-in-out infinite alternate; }
@keyframes xm-foil { to { background-position: 100% 0; } }
.xm-xv { margin: 4px 0 0; padding-left: .3em; font: 500 clamp(40px, 6vw, 58px)/1 'Cinzel', serif; letter-spacing: .3em; background: var(--foil); -webkit-background-clip: text; background-clip: text; color: transparent; }
.xm-date { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; width: min(420px, 90vw); margin: 26px 0 30px; font: 500 14px 'Cinzel', serif; letter-spacing: .24em; text-transform: uppercase; }
.xm-date span { padding: 8px 0; border-top: 1px solid rgba(201,164,92,.55); border-bottom: 1px solid rgba(201,164,92,.55); }
.xm-date b { font: 500 60px/1 'Cinzel', serif; color: #fff4d6; }
.xm-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 10px 32px; border: 0; border-radius: 999px; background: var(--foil); background-size: 160% 100%; color: #1b1712; font: 600 14px 'Cinzel', serif; box-shadow: 0 10px 30px -10px rgba(201,164,92,.6); letter-spacing: .2em; text-decoration: none; cursor: pointer; }
.xm-btn.ghost { border: 1px solid var(--gold); background: transparent; color: var(--gold); box-shadow: none; }
.xm-fly { position: absolute; z-index: 1; width: 64px; }
.xm-wing { transform-origin: center; animation: xm-flap .32s ease-in-out infinite alternate; }
.xm-wing.l { transform-origin: 0 0; }
.xm-wing.r { transform-origin: 0 0; }
@keyframes xm-flap { to { transform: scaleX(.25); } }
.xm-fly.f1 { left: 8%; top: 22%; width: 112px; }
.xm-fly.f2 { right: 10%; top: 16%; width: 84px; }
.xm-fly.f3 { left: 14%; bottom: 14%; width: 70px; }
.xm-fly.f4 { right: 16%; bottom: 22%; width: 98px; }
.is-armed .xm-fly.f1 { animation: xm-path1 14s ease-in-out infinite; }
.is-armed .xm-fly.f2 { animation: xm-path2 17s ease-in-out infinite; }
.is-armed .xm-fly.f3 { animation: xm-path2 19s ease-in-out infinite reverse; }
.is-armed .xm-fly.f4 { animation: xm-path1 16s ease-in-out infinite reverse; }
@keyframes xm-path1 { 25% { transform: translate(60px, -40px) rotate(12deg); } 50% { transform: translate(120px, 10px) rotate(-6deg); } 75% { transform: translate(40px, 50px) rotate(8deg); } }
@keyframes xm-path2 { 30% { transform: translate(-70px, 30px) rotate(-10deg); } 60% { transform: translate(-20px, 80px) rotate(6deg); } 85% { transform: translate(30px, 20px) rotate(-4deg); } }
.xm-section { max-width: 980px; margin: 0 auto; padding: clamp(48px, 8vw, 88px) clamp(18px, 5vw, 40px) 0; text-align: center; }
.xm-words blockquote { max-width: 640px; margin: 10px auto 0; font-style: italic; font-size: clamp(24px, 3.2vw, 30px); line-height: 1.45; color: var(--violet); }
.xm-words .xm-small { position: relative; display: block; width: 64px; margin: 0 auto; }
.xm-sign { margin: 10px 0 0; font: 400 46px 'Great Vibes', cursive; color: var(--plum); }
.xm-family { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.xm-family h2, .xm-h { margin: 0 0 16px; font: 500 16px 'Cinzel', serif; letter-spacing: .3em; text-transform: uppercase; color: var(--plum); }
.xm-family p { margin: 0; font-size: 24px; }
.xm-moments { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
.xm-moments article { padding: 34px 24px; border: 1px solid rgba(201,164,92,.45); border-radius: 160px 160px 4px 4px; background: linear-gradient(180deg, rgba(201,164,92,.08), rgba(255,255,255,.02)); }
.xm-time { margin: 0; font: 500 42px/1 'Cinzel', serif; color: var(--plum); }
.xm-moments h3 { margin: 10px 0; font: italic 500 28px 'Cormorant Garamond', serif; }
.xm-moments p { margin: 0 0 10px; }
.xm-soft { color: #b9ad97; font-style: italic; }
.xm-link { display: inline-block; margin-top: 20px; color: var(--plum); font: 600 13px 'Cinzel', serif; letter-spacing: .2em; text-transform: uppercase; }
.xm-count { margin-top: clamp(48px, 8vw, 88px); padding: 44px 20px; border-top: 1px solid rgba(201,164,92,.4); border-bottom: 1px solid rgba(201,164,92,.4); background: radial-gradient(60% 100% at 50% 50%, rgba(201,164,92,.16), transparent); color: #fff4d6; text-align: center; }
.xm-count p { margin: 0 0 14px; font: 500 14px 'Cinzel', serif; letter-spacing: .3em; text-transform: uppercase; color: var(--lilac); }
.xm-count div { display: flex; justify-content: center; gap: clamp(14px, 4vw, 40px); }
.xm-count span { display: grid; min-width: 70px; }
.xm-count b { font: 500 clamp(40px, 7vw, 64px)/1 'Cinzel', serif; font-variant-numeric: tabular-nums lining-nums; }
.xm-count small { font: 500 11px 'Cinzel', serif; letter-spacing: .2em; text-transform: uppercase; opacity: .8; }
.xm-two { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
.xm-big { margin: 0; font: 500 40px 'Cinzel', serif; letter-spacing: .14em; color: var(--violet); }
.xm-rsvp .cel-form { max-width: 600px; margin: 0 auto; text-align: left; box-shadow: 0 0 0 1px rgba(201,164,92,.6), 0 30px 80px -20px rgba(0,0,0,.8); }
.xm-rsvp .cel-form h3 { font-family: 'Great Vibes', cursive; font-size: 50px; color: #8a6a2f; text-align: center; }
.xm-rsvp .cel-kicker, .xm-rsvp .cel-by { text-align: center; font-family: 'Cinzel', serif; }
.xm-coming { max-width: 600px; margin: 26px auto 0; }
.xm-coming p { margin: 0 0 10px; font-style: italic; color: var(--violet); }
.xm-coming ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
.xm-coming li { padding: 4px 14px; border: 1px solid rgba(201,164,92,.45); border-radius: 999px; color: var(--violet); font-size: 17px; }
.xm-coming li.is-fresh { animation: xm-fresh 2.4s ease; }
@keyframes xm-fresh { from { background: var(--gold); color: #1b1712; } }
.xm-foot { display: grid; justify-items: center; gap: 8px; margin-top: 80px; padding: 50px 20px 100px; border-top: 1px solid rgba(201,164,92,.3); background: var(--night); color: var(--silver); text-align: center; }
.xm-foot .cel-ask { color: var(--silver); }
.xm-foot .xm-crown { display: block; width: 60px; margin: 0 auto; }
.xm-unlock { border: 0; background: none; color: var(--lilac); font: inherit; font-size: 15px; text-decoration: underline; cursor: pointer; }
@media (max-width: 680px) {
  .xm-family, .xm-two { grid-template-columns: 1fr; }
  .xm-fly.f1 { left: 2%; top: 10%; }
  .xm-fly.f2 { right: 2%; top: 8%; }
}
@media (prefers-reduced-motion: reduce) { .xm * { animation: none !important; } }
`
