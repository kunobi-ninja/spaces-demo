import * as React from 'react'
import type { Player, Stage } from './classroom.ts'
import { LOCKS, type Level, type LockId } from './math.ts'
import { Studio, SPOTS, SPOT_LOCK, START, type StudioPlayer } from './Studio'
import { Hud, LOCK_SPOT } from './Hud'
import { LockPanel, type TryResult } from './LockPanel'
import { Door } from './Door'
import { StreamChat } from './StreamChat'
import { Portrait } from './Character'
import { Icon } from './Icons'
import { SimBar } from './Bits'
import type { Palette } from './palette'
import type { LiveData, TeamView, Words } from './types'

/*
 * A team playing: the team's bar on top, the studio with only this team's characters (tap an object to walk
 * there and open its lock), the open lock beside it, and the reactions. On a phone the studio is a strip
 * across the top and the lock is the main surface. The countdown and the teacher's pause cover it all.
 */

/** Quick reactions: an emoji (`e<k>`) or one of the data's phrases (`s<k>`), shown over the character. */
export const EMOTES = ['😂', '😮', '🔥', '👏', '🤔', '😱']
const BUBBLE_MS = 3500

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  view: TeamView
  stage: Stage
  me: string
  mySpot: string
  limit: number
  penalty: number
  level: Level
  /** The 3-2-1 before the round, 0 when it is over. */
  count: number
  canPlay: boolean
  botIds: string[]
  /** Practice with bot teammates: the strip says so. */
  practicing?: boolean
  muted: boolean
  onSound: () => void
  onSpot: (spot: string) => void
  onTry: (lock: LockId, text: string) => Promise<TryResult>
  onDoor: (text: string) => Promise<TryResult>
  onHint: (lock: LockId | 'puerta') => Promise<boolean>
  onEmote: (e: string) => void
}

/** What an emote code says, or null for an unknown one. */
export function emoteOf(code: string | undefined, phrases: readonly string[]): { text: string; emoji: boolean } | null {
  if (!code) return null
  const k = Number(code.slice(1))
  if (code[0] === 'e' && EMOTES[k]) return { text: EMOTES[k], emoji: true }
  if (code[0] === 's' && phrases[k]) return { text: phrases[k], emoji: false }
  return null
}

/**
 * The bubbles to show: an emote shows for a few seconds from when this window first saw it, so a late
 * screen does not replay old ones.
 */
export function useBubbles(players: readonly Player[], phrases: readonly string[]) {
  const firstSeen = React.useRef(new Map<string, number>())
  return (pl: Player): StudioPlayer['bubble'] => {
    if (!pl.emote) return undefined
    const key = `${pl.id}:${pl.emote.at}`
    let t = firstSeen.current.get(key)
    if (t === undefined) {
      t = Date.now()
      firstSeen.current.set(key, t)
    }
    const said = emoteOf(pl.emote.e, phrases)
    return said && Date.now() - t < BUBBLE_MS ? { ...said, key } : undefined
  }
}

/** The studio's characters: each at their spot, side by side with whoever stands there too. */
export function placePlayers(list: readonly Player[], me: string, youWord: string, spotOf: (pl: Player) => string, bubble: (pl: Player) => StudioPlayer['bubble']): StudioPlayer[] {
  const bySpot = new Map<string, string[]>()
  for (const pl of list) bySpot.set(spotOf(pl), [...(bySpot.get(spotOf(pl)) ?? []), pl.id])
  return list.map((pl) => {
    const s = spotOf(pl)
    const group = bySpot.get(s)!
    return { id: pl.id, name: pl.id === me ? youWord : pl.name, ch: pl.ch, spot: s, slot: group.indexOf(pl.id), of: group.length, me: pl.id === me, bubble: bubble(pl), hop: s }
  })
}

export function Talk({ data, w, onEmote }: { data: LiveData; w: Words; onEmote: (e: string) => void }) {
  return (
    <div className="nl-talk" role="group" aria-label={w.talk}>
      <div className="nl-emotes">
        {EMOTES.map((e, k) => (
          <button key={k} onClick={() => onEmote(`e${k}`)} aria-label={w.emote({ emoji: e })}>
            {e}
          </button>
        ))}
      </div>
      <div className="nl-phrases">
        {data.phrases.map((ph, k) => (
          <button key={k} onClick={() => onEmote(`s${k}`)}>
            {ph}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Play(props: Props) {
  const { data, w, p, locale, view, stage, me, mySpot, limit, penalty, level, count, canPlay, botIds } = props
  const paused = stage.phase === 'paused'
  const lockAt: LockId | 'puerta' | null = mySpot === 'puerta' ? 'puerta' : (SPOT_LOCK[mySpot] ?? null)
  const num = React.useMemo(() => {
    const f = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
    return (n: number) => f.format(n)
  }, [locale])
  const listFormat = React.useMemo(() => {
    const f = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(locale, { type: 'conjunction' }) : null
    return (names: string[]) => (f ? f.format(names) : names.join(', '))
  }, [locale])
  const nameOf = (id: string) => (id === me ? w.you : (view.roster.find((pl) => pl.id === id)?.name ?? w.someone))

  const bubble = useBubbles(view.roster, data.phrases)
  const here = view.roster.filter((pl) => view.present.includes(pl.id) || pl.id === me)
  // A spot counts in the round it was walked to (see Game.tsx), so a new round starts in the middle.
  const spotOf = (pl: Player) => {
    const s = pl.id === me ? mySpot : (pl as Player & { round?: number }).round === view.n ? pl.spot : START
    return s && SPOTS[s] ? s : START
  }
  const studioPlayers = placePlayers(here, me, w.you, spotOf, bubble)
  const names: Record<string, string> = { scene: w.scene }
  for (const [id, spot] of Object.entries(data.spots)) names[id] = spot.name
  const solvedSpots = new Set(LOCKS.filter((l) => view.solved[l]).map((l) => LOCK_SPOT[l]))
  const openSpots = new Set(LOCKS.filter((l) => !view.solved[l]).map((l) => LOCK_SPOT[l]))
  if (solvedSpots.size === LOCKS.length) openSpots.add('puerta')

  const lock = lockAt && lockAt !== 'puerta' ? view.locks.find((l) => l.lock === lockAt) : undefined
  const myLocks = view.locks.filter((l) => l.parts.some((part) => view.mine.includes(`${part.lock}.${part.part}`)))

  let panel: React.ReactNode
  if (lockAt === 'puerta') {
    panel = <Door data={data} w={w} view={view} me={me} canPlay={canPlay} penalty={penalty} nameOf={nameOf} onDoor={props.onDoor} onBack={() => props.onSpot(START)} />
  } else if (lock) {
    panel = (
      <LockPanel
        key={`${view.n}:${lock.lock}`}
        data={data}
        w={w}
        view={view}
        lock={lock}
        level={level}
        me={me}
        canPlay={canPlay}
        penalty={penalty}
        num={num}
        nameOf={nameOf}
        botIds={botIds}
        listFormat={listFormat}
        onTry={(text) => props.onTry(lock.lock, text)}
        onBack={() => props.onSpot(START)}
      />
    )
  } else {
    panel = (
      <section className="nl-card nl-overview">
        <h2>{w.overviewTitle}</h2>
        <p className="nl-help">{w.overviewTip}</p>
        <h3>{w.myDataTitle}</h3>
        {myLocks.length ? (
          <ul className="nl-goto">
            {myLocks.map((l) => (
              <li key={l.lock}>
                <button onClick={() => props.onSpot(LOCK_SPOT[l.lock])}>
                  <Icon name={view.solved[l.lock] ? 'check' : 'lock'} size={16} />
                  <b>{data.spots[LOCK_SPOT[l.lock]]?.name}</b>
                  <small>{data.locks[l.lock].topic}</small>
                  <span className="nl-go">{w.goThere}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="nl-empty">{w.noDataYet}</p>
        )}
        <h3>{w.teamTitle}</h3>
        <ul className="nl-crewlist">
          {view.roster.map((pl) => {
            const away = !view.present.includes(pl.id) && pl.id !== me
            return (
              <li key={pl.id} className={away ? 'away' : ''}>
                <Portrait kind={pl.ch} p={p} size={26} />
                <b>{pl.id === me ? w.you : pl.name}</b>
                <small>{away ? w.away : (data.spots[spotOf(pl)]?.name ?? '')}</small>
                {botIds.includes(pl.id) && <small className="nl-tag">{w.bot}</small>}
              </li>
            )
          })}
        </ul>
        {view.hints.length > 0 && (
          <>
            <h3>{w.hintsTitle}</h3>
            <ul className="nl-hintlist">
              {view.hints.map((h) => (
                <li key={h.k}>
                  <Icon name="bulb" size={16} />
                  <span>
                    <b>{data.spots[h.lock === 'puerta' ? 'puerta' : LOCK_SPOT[h.lock]]?.name}:</b> {h.lock === 'puerta' ? data.doorHint : data.locks[h.lock]?.hint}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    )
  }

  const moments = { solved: solvedSpots.size, misses: view.misses, hints: view.hints.length, low: view.left < 60, live: !!view.done }
  return (
    <div className="nl-wrap nl-playing">
      {props.practicing && <SimBar className="practice" text={w.practiceBanner} />}
      <Hud data={data} w={w} p={p} locale={locale} view={view} limit={limit} penalty={penalty} paused={paused} lockAt={lockAt} canPlay={canPlay} onHint={props.onHint} muted={props.muted} onSound={props.onSound} />
      <div className="nl-board">
        <div className="nl-stagecol">
          <div className="nl-stagebox">
            <Studio p={p} players={studioPlayers} pings={[]} mySpot={mySpot} open={openSpots} solved={solvedSpots} live={!!view.done} sign={data.sign} names={names} onSpot={props.onSpot} pingMode={false} />
            <StreamChat data={data} w={w} p={p} moments={moments} running={!paused && !count} />
          </div>
          <Talk data={data} w={w} onEmote={props.onEmote} />
        </div>
        <div className="nl-panelcol">{panel}</div>
      </div>
      {count > 0 && (
        <div className="nl-overlay" role="alert">
          <b className="nl-count" key={count}>
            {count}
          </b>
          <p>{w.getReady}</p>
        </div>
      )}
      {paused && (
        <div className="nl-overlay" role="alert">
          <span className="nl-pausemark" aria-hidden>
            <Icon name="pause" size={64} />
          </span>
          <b className="nl-paused">{w.pausedTitle}</b>
          <p>{w.pausedBody}</p>
        </div>
      )}
    </div>
  )
}
