import type { Done, Hint, Player, Solve } from './classroom.ts'
import type { PlayLock } from './custom.ts'
import type { Level, LockId } from './math.ts'
import type { TeamColor } from './palette'

/**
 * The texts of one lock in data/live.json. The numbers come from `src/math.ts` as `facts`, one set per part;
 * a text names a fact as `{{fact}}` (see the generators' doc comments for the names, and `fillPart`).
 */
export interface LockText {
  /** The topic of the curriculum, for the teacher's report and the end screen. */
  topic: string
  /** One text per part, in the generator's part order: part `i` shows `parts[i]`. */
  parts: string[]
  /**
   * The words for facts that hold a code rather than a number (`ask`, `repeat`, `order`, wifi `symbols`):
   * fact → code → text. A text here can name the other facts of its part too (`{{codes}}`).
   */
  values?: Record<string, Record<string, string>>
  /** Shown to the whole team at the lock: what to find. */
  question: string
  /** How to write the answer. */
  unit: string
  /** The team's hint for this lock: a question that leads to the concept, never the answer. */
  hint: string
  /** Labels a panel draws itself (the monitor graph's axes: `day`, `subs`). */
  labels?: Record<string, string>
  /** What changes with the difficulty level (only what differs). */
  byLevel?: Partial<Record<Level, { question?: string; unit?: string }>>
  /**
   * `"pregunta"`: a question written here instead of the generated lock, the same for every team (see
   * src/custom.ts): `parts` are its texts and `answers` what it accepts.
   */
  kind?: 'pregunta'
  answers?: string[]
}

export interface Team {
  /** Short ascii id, part of room keys: never a dot. */
  id: string
  name: string
  /** Its colour, a key of `TEAM_COLORS` in palette.ts (also the key of its name in `colors`). */
  color: TeamColor
}

/** The room's texts and tunables, data/live.json. */
export interface LiveData {
  title: string
  tagline: string
  story: string
  /** "¡Abrimos el estudio … en {{time}}!" */
  brag: string
  /** The LED sign over the desk, lit when a team opens the door. */
  sign: string
  /** The word the six locks spell, six characters or more. */
  doorWord: string
  doorHint: string
  /** The level the organizer finds picked; they can change it before starting. */
  level: Level
  minutes: number
  hints: number
  penaltySeconds: number
  /** The viewers waiting at the start, and when the stream begins. */
  viewersStart: number
  viewersGoal: number
  characters: { id: string; name: string; tag: string }[]
  teams: Team[]
  /** The name of each team colour, to say it out loud ("el equipo naranja"). */
  colors: Record<TeamColor, string>
  /** First names for practice bots and the simulated class. */
  bots: string[]
  /** Every object of the studio people can walk to, by spot id (see `SPOTS` in Studio.tsx). */
  /** `short`: a shorter label for tight places (the race on the projector with many teams). */
  spots: Record<string, { name: string; short?: string; help: string }>
  locks: Record<LockId, LockText>
  /** Quick phrases a student can say over their character. */
  phrases: string[]
  /** The stream chat: made-up user names and lines for each moment of the game. */
  chat: {
    users: string[]
    waiting: string[]
    solved: string[]
    wrong: string[]
    hint: string[]
    lowTime: string[]
    live: string[]
  }
}

/** The page's words, from `useI18n` (a word with placeholders is a function of its values). */
export type Words = Record<string, any>

/** One team's round as a student's screen shows it (built in Game.tsx from the room). */
export interface TeamView {
  /** Round number. */
  n: number
  team: Team
  /** Everyone on the team's current roster, here or not, first joined first. */
  roster: Player[]
  /** Roster ids of those here. */
  present: string[]
  locks: PlayLock[]
  /** Part id → who holds it. */
  holders: Record<string, string>
  /** The part ids this window reads (its own, or a teammate's for a latecomer). */
  mine: string[]
  solved: Partial<Record<LockId, Solve>>
  hints: (Hint & { k: number })[]
  hintsLeft: number
  done: Done | null
  /** Seconds left on the team's clock. */
  left: number
  /** Seconds played. */
  elapsed: number
  misses: number
}
