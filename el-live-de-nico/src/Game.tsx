import * as React from 'react'
import * as kunobi from 'kunobi'
import { usePracticeRoom } from '../../lib/practice-room'
import * as c from './classroom.ts'
import { checkLock } from './custom.ts'
import { opensDoor, type LockId } from './math.ts'
import { UNSEEN, lastWriteAt, observeStage, presentOf, roomIsFull, roundLocks, roundRules, sameAnswer, teamHolders, teamTimeLeft, triedAnswers, triesOn } from './round.ts'
import { usePalette } from './palette'
import { createSfx } from './sound'
import { START } from './Studio'
import { CSS } from './styles'
import { PLAY_CSS } from './styles-play'
import { ORG_CSS } from './styles-org'
import { Lobby } from './Lobby'
import { Play } from './Play'
import type { TryResult } from './LockPanel'
import { End } from './End'
import { Organizer } from './Organizer'
import { SimClass } from './SimClass'
import { useFresh } from './useVisible'
import { useMyValue, type MyValue } from './useMyValue'
import { usePracticeBots } from './usePracticeBots'
import type { LiveData, TeamView, Words } from './types'

/*
 * "El live de Nico" for a whole class in one room, `el-live-de-nico-room`. Each student writes one value,
 * `p.<id>` (name, character, team picked, spot, emote and the log of tries), only on events: joining,
 * picking, walking (one op per tap), an emote, an answer. A right answer also writes its `once` key
 * `solved.<n>.<team>.<lock>.<me>`, a hint `hint.<n>.<team>.<k>`, the door `done.<n>.<team>.<me>`. Only the
 * organizer writes `stage`, `config`, `moves` and `grant`; this file picks the organizer's view or the
 * student's. Where there is no room (`useSession` refused), a student plays in a room kept in the page with
 * bot teammates, whose parts show as notes; a teacher with no class yet can try a simulated one (SimClass.tsx).
 *
 * Times written to the room use the room clock: this device's clock corrected by what the stage changes tell
 * of the organizer's (see `nextClock` in round.ts).
 */

export const ROOM = 'el-live-de-nico-room'
const BOTS = 3
// Every visitor of a web link may share one rate limit: reactions are spaced so a class stays within it.
const EMOTE_GAP_MS = 1500

export interface Session {
  status: string
  state?: Record<string, unknown>
  revision?: number
  canEdit?: boolean
  actor?: { kind: string; id: string }
  participants?: { id: string; name?: string; self: boolean; role: string }[]
  roles?: string[]
  reconnecting?: boolean
  apply?: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
  /** Why it was refused (`SessionRefusal`). */
  refusal?: { status: string; budget?: string }
}
const K = kunobi as Record<string, any>
const useSession: (name: string) => Session = typeof K.useSession === 'function' ? K.useSession : () => ({ status: 'refused' })

/** A write that may not have reached the room: answers the lock, or the door, while its key is on the way. */
const SAVED = new Set(['applied', 'duplicate'])

/** Re-renders the page on a clock: fast during the countdown, every second otherwise. */
function useTick(fast: boolean) {
  const [, setTick] = React.useState(0)
  React.useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), fast ? 250 : 1000)
    return () => clearInterval(t)
  }, [fast])
}

/**
 * `doorWords`: the door word in every language the page ships, so a team whose screens are in different
 * languages opens the door with any of them (each screen still shows the letters of its own language).
 */
export function Game({ data, w, locale, doorWords = [] }: { data: LiveData; w: Words; locale: string; doorWords?: readonly string[] }) {
  const p = usePalette()
  const shared = useSession(ROOM)
  const botNames = data.bots.slice(0, BOTS).join('|')
  const bots = React.useMemo(() => data.bots.slice(0, BOTS).map((name, i) => ({ id: `bot-${i + 1}`, name })), [botNames]) // eslint-disable-line react-hooks/exhaustive-deps
  const practice = usePracticeRoom(bots)
  // A room with no place left (`over_budget` on participants) is not practice: the student would think they play
  // with the class. Every other refusal (no shared state here) is.
  const full = shared.status === 'refused' && roomIsFull(shared.refusal)
  const practicing = shared.status === 'refused' && !full
  // The teacher trying a simulated class (SimClass.tsx): the real room stays as it is meanwhile.
  const [simulating, setSimulating] = React.useState(false)
  const room: Session = practicing ? practice : shared
  const isOpen = room.status === 'open'
  const st = (isOpen && room.state ? room.state : {}) as Record<string, unknown>
  const me = isOpen ? room.actor?.id : undefined
  const canAct = isOpen && room.canEdit !== false && !!me
  // As in live-quiz: in Kunobi a person (no link roles) runs the class; on a web link, whoever unlocked `editor`.
  const mayHost = !practicing && canAct && (room.roles ? room.roles.includes('editor') : room.actor?.kind !== 'visitor')

  /* ---------- Room clock ---------- */

  const stage = isOpen ? c.stageIn(st) : null
  const seen = React.useRef(UNSEEN)
  const fresh = useFresh()
  // While reconnecting (or not open) the stage is forgotten: what is found when back was not seen happen.
  seen.current = observeStage(seen.current, stage, isOpen && !practicing && !room.reconnecting, Date.now(), fresh(), lastWriteAt(stage, c.leadIn(st)))
  const roomNow = () => Date.now() + seen.current.clock.offset
  useTick(!!stage && stage.phase === 'play' && roomNow() < stage.startedAt)
  const now = roomNow()

  /* ---------- What the room holds ---------- */

  const config = c.configIn(st)
  const moves = c.movesIn(st)
  const present = room.participants ? room.participants.map((x) => x.id) : null
  /* ---------- My one value, p.<me>: the room's, with what this window is writing on top ---------- */

  const roomMine = st[c.playerKey(me ?? '')] as MyValue | undefined
  const { myValue, writeMe, saving } = useMyValue(room, me, canAct, roomMine)
  // The organizer is never a player: a window that turns organizer (a student who unlocked the role) takes its value out.
  const dropped = React.useRef(false)
  React.useEffect(() => {
    if (!mayHost || !roomMine || !me || !room.apply || dropped.current) return
    dropped.current = true
    void room.apply({ type: 'delete', key: c.playerKey(me) })
  }, [mayHost, !!roomMine, me]) // eslint-disable-line react-hooks/exhaustive-deps
  const mergedMine = me && roomMine ? myValue() : undefined
  const withMine = (list: c.Player[]) => (mergedMine ? list.map((x) => (x.id === me ? { ...x, ...mergedMine, id: x.id } : x)) : list)
  const players = withMine(c.playersIn(st, present))
  const everyone = withMine(c.playersIn(st))
  const mine = everyone.find((x) => x.id === me)
  const teamIds = data.teams.map((t) => t.id)
  // A round is played with the level and minutes it started with, even if the teacher changes them meanwhile.
  const played = c.playedWith(stage, config)
  const level = played.level ?? data.level
  const { limit, maxHints, penalty } = roundRules(data, played)
  const inRound = !!stage && stage.phase !== 'lobby'
  const myTeam = me ? c.teamOf(me, stage, moves, everyone) : null

  const locksKey = inRound && stage ? `${stage.n}:${stage.seed}:${Object.keys(stage.teams).sort().join(',')}:${level}` : ''
  const allLocks = React.useMemo(() => {
    if (!stage || !locksKey) return null
    try {
      return roundLocks(stage, teamIds, level, data.doorWord, data.locks)
    } catch (error) {
      console.warn('el-live-de-nico: the locks cannot be made from data/live.json', error)
      return null
    }
  }, [locksKey, data.doorWord]) // eslint-disable-line react-hooks/exhaustive-deps

  // Recomputed when the room's state changes (each op gives a new state object).
  const valid = React.useMemo(() => {
    if (!stage || !inRound) return null
    return { solved: c.validSolved(st, stage, everyone), hints: c.validHints(st, stage, everyone, maxHints), done: c.validDone(st, stage, everyone) }
  }, [st, maxHints]) // eslint-disable-line react-hooks/exhaustive-deps

  const teamData = data.teams.find((t) => t.id === myTeam)
  let view: TeamView | null = null
  if (stage && inRound && valid && allLocks && myTeam && teamData && allLocks[myTeam]) {
    const here = presentOf(stage, myTeam, present)
    const holders = teamHolders(stage, myTeam, allLocks[myTeam], here)
    const roster = (stage.teams[myTeam] ?? []).map((id) => everyone.find((x) => x.id === id)).filter((x): x is c.Player => !!x)
    const hints = valid.hints[myTeam] ?? []
    view = {
      n: stage.n,
      team: teamData,
      roster,
      present: here,
      locks: allLocks[myTeam],
      holders,
      mine: me ? c.partsSeenBy(holders, here, me, stage.seats[myTeam] ?? []) : [],
      solved: valid.solved[myTeam] ?? {},
      hints,
      hintsLeft: Math.max(0, maxHints + (c.grantIn(st)[myTeam] ?? 0) - hints.length),
      done: valid.done[myTeam] ?? null,
      left: teamTimeLeft(stage, myTeam, everyone, now, limit, penalty),
      elapsed: c.elapsedPlay(stage, now),
      misses: c.missesOf(myTeam, everyone, stage),
    }
  }

  /* ---------- Sound ---------- */

  const sfx = React.useMemo(() => createSfx(), [])
  React.useEffect(() => () => sfx.dispose(), [sfx])
  const [muted, setMuted] = React.useState(true)
  const toggleSound = () => {
    sfx.unlock()
    sfx.setMuted(!muted)
    setMuted(!muted)
  }

  // A spot counts in the round it was walked to: a new round starts everyone in the middle with no write.
  const mySpot = (mine && stage && myValue().round === stage.n ? myValue().spot : undefined) || START

  const join = (name: string, ch: number, team: string | null) => {
    const clean = c.cleanName(name)
    if (!clean) return
    sfx.unlock()
    sfx.play('pop')
    const v = myValue()
    writeMe({ name: clean, ch, team, spot: v.spot || START, tries: v.tries ?? [], joined: v.joined || roomNow() })
  }

  /* ---------- Playing ---------- */

  const counting = !!stage && stage.phase === 'play' && now < stage.startedAt
  const canPlay = !!view && !!stage && canAct && !!mine && stage.phase === 'play' && !counting && view.left > 0 && !view.done

  const onSpot = (spot: string) => {
    sfx.unlock()
    if (!mine || !stage || spot === mySpot) return
    sfx.play('pop')
    writeMe({ spot, round: stage.n }, true)
  }

  /** Logs one try in p.<me>, the value `addAttempt` makes; answers when and how many tries on that lock. */
  const attempt = (lock: LockId | 'puerta', text: string, ok: boolean) => {
    const base = myValue()
    const player: c.Player = {
      id: me!,
      name: base.name ?? '',
      ch: base.ch ?? 0,
      team: base.team ?? null,
      spot: base.spot ?? START,
      tries: base.tries ?? [],
      joined: base.joined ?? 0,
      ...(base.miss ? { miss: base.miss } : {}),
      ...(base.emote ? { emote: base.emote } : {}),
    }
    const at = roomNow()
    writeMe(c.addAttempt(player, { n: stage!.n, lock, answer: text, ok, at }))
    return { at, tries: triesOn(player, stage!.n, lock) + 1 }
  }

  const repeated = (lock: LockId | 'puerta', text: string) =>
    !!view && !!stage && triedAnswers(everyone, stage.teams[view.team.id] ?? [], stage.n, lock).has(sameAnswer(text.trim()))

  const stRef = React.useRef(st)
  stRef.current = st
  // A right answer on its way to the room: its key, and the try it logged (a retry logs no second one).
  const pending = React.useRef(new Set<string>())
  const logged = React.useRef(new Map<string, { at: number; tries: number }>())

  /** Writes the once key of a right answer; 'unsaved' when the room did not take it (try again). */
  const save = async (key: string, value: (at: number, tries: number) => unknown, lock: LockId | 'puerta', text: string): Promise<TryResult> => {
    if (pending.current.has(key)) return null
    pending.current.add(key)
    try {
      let rec = logged.current.get(key)
      if (!rec) {
        rec = attempt(lock, text, true)
        logged.current.set(key, rec)
      }
      const res = await room.apply!({ type: 'set', key, value: value(rec.at, rec.tries) }).catch(() => null)
      const got = stRef.current[key] as { by?: string } | undefined
      return (res && SAVED.has(res.status)) || got?.by === me ? 'ok' : 'unsaved'
    } finally {
      pending.current.delete(key)
    }
  }

  const onTry = async (lock: LockId, text: string): Promise<TryResult> => {
    if (!canPlay || !view || !stage || !room.apply || view.solved[lock]) return null
    const gen = view.locks.find((l) => l.lock === lock)
    if (!gen || !text.trim()) return null
    const key = c.solvedKey(stage.n, view.team.id, lock, me!)
    if (pending.current.has(key)) return null
    const ok = checkLock(gen, text)
    if (!ok && repeated(lock, text)) return 'repeat'
    if (!ok) {
      attempt(lock, text, false)
      sfx.play('bad')
      return 'wrong'
    }
    const s = stage
    const result = await save(key, (at, tries) => ({ by: me, at, tries, sec: c.elapsedPlay(s, at) }), lock, text)
    if (result === 'ok') sfx.play('ok')
    return result
  }

  const onDoor = async (text: string): Promise<TryResult> => {
    if (!canPlay || !view || !stage || !room.apply || !text.trim()) return null
    // Only with every lock open: before that the door takes no word and nothing is logged.
    if (!view.locks.every((l) => view!.solved[l.lock])) return null
    const key = c.doneKey(stage.n, view.team.id, me!)
    if (pending.current.has(key)) return null
    const ok = opensDoor([data.doorWord, ...doorWords], text)
    if (!ok && repeated('puerta', text)) return 'repeat'
    if (!ok) {
      attempt('puerta', text, false)
      sfx.play('bad')
      return 'wrong'
    }
    const s = stage
    const result = await save(key, (at) => ({ by: me, at, sec: c.elapsedPlay(s, at) }), 'puerta', text)
    if (result === 'ok') sfx.play('win')
    return result
  }

  // True once the hint is in the room. A teammate asking one at the same moment takes the same key (`once`):
  // the refused one tries the next key, once; false when that fails too, and the HUD says so.
  const onHint = async (lock: LockId | 'puerta'): Promise<boolean> => {
    const apply = room.apply
    if (!canPlay || !view || !stage || !apply || view.hints.some((h) => h.lock === lock)) return false
    const team = view.team.id
    const send = (key: string) => apply({ type: 'set', key, value: { by: me, at: roomNow(), lock } }).then((r) => r.status, () => 'unavailable')
    const key = c.nextHintKey(st, stage, team, everyone, maxHints)
    if (!key) return false
    sfx.play('hint')
    let status = await send(key)
    if (status === 'rejected' || status === 'denied') {
      const again = c.nextHintKey(st, stage, team, everyone, maxHints, [key])
      if (again) status = await send(again)
    }
    return SAVED.has(status)
  }

  const lastEmote = React.useRef(0)
  const onEmote = (e: string) => {
    sfx.unlock()
    if (!mine || Date.now() - lastEmote.current < EMOTE_GAP_MS) return
    lastEmote.current = Date.now()
    writeMe({ emote: { e, at: roomNow() } })
  }

  // Sounds for the room's moments.
  const count = counting && stage ? Math.max(1, Math.ceil((stage.startedAt - now) / 1000)) : 0
  React.useEffect(() => {
    if (count) sfx.play('tick')
  }, [count, sfx])
  const wasCounting = React.useRef(false)
  React.useEffect(() => {
    if (wasCounting.current && !counting) sfx.play('go')
    wasCounting.current = counting
  }, [counting, sfx])

  /* ---------- Practice: bot teammates where there is no room ---------- */

  const startPractice = usePracticeBots({
    practicing, practice, bots, data, st, me, mine, mySpot, level, minutes: limit / 60, roomNow, writeMe,
    onStart: () => sfx.unlock(),
  })

  /* ---------- The view ---------- */

  const common = { data, w, p, locale }
  let body: React.ReactNode
  const notMe = (list: c.Player[]) => list.filter((x) => x.id !== me)
  if (mayHost && simulating) {
    body = <SimClass {...common} students={notMe(players).length} onExit={() => setSimulating(false)} />
  } else if (mayHost) {
    body = <Organizer {...common} onSimulate={() => setSimulating(true)} room={room} st={st} stage={stage} players={notMe(players)} everyone={notMe(everyone)} moves={moves} present={present} me={me} roomNow={roomNow} now={now} limit={limit} penalty={penalty} maxHints={maxHints} />
  } else if (view && stage && valid && allLocks && (stage.phase === 'end' || view.done || view.left <= 0)) {
    body = <End {...common} view={view} me={me!} stage={stage} limit={limit} done={valid.done} solved={valid.solved} muted={muted} onSound={toggleSound} onEmote={onEmote} onAgain={practicing ? startPractice : undefined} practicing={practicing} />
  } else if (view && stage) {
    body = (
      <Play
        {...common}
        view={view}
        stage={stage}
        me={me!}
        mySpot={mySpot}
        limit={limit}
        level={level}
        penalty={penalty}
        count={count}
        canPlay={canPlay}
        botIds={practicing ? bots.map((b) => b.id) : []}
        practicing={practicing}
        muted={muted}
        onSound={toggleSound}
        onSpot={onSpot}
        onTry={onTry}
        onDoor={onDoor}
        onHint={onHint}
        onEmote={onEmote}
      />
    )
  } else {
    body = (
      <Lobby
        {...common}
        status={room.status}
        reconnecting={!!room.reconnecting}
        canAct={canAct}
        mine={mine}
        selfName={room.participants?.find((x) => x.self)?.name}
        players={players}
        stage={stage}
        config={config}
        moves={moves}
        myTeam={myTeam}
        practicing={practicing}
        full={full}
        onJoin={join}
        onPick={(patch) => writeMe(patch, true)}
        saving={saving}
        onPractice={startPractice}
        onTeacher={!practicing && room.actor?.kind === 'visitor' && typeof K.requestRole === 'function' ? () => void Promise.resolve(K.requestRole('editor')).catch(() => {}) : undefined}
      />
    )
  }

  return (
    <div className="nl-root">
      <style>{CSS + PLAY_CSS + ORG_CSS}</style>
      {body}
    </div>
  )
}
