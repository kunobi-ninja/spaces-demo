import * as React from 'react'
import { useStore, useStoreStatus } from 'kunobi'
import { KittenFace, PALETTE, ROOM_TONE, SCENE_CSS } from './art'
import { STORE, VISIT_ROOMS, daysUntil, fmtDay, fmtShortDay, fmtTime, guestList, type Guest, type Party } from './party'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Words = any

const LINK_KEY = 'cat-dollhouse-birthday:link'
const readLink = () => {
  try {
    return window.localStorage.getItem(LINK_KEY) ?? ''
  } catch {
    return ''
  }
}
const saveLink = (value: string) => {
  try {
    window.localStorage.setItem(LINK_KEY, value)
  } catch {
    /* Private window: the link just isn't remembered. */
  }
}

function Tile({ value, label, tone }: { value: React.ReactNode; label: string; tone: string }) {
  return (
    <div className="or-tile" style={{ '--tone': tone } as React.CSSProperties}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  )
}

export function Organizer({ party, w, locale }: { party: Party; w: Words; locale: string }) {
  const data = useStore(STORE) as { guests?: Record<string, Guest> } | undefined
  const status = useStoreStatus(STORE) as any
  const tz = party.timeZone
  const kittens = React.useMemo(() => Object.fromEntries(party.kittens.map((k) => [k.id, k])), [party.kittens])
  const list = guestList(data?.guests)
  const yes = list.filter((g) => g.coming === 'yes')
  const maybe = list.filter((g) => g.coming === 'maybe')
  const no = list.filter((g) => g.coming === 'no')
  const waiting = Math.max(0, party.invited - list.length)
  const sum = (rows: Guest[], key: 'adults' | 'kids' | 'veg' | 'gf') => rows.reduce((n, g) => n + (Number(g[key]) || 0), 0)
  const adults = sum(yes, 'adults')
  const kids = sum(yes, 'kids')
  const veg = sum(yes, 'veg')
  const gf = sum(yes, 'gf')
  const plates = adults + kids
  const allergies = [...yes, ...maybe].filter((g) => g.allergy?.trim())
  const rooms = VISIT_ROOMS.map((id) => ({ id, count: list.filter((g) => g.room === id && g.coming !== 'no').length }))
  const topRoom = Math.max(1, ...rooms.map((r) => r.count))
  const messages = list.filter((g) => g.message?.trim()).reverse()

  const [filter, setFilter] = React.useState<'all' | 'yes' | 'maybe' | 'no'>('all')
  const shown = (filter === 'all' ? list : list.filter((g) => g.coming === filter)).slice().reverse()

  const toParty = daysUntil(party.start, tz)
  const toDeadline = daysUntil(party.rsvpBy, tz)
  const days = (n: number) => (n > 0 ? w.inDays({ count: n }) : n === 0 ? w.today : w.passed)

  const [link, setLink] = React.useState('')
  React.useEffect(() => setLink(readLink()), [])
  const message = w.whatsapp({
    child: party.child,
    age: party.age,
    house: party.house,
    date: fmtDay(party.start, locale, tz),
    time: fmtTime(party.start, locale, tz),
    place: party.place,
    deadline: fmtShortDay(party.rsvpBy, locale, tz),
    link: link.trim() || w.linkHere,
  })
  const [copied, setCopied] = React.useState(false)
  const box = React.useRef<HTMLTextAreaElement | null>(null)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
    } catch {
      box.current?.select()
      document.execCommand?.('copy')
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const food = (g: Guest) => [g.veg ? `${w.veg} ${g.veg}` : '', g.gf ? `${w.gf} ${g.gf}` : '', g.allergy?.trim() ?? ''].filter(Boolean).join(' · ')
  const fmtWhen = (iso?: string | null) => (iso ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(iso)) : '')
  const loading = status?.status === 'opening' && !data

  return (
    <div className="wh-root or-root">
      <style>{PALETTE + SCENE_CSS + CSS}</style>
      <div className="or-wrap">
        <header className="or-head">
          <div>
            <p className="or-kicker">{w.kicker}</p>
            <h1>{w.title({ child: party.child, age: party.age })}</h1>
            <p className="or-muted">{fmtDay(party.start, locale, tz)} · {fmtTime(party.start, locale, tz)} · {party.place}</p>
          </div>
          <div className="or-countdowns">
            <div><b>{days(toParty)}</b><span>{w.untilParty}</span></div>
            <div className={toDeadline <= 3 ? 'is-soon' : ''}><b>{days(toDeadline)}</b><span>{w.untilDeadline({ date: fmtShortDay(party.rsvpBy, locale, tz) })}</span></div>
          </div>
        </header>

        {status?.status === 'refused' || status?.status === 'closed' ? <p className="or-alert">{w.unavailable}{status?.reason ? `: ${status.reason}` : ''}</p> : null}
        {loading && <p className="or-muted">{w.connecting}</p>}

        <section className="or-tiles" aria-label={w.replies}>
          <Tile value={yes.length} label={w.coming} tone="var(--inv-mint)" />
          <Tile value={maybe.length} label={w.maybe} tone="var(--inv-butter)" />
          <Tile value={no.length} label={w.cant} tone="var(--inv-pink)" />
          <Tile value={waiting} label={w.waiting({ count: party.invited })} tone="var(--inv-skyroom)" />
        </section>

        <div className="or-grid">
          <section className="or-card">
            <h2>{w.headcount}</h2>
            <p className="or-big">{w.people({ count: plates })}</p>
            <div className="or-split" role="img" aria-label={`${w.adults} ${adults}, ${w.kids} ${kids}`}>
              <span style={{ flexGrow: adults || 0.0001, background: 'var(--inv-lilac-deep)' }} />
              <span style={{ flexGrow: kids || 0.0001, background: 'var(--inv-rose)' }} />
            </div>
            <ul className="or-legend">
              <li><i style={{ background: 'var(--inv-lilac-deep)' }} />{w.adults} <b>{adults}</b></li>
              <li><i style={{ background: 'var(--inv-rose)' }} />{w.kids} <b>{kids}</b></li>
            </ul>
            {maybe.length > 0 && <p className="or-muted or-small">{w.ifMaybes({ adults: sum(maybe, 'adults'), kids: sum(maybe, 'kids') })}</p>}
          </section>

          <section className="or-card">
            <h2>{w.catering}</h2>
            <dl className="or-food">
              <div><dt>{w.standard}</dt><dd>{Math.max(0, plates - veg - gf)}</dd></div>
              <div><dt>{w.veg}</dt><dd>{veg}</dd></div>
              <div><dt>{w.gf}</dt><dd>{gf}</dd></div>
            </dl>
            <h3>{w.allergies}</h3>
            {allergies.length ? (
              <ul className="or-notes">
                {allergies.map((g) => <li key={g.id}><b>{g.name}</b>{g.coming === 'maybe' ? ` (${w.maybe.toLowerCase()})` : ''}: {g.allergy}</li>)}
              </ul>
            ) : <p className="or-muted">{w.noAllergies}</p>}
          </section>

          <section className="or-card">
            <h2>{w.rooms}</h2>
            <p className="or-muted or-small">{w.roomsLine}</p>
            <ul className="or-bars">
              {rooms.map((r) => (
                <li key={r.id}>
                  <KittenFace look={r.id} size={38} />
                  <div>
                    <span>{kittens[r.id]?.room} · {kittens[r.id]?.name}</span>
                    <div className="or-bar"><i style={{ width: `${(r.count / topRoom) * 100}%`, background: ROOM_TONE[r.id].deep }} /></div>
                  </div>
                  <b>{r.count}</b>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="or-card">
          <div className="or-listhead">
            <h2>{w.guestList} <small>{list.length}</small></h2>
            <div className="or-filters" role="group" aria-label={w.filter}>
              {(['all', 'yes', 'maybe', 'no'] as const).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{w.filters[f]}</button>
              ))}
            </div>
          </div>
          {shown.length ? (
            <ul className="or-guests">
              {shown.map((g) => (
                <li key={g.id}>
                  <KittenFace look={g.room ?? 'hall'} size={40} />
                  <div className="or-guest">
                    <div className="or-guest-top">
                      <b>{g.name || g.first}</b>
                      <span className={`or-chip is-${g.coming}`}>{g.coming ? w.answers[g.coming] : ''}</span>
                      <span className="or-muted or-small">{fmtWhen(g.at)}</span>
                    </div>
                    {g.coming !== 'no' && (
                      <p className="or-small">
                        {w.adultsN({ count: g.adults ?? 0 })} · {w.kidsN({ count: g.kids ?? 0 })}
                        {food(g) ? ` · ${food(g)}` : ''}
                        {g.room ? ` · ${kittens[g.room]?.room}` : ''}
                      </p>
                    )}
                    {g.message?.trim() && <blockquote>{g.message}</blockquote>}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="or-muted">{w.noneYet}</p>}
        </section>

        {messages.length > 0 && (
          <section className="or-wall">
            <h2>{w.wall({ child: party.child })}</h2>
            <div className="or-wall-grid">
              {messages.map((g, i) => (
                <figure key={g.id} style={{ '--tone': ROOM_TONE[g.room ?? 'hall'].soft, '--tilt': `${((i * 7) % 5) - 2}deg` } as React.CSSProperties}>
                  <blockquote>{g.message}</blockquote>
                  <figcaption><KittenFace look={g.room ?? 'hall'} size={30} />{g.first || g.name}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <div className="or-grid or-grid-2">
          <section className="or-card or-share">
            <h2>{w.shareTitle}</h2>
            <ol className="or-steps">
              {w.shareSteps.map((step: string, i: number) => <li key={i}>{step}</li>)}
            </ol>
            <label className="or-field">
              <span>{w.linkLabel}</span>
              <input className="or-input" value={link} onChange={(e) => { setLink(e.target.value); saveLink(e.target.value) }} placeholder="https://…" inputMode="url" />
            </label>
            <label className="or-field">
              <span>{w.messageLabel}</span>
              <textarea ref={box} className="or-input" value={message} readOnly rows={7} />
            </label>
            <div className="or-actions">
              <button type="button" className="wh-btn" onClick={copy}>{copied ? w.copied : w.copy}</button>
              <a className="wh-btn wh-btn-soft" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
          </section>

          <section className="or-card">
            <h2>{w.privacyTitle}</h2>
            <ul className="or-privacy">
              {w.privacy.map((line: string, i: number) => <li key={i}>{line}</li>)}
            </ul>
            <h2 className="or-mt">{w.makeItYours}</h2>
            <p className="or-muted or-small">{w.makeItYoursLine}</p>
            <ul className="or-prompts">
              {w.prompts.map((p: string, i: number) => <li key={i}>{p}</li>)}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.or-root {
  min-height: 100vh;
  background:
    radial-gradient(900px 420px at 0% -10%, var(--inv-pink), transparent 60%),
    radial-gradient(900px 420px at 100% 0%, var(--inv-skyroom), transparent 60%),
    hsl(var(--background));
  color: hsl(var(--foreground));
  font: 15px/1.5 'Figtree', system-ui, sans-serif;
  --wh-display: 'Fredoka', 'Figtree', system-ui, sans-serif;
}
.or-root *, .or-root *::before, .or-root *::after { box-sizing: border-box; }
.or-root :where(button, input, textarea) { font: inherit; color: inherit; }
.or-root :focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 2px; }
.or-wrap { max-width: 1180px; margin: 0 auto; padding: 16px; display: grid; gap: 16px; }
@media (min-width: 900px) { .or-wrap { padding: 28px; gap: 20px; } }
.or-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 16px; }
.or-head h1 { margin: 2px 0 4px; font: 600 clamp(30px, 6vw, 44px)/1.05 var(--wh-display); color: var(--inv-roof-deep); }
.or-kicker { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: hsl(var(--muted-foreground)); }
.or-muted { color: hsl(var(--muted-foreground)); margin: 0; }
.or-small { font-size: 13px; }
.or-countdowns { display: flex; gap: 10px; }
.or-countdowns div { display: grid; padding: 10px 16px; border-radius: 18px; background: hsl(var(--card)); box-shadow: inset 0 0 0 1px hsl(var(--border)); }
.or-countdowns b { font: 600 20px var(--wh-display); }
.or-countdowns span { font-size: 13px; color: hsl(var(--muted-foreground)); }
.or-countdowns .is-soon b { color: hsl(var(--destructive)); }
.or-alert { margin: 0; padding: 10px 14px; border-radius: 12px; background: hsl(var(--warning) / .18); }
.or-tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
@media (min-width: 700px) { .or-tiles { grid-template-columns: repeat(4, 1fr); } }
.or-tile { display: grid; padding: 16px 18px; border-radius: 22px; background: var(--tone); color: hsl(var(--foreground)); }
.or-tile b { font: 600 38px/1 var(--wh-display); }
.or-tile span { margin-top: 4px; font-size: 14px; font-weight: 600; }
.or-grid { display: grid; gap: 16px; }
@media (min-width: 900px) { .or-grid { grid-template-columns: repeat(3, 1fr); } .or-grid-2 { grid-template-columns: 1.2fr 1fr; } }
.or-card { padding: 18px 20px; border-radius: 22px; background: hsl(var(--card)); box-shadow: 0 1px 0 hsl(var(--border)), 0 16px 36px -30px hsl(var(--overlay) / .5); min-width: 0; }
.or-card h2, .or-wall h2 { margin: 0 0 8px; font: 600 20px var(--wh-display); color: var(--inv-roof-deep); }
.or-card h2 small { font-size: 15px; color: hsl(var(--muted-foreground)); }
.or-card h3 { margin: 14px 0 6px; font-size: 14px; }
.or-mt { margin-top: 20px !important; }
.or-big { margin: 0 0 10px; font: 600 26px var(--wh-display); }
.or-split { display: flex; gap: 3px; height: 16px; border-radius: 99px; overflow: hidden; }
.or-split span { display: block; transition: flex-grow .6s ease; }
.or-legend { list-style: none; display: flex; gap: 16px; margin: 10px 0 6px; padding: 0; }
.or-legend li { display: flex; align-items: center; gap: 6px; }
.or-legend i { width: 10px; height: 10px; border-radius: 3px; }
.or-food { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0; }
.or-food div { padding: 10px; border-radius: 14px; background: hsl(var(--muted) / .6); text-align: center; }
.or-food dt { font-size: 12px; color: hsl(var(--muted-foreground)); }
.or-food dd { margin: 0; font: 600 24px var(--wh-display); }
.or-notes { margin: 0; padding-left: 18px; }
.or-notes li { margin: 4px 0; }
.or-bars { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 10px; }
.or-bars li { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; }
.or-bars span { font-size: 13px; font-weight: 600; }
.or-bar { height: 10px; margin-top: 4px; border-radius: 99px; background: hsl(var(--muted)); overflow: hidden; }
.or-bar i { display: block; height: 100%; border-radius: 99px; transition: width .6s ease; }
.or-bars b { font: 600 18px var(--wh-display); min-width: 20px; text-align: right; }
.or-listhead { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
.or-filters { display: flex; flex-wrap: wrap; gap: 6px; }
.or-filters button { padding: 6px 12px; border-radius: 99px; border: 1.5px solid hsl(var(--border)); background: none; font-size: 13px; font-weight: 600; cursor: pointer; }
.or-filters button[aria-pressed='true'] { background: var(--inv-cta); color: var(--inv-cta-text); border-color: transparent; }
.or-guests { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 2px; }
@media (min-width: 900px) { .or-guests { grid-template-columns: 1fr 1fr; column-gap: 24px; } }
.or-guests li { display: flex; gap: 12px; padding: 12px 0; border-top: 1px solid hsl(var(--border)); }
.or-guest { min-width: 0; flex: 1; }
.or-guest-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.or-guest p { margin: 2px 0 0; }
.or-guest blockquote { margin: 6px 0 0; padding: 6px 10px; border-radius: 10px; background: var(--inv-pink); font-size: 14px; }
.or-chip { padding: 1px 9px; border-radius: 99px; font-size: 12px; font-weight: 600; }
.or-chip.is-yes { background: var(--inv-mint); }
.or-chip.is-maybe { background: var(--inv-butter); }
.or-chip.is-no { background: var(--inv-pink); }
.or-wall { padding: 4px 0; }
.or-wall-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.or-wall figure { margin: 0; padding: 16px; border-radius: 18px; background: var(--tone); transform: rotate(var(--tilt)); box-shadow: 0 12px 24px -20px hsl(var(--overlay) / .6); transition: transform .3s; }
.or-wall figure:hover { transform: rotate(0) scale(1.02); }
.or-wall blockquote { margin: 0; font: 500 17px/1.35 var(--wh-display); }
.or-wall figcaption { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-weight: 600; font-size: 13px; }
.or-steps { margin: 0 0 14px; padding-left: 20px; }
.or-steps li { margin: 4px 0; }
.or-field { display: grid; gap: 6px; margin-top: 10px; font-weight: 600; font-size: 14px; }
.or-input { width: 100%; padding: 11px 12px; border-radius: 12px; border: 1.5px solid hsl(var(--border)); background: hsl(var(--background)); font-weight: 400; font-size: 15px; }
textarea.or-input { resize: vertical; }
.or-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.or-privacy, .or-prompts { margin: 0; padding-left: 18px; }
.or-privacy li, .or-prompts li { margin: 6px 0; }
.or-prompts li { font-style: italic; }
.wh-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px 18px; border: 0; border-radius: 999px; background: var(--inv-cta); color: var(--inv-cta-text); font: 600 15px var(--wh-display); text-decoration: none; cursor: pointer; }
.wh-btn-soft { background: var(--inv-mint); color: hsl(var(--foreground)); }
@media (prefers-reduced-motion: reduce) { .or-root *, .or-root *::before, .or-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
`
