import * as React from 'react'
import { useStore } from 'kunobi'
import { DINO_KINDS, Dino, STORE, THEME_CSS, daysUntil, firstName, partyDates, useNow } from './dinos'
import type { Answer, Party, Reply } from './dinos'

type W = Record<string, any>

function useCopy() {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>()
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }
  return { copied, copy }
}

const sum = (rows: Reply[], key: 'adults' | 'kids' | 'vegetarian' | 'glutenFree') => rows.reduce((n, r) => n + (r[key] ?? 0), 0)

export function Organizer({ party, w, locale, localize }: { party: Party; w: W; locale: string; localize: (live: any) => any }) {
  const live = useStore(STORE) as { replies?: Record<string, Reply> } | undefined
  const shown = React.useMemo(() => localize(live), [live, localize]) as { replies?: Record<string, Reply> } | undefined
  const replies = React.useMemo(
    () => Object.entries(shown?.replies ?? {}).filter(([, r]) => r && r.name).sort(([, a], [, b]) => String(b.at ?? '').localeCompare(String(a.at ?? ''))),
    [shown]
  )
  const now = useNow()
  const dates = partyDates(party, locale)
  const { copied, copy } = useCopy()
  const [filter, setFilter] = React.useState<Answer | 'all'>('all')

  const by = (a: Answer) => replies.filter(([, r]) => r.answer === a).map(([, r]) => r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = Math.max(0, party.invitedFamilies - replies.length)
  const adults = sum(yes, 'adults')
  const kids = sum(yes, 'kids')
  const veg = sum(yes, 'vegetarian')
  const gf = sum(yes, 'glutenFree')
  const regular = Math.max(0, adults + kids - veg - gf)
  const maybePeople = sum(maybe, 'adults') + sum(maybe, 'kids')
  const allergies = yes.concat(maybe).filter((r) => r.allergy?.trim())
  const herd = DINO_KINDS.map((k) => ({ k, n: yes.filter((r) => r.dino === k).length })).sort((a, b) => b.n - a.n)
  const maxHerd = Math.max(1, ...herd.map((h) => h.n))
  const messages = replies.filter(([, r]) => r.message?.trim())
  const toParty = daysUntil(party.start, now)
  const toDeadline = daysUntil(party.rsvpBy, now)
  const fmtAt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })

  const message = w.shareMessage({ child: party.child, age: party.age, day: dates.day, time: dates.from, place: party.place.name, deadline: dates.deadline })
  const fullMessage = `${message}\n\n${w.linkHere}`
  const list = filter === 'all' ? replies : replies.filter(([, r]) => r.answer === filter)

  const tiles: { key: Answer | 'waiting'; n: number }[] = [
    { key: 'yes', n: yes.length },
    { key: 'maybe', n: maybe.length },
    { key: 'no', n: no.length },
    { key: 'waiting', n: waiting },
  ]

  return (
    <div className="dn dn-hq">
      <style>{THEME_CSS}</style>
      <style>{CSS}</style>
      <header className="dn-hq-head">
        <Dino kind="trex" color="var(--inv-pip)" size={76} />
        <div>
          <p className="dn-eyebrow">{w.eyebrow}</p>
          <h1>{w.title({ child: party.child, age: party.age })}</h1>
          <p className="dn-muted">{dates.day} · {dates.from} · {party.place.name}</p>
        </div>
      </header>

      <section className="dn-countdowns" aria-label={w.countdowns}>
        <div>
          <strong>{toParty > 0 ? toParty : 0}</strong>
          <span>{toParty > 0 ? w.daysToParty({ count: toParty }) : toParty === 0 ? w.partyToday : w.partyDone}</span>
        </div>
        <div className={toDeadline <= 3 && toDeadline >= 0 ? 'is-soon' : ''}>
          <strong>{toDeadline > 0 ? toDeadline : 0}</strong>
          <span>{toDeadline > 0 ? w.daysToDeadline({ count: toDeadline, date: dates.deadline }) : w.deadlinePassed}</span>
        </div>
      </section>

      <section className="dn-tiles" aria-label={w.replies}>
        {tiles.map((t) => (
          <article key={t.key} className={`is-${t.key}`}>
            <i aria-hidden="true" />
            <strong>{t.n}</strong>
            <span>{w.tiles[t.key]}</span>
            <small>{t.key === 'waiting' ? w.ofInvited({ count: party.invitedFamilies }) : w.families({ count: t.n })}</small>
          </article>
        ))}
      </section>

      <div className="dn-hq-grid">
        <section className="dn-card">
          <h2>{w.headcount}</h2>
          <div className="dn-people">
            <div><strong>{kids}</strong><span>{w.kids}</span></div>
            <div><strong>{adults}</strong><span>{w.adults}</span></div>
            <div><strong>{kids + adults}</strong><span>{w.total}</span></div>
          </div>
          {maybePeople > 0 && <p className="dn-muted">{w.plusMaybe({ count: maybePeople })}</p>}
        </section>

        <section className="dn-card">
          <h2>{w.catering}</h2>
          <ul className="dn-food">
            <li><span>{w.regular}</span><strong>{regular}</strong></li>
            <li><span>{w.vegetarian}</span><strong>{veg}</strong></li>
            <li><span>{w.glutenFree}</span><strong>{gf}</strong></li>
          </ul>
          <h3>{w.allergies}</h3>
          {allergies.length ? (
            <ul className="dn-notes">{allergies.map((r, i) => <li key={i}><b>{r.first || firstName(r.name)}</b> {r.allergy}</li>)}</ul>
          ) : <p className="dn-muted">{w.noAllergies}</p>}
        </section>

        <section className="dn-card">
          <h2>{w.herd}</h2>
          <p className="dn-muted">{w.herdLine}</p>
          <ul className="dn-bars">
            {herd.map(({ k, n }) => (
              <li key={k} title={`${w.dinos[k]}: ${n}`}>
                <Dino kind={k} size={40} />
                <span className="dn-bar-name">{w.dinos[k]}</span>
                <span className="dn-bar"><i style={{ width: `${(n / maxHerd) * 100}%`, background: `var(--inv-${k})` }} /></span>
                <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="dn-card dn-guests">
        <div className="dn-card-head">
          <h2>{w.guestList}</h2>
          <div className="dn-filter" role="group" aria-label={w.guestList}>
            {(['all', 'yes', 'maybe', 'no'] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} className={filter === f ? 'is-on' : ''} onClick={() => setFilter(f)}>{w.filters[f]}</button>
            ))}
          </div>
        </div>
        <ul className="dn-list">
          {list.map(([id, r]) => (
            <li key={id}>
              <Dino kind={r.dino ?? 'trex'} size={44} />
              <div className="dn-list-main">
                <div className="dn-list-top">
                  <strong>{r.name}</strong>
                  <span className={`dn-badge is-${r.answer}`}>{w.tiles[r.answer ?? 'waiting']}</span>
                </div>
                <p className="dn-muted">
                  {r.answer === 'no' ? w.notComing : w.partyLine({ adults: r.adults ?? 0, kids: r.kids ?? 0 })}
                  {(r.vegetarian ?? 0) > 0 && ` · ${w.vegetarian} ${r.vegetarian}`}
                  {(r.glutenFree ?? 0) > 0 && ` · ${w.glutenFree} ${r.glutenFree}`}
                  {r.allergy ? ` · ${r.allergy}` : ''}
                  {r.at ? ` · ${fmtAt.format(new Date(r.at))}` : ''}
                </p>
                {r.message && <p className="dn-quote">“{r.message}”</p>}
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="dn-muted">{w.noneYet}</li>}
        </ul>
      </section>

      <section className="dn-card dn-wall-card">
        <h2>{w.wall({ child: party.child })}</h2>
        <p className="dn-muted">{w.wallLine}</p>
        <div className="dn-wall">
          {messages.map(([id, r], i) => (
            <figure key={id} style={{ '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties} className={`is-${r.dino ?? 'trex'}`}>
              <blockquote>{r.message}</blockquote>
              <figcaption><Dino kind={r.dino ?? 'trex'} size={30} />{r.first || firstName(r.name)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="dn-card dn-share">
        <h2>{w.shareTitle}</h2>
        <p className="dn-muted">{w.shareLine}</p>
        <div className="dn-share-grid">
          <div>
            <h3>{w.messageTitle}</h3>
            <pre className="dn-msg">{fullMessage}</pre>
            <div className="dn-row">
              <button type="button" className="dn-btn" onClick={() => copy(fullMessage)}>{copied ? w.copied : w.copy}</button>
              <a className="dn-btn is-quiet" href={`https://wa.me/?text=${encodeURIComponent(fullMessage)}`} target="_blank" rel="noreferrer">{w.openWhatsApp}</a>
            </div>
          </div>
          <div>
            <h3>{w.howTitle}</h3>
            <ol className="dn-steps">{(w.steps as string[]).map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="dn-ask">{w.askAi}</p>
            <h3>{w.privateTitle}</h3>
            <ul className="dn-private">{(w.privacy as string[]).map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </section>
    </div>
  )
}

const CSS = `
.dn-hq { width: min(1180px, 100%); margin: 0 auto; padding: 20px 16px 48px; box-sizing: border-box; display: grid; gap: 16px; }
.dn-hq h1, .dn-hq h2, .dn-hq h3 { margin: 0; line-height: 1.1; font-weight: 700; }
.dn-hq p { margin: 0; }
.dn-muted { color: var(--inv-soft-ink); }
.dn-hq-head { display: flex; gap: 14px; align-items: center; }
.dn-hq-head .dn-dino { flex: none; }
.dn-eyebrow { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--inv-soft-ink); }
.dn-hq-head h1 { font-size: clamp(26px, 5vw, 38px); margin: 2px 0 4px; }
.dn-card { padding: 20px; border-radius: 22px; background: var(--inv-paper); border: 1px solid var(--inv-line); display: grid; gap: 12px; align-content: start; min-width: 0; }
.dn-card h2 { font-size: 21px; }
.dn-card h3 { font-size: 13px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--inv-soft-ink); margin-top: 6px; }
.dn-countdowns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dn-countdowns > div { display: flex; align-items: baseline; gap: 10px; padding: 14px 18px; border-radius: 20px; background: var(--inv-moss); }
.dn-countdowns > div.is-soon { background: color-mix(in oklab, var(--inv-ember) 30%, var(--inv-paper)); }
.dn-countdowns strong { font-size: clamp(30px, 6vw, 44px); font-weight: 700; line-height: 1; }
.dn-countdowns span { font-size: 15px; }
@media (max-width: 520px) { .dn-countdowns { grid-template-columns: 1fr; } }
.dn-tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
@media (min-width: 760px) { .dn-tiles { grid-template-columns: repeat(4, 1fr); } }
.dn-tiles article { position: relative; display: grid; gap: 2px; padding: 16px 18px; border-radius: 20px; background: var(--inv-paper); border: 1px solid var(--inv-line); overflow: hidden; }
.dn-tiles article i { position: absolute; inset: 0 auto 0 0; width: 6px; }
.dn-tiles .is-yes i { background: var(--inv-jungle); }
.dn-tiles .is-maybe i { background: var(--inv-ember); }
.dn-tiles .is-no i { background: var(--inv-soft-ink); }
.dn-tiles .is-waiting i { background: var(--inv-line); }
.dn-tiles strong { font-size: 40px; line-height: 1; font-weight: 700; }
.dn-tiles span { font-size: 16px; font-weight: 600; }
.dn-tiles small { font-size: 13px; color: var(--inv-soft-ink); }
.dn-hq-grid { display: grid; gap: 16px; }
@media (min-width: 900px) { .dn-hq-grid { grid-template-columns: 1fr 1fr 1.2fr; } }
.dn-people { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dn-people div { display: grid; padding: 12px; border-radius: 16px; background: var(--inv-page); }
.dn-people strong { font-size: 32px; font-weight: 700; }
.dn-people span { font-size: 14px; color: var(--inv-soft-ink); }
.dn-food { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.dn-food li { display: flex; justify-content: space-between; padding: 10px 12px; border-radius: 12px; background: var(--inv-page); font-size: 16px; }
.dn-food strong { font-size: 20px; }
.dn-notes { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 15px; }
.dn-bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.dn-bars li { display: grid; grid-template-columns: 40px minmax(84px, auto) 1fr 24px; gap: 8px; align-items: center; font-size: 14px; }
.dn-bar { height: 12px; border-radius: 6px; background: var(--inv-page); overflow: hidden; }
.dn-bar i { display: block; height: 100%; border-radius: 0 4px 4px 0; min-width: 2px; transition: width .6s ease; }
.dn-bars strong { text-align: right; font-size: 16px; }
.dn-card-head { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; }
.dn-filter { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 99px; background: var(--inv-page); }
.dn-filter button { border: 0; background: transparent; color: var(--inv-ink); padding: 7px 12px; border-radius: 99px; font: 500 14px Fredoka, system-ui, sans-serif; cursor: pointer; }
.dn-filter button.is-on { background: var(--inv-cta); color: var(--inv-cta-ink); }
.dn-list { list-style: none; margin: 0; padding: 0; display: grid; }
.dn-list > li { display: grid; grid-template-columns: 44px 1fr; gap: 12px; padding: 12px 0; border-top: 1px solid var(--inv-line); align-items: start; }
.dn-list > li.dn-muted { display: block; }
.dn-list-main { display: grid; gap: 4px; min-width: 0; }
.dn-list-top { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dn-list-top strong { font-size: 17px; }
.dn-list .dn-muted { font-size: 14px; }
.dn-quote { font-size: 15px; padding: 6px 12px; border-left: 3px solid var(--inv-leaf); background: var(--inv-page); border-radius: 0 10px 10px 0; }
.dn-badge { font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 99px; }
.dn-badge.is-yes { background: color-mix(in oklab, var(--inv-jungle) 20%, var(--inv-paper)); }
.dn-badge.is-maybe { background: color-mix(in oklab, var(--inv-ember) 30%, var(--inv-paper)); }
.dn-badge.is-no { background: var(--inv-page); color: var(--inv-soft-ink); }
.dn-wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; padding-top: 4px; }
.dn-wall figure { margin: 0; padding: 16px; border-radius: 6px 18px 18px 18px; background: color-mix(in oklab, var(--d-note) 16%, var(--inv-paper)); border: 1px solid color-mix(in oklab, var(--d-note) 35%, var(--inv-line)); transform: rotate(var(--tilt)); display: grid; gap: 10px; }
${DINO_KINDS.map((k) => `.dn-wall .is-${k} { --d-note: var(--inv-${k}); }`).join('\n')}
.dn-wall blockquote { margin: 0; font-size: 16px; line-height: 1.4; }
.dn-wall figcaption { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 14px; }
.dn-share-grid { display: grid; gap: 20px; }
@media (min-width: 860px) { .dn-share-grid { grid-template-columns: 1fr 1fr; } }
.dn-share-grid > div { display: grid; gap: 10px; align-content: start; }
.dn-msg { margin: 0; white-space: pre-wrap; font: 400 15px/1.5 Fredoka, system-ui, sans-serif; padding: 14px 16px; border-radius: 16px; background: color-mix(in oklab, var(--inv-jungle) 10%, var(--inv-page)); border: 1px solid var(--inv-line); }
.dn-row { display: flex; flex-wrap: wrap; gap: 10px; }
.dn-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border-radius: 99px; border: 0; background: var(--inv-cta); color: var(--inv-cta-ink); font: 600 15px Fredoka, system-ui, sans-serif; text-decoration: none; cursor: pointer; }
.dn-btn.is-quiet { background: transparent; color: var(--inv-ink); box-shadow: inset 0 0 0 1.5px var(--inv-line); }
.dn-hq button:focus-visible, .dn-hq a:focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 2px; }
.dn-steps, .dn-private { margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 15px; line-height: 1.45; }
.dn-ask { font-size: 15px; padding: 10px 14px; border-radius: 14px; background: var(--inv-page); }
`
