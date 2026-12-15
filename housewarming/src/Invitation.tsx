import * as React from 'react'
import type { HousewarmingRsvpStore } from '../types/housewarming-rsvp.store'
import { ART_CSS, DoorLeaf, Flat, Glyph, Inside, KeyArt, KeyHead, Landing, ROOM_ICON, noteVar } from './art'
import { NOTE_COLORS, WISH_ROOMS, ago, calendarFile, copyText, dayParts, daysUntil, directions, fill, firstName, fullAddress, googleCalendar, longDate, replies, shortDate, time, useLive, useLiveFeed, useNow, useReducedMotion, useRsvp, useSounds, whatsapp } from './party'
import type { Coming, LiveEvent, NoteColor, Party, Reply, RoomId, Wish } from './party'

/*
 * The invitation guests open from a web link. They drag the key to the front door and turn it;
 * the door swings open onto an isometric cut-away of the new flat. Tapping a room tells them
 * about the party (living room: when; kitchen: food; balcony: what to bring; front door: how to
 * get in). Then the wishlist ("help us fill the flat"), where a guest claims a gift so it is not
 * bought twice, the reply, and the fridge door where every note is a sticky. Each reply is the
 * guest's own row of the `housewarming-rsvp` store; of the others, guests only receive whether
 * they come, which gift is taken, whether they bring a plant and their sticky's colour: never a
 * name or the words of a note.
 */

type W = Record<string, any>
type Sounds = ReturnType<typeof useSounds>

interface Form {
  name: string
  coming: Coming | ''
  people: number
  gift: string
  plant: 'yes' | 'no'
  note: string
  color: NoteColor
}

const EMPTY: Form = { name: '', coming: '', people: 1, gift: '', plant: 'no', note: '', color: 'peach' }
const fromReply = (r: Reply): Form => ({ name: r.name, coming: r.coming, people: Math.max(1, r.people), gift: r.gift, plant: r.plant ? 'yes' : 'no', note: r.note, color: r.color || 'peach' })
const ROOMS: RoomId[] = ['living', 'kitchen', 'balcony', 'door']
const WISH_ICON = { kitchen: 'food', living: 'lamp', balcony: 'plant', hall: 'home' } as const

/* ---------- The cover: drag the key to the door, turn it, come in ---------- */

type Phase = 'hang' | 'fly' | 'in' | 'turned' | 'open'
const KEYHOLE = { x: 0.662, y: 0.516 }

function Cover({ party, w, onOpen, sounds, reduced, crowd }: { party: Party; w: W; onOpen: () => void; sounds: Sounds; reduced: boolean; crowd: React.ReactNode }) {
  const [phase, setPhase] = React.useState<Phase>('hang')
  const [offset, setOffset] = React.useState({ x: 0, y: 0 })
  const [angle, setAngle] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const [zoom, setZoom] = React.useState(false)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const keyRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ px: number; py: number; moved: boolean; a0?: number; base?: number } | null>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, reduced ? Math.min(ms, 250) : ms))

  /** Where the keyhole is, relative to the hanging key's resting centre (px). */
  const toKeyhole = () => {
    const stage = stageRef.current?.getBoundingClientRect()
    const key = keyRef.current?.getBoundingClientRect()
    if (!stage || !key) return { x: 0, y: 0 }
    return { x: stage.left + stage.width * KEYHOLE.x - (key.left - offset.x + key.width / 2), y: stage.top + stage.height * KEYHOLE.y - (key.top - offset.y + key.height * 0.78) }
  }

  const insert = () => {
    if (phase !== 'hang') return
    setOffset(toKeyhole())
    setPhase('fly')
    later(() => {
      setPhase('in')
      sounds.click()
    }, 380)
  }

  const finish = () => {
    if (phase !== 'in') return
    setDragging(false)
    setAngle(90)
    setPhase('turned')
    sounds.click()
    later(() => {
      setPhase('open')
      sounds.swing()
    }, 420)
    later(() => {
      setZoom(true)
      sounds.chord()
    }, 1500)
    later(onOpen, 2350)
  }

  // Dragging the hanging key.
  const onKeyDown = (e: React.PointerEvent) => {
    if (phase !== 'hang') return
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    drag.current = { px: e.clientX - offset.x, py: e.clientY - offset.y, moved: false }
    setDragging(true)
  }
  const onKeyMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || phase !== 'hang') return
    const x = e.clientX - d.px
    const y = e.clientY - d.py
    if (Math.hypot(x, y) > 6) d.moved = true
    setOffset({ x, y })
  }
  const onKeyUp = () => {
    const d = drag.current
    setDragging(false)
    if (!d || phase !== 'hang') return
    drag.current = d.moved ? { ...d } : null
    if (!d.moved) return
    const target = toKeyhole()
    const stage = stageRef.current?.getBoundingClientRect()
    const near = Math.hypot(target.x - offset.x, target.y - offset.y) < (stage?.width ?? 300) * 0.24
    if (near) insert()
    else setOffset({ x: 0, y: 0 })
  }
  const onKeyClick = () => {
    if (drag.current?.moved) {
      drag.current = null
      return
    }
    drag.current = null
    insert()
  }

  // Turning the key in the lock: the angle follows the finger around the keyhole.
  const centre = () => {
    const stage = stageRef.current?.getBoundingClientRect()
    return stage ? { x: stage.left + stage.width * KEYHOLE.x, y: stage.top + stage.height * KEYHOLE.y } : { x: 0, y: 0 }
  }
  const onHeadDown = (e: React.PointerEvent) => {
    if (phase !== 'in') return
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    const c = centre()
    drag.current = { px: e.clientX, py: e.clientY, moved: false, a0: Math.atan2(e.clientY - c.y, e.clientX - c.x), base: angle }
    setDragging(true)
  }
  const onHeadMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.a0 === undefined || phase !== 'in') return
    const c = centre()
    let delta = ((Math.atan2(e.clientY - c.y, e.clientX - c.x) - d.a0) * 180) / Math.PI
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    if (Math.abs(delta) > 4) d.moved = true
    const next = Math.max(0, Math.min(90, (d.base ?? 0) + delta))
    if (Math.floor(next / 30) !== Math.floor(angle / 30)) sounds.tick()
    setAngle(next)
    if (next >= 84) finish()
  }
  const onHeadUp = () => {
    const d = drag.current
    setDragging(false)
    if (!d || phase !== 'in') return
    if (d.moved && angle < 55) setAngle(0)
    else if (d.moved) finish()
  }
  const onHeadClick = () => {
    if (drag.current?.moved) {
      drag.current = null
      return
    }
    drag.current = null
    finish()
  }

  const prompt = phase === 'hang' || phase === 'fly' ? w.dragKey : phase === 'in' ? w.turnKey : w.welcomeHome
  return (
    <div className={`hw-cover is-${phase} ${zoom ? 'is-zoom' : ''}`}>
      <header className="hw-cover-head">
        <p className="hw-from">{w.from({ hosts: party.hosts })}</p>
        <h1 className="hw-cover-title">{w.coverTitle}</h1>
        <div className="hw-cover-crowd is-wide">{crowd}</div>
      </header>
      <div className="hw-landing" ref={stageRef}>
        <Landing buzzer={party.buzzer} />
        <div className="hw-frame">
          <div className="hw-inside"><Inside /></div>
          <div className="hw-leaf"><DoorLeaf plate={`${party.floor}${party.door}`} /></div>
        </div>
        {(phase === 'hang' || phase === 'fly') && (
          <button
            ref={keyRef}
            type="button"
            className={`hw-key ${dragging ? 'is-dragging' : ''} ${phase === 'fly' ? 'is-fly' : ''}`}
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) rotate(${phase === 'fly' ? -90 : dragging ? -20 : 0}deg)` }}
            aria-label={w.keyLabel}
            onPointerDown={onKeyDown}
            onPointerMove={onKeyMove}
            onPointerUp={onKeyUp}
            onPointerCancel={onKeyUp}
            onClick={onKeyClick}
          >
            <KeyArt />
          </button>
        )}
        {(phase === 'in' || phase === 'turned' || phase === 'open') && (
          <button
            type="button"
            className={`hw-keyhead ${dragging ? 'is-dragging' : ''}`}
            style={{ transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
            aria-label={w.turnLabel}
            onPointerDown={onHeadDown}
            onPointerMove={onHeadMove}
            onPointerUp={onHeadUp}
            onPointerCancel={onHeadUp}
            onClick={onHeadClick}
            disabled={phase !== 'in'}
          >
            <KeyHead />
            {phase === 'in' && <svg className="hw-turn-hint" viewBox="-30 -30 60 60" aria-hidden="true"><path d="M0 -24 A24 24 0 0 1 24 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 5" /><path d="M24 0 l-5 -6 M24 0 l5 -5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>}
          </button>
        )}
      </div>
      <div className="hw-cover-foot">
        {phase === 'hang' || phase === 'in' ? (
          <button type="button" className="hw-cta" onClick={phase === 'hang' ? insert : finish}>
            <Glyph name="key" size={20} />
            {phase === 'hang' ? w.openDoor : w.turnKey}
          </button>
        ) : (
          <p className="hw-prompt" aria-live="polite"><span key={prompt}>{prompt}</span></p>
        )}
        {phase === 'hang' && <p className="hw-hint">{w.dragKey}</p>}
        <div className="hw-cover-crowd is-narrow">{crowd}</div>
      </div>
      <button type="button" className="hw-skip" onClick={onOpen}>{w.skip}</button>
    </div>
  )
}

/* ---------- Small pieces ---------- */

function Counter({ label, value, min = 0, max = 12, onChange, less, more }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; less: string; more: string }) {
  return (
    <div className="hw-counter">
      <span>{label}</span>
      <div className="hw-counter-ctrl">
        <button type="button" aria-label={`${less}: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`${more}: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  )
}

/** The fridge door: a sticky for every note. Only the reader's own shows its words. */
export function Fridge({ notes, w, empty }: { notes: { id: string; color: string; text?: string; by?: string; mine?: boolean; fresh?: boolean }[]; w: W; empty: string }) {
  return (
    <div className="hw-fridge">
      <div className="hw-fridge-top">
        <i className="hw-handle" />
        <span className="hw-magnet" style={{ background: 'var(--hw-peach)' }} />
        <span className="hw-magnet is-b" style={{ background: 'var(--hw-mint)' }} />
      </div>
      <div className="hw-fridge-door">
        <i className="hw-handle" />
        {notes.length === 0 ? (
          <p className="hw-fridge-empty">{empty}</p>
        ) : (
          <ul className="hw-stickies">
            {notes.map((n, i) => (
              <li key={n.id} className={`hw-sticky ${n.text ? '' : 'is-folded'} ${n.mine ? 'is-mine' : ''} ${n.fresh ? 'is-fresh' : ''}`} style={{ background: noteVar(n.color), '--tilt': `${((i * 47) % 9) - 4}deg` } as React.CSSProperties}>
                <span className="hw-sticky-pin" aria-hidden="true" />
                {n.text ? (
                  <>
                    <p>{n.text}</p>
                    {n.by && <b>{n.by}</b>}
                  </>
                ) : (
                  <svg className="hw-scribble" viewBox="0 0 100 60" preserveAspectRatio="none" role="img" aria-label={w.aNote}>
                    <path d="M4 12 Q16 6 28 12 T52 12 T76 12 T92 10 M4 30 Q16 24 28 30 T52 30 T76 30 M4 48 Q14 42 24 48 T44 48 T60 46" />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/** One line, without names, for what another guest just did (guests never see other guests' names). */
const eventText = (e: LiveEvent, w: W) =>
  e.kind === 'gift' ? w.evGift : e.kind === 'note' ? w.evNote : e.kind === 'plant' ? w.evPlant : e.kind === 'joined' && e.coming === 'yes' ? w.evComing : e.kind === 'joined' ? w.evReplied : w.evChanged

/** Who is already coming, as their sticky-note colours, how many people, and the latest news, live. */
function Crowd({ all, people, events, fresh, live, now, line, w }: { all: Reply[]; people: number; events: LiveEvent[]; fresh: ReadonlySet<string>; live: boolean; now: number; line: string; w: W }) {
  const yes = all.filter((r) => r.coming === 'yes')
  const chips = yes.slice(-6).reverse()
  const latest = events[0]
  return (
    <div className="hw-crowd">
      {chips.length > 0 && (
        <div className="hw-chips" aria-hidden="true">
          {chips.map((r) => <i key={r.id} className={fresh.has(r.id) ? 'is-fresh' : ''} style={{ background: noteVar(r.color) }} />)}
        </div>
      )}
      <p className="hw-crowd-n">{people > 0 ? w.peopleIn({ count: people }) : w.beFirst}</p>
      {live && <span className="hw-live-dot"><i aria-hidden="true" />{w.live}</span>}
      <p className="hw-crowd-line" key={latest?.key ?? 'base'}>{latest ? `${eventText(latest, w)} · ${ago(latest.at, now, w)}` : line}</p>
    </div>
  )
}

/**
 * A small note when another guest does something while the page is open. It slides in and leaves on
 * its own through CSS (no timer), so a frame that is not painting simply keeps showing it.
 */
function LiveToast({ event, w }: { event?: LiveEvent; w: W }) {
  return (
    <div className="hw-toast-slot" role="status" aria-live="polite">
      {event && (
        <p className="hw-toast" key={event.key}>
          <span className="hw-toast-note" style={{ background: noteVar('butter') }} aria-hidden="true" />
          <span>{eventText(event, w)}</span>
          <small>{w.justNow}</small>
        </p>
      )}
    </div>
  )
}

/** The closing card guests see: this was made with Kunobi, make your own. */
function MadeWith({ w }: { w: W }) {
  return (
    <aside className="hw-made">
      <span className="hw-made-icon" aria-hidden="true"><Glyph name="home" size={22} /></span>
      <p>{w.madeWith}</p>
      <a className="hw-btn" href="https://kunobi.ninja" target="_blank" rel="noopener">{w.makeYours}</a>
    </aside>
  )
}

/** Sticky notes and confetti bursting out of the card when the reply is sent: decoration, gone when done. */
function Confetti() {
  const colors = NOTE_COLORS.map((c) => noteVar(c)).concat('var(--hw-accent)')
  return (
    <div className="hw-confetti" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.25
        const d = 110 + ((i * 41) % 90)
        return <i key={i} className={`s${i % 3}`} style={{ '--x': `${Math.cos(a) * d}px`, '--y': `${Math.sin(a) * d * 0.75 - 40}px`, '--r': `${(i * 53) % 360}deg`, background: colors[i % colors.length], animationDelay: `${(i % 4) * 40}ms` } as React.CSSProperties} />
      })}
    </div>
  )
}

/* ---------- The invitation ---------- */

/**
 * `guest` is false for the hosts (the owner in Kunobi, an editor on the link): they do not get the
 * "made with Kunobi" card. `opened` starts past the door, for review pages.
 */
export function Invitation({ party, w, locale, guest, opened = false, onUnlock }: { party: Party; w: W; locale: string; guest: boolean; opened?: boolean; onUnlock?: () => void }) {
  const { data, status, edit } = useRsvp()
  const reduced = useReducedMotion()
  const live = useLive()
  const [sound, setSound] = React.useState(false)
  const sounds = useSounds(sound)
  const [stage, setStage] = React.useState<'cover' | 'open'>(opened ? 'open' : 'cover')
  const [justSaved, setJustSaved] = React.useState(false)
  const [room, setRoom] = React.useState<RoomId>('living')
  const [form, setForm] = React.useState<Form>(EMPTY)
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [rsvpInView, setRsvpInView] = React.useState(false)
  // The floating "Reply" appears once the hero's own button has scrolled away.
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    if (typeof window === 'undefined') return
    const on = () => setScrolled(window.scrollY > 640)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const [wishError, setWishError] = React.useState('')
  const rootRef = React.useRef<HTMLDivElement>(null)
  const rsvpRef = React.useRef<HTMLElement>(null)
  const wishRef = React.useRef<HTMLElement>(null)
  const fridgeRef = React.useRef<HTMLElement>(null)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const now = useNow(15000)

  const open = status.status === 'open'
  const actorId = open ? status.actor?.id : undefined
  const all = React.useMemo(() => replies(data), [data])
  const { events, fresh } = useLiveFeed(all, data !== undefined, actorId)
  const mine = actorId ? all.find((r) => r.id === actorId && r.first) : undefined
  const showForm = !mine || editing

  React.useEffect(() => {
    const el = rsvpRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setRsvpInView(entry.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [stage])

  const tz = party.timeZone
  const when = longDate(party.start, locale, tz)
  const at = time(party.start, locale, tz)
  const hours = w.fromTo({ start: at, end: time(party.end, locale, tz) })
  const rsvpDate = shortDate(party.rsvpBy, locale, tz)
  const days = daysUntil(party.start, now)
  const parts = dayParts(party.start, locale, tz)
  const calTitle = w.calendarTitle({ hosts: party.hosts })
  const calText = `${party.welcome}\n\n${w.floorDoor({ floor: party.floor, door: party.door })} · ${w.buzzerIs({ buzzer: party.buzzer })}`
  const text = (id: RoomId) => fill(party.rooms.find((r) => r.id === id)?.text ?? '', party)
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const toSection = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })

  // Gifts: taken by someone else, or the one this guest holds (saved, or picked before replying).
  const myGift = mine && !editing ? mine.gift : form.gift
  const taken = new Set(all.filter((r) => r.id !== actorId && r.gift && r.coming !== 'no').map((r) => r.gift))
  const gifts = party.wishlist
  const takenCount = gifts.filter((g) => taken.has(g.id) || g.id === (mine?.gift ?? '')).length

  const yesCount = status.totals?.yes ?? all.filter((r) => r.coming === 'yes').length
  const people = status.totals?.people ?? all.filter((r) => r.coming === 'yes').reduce((n, r) => n + r.people, 0)
  const plants = status.totals?.plants ?? all.filter((r) => r.plant && r.coming !== 'no').length

  const pickRoom = (r: RoomId) => {
    setRoom(r)
    if (typeof window !== 'undefined' && window.innerWidth < 900) setTimeout(() => panelRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }), 30)
  }

  const saveGift = async (gift: string) => {
    setWishError('')
    if (!mine || editing) {
      set('gift', gift)
      return
    }
    if (!open || !status.canEdit || !actorId) return setWishError(w.readOnly)
    const result = await edit((draft: HousewarmingRsvpStore) => {
      const row = draft.guests[actorId]
      if (row) row.gift = gift
    })
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setWishError(result?.reason || w.notSaved)
    sounds.pop()
  }

  const send = async () => {
    if (!form.name.trim()) return setError(w.errName)
    if (!form.coming) return setError(w.errComing)
    if (status.status !== 'open') return setError(w.connecting)
    if (!status.canEdit) return setError(w.readOnly)
    const id = status.actor?.id
    if (!id) return setError(w.readOnly)
    if (form.gift && taken.has(form.gift)) return setError(w.errTaken)
    setError('')
    setSaving(true)
    const going = form.coming !== 'no'
    const note = form.note.trim()
    const result = await edit((draft: HousewarmingRsvpStore) => {
      draft.guests[id] = {
        name: form.name.trim(),
        first: firstName(form.name),
        coming: form.coming as Coming,
        people: going ? form.people : 0,
        gift: going ? form.gift : '',
        plant: going ? form.plant : 'no',
        note,
        color: note ? form.color : null,
        at: new Date().toISOString(),
      }
    })
    setSaving(false)
    if (result?.status !== 'applied' && result?.status !== 'unchanged') return setError(result?.reason || w.notSaved)
    setEditing(false)
    setJustSaved(true)
    sounds.chord()
    setTimeout(() => toSection(rsvpRef.current), 50)
  }

  const startEdit = () => {
    if (mine) setForm(fromReply(mine))
    setEditing(true)
    setJustSaved(false)
  }

  const giftName = (id: string) => gifts.find((g) => g.id === id)?.name ?? ''
  const summary: [string, string][] = mine
    ? [
        [w.sumReply, w.rsvp[mine.coming]],
        ...(mine.coming !== 'no' ? ([[w.sumPeople, w.peopleCount({ count: mine.people })]] as [string, string][]) : []),
        ...(mine.gift ? ([[w.sumGift, giftName(mine.gift)]] as [string, string][]) : []),
        ...(mine.coming !== 'no' ? ([[w.sumPlant, mine.plant ? w.plantYes : w.plantNo]] as [string, string][]) : []),
        ...(mine.note ? ([[w.sumNote, mine.note]] as [string, string][]) : []),
      ]
    : []

  const fridgeNotes = all
    .filter((r) => (r.id === actorId ? !!r.note : !!r.color))
    .map((r) => ({ id: r.id, color: r.color || 'butter', text: r.id === actorId ? r.note : undefined, by: r.id === actorId ? w.yourNote : undefined, mine: r.id === actorId, fresh: fresh.has(r.id) || (r.id === actorId && justSaved) }))
  const stickyColors = fridgeNotes.map((n) => n.color as NoteColor)

  const roomLabels = { living: w.rooms.living, kitchen: w.rooms.kitchen, balcony: w.rooms.balcony, door: w.rooms.door }

  const freshGifts = new Set(events.filter((e) => e.kind === 'gift' || (e.kind === 'joined' && e.gift)).map((e) => e.gift))
  const crowd = <Crowd all={all} people={people} events={events} fresh={fresh} live={open} now={now} line={w.giftsLine({ count: takenCount, total: gifts.length })} w={w} />

  const wishItem = (g: Wish) => {
    const isMine = myGift === g.id
    const isTaken = !isMine && taken.has(g.id)
    return (
      <li key={g.id} className={`hw-wish ${isMine ? 'is-mine' : ''} ${isTaken ? 'is-taken' : ''} ${isTaken && freshGifts.has(g.id) ? 'is-fresh' : ''}`}>
        <div>
          <b>{g.name}</b>
          {g.note && <small>{g.note}</small>}
          {isMine && (!mine || editing) && <small className="hw-wish-hint">{w.claimHint}</small>}
        </div>
        {isTaken ? (
          <span className="hw-tag">{w.taken}</span>
        ) : isMine ? (
          <button type="button" className="hw-tag is-mine" onClick={() => saveGift('')} aria-label={`${w.release}: ${g.name}`}>
            <Glyph name="check" size={14} /> {w.yours}
            <span className="hw-tag-x">{w.release}</span>
          </button>
        ) : (
          <button type="button" className="hw-claim" onClick={() => saveGift(g.id)}>{w.claim}</button>
        )}
      </li>
    )
  }

  return (
    <div className={`hw hw-inv ${live ? 'hw-live' : ''}`} ref={rootRef}>
      <style>{ART_CSS + CSS}</style>
      <LiveToast event={events[0]} w={w} />
      <button type="button" className={`hw-sound ${sound ? 'is-on' : ''}`} aria-pressed={sound} onClick={() => setSound((s) => !s)}>
        <Glyph name={sound ? 'sound' : 'mute'} size={16} />
        <span>{sound ? w.soundOn : w.soundOff}</span>
      </button>
      {stage === 'cover' ? (
        <Cover party={party} w={w} sounds={sounds} reduced={reduced} crowd={crowd} onOpen={() => { setStage('open'); rootRef.current?.scrollIntoView({ block: 'start' }) }} />
      ) : (
        <div className="hw-page">
          <header className="hw-hero">
            <div className="hw-hero-text">
              <p className="hw-kicker"><Glyph name="home" size={15} />{w.kicker}</p>
              <h1 className="hw-title">{w.title}</h1>
              <p className="hw-lead">{party.welcome}</p>
              <div className="hw-glance">
                <div className="hw-date" aria-hidden="true">
                  <span>{parts.month}</span>
                  <b>{parts.day}</b>
                  <span>{parts.weekday}</span>
                </div>
                <div>
                  <p className="hw-cap"><b>{when}</b></p>
                  <p>{hours}</p>
                  <p className="hw-soft">{party.street} · {w.floorDoor({ floor: party.floor, door: party.door })}</p>
                </div>
              </div>
              <p className="hw-countdown">{days > 0 ? <><b>{days}</b> {w.daysToGo({ count: days })}</> : days === 0 ? w.today : w.thanksAfter}</p>
              {crowd}
              {!mine && <button type="button" className="hw-primary hw-hero-cta" onClick={() => toSection(rsvpRef.current)}><Glyph name="key" size={18} />{w.float}</button>}
            </div>

            <div className="hw-flat-wrap">
              <p className="hw-tap"><span className="hw-tap-dot" aria-hidden="true" />{w.tapRooms}</p>
              <Flat selected={room} onPick={pickRoom} labels={roomLabels} notes={stickyColors.length ? stickyColors : undefined} still={reduced} />
              <div className="hw-room-tabs" role="tablist" aria-label={w.tapRooms}>
                {ROOMS.map((r) => (
                  <button key={r} type="button" role="tab" aria-selected={room === r} onClick={() => setRoom(r)}>
                    <Glyph name={ROOM_ICON[r]} size={16} />
                    <span>{w.roomAsks[r]}</span>
                  </button>
                ))}
              </div>
              <div className="hw-panel" ref={panelRef} role="tabpanel" aria-live="polite" key={room}>
                <p className="hw-panel-kicker">{w.rooms[room]}</p>
                <h2 className="hw-panel-title">{w.roomAsks[room]}</h2>
                {room === 'living' && (
                  <>
                    <p className="hw-cap hw-big">{when}</p>
                    <p>{hours}</p>
                    <p className="hw-soft">{text('living')}</p>
                    <div className="hw-actions">
                      <a className="hw-btn" href={calendarFile(party, calTitle, calText)} download="housewarming.ics"><Glyph name="calendar" size={16} />{w.addCalendar}</a>
                      <a className="hw-btn ghost" href={googleCalendar(party, calTitle, calText)} target="_blank" rel="noreferrer">{w.googleCalendar}</a>
                    </div>
                  </>
                )}
                {room === 'kitchen' && <p>{text('kitchen')}</p>}
                {room === 'balcony' && (
                  <>
                    <p>{text('balcony')}</p>
                    {plants > 0 && <p className="hw-soft"><Glyph name="plant" size={15} /> {w.plantsSoFar({ count: plants })}</p>}
                    <div className="hw-actions">
                      <button type="button" className="hw-btn" onClick={() => toSection(wishRef.current)}><Glyph name="gift" size={16} />{w.seeWishlist}</button>
                    </div>
                  </>
                )}
                {room === 'door' && (
                  <>
                    <p className="hw-big">{party.street}</p>
                    <p className="hw-soft">{party.area}</p>
                    <dl className="hw-door-facts">
                      <div><dt>{w.floor}</dt><dd>{party.floor}</dd></div>
                      <div><dt>{w.door}</dt><dd>{party.door}</dd></div>
                      <div><dt>{w.buzzer}</dt><dd>{party.buzzer}</dd></div>
                    </dl>
                    <p>{text('door')}</p>
                    <div className="hw-actions">
                      <a className="hw-btn" href={directions(party)} target="_blank" rel="noreferrer"><Glyph name="pin" size={16} />{w.directions}</a>
                      <button type="button" className="hw-btn ghost" onClick={async () => { if (await copyText(fullAddress(party))) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}><Glyph name={copied ? 'check' : 'copy'} size={16} />{copied ? w.copied : w.copyAddress}</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          <section className="hw-section hw-wishlist" ref={wishRef}>
            <div className="hw-section-head">
              <p className="hw-kicker"><Glyph name="box" size={15} />{w.wishKicker}</p>
              <h2 className="hw-h2">{w.wishTitle}</h2>
              <p className="hw-line">{w.wishLine({ hosts: party.hosts })}</p>
              <p className="hw-progress"><b>{takenCount}</b> {w.giftsTaken({ total: gifts.length })}{open && <span className="hw-live-dot"><i aria-hidden="true" />{w.live}</span>}</p>
            </div>
            {wishError && <p className="hw-error" role="alert">{wishError}</p>}
            <div className="hw-wish-rooms">
              {WISH_ROOMS.filter((r) => gifts.some((g) => g.room === r)).map((r) => (
                <div key={r} className={`hw-wish-room is-${r}`}>
                  <h3><span className="hw-wish-icon"><Glyph name={WISH_ICON[r]} size={18} /></span>{w.wishRooms[r]}</h3>
                  <ul>{gifts.filter((g) => g.room === r).map(wishItem)}</ul>
                </div>
              ))}
            </div>
          </section>

          <section className={`hw-section hw-rsvp ${showForm ? '' : 'is-done'}`} ref={rsvpRef}>
            {showForm ? (
              <div className="hw-form-wrap">
                <h2 className="hw-h2">{w.rsvpTitle}</h2>
                <p className="hw-line">{w.rsvpLine({ date: rsvpDate })}</p>
                {status.status === 'opening' && <p className="hw-note">{w.connectingShort}</p>}
                {open && status.canEdit === false && <p className="hw-note">{w.readOnly}</p>}
                <form className="hw-form" onSubmit={(e) => e.preventDefault()} noValidate>
                  <div className="hw-field">
                    <label htmlFor="hw-name">{w.yourName}</label>
                    <input id="hw-name" className="hw-input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder={w.namePlaceholder} />
                    <small>{w.nameNote({ hosts: party.hosts })}</small>
                  </div>
                  <div className="hw-field">
                    <span id="hw-coming">{w.coming}</span>
                    <div className="hw-choice" role="radiogroup" aria-labelledby="hw-coming">
                      {(['yes', 'maybe', 'no'] as Coming[]).map((c) => (
                        <button key={c} type="button" role="radio" aria-checked={form.coming === c} onClick={() => set('coming', c)}>
                          <span className={`hw-choice-dot is-${c}`} aria-hidden="true" />
                          {w.rsvp[c]}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(form.coming === 'yes' || form.coming === 'maybe') && (
                    <div className="hw-group">
                      <Counter label={w.howMany} value={form.people} min={1} onChange={(v) => set('people', v)} less={w.less} more={w.more} />
                      <div className="hw-field">
                        <label htmlFor="hw-gift">{w.gift} <small>({w.optional})</small></label>
                        <select id="hw-gift" className="hw-input" value={form.gift} onChange={(e) => set('gift', e.target.value)}>
                          <option value="">{w.giftNone}</option>
                          {WISH_ROOMS.filter((r) => gifts.some((g) => g.room === r)).map((r) => (
                            <optgroup key={r} label={w.wishRooms[r]}>
                              {gifts.filter((g) => g.room === r).map((g) => (
                                <option key={g.id} value={g.id} disabled={taken.has(g.id)}>{taken.has(g.id) ? `${g.name} · ${w.taken}` : g.name}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        <small>{w.giftNote}</small>
                      </div>
                      <div className="hw-field">
                        <span id="hw-plant">{w.plant}</span>
                        <div className="hw-choice two" role="radiogroup" aria-labelledby="hw-plant">
                          {(['yes', 'no'] as const).map((p) => (
                            <button key={p} type="button" role="radio" aria-checked={form.plant === p} onClick={() => set('plant', p)}>
                              {p === 'yes' && <Glyph name="plant" size={18} />}
                              {p === 'yes' ? w.plantYes : w.plantNo}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="hw-field">
                    <label htmlFor="hw-note">{w.note} <small>({w.optional})</small></label>
                    <div className="hw-note-edit" style={{ background: noteVar(form.color) }}>
                      <textarea id="hw-note" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder={w.notePlaceholder} maxLength={240} />
                    </div>
                    <div className="hw-colors" role="radiogroup" aria-label={w.noteColor}>
                      {NOTE_COLORS.map((c) => (
                        <button key={c} type="button" role="radio" aria-checked={form.color === c} aria-label={w.colors[c]} title={w.colors[c]} style={{ background: noteVar(c) }} onClick={() => set('color', c)} />
                      ))}
                    </div>
                    <small>{w.noteNote({ hosts: party.hosts })}</small>
                  </div>
                  {error && <p className="hw-error" role="alert">{error}</p>}
                  {/* A click, not a submit: Kunobi frames pages in a sandbox that blocks form submission. */}
                  <button type="button" className="hw-primary" onClick={send} disabled={saving}>{saving ? w.saving : w.send}</button>
                  {editing && <button type="button" className="hw-text-btn" onClick={() => { setEditing(false); setError('') }}>{w.cancel}</button>}
                </form>
              </div>
            ) : (
              mine && (
                <div className={`hw-done ${justSaved ? 'is-new' : ''}`}>
                  {justSaved && <Confetti />}
                  <div className="hw-done-badge" aria-hidden="true"><Glyph name={mine.coming === 'no' ? 'chat' : 'home'} size={34} /></div>
                  <h2 className="hw-h2">{mine.coming === 'yes' ? w.thanksYes({ name: mine.first }) : mine.coming === 'maybe' ? w.thanksMaybe({ name: mine.first }) : w.thanksNo({ name: mine.first })}</h2>
                  <p className="hw-line">{mine.coming === 'yes' ? w.thanksYesLine({ when: `${when}, ${at}`, buzzer: party.buzzer }) : mine.coming === 'maybe' ? w.thanksMaybeLine({ date: rsvpDate }) : w.thanksNoLine}</p>
                  <dl className="hw-summary">
                    {summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                  </dl>
                  <div className="hw-actions center">
                    {mine.note && <button type="button" className="hw-btn" onClick={() => toSection(fridgeRef.current)}>{w.seeFridge}</button>}
                    <button type="button" className="hw-btn ghost" onClick={startEdit}>{w.change}</button>
                  </div>
                  {guest && <MadeWith w={w} />}
                </div>
              )
            )}
          </section>

          <section className="hw-section hw-fridge-section" ref={fridgeRef}>
            <div className="hw-fridge-copy">
              <p className="hw-kicker"><Glyph name="note" size={15} />{w.fridgeKicker}</p>
              <h2 className="hw-h2">{w.fridgeTitle}</h2>
              <p className="hw-line">{w.fridgeLine({ hosts: party.hosts })}</p>
              <div className="hw-stats">
                <div><b>{people}</b><span>{w.statPeople({ count: people })}</span><small>{w.statHomes({ count: yesCount })}</small></div>
                <div><b>{plants}</b><span>{w.statPlants({ count: plants })}</span></div>
                <div><b>{takenCount}</b><span>{w.statGifts({ total: gifts.length })}</span></div>
              </div>
              {status.status === 'opening' && <p className="hw-note">{w.connectingShort}</p>}
              {open && <p className="hw-live-line"><span className="hw-live-dot"><i aria-hidden="true" />{w.live}</span>{w.fridgeLive}</p>}
            </div>
            <Fridge notes={fridgeNotes} w={w} empty={w.fridgeEmpty} />
          </section>

          {guest && !(mine && !editing) && <div className="hw-made-wrap"><MadeWith w={w} /></div>}
          <footer className="hw-foot">
            <p>{w.signed({ hosts: party.hosts })}</p>
            {party.whatsapp && <a href={whatsapp(w.questionText, party.whatsapp)} target="_blank" rel="noreferrer">{w.questions}</a>}
            {onUnlock && <button type="button" className="hw-unlock" onClick={onUnlock}>{w.unlock}</button>}
          </footer>
        </div>
      )}
      {stage === 'open' && !mine && !rsvpInView && scrolled && (
        <button type="button" className="hw-float" onClick={() => toSection(rsvpRef.current)}>
          <Glyph name="key" size={18} />
          {w.float}
        </button>
      )}
    </div>
  )
}

const CSS = `
.hw-inv { position: relative; min-height: 100vh; color: var(--hw-ink); font-family: var(--hw-text); font-size: 16px; line-height: 1.5; background:
  radial-gradient(120% 60% at 100% 0%, var(--hw-accent-wash), transparent 60%),
  radial-gradient(90% 50% at 0% 30%, color-mix(in oklab, var(--hw-peach) 45%, transparent), transparent 70%),
  var(--hw-page); }
.hw-inv * { box-sizing: border-box; }
.hw-inv button, .hw-inv a, .hw-inv input, .hw-inv textarea, .hw-inv select { font-family: var(--hw-text); }
.hw-inv :focus-visible { outline: 3px solid var(--hw-accent); outline-offset: 3px; }
.hw-sound { position: fixed; right: 12px; top: 12px; min-height: 40px; z-index: 40; display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border: 0; border-radius: 999px; background: var(--hw-paper); color: var(--hw-soft); font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); }
.hw-sound.is-on { background: var(--hw-accent); color: var(--hw-on-accent); }

/* Cover: the landing and its door */
.hw-cover { position: relative; min-height: 100svh; display: grid; grid-template-rows: auto auto 1fr; justify-items: center; overflow: hidden; text-align: center; background: linear-gradient(180deg, var(--hw-wall-b) 0, var(--hw-wall-b) 40%, var(--hw-floor) 40%); }
.hw-cover-head { display: grid; justify-items: center; gap: 4px; width: 100%; padding: 52px 18px 18px; background: var(--hw-wall-b); }
.hw-cover-foot { display: grid; justify-items: center; align-content: start; gap: 10px; width: 100%; padding: 18px 16px 24px; background: var(--hw-floor); }
.hw-cover-crowd { width: min(100%, 440px); }
.hw-cover-crowd.is-wide { display: none; }
.hw-cta { position: relative; display: inline-flex; align-items: center; gap: 10px; min-height: 54px; padding: 0 26px; border: 0; border-radius: 999px; background: var(--hw-accent); color: var(--hw-on-accent); font-family: var(--hw-display); font-size: 19px; font-weight: 800; letter-spacing: -.01em; cursor: pointer; box-shadow: var(--hw-shadow); }
.hw-cta::after { content: ''; position: absolute; inset: -6px; border-radius: inherit; border: 2px solid var(--hw-accent); opacity: 0; animation: hw-halo 2.2s ease-out infinite; pointer-events: none; }
@keyframes hw-halo { 0% { opacity: .6; transform: scale(.96); } 100% { opacity: 0; transform: scale(1.12); } }
.hw-hint { margin: 0; font-size: 14px; font-weight: 600; color: var(--hw-soft); }
.hw-key::after { content: ''; position: absolute; left: 50%; top: 42%; width: 150%; aspect-ratio: 1; border-radius: 50%; transform: translate(-50%, -50%); background: radial-gradient(circle, color-mix(in oklab, var(--hw-glow) 45%, transparent), transparent 70%); animation: hw-glowkey 2.2s ease-in-out infinite; pointer-events: none; z-index: -1; }
@keyframes hw-glowkey { 0%, 100% { transform: translate(-50%, -50%) scale(.8); } 50% { transform: translate(-50%, -50%) scale(1.15); } }

/* Live: who is coming, and what just happened */
.hw-crowd { display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: 'chips n live' 'chips line line'; align-items: center; gap: 2px 12px; padding: 12px 14px; border-radius: 20px; background: var(--hw-paper); box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); text-align: left; }
.hw-chips { grid-area: chips; display: flex; padding-left: 8px; }
.hw-chips i { width: 28px; height: 28px; margin-left: -8px; border-radius: 3px 3px 9px 3px; box-shadow: 0 0 0 2px var(--hw-paper), 0 4px 8px -4px color-mix(in oklab, var(--hw-shade) 50%, transparent); }
.hw-chips i:nth-child(odd) { transform: rotate(-6deg); }
.hw-chips i:nth-child(even) { transform: rotate(5deg); }
.hw-live .hw-chips i.is-fresh { animation: hw-pop .6s cubic-bezier(.2,1.6,.4,1); }
@keyframes hw-pop { from { translate: 0 -6px; scale: .8; } to { translate: 0 0; scale: 1; } }
.hw-crowd p { margin: 0; }
.hw-crowd-n { grid-area: n; font-family: var(--hw-display); font-size: 17px; font-weight: 800; line-height: 1.2; letter-spacing: -.01em; }
.hw-crowd-line { grid-area: line; font-size: 13.5px; color: var(--hw-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hw-live .hw-crowd-line { animation: hw-in .45s var(--hw-ease); }
@keyframes hw-in { from { transform: translateY(6px); } to { transform: none; } }
.hw-crowd > .hw-live-dot { grid-area: live; }
.hw-live-dot { display: inline-flex; align-items: center; gap: 6px; margin-left: 8px; padding: 3px 9px 3px 7px; border-radius: 999px; background: var(--hw-accent-wash); color: var(--hw-accent); font-family: var(--hw-text); font-size: 12px; font-weight: 800; vertical-align: middle; }
.hw-crowd > .hw-live-dot { margin-left: 0; }
.hw-live-dot i { position: relative; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.hw-live-dot i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; animation: hw-ping 1.8s ease-out infinite; }
@keyframes hw-ping { from { transform: scale(.4); opacity: .9; } to { transform: scale(1.4); opacity: 0; } }
.hw-live-line { display: flex; align-items: center; gap: 4px; margin: 14px 0 0; font-size: 14px; color: var(--hw-soft); }
.hw-live-line .hw-live-dot { margin-left: 0; }
.hw-toast-slot { position: fixed; left: 0; right: 0; top: 12px; z-index: 50; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
.hw-toast { display: inline-flex; align-items: center; gap: 10px; max-width: 100%; margin: 0; padding: 10px 16px 10px 10px; border-radius: 16px; background: var(--hw-paper); color: var(--hw-ink); font-size: 14.5px; font-weight: 700; box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); }
.hw-live .hw-toast { animation: hw-toast 5.6s cubic-bezier(.2,1.4,.4,1) forwards; }
.hw-toast span:not(.hw-toast-note) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hw-toast small { flex: none; color: var(--hw-soft); font-weight: 600; }
.hw-toast-note { flex: none; width: 22px; height: 22px; border-radius: 2px 2px 7px 2px; transform: rotate(-6deg); }
@keyframes hw-toast { 0% { transform: translateY(-10px) scale(.96); } 9%, 90% { transform: none; opacity: 1; } 100% { transform: translateY(-24px); opacity: 0; visibility: hidden; } }
.hw-hero-cta { display: inline-flex; align-items: center; justify-content: center; gap: 8px; margin-top: 14px; }
.hw-hero-text .hw-crowd { margin-top: 16px; }
.hw-made { display: grid; justify-items: center; gap: 12px; width: 100%; margin-top: 22px; padding: 22px 18px; border-radius: 22px; border: 1.5px dashed var(--hw-line); background: var(--hw-accent-wash); text-align: center; }
.hw-made p { margin: 0; max-width: 24ch; font-family: var(--hw-display); font-size: 20px; font-weight: 700; line-height: 1.2; letter-spacing: -.01em; }
.hw-made-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; background: var(--hw-paper); color: var(--hw-accent); transform: rotate(-6deg); }
.hw-made-wrap { width: min(620px, 100% - 36px); margin: 40px auto 0; }
.hw-confetti { position: absolute; left: 50%; top: 56px; width: 0; height: 0; pointer-events: none; z-index: 5; }
.hw-confetti { display: none; }
.hw-live .hw-confetti { display: block; }
.hw-confetti i { position: absolute; left: -7px; top: -7px; width: 14px; height: 14px; border-radius: 2px 2px 5px 2px; opacity: 0; animation: hw-burst 1.3s cubic-bezier(.15,.7,.3,1) both; }
.hw-confetti i.s1 { width: 7px; height: 16px; border-radius: 4px; }
.hw-confetti i.s2 { border-radius: 50%; width: 10px; height: 10px; }
@keyframes hw-burst { 0% { opacity: 1; transform: translate(0,0) rotate(0) scale(.4); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1); } }
.hw-done { position: relative; }
.hw-live .hw-done.is-new .hw-done-badge { animation: hw-stamp .55s cubic-bezier(.3,1.6,.5,1); }
@keyframes hw-stamp { from { transform: rotate(-20deg) scale(1.8); } to { transform: rotate(-6deg); } }
.hw-live .hw-wish.is-fresh .hw-tag { animation: hw-stamp-tag .6s cubic-bezier(.3,1.6,.5,1); }
@keyframes hw-stamp-tag { from { transform: scale(1.6) rotate(-8deg); } to { transform: none; } }
.hw-from { margin: 0; font-size: 14px; font-weight: 600; letter-spacing: .02em; color: var(--hw-soft); }
.hw-cover-title { margin: 0; font-family: var(--hw-display); font-weight: 800; font-size: clamp(52px, 15.5vw, 104px); line-height: .95; letter-spacing: -.035em; color: var(--hw-accent); }
.hw-landing { position: relative; width: min(100%, 420px, calc((100svh - 330px) * 340 / 440)); aspect-ratio: 340 / 440; overflow: hidden; transition: transform 1s cubic-bezier(.7,0,.25,1), opacity .9s ease .1s; transform-origin: 50% 50%; touch-action: none; }
.hw-landing-art { position: absolute; inset: 0; width: 100%; height: 100%; }
.hw-frame { position: absolute; left: 24.7%; top: 8.64%; width: 50.6%; height: 79.5%; perspective: 900px; }
.hw-inside { position: absolute; inset: 0; overflow: hidden; border-radius: 2px; }
.hw-inside-art { width: 100%; height: 100%; display: block; }
.hw-leaf { position: absolute; inset: 0; transform-origin: 0% 50%; transition: transform 1.3s cubic-bezier(.55,.05,.25,1), filter 1.3s; box-shadow: 2px 0 0 color-mix(in oklab, var(--hw-shade) 20%, transparent); }
.hw-leaf-art { width: 100%; height: 100%; display: block; }
.hw-cover.is-open .hw-leaf, .hw-cover.is-zoom .hw-leaf { transform: rotateY(-104deg); filter: brightness(.85); }
.hw-cover.is-zoom .hw-landing { transform: scale(2.6) translateY(4%); opacity: 0; }
.hw-cover.is-zoom .hw-cover-head, .hw-cover.is-zoom .hw-prompt, .hw-cover.is-zoom .hw-skip { opacity: 0; transition: opacity .4s; }
.hw-key { position: absolute; left: 82%; top: 35.5%; width: 12.5%; aspect-ratio: 40 / 96; padding: 0; border: 0; background: none; cursor: grab; transform-origin: 50% 8%; transition: transform .45s var(--hw-ease); touch-action: none; -webkit-tap-highlight-color: transparent; z-index: 3; animation: hw-key-swing 2.6s ease-in-out 1s infinite; }
.hw-key::before { content: ''; position: absolute; inset: -14px -16px; }
.hw-key svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 6px 6px color-mix(in oklab, var(--hw-shade) 25%, transparent)); }
.hw-key.is-dragging { cursor: grabbing; transition: none; animation: none; }
.hw-key.is-fly { animation: none; transition: transform .38s cubic-bezier(.5,0,.3,1); }
.hw-keyhead { position: absolute; left: 66.2%; top: 51.6%; width: 17%; aspect-ratio: 1; padding: 0; border: 0; background: none; cursor: grab; transition: transform .35s var(--hw-ease), opacity .3s; touch-action: none; z-index: 3; color: var(--hw-accent); -webkit-tap-highlight-color: transparent; }
.hw-keyhead::before { content: ''; position: absolute; inset: -20px; }
.hw-keyhead svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.hw-keyhead.is-dragging { transition: none; cursor: grabbing; }
.hw-keyhead:disabled { cursor: default; }
.hw-cover.is-open .hw-keyhead, .hw-cover.is-zoom .hw-keyhead { opacity: 0; }
.hw-turn-hint { inset: -70% !important; width: 240% !important; height: 240% !important; animation: hw-hint 1.6s ease-in-out infinite; pointer-events: none; }
.hw-prompt { margin: 0; min-height: 1.3em; font-family: var(--hw-display); font-weight: 700; font-size: clamp(20px, 5.6vw, 26px); letter-spacing: -.01em; color: var(--hw-ink); }
.hw-prompt span { display: inline-block; }
.hw-live .hw-prompt span { animation: hw-word .45s var(--hw-ease); }
.hw-skip { position: absolute; top: 10px; left: 10px; min-height: 40px; padding: 6px 10px; border: 0; background: none; color: var(--hw-soft); font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* The page */
.hw-page { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 0 72px; }
.hw-live .hw-page { animation: hw-fade .7s ease both; }
.hw-hero { display: grid; gap: 8px; padding: 28px 18px 8px; }
.hw-kicker { display: inline-flex; align-items: center; gap: 7px; margin: 0; padding: 5px 12px 5px 9px; border-radius: 999px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); font-size: 12px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--hw-accent); }
.hw-title { margin: 14px 0 0; font-family: var(--hw-display); font-weight: 800; font-size: clamp(40px, 11.5vw, 72px); line-height: .94; letter-spacing: -.04em; color: var(--hw-ink); }
.hw-lead { margin: 14px 0 0; max-width: 34ch; font-size: 17px; color: var(--hw-soft); }
.hw-glance { display: flex; align-items: center; gap: 14px; margin-top: 20px; padding: 12px 16px 12px 12px; border-radius: 20px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); }
.hw-glance p { margin: 0; }
.hw-date { flex: none; display: grid; justify-items: center; width: 66px; padding: 6px 0 7px; border-radius: 14px; background: var(--hw-accent); color: var(--hw-on-accent); line-height: 1.05; }
.hw-date span { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
.hw-date b { font-family: var(--hw-display); font-size: 30px; font-weight: 800; }
.hw-cap::first-letter { text-transform: uppercase; }
.hw-soft { color: var(--hw-soft); }
.hw-countdown { margin: 14px 0 0; font-weight: 600; color: var(--hw-soft); }
.hw-countdown b { font-family: var(--hw-display); font-size: 22px; color: var(--hw-accent); }
.hw-flat-wrap { display: grid; gap: 12px; margin-top: 10px; }
.hw-tap { display: inline-flex; align-items: center; gap: 8px; justify-self: center; margin: 0; font-size: 14px; font-weight: 600; color: var(--hw-soft); }
.hw-tap-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--hw-accent); animation: hw-pulse 1.8s ease-in-out infinite; }
.hw-flat-wrap .hw-iso { margin: 0 -10px; }
.hw-room-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 5px; border-radius: 18px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); }
.hw-room-tabs button { display: grid; justify-items: center; gap: 3px; padding: 8px 4px; border: 0; border-radius: 13px; background: transparent; color: var(--hw-soft); font-size: 12px; font-weight: 700; line-height: 1.15; cursor: pointer; transition: background .25s, color .25s; }
.hw-room-tabs button[aria-selected='true'] { background: var(--hw-accent); color: var(--hw-on-accent); }
.hw-panel { padding: 20px 20px 22px; border-radius: 24px; background: var(--hw-paper); box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); scroll-margin: 16px; }
.hw-live .hw-panel { animation: hw-rise .45s var(--hw-ease) both; }
.hw-panel p { margin: 6px 0 0; }
.hw-panel-kicker { margin: 0 !important; font-size: 12px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--hw-accent); }
.hw-panel-title { margin: 2px 0 8px; font-family: var(--hw-display); font-weight: 800; font-size: 30px; line-height: 1.05; letter-spacing: -.025em; }
.hw-big { font-size: 20px; font-weight: 700; }
.hw-door-facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 6px; }
.hw-door-facts div { padding: 10px 12px; border-radius: 14px; background: var(--hw-accent-wash); }
.hw-door-facts dt { font-size: 12px; font-weight: 700; color: var(--hw-soft); }
.hw-door-facts dd { margin: 0; font-family: var(--hw-display); font-size: 26px; font-weight: 800; line-height: 1.1; color: var(--hw-accent); }
.hw-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.hw-actions.center { justify-content: center; }
.hw-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 11px 18px; border: 1.5px solid var(--hw-accent); border-radius: 999px; background: var(--hw-accent); color: var(--hw-on-accent); font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; transition: transform .2s var(--hw-ease), background .2s; }
.hw-btn:hover { transform: translateY(-1px); }
.hw-btn.ghost { background: transparent; color: var(--hw-accent); }

/* Sections */
.hw-section { padding: 48px 18px 8px; scroll-margin: 12px; }
.hw-section-head { max-width: 640px; }
.hw-h2 { margin: 14px 0 0; font-family: var(--hw-display); font-weight: 800; font-size: clamp(34px, 9vw, 52px); line-height: .98; letter-spacing: -.035em; color: var(--hw-ink); }
.hw-line { margin: 10px 0 0; color: var(--hw-soft); max-width: 46ch; }
.hw-progress { margin: 14px 0 0; font-weight: 600; color: var(--hw-soft); }
.hw-progress b { font-family: var(--hw-display); font-size: 22px; color: var(--hw-accent); }

/* Wishlist */
.hw-wish-rooms { display: grid; gap: 14px; margin-top: 22px; }
.hw-wish-room { padding: 16px 16px 10px; border-radius: 22px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); }
.hw-wish-room h3 { display: flex; align-items: center; gap: 10px; margin: 0 0 6px; font-family: var(--hw-display); font-size: 21px; font-weight: 800; letter-spacing: -.02em; }
.hw-wish-icon { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 12px; color: var(--hw-ink); }
.hw-wish-room.is-kitchen .hw-wish-icon { background: var(--hw-mint); }
.hw-wish-room.is-living .hw-wish-icon { background: var(--hw-lilac); }
.hw-wish-room.is-balcony .hw-wish-icon { background: var(--hw-butter); }
.hw-wish-room.is-hall .hw-wish-icon { background: var(--hw-peach); }
.hw-wish-room ul { margin: 0; padding: 0; list-style: none; }
.hw-wish { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--hw-line); }
.hw-wish:first-child { border-top: 0; }
.hw-wish > div { display: grid; min-width: 0; }
.hw-wish b { font-weight: 700; }
.hw-wish small { font-size: 13px; color: var(--hw-soft); }
.hw-wish.is-taken b { color: var(--hw-soft); text-decoration: line-through; text-decoration-thickness: 1.5px; text-decoration-color: color-mix(in oklab, var(--hw-soft) 60%, transparent); }
.hw-wish-hint { color: var(--hw-accent) !important; font-weight: 600; }
.hw-claim { flex: none; min-height: 44px; padding: 8px 16px; border: 1.5px solid var(--hw-accent); border-radius: 999px; background: transparent; color: var(--hw-accent); font-size: 14px; font-weight: 700; cursor: pointer; transition: background .2s, color .2s; }
.hw-claim:hover { background: var(--hw-accent); color: var(--hw-on-accent); }
.hw-tag { flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border: 0; border-radius: 999px; background: var(--hw-accent-wash); color: var(--hw-soft); font-size: 13px; font-weight: 700; }
.hw-tag.is-mine { flex-wrap: wrap; justify-content: center; background: var(--hw-accent); color: var(--hw-on-accent); cursor: pointer; }
.hw-tag-x { font-weight: 600; opacity: .75; text-decoration: underline; text-underline-offset: 2px; }

/* RSVP */
.hw-rsvp { display: grid; justify-items: center; }
.hw-form-wrap, .hw-done { width: 100%; max-width: 620px; padding: 26px 20px 28px; border-radius: 28px; background: var(--hw-paper); box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); }
.hw-form-wrap .hw-h2 { margin-top: 0; }
.hw-form { display: grid; gap: 20px; margin-top: 22px; }
.hw-field { display: grid; gap: 8px; }
.hw-field > span, .hw-field > label { font-size: 15px; font-weight: 700; }
.hw-field small { font-weight: 500; color: var(--hw-soft); }
.hw-field > small { font-size: 13px; }
.hw-input { width: 100%; padding: 13px 15px; border-radius: 14px; border: 1.5px solid var(--hw-line); background: var(--hw-page); font-size: 16px; color: var(--hw-ink); transition: border-color .2s; }
.hw-input:focus { outline: none; border-color: var(--hw-accent); }
select.hw-input { appearance: none; background-image: linear-gradient(45deg, transparent 50%, var(--hw-soft) 50%), linear-gradient(135deg, var(--hw-soft) 50%, transparent 50%); background-position: calc(100% - 20px) 50%, calc(100% - 15px) 50%; background-size: 5px 5px; background-repeat: no-repeat; padding-right: 36px; }
.hw-choice { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.hw-choice.two { grid-template-columns: repeat(2, 1fr); }
.hw-choice button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 64px; padding: 12px 8px; border-radius: 16px; border: 1.5px solid var(--hw-line); background: var(--hw-page); color: var(--hw-ink); font-size: 15px; font-weight: 700; line-height: 1.2; cursor: pointer; transition: background .2s, color .2s, border-color .2s, transform .25s var(--hw-ease); }
.hw-choice button[aria-checked='true'] { border-color: var(--hw-accent); background: var(--hw-accent); color: var(--hw-on-accent); transform: translateY(-2px); }
.hw-choice-dot { width: 14px; height: 14px; border-radius: 50%; }
.hw-choice-dot.is-yes { background: var(--hw-sage-deep); }
.hw-choice-dot.is-maybe { background: var(--hw-butter); box-shadow: inset 0 0 0 2px var(--hw-kraft); }
.hw-choice-dot.is-no { background: var(--hw-peach); }
.hw-group { display: grid; gap: 18px; padding: 16px; border-radius: 20px; background: var(--hw-accent-wash); }
.hw-live .hw-group { animation: hw-fade .35s ease both; }
.hw-group .hw-input, .hw-group .hw-choice button { background: var(--hw-paper); }
.hw-group .hw-choice button[aria-checked='true'] { background: var(--hw-accent); }
.hw-counter { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-weight: 700; }
.hw-counter-ctrl { display: flex; align-items: center; gap: 6px; }
.hw-counter-ctrl button { width: 44px; height: 44px; border: 0; border-radius: 12px; background: var(--hw-paper); color: var(--hw-accent); font-size: 20px; font-weight: 700; cursor: pointer; box-shadow: 0 0 0 1px var(--hw-line); }
.hw-counter-ctrl button:disabled { opacity: .4; cursor: default; }
.hw-counter-ctrl output { min-width: 30px; text-align: center; font-family: var(--hw-display); font-size: 22px; font-weight: 800; }
.hw-note-edit { padding: 14px 16px 10px; border-radius: 4px 4px 18px 4px; box-shadow: 0 14px 24px -18px color-mix(in oklab, var(--hw-shade) 60%, transparent); transform: rotate(-1deg); transition: background .3s; }
.hw-note-edit textarea { width: 100%; min-height: 96px; border: 0; background: transparent; resize: vertical; font-family: var(--hw-display); font-size: 19px; font-weight: 500; line-height: 1.3; color: var(--hw-ink); }
.hw-note-edit textarea::placeholder { color: color-mix(in oklab, var(--hw-ink) 45%, transparent); }
.hw-note-edit textarea:focus { outline: none; }
.hw-colors { display: flex; gap: 10px; }
.hw-colors button { width: 40px; height: 40px; border: 2px solid transparent; border-radius: 10px; cursor: pointer; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-shade) 12%, transparent); transition: transform .2s var(--hw-ease); }
.hw-colors button[aria-checked='true'] { border-color: var(--hw-accent); transform: rotate(-8deg) scale(1.08); }
.hw-error, .hw-note { margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--hw-butter); color: var(--hw-ink); font-size: 15px; }
.hw-note { margin-top: 14px; }
.hw-primary { width: 100%; padding: 17px; border: 0; border-radius: 999px; background: var(--hw-accent); color: var(--hw-on-accent); font-size: 17px; font-weight: 800; cursor: pointer; transition: transform .2s var(--hw-ease); }
.hw-primary:hover { transform: translateY(-1px); }
.hw-primary:disabled { opacity: .65; cursor: wait; }
.hw-text-btn { justify-self: center; padding: 10px; border: 0; background: none; color: var(--hw-accent); font-size: 15px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.hw-done { display: grid; justify-items: center; text-align: center; }
.hw-live .hw-done { animation: hw-rise .5s var(--hw-ease) both; }
.hw-done .hw-h2 { font-size: clamp(30px, 8vw, 44px); }
.hw-done-badge { display: grid; place-items: center; width: 76px; height: 76px; border-radius: 24px; background: var(--hw-accent); color: var(--hw-on-accent); transform: rotate(-6deg); }
.hw-summary { width: 100%; margin: 22px 0 0; padding: 4px 16px; border-radius: 18px; background: var(--hw-accent-wash); text-align: left; }
.hw-summary div { display: flex; justify-content: space-between; gap: 16px; padding: 11px 0; font-size: 15px; }
.hw-summary div + div { border-top: 1px solid var(--hw-line); }
.hw-summary dt { flex: none; color: var(--hw-soft); }
.hw-summary dd { margin: 0; text-align: right; font-weight: 700; }

/* Fridge */
.hw-fridge-section { display: grid; gap: 24px; }
.hw-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 18px; }
.hw-stats div { display: grid; align-content: start; gap: 1px; padding: 12px; border-radius: 16px; background: var(--hw-paper); box-shadow: 0 0 0 1px var(--hw-line); }
.hw-stats b { font-family: var(--hw-display); font-size: 30px; font-weight: 800; line-height: 1.05; color: var(--hw-accent); }
.hw-stats span { font-size: 13px; font-weight: 700; line-height: 1.25; }
.hw-stats small { font-size: 12px; color: var(--hw-soft); }
.hw-fridge { position: relative; display: grid; grid-template-rows: auto 1fr; gap: 6px; padding: 8px; border-radius: 30px; background: color-mix(in oklab, var(--hw-fridge) 80%, var(--hw-shade)); box-shadow: var(--hw-shadow); }
.hw-fridge-top, .hw-fridge-door { position: relative; border-radius: 24px 24px 8px 8px; background: linear-gradient(100deg, var(--hw-fridge), color-mix(in oklab, var(--hw-fridge) 88%, var(--hw-paper))); }
.hw-fridge-top { height: 92px; }
.hw-fridge-door { min-height: 300px; padding: 26px 22px 30px 20px; border-radius: 8px 8px 24px 24px; }
.hw-handle { position: absolute; right: 14px; width: 8px; border-radius: 4px; background: color-mix(in oklab, var(--hw-fridge) 70%, var(--hw-shade)); }
.hw-fridge-top .hw-handle { bottom: 14px; height: 46px; }
.hw-fridge-door .hw-handle { top: 18px; height: 90px; }
.hw-magnet { position: absolute; left: 30px; top: 28px; width: 26px; height: 26px; border-radius: 50%; box-shadow: inset -3px -3px 0 color-mix(in oklab, var(--hw-shade) 12%, transparent), 0 4px 6px -3px color-mix(in oklab, var(--hw-shade) 40%, transparent); }
.hw-magnet.is-b { left: 66px; top: 40px; width: 20px; height: 20px; border-radius: 6px; transform: rotate(12deg); }
.hw-fridge-empty { margin: 60px 0; text-align: center; font-family: var(--hw-display); font-size: 20px; font-weight: 700; color: var(--hw-soft); }
.hw-stickies { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 14px 12px; margin: 0; padding: 0 18px 0 0; list-style: none; }
.hw-sticky { position: relative; display: grid; align-content: space-between; gap: 8px; min-height: 120px; padding: 16px 13px 11px; border-radius: 2px 2px 14px 2px; transform: rotate(var(--tilt)); box-shadow: 0 12px 18px -14px color-mix(in oklab, var(--hw-shade) 70%, transparent); }
.hw-live .hw-sticky.is-fresh { animation: hw-stick .6s cubic-bezier(.2,1.3,.4,1); }
.hw-sticky p { margin: 0; font-family: var(--hw-display); font-size: 15.5px; font-weight: 500; line-height: 1.25; color: var(--hw-ink); overflow-wrap: anywhere; }
.hw-sticky b { font-size: 12px; font-weight: 800; color: var(--hw-ink); opacity: .7; }
.hw-sticky.is-mine { box-shadow: 0 0 0 2.5px var(--hw-accent), 0 12px 18px -14px color-mix(in oklab, var(--hw-shade) 70%, transparent); }
.hw-sticky-pin { position: absolute; top: -6px; left: 50%; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--hw-accent); box-shadow: 0 3px 4px -2px color-mix(in oklab, var(--hw-shade) 50%, transparent); }
.hw-scribble { display: block; width: 100%; height: 64px; margin-top: 4px; fill: none; stroke: var(--hw-ink); stroke-width: 2.2; stroke-linecap: round; opacity: .35; vector-effect: non-scaling-stroke; }
.hw-scribble path { vector-effect: non-scaling-stroke; }

.hw-foot { padding: 44px 18px 8px; text-align: center; color: var(--hw-soft); }
.hw-foot p { margin: 0 0 6px; font-family: var(--hw-display); font-size: 22px; font-weight: 700; color: var(--hw-ink); }
.hw-foot a { color: var(--hw-accent); font-weight: 700; }
.hw-unlock { display: block; margin: 14px auto 0; padding: 6px 10px; border: 0; background: none; color: var(--hw-soft); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.hw-float { position: fixed; left: 14px; bottom: 14px; min-height: 50px; z-index: 30; display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px 12px 15px; border: 0; border-radius: 999px; background: var(--hw-accent); color: var(--hw-on-accent); font-size: 16px; font-weight: 800; cursor: pointer; box-shadow: var(--hw-shadow); }
.hw-live .hw-float { animation: hw-rise .5s var(--hw-ease) both; }

@media (min-width: 900px) {
  .hw-cover { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: 1fr auto; column-gap: 48px; align-items: center; padding: 48px clamp(28px, 6vw, 96px) 40px; background: linear-gradient(180deg, var(--hw-wall-b), var(--hw-wall) 78%, var(--hw-floor) 78%); text-align: left; }
  .hw-cover-head { grid-column: 1; grid-row: 1 / span 2; justify-items: start; padding: 0; background: none; }
  .hw-cover-title { font-size: clamp(72px, 8vw, 120px); }
  .hw-cover-crowd.is-wide { display: block; margin-top: 26px; }
  .hw-cover-crowd.is-narrow { display: none; }
  .hw-landing { grid-column: 2; grid-row: 1; justify-self: center; width: min(400px, calc((100svh - 200px) * 340 / 440)); border-radius: 28px; box-shadow: var(--hw-shadow), 0 0 0 1px var(--hw-line); }
  .hw-cover-foot { grid-column: 2; grid-row: 2; padding: 18px 0 0; background: none; }
  .hw-hero { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.25fr); align-items: start; gap: 28px; padding: 48px 28px 8px; }
  .hw-hero-text { position: sticky; top: 24px; padding-top: 30px; }
  .hw-section { padding: 72px 28px 8px; }
  .hw-wish-rooms { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hw-fridge-section { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); align-items: start; gap: 40px; }
  .hw-fridge-copy { position: sticky; top: 24px; }
}
@media (prefers-reduced-motion: reduce) {
  .hw-inv *, .hw-inv *::before, .hw-inv *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
  .hw-inv .hw-confetti { display: none !important; }
}
@keyframes hw-key-swing { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(7deg); } 60% { transform: rotate(-5deg); } }
@keyframes hw-hint { 0%, 100% { opacity: .25; transform: rotate(-10deg); } 50% { opacity: .95; transform: rotate(10deg); } }
@keyframes hw-word { from { transform: translateY(6px); } to { transform: none; } }
@keyframes hw-fade { from { transform: translateY(8px); } to { transform: none; } }
@keyframes hw-rise { from { transform: translateY(10px); } to { transform: none; } }
@keyframes hw-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.6); opacity: .5; } }
@keyframes hw-stick { from { transform: rotate(calc(var(--tilt) - 10deg)) translateY(-14px) scale(1.06); } to { transform: rotate(var(--tilt)); } }
`
