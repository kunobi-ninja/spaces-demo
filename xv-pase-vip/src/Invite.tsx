import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, calendarFile, copyText, countdown, dateParts, directions, time, useArmed, useComing, useMyReply, useNow } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A quinceañera as an all-access pass: a holographic ticket that tilts and shines under the
 * guest's finger, a flip countdown, the night's line-up set like a festival poster, and a reply
 * that ends with the guest's own pass (their name, their access number and a code drawn from it).
 */

interface Act { id: string; time: string; title: string; text: string }
type Pass = Celebration & { tagline: string; lineup: Act[]; dressCode: string; dressText: string; giftTitle: string; giftText: string; giftLabel: string; giftValue: string }

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#e0287a', '--cel-display': "'Bricolage Grotesque', system-ui, sans-serif" } as React.CSSProperties

/** A stable number from a text: the pass number and the code's pattern. */
const hash = (text: string) => {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** A square code drawn from the guest's name: decorative, not a real QR. */
function Code({ seed }: { seed: string }) {
  let h = hash(seed)
  const cells: [number, number][] = []
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < 11; x++) {
      const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7)
      if (corner) continue
      h = Math.imul(h ^ (x * 31 + y), 2654435761) >>> 0
      if (h % 3 === 0) cells.push([x, y])
    }
  return (
    <svg className="xp-code" viewBox="0 0 11 11" aria-hidden="true">
      {[[0, 0], [8, 0], [0, 8]].map(([x, y]) => (
        <g key={`${x}${y}`}><rect x={x} y={y} width="3" height="3" fill="currentColor" /><rect x={x + 0.6} y={y + 0.6} width="1.8" height="1.8" fill="#fff" /><rect x={x + 1.1} y={y + 1.1} width=".8" height=".8" fill="currentColor" /></g>
      ))}
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />)}
    </svg>
  )
}

/** The ticket: holographic foil that follows the pointer. */
function Ticket({ title, sub, number, children, owner }: { title: string; sub: string; number: string; children?: React.ReactNode; owner?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 18}deg`)
    el.style.setProperty('--px', `${x * 100}%`)
    el.style.setProperty('--py', `${y * 100}%`)
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  return (
    <div className="xp-ticket" ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <div className="xp-foil" aria-hidden="true" />
      <div className="xp-main">
        <p className="xp-all">ALL ACCESS</p>
        <p className="xp-tt">{title}</p>
        <p className="xp-sub">{sub}</p>
        {children}
      </div>
      <div className="xp-stub">
        {owner ? <Code seed={owner} /> : <span className="xp-bars" aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ width: (i * 7) % 3 + 1 }} />)}</span>}
        <b>Nº {number}</b>
      </div>
    </div>
  )
}

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const p = c as Pass
  const t = w.pass
  const armed = useArmed()
  const now = useNow(1000)
  const coming = useComing()
  const { mine } = useMyReply()
  const [copied, setCopied] = React.useState(false)
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const left = countdown(c.start, now)
  const passNo = (name: string) => String(hash(name) % 900 + 100)

  const copyGift = async () => {
    if (await copyText(p.giftValue)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className={`xp ${armed ? 'is-armed' : ''}`}>
      <style>{CSS}</style>
      <div className="xp-glow" aria-hidden="true"><i /><i /><i /></div>
      <header className="xp-hero">
        <p className="xp-kicker">{t.kicker}</p>
        <h1>
          <span>XV</span>
          <b>{c.hosts}</b>
        </h1>
        <p className="xp-tag">{p.tagline}</p>
        <Ticket title={`XV ${c.hosts.toUpperCase()}`} sub={`${d.day} ${d.monthShort.toUpperCase()} ${d.year} · ${time(c.start, locale, tz)}`} number="015">
          {c.photo && <span className="xp-face"><Portrait c={c} w={w} /></span>}
          <p className="xp-venue">{c.venue}</p>
          <p className="xp-admit">{t.admit}</p>
        </Ticket>
        <p className="xp-hint">{t.tilt}</p>
        <a className="xp-btn" href="#xp-rsvp">{mine ? t.seePass : t.claim}</a>
      </header>

      <section className="xp-count" aria-label={t.countLabel}>
        {([['days', left.days], ['hours', left.hours], ['minutes', left.minutes], ['seconds', left.seconds]] as const).map(([k, v]) => (
          <span key={k}>
            <b>{String(v).padStart(2, '0').split('').map((ch, i) => <em key={`${i}${ch}`}>{ch}</em>)}</b>
            <small>{t.units[k]}</small>
          </span>
        ))}
      </section>

      <section className="xp-section">
        <h2>{t.lineup}</h2>
        <ol className="xp-lineup">
          {p.lineup.map((a) => (
            <li key={a.id}>
              <time>{a.time}</time>
              <b>{a.title}</b>
              <span>{a.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="xp-section xp-grid">
        <article className="xp-card">
          <h3>{t.where}</h3>
          <p className="xp-big">{c.venue}</p>
          <p>{c.address}</p>
          <div className="xp-row">
            <a className="xp-btn small" href={directions(`${c.venue}, ${c.address}`)} target="_blank" rel="noreferrer">{t.directions}</a>
            <a className="xp-btn small ghost" href={calendarFile(c, t.calendarTitle({ name: c.hosts }))} download="xv.ics">{t.calendar}</a>
          </div>
        </article>
        <article className="xp-card xp-dress">
          <h3>{t.dress}</h3>
          <p className="xp-big shine">{p.dressCode}</p>
          <p>{p.dressText}</p>
        </article>
        <article className="xp-card">
          <h3>{p.giftTitle}</h3>
          <p>{p.giftText}</p>
          <p className="xp-alias"><small>{p.giftLabel}</small><b>{p.giftValue}</b></p>
          <button type="button" className="xp-btn small ghost" onClick={copyGift}>{copied ? t.copied : t.copy}</button>
        </article>
      </section>

      <section className="xp-section xp-rsvp" id="xp-rsvp">
        <div>
          <h2>{mine ? t.yourPass : t.claimTitle}</h2>
          <p className="xp-lead">{mine ? (mine.rsvp === 'yes' ? t.passLine : t.missLine) : t.claimLine}</p>
          {mine?.rsvp === 'yes' && (
            <Ticket title={mine.name.toUpperCase()} sub={`XV ${c.hosts.toUpperCase()} · ${d.day} ${d.monthShort.toUpperCase()}`} number={passNo(mine.name)} owner={mine.name}>
              <p className="xp-venue">{mine.plusOne ? t.plusAccess({ name: mine.plusOne }) : t.oneAccess}</p>
            </Ticket>
          )}
          {coming.open && coming.coming.length > 0 && (
            <p className="xp-meter" aria-live="polite"><b>{coming.people}</b> {t.coming({ count: coming.people })}{coming.latest?.kind === 'yes' && <em key={coming.latest.key}> · {t.justJoined({ name: coming.latest.first })}</em>}</p>
          )}
        </div>
        <RsvpForm c={c} w={w} locale={locale} />
      </section>

      <section className="xp-section"><PhotoTag c={c} w={w} className="xp-tagbox" /></section>

      <footer className="xp-foot">
        <AskHosts c={c} w={w} />
        <p>XV · {c.hosts} · {d.year}</p>
        {onUnlock && <button type="button" className="xp-unlock" onClick={onUnlock}>{t.unlock}</button>}
      </footer>
    </div>
  )
}

const CSS = `
.xp { --bg: #0b0a14; --pink: #ff3d8b; --violet: #7b5cff; --cyan: #23d5e8; --text: #f4f1ff;
  --cel-accent: #e0287a; --cel-ink: #1a1526; --cel-paper: #f7f4ff; --cel-line: #dcd4f0; --cel-display: 'Bricolage Grotesque', system-ui, sans-serif; --cel-body: 'Bricolage Grotesque', system-ui, sans-serif; --cel-radius: 12px; --cel-radius-card: 22px;
  position: relative; min-height: 100vh; overflow: hidden; background: var(--bg); color: var(--text); font-family: 'Bricolage Grotesque', system-ui, sans-serif; font-size: 17px; line-height: 1.5; }
.xp * { box-sizing: border-box; }
.xp-glow { position: absolute; inset: 0; pointer-events: none; filter: blur(80px); opacity: .55; }
.xp-glow i { position: absolute; width: 46vw; height: 46vw; border-radius: 50%; }
.xp-glow i:nth-child(1) { left: -10vw; top: -10vw; background: var(--pink); }
.xp-glow i:nth-child(2) { right: -12vw; top: 20vh; background: var(--violet); }
.xp-glow i:nth-child(3) { left: 20vw; top: 120vh; background: var(--cyan); opacity: .6; }
.is-armed .xp-glow i { animation: xp-drift 16s ease-in-out infinite alternate; }
.is-armed .xp-glow i:nth-child(2) { animation-duration: 21s; }
@keyframes xp-drift { to { transform: translate(8vw, 10vh) scale(1.15); } }
.xp-hero { position: relative; z-index: 1; display: grid; justify-items: center; padding: clamp(40px, 8vw, 90px) 18px 30px; text-align: center; }
.xp-kicker { margin: 0; font-family: 'Space Mono', monospace; font-size: 13px; letter-spacing: .3em; color: var(--cyan); }
.xp-hero h1 { display: grid; justify-items: center; margin: 6px 0 0; line-height: .85; }
.xp-hero h1 span { font-size: clamp(70px, 14vw, 150px); font-weight: 800; letter-spacing: -.05em; background: linear-gradient(100deg, var(--pink), var(--violet) 50%, var(--cyan)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.xp-hero h1 b { font-family: 'Bagel Fat One', 'Bricolage Grotesque', sans-serif; font-weight: 400; font-size: clamp(64px, 12vw, 128px); letter-spacing: -.02em; color: #fff; }
.xp-tag { margin: 12px 0 28px; font-size: 19px; opacity: .85; }
.xp-ticket { --rx: 0deg; --ry: 0deg; --px: 50%; --py: 50%; position: relative; display: grid; grid-template-columns: 1fr 120px; width: min(560px, 92vw); border-radius: 20px; background: linear-gradient(135deg, #2a2340, #17132a); box-shadow: 0 30px 70px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.12); overflow: hidden; transform: perspective(900px) rotateX(var(--rx)) rotateY(var(--ry)); transition: transform .25s ease-out; text-align: left; touch-action: pan-y; }
.xp-foil { position: absolute; inset: 0; background: conic-gradient(from 210deg at var(--px) var(--py), rgba(255,61,139,.35), rgba(123,92,255,.35), rgba(35,213,232,.35), rgba(255,226,120,.3), rgba(255,61,139,.35)); mix-blend-mode: screen; opacity: .7; }
.xp-foil::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at var(--px) var(--py), rgba(255,255,255,.45), transparent 40%); }
.xp-main { position: relative; padding: 24px 26px; }
.xp-all { margin: 0; font-family: 'Space Mono', monospace; font-size: 12px; letter-spacing: .3em; color: var(--cyan); }
.xp-tt { margin: 6px 0 0; font-weight: 800; font-size: clamp(28px, 5vw, 40px); line-height: 1; letter-spacing: -.03em; overflow-wrap: anywhere; }
.xp-sub { margin: 8px 0 0; font-family: 'Space Mono', monospace; font-size: 14px; }
.xp-venue { margin: 14px 0 0; font-weight: 700; }
.xp-admit { display: inline-block; margin: 12px 0 0; padding: 4px 10px; border: 1px solid rgba(255,255,255,.4); border-radius: 6px; font-family: 'Space Mono', monospace; font-size: 12px; letter-spacing: .2em; }
.xp-stub { position: relative; display: grid; place-items: center; align-content: center; gap: 8px; padding: 16px 10px; border-left: 2px dashed rgba(255,255,255,.25); background: rgba(255,255,255,.06); }
.xp-stub::before, .xp-stub::after { content: ''; position: absolute; left: -12px; width: 22px; height: 22px; border-radius: 50%; background: var(--bg); }
.xp-stub::before { top: -11px; }
.xp-stub::after { bottom: -11px; }
.xp-stub b { font-family: 'Space Mono', monospace; font-size: 13px; }
.xp-bars { display: flex; gap: 2px; height: 70px; }
.xp-bars i { display: block; height: 100%; background: #fff; }
.xp-code { width: 82px; height: 82px; padding: 6px; border-radius: 8px; background: #fff; color: #111; }
.xp-hint { margin: 14px 0 22px; font-size: 14px; opacity: .6; }
.xp-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 10px 30px; border: 0; border-radius: 999px; background: linear-gradient(100deg, var(--pink), var(--violet)); color: #fff; font: 700 17px 'Bricolage Grotesque', sans-serif; text-decoration: none; cursor: pointer; box-shadow: 0 10px 30px rgba(255,61,139,.35); }
.xp-btn.small { min-height: 44px; padding: 8px 18px; font-size: 15px; box-shadow: none; }
.xp-btn.ghost { background: transparent; box-shadow: inset 0 0 0 2px var(--pink); color: #fff; }
.xp-count { position: relative; z-index: 1; display: flex; justify-content: center; gap: clamp(8px, 3vw, 26px); padding: 26px 12px; }
.xp-count span { display: grid; justify-items: center; gap: 6px; }
.xp-count b { display: flex; gap: clamp(2px, .8vw, 4px); }
.xp-count em { display: grid; place-items: center; width: clamp(26px, 8vw, 56px); height: clamp(40px, 11.5vw, 76px); border-radius: clamp(6px, 2vw, 10px); background: linear-gradient(180deg, #24203a 50%, #1b1830 50%); font: 800 clamp(22px, 6.4vw, 50px) 'Bricolage Grotesque', sans-serif; font-style: normal; font-variant-numeric: tabular-nums; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); animation: xp-flip .5s ease; }
@keyframes xp-flip { from { transform: rotateX(-90deg); } }
.xp-count small { font-family: 'Space Mono', monospace; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; opacity: .7; }
.xp-section { position: relative; z-index: 1; max-width: 1100px; margin: 0 auto; padding: clamp(40px, 7vw, 80px) clamp(18px, 5vw, 40px) 0; }
.xp-section h2 { margin: 0 0 24px; font-weight: 800; font-size: clamp(40px, 7vw, 80px); line-height: .95; letter-spacing: -.04em; text-transform: uppercase; }
.xp-lineup { margin: 0; padding: 0; list-style: none; }
.xp-lineup li { display: grid; grid-template-columns: 90px minmax(0, 1fr) minmax(0, 1fr); align-items: baseline; gap: 16px; padding: 16px 0; border-top: 1px solid rgba(255,255,255,.14); }
.xp-lineup time { font-family: 'Space Mono', monospace; color: var(--cyan); }
.xp-lineup b { font-weight: 800; font-size: clamp(24px, 4vw, 40px); line-height: 1; letter-spacing: -.03em; text-transform: uppercase; }
.xp-lineup li:nth-child(2) b, .xp-lineup li:nth-child(5) b { background: linear-gradient(100deg, var(--pink), var(--cyan)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.xp-lineup span { opacity: .75; }
.xp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.xp-card { padding: 24px; border-radius: 20px; background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); backdrop-filter: blur(6px); }
.xp-card h3 { margin: 0 0 8px; font-family: 'Space Mono', monospace; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; color: var(--cyan); }
.xp-card p { margin: 0 0 10px; }
.xp-big { font-weight: 800; font-size: 28px; line-height: 1.05; letter-spacing: -.02em; }
.xp-big.shine { font-size: 46px; background: linear-gradient(100deg, #fff, #ffd36e, #fff, #b8a6ff, #fff); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: xp-shine 3s linear infinite; }
@keyframes xp-shine { to { background-position: -200% 0; } }
.xp-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.xp-alias { display: grid; }
.xp-alias small { font-family: 'Space Mono', monospace; font-size: 12px; opacity: .7; }
.xp-alias b { font-size: 22px; }
.xp-rsvp { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: start; }
.xp-rsvp h2 { font-size: clamp(36px, 6vw, 64px); }
.xp-lead { margin: 0 0 22px; font-size: 18px; opacity: .85; }
.xp-meter { margin-top: 22px; font-size: 17px; }
.xp-meter b { font-size: 40px; font-weight: 800; color: var(--pink); }
.xp-meter em { font-style: normal; color: var(--cyan); }
.xp-rsvp .cel-form h3 { font-weight: 800; letter-spacing: -.03em; }
.xp-rsvp .cel-btn { background: linear-gradient(100deg, var(--pink), var(--violet)); border: 0; }
.xp-face { float: right; width: 64px; height: 64px; margin: 0 0 8px 12px; border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 3px rgba(255,255,255,.7); }
.xp-tagbox { --cel-line: rgba(255,255,255,.16); --cel-ink: var(--text); --cel-accent: var(--pink); background: rgba(255,255,255,.05); backdrop-filter: blur(6px); }
.xp-tagbox .cel-tag-name { font-weight: 800; letter-spacing: -.03em; background: linear-gradient(100deg, var(--pink), var(--violet) 50%, var(--cyan)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.xp-tagbox .cel-tag-copy { color: #fff; }
.xp-foot { position: relative; z-index: 1; display: grid; justify-items: center; gap: 8px; padding: 70px 20px 96px; text-align: center; font-family: 'Space Mono', monospace; font-size: 13px; }
.xp-foot p { margin: 0; opacity: .7; }
.xp-unlock { border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
@media (max-width: 820px) {
  .xp-grid, .xp-rsvp { grid-template-columns: 1fr; }
  .xp-lineup li { grid-template-columns: 70px 1fr; }
  .xp-lineup span { grid-column: 2; }
  .xp-ticket { grid-template-columns: 1fr 96px; }
  .xp-code { width: 66px; height: 66px; }
}
@media (prefers-reduced-motion: reduce) { .xp * { animation: none !important; } .xp-ticket { transform: none !important; } }
`
