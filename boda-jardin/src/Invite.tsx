import * as React from 'react'
import { AskHosts, PhotoTag, Portrait, RsvpForm, startMusic, calendarFile, copyText, countdown, dateParts, directions, time, useArmed, useComing, useNow } from '../../lib/celebration'
import type { Celebration, InvitationProps } from '../../lib/celebration'

/*
 * A classic garden wedding: an ivory envelope lined with eucalyptus opens to a letterpress card,
 * then the invitation unfolds as one long sheet of paper (the day, the night's programme, the
 * dress code, the gift details, where to stay) with the reply card at the end. The eucalyptus is
 * drawn here as soft watercolour leaves, so there are no image files to change.
 */

interface Program { id: string; time: string; title: string; text: string }
interface Stay { id: string; name: string; distance: string; text: string }
type Garden = Celebration & {
  partnerA: string
  partnerB: string
  families: string
  welcome: string
  program: Program[]
  dressCode: string
  dressText: string
  dressColors: string[]
  giftTitle: string
  giftText: string
  giftLabel: string
  giftValue: string
  giftHolder: string
  stays: Stay[]
}

/** A small seeded random, so each branch keeps its shape between renders. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

/** A eucalyptus branch: a curved stem with paired, rounded leaves in layered watercolour greens. */
export function Eucalyptus({ seed = 3, leaves = 11, flip = false, className = '' }: { seed?: number; leaves?: number; flip?: boolean; className?: string }) {
  const r = rng(seed)
  const id = `eu${seed}`
  // The stem: a gentle curve from left to right; leaves sit in pairs along it, smaller towards the tip.
  const stem = (t: number) => ({ x: 16 + t * 268, y: 128 - Math.sin(t * Math.PI * 0.85) * 66 + t * 8 })
  const pts = Array.from({ length: leaves }, (_, i) => {
    const t = (Math.floor(i / 2) + 0.5) / Math.ceil(leaves / 2)
    const p = stem(t)
    const q = stem(Math.min(1, t + 0.02))
    const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
    const side = i % 2 ? 1 : -1
    const size = 17 - t * 7 + r() * 4
    return { x: p.x, y: p.y, angle: angle + side * (58 + r() * 16), size, shade: r(), side }
  })
  return (
    <svg className={`gj-euc ${className}`} viewBox="0 0 300 200" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c3d0c4" />
          <stop offset="1" stopColor="#8ea594" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a9bcae" />
          <stop offset="1" stopColor="#6f8a78" />
        </linearGradient>
        <filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation=".45" />
        </filter>
      </defs>
      <path d={`M${stem(0).x} ${stem(0).y} ${Array.from({ length: 12 }, (_, i) => { const p = stem((i + 1) / 12); return `L${p.x.toFixed(1)} ${p.y.toFixed(1)}` }).join(' ')}`} fill="none" stroke="#9a8a6c" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`} filter={`url(#${id}f)`}>
          <path d={`M0 0 L ${p.size * 0.55} 0`} stroke="#9a8a6c" strokeWidth="1" opacity=".7" />
          <ellipse cx={p.size * 1.35} cy="0" rx={p.size} ry={p.size * 0.78} fill={`url(#${id}${p.shade > 0.45 ? 'a' : 'b'})`} opacity={0.82} stroke="#6f8a78" strokeOpacity=".25" strokeWidth=".8" />
          <path d={`M${p.size * 0.4} 0 Q ${p.size * 1.3} ${p.side * 1.5} ${p.size * 2.2} 0`} fill="none" stroke="#f4f1e8" strokeWidth=".7" opacity=".55" />
        </g>
      ))}
    </svg>
  )
}

function Icon({ name }: { name: 'church' | 'glasses' | 'pin' | 'calendar' | 'copy' | 'bed' }) {
  const paths: Record<string, React.ReactNode> = {
    church: <><path d="M24 4v8M20 8h8M14 22l10-8 10 8v20H14z" /><path d="M21 42v-9a3 3 0 0 1 6 0v9M8 42h32" /></>,
    glasses: <><path d="M14 6h8l-1 12a3 3 0 0 1-6 0zM26 6h8l-1 12a3 3 0 0 1-6 0z" /><path d="M18 21v15M30 21v15M13 37h10M25 37h10" /></>,
    pin: <><path d="M24 43s-13-13-13-23a13 13 0 0 1 26 0c0 10-13 23-13 23z" /><circle cx="24" cy="20" r="4.5" /></>,
    calendar: <><rect x="7" y="10" width="34" height="31" rx="3" /><path d="M7 18h34M16 6v8M32 6v8" /></>,
    copy: <><rect x="15" y="15" width="24" height="26" rx="3" /><path d="M33 15V9a2 2 0 0 0-2-2H11a2 2 0 0 0-2 2v24a2 2 0 0 0 2 2h4" /></>,
    bed: <><path d="M6 36V12M6 28h36v8M42 28v-6a5 5 0 0 0-5-5H22v11" /><circle cx="14" cy="22" r="4" /></>,
  }
  return <svg className="gj-icon" viewBox="0 0 48 48" aria-hidden="true">{paths[name]}</svg>
}

/** What the hosts' dashboard takes from this design. */
export const theme = { '--cel-accent': '#4f6a56', '--cel-display': "'Cormorant Garamond', Garamond, serif" } as React.CSSProperties

export function Invite({ c, w, locale, onUnlock }: InvitationProps) {
  const g = c as Garden
  const t = w.garden
  const armed = useArmed()
  const now = useNow(1000)
  const [stage, setStage] = React.useState<'envelope' | 'opening' | 'card'>(armed ? 'envelope' : 'card')
  const [copied, setCopied] = React.useState(false)
  const coming = useComing()
  const tz = c.timeZone
  const d = dateParts(c.start, locale, tz)
  const left = countdown(c.start, now)
  const top = React.useRef<HTMLDivElement>(null)

  const open = () => {
    if (stage !== 'envelope') return
    startMusic()
    setStage('opening')
    setTimeout(() => {
      setStage('card')
      top.current?.scrollIntoView({ block: 'start' })
    }, 2100)
  }
  const copyGift = async () => {
    if (await copyText(g.giftValue)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="gj" ref={top}>
      <style>{CSS}</style>
      {stage !== 'card' && (
        <section className={`gj-opener ${stage}`} aria-label={t.openerLabel}>
          <p className="gj-to">{t.envelopeTo}</p>
          <button type="button" className="gj-envelope" onClick={open} aria-label={t.open}>
            <span className="gj-env-back" />
            <span className="gj-env-card">
              <Eucalyptus seed={5} leaves={9} className="gj-env-euc" />
              <b>{g.partnerA} <i>&amp;</i> {g.partnerB}</b>
              <small>{d.day} · {d.monthShort} · {d.year}</small>
            </span>
            <span className="gj-env-front" />
            <span className="gj-env-flap"><span className="gj-env-liner"><Eucalyptus seed={9} leaves={8} /></span></span>
            <span className="gj-env-seal" aria-hidden="true">{g.partnerA.slice(0, 1)}<i>·</i>{g.partnerB.slice(0, 1)}</span>
          </button>
          <p className="gj-hint">{t.open}</p>
          <button type="button" className="gj-skip" onClick={() => setStage('card')}>{t.skip}</button>
        </section>
      )}

      {stage === 'card' && (
        <main className="gj-paper">
          <header className="gj-hero">
            <Eucalyptus seed={3} leaves={12} className="gj-hero-euc left" />
            <Eucalyptus seed={7} leaves={12} flip className="gj-hero-euc right" />
            <p className="gj-families">{g.families}</p>
            <h1>
              <span>{g.partnerA}</span>
              <i>&amp;</i>
              <span>{g.partnerB}</span>
            </h1>
            {c.photo && <div className="gj-portrait"><Portrait c={c} w={w} /></div>}
            <p className="gj-welcome">{g.welcome}</p>
            <div className="gj-date" aria-label={`${d.weekday} ${d.day} ${d.month} ${d.year}, ${time(c.start, locale, tz)}`}>
              <span>{d.weekday}</span>
              <b>{d.day}</b>
              <span>{d.month} · {d.year}</span>
            </div>
            <p className="gj-at">{time(c.start, locale, tz)} · {c.venue}</p>
            <div className="gj-count" role="timer" aria-label={t.countdownLabel({ days: left.days })}>
              {([['days', left.days], ['hours', left.hours], ['minutes', left.minutes], ['seconds', left.seconds]] as const).map(([k, v]) => (
                <span key={k}><b>{String(v).padStart(2, '0')}</b><small>{t.units[k]}</small></span>
              ))}
            </div>
            <a className="gj-cta" href="#gj-rsvp">{coming.mine ? t.seeReply : t.reply}</a>
          </header>

          <section className="gj-section">
            <h2>{t.whereTitle}</h2>
            <div className="gj-places">
              {c.moments.map((m) => (
                <article key={m.id} className="gj-place">
                  <Icon name={m.id === c.moments[0].id ? 'church' : 'glasses'} />
                  <h3>{m.title}</h3>
                  <p className="gj-time">{time(m.start, locale, tz)}</p>
                  <p><b>{m.place}</b><br />{m.address}</p>
                  <p className="gj-soft">{m.text}</p>
                  <div className="gj-actions">
                    <a className="gj-btn" href={directions(`${m.place}, ${m.address ?? c.address}`)} target="_blank" rel="noreferrer"><Icon name="pin" />{t.directions}</a>
                  </div>
                </article>
              ))}
            </div>
            <a className="gj-btn ghost wide" href={calendarFile(c, t.calendarTitle({ hosts: c.hosts }))} download="boda.ics"><Icon name="calendar" />{t.calendar}</a>
          </section>

          <section className="gj-section">
            <h2>{t.programTitle}</h2>
            <ol className="gj-program">
              {g.program.map((p) => (
                <li key={p.id}>
                  <time>{p.time}</time>
                  <span><b>{p.title}</b>{p.text}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="gj-section gj-two">
            <div>
              <h2>{t.dressTitle}</h2>
              <p className="gj-dress">{g.dressCode}</p>
              <p className="gj-soft">{g.dressText}</p>
              <ul className="gj-swatches" aria-label={t.palette}>
                {g.dressColors.map((color) => <li key={color} style={{ background: color }} />)}
              </ul>
            </div>
            <div>
              <h2>{g.giftTitle}</h2>
              <p className="gj-soft">{g.giftText}</p>
              <div className="gj-gift">
                <span>{g.giftLabel}</span>
                <b>{g.giftValue}</b>
                <small>{g.giftHolder}</small>
                <button type="button" className="gj-btn" onClick={copyGift}><Icon name="copy" />{copied ? t.copied : t.copy}</button>
              </div>
            </div>
          </section>

          <section className="gj-section">
            <h2>{t.staysTitle}</h2>
            <div className="gj-stays">
              {g.stays.map((s) => (
                <article key={s.id}>
                  <Icon name="bed" />
                  <span><b>{s.name}</b><small>{s.distance}</small>{s.text}</span>
                </article>
              ))}
            </div>
          </section>

          <section className="gj-section gj-rsvp" id="gj-rsvp">
            <Eucalyptus seed={13} leaves={10} className="gj-rsvp-euc" />
            <RsvpForm c={c} w={w} locale={locale} />
            {coming.open && coming.coming.length > 0 && (
              <div className="gj-coming" aria-live="polite">
                <p>{t.coming({ count: coming.people })}</p>
                <ul>
                  {coming.coming.slice(-14).reverse().map((r) => (
                    <li key={r.id} className={coming.fresh.has(r.id) ? 'is-fresh' : ''}>{r.id === coming.actorId ? t.you : r.first}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="gj-section"><PhotoTag c={c} w={w} className="gj-tag" /></section>

          <footer className="gj-foot">
            <AskHosts c={c} w={w} />
            <p className="gj-mono">{g.partnerA.slice(0, 1)} <i>&amp;</i> {g.partnerB.slice(0, 1)}</p>
            <p>{t.thanks}</p>
            {onUnlock && <button type="button" className="gj-unlock" onClick={onUnlock}>{t.unlock}</button>}
          </footer>
        </main>
      )}
    </div>
  )
}

const CSS = `
.gj-portrait { width: min(240px, 60vw); aspect-ratio: 4 / 5; margin: 22px auto 4px; padding: 8px; border: 1px solid #c9b27c; border-radius: 50%; }
.gj-portrait .cel-photo { border-radius: 50%; }
.gj-tag { --cel-line: #c9b27c; background: #fffdf7; }
.gj-tag .cel-tag-name { font-family: 'Cormorant Garamond', serif; font-style: italic; font-weight: 500; color: #4f6a56; }
.gj-tag .cel-tag-kicker { color: #9a8350; }

.gj { --ink: #3d3a33; --sage: #6f8a73; --sage-deep: #4f6a56; --gold: #b39a68; --paper: #fbf8f1; --line: #e3dccd;
  --cel-accent: var(--sage-deep); --cel-ink: var(--ink); --cel-paper: #fffdf8; --cel-line: var(--line); --cel-display: 'Cormorant Garamond', Garamond, serif; --cel-body: 'Cormorant Garamond', Garamond, serif; --cel-radius: 4px; --cel-radius-btn: 2px; --cel-radius-card: 6px;
  min-height: 100vh; background: #efe9dc; color: var(--ink); font-family: 'Cormorant Garamond', Garamond, serif; font-size: 19px; line-height: 1.5; font-variant-numeric: lining-nums; }
.gj * { box-sizing: border-box; }
.gj-opener { min-height: 100vh; display: grid; place-items: center; align-content: center; gap: 22px; padding: 40px 16px; background: radial-gradient(ellipse at 50% 30%, #f6f1e5, #e6dcc8); text-align: center; }
.gj-to { margin: 0; font-size: 14px; letter-spacing: .3em; text-transform: uppercase; color: var(--sage-deep); }
.gj-hint { margin: 0; font-style: italic; color: #7a705f; }
.gj-skip { border: 0; background: none; color: #7a705f; font: inherit; font-size: 15px; text-decoration: underline; cursor: pointer; }
.gj-envelope { position: relative; width: min(440px, 86vw); aspect-ratio: 1.45; border: 0; padding: 0; background: none; cursor: pointer; perspective: 1200px; }
.gj-env-back, .gj-env-front, .gj-env-flap { position: absolute; left: 0; width: 100%; }
.gj-env-back { inset: 0; border-radius: 6px; background: #e9e0cd; box-shadow: 0 24px 50px rgba(77, 64, 40, .25); }
.gj-env-front { bottom: 0; height: 100%; border-radius: 6px; background: linear-gradient(160deg, #f8f3e8, #efe7d6); clip-path: polygon(0 34%, 50% 66%, 100% 34%, 100% 100%, 0 100%); z-index: 3; }
.gj-env-flap { top: 0; height: 64%; transform-origin: top; z-index: 4; transition: transform .9s cubic-bezier(.6,.1,.3,1), z-index 0s .45s; }
.gj-env-flap::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, #f3ecdd, #e7dcc6); clip-path: polygon(0 0, 100% 0, 50% 100%); }
.gj-env-liner { position: absolute; inset: 8px 10px 22px; clip-path: polygon(0 0, 100% 0, 50% 100%); background: #f1ece0; overflow: hidden; opacity: 0; transition: opacity .2s .45s; }
.gj-env-liner .gj-euc { width: 120%; margin: -6% -10%; opacity: .85; }
.gj-env-seal { position: absolute; z-index: 5; left: 50%; top: 58%; width: 78px; height: 78px; display: flex; align-items: center; justify-content: center; margin: -39px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #a4b9a2, #5d7963 70%); color: #f7f3ea; font: 500 22px 'Great Vibes', cursive; box-shadow: 0 4px 10px rgba(40, 60, 40, .35), inset 0 0 0 3px rgba(255,255,255,.18); transition: opacity .3s, transform .4s; }
.gj-env-seal i { font-style: normal; margin: 0 1px; }
.gj-env-seal { white-space: nowrap; font-size: 26px; letter-spacing: -.02em; }
.gj-env-card { position: absolute; z-index: 2; left: 7%; right: 7%; top: 8%; height: 84%; display: grid; place-items: center; align-content: center; gap: 4px; background: #fffdf8; border-radius: 3px; box-shadow: 0 2px 8px rgba(0,0,0,.08); opacity: 0; transition: transform 1s cubic-bezier(.3,.8,.3,1) .6s, opacity .2s .4s; }
.opening .gj-env-card { opacity: 1; }
.gj-env-card b, .gj-env-card small { opacity: 0; transition: opacity .4s .9s; }
.opening .gj-env-card b, .opening .gj-env-card small { opacity: 1; }
.gj-env-card b { font: 400 40px 'Great Vibes', cursive; color: var(--ink); }
.gj-env-card b i { font-family: 'Cormorant Garamond', serif; font-size: 26px; }
.gj-env-card small { letter-spacing: .25em; text-transform: uppercase; font-size: 12px; color: var(--sage-deep); }
.gj-env-euc { position: absolute; top: -6%; width: 60%; opacity: .9; }
.opening .gj-env-flap { transform: rotateX(180deg); z-index: 1; }
.opening .gj-env-liner { opacity: 1; }
.opening .gj-env-seal { opacity: 0; transform: scale(.6); }
.opening .gj-env-card { transform: translateY(-58%); }
.gj-paper { position: relative; width: min(860px, 100%); margin: 0 auto; padding: 0 0 40px; background: var(--paper); box-shadow: 0 0 60px rgba(80, 66, 40, .12); animation: gj-rise 1s ease both; }
@keyframes gj-rise { from { opacity: 0; transform: translateY(16px); } }
.gj-hero { position: relative; overflow: hidden; padding: clamp(90px, 14vw, 140px) 24px 56px; text-align: center; border-bottom: 1px solid var(--line); }
.gj-hero-euc { position: absolute; top: -20px; width: min(360px, 52%); }
.gj-hero-euc.left { left: -40px; transform: rotate(-8deg); }
.gj-hero-euc.right { right: -40px; transform: rotate(8deg); }
.gj-families { margin: 0; font-size: 15px; letter-spacing: .32em; text-transform: uppercase; color: var(--sage-deep); }
.gj-hero h1 { display: grid; justify-items: center; margin: 14px 0 6px; font: 400 clamp(64px, 12vw, 112px)/.95 'Great Vibes', cursive; color: var(--ink); }
.gj-hero h1 i { font: italic 400 clamp(30px, 5vw, 44px)/1.2 'Cormorant Garamond', serif; color: var(--gold); }
.gj-welcome { max-width: 460px; margin: 8px auto 0; font-size: 21px; font-style: italic; }
.gj-date { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; max-width: 420px; margin: 30px auto 6px; text-transform: uppercase; letter-spacing: .24em; font-size: 14px; }
.gj-date span { padding: 8px 0; border-top: 1px solid var(--gold); border-bottom: 1px solid var(--gold); }
.gj-date b { font: 500 76px/1 'Cormorant Garamond', serif; font-variant-numeric: lining-nums; letter-spacing: 0; color: var(--sage-deep); }
.gj-at { margin: 10px 0 0; font-size: 17px; letter-spacing: .08em; }
.gj-count { display: flex; justify-content: center; gap: clamp(10px, 3vw, 22px); margin: 28px 0 0; }
.gj-count span { display: grid; min-width: 64px; }
.gj-count b { font: 500 36px/1 'Cormorant Garamond', serif; font-variant-numeric: lining-nums tabular-nums; color: var(--ink); }
.gj-count small { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: #8a806f; }
.gj-cta { display: inline-block; margin-top: 30px; padding: 12px 34px; border: 1px solid var(--sage-deep); background: var(--sage-deep); color: #fbf8f1; font-size: 15px; letter-spacing: .22em; text-transform: uppercase; text-decoration: none; }
.gj-section { padding: 56px clamp(20px, 6vw, 72px) 0; text-align: center; }
.gj-section h2 { margin: 0 0 24px; font: 400 44px/1.1 'Great Vibes', cursive; color: var(--sage-deep); }
.gj-places { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; }
.gj-place { padding: 28px 22px; border: 1px solid var(--line); background: #fffdf8; }
.gj-place h3 { margin: 6px 0 0; font-size: 15px; letter-spacing: .3em; text-transform: uppercase; font-weight: 600; }
.gj-time { margin: 4px 0 10px; font-size: 30px; color: var(--sage-deep); }
.gj-place p { margin: 0 0 8px; }
.gj-soft { color: #6e6556; font-style: italic; }
.gj-icon { width: 44px; height: 44px; fill: none; stroke: var(--gold); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.gj-btn .gj-icon { width: 20px; height: 20px; stroke: currentColor; }
.gj-actions { display: flex; justify-content: center; margin-top: 12px; }
.gj-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 8px 20px; border: 1px solid var(--sage-deep); background: var(--sage-deep); color: #fbf8f1; font: inherit; font-size: 15px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; cursor: pointer; }
.gj-btn.ghost { background: transparent; color: var(--sage-deep); }
.gj-btn.wide { margin-top: 18px; }
.gj-program { display: grid; gap: 0; max-width: 520px; margin: 0 auto; padding: 0; list-style: none; text-align: left; }
.gj-program li { position: relative; display: grid; grid-template-columns: 76px 1fr; gap: 20px; padding: 0 0 22px; }
.gj-program li::before { content: ''; position: absolute; left: 86px; top: 10px; bottom: -4px; width: 1px; background: var(--line); }
.gj-program li:last-child::before { display: none; }
.gj-program li::after { content: ''; position: absolute; left: 82px; top: 8px; width: 9px; height: 9px; border-radius: 50%; background: var(--gold); }
.gj-program time { font-size: 24px; text-align: right; color: var(--sage-deep); font-variant-numeric: lining-nums; }
.gj-program span { display: grid; padding-left: 14px; }
.gj-program b { font-size: 21px; font-weight: 600; }
.gj-two { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
.gj-dress { margin: 0 0 6px; font-size: 26px; letter-spacing: .08em; }
.gj-swatches { display: flex; justify-content: center; gap: 10px; margin: 14px 0 0; padding: 0; list-style: none; }
.gj-swatches li { width: 34px; height: 34px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(0,0,0,.08); }
.gj-gift { display: grid; justify-items: center; gap: 2px; padding: 20px; border: 1px dashed var(--gold); background: #fffdf8; }
.gj-gift span { font-size: 13px; letter-spacing: .3em; text-transform: uppercase; color: #8a806f; }
.gj-gift b { font-size: 24px; letter-spacing: .06em; word-break: break-all; }
.gj-gift small { margin-bottom: 10px; color: #8a806f; }
.gj-stays { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; text-align: left; }
.gj-stays article { display: flex; gap: 14px; padding: 18px; border: 1px solid var(--line); background: #fffdf8; }
.gj-stays span { display: grid; }
.gj-stays small { font-style: italic; color: var(--sage-deep); }
.gj-rsvp { position: relative; padding-top: 72px; }
.gj-rsvp-euc { position: absolute; top: 10px; left: 50%; width: 260px; transform: translateX(-50%); opacity: .9; }
.gj-rsvp .cel-form { position: relative; max-width: 560px; margin: 40px auto 0; border: 1px solid var(--line); box-shadow: 0 10px 30px rgba(80, 66, 40, .08); }
.gj-rsvp .cel-form h3 { font-family: 'Great Vibes', cursive; font-size: 46px; color: var(--sage-deep); }
.gj-coming { max-width: 560px; margin: 24px auto 0; }
.gj-coming p { margin: 0 0 10px; font-style: italic; }
.gj-coming ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
.gj-coming li { padding: 4px 12px; border: 1px solid var(--line); background: #fffdf8; font-size: 16px; }
.gj-coming li.is-fresh { animation: gj-fresh 2.4s ease; }
@keyframes gj-fresh { from { background: #dfe8db; border-color: var(--sage); } }
.gj-foot { display: grid; justify-items: center; gap: 6px; margin-top: 64px; padding: 32px 20px 100px; border-top: 1px solid var(--line); text-align: center; }
.gj-mono { margin: 0; font: 400 52px 'Great Vibes', cursive; color: var(--gold); }
.gj-mono i { font-family: 'Cormorant Garamond', serif; font-size: 28px; }
.gj-unlock { margin-top: 8px; border: 0; background: none; color: #8a806f; font: inherit; font-size: 14px; text-decoration: underline; cursor: pointer; }
@media (max-width: 640px) {
  .gj-two { grid-template-columns: 1fr; }
  .gj-hero-euc { width: 62%; top: -30px; }
  .gj-date b { font-size: 52px; }
  .gj-count span { min-width: 54px; }
}
@media (prefers-reduced-motion: reduce) { .gj *, .gj-paper { animation: none !important; transition: none !important; } }
`
