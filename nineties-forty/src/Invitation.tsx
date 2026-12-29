import * as React from 'react'
import { ART_CSS, CONFETTI_CSS, PAGER_CSS, Bolt, Burst, Butterfly, Cassette, Confetti, Crt, DetailIcon, Flame, LookIcon, Pager, Sparkle, VhsTape } from './art'
import { LOOKS, ago, calendarFile, copyText, daysUntil, directions, firstName, googleCalendar, longDate, replies, shortDate, sides, slug, stamp, time, tracklist, useLiveFeed, useMixtape, useNow, useReducedMotion, useSounds, whatsapp } from './party'
import type { LiveEvent, Look, MixtapeStore, Party, Reply, Rsvp } from './party'

/*
 * The invitation guests open from a web link. A VHS tape waits under a CRT television: the guest
 * taps it (or drags it into the VCR) and a short home video plays the birthday, the date and the
 * place, with the camcorder's PLAY and date stamp in the corners. Then the details, the pager
 * countdown, and the shared mixtape: every reply adds one song to a cassette whose J-card lists
 * Side A and Side B. Each reply is the guest's own row of the `nineties-forty-mixtape` store; of the
 * others, the rules let a guest see only first names, replies, songs and outfits.
 */

type W = Record<string, any>
type Sounds = ReturnType<typeof useSounds>

interface Form {
  name: string
  rsvp: Rsvp | ''
  plus: number
  song: string
  artist: string
  look: Look | ''
  dedication: string
}

const EMPTY: Form = { name: '', rsvp: '', plus: 0, song: '', artist: '', look: '', dedication: '' }
const fromReply = (r: Reply): Form => ({ name: r.name, rsvp: r.rsvp, plus: r.plus, song: r.song, artist: r.artist, look: r.look, dedication: r.dedication })

/** The television: antenna, a curved screen with grain and scanlines, knobs on the side. */
function Tv({ children, tone = 'dark', tracking = true, className = '' }: { children: React.ReactNode; tone?: 'blue' | 'dark' | 'snow'; tracking?: boolean; className?: string }) {
  return (
    <div className={`nf-tv ${className}`}>
      <svg className="nf-antenna" viewBox="0 0 160 70" aria-hidden="true">
        <path d="M80 66 34 6M80 66l52-58" stroke="#8d88a8" strokeWidth="3" strokeLinecap="round" />
        <circle cx="34" cy="6" r="4" fill="var(--nf-pink)" /><circle cx="132" cy="8" r="4" fill="var(--nf-cyan)" />
        <path d="M58 70a22 14 0 0 1 44 0Z" fill="var(--nf-plastic-lo)" />
      </svg>
      <div className="nf-tv-body">
        <div className={`nf-screen is-${tone}`}>
          {children}
          <Crt tracking={tracking} />
          <div className="nf-glass" aria-hidden="true" />
        </div>
        <div className="nf-tv-side" aria-hidden="true">
          <i className="nf-knob" /><i className="nf-knob small" />
          <span className="nf-grille" />
          <b className="nf-led" />
        </div>
      </div>
    </div>
  )
}

/** The VCR under the television, with its tape slot and clock. */
const Vcr = React.forwardRef<HTMLDivElement, { clock: string; blinking?: boolean; loaded?: boolean }>(function Vcr({ clock, blinking, loaded }, slotRef) {
  return (
    <div className="nf-vcr" aria-hidden="true">
      <div className={`nf-slot ${loaded ? 'is-loaded' : ''}`} ref={slotRef}><i /></div>
      <div className={`nf-vcr-clock ${blinking ? 'is-blink' : ''}`}>{clock}</div>
      <div className="nf-vcr-keys"><i>◀◀</i><i>▶</i><i>■</i><i>▶▶</i></div>
    </div>
  )
})

/** The opener: insert the tape, watch the home video. */
function Opening({ party, w, locale, sounds, reduced, replay, crowd, onDone }: { party: Party; w: W; locale: string; sounds: Sounds; reduced: boolean; replay: boolean; crowd: React.ReactNode; onDone: () => void }) {
  const [phase, setPhase] = React.useState<'idle' | 'inserting' | 'snow' | 'play' | 'stop'>(replay ? 'snow' : 'idle')
  const [card, setCard] = React.useState(0)
  const [drag, setDrag] = React.useState({ x: 0, y: 0, on: false })
  const [fly, setFly] = React.useState<{ x: number; y: number } | null>(null)
  const slotRef = React.useRef<HTMLDivElement>(null)
  const tapeRef = React.useRef<HTMLButtonElement>(null)
  const start = React.useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms))
  const tz = party.timeZone
  const st = stamp(party.start, locale, tz)
  const cards = 5
  const cardMs = reduced ? 1500 : 1750

  const play = React.useCallback(() => {
    setPhase('play')
    setCard(0)
    for (let i = 1; i < cards; i++) later(() => setCard(i), i * cardMs)
    later(() => setPhase('stop'), cards * cardMs)
    later(onDone, cards * cardMs + 700)
  }, [cardMs, onDone])

  React.useEffect(() => {
    if (replay) later(play, 500)
  }, [])

  const insert = () => {
    if (phase !== 'idle') return
    const slot = slotRef.current?.getBoundingClientRect()
    const tape = tapeRef.current?.getBoundingClientRect()
    if (slot && tape) setFly({ x: slot.left + slot.width / 2 - (tape.left + tape.width / 2) + drag.x, y: slot.top + slot.height / 2 - (tape.top + tape.height / 2) + drag.y })
    setDrag({ x: 0, y: 0, on: false })
    setPhase('inserting')
    sounds.clunk()
    later(() => setPhase('snow'), reduced ? 150 : 650)
    later(play, reduced ? 500 : 1350)
  }

  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'idle') return
    start.current = { x: e.clientX, y: e.clientY, moved: false }
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.hypot(dx, dy) > 6) s.moved = true
    if (s.moved) setDrag({ x: dx, y: Math.min(dy, 40), on: true })
  }
  const onUp = () => {
    const s = start.current
    if (!s) return
    if (s.moved) {
      const slot = slotRef.current?.getBoundingClientRect()
      const tape = tapeRef.current?.getBoundingClientRect()
      // Close enough to the slot, or pushed well upward: it goes in.
      if (slot && tape && (tape.top < slot.bottom + 70 || drag.y < -90)) insert()
      else setDrag({ x: 0, y: 0, on: false })
    }
    later(() => (start.current = null), 0)
  }
  const onClick = () => {
    if (start.current?.moved) return
    insert()
  }

  const screen =
    phase === 'idle' || phase === 'inserting' ? (
      <div className="nf-osd-blue">
        <span className="nf-osd tl">{w.osdNoTape}</span>
        <p className="nf-osd-center">{w.osdInsert}</p>
        <span className="nf-osd br">12:00</span>
      </div>
    ) : phase === 'snow' ? (
      <div className="nf-snow" />
    ) : (
      <div className={`nf-video ${phase === 'stop' ? 'is-stop' : ''}`}>
        <span className="nf-osd tl">{phase === 'stop' ? w.osdStop : w.osdPlay}</span>
        <span className="nf-osd tr">SP</span>
        <div className="nf-card" key={card}>
          {card === 0 && <p className="nf-c-small">{w.introA}</p>}
          {card === 1 && (
            <>
              <p className="nf-c-name">{party.name}</p>
              <p className="nf-c-small">{w.turns({ age: party.age })}</p>
            </>
          )}
          {card === 2 && (
            <>
              <p className="nf-c-mid nf-cap">{longDate(party.start, locale, tz)}</p>
              <p className="nf-c-small">{time(party.start, locale, tz)}</p>
            </>
          )}
          {card === 3 && (
            <>
              <p className="nf-c-small">{w.introAt}</p>
              <p className="nf-c-mid">{party.venue}</p>
            </>
          )}
          {card === 4 && <p className="nf-c-mid">{w.introEnd}</p>}
        </div>
        <span className="nf-osd bl">{w.osdTape}</span>
        <span className="nf-osd br">{st.date}<br />{st.time}</span>
      </div>
    )

  return (
    <div className={`nf-open is-${phase}`}>
      <button type="button" className="nf-skip" onClick={onDone}>{w.skip}</button>
      <header className="nf-cover-head">
        <span className="nf-sticker nf-wobble nf-cover-burst" style={{ '--r': '12deg' } as React.CSSProperties}><Burst text={String(party.age)} size={74} /></span>
        <h1 className="nf-cover-name">{party.name}</h1>
        <p className="nf-cover-line">{w.coverLine({ age: party.age })}</p>
      </header>
      <div className="nf-set">
        <Tv tone={phase === 'idle' || phase === 'inserting' ? 'blue' : phase === 'snow' ? 'snow' : 'dark'} tracking={phase !== 'idle'}>
          {screen}
        </Tv>
        <Vcr ref={slotRef} clock={phase === 'play' ? '▶ PLAY' : phase === 'stop' ? '■ STOP' : '12:00'} blinking={phase === 'idle'} loaded={phase !== 'idle'} />
      </div>
      <div className="nf-tape-zone">
        {phase === 'idle' || phase === 'inserting' ? (
          <button
            type="button"
            ref={tapeRef}
            className={`nf-tape ${drag.on ? 'is-drag' : ''} ${phase === 'inserting' ? 'is-in' : ''}`}
            style={{ transform: fly && phase === 'inserting' ? `translate(${fly.x}px, ${fly.y}px) scale(.62, .2)` : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.on ? drag.x / 30 : -3}deg)` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => { start.current = null; setDrag({ x: 0, y: 0, on: false }) }}
            onClick={onClick}
            aria-label={w.insertLabel}
          >
            <VhsTape label={party.tapeLabel || w.tapeLabel({ name: party.name.toLocaleUpperCase(locale), age: party.age })} width={184} />
            <span className="nf-tape-cta" aria-hidden="true"><i />{w.tapLabel}</span>
          </button>
        ) : (
          <p className="nf-now">{phase === 'stop' ? w.osdStop : w.nowPlaying}</p>
        )}
        {phase === 'idle' && <p className="nf-hint">{w.insertHint}</p>}
      </div>
      <div className="nf-cover-crowd">{crowd}</div>
    </div>
  )
}

/** Each look's colour, for the guests' initials. */
const LOOK_COLOR: Record<Look, string> = { neon: 'var(--nf-lime)', flannel: 'var(--nf-orange)', denim: 'var(--nf-cyan)', plaid: 'var(--nf-pink)', tracksuit: 'var(--nf-violet)' }

/** One line for what another guest just did. */
const eventText = (e: LiveEvent, w: W) =>
  e.kind === 'song' ? w.evSong({ name: e.first, song: e.song }) : e.kind === 'joined' && e.rsvp === 'yes' ? w.evComing({ name: e.first }) : e.kind === 'joined' ? w.evReplied({ name: e.first }) : w.evChanged({ name: e.first })

/** Who is already coming: their initials, how many, and the latest news, live. */
function Crowd({ all, coming, events, fresh, live, now, w }: { all: Reply[]; coming: number; events: LiveEvent[]; fresh: ReadonlySet<string>; live: boolean; now: number; w: W }) {
  const yes = all.filter((r) => r.rsvp === 'yes')
  const faces = yes.slice(-5).reverse()
  const extra = Math.max(0, coming - faces.length)
  const latest = events[0]
  const last = yes[yes.length - 1]
  const line = latest ? `${eventText(latest, w)} · ${ago(latest.at, now, w)}` : last ? w.lastIn({ name: last.first }) : ''
  return (
    <div className="nf-crowd">
      {faces.length > 0 && (
        <div className="nf-faces" aria-hidden="true">
          {faces.map((r) => (
            <i key={r.id} className={fresh.has(r.id) ? 'is-new' : ''} style={{ '--c': LOOK_COLOR[r.look] } as React.CSSProperties}>{r.first.slice(0, 1)}</i>
          ))}
          {extra > 0 && <i className="is-more">+{extra}</i>}
        </div>
      )}
      <div className="nf-crowd-text">
        <p className="nf-crowd-n">{coming > 0 ? w.alreadyIn({ count: coming }) : w.beFirst}</p>
        {line && <p className="nf-crowd-line" key={latest?.key ?? 'last'}>{line}</p>}
      </div>
      {live && <span className="nf-live"><i aria-hidden="true" />{w.live}</span>}
    </div>
  )
}

/** A small note when another guest replies while the page is open; it leaves after a few seconds. */
function LiveToast({ event, w }: { event?: LiveEvent; w: W }) {
  const [shown, setShown] = React.useState<LiveEvent | null>(null)
  React.useEffect(() => {
    if (!event) return
    setShown(event)
    const id = setTimeout(() => setShown(null), 5200)
    return () => clearTimeout(id)
  }, [event?.key])
  return (
    <div className="nf-toast-slot" role="status" aria-live="polite">
      {shown && (
        <p className="nf-toast" key={shown.key}>
          <i aria-hidden="true" />
          <span>{eventText(shown, w)}</span>
          <small>{w.justNow}</small>
        </p>
      )}
    </div>
  )
}

/** The closing card guests see: this was made with Kunobi, make your own. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="nf-made">
      <svg viewBox="0 0 64 40" width="56" height="35" aria-hidden="true">
        <rect x="2" y="2" width="60" height="36" rx="4" fill="var(--nf-plastic)" stroke="var(--nf-pink)" strokeWidth="2.5" />
        <rect x="9" y="8" width="46" height="10" rx="1.5" fill="var(--nf-paper)" />
        <circle cx="21" cy="27" r="5" fill="none" stroke="var(--nf-cyan)" strokeWidth="2.5" /><circle cx="43" cy="27" r="5" fill="none" stroke="var(--nf-cyan)" strokeWidth="2.5" />
      </svg>
      <p>{w.madeWith}</p>
      <a className="nf-btn" href="https://kunobi.com" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** One choice of the reply, drawn as a VCR key. */
const RSVP_KEYS: Record<Rsvp, string> = { yes: '▶', maybe: '❚❚', no: '■' }

/**
 * `guest` is false for the hosts (the owner in Kunobi, an editor on the link): they do not get the
 * "made with Kunobi" card. `opened` starts past the tape, for review pages.
 */
export function Invitation({ party, w, locale, guest, opened = false, onUnlock }: { party: Party; w: W; locale: string; guest: boolean; opened?: boolean; onUnlock?: () => void }) {
  const { data, status, edit } = useMixtape()
  const reduced = useReducedMotion()
  const [sound, setSound] = React.useState(false)
  const sounds = useSounds(sound)
  const [stage, setStage] = React.useState<'opening' | 'replay' | 'open'>(opened ? 'open' : 'opening')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [justSaved, setJustSaved] = React.useState(false)
  const [rsvpInView, setRsvpInView] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 640)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const [page, setPage] = React.useState(0)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const tapeRef = React.useRef<HTMLElement>(null)
  const now = useNow(15000)

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const mine = actorId ? all.find((r) => r.id === actorId) : undefined
  const { events, fresh } = useLiveFeed(all, data !== undefined, actorId)
  const showForm = !mine || editing
  const list = React.useMemo(() => tracklist(all), [all])
  const { a: sideA, b: sideB } = sides(list)

  React.useEffect(() => {
    const el = rsvpRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setRsvpInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const tz = party.timeZone
  const start = party.start
  const when = longDate(start, locale, tz)
  const hours = w.fromTo({ start: time(start, locale, tz), end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(start, now)
  const st = stamp(start, locale, tz)
  const calTitle = w.calendarTitle({ name: party.name, age: party.age })
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))

  const coming = status.totals?.coming ?? all.filter((r) => r.rsvp === 'yes').length
  const plus = status.totals?.plus ?? all.filter((r) => r.rsvp === 'yes').reduce((n, r) => n + r.plus, 0)
  const looks = LOOKS.map((l) => ({ look: l, n: status.totals?.[l] ?? all.filter((r) => r.rsvp !== 'no' && r.look === l).length }))
  const lookMax = Math.max(1, ...looks.map((l) => l.n))

  // The pager cycles its messages; a tap moves it on (and beeps, with sound on).
  const pages: string[] = [
    days > 0 ? w.pagerDays({ count: days }) : days === 0 ? w.pagerToday : w.pagerAfter,
    `${st.date} ${st.time}`,
    w.pagerSong,
    w.pagerCode,
  ]
  React.useEffect(() => {
    if (stage !== 'open' || reduced) return
    const id = setInterval(() => setPage((p) => p + 1), 3200)
    return () => clearInterval(id)
  }, [stage, reduced])

  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.rsvp) return setError(w.errRsvp)
    if (form.rsvp !== 'no' && !form.song.trim()) return setError(w.errSong)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    setError('')
    setSaving(true)
    const going = form.rsvp !== 'no'
    const result = await edit((draft: MixtapeStore) => {
      const before = draft.guests[id]
      draft.guests[id] = {
        name: form.name.trim(),
        first: firstName(form.name),
        rsvp: form.rsvp as Rsvp,
        plus: going ? form.plus : 0,
        song: form.song.trim(),
        artist: form.artist.trim(),
        look: (form.look || 'neon') as Look,
        dedication: form.dedication.trim(),
        // The DJ's place for the song stays while the song does; a new song joins at the end.
        track: before && before.song === form.song.trim() ? before.track ?? 0 : 0,
        at: before?.at || new Date().toISOString(),
      }
    })
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(result?.reason || w.notSaved)
    setEditing(false)
    setJustSaved(true)
    sounds.jingle()
    setTimeout(() => toSection(rsvpRef.current), 50)
  }

  const startEdit = () => {
    if (mine) setForm(fromReply(mine))
    setEditing(true)
    setJustSaved(false)
  }

  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.rsvp]],
        ...(mine.rsvp !== 'no' ? ([[w.sumPlus, mine.plus ? w.yesPlus : w.noPlus]] as [string, string][]) : []),
        ...(mine.song ? ([[w.sumSong, mine.artist ? `${mine.song} · ${mine.artist}` : mine.song]] as [string, string][]) : []),
        ...(mine.rsvp !== 'no' ? ([[w.sumLook, w.looks[mine.look]]] as [string, string][]) : []),
        ...(mine.dedication ? ([[w.sumDedication, mine.dedication]] as [string, string][]) : []),
      ]
    : []

  const Track = ({ r, n }: { r: Reply; n: number }) => (
    <li className={`${r.id === actorId ? 'is-mine' : ''} ${fresh.has(r.id) || (r.id === actorId && justSaved) ? 'is-new' : ''}`}>
      <span className="nf-tn">{n}</span>
      <span className="nf-tt">
        <b>{r.song}</b>
        {r.artist && <em> · {r.artist}</em>}
        <small>{r.id === actorId ? w.you : w.trackBy({ name: r.first })}</small>
      </span>
    </li>
  )

  const crowd = <Crowd all={all} coming={coming} events={events} fresh={fresh} live={open} now={now} w={w} />
  const dateParts = (o: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(locale, { timeZone: tz, ...o }).format(new Date(start))
    } catch {
      return new Intl.DateTimeFormat(undefined, o).format(new Date(start))
    }
  }
  const detailKinds = new Set(['wear', 'music', 'food', 'gifts'])

  return (
    <div className="nf-art nf-inv" ref={rootRef}>
      <style>{ART_CSS + PAGER_CSS + CONFETTI_CSS + CSS}</style>
      <LiveToast event={events[0]} w={w} />
      <button type="button" className={`nf-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>
      <div className="nf-room" aria-hidden="true"><div className="nf-memphis" /></div>

      <div className="nf-col">
        {stage !== 'open' ? (
          <Opening
            key={stage}
            party={party}
            w={w}
            locale={locale}
            sounds={sounds}
            reduced={reduced}
            replay={stage === 'replay'}
            crowd={crowd}
            onDone={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }}
          />
        ) : (
          <>
            <header className="nf-hero">
              <div className="nf-hero-tv">
              <span className="nf-sticker nf-wobble" style={{ left: -8, top: 226, '--r': '-12deg' } as React.CSSProperties}><Burst text={String(party.age)} size={78} /></span>
              <span className="nf-sticker nf-wobble" style={{ right: 4, top: 18, '--r': '14deg' } as React.CSSProperties}><Butterfly size={50} /></span>
              <span className="nf-sticker" style={{ right: -4, top: 210 }}><Sparkle size={30} /></span>
              <span className="nf-sticker nf-wobble" style={{ left: 2, top: 30, '--r': '-10deg' } as React.CSSProperties}><Bolt size={40} /></span>
              <Tv tone="dark" className="is-hero">
                <div className="nf-video">
                  <span className="nf-osd tl">{w.osdPlay}</span>
                  <span className="nf-osd tr">SP</span>
                  <div className="nf-card is-still">
                    <p className="nf-c-name">{party.name}</p>
                    <p className="nf-c-small">{w.turns({ age: party.age })}</p>
                  </div>
                  <span className="nf-osd br">{st.date}<br />{st.time}</span>
                </div>
              </Tv>
              </div>
              <div className="nf-hero-text">
                <h1 className="nf-title"><span>{w.nightTitle}</span></h1>
                <p className="nf-lead">{party.welcome}</p>
                <p className="nf-meta"><span className="nf-cap">{when}</span> · {time(start, locale, tz)} · {party.venue}</p>
                {crowd}
                <div className="nf-hero-actions">
                  {!mine && <button type="button" className="nf-rec small" onClick={() => toSection(rsvpRef.current)}><i aria-hidden="true" />{w.float}</button>}
                  <button type="button" className="nf-ghost" onClick={() => setStage('replay')}>◀◀ {w.rewatch}</button>
                </div>
              </div>
            </header>

            <section className="nf-pager-wrap">
              <button type="button" className="nf-pager-btn" onClick={() => { setPage((p) => p + 1); sounds.beep(page) }} aria-label={w.pagerLabel}>
                <Pager>
                  <span className="nf-pager-line" key={page % pages.length}>{pages[page % pages.length]}</span>
                </Pager>
              </button>
              <p className="nf-pager-note">{w.pagerNote}</p>
            </section>

            <section className="nf-details">
              <h2 className="nf-h2">{w.detailsTitle}</h2>
              <div className="nf-item is-when">
                <div className="nf-datebox" aria-hidden="true">
                  <span>{dateParts({ month: 'short' }).replace('.', '')}</span>
                  <b>{dateParts({ day: 'numeric' })}</b>
                  <small>{dateParts({ weekday: 'short' }).replace('.', '')}</small>
                </div>
                <h3><DetailIcon kind="when" size={22} />{w.when}</h3>
                <p className="nf-cap nf-big">{when}</p>
                <p className="nf-sub">{hours}</p>
                <div className="nf-actions">
                  <a className="nf-btn" href={calendarFile(party, calTitle, party.welcome)} download={`${slug(party.name)}-${party.age}.ics`}>{w.addCalendar}</a>
                  <a className="nf-btn ghost" href={googleCalendar(party, calTitle, party.welcome)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                </div>
              </div>
              <div className="nf-item is-where">
                <h3><DetailIcon kind="where" size={22} />{w.where}</h3>
                <p className="nf-big">{party.venue}</p>
                <p className="nf-sub">{party.address}</p>
                <div className="nf-actions">
                  <a className="nf-btn" href={directions(party)} target="_blank" rel="noreferrer">{w.directions}</a>
                  <button type="button" className="nf-btn ghost" onClick={async () => { if (await copyText(`${party.venue}, ${party.address}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? w.copied : w.copyAddress}</button>
                </div>
              </div>
              <div className="nf-facts">
                {party.details.map((d) => (
                  <div key={d.id} className="nf-fact">
                    <span className="nf-fact-icon"><DetailIcon kind={detailKinds.has(d.id) ? d.id : 'music'} size={24} /></span>
                    <h3>{d.title}</h3>
                    <p>{d.text}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="nf-mix" ref={tapeRef} id="nf-mixtape">
              <div className="nf-mix-head">
                <h2 className="nf-h2">{w.mixTitle}</h2>
                {open && <span className="nf-live"><i aria-hidden="true" />{w.live}</span>}
              </div>
              <p className="nf-line">{w.mixLine}</p>
              <div className="nf-mix-body">
              <div className="nf-mix-tape">
              <div className="nf-cassette"><Cassette title={w.mixLabel({ name: party.name, age: party.age })} side="A" playing={!reduced} /></div>
              <div className="nf-jcard">
                <div className="nf-jspine"><span>{w.mixLabel({ name: party.name, age: party.age })}</span><span>{st.date}</span></div>
                <div className="nf-jsides">
                  {[['A', sideA, 0], ['B', sideB, sideA.length]].map(([side, songs, offset]) => (
                    <div key={side as string} className="nf-jside">
                      <h3>{w.side({ side })}</h3>
                      <ol>
                        {(songs as Reply[]).map((r, i) => <Track key={r.id} r={r} n={(offset as number) + i + 1} />)}
                        {(songs as Reply[]).length === 0 && <li className="nf-empty-track"><span className="nf-tn">{(offset as number) + 1}</span><span className="nf-tt"><b>{w.yourSongHere}</b></span></li>}
                      </ol>
                    </div>
                  ))}
                </div>
                {status.status === 'opening' && <p className="nf-jnote">{w.connectingShort}</p>}
                {open && list.length === 0 && <p className="nf-jnote">{w.mixEmpty}</p>}
              </div>
              {!mine && <button type="button" className="nf-btn" onClick={() => toSection(rsvpRef.current)}>{w.addMine}</button>}
              </div>

              <div className="nf-looks">
                <h3>{w.looksTitle}</h3>
                <ul>
                  {looks.map(({ look, n }) => (
                    <li key={look}>
                      <LookIcon look={look} size={44} />
                      <span>{w.looks[look]}</span>
                      <i><b style={{ width: `${(n / lookMax) * 100}%` }} /></i>
                      <output>{n}</output>
                    </li>
                  ))}
                </ul>
                <p className="nf-sub">{w.crowd({ count: coming + plus })}</p>
              </div>
              </div>
            </section>

            <section className={`nf-rsvp ${showForm ? '' : 'is-done'}`} ref={rsvpRef} id="nf-rsvp">
              {showForm ? (
                <>
                  <h2 className="nf-h2">{w.rsvpTitle}</h2>
                  <p className="nf-line">{w.rsvpLine({ date: rsvpDate })}</p>
                  {status.status === 'opening' && <p className="nf-note">{w.connectingShort}</p>}
                  {open && status.canEdit === false && <p className="nf-note">{w.readOnly}</p>}
                  <form className="nf-form" onSubmit={(e) => e.preventDefault()} noValidate>
                    <div className="nf-field">
                      <label htmlFor="nf-name">{w.yourName}</label>
                      <input id="nf-name" className="nf-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                      <small>{w.nameNote}</small>
                    </div>
                    <div className="nf-field">
                      <span id="nf-coming">{w.coming}</span>
                      <div className="nf-keys" role="radiogroup" aria-labelledby="nf-coming">
                        {(['yes', 'maybe', 'no'] as Rsvp[]).map((r) => (
                          <button key={r} type="button" role="radio" aria-checked={form.rsvp === r} className={`is-${r}`} onClick={() => { set('rsvp', r); sounds.beep(r === 'yes' ? 3 : r === 'maybe' ? 1 : 0) }}>
                            <i aria-hidden="true">{RSVP_KEYS[r]}</i>
                            <span>{w.rsvp[r]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {form.rsvp && form.rsvp !== 'no' && (
                      <div className="nf-field">
                        <span id="nf-plus">{w.plusQuestion}</span>
                        <div className="nf-toggle" role="radiogroup" aria-labelledby="nf-plus">
                          <button type="button" role="radio" aria-checked={form.plus === 0} onClick={() => set('plus', 0)}>{w.justMe}</button>
                          <button type="button" role="radio" aria-checked={form.plus === 1} onClick={() => set('plus', 1)}>{w.withPlus}</button>
                        </div>
                      </div>
                    )}
                    <fieldset className="nf-songbox">
                      <legend>{form.rsvp === 'no' ? w.songTitleNo : w.songTitle}</legend>
                      <div className="nf-field">
                        <label htmlFor="nf-song">{w.song}</label>
                        <input id="nf-song" className="nf-input hand" value={form.song} onChange={(e) => set('song', e.target.value)} placeholder={w.songPlaceholder} maxLength={80} />
                      </div>
                      <div className="nf-field">
                        <label htmlFor="nf-artist">{w.artist}</label>
                        <input id="nf-artist" className="nf-input hand" value={form.artist} onChange={(e) => set('artist', e.target.value)} placeholder={w.artistPlaceholder} maxLength={60} />
                      </div>
                      <small>{w.songNote}</small>
                    </fieldset>
                    {form.rsvp !== 'no' && (
                      <div className="nf-field">
                        <span id="nf-look">{w.lookQuestion}</span>
                        <div className="nf-lookpick" role="radiogroup" aria-labelledby="nf-look">
                          {LOOKS.map((l) => (
                            <button key={l} type="button" role="radio" aria-checked={form.look === l} onClick={() => set('look', l)}>
                              <LookIcon look={l} size={56} />
                              <span>{w.looks[l]}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="nf-field">
                      <label htmlFor="nf-ded">{w.dedication({ name: party.name })} <small>({w.optional})</small></label>
                      <textarea id="nf-ded" className="nf-input" value={form.dedication} onChange={(e) => set('dedication', e.target.value)} placeholder={w.dedicationPlaceholder} maxLength={400} />
                      <small>{w.dedicationNote}</small>
                    </div>
                    {error && <p className="nf-error" role="alert">{error}</p>}
                    {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                    <button type="button" className="nf-rec" onClick={send} disabled={saving}>
                      <i aria-hidden="true" />
                      {saving ? w.saving : w.record}
                    </button>
                    {editing && <button type="button" className="nf-textbtn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                  </form>
                </>
              ) : (
                mine && (
                  <div className={`nf-done ${justSaved ? 'is-new' : ''}`}>
                    {justSaved && <Confetti />}
                    <p className={`nf-recorded ${justSaved ? 'is-stamp' : ''}`}><i aria-hidden="true" /> {w.recorded}</p>
                    <h2 className="nf-h2">{mine.rsvp === 'yes' ? w.thanksYes({ name: mine.first }) : mine.rsvp === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                    <p className="nf-line">{mine.rsvp === 'yes' ? w.thanksYesLine({ when: `${when}, ${time(start, locale, tz)}` }) : mine.rsvp === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine({ name: party.name })}</p>
                    <dl className="nf-summary">
                      {summary.map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                    <div className="nf-actions center">
                      {mine.song && <button type="button" className="nf-btn" onClick={() => toSection(tapeRef.current)}>{w.seeMixtape}</button>}
                      <button type="button" className="nf-btn ghost" onClick={startEdit}>{w.change}</button>
                    </div>
                    {guest && <MadeWith w={w} />}
                  </div>
                )
              )}
            </section>

            {guest && !(mine && !editing) && <MadeWith w={w} />}
            <footer className="nf-foot">
              <Flame size={30} />
              <p>{w.signed({ hosts: party.hosts })}</p>
              {party.whatsapp && <a href={whatsapp(w.questionText({ name: party.name }), party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
              {onUnlock && <button type="button" className="nf-unlock" onClick={onUnlock}>{w.unlock}</button>}
            </footer>
          </>
        )}
      </div>
      {stage === 'open' && !mine && !rsvpInView && scrolled && (
        <button type="button" className="nf-float" onClick={() => toSection(rsvpRef.current)}>
          <i aria-hidden="true" />
          {w.float}
        </button>
      )}
    </div>
  )
}

const CSS = `
.nf-inv { position: relative; min-height: 100vh; overflow: hidden; background: var(--nf-night); color: var(--nf-text); font-family: var(--nf-body); font-size: 17px; line-height: 1.5; }
.nf-inv * { box-sizing: border-box; }
.nf-inv button, .nf-inv a, .nf-inv input, .nf-inv textarea { font-family: var(--nf-body); }
.nf-inv :focus-visible { outline: 3px solid var(--nf-lime); outline-offset: 3px; }
.nf-room { position: absolute; inset: 0; pointer-events: none; background:
  radial-gradient(80% 40% at 50% 0%, rgba(154,107,255,.35), transparent 70%),
  radial-gradient(60% 30% at 10% 60%, rgba(255,79,191,.16), transparent 70%),
  radial-gradient(60% 30% at 90% 80%, rgba(72,240,255,.12), transparent 70%),
  linear-gradient(180deg, var(--nf-room), var(--nf-night) 60%); }
.nf-col { position: relative; z-index: 1; width: min(560px, 100%); margin: 0 auto; padding: 18px 16px 110px; }
.nf-cap::first-letter { text-transform: uppercase; }
.nf-sound { position: fixed; left: 12px; top: 12px; min-height: 36px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border: 1.5px solid rgba(255,255,255,.2); border-radius: 999px; background: rgba(22,15,51,.85); color: var(--nf-soft); font-size: 13px; font-weight: 600; cursor: pointer; backdrop-filter: blur(6px); }
.nf-sound.is-on { background: var(--nf-lime); border-color: var(--nf-lime); color: var(--nf-ink); }

/* The television and the VCR */
.nf-tv { position: relative; width: 100%; padding-top: 44px; }
.nf-antenna { position: absolute; top: 0; left: 50%; width: 150px; transform: translateX(-50%); overflow: visible; }
.nf-tv-body { position: relative; display: grid; grid-template-columns: 1fr 52px; gap: 12px; padding: 14px; border-radius: 26px; background: linear-gradient(160deg, var(--nf-plastic-hi), var(--nf-plastic) 40%, var(--nf-plastic-lo)); box-shadow: inset 0 2px 0 rgba(255,255,255,.14), inset 0 -4px 0 rgba(0,0,0,.35), 0 30px 60px -30px #000, 0 0 0 2px #0b0918; }
.nf-screen { position: relative; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 22px / 26px; background: #05040c; box-shadow: inset 0 0 0 6px #0b0918, inset 0 0 40px rgba(0,0,0,.9); }
.nf-screen.is-blue { background: radial-gradient(ellipse at 50% 45%, #3550ff, var(--nf-blue) 60%, #0e1c8a); }
.nf-screen.is-dark { background: radial-gradient(ellipse at 50% 40%, #2a1f5c, #120c2c 70%); }
.nf-screen.is-snow .nf-grain { opacity: .9; mix-blend-mode: normal; animation-duration: .18s; }
.nf-glass { position: absolute; inset: 0; z-index: 7; pointer-events: none; border-radius: inherit; background: radial-gradient(120% 90% at 30% 15%, rgba(255,255,255,.16), transparent 40%), radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,.55)); }
.nf-tv-side { display: grid; align-content: start; justify-items: center; gap: 10px; padding-top: 8px; }
.nf-knob { width: 34px; height: 34px; border-radius: 50%; background: conic-gradient(from 20deg, #5b5578, #1a1729, #5b5578, #1a1729, #5b5578); box-shadow: 0 3px 0 #0b0918, inset 0 0 0 4px rgba(0,0,0,.25); }
.nf-knob.small { width: 26px; height: 26px; }
.nf-grille { width: 34px; height: 70px; border-radius: 8px; background: repeating-linear-gradient(0deg, #0b0918 0 3px, transparent 3px 7px); opacity: .7; }
.nf-led { width: 8px; height: 8px; border-radius: 50%; background: var(--nf-pink); box-shadow: 0 0 10px var(--nf-pink); }
.nf-vcr { position: relative; display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto; gap: 8px 14px; align-items: center; margin: 10px 18px 0; padding: 12px 16px; border-radius: 10px 10px 14px 14px; background: linear-gradient(180deg, #2d2a3d, #17151f); box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 16px 30px -18px #000, 0 0 0 2px #0b0918; }
.nf-slot { position: relative; height: 22px; border-radius: 4px; background: #07060c; box-shadow: inset 0 3px 6px #000; overflow: hidden; }
.nf-slot i { position: absolute; inset: 3px 6px; border-radius: 2px; background: #24212f; transform-origin: top; transition: transform .3s; }
.nf-slot.is-loaded i { transform: scaleY(.25); }
.nf-vcr-clock { grid-row: span 2; min-width: 84px; padding: 4px 10px; border-radius: 6px; background: #07060c; color: var(--nf-cyan); text-shadow: 0 0 8px var(--nf-cyan); font-family: var(--nf-osd); font-size: 24px; line-height: 1; text-align: center; }
.nf-vcr-clock.is-blink { animation: nf-blink 1s steps(1) infinite; }
@keyframes nf-blink { 50% { opacity: .15 } }
.nf-vcr-keys { display: flex; gap: 6px; }
.nf-vcr-keys i { padding: 2px 8px; border-radius: 4px; background: #3a3650; color: #a59fc4; font-style: normal; font-size: 10px; box-shadow: inset 0 -2px 0 rgba(0,0,0,.4); }

/* The screen's on-screen display */
.nf-osd { position: absolute; z-index: 2; font-family: var(--nf-osd); font-size: clamp(18px, 5.4vw, 26px); line-height: 1; color: #fff; text-shadow: 2px 0 0 rgba(255,79,191,.65), -2px 0 0 rgba(72,240,255,.55); letter-spacing: .04em; }
.nf-osd.tl { top: 7%; left: 7%; }
.nf-osd.tr { top: 7%; right: 7%; }
.nf-osd.bl { bottom: 7%; left: 7%; }
.nf-osd.br { bottom: 7%; right: 7%; text-align: right; color: var(--nf-orange); font-size: clamp(16px, 4.6vw, 22px); }
.nf-osd.bl { font-size: clamp(16px, 4.6vw, 22px); }
.nf-osd-blue, .nf-video, .nf-snow { position: absolute; inset: 0; }
.nf-osd-center { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; padding: 0 14%; font-family: var(--nf-osd); font-size: clamp(28px, 8vw, 40px); line-height: 1.05; text-align: center; color: #fff; animation: nf-blink 1.2s steps(1) infinite; }
.nf-card { position: absolute; inset: 0; z-index: 1; display: grid; place-content: center; justify-items: center; gap: 4px; padding: 16% 10%; text-align: center; animation: nf-cardin .5s cubic-bezier(.2,.8,.2,1); }
.nf-card.is-still { animation: none; }
@keyframes nf-cardin { 0% { transform: translateX(-14px) skewX(-14deg) } 40% { transform: translateX(6px) skewX(4deg) } 100% { transform: none } }
.nf-card p { margin: 0; }
.nf-c-name { font-family: var(--nf-display); font-size: clamp(54px, 18vw, 96px); line-height: .9; color: var(--nf-lime); text-shadow: 4px 4px 0 var(--nf-pink), 8px 8px 0 rgba(72,240,255,.5); }
.nf-c-mid { font-family: var(--nf-display); font-size: clamp(24px, 7vw, 36px); line-height: 1.05; color: #fff; text-shadow: 3px 3px 0 var(--nf-pink); }
.nf-c-small { font-family: var(--nf-osd); font-size: clamp(24px, 7vw, 34px); line-height: 1; color: var(--nf-cyan); text-transform: uppercase; }
.nf-video.is-stop .nf-card { opacity: 0; transition: opacity .3s; }

/* Opener */
.nf-open { position: relative; min-height: calc(100vh - 36px); display: grid; grid-template-areas: 'head' 'set' 'tape' 'crowd'; grid-template-rows: auto auto 1fr auto; justify-items: center; gap: 8px; }
.nf-cover-head { grid-area: head; position: relative; display: grid; justify-items: center; padding-top: 30px; text-align: center; }
.nf-cover-name { margin: 0; font-family: var(--nf-display); font-weight: 400; font-size: clamp(70px, 23vw, 132px); line-height: .86; letter-spacing: -.01em; color: var(--nf-lime); text-shadow: 4px 4px 0 var(--nf-pink), 8px 8px 0 rgba(72,240,255,.55); }
.nf-cover-line { margin: 10px 0 0; font-family: var(--nf-osd); font-size: 25px; line-height: 1; letter-spacing: .04em; text-transform: uppercase; color: var(--nf-cyan); }
.nf-cover-burst { left: -38px; top: 34px; }
.nf-open .nf-set { grid-area: set; width: min(100%, 320px); }
.nf-open .nf-tape-zone { grid-area: tape; }
.nf-cover-crowd { grid-area: crowd; width: min(100%, 420px); padding-bottom: 10px; }
.nf-tape-cta { display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; padding: 9px 18px; border-radius: 999px; background: var(--nf-lime); color: var(--nf-ink); font-family: var(--nf-display); font-size: 15px; box-shadow: 3px 3px 0 var(--nf-pink); }
.nf-tape-cta i { width: 0; height: 0; border-left: 10px solid var(--nf-ink); border-top: 6px solid transparent; border-bottom: 6px solid transparent; }
.nf-tape { position: relative; display: grid; justify-items: center; }
.nf-tape::before { content: ''; position: absolute; left: 50%; top: 42%; width: 200px; height: 200px; margin: -100px 0 0 -100px; border-radius: 50%; background: radial-gradient(circle, rgba(217,255,69,.28), transparent 65%); animation: nf-glow 2.2s ease-in-out infinite; pointer-events: none; z-index: -1; }
@keyframes nf-glow { 0%, 100% { transform: scale(.85); opacity: .6 } 50% { transform: scale(1.1); opacity: 1 } }

/* Live: who is coming, and what just happened */
.nf-crowd { display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: 'faces n live' 'faces line line'; align-items: center; gap: 2px 12px; padding: 12px 14px; border-radius: 18px; background: rgba(14,10,34,.72); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.12); text-align: left; }
.nf-faces { grid-area: faces; display: flex; padding-left: 8px; }
.nf-crowd > .nf-live { grid-area: live; font-size: 16px; }
.nf-crowd-text { display: contents; }
.nf-crowd-n { grid-area: n; }
.nf-crowd-line { grid-area: line; }
.nf-faces i { display: grid; place-items: center; width: 34px; height: 34px; margin-left: -9px; border-radius: 50%; background: var(--c); color: var(--nf-ink); font-family: var(--nf-display); font-style: normal; font-size: 14px; box-shadow: 0 0 0 2.5px var(--nf-night); }
.nf-faces i.is-more { background: var(--nf-plastic-hi); color: var(--nf-text); font-family: var(--nf-osd); font-size: 18px; }
.nf-faces i.is-new { animation: nf-pop .6s cubic-bezier(.2,1.6,.4,1); }
@keyframes nf-pop { from { transform: translateY(-6px) scale(.8) } to { transform: none } }
.nf-crowd-text p { margin: 0; }
.nf-crowd-n { font-weight: 700; font-size: 16px; line-height: 1.25; color: var(--nf-text); }
.nf-crowd-line { margin-top: 2px !important; font-size: 13.5px; color: var(--nf-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; animation: nf-rise .45s ease-out; }
@keyframes nf-rise { from { transform: translateY(8px) } to { transform: none } }
.nf-toast-slot { position: fixed; left: 0; right: 0; top: 12px; z-index: 50; display: flex; justify-content: center; pointer-events: none; padding: 0 12px; }
.nf-toast { display: inline-flex; align-items: center; gap: 9px; max-width: 100%; margin: 0; padding: 10px 16px; border-radius: 999px; background: var(--nf-paper); color: var(--nf-ink); font-size: 14.5px; font-weight: 600; box-shadow: 4px 4px 0 var(--nf-pink), 0 14px 30px -12px #000; animation: nf-drop .5s cubic-bezier(.2,1.4,.4,1); }
.nf-toast span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nf-toast small { flex: none; color: #5a4f9e; font-weight: 500; }
.nf-toast i { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--nf-pink); }
@keyframes nf-drop { from { transform: translateY(-10px) scale(.96) } to { transform: none } }

/* Made with Kunobi */
.nf-made { display: grid; justify-items: center; gap: 10px; width: 100%; margin-top: 22px; padding: 20px 18px; border-radius: 18px; border: 2px dashed rgba(255,79,191,.5); background: rgba(255,79,191,.06); text-align: center; }
.nf-made p { margin: 0; max-width: 26ch; font-family: var(--nf-hand); font-size: 19px; line-height: 1.3; color: var(--nf-text); }
.nf-col > .nf-made { margin-top: 40px; }
.nf-set { width: min(100%, 420px); }
.nf-tape-zone { display: grid; justify-items: center; align-content: start; gap: 6px; padding-top: 8px; min-height: 170px; }
.nf-tape { border: 0; padding: 0; background: none; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; transition: transform .55s cubic-bezier(.5,0,.3,1), opacity .4s; filter: drop-shadow(0 18px 22px rgba(0,0,0,.6)); animation: nf-bob 2.6s ease-in-out infinite; }
.nf-tape.is-drag { transition: none; cursor: grabbing; animation: none; }
.nf-tape.is-in { animation: none; opacity: 0; transition: transform .55s cubic-bezier(.5,0,.3,1), opacity .25s .35s; }
@keyframes nf-bob { 0%, 100% { translate: 0 0 } 50% { translate: 0 -6px } }
.nf-hint { margin: 0; font-size: 15px; color: var(--nf-soft); text-align: center; }
.nf-now { margin: 24px 0 0; font-family: var(--nf-osd); font-size: 26px; color: var(--nf-cyan); text-transform: uppercase; animation: nf-blink 1.2s steps(1) infinite; }
.nf-skip { position: absolute; top: 0; right: 0; z-index: 8; min-height: 36px; padding: 6px 14px; border: 1.5px solid rgba(255,255,255,.25); border-radius: 999px; background: transparent; color: var(--nf-soft); font-size: 14px; font-weight: 600; cursor: pointer; }

/* Hero */
.nf-hero { position: relative; display: grid; justify-items: center; gap: 10px; text-align: center; padding-top: 6px; }
.nf-hero-tv { position: relative; display: grid; justify-items: center; width: 100%; }
.nf-hero-text { display: grid; justify-items: center; gap: 12px; width: 100%; }
.nf-hero-text .nf-crowd { width: min(100%, 420px); }
.nf-hero-actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; }
.nf-rec.small { min-height: 48px; padding: 0 22px; font-size: 16px; }
.nf-tv.is-hero { width: min(100%, 400px); }
.nf-tv.is-hero .nf-card { padding: 8% 8% 22%; }
.nf-tv.is-hero .nf-c-name { font-size: clamp(50px, 16vw, 88px); }
.nf-title { margin: 14px 0 0; font-family: var(--nf-display); font-weight: 400; font-size: clamp(30px, 9vw, 46px); line-height: 1; }
.nf-title span { background: linear-gradient(90deg, var(--nf-pink), var(--nf-orange), var(--nf-lime), var(--nf-cyan)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.nf-lead { margin: 0; max-width: 34ch; color: var(--nf-text); font-size: 18px; }
.nf-meta { margin: 0; font-family: var(--nf-osd); font-size: 22px; line-height: 1.1; color: var(--nf-cyan); text-transform: uppercase; }
.nf-ghost { margin-top: 4px; padding: 7px 14px; border: 1.5px solid rgba(255,255,255,.22); border-radius: 999px; background: transparent; color: var(--nf-soft); font-size: 14px; font-weight: 600; cursor: pointer; }

/* Pager */
.nf-pager-wrap { display: grid; justify-items: center; gap: 8px; margin-top: 30px; }
.nf-pager-btn { width: min(100%, 340px); border: 0; padding: 0; background: none; cursor: pointer; text-align: left; transform: rotate(-2deg); }
.nf-pager-line { display: block; animation: nf-lcd .35s steps(3); }
@keyframes nf-lcd { from { transform: translateX(18px) } }
.nf-pager-note { margin: 0; font-size: 14px; color: var(--nf-soft); }

/* Sections */
.nf-h2 { margin: 0; font-family: var(--nf-display); font-weight: 400; font-size: clamp(26px, 7vw, 34px); line-height: 1.05; color: var(--nf-text); }
.nf-line { margin: 6px 0 0; color: var(--nf-soft); }
.nf-sub { margin: 2px 0 0; color: var(--nf-soft); font-size: 15px; }
.nf-details, .nf-mix, .nf-rsvp { margin-top: 36px; }
.nf-details { display: grid; gap: 12px; }
.nf-item { padding: 18px; border-radius: 18px; background: rgba(255,255,255,.05); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.1); }
.nf-item:nth-of-type(1) { box-shadow: inset 0 0 0 1.5px rgba(255,79,191,.5); }
.nf-item:nth-of-type(2) { box-shadow: inset 0 0 0 1.5px rgba(72,240,255,.45); }
.nf-item h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 6px; font-family: var(--nf-osd); font-weight: 400; font-size: 22px; line-height: 1; letter-spacing: .05em; text-transform: uppercase; color: var(--nf-lime); }
.nf-item { position: relative; }
.nf-item.is-when { padding-right: 104px; }
.nf-datebox { position: absolute; top: 16px; right: 16px; display: grid; justify-items: center; width: 76px; padding: 6px 0 8px; border-radius: 12px; background: var(--nf-paper); color: var(--nf-ink); box-shadow: 3px 3px 0 var(--nf-pink); transform: rotate(3deg); }
.nf-datebox span { font-family: var(--nf-osd); font-size: 20px; line-height: 1; text-transform: uppercase; color: var(--nf-pink); }
.nf-datebox b { font-family: var(--nf-display); font-weight: 400; font-size: 36px; line-height: 1; }
.nf-datebox small { font-size: 12px; font-weight: 700; text-transform: uppercase; }
.nf-facts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.nf-fact { padding: 14px; border-radius: 16px; background: rgba(255,255,255,.05); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.1); }
.nf-fact-icon { display: grid; place-items: center; width: 40px; height: 40px; margin-bottom: 8px; border-radius: 12px; background: rgba(72,240,255,.12); color: var(--nf-cyan); }
.nf-fact:nth-child(2) .nf-fact-icon { background: rgba(255,79,191,.14); color: var(--nf-pink); }
.nf-fact:nth-child(3) .nf-fact-icon { background: rgba(255,154,60,.15); color: var(--nf-orange); }
.nf-fact:nth-child(4) .nf-fact-icon { background: rgba(217,255,69,.13); color: var(--nf-lime); }
.nf-fact h3 { margin: 0 0 4px; font-size: 16px; font-weight: 700; color: var(--nf-text); }
.nf-fact p { margin: 0; font-size: 14px; line-height: 1.45; color: var(--nf-soft); }
@media (max-width: 360px) { .nf-facts { grid-template-columns: 1fr; } }
.nf-item p { margin: 0; }
.nf-big { font-size: 20px; font-weight: 700; }
.nf-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.nf-actions.center { justify-content: center; }
.nf-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 9px 16px; border: 2px solid var(--nf-lime); border-radius: 12px; background: var(--nf-lime); color: var(--nf-ink); font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; box-shadow: 3px 3px 0 var(--nf-pink); }
.nf-btn.ghost { background: transparent; color: var(--nf-lime); box-shadow: none; }
.nf-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--nf-pink); }

/* Mixtape */
.nf-mix { display: grid; gap: 14px; }
.nf-mix-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.nf-mix-body, .nf-mix-tape { display: grid; gap: 14px; }
.nf-mix-tape > .nf-btn { justify-self: center; }
.nf-cassette { width: min(100%, 360px); justify-self: center; margin-top: 6px; transform: rotate(-3deg); filter: drop-shadow(0 20px 26px rgba(0,0,0,.55)); }
.nf-jcard { position: relative; display: grid; grid-template-columns: 34px 1fr; border-radius: 6px; background: var(--nf-paper); color: var(--nf-ink); box-shadow: 0 24px 40px -24px #000; overflow: hidden; }
.nf-jspine { display: flex; justify-content: space-between; writing-mode: vertical-rl; transform: rotate(180deg); padding: 12px 6px; background: var(--nf-pink); color: var(--nf-ink); font-family: var(--nf-display); font-size: 12px; letter-spacing: .04em; }
.nf-jsides { display: grid; grid-template-columns: 1fr; padding: 4px 16px 12px; background-image: repeating-linear-gradient(180deg, transparent 0 33px, var(--nf-paper-line) 33px 34px); background-position: 0 6px; }
.nf-jside h3 { margin: 12px 0 2px; font-family: var(--nf-display); font-weight: 400; font-size: 15px; color: var(--nf-pink); letter-spacing: .04em; }
.nf-jside ol { margin: 0; padding: 0; list-style: none; }
.nf-jside li { display: grid; grid-template-columns: 26px 1fr; gap: 6px; align-items: baseline; min-height: 34px; padding: 4px 0; }
.nf-jside li.is-new { animation: nf-land .7s cubic-bezier(.2,1.3,.4,1); }
@keyframes nf-land { 0% { transform: translate(-24px, -18px) rotate(-5deg); background-color: rgba(217,255,69,.9) } 60% { background-color: rgba(217,255,69,.6) } 100% { transform: none; background-color: transparent } }
.nf-jside li.is-mine { background: linear-gradient(transparent 55%, rgba(217,255,69,.85) 55%, rgba(217,255,69,.85) 90%, transparent 90%); }
.nf-tn { font-family: var(--nf-osd); font-size: 22px; color: var(--nf-pink); text-align: right; }
.nf-tt { font-family: var(--nf-hand); font-size: 18px; line-height: 1.25; color: var(--nf-marker); }
.nf-tt b { font-weight: 400; }
.nf-tt em { font-style: normal; color: #5a4f9e; }
.nf-tt small { display: block; margin-top: 1px; font-family: var(--nf-body); font-size: 12px; font-weight: 600; color: #7a7398; }
.nf-empty-track .nf-tt { opacity: .4; }
.nf-jnote { grid-column: 1 / -1; margin: 0; padding: 8px 16px 14px 50px; font-size: 14px; color: #5a4f9e; }
.nf-looks { margin-top: 10px; padding: 18px; border-radius: 18px; background: rgba(255,255,255,.05); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.1); }
.nf-looks h3 { margin: 0 0 6px; font-family: var(--nf-osd); font-weight: 400; font-size: 22px; letter-spacing: .05em; text-transform: uppercase; color: var(--nf-cyan); }
.nf-looks ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.nf-looks li { display: grid; grid-template-columns: 36px minmax(0, 9em) 1fr 28px; gap: 10px; align-items: center; font-size: 15px; }
.nf-looks li i { height: 10px; border-radius: 5px; background: rgba(255,255,255,.1); overflow: hidden; }
.nf-looks li b { display: block; height: 100%; border-radius: 5px; background: linear-gradient(90deg, var(--nf-pink), var(--nf-orange)); transition: width .6s; }
.nf-looks output { font-family: var(--nf-osd); font-size: 24px; text-align: right; color: var(--nf-lime); }

/* Reply */
.nf-rsvp { padding: 22px 18px; border-radius: 22px; background: linear-gradient(180deg, rgba(154,107,255,.18), rgba(255,79,191,.08)); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.14); }
.nf-note { margin: 12px 0 0; padding: 10px 12px; border-radius: 12px; background: rgba(255,154,60,.16); font-size: 15px; }
.nf-form { display: grid; gap: 18px; margin-top: 18px; }
.nf-field { display: grid; gap: 6px; }
.nf-field > label, .nf-field > span, .nf-songbox legend { font-weight: 700; font-size: 16px; }
.nf-field small, .nf-songbox > small { color: var(--nf-soft); font-size: 13px; font-weight: 400; }
.nf-input { width: 100%; min-height: 46px; padding: 10px 14px; border: 2px solid rgba(255,255,255,.18); border-radius: 12px; background: rgba(8,6,20,.55); color: var(--nf-text); font-size: 17px; }
.nf-input::placeholder { color: rgba(195,185,234,.55); }
.nf-input:focus { border-color: var(--nf-cyan); outline: none; }
.nf-input.hand { font-family: var(--nf-hand); font-size: 19px; }
textarea.nf-input { min-height: 96px; resize: vertical; }
.nf-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.nf-keys button { display: grid; justify-items: center; gap: 4px; padding: 12px 6px 10px; border: 0; border-radius: 12px; background: linear-gradient(180deg, #3a3650, #24213a); color: var(--nf-text); font-size: 14px; font-weight: 700; line-height: 1.2; cursor: pointer; box-shadow: inset 0 1px 0 rgba(255,255,255,.15), 0 4px 0 #0b0918; transition: transform .1s, box-shadow .1s; }
.nf-keys button i { font-style: normal; font-size: 20px; color: var(--nf-soft); }
.nf-keys button[aria-checked='true'] { transform: translateY(3px); box-shadow: inset 0 2px 6px rgba(0,0,0,.5), 0 1px 0 #0b0918; }
.nf-keys button.is-yes[aria-checked='true'] { background: var(--nf-lime); color: var(--nf-ink); }
.nf-keys button.is-maybe[aria-checked='true'] { background: var(--nf-orange); color: var(--nf-ink); }
.nf-keys button.is-no[aria-checked='true'] { background: var(--nf-soft); color: var(--nf-ink); }
.nf-keys button[aria-checked='true'] i { color: var(--nf-ink); }
.nf-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 4px; border-radius: 14px; background: rgba(8,6,20,.55); }
.nf-toggle button { min-height: 40px; border: 0; border-radius: 10px; background: transparent; color: var(--nf-soft); font-size: 15px; font-weight: 700; cursor: pointer; }
.nf-toggle button[aria-checked='true'] { background: var(--nf-cyan); color: var(--nf-ink); }
.nf-songbox { display: grid; gap: 10px; margin: 0; padding: 14px 14px 12px; border: 2px dashed rgba(217,255,69,.45); border-radius: 16px; }
.nf-songbox legend { padding: 0 6px; color: var(--nf-lime); }
.nf-lookpick { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
.nf-lookpick button { display: grid; justify-items: center; gap: 4px; padding: 10px 4px 8px; border: 2px solid rgba(255,255,255,.12); border-radius: 14px; background: rgba(8,6,20,.45); color: var(--nf-text); font-size: 13px; font-weight: 600; line-height: 1.2; cursor: pointer; }
.nf-lookpick button[aria-checked='true'] { border-color: var(--nf-pink); background: rgba(255,79,191,.18); box-shadow: 0 0 18px rgba(255,79,191,.35); }
.nf-error { margin: 0; padding: 10px 12px; border-radius: 12px; background: rgba(255,79,191,.2); font-weight: 600; }
.nf-rec { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 54px; border: 0; border-radius: 14px; background: var(--nf-pink); color: #fff; font-family: var(--nf-display) !important; font-size: 18px; letter-spacing: .03em; cursor: pointer; box-shadow: 4px 4px 0 var(--nf-cyan); }
.nf-rec i { width: 14px; height: 14px; border-radius: 50%; background: #fff; animation: nf-blink 1s steps(1) infinite; }
.nf-rec:disabled { opacity: .7; }
.nf-textbtn { justify-self: center; border: 0; background: none; color: var(--nf-soft); text-decoration: underline; font-size: 15px; cursor: pointer; }
.nf-done { position: relative; display: grid; justify-items: center; gap: 8px; text-align: center; }
.nf-recorded.is-stamp { animation: nf-stamp .55s cubic-bezier(.3,1.6,.5,1); }
@keyframes nf-stamp { 0% { transform: scale(2.2) rotate(-10deg) } 100% { transform: none } }
.nf-done.is-new { animation: nf-cardin .6s cubic-bezier(.2,.8,.2,1); }
.nf-recorded { display: inline-flex; align-items: center; gap: 8px; margin: 0; font-family: var(--nf-osd); font-size: 26px; color: var(--nf-pink); letter-spacing: .06em; text-transform: uppercase; }
.nf-recorded i { width: 12px; height: 12px; border-radius: 50%; background: var(--nf-pink); box-shadow: 0 0 10px var(--nf-pink); animation: nf-blink 1s steps(1) infinite; }
.nf-summary { display: grid; gap: 0; width: 100%; margin: 10px 0 0; text-align: left; }
.nf-summary div { display: grid; grid-template-columns: 7.5em 1fr; gap: 10px; padding: 8px 2px; border-top: 1px solid rgba(255,255,255,.1); }
.nf-summary dt { color: var(--nf-soft); font-size: 14px; }
.nf-summary dd { margin: 0; }
.nf-foot { display: grid; justify-items: center; gap: 6px; margin-top: 40px; text-align: center; color: var(--nf-soft); }
.nf-foot p { margin: 0; font-family: var(--nf-hand); font-size: 20px; color: var(--nf-text); }
.nf-foot a { color: var(--nf-cyan); }
.nf-unlock { border: 0; background: none; color: var(--nf-soft); font-size: 13px; text-decoration: underline; cursor: pointer; }
.nf-float { position: fixed; left: 50%; bottom: 16px; min-height: 48px; animation: nf-nudge 3s ease-in-out infinite; z-index: 39; display: inline-flex; align-items: center; gap: 8px; transform: translateX(-50%); padding: 12px 22px; border: 0; border-radius: 999px; background: var(--nf-pink); color: #fff; font-family: var(--nf-display); font-size: 16px; cursor: pointer; box-shadow: 0 12px 30px -8px rgba(255,79,191,.7); }
.nf-float i { width: 10px; height: 10px; border-radius: 50%; background: #fff; }

@keyframes nf-nudge { 0%, 86%, 100% { translate: 0 0 } 92% { translate: 0 -5px } }
@media (min-width: 720px) {
  .nf-col { padding-top: 28px; }
  .nf-jsides { grid-template-columns: 1fr 1fr; column-gap: 24px; }
}
/* Desktop: a composed stage, not a stretched phone. */
@media (min-width: 980px) {
  .nf-col { width: min(1120px, 100%); padding: 32px 40px 110px; }
  .nf-open { min-height: calc(100vh - 64px); grid-template-columns: minmax(0, 1fr) 440px; grid-template-areas: 'head set' 'crowd tape'; grid-template-rows: 1fr auto; column-gap: 64px; align-items: center; justify-items: start; }
  .nf-cover-head { justify-items: start; text-align: left; padding-top: 0; align-self: end; }
  .nf-cover-name { font-size: 168px; }
  .nf-cover-line { font-size: 32px; }
  .nf-cover-burst { left: auto; right: -84px; top: -10px; }
  .nf-cover-crowd { align-self: start; padding-top: 20px; }
  .nf-open .nf-set { justify-self: center; align-self: end; }
  .nf-open .nf-tape-zone { justify-self: center; align-self: start; }
  .nf-hero { grid-template-columns: 440px minmax(0, 1fr); column-gap: 56px; align-items: center; text-align: left; }
  .nf-hero-text { justify-items: start; }
  .nf-hero-actions { justify-content: flex-start; }
  .nf-title { font-size: 56px; }
  .nf-pager-wrap { margin-top: 48px; }
  .nf-details { grid-template-columns: 1fr 1fr; gap: 14px; }
  .nf-details > .nf-h2 { grid-column: 1 / -1; }
  .nf-facts { grid-column: 1 / -1; grid-template-columns: repeat(4, 1fr); }
  .nf-details, .nf-mix, .nf-rsvp { margin-top: 56px; }
  .nf-mix-body { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; gap: 28px; }
  .nf-mix-body .nf-looks { margin-top: 0; }
  .nf-rsvp, .nf-col > .nf-made { width: min(680px, 100%); margin-left: auto; margin-right: auto; }
}
@media (max-width: 380px) {
  .nf-tv-body { grid-template-columns: 1fr 40px; padding: 10px; gap: 8px; }
  .nf-knob { width: 28px; height: 28px; }
}
@media (prefers-reduced-motion: reduce) {
  .nf-tape, .nf-tape::before, .nf-float, .nf-faces i, .nf-crowd-line, .nf-toast, .nf-jside li.is-new, .nf-recorded.is-stamp, .nf-card, .nf-pager-line, .nf-done.is-new, .nf-osd-center, .nf-now, .nf-vcr-clock.is-blink, .nf-rec i, .nf-recorded i { animation: none !important; }
}
`
