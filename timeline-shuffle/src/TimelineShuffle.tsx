import * as React from 'react'
import * as kunobi from 'kunobi'
import { createSfx } from './sound'
import type { Sfx } from './sound'
import { CSS } from './styles'
import { qrModules } from './qr'
import * as game from './game'
import type { Card, Placement, Player, Slot, Stage, Story } from './game'
import { BOTS, botGap, placingTime } from './bots'
import { YOU, usePracticeRoom } from '../../lib/practice-room'

/*
 * A party game for a room: the big screen shows one shared timeline of a story, every guest
 * gets a few moments on their phone and places them where they think they belong. The host locks it,
 * and the reveal turns each card's date over, one by one, then slides the misplaced ones home.
 * The game lives in a room (`timeline-shuffle-room`): only the host deals, locks and moves on; each
 * guest writes their own name (player.<id>) and their own cards' positions (place.<id>), so nobody
 * can move a card that is not theirs. Anyone can also play alone against bots, in a room kept in the
 * page: the only way to play where there is no room to share (a page framed in another site).
 */

type Words = Record<string, any>
type State = Record<string, unknown>

/* Shared state, where this build has it. Builds and previews without it show the lobby. */
interface Room {
  status: string
  state?: State
  revision?: number
  canEdit?: boolean
  actor?: { kind: string; id: string }
  participants?: { id: string; name?: string; self: boolean; role: string }[]
  apply?: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
}
const K = kunobi as Record<string, any>
const useRoom: (name: string) => Room = typeof K.useSession === 'function' ? K.useSession : () => ({ status: 'refused' })

/** A player's colour, by the order they joined: a theme token, so it follows light and dark. */
const tone = (seat: number) => `hsl(var(--chart-${(seat % 8) + 1}))`
const css = (vars: Record<string, string>) => vars as React.CSSProperties
/** Seconds between two cards turning over in the reveal. */
const FLIP_EVERY = 1.1

/** The room's stage, the lobby when there is none yet. */
export const stageOf = (state: State): Stage => (state.stage && typeof state.stage === 'object' ? (state.stage as Stage) : game.lobby())
const placementOf = (state: State) => (id: string) => state[`place.${id}`] as Placement | undefined

/** A card's date as people read it, in the reader's language: "Mar 2012". */
const when = (date: string, locale: string) => {
  const [y, m, d] = date.split('-').map(Number)
  try {
    return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, (m || 1) - 1, d || 1)))
  } catch {
    return date.slice(0, 7)
  }
}

/* ---------- Small pieces ---------- */

function Avatar({ name, seat, size = 26 }: { name: string; seat: number; size?: number }) {
  return (
    <span className="ts-avatar" style={{ ...css({ '--c': tone(seat) }), width: size, height: size, fontSize: size * 0.48 }} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)
const ARROW = 'M5 12h14M13 6l6 6-6 6'
const CHECK = 'M5 12.5l4.5 4.5L19 7.5'
const SWAP = 'M7 7h11l-3-3M17 17H6l3 3'
const DASH = 'M6 12h12'

/** The join link as a QR code, for phones in the room to scan off the big screen. */
function QrCode({ text, label }: { text: string; label: string }) {
  const modules = React.useMemo(() => qrModules(text), [text])
  if (!modules) return null
  const quiet = 4
  const size = modules.length + quiet * 2
  const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quiet} ${y + quiet}h1v1h-1z` : ''))).join('')
  return (
    <figure className="ts-qr">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} className="ts-qr-bg" />
        <path d={path} className="ts-qr-dots" />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/**
 * Slides cards from where they were to where they are now (FLIP): the reveal re-sorts the timeline and
 * every misplaced card travels to its true spot instead of jumping there.
 */
function useSlide(key: string) {
  const nodes = React.useRef(new Map<string, HTMLElement>())
  const rects = React.useRef(new Map<string, DOMRect>())
  React.useLayoutEffect(() => {
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    nodes.current.forEach((el, id) => {
      const now = el.getBoundingClientRect()
      const was = rects.current.get(id)
      if (was && !still && typeof el.animate === 'function' && (Math.abs(was.left - now.left) > 1 || Math.abs(was.top - now.top) > 1)) {
        el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], {
          duration: 1100,
          easing: 'cubic-bezier(.3,.9,.25,1)',
        })
      }
      rects.current.set(id, now)
    })
  }, [key])
  return (id: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(id, el)
    else nodes.current.delete(id)
  }
}

type Mark = 'anchor' | 'right' | 'wrong' | 'unplaced'

/** One moment on the big screen: its picture, title and caption, who placed it, and a date plaque that turns over. */
function MomentCard({ card, n, owner, open, mark, locale, w, slide, tools }: { card: Card; n: number; owner?: Player; open: boolean; mark?: Mark; locale: string; w: Words; slide?: (el: HTMLElement | null) => void; tools?: React.ReactNode }) {
  const label = mark === 'anchor' ? w.given : mark === 'right' ? w.inPlace : mark === 'wrong' ? w.moves : mark === 'unplaced' ? w.notPlaced : ''
  return (
    <li ref={slide} className={`ts-card${mark ? ` ${mark}` : ''}${open ? ' open' : ''}`} style={owner ? css({ '--c': tone(owner.seat) }) : undefined}>
      <span className="ts-n" aria-hidden="true">{n}</span>
      <span className={`ts-plaque${open ? ' turned' : ''}`}>
        <span className="ts-face front" aria-hidden={open}>?</span>
        {/* The date is only in the page once the card is turned, so no browser can show it early. */}
        <span className="ts-face back" aria-hidden={!open}>{open ? when(card.date, locale) : ''}</span>
      </span>
      {card.mark && <span className="ts-mark" aria-hidden="true">{card.mark}</span>}
      <b className="ts-card-title">{card.title}</b>
      <span className="ts-caption">{card.caption}</span>
      <span className="ts-card-foot">
        {owner ? (
          <span className="ts-owner">
            <Avatar name={owner.name} seat={owner.seat} size={20} />
            {owner.name}
          </span>
        ) : (
          <span className="ts-owner soft">{mark === 'anchor' ? w.given : ''}</span>
        )}
        {open && mark && mark !== 'anchor' && (
          <span className={`ts-verdict ${mark}`}>
            <Icon d={mark === 'right' ? CHECK : mark === 'wrong' ? SWAP : DASH} size={14} />
            {label}
          </span>
        )}
        {tools}
      </span>
    </li>
  )
}

/* ---------- The big screen ---------- */

export interface HostScreenProps {
  /** The room's state: `stage`, `player.<id>`, `place.<id>`, `link`, `banned`. */
  state: State
  story: Story
  words: Words
  /** For dates in the reader's language. */
  locale: string
  /** This window's actor id, to mark its own name. */
  me?: string
  /** Shows the host's controls (start, lock, move on, remove players, the link field). */
  host?: boolean
  /** Hold the reveal at this many cards turned over (past the last one: sorted). Animates when unset. */
  revealStep?: number
  /** What the lobby shows under the players: the join box, or how to host. */
  lobbyFoot?: React.ReactNode
  /** The host's controls, drawn by the page: a button that moves the game on. */
  next?: (label: string, disabled?: boolean) => React.ReactNode
  onKick?: (id: string) => void
  onLink?: (link: string) => void
  sfx?: Pick<Sfx, 'play'>
  /** One person against bots, in a room kept in the page: nobody joins from a phone. */
  practice?: boolean
  /** Practicing, the visitor's own hand, shown over the timeline while the cards are placed. */
  pad?: React.ReactNode
  /** Practicing, the visitor places on this screen: a card picked from the hand, and the tools for their own cards. */
  placing?: { picked?: Card; drop: (gap: number) => void; tools: (slot: Slot) => React.ReactNode }
}

/** The big screen, from the room's state alone: lobby, the timeline being built, the reveal, the credits. */
export function HostScreen({ state, story, words: w, locale, me, host = false, revealStep, lobbyFoot, next, onKick, onLink, sfx, practice, pad, placing }: HostScreenProps) {
  const stage = stageOf(state)
  const players = game.playersIn(state)
  const byId = new Map(players.map((p) => [p.id, p]))
  const cards = new Map(story.cards.map((c) => [c.id, c]))
  const link = typeof state.link === 'string' ? state.link : ''
  const [linkDraft, setLinkDraft] = React.useState('')

  // The cards in play: as dealt once the game is on; in the lobby, as the deal would hand them out now.
  const total = stage.hands
    ? Object.values(stage.hands).reduce((n, hand) => n + hand.length, 0)
    : game.dealtCount(story.cards.length, players.length, story.perGuest)
  const dealHint = !story.perGuest
    ? w.dealHint({ count: total })
    : game.shortDeal(story.cards.length, players.length, story.perGuest)
      ? w.dealShort({ count: total, each: story.perGuest })
      : w.dealEach({ count: story.perGuest })
  // A card someone deleted from the data mid-game simply drops out of the timeline.
  const slots = stage.phase === 'place' ? game.timeline(stage, placementOf(state)).filter((x) => cards.has(x.id)) : []
  const placedCount = slots.filter((s) => s.owner).length
  const result = stage.locked ? game.score(story.cards, stage) : undefined

  // The reveal: one card turns over every FLIP_EVERY seconds, then the timeline sorts itself.
  const shown = [...(stage.locked ?? []), ...(stage.unplaced ?? [])]
  const [ticks, setTicks] = React.useState(0)
  const revealKey = `${stage.game}.${stage.phase}`
  React.useEffect(() => {
    setTicks(0)
    if (stage.phase !== 'reveal' || revealStep !== undefined) return
    const id = setInterval(() => setTicks((t) => t + 1), FLIP_EVERY * 1000)
    return () => clearInterval(id)
  }, [revealKey, revealStep]) // eslint-disable-line react-hooks/exhaustive-deps
  const step = stage.phase === 'final' ? Infinity : (revealStep ?? ticks)
  const sorted = step > shown.length
  const order = sorted ? game.revealedOrder(story.cards, stage) : shown
  const slide = useSlide(`${revealKey}:${(stage.phase === 'place' ? slots.map((x) => x.id) : order).join(',')}`)

  const markOf = (id: string): Mark | undefined =>
    id === stage.anchor ? 'anchor' : stage.unplaced?.includes(id) ? 'unplaced' : result?.inPlace.has(id) ? 'right' : result ? 'wrong' : undefined

  // A sound for each card as it turns, and a fanfare when the timeline has sorted itself.
  React.useEffect(() => {
    if (stage.phase !== 'reveal' || step === 0) return
    if (sorted) return void (step === shown.length + 1 && sfx?.play('fanfare'))
    const m = markOf(shown[step - 1])
    sfx?.play(m === 'right' ? 'right' : m === 'wrong' || m === 'unplaced' ? 'move' : 'flip')
  }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  const lobbyView = () => (
    <section className="ts-lobby">
      <div className="ts-join">
        {practice ? (
          <>
            <span className="ts-kicker">{w.practiceKicker}</span>
            <b className="ts-link soft">{w.practiceNote}</b>
          </>
        ) : (
          <>
            <span className="ts-kicker">{w.joinAt}</span>
            {link ? <b className="ts-link">{link}</b> : <b className="ts-link soft">{w.shareThisPage}</b>}
            {link && <QrCode text={link} label={w.scanToJoin} />}
          </>
        )}
        {host && onLink && (
          <div className="ts-field small">
            <input value={linkDraft} placeholder={w.pasteLink} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (onLink(linkDraft.trim().slice(0, 200)), setLinkDraft(''))} aria-label={w.pasteLink} />
            <button className="ts-btn ghost" onClick={() => (onLink(linkDraft.trim().slice(0, 200)), setLinkDraft(''))}>
              {link && !linkDraft.trim() ? w.clear : w.show}
            </button>
          </div>
        )}
        <h1 className="ts-title">{story.title}</h1>
        <p className="ts-sub">{story.subtitle}</p>
        <ul className="ts-fan" aria-hidden="true">
          {story.cards.slice(0, 5).map((c, i) => (
            <li key={c.id} style={css({ '--i': String(i - 2) })}>
              <span>{c.mark}</span>
              <b>{c.title}</b>
            </li>
          ))}
        </ul>
      </div>
      <div className="ts-panel">
        <h2>
          {w.guests}
          <span className="ts-pill">{players.length}</span>
        </h2>
        <div className="ts-people">
          {players.length === 0 && <span className="ts-empty">{w.noPlayers}</span>}
          {players.map((p) => (
            <span key={p.id} className={`ts-person${p.id === me ? ' me' : ''}`} style={css({ '--c': tone(p.seat) })}>
              {p.name}
              {host && onKick && (
                <button className="ts-x" onClick={() => onKick(p.id)} aria-label={w.remove({ name: p.name })} title={w.remove({ name: p.name })}>
                  <Icon d="M6 6l12 12M18 6L6 18" size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
        <p className="ts-hint">{dealHint}</p>
        {lobbyFoot}
        {host && next && <div className="ts-go">{next(w.deal, players.length === 0)}</div>}
      </div>
    </section>
  )

  // Practicing with a card picked, every gap in the timeline is a place to put it.
  const gapAt = (gap: number) =>
    placing?.picked && (
      <li className="ts-gap-cell">
        <button className="ts-gap" onClick={() => placing.drop(gap)} aria-label={w.putHereLabel({ title: placing.picked.title })}>
          <Icon d="M12 5v14M5 12h14" size={16} /> {w.putHere}
        </button>
      </li>
    )

  const placeView = () => (
    <section className="ts-play">
      <div className="ts-heading">
        <h2>{story.heading}</h2>
        <span className="ts-count">{w.placedOf({ placed: placedCount, total })}</span>
      </div>
      <div className="ts-axis" aria-hidden="true">
        <span>{w.earlier}</span>
        <i />
        <span>{w.later}</span>
      </div>
      {pad}
      <ol className="ts-line" aria-label={story.heading}>
        {gapAt(0)}
        {slots.map((s, i) => (
          <React.Fragment key={s.id}>
            <MomentCard card={cards.get(s.id)!} n={i + 1} owner={byId.get(s.owner)} open={s.id === stage.anchor} mark={s.id === stage.anchor ? 'anchor' : undefined} locale={locale} w={w} slide={slide(s.id)} tools={placing?.tools(s)} />
            {gapAt(i + 1)}
          </React.Fragment>
        ))}
      </ol>
      <ul className="ts-hands">
        {players.map((p) => {
          const hand = stage.hands?.[p.id] ?? []
          const done = slots.filter((s) => s.owner === p.id).length
          return (
            <li key={p.id} className={hand.length && done === hand.length ? 'done' : ''} style={css({ '--c': tone(p.seat) })}>
              <Avatar name={p.name} seat={p.seat} size={22} />
              <span>{p.name}</span>
              <b>{hand.length ? `${done}/${hand.length}` : w.noCards}</b>
              {hand.length > 0 && done === hand.length && <Icon d={CHECK} size={14} />}
            </li>
          )
        })}
      </ul>
      <div className="ts-foot">
        <span className="ts-status">{placedCount === total ? w.allPlaced : practice ? w.practicePlacing : w.talkItOver}</span>
        {host && next?.(w.lockIt)}
      </div>
    </section>
  )

  const revealView = () => (
    <section className="ts-play">
      <div className="ts-heading">
        <h2>{sorted ? w.trueStory : w.theReveal}</h2>
        {result && sorted && <span className="ts-score-chip">{w.roomGot({ got: result.got, total: result.total })}</span>}
      </div>
      <div className="ts-axis" aria-hidden="true">
        <span>{w.earlier}</span>
        <i />
        <span>{w.later}</span>
      </div>
      <ol className="ts-line" aria-label={sorted ? w.trueStory : w.theReveal}>
        {order.map((id, i) => {
          const card = cards.get(id)
          if (!card) return null
          const open = sorted || shown.indexOf(id) < step
          return <MomentCard key={id} card={card} n={i + 1} owner={byId.get(stage.owners?.[id] ?? '')} open={open} mark={open ? markOf(id) : undefined} locale={locale} w={w} slide={slide(id)} />
        })}
      </ol>
      <div className="ts-foot">
        <span className="ts-status" aria-live="polite">
          {sorted && result ? w.scoreLine({ got: result.got, total: result.total }) : w.turning}
        </span>
        {host && next?.(w.seeCredits)}
      </div>
    </section>
  )

  const finalView = () => {
    if (!result) return null
    const ranks = game.ranking(players, result).filter((p) => (stage.hands?.[p.id]?.length ?? 0) > 0)
    const k = result.total ? result.got / result.total : 0
    return (
      <section className="ts-final">
        <span className="ts-kicker">{w.theRoomGot}</span>
        <h1 className="ts-big-score">
          {result.got}
          <small>/ {result.total}</small>
        </h1>
        <p className="ts-sub">{story.verdicts?.[k === 1 ? 'perfect' : k >= 0.75 ? 'great' : k >= 0.4 ? 'good' : 'low']}</p>
        <p className="ts-fair">{w.fairNote}</p>
        <ol className="ts-credits">
          {ranks.map((p, i) => {
            const c = result.credit[p.id] ?? { placed: 0, right: 0 }
            return (
              <li key={p.id} style={{ ...css({ '--c': tone(p.seat) }), animationDelay: `${i * 0.07}s` }}>
                <Avatar name={p.name} seat={p.seat} size={30} />
                <span className="ts-name">{p.name}</span>
                <span className="ts-tally">{w.credit({ right: c.right, placed: c.placed })}</span>
                <span className="ts-dots" aria-hidden="true">
                  {Array.from({ length: c.placed }, (_, j) => (
                    <i key={j} className={j < c.right ? 'on' : ''} />
                  ))}
                </span>
              </li>
            )
          })}
        </ol>
        <div className="ts-foot center">{host && next?.(w.playAgain)}</div>
      </section>
    )
  }

  return (
    <>
      {stage.phase === 'lobby' && lobbyView()}
      {stage.phase === 'place' && placeView()}
      {stage.phase === 'reveal' && revealView()}
      {stage.phase === 'final' && finalView()}
    </>
  )
}

/* ---------- The page: the room, the host's moves and the phone ---------- */

export function TimelineShuffle({ story, words: w, locale }: { story: Story; words: Words; locale: string }) {
  const shared = useRoom(game.ROOM)
  const practice = usePracticeRoom(BOTS)
  // Against bots: chosen from the lobby, or the only way to play where there is no room to share.
  const noRoom = shared.status === 'refused'
  const [chosePractice, setChosePractice] = React.useState(false)
  const practicing = noRoom || chosePractice
  const room: Room = practicing ? practice : shared
  const live = room.status === 'open'
  const st = (live && room.state ? room.state : {}) as Record<string, any>
  const me = live ? room.actor?.id : undefined
  const canAct = live && room.canEdit !== false && !!me
  const stage = stageOf(st)
  const host = !!me && st.quizmaster === me
  const players = game.playersIn(st)
  const banned: string[] = Array.isArray(st.banned) ? st.banned : []
  const removed = !!me && banned.includes(me)
  const mine = players.find((p) => p.id === me)
  const selfName = room.participants?.find((p) => p.self)?.name
  const here = room.participants ? new Set(room.participants.map((p) => p.id)) : null
  const cards = new Map(story.cards.map((c) => [c.id, c]))

  const [muted, setMuted] = React.useState(true)
  const [name, setName] = React.useState('')
  const [picked, setPicked] = React.useState('')
  const busy = React.useRef(false)
  const claimed = React.useRef('')
  const sfx = React.useMemo(() => createSfx(), [])
  React.useEffect(() => () => sfx.dispose(), [sfx])

  // Whoever may host says so, so every window knows who runs the game: the Space owner in Kunobi, or,
  // on a web link, a visitor who unlocked the `editor` role. Nobody takes it from a host still here.
  const roles: string[] | undefined = Array.isArray(st.roles) ? st.roles : undefined
  const hostHere = !!st.quizmaster && (!here || here.has(st.quizmaster))
  const mayHost = canAct && (!roles || roles.includes('editor'))
  const [claimError, setClaimError] = React.useState('')
  const claim = () => {
    if (!mayHost || !me || !room.apply) return
    setClaimError('')
    room.apply({ type: 'set', key: 'quizmaster', value: me }).then(
      (r) => setClaimError(r.status === 'applied' || r.status === 'duplicate' ? '' : r.status),
      (e) => setClaimError(String(e?.message ?? e)),
    )
  }
  React.useEffect(() => {
    const attempt = `${me}:${roles?.join(',') ?? ''}`
    if (!mayHost || hostHere || claimed.current === attempt) return
    claimed.current = attempt
    claim()
  }, [mayHost, me, hostHere, roles?.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  // Practice: the visitor hosts and plays; the bots join one after another, then place the cards dealt
  // to them, one at a time, each against the timeline as it is when they put it down.
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'lobby') return
    if (!practice.state[`player.${YOU}`]) void practice.apply({ type: 'set', key: `player.${YOU}`, value: { name: w.you, joined: Date.now() } })
    const timers = BOTS.filter((b) => !practice.state[`player.${b.id}`]).map((b, i) =>
      setTimeout(() => void practice.apply({ type: 'set', key: `player.${b.id}`, value: { name: b.name, joined: Date.now() } }), 700 * (i + 1)),
    )
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const latest = React.useRef(practice.state)
  latest.current = practice.state
  React.useEffect(() => {
    if (!practicing || stage.phase !== 'place') return
    const dates = new Map(story.cards.map((c) => [c.id, c.date]))
    const place = (bot: (typeof BOTS)[number], card: Card) => {
      const now = latest.current
      const s = stageOf(now)
      if (s.phase !== 'place' || s.game !== stage.game) return
      const slots = game.timeline(s, placementOf(now)).filter((x) => x.id !== card.id && dates.has(x.id))
      const own = now[`place.${bot.id}`] as Placement | undefined
      const at = { ...(own?.game === s.game ? own.at : {}), [card.id]: game.positionAt(slots, botGap(slots, card, dates, bot.skill), card.id) }
      void practice.apply({ type: 'set', key: `place.${bot.id}`, value: { game: s.game, at } })
    }
    const timers = BOTS.flatMap((bot) => {
      let at = 0
      return (stage.hands?.[bot.id] ?? []).flatMap((id) => {
        const card = cards.get(id)
        if (!card) return []
        at += placingTime()
        return [setTimeout(() => place(bot, card), at * 1000)]
      })
    })
    return () => timers.forEach(clearTimeout)
  }, [practicing, stage.phase, stage.game]) // eslint-disable-line react-hooks/exhaustive-deps

  const canUnlockHost = live && !!roles && !roles.includes('editor') && !hostHere && typeof K.requestRole === 'function'
  const lostHost = host && !!roles && !roles.includes('editor')

  /** The host moves the game on, only from the state it saw: two host windows never both move it. */
  const [moveError, setMoveError] = React.useState('')
  const move = (to: Stage) => {
    if (!host || busy.current || !room.apply) return
    busy.current = true
    setMoveError('')
    room
      .apply({ type: 'set', key: 'stage', value: to }, { baseRevision: room.revision })
      .then(
        (r) => r.status !== 'applied' && r.status !== 'duplicate' && setMoveError(r.status),
        (e) => setMoveError(String(e?.message ?? e)),
      )
      .finally(() => {
        busy.current = false
      })
  }
  const go = () => {
    sfx.unlock()
    if (stage.phase === 'lobby') move(game.deal(story.cards, players, stage, story.perGuest))
    else if (stage.phase === 'place') move(game.lock(stage, game.timeline(stage, (id) => st[`place.${id}`])))
    else if (stage.phase === 'reveal') move({ ...stage, phase: 'final' })
    else move(game.lobby(stage.game + 1))
  }
  const next = (label: string, disabled = false) =>
    lostHost ? (
      <>
        <span className="ts-status bad">{w.lostHost}</span>
        {typeof K.requestRole === 'function' && (
          <button className="ts-btn" onClick={() => K.requestRole('editor')}>
            {w.iAmHost}
          </button>
        )}
      </>
    ) : (
      <>
        {moveError && <span className="ts-status bad">{moveError === 'stale' ? w.stale : w.moveFailed({ reason: moveError })}</span>}
        {botsButton}
        <button className="ts-btn big" onClick={go} disabled={disabled}>
          {label} <Icon d={ARROW} size={18} />
        </button>
      </>
    )

  // In the lobby, anyone can play alone against bots instead, and come back to the room after. During a
  // game against bots, the start is one press away: back to the lobby, with a new game number.
  const toStart = () => void practice.apply({ type: 'set', key: 'stage', value: game.lobby(stage.game + 1) })
  const botsButton =
    practicing && stage.phase !== 'lobby' && stage.phase !== 'final' ? (
      <button className="ts-btn ghost" onClick={toStart}>
        {w.backToStart}
      </button>
    ) : stage.phase !== 'lobby' || (practicing && noRoom) ? null : practicing ? (
      <button className="ts-btn ghost" onClick={() => setChosePractice(false)}>
        {w.backToRoom}
      </button>
    ) : (
      <button className="ts-btn ghost" onClick={() => setChosePractice(true)}>
        {w.playBots}
      </button>
    )

  const join = () => {
    if (!canAct || !me || removed) return
    const chosen = game.clean(name || mine?.name || selfName)
    if (!chosen) return
    sfx.unlock()
    sfx.play('join')
    void room.apply?.({ type: 'set', key: `player.${me}`, value: { name: chosen, joined: st[`player.${me}`]?.joined ?? Date.now() } })
    setName('')
  }
  const kick = (id: string) => {
    if (!host || !room.apply) return
    void room.apply({ type: 'set', key: 'banned', value: [...banned.filter((b) => b !== id), id] })
    void room.apply({ type: 'delete', key: `player.${id}` })
  }
  const saveLink = (value: string) => host && void room.apply?.({ type: 'set', key: 'link', value })

  // The phone's own cards: where each sits (this game's placement only) and which are still in hand.
  const hand = (me && stage.hands?.[me]) || []
  const myPlacement = st[`place.${me}`] as Placement | undefined
  const myAt = myPlacement?.game === stage.game ? (myPlacement.at ?? {}) : {}
  const slots = stage.phase === 'place' ? game.timeline(stage, (id) => st[`place.${id}`]).filter((x) => cards.has(x.id)) : []
  const waiting = hand.filter((id) => typeof myAt[id] !== 'number')
  React.useEffect(() => setPicked(''), [stage.game, stage.phase])

  const writeMine = (at: Record<string, number>) => {
    if (!canAct || !me || stage.phase !== 'place') return
    void room.apply?.({ type: 'set', key: `place.${me}`, value: { game: stage.game, at } })
  }
  const drop = (gap: number) => {
    if (!picked || !hand.includes(picked)) return
    sfx.unlock()
    sfx.play('place')
    writeMine({ ...myAt, [picked]: game.positionAt(slots, gap, picked) })
    setPicked('')
  }
  const takeBack = (id: string) => {
    const { [id]: _gone, ...rest } = myAt
    writeMine(rest)
    setPicked('')
  }

  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
    if (muted) setTimeout(() => sfx.play('join'), 150)
  }

  const joinBox = canAct && !removed && (
    <div className="ts-field">
      <input value={name} maxLength={game.MAX_NAME} placeholder={mine?.name || selfName || w.namePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && join()} aria-label={w.yourName} />
      <button className="ts-btn" onClick={join} disabled={!(name.trim() || mine?.name || selfName)}>
        {mine ? w.rename : w.join}
      </button>
    </div>
  )

  const lobbyFoot = host ? null : (
    <div className="ts-go">
      {!mine && (removed ? <p className="ts-status">{w.removed}</p> : joinBox)}
      <p className="ts-status">{!live ? w.offline : mayHost ? w.youCanHost : hostHere ? w.waitingHost : w.noHost}</p>
      {mayHost && (
        <button className="ts-btn" onClick={claim}>
          {hostHere ? w.takeOver : w.runGame} <Icon d={ARROW} size={18} />
        </button>
      )}
      {claimError && <p className="ts-status bad">{w.claimFailed({ reason: claimError })}</p>}
      {canUnlockHost && (
        <button className="ts-btn ghost" onClick={() => K.requestRole('editor')}>
          {w.iAmHost}
        </button>
      )}
      {botsButton}
    </div>
  )

  // The cards still in hand, to pick one and then a gap for it: on the phone, or practicing on the big screen.
  const pickedCard = cards.get(picked)
  const handView = () => (
    <>
      <div className="ts-hand">
        {waiting.map((id) => {
          const c = cards.get(id)!
          return (
            <button key={id} className={`ts-hand-card${picked === id ? ' picked' : ''}`} aria-pressed={picked === id} onClick={() => setPicked(picked === id ? '' : id)}>
              <span aria-hidden="true">{c.mark}</span>
              <b>{c.title}</b>
              <small>{c.caption}</small>
            </button>
          )
        })}
      </div>
      <p className="ts-phone-note">{pickedCard ? w.nowPickSpot({ title: pickedCard.title }) : waiting.length ? w.pickACard : w.canStillMove}</p>
    </>
  )
  const ownTools = (s: Slot) =>
    s.owner === me && (
      <span className="ts-row-tools">
        <button className="ts-btn ghost small" aria-pressed={picked === s.id} onClick={() => setPicked(picked === s.id ? '' : s.id)}>
          {w.move}
        </button>
        <button className="ts-btn ghost small" onClick={() => takeBack(s.id)}>
          {w.takeBack}
        </button>
      </span>
    )
  // Practicing, the visitor is the big screen and a guest at once: their hand sits over the timeline.
  const placingHere = practicing && host && stage.phase === 'place' && hand.length > 0
  const pad = placingHere && (
    <div className="ts-pad">
      <h2>{waiting.length ? w.yourCards : w.allYours}</h2>
      {handView()}
    </div>
  )

  /* The phone: a guest who joined plays here; the host's window stays the big screen. */
  const phoneView = () => {
    if (!mine) return null
    if (stage.phase === 'lobby')
      return (
        <section className="ts-phone-card">
          <Avatar name={mine.name} seat={mine.seat} size={64} />
          <h1>{w.youreIn}</h1>
          <p>{w.seeYourName}</p>
          {joinBox}
        </section>
      )
    if (stage.phase === 'place') {
      const gap = (i: number) =>
        pickedCard && (
          <li className="ts-gap-row">
            <button className="ts-gap" onClick={() => drop(i)} aria-label={w.putHereLabel({ title: pickedCard.title })}>
              <Icon d="M12 5v14M5 12h14" size={16} /> {w.putHere}
            </button>
          </li>
        )
      return (
        <section className="ts-phone">
          {hand.length === 0 ? (
            <p className="ts-phone-note">{w.lateJoin}</p>
          ) : (
            <>
              <h2>{waiting.length ? w.yourCards : w.allYours}</h2>
              {handView()}
            </>
          )}
          <h2>
            {w.theTimeline} <small>{w.earliestTop}</small>
          </h2>
          <ol className="ts-list">
            {gap(0)}
            {slots.map((s, i) => {
              const c = cards.get(s.id)!
              const owner = players.find((p) => p.id === s.owner)
              const isMine = s.owner === me
              return (
                <React.Fragment key={s.id}>
                  <li className={`ts-row${isMine ? ' mine' : ''}${picked === s.id ? ' picked' : ''}`} style={owner ? css({ '--c': tone(owner.seat) }) : undefined}>
                    <span className="ts-row-mark" aria-hidden="true">{c.mark}</span>
                    <span className="ts-row-text">
                      <b>{c.title}</b>
                      <small>{s.id === stage.anchor ? `${w.given} · ${when(c.date, locale)}` : isMine ? w.yours : owner?.name}</small>
                    </span>
                    {ownTools(s)}
                  </li>
                  {gap(i + 1)}
                </React.Fragment>
              )
            })}
          </ol>
        </section>
      )
    }
    if (stage.phase === 'reveal')
      return (
        <section className="ts-phone-card">
          <h1>{w.eyesUp}</h1>
          <p>{w.eyesUpBody}</p>
        </section>
      )
    const result = game.score(story.cards, stage)
    const c = result.credit[mine.id] ?? { placed: 0, right: 0 }
    const placed = (stage.locked ?? []).filter((id) => stage.owners?.[id] === mine.id && cards.has(id))
    return (
      <section className="ts-phone-card">
        <Avatar name={mine.name} seat={mine.seat} size={56} />
        <h1>{hand.length ? w.credit({ right: c.right, placed: c.placed }) : w.thanks}</h1>
        <p>{w.roomGot({ got: result.got, total: result.total })}</p>
        <ul className="ts-mine">
          {placed.map((id) => {
            const card = cards.get(id)!
            const ok = result.inPlace.has(id)
            return (
              <li key={id} className={ok ? 'right' : 'wrong'}>
                <Icon d={ok ? CHECK : SWAP} size={16} />
                <span>{card.title}</span>
                <b>{when(card.date, locale)}</b>
                <span className="sr">{ok ? w.inPlace : w.moves}</span>
              </li>
            )
          })}
        </ul>
      </section>
    )
  }

  const phone = !!mine && !host
  return (
    <div className="ts-root">
      <style>{CSS}</style>
      <div className="ts-wrap">
        <div className={`ts-stage${phone ? ' phone' : ''}`}>
          <header className="ts-top">
            <span className="ts-chip brand">{story.title}</span>
            <div className="ts-top-right">
              {mine && (
                <span className="ts-chip">
                  <Avatar name={mine.name} seat={mine.seat} size={20} />
                  <span>{mine.name}</span>
                </span>
              )}
              <button className={`ts-icon${muted ? '' : ' on'}`} onClick={toggleSound} aria-pressed={!muted} title={muted ? w.unmute : w.mute}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
                  {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
                </svg>
                <span className="ts-label">{muted ? w.unmute : w.mute}</span>
              </button>
            </div>
          </header>
          {removed && !host ? (
            <section className="ts-phone-card">
              <h1>{w.removed}</h1>
            </section>
          ) : phone ? (
            phoneView()
          ) : (
            <HostScreen
              state={st}
              story={story}
              words={w}
              locale={locale}
              me={me}
              host={host}
              lobbyFoot={lobbyFoot}
              next={next}
              onKick={practicing ? undefined : kick}
              onLink={practicing ? undefined : saveLink}
              sfx={sfx}
              practice={practicing}
              pad={pad}
              placing={placingHere ? { picked: pickedCard, drop, tools: ownTools } : undefined}
            />
          )}
          {!phone && !host && stage.phase !== 'lobby' && canAct && !removed && !mine && (
            <div className="ts-foot">
              <span className="ts-status">{w.joinToHelp}</span>
              {joinBox}
            </div>
          )}
        </div>
        <p className="ts-note">
          <b>{w.howTitle}</b> {w.howBody}
        </p>
      </div>
    </div>
  )
}
