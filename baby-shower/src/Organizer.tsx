import * as React from 'react'
import { useGuesses } from './store'
import type { BabyShowerGuessesStore } from '../types/baby-shower-guesses.store'
import { ART_CSS, Balloon, Cloud, Icon, Pearls, WatercolorDefs, hueVar } from './art'
import { LIVE_CSS, LiveDot, LiveToasts } from './live'
import { SKY_CSS, Sky } from './Sky'
import { DIAPERS, HAIRS, WEIGHT, useLiveFeed, born, cm, copyText, dayDiff, dayLabel, daysUntil, guessWindow, guesses, kg, longDate, rank, shortDate, time, useNow, useReducedMotion, whatsapp } from './party'
import type { Guess, Hair, Party, Rsvp, StoreStatus } from './party'

/*
 * The parents' dashboard, on the same page as the invitation: the Space's own people see it in
 * Kunobi, and on the web link whoever unlocks the link's `editor` role. Live replies from the
 * `baby-shower-guesses` store, who is still to answer (its `invited` rows), the spread of the
 * guesses, the diaper raffle, every wish for the parents, and "Baby is here!": the real numbers,
 * kept in the store's own fields (only the family may write them), rank the closest guesses.
 */

type W = Record<string, any>
type Filter = 'all' | Rsvp | 'none'

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const answers = (g: Guess, name: string) => {
  const a = normalize(g.name)
  const b = normalize(name)
  return a === b || a.includes(b) || b.includes(a)
}

/** Vertical bars over equal steps, with optional markers (the due date, the real value). */
function Bars({ values, labels, marks, label }: { values: number[]; labels: [string, string, string]; marks: { at: number; text: string; tone: 'due' | 'real' }[]; label: string }) {
  const max = Math.max(1, ...values)
  const n = values.length
  return (
    <figure className="oz-bars" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${n * 10} 64`} preserveAspectRatio="none" aria-hidden="true">
        {values.map((v, i) => v > 0 && <rect key={i} x={i * 10 + 1.5} y={60 - (56 * v) / max} width="7" height={(56 * v) / max} rx="2" className="oz-bar" />)}
        <line x1="0" x2={n * 10} y1="60.5" y2="60.5" className="oz-axis" />
      </svg>
      {marks.map((m) => (
        <span key={m.tone} className={`oz-mark is-${m.tone}`} style={{ left: `${((m.at + 0.5) / n) * 100}%` }}><i />{m.text}</span>
      ))}
      <figcaption><span>{labels[0]}</span><span>{labels[1]}</span><span>{labels[2]}</span></figcaption>
    </figure>
  )
}

/** The replies as a ring: coming, maybe, can't come and still to reply. */
function Donut({ parts, label, center, sub }: { parts: { n: number; tone: string; text: string }[]; label: string; center: number; sub: string }) {
  const total = parts.reduce((n, p) => n + p.n, 0)
  const r = 42
  const c = 2 * Math.PI * r
  let at = 0
  return (
    <figure className="oz-donut" role="img" aria-label={`${label}: ${parts.map((p) => `${p.n} ${p.text}`).join(', ')}`}>
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <circle cx="55" cy="55" r={r} className="oz-donut-track" />
        {total > 0 && parts.map((p) => {
          const len = (p.n / total) * c
          const el = p.n > 0 && <circle key={p.tone} cx="55" cy="55" r={r} className={`oz-donut-arc is-${p.tone}`} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-at} />
          at += len
          return el
        })}
      </svg>
      <figcaption><b>{center}</b><span>{sub}</span></figcaption>
    </figure>
  )
}

function CopyRow({ icon, title, text, w }: { icon: 'cup' | 'gift'; title: string; text: string; w: W }) {
  const [done, setDone] = React.useState(false)
  return (
    <div className="oz-ready-row">
      <span className="oz-ready-icon"><Icon name={icon} /></span>
      <div>
        <b>{title}</b>
        <p>{text}</p>
      </div>
      <button type="button" className="oz-btn ghost" onClick={async () => { if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1800) } }}><Icon name="copy" size={16} />{done ? w.copied : w.copyShort}</button>
    </div>
  )
}

function BabyIsHere({ party, data, all, w, locale, canEdit }: { party: Party; data: BabyShowerGuessesStore | undefined; all: Guess[]; w: W; locale: string; canEdit: boolean }) {
  const real = born(data)
  const [editing, setEditing] = React.useState(false)
  const [form, setForm] = React.useState({ date: '', kg: '', cm: '', hair: '' as Hair | '', name: '' })
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const { edit } = useGuesses()
  const open = () => {
    setForm({ date: real?.date ?? party.dueDate, kg: real ? String(real.grams / 1000) : '', cm: real?.mm ? String(real.mm / 10) : '', hair: real?.hair ?? '', name: real?.name ?? '' })
    setError('')
    setEditing(true)
  }
  const save = async () => {
    const grams = Math.round(Number(form.kg.replace(',', '.')) * 1000)
    const mm = form.cm ? Math.round(Number(form.cm.replace(',', '.')) * 10) : 0
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return setError(w.bornErrDate)
    if (!grams || grams < 500 || grams > 6500) return setError(w.bornErrWeight)
    if (form.cm && (!(mm > 0) || mm > 650)) return setError(w.bornErrLength)
    setSaving(true)
    const result = (await edit((d: BabyShowerGuessesStore) => {
      d.bornDate = form.date
      d.bornGrams = grams
      d.bornMm = mm
      d.bornName = form.name.trim()
      if (form.hair) d.bornHair = form.hair
    })) as { status?: string; reason?: string } | undefined
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(result?.reason || w.notSaved)
    setEditing(false)
  }
  const clear = async () => {
    setSaving(true)
    await edit((d: BabyShowerGuessesStore) => { d.bornDate = ''; d.bornGrams = 0; d.bornMm = 0; d.bornName = '' })
    setSaving(false)
    setEditing(false)
  }
  const ranked = real ? rank(all, real) : []
  const off = (n: number, unit: string) => (n === 0 ? w.exact : `${n > 0 ? '+' : '−'}${Math.abs(n)} ${unit}`)

  return (
    <section className="oz-card oz-born">
      <div className="oz-born-head">
        <div>
          <h2>{w.bornTitle}</h2>
          <p className="oz-line">{real ? w.bornSummary({ date: dayLabel(real.date, locale, { weekday: 'long', day: 'numeric', month: 'long' }), weight: kg(real.grams, locale) }) + (real.mm ? ` · ${cm(real.mm, locale)}` : '') : w.bornLine}</p>
        </div>
        {!editing && canEdit && <button type="button" className="oz-btn" onClick={open}>{real ? w.bornEdit : w.bornStart}</button>}
      </div>
      {editing && (
        <div className="oz-born-form">
          <label>{w.bornDate}<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label>{w.bornWeight}<input inputMode="decimal" value={form.kg} placeholder="3.40" onChange={(e) => setForm({ ...form, kg: e.target.value })} /></label>
          <label>{w.bornLength} <small>({w.optional})</small><input inputMode="decimal" value={form.cm} placeholder="50.5" onChange={(e) => setForm({ ...form, cm: e.target.value })} /></label>
          <label>{w.bornName} <small>({w.optional})</small><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <div className="oz-born-hair">
            <span>{w.bornHair} <small>({w.optional})</small></span>
            <div role="radiogroup" aria-label={w.bornHair}>
              {HAIRS.map((h) => <button key={h} type="button" role="radio" aria-checked={form.hair === h} onClick={() => setForm({ ...form, hair: form.hair === h ? '' : h })}>{w.hair[h]}</button>)}
            </div>
          </div>
          {error && <p className="oz-error" role="alert">{error}</p>}
          <div className="oz-actions">
            <button type="button" className="oz-btn" onClick={save} disabled={saving}>{w.bornSave}</button>
            <button type="button" className="oz-btn ghost" onClick={() => setEditing(false)}>{w.cancel}</button>
            {real && <button type="button" className="oz-btn ghost" onClick={clear} disabled={saving}>{w.bornClear}</button>}
          </div>
        </div>
      )}
      {real && (
        <>
          <p className="oz-muted">{w.rankHow}</p>
          <ol className="oz-rank">
            {ranked.map((r, i) => (
              <li key={r.guess.id} className={i < 3 ? 'is-top' : ''}>
                <b className="oz-rank-n">{i + 1}</b>
                <span className="oz-rank-who"><i style={{ background: hueVar(r.guess.hue) }} aria-hidden="true" />{r.guess.name}</span>
                <span className="oz-rank-off">
                  <em>{r.days === 0 ? w.exactDay : `${r.days > 0 ? '+' : '−'}${w.daysOff({ count: Math.abs(r.days) })}`}</em>
                  <em>{off(r.grams, 'g')}</em>
                  {r.mm !== null && <em>{off(Math.round(r.mm) / 10, 'cm')}</em>}
                  {r.hair !== null && <em>{r.hair ? w.hairRight : w.hairWrong}</em>}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

export function Organizer({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const { data, status } = useGuesses()
  const invited = React.useMemo(() => Object.values(data?.invited ?? {}).map((r) => r?.name ?? '').filter(Boolean), [data])
  const reduced = useReducedMotion()
  const now = useNow()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [copied, setCopied] = React.useState(false)
  const all = React.useMemo(() => guesses(data), [data])
  const real = born(data)
  const tz = party.timeZone

  const by = (r: Rsvp) => all.filter((x) => x.rsvp === r)
  const yes = by('yes')
  const maybe = by('maybe')
  const no = by('no')
  const waiting = invited.filter((name) => !all.some((g) => answers(g, name)))
  const people = yes.reduce((n, g) => n + g.people, 0)
  const maybePeople = maybe.reduce((n, g) => n + g.people, 0)
  const wishes = all.filter((g) => g.wish).slice().reverse()

  // The spread of the guesses.
  const days = guessWindow(party)
  const byDay = days.map((d) => all.filter((g) => g.date === d).length)
  const bins = Array.from({ length: Math.ceil((WEIGHT.max - WEIGHT.min) / 200) + 1 }, (_, i) => WEIGHT.min + i * 200)
  const byWeight = bins.map((b) => all.filter((g) => g.grams >= b && g.grams < b + 200).length)
  const avg = (key: 'grams' | 'mm') => (all.length ? all.reduce((n, g) => n + g[key], 0) / all.length : 0)
  const avgDay = all.length ? days[Math.round(all.reduce((n, g) => n + dayDiff(days[0], g.date || party.dueDate), 0) / all.length)] ?? party.dueDate : party.dueDate
  const hairCount = HAIRS.map((h) => [h, all.filter((g) => g.hair === h).length] as const)
  const diapers = DIAPERS.map((d) => [d, all.filter((g) => g.diaper === d && g.rsvp !== 'no')] as const)
  const diaperMax = Math.max(1, ...diapers.map(([, l]) => l.length))
  const tickets = diapers.reduce((n, [, l]) => n + l.length, 0)

  const feed = useLiveFeed(all, status.status === 'open' && !!data)
  const replies = all.length
  const shopping = diapers.filter(([, l]) => l.length).map(([d, l]) => `${w.diapers[d]}: ${l.length}`).join(', ')
  const cateringText = w.readyCateringText({ people, maybe: maybePeople, date: dayLabel(party.start.slice(0, 10), locale, { weekday: 'long', day: 'numeric', month: 'long' }) })
  const raffleText = tickets ? w.readyRaffleText({ count: tickets, list: shopping }) : w.readyRaffleNone
  const showerDays = daysUntil(party.start, now)
  const rsvpDays = daysUntil(party.rsvpBy, now)
  const date = longDate(party.start, locale, tz)
  const link = party.inviteLink.trim()
  const shareText = w.shareMessage({ parents: party.parents, date: `${date}, ${time(party.start, locale, tz)}`, venue: party.venue, link: link || w.linkPlaceholder, rsvp: shortDate(party.rsvpBy, locale, tz) })
  const nudge = (name: string) => w.nudgeMessage({ name: name.split(/\s+/)[0], parents: party.parents, rsvp: shortDate(party.rsvpBy, locale, tz), link: link || w.linkPlaceholder })

  const rows: { key: string; name: string; guess?: Guess }[] = [
    ...all.map((g) => ({ key: g.id, name: g.name, guess: g })),
    ...waiting.map((name) => ({ key: `wait:${name}`, name })),
  ].filter((row) => (filter === 'all' ? true : filter === 'none' ? !row.guess : row.guess?.rsvp === filter))

  const tabs: [Filter, string, number][] = [
    ['all', w.all, all.length + waiting.length],
    ['yes', w.rsvp.yes, yes.length],
    ['maybe', w.rsvp.maybe, maybe.length],
    ['no', w.rsvp.no, no.length],
    ['none', w.noReply, waiting.length],
  ]
  const tiles: [Filter, number, string, string][] = [
    ['yes', yes.length, w.tileComing({ count: yes.length }), w.tilePeople({ count: people })],
    ['maybe', maybe.length, w.tileMaybe({ count: maybe.length }), w.tileMaybePeople({ count: maybePeople })],
    ['no', no.length, w.tileNo({ count: no.length }), ''],
    ['none', waiting.length, w.tileWaiting({ count: waiting.length }), w.tileInvited({ count: invited.length })],
  ]
  const short = (d: string) => dayLabel(d, locale)
  const dueIndex = days.indexOf(party.dueDate)
  const realIndex = real ? days.indexOf(real.date) : -1
  const weightIndex = (g: number) => Math.max(0, Math.min(bins.length - 1, Math.floor((g - WEIGHT.min) / 200)))
  const sky = all.map((g) => ({ id: g.id, label: g.first, date: g.date || party.dueDate, grams: g.grams || WEIGHT.start, hue: g.hue, mine: false, detail: `${short(g.date)} · ${kg(g.grams, locale)} · ${cm(g.mm, locale)} · ${w.hair[g.hair]}` }))

  return (
    <div className="bs oz">
      <style>{ART_CSS + SKY_CSS + LIVE_CSS + CSS}</style>
      <WatercolorDefs />
      <LiveToasts events={feed.events} w={w} />
      <header className="oz-head">
        <svg className="oz-head-art" viewBox="0 0 800 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <Cloud x={690} y={150} s={1.6} o={0.7} /><Cloud x={560} y={60} s={1} o={0.55} /><Cloud x={80} y={200} s={1.4} o={0.5} />
          <Pearls x1={-10} x2={810} y={-8} sag={40} n={31} r={4.4} />
        </svg>
        <div className="oz-head-top">
          <div>
            <p className="oz-kicker">{w.kicker}</p>
            <h1>{w.title({ parents: party.parents })}</h1>
            <p className="oz-sub">{date} · {time(party.start, locale, tz)} · {party.venue}</p>
          </div>
          {status.status === 'open' && <LiveDot label={w.live} />}
        </div>
        <dl className="oz-big">
          <div><dt>{w.bigPeople}</dt><dd>{people}</dd><small>{w.bigFamilies({ count: yes.length })}{maybePeople ? `, ${w.tileMaybePeople({ count: maybePeople })}` : ''}</small></div>
          <div><dt>{w.bigReplies}</dt><dd>{replies}<em>/{Math.max(replies, invited.length)}</em></dd><small>{w.bigWaiting({ count: waiting.length })}</small></div>
          <div><dt>{w.bigDays}</dt><dd>{Math.max(0, showerDays)}</dd><small>{showerDays > 0 ? (rsvpDays > 0 ? w.bigRsvp({ count: rsvpDays }) : w.rsvpClosed) : w.showerToday}</small></div>
          <div><dt>{w.bigGuesses}</dt><dd>{all.length}</dd><small>{w.datesLine({ date: dayLabel(avgDay, locale, { day: 'numeric', month: 'long' }) })}</small></div>
        </dl>
      </header>

      {status.status && status.status !== 'open' && <p className="oz-status">{status.status === 'opening' ? w.connecting : w.unavailable({ reason: status.reason ?? '' })}</p>}

      <section className="oz-replies">
      <div className="oz-card oz-donut-card">
        <h2>{w.repliesTitle}</h2>
        <Donut label={w.repliesTitle} center={replies} sub={w.tileInvited({ count: Math.max(replies, invited.length) })} parts={[{ n: yes.length, tone: 'yes', text: w.rsvp.yes }, { n: maybe.length, tone: 'maybe', text: w.rsvp.maybe }, { n: no.length, tone: 'no', text: w.rsvp.no }, { n: waiting.length, tone: 'none', text: w.noReply }]} />
      </div>
      <div className="oz-tiles" aria-label={w.repliesTitle}>
        {tiles.map(([key, n, label, sub]) => (
          <button key={key} type="button" className={`oz-tile is-${key} ${filter === key ? 'on' : ''}`} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <b>{n}</b>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
          </button>
        ))}
      </div>
      </section>

      <section className="oz-card oz-ready">
        <h2>{w.readyTitle}</h2>
        <p className="oz-line">{w.readyLine}</p>
        <CopyRow icon="cup" title={w.readyCatering} text={cateringText} w={w} />
        <CopyRow icon="gift" title={w.readyRaffle} text={raffleText} w={w} />
      </section>

      <BabyIsHere party={party} data={data} all={all} w={w} locale={locale} canEdit={status.status === 'open' && status.canEdit !== false} />

      <div className="oz-grid">
        <section className="oz-card">
          <h2>{w.datesTitle}</h2>
          <p className="oz-line">{w.datesLine({ date: dayLabel(avgDay, locale, { day: 'numeric', month: 'long' }) })}</p>
          <Bars
            values={byDay}
            label={w.datesTitle}
            labels={[short(days[0]), short(party.dueDate), short(days[days.length - 1])]}
            marks={[{ at: dueIndex, text: w.due, tone: 'due' }, ...(realIndex >= 0 ? [{ at: realIndex, text: w.born, tone: 'real' as const }] : [])]}
          />
        </section>
        <section className="oz-card">
          <h2>{w.weightTitle}</h2>
          <p className="oz-line">{w.weightLine({ weight: kg(Math.round(avg('grams') / 10) * 10, locale), length: cm(Math.round(avg('mm')), locale) })}</p>
          <Bars
            values={byWeight}
            label={w.weightTitle}
            labels={[kg(WEIGHT.min, locale), kg((WEIGHT.min + WEIGHT.max) / 2, locale), kg(WEIGHT.max, locale)]}
            marks={real ? [{ at: weightIndex(real.grams), text: w.born, tone: 'real' }] : []}
          />
          <ul className="oz-hair">
            {hairCount.map(([h, n]) => <li key={h}><b>{n}</b>{w.hair[h]}</li>)}
          </ul>
        </section>
      </div>

      <section className="oz-card">
        <h2>{w.skyTitle}</h2>
        <p className="oz-line">{w.skyLine}</p>
        <Sky balloons={sky} due={party.dueDate} days={party.guessDays} locale={locale} w={w.sky} real={real} still={reduced} fresh={feed.fresh} />
        {all.length === 0 && <p className="oz-muted oz-empty">{w.noGuesses}</p>}
      </section>

      <section className="oz-card">
        <h2>{w.diaperTitle}</h2>
        <p className="oz-line">{w.diaperLine({ count: tickets })}</p>
        <ul className="oz-diapers">
          {diapers.map(([d, list]) => (
            <li key={d}>
              <span className="oz-d-size">{w.diapers[d]}</span>
              <span className="oz-d-bar"><i style={{ width: `${(list.length / diaperMax) * 100}%` }} /></span>
              <b>{list.length}</b>
              <small>{list.map((g) => g.first).join(', ')}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="oz-card oz-list">
        <div className="oz-list-head">
          <h2>{w.guestsTitle}</h2>
          <div className="oz-tabs" role="tablist">
            {tabs.map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label} <small>{n}</small></button>
            ))}
          </div>
        </div>
        <div className="oz-table" role="table">
          <div className="oz-tr oz-th" role="row">
            <span role="columnheader">{w.colName}</span>
            <span role="columnheader">{w.colReply}</span>
            <span role="columnheader">{w.colPeople}</span>
            <span role="columnheader">{w.colGuess}</span>
            <span role="columnheader">{w.colDiaper}</span>
          </div>
          {rows.map(({ key, name, guess }) => (
            <div key={key} className={`oz-tr ${guess ? '' : 'is-waiting'}`} role="row">
              <span role="cell" className="oz-who">
                <i style={{ background: guess ? hueVar(guess.hue) : 'transparent' }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{name}</b>
                  <small>{guess ? w.replied({ date: guess.at ? shortDate(guess.at, locale, tz) : '' }) : w.notYet}</small>
                </span>
              </span>
              <span role="cell">
                {guess ? <em className={`oz-chip is-${guess.rsvp}`}>{w.rsvp[guess.rsvp]}</em> : <a className="oz-chip is-none" href={whatsapp(nudge(name))} target="_blank" rel="noreferrer">{w.nudge}</a>}
              </span>
              <span role="cell" className="oz-num">{guess && guess.rsvp !== 'no' ? guess.people : '—'}</span>
              <span role="cell" className="oz-guess">{guess ? `${short(guess.date)} · ${kg(guess.grams, locale)} · ${cm(guess.mm, locale)} · ${w.hair[guess.hair]}` : '—'}</span>
              <span role="cell">{guess && guess.diaper !== 'none' ? w.diapers[guess.diaper] : '—'}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="oz-muted oz-empty">{w.nobody}</p>}
        </div>
      </section>

      <section className="oz-wall">
        <h2>{w.wallTitle}</h2>
        <p className="oz-line">{w.wallLine}</p>
        {wishes.length ? (
          <div className="oz-notes">
            {wishes.map((g, i) => (
              <figure key={g.id} className="oz-note" style={{ '--tilt': `${((i * 37) % 5) - 2}deg` } as React.CSSProperties}>
                <Balloon hue={g.hue} size={20} />
                <blockquote>{g.wish}</blockquote>
                <figcaption>{g.name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="oz-muted">{w.noWishes}</p>
        )}
      </section>

      <section className="oz-card oz-share">
        <h2>{w.shareTitle}</h2>
        <p className="oz-line">{w.shareLine}</p>
        <div className="oz-share-body">
          <div>
            <textarea className="oz-message" readOnly value={shareText} aria-label={w.shareTitle} rows={9} />
            <div className="oz-actions">
              <button type="button" className="oz-btn" onClick={async () => { if (await copyText(shareText)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copy}</button>
              <a className="oz-btn ghost" href={whatsapp(shareText)} target="_blank" rel="noreferrer">{w.openWhatsapp}</a>
            </div>
            {!link && <p className="oz-hint">{w.noLink}</p>}
          </div>
          <details className="oz-how" open>
            <summary>{w.howTitle}</summary>
            <ol>
              {(w.howSteps as string[]).map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="oz-muted">{w.howPrivate}</p>
          </details>
        </div>
      </section>
    </div>
  )
}

const CSS = `
.oz { max-width: 1120px; margin: 0 auto; padding: 24px 16px 64px; color: hsl(var(--foreground)); font-family: var(--bs-text); font-size: 15px; line-height: 1.5; }
.oz * { box-sizing: border-box; }
.oz button, .oz input, .oz textarea { font-family: var(--bs-text); }
.oz :focus-visible { outline: 2px solid hsl(var(--primary)); outline-offset: 2px; }
.oz h1, .oz h2 { font-family: var(--bs-display); font-weight: 600; color: hsl(var(--foreground)); }
.oz h1 { margin: 2px 0 4px; font-size: clamp(28px, 4vw, 38px); line-height: 1.1; }
.oz h2 { margin: 0 0 2px; font-size: 23px; }
.oz-head { position: relative; overflow: hidden; margin-bottom: 16px; padding: 26px 22px 20px; border: 1px solid hsl(var(--border)); border-radius: 24px; background: linear-gradient(160deg, color-mix(in oklab, hsl(var(--info)) 12%, hsl(var(--card))), color-mix(in oklab, hsl(var(--chart-7)) 10%, hsl(var(--card)))); }
.oz-head-art { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.oz-head-top { position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
.oz-kicker { margin: 0; color: hsl(var(--muted-foreground)); font-size: 14px; font-weight: 600; }
.oz-sub { margin: 0; color: hsl(var(--muted-foreground)); }
.oz-sub::first-letter { text-transform: uppercase; }
.oz-big { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0 0; }
.oz-big > div { display: grid; align-content: start; padding: 14px 16px; border-radius: 18px; background: color-mix(in oklab, hsl(var(--card)) 82%, transparent); box-shadow: 0 0 0 1px hsl(var(--border)); }
.oz-big dt { order: 1; color: hsl(var(--muted-foreground)); font-size: 13px; font-weight: 700; }
.oz-big dd { order: 0; margin: 0; font: 600 clamp(40px, 6vw, 56px)/1 var(--bs-display); color: hsl(var(--foreground)); font-variant-numeric: lining-nums; }
.oz-big dd em { font-style: normal; font-size: .45em; color: hsl(var(--muted-foreground)); }
.oz-big small { order: 2; margin-top: 4px; color: hsl(var(--muted-foreground)); font-size: 13px; line-height: 1.35; }
.oz-big small::first-letter { text-transform: uppercase; }
.oz-replies { display: grid; grid-template-columns: minmax(220px, 300px) 1fr; gap: 14px; margin-bottom: 14px; }
.oz-replies .oz-tiles { margin: 0; grid-template-columns: 1fr 1fr; }
.oz-donut-card { margin: 0; display: grid; align-content: start; }
.oz-donut { position: relative; width: 170px; margin: 10px auto 0; }
.oz-donut svg { display: block; width: 100%; transform: rotate(-90deg); }
.oz-donut-track { fill: none; stroke: hsl(var(--muted)); stroke-width: 12; }
.oz-donut-arc { fill: none; stroke-width: 12; stroke-linecap: round; }
.oz-donut-arc.is-yes { stroke: hsl(var(--success)); }
.oz-donut-arc.is-maybe { stroke: hsl(var(--warning)); }
.oz-donut-arc.is-no { stroke: hsl(var(--muted-foreground)); }
.oz-donut-arc.is-none { stroke: color-mix(in oklab, hsl(var(--chart-7)) 55%, hsl(var(--card))); }
.oz-donut figcaption { position: absolute; inset: 0; display: grid; place-content: center; gap: 4px; text-align: center; }
.oz { font-variant-numeric: lining-nums tabular-nums; }
.oz-donut figcaption b { font: 600 40px/1 var(--bs-display); }
.oz-donut figcaption span { color: hsl(var(--muted-foreground)); font-size: 12px; }
.oz-tile.is-none::before, .oz-tile.is-yes::before, .oz-tile.is-maybe::before, .oz-tile.is-no::before { content: ''; width: 10px; height: 10px; margin-bottom: 6px; border-radius: 50%; }
.oz-tile.is-yes::before { background: hsl(var(--success)); }
.oz-tile.is-maybe::before { background: hsl(var(--warning)); }
.oz-tile.is-no::before { background: hsl(var(--muted-foreground)); }
.oz-tile.is-none::before { background: color-mix(in oklab, hsl(var(--chart-7)) 55%, hsl(var(--card))); }
.oz-ready-row { display: grid; grid-template-columns: auto 1fr auto; gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid hsl(var(--border)); }
.oz-ready-row p { margin: 2px 0 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.oz-ready-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.oz-ready-row .oz-btn { gap: 6px; }
.oz .bs-toasts { top: 64px; }
.oz-status { padding: 10px 14px; border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
.oz-tile { display: grid; gap: 0; justify-items: start; padding: 14px 16px; border: 1px solid hsl(var(--border)); border-radius: 16px; background: hsl(var(--card)); color: hsl(var(--foreground)); text-align: left; cursor: pointer; }
.oz-tile b { font: 600 34px/1.05 var(--bs-display); }
.oz-tile span { font-weight: 700; }
.oz-tile small { color: hsl(var(--muted-foreground)); }
.oz-tile.on { border-color: hsl(var(--primary)); box-shadow: 0 0 0 1px hsl(var(--primary)); }
.oz-tile.is-yes b { color: hsl(var(--success)); }
.oz-tile.is-maybe b { color: hsl(var(--warning)); }
.oz-tile.is-none b { color: hsl(var(--muted-foreground)); }
.oz-card { margin-bottom: 14px; padding: 18px; border: 1px solid hsl(var(--border)); border-radius: 18px; background: hsl(var(--card)); }
.oz-line { margin: 0 0 12px; color: hsl(var(--muted-foreground)); }
.oz-muted { margin: 6px 0; color: hsl(var(--muted-foreground)); font-size: 14px; }
.oz-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.oz-grid .oz-card { margin-bottom: 14px; }
.oz-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 9px 18px; border: 1px solid hsl(var(--primary)); border-radius: 999px; background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); font-weight: 700; font-size: 14px; text-decoration: none; cursor: pointer; }
.oz-btn.ghost { background: transparent; color: hsl(var(--foreground)); border-color: hsl(var(--border)); }
.oz-btn:disabled { opacity: .6; }
.oz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.oz-error { margin: 0; color: hsl(var(--destructive)); font-weight: 700; }

/* Baby is here */
.oz-born { border-color: color-mix(in oklab, hsl(var(--warning)) 55%, hsl(var(--border))); background: linear-gradient(180deg, color-mix(in oklab, hsl(var(--warning)) 10%, hsl(var(--card))), hsl(var(--card)) 60%); }
.oz-born-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
.oz-born-head .oz-line::first-letter { text-transform: uppercase; }
.oz-born-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin: 8px 0 14px; }
.oz-born-form label, .oz-born-hair > span { display: grid; gap: 4px; font-weight: 700; font-size: 14px; }
.oz-born-form small { color: hsl(var(--muted-foreground)); font-weight: 400; }
.oz-born-form input { padding: 9px 12px; border: 1px solid hsl(var(--input)); border-radius: 10px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 15px; }
.oz-born-hair { grid-column: 1 / -1; display: grid; gap: 6px; }
.oz-born-hair div { display: flex; flex-wrap: wrap; gap: 6px; }
.oz-born-hair button { padding: 7px 14px; border: 1px solid hsl(var(--border)); border-radius: 999px; background: hsl(var(--card)); color: hsl(var(--foreground)); font-weight: 600; cursor: pointer; }
.oz-born-hair button[aria-checked='true'] { border-color: hsl(var(--primary)); box-shadow: 0 0 0 1px hsl(var(--primary)); }
.oz-born-form .oz-error, .oz-born-form .oz-actions { grid-column: 1 / -1; }
.oz-rank { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.oz-rank li { display: grid; grid-template-columns: 30px minmax(120px, 1fr) auto; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 12px; }
.oz-rank li.is-top { background: color-mix(in oklab, hsl(var(--warning)) 12%, hsl(var(--card))); }
.oz-rank-n { font: 600 22px var(--bs-display); color: hsl(var(--muted-foreground)); }
.oz-rank li.is-top .oz-rank-n { color: hsl(var(--foreground)); }
.oz-rank-who { display: flex; align-items: center; gap: 8px; font-weight: 700; }
.oz-rank-who i { width: 12px; height: 12px; border-radius: 50%; flex: none; }
.oz-rank-off { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; }
.oz-rank-off em { padding: 2px 8px; border-radius: 999px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); font-style: normal; font-size: 12px; font-weight: 700; white-space: nowrap; }

/* Charts */
.oz-bars { position: relative; margin: 18px 0 0; padding-top: 18px; }
.oz-bars svg { display: block; width: 100%; height: 130px; }
.oz-bar { fill: hsl(var(--primary)); opacity: .8; }
.oz-axis { stroke: hsl(var(--border)); stroke-width: 1; vector-effect: non-scaling-stroke; }
.oz-bars figcaption { display: flex; justify-content: space-between; margin-top: 6px; color: hsl(var(--muted-foreground)); font-size: 12px; }
.oz-mark { position: absolute; top: 0; bottom: 22px; display: flex; flex-direction: column; align-items: center; transform: translateX(-50%); font-size: 11px; font-weight: 700; color: hsl(var(--muted-foreground)); pointer-events: none; white-space: nowrap; }
.oz-mark i { order: 2; flex: 1; border-left: 1.5px dashed currentColor; margin-top: 2px; }
.oz-mark.is-real { color: hsl(var(--warning)); }
.oz-hair { display: flex; gap: 10px; margin: 14px 0 0; padding: 0; list-style: none; }
.oz-hair li { flex: 1; padding: 8px 10px; border-radius: 12px; background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); font-size: 13px; }
.oz-hair b { display: block; font: 600 22px/1.1 var(--bs-display); color: hsl(var(--foreground)); }
.oz .bs-sky { height: 360px; }

/* Diapers */
.oz-diapers { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.oz-diapers li { display: grid; grid-template-columns: 88px 1fr 28px; grid-template-areas: 'size bar n' '. who who'; align-items: center; column-gap: 10px; }
.oz-d-size { grid-area: size; font-weight: 700; }
.oz-d-bar { grid-area: bar; height: 12px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.oz-d-bar i { display: block; height: 100%; border-radius: 999px; background: hsl(var(--primary)); }
.oz-diapers b { grid-area: n; text-align: right; }
.oz-diapers small { grid-area: who; color: hsl(var(--muted-foreground)); }

/* Guest list */
.oz-list-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }
.oz-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.oz-tabs button { min-height: 36px; padding: 5px 12px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font-weight: 600; font-size: 13px; cursor: pointer; }
.oz-tabs button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
.oz-tr { display: grid; grid-template-columns: minmax(180px, 1.4fr) 110px 70px minmax(200px, 2fr) 100px; align-items: center; gap: 10px; padding: 10px 4px; border-top: 1px solid hsl(var(--border)); }
.oz-th { border-top: 0; color: hsl(var(--muted-foreground)); font-size: 12px; font-weight: 700; }
.oz-who { display: flex; align-items: center; gap: 10px; }
.oz-who i { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 50%; border: 1px solid hsl(var(--border)); color: hsl(var(--foreground)); font-style: normal; font-weight: 800; font-size: 13px; }
.oz-who b { display: block; }
.oz-who small { color: hsl(var(--muted-foreground)); }
.oz-tr.is-waiting b { color: hsl(var(--muted-foreground)); }
.oz-chip { display: inline-block; padding: 3px 10px; border-radius: 999px; font-style: normal; font-size: 12px; font-weight: 700; text-decoration: none; }
.oz-chip.is-yes { background: hsl(var(--success) / .15); color: hsl(var(--success)); }
.oz-chip.is-maybe { background: hsl(var(--warning) / .18); color: color-mix(in oklab, hsl(var(--warning)) 70%, hsl(var(--foreground))); }
.oz-chip.is-no { background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); }
.oz-chip.is-none { border: 1px solid hsl(var(--primary)); color: hsl(var(--primary)); }
.oz-guess { color: hsl(var(--muted-foreground)); font-size: 14px; }
.oz-empty { padding: 12px 4px; }

/* Wishes */
.oz-wall { margin: 26px 0 14px; }
.oz-notes { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }
.oz-note { margin: 0; padding: 14px 16px; border-radius: 16px; border: 1px solid hsl(var(--border)); background: hsl(var(--card)); transform: rotate(var(--tilt)); }
.oz-note blockquote { margin: 4px 0 8px; font: 500 italic 18px/1.4 var(--bs-display); }
.oz-note figcaption { color: hsl(var(--muted-foreground)); font-size: 13px; font-weight: 700; }

/* Share */
.oz-share-body { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.oz-message { width: 100%; padding: 12px; border: 1px solid hsl(var(--input)); border-radius: 12px; background: hsl(var(--background)); color: hsl(var(--foreground)); font-size: 14px; resize: vertical; }
.oz-hint { margin: 8px 0 0; color: hsl(var(--muted-foreground)); font-size: 13px; }
.oz-how summary { cursor: pointer; font-weight: 700; }
.oz-how ol { margin: 8px 0; padding-left: 20px; }
.oz-how li { margin: 4px 0; }

@media (max-width: 760px) {
  .oz-tiles { grid-template-columns: 1fr 1fr; }
  .oz-big { grid-template-columns: 1fr 1fr; }
  .oz-replies { grid-template-columns: 1fr; }
  .oz-ready-row { grid-template-columns: auto 1fr; }
  .oz-ready-row .oz-btn { grid-column: 2; justify-self: start; }
  .oz-grid, .oz-share-body { grid-template-columns: 1fr; }
  .oz-th { display: none; }
  .oz-tr { grid-template-columns: 1fr auto; grid-template-areas: 'who reply' 'guess guess'; row-gap: 4px; }
  .oz-tr > :nth-child(1) { grid-area: who; }
  .oz-tr > :nth-child(2) { grid-area: reply; }
  .oz-tr > :nth-child(3), .oz-tr > :nth-child(5) { display: none; }
  .oz-tr > :nth-child(4) { grid-area: guess; padding-left: 42px; }
  .oz-rank li { grid-template-columns: 26px 1fr; }
  .oz-rank-off { grid-column: 2; justify-content: flex-start; }
}
`
