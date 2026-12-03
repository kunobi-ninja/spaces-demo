/*
 * The three music moods, as public-domain carols written note by note: "Jingle Bells"
 * (James Lord Pierpont, 1857), "We Wish You a Merry Christmas" (traditional) and "Silent Night"
 * (Franz Xaver Gruber, 1818). Each note is [midi, beats]; a midi of 0 is a rest.
 * The page plays them with Web Audio (sound.ts); the film plays the same lines from its score.
 * "bells" is the party one: quick, over drums, claps, sleigh bells and a bass that bounces.
 */
export type Mood = 'bells' | 'cozy' | 'quiet'
export type Note = [number, number]

export interface Tune {
  bpm: number
  /** Bell timbre: a bright strike (bells), a soft music box (cozy) or a slow glow (quiet). */
  voice: 'bell' | 'box' | 'glow'
  melody: Note[]
  /** One bass note per bar, as midi. */
  bass: number[]
  beatsPerBar: number
  /** A party groove under the melody: drums, claps, sleigh bells and a bouncing bass. */
  party?: boolean
}

const E = 76, D = 74, C = 72, G = 67, A = 69, F = 77, B = 71, G5 = 79

export const TUNES: Record<Mood, Tune> = {
  bells: {
    bpm: 168,
    voice: 'bell',
    beatsPerBar: 4,
    party: true,
    melody: [
      [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G5, 1], [C, 1.5], [D, 0.5], [E, 4],
      [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G5, 2],
      [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G5, 1], [C, 1.5], [D, 0.5], [E, 4],
      [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [G5, 1], [G5, 1], [F, 1], [D, 1], [C, 4],
    ],
    bass: [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48],
  },
  cozy: {
    bpm: 112,
    voice: 'box',
    beatsPerBar: 3,
    melody: [
      [G, 1], [C, 1], [C, 0.5], [D, 0.5], [C, 0.5], [B, 0.5], [A, 1], [A, 1], [A, 1], [D, 1], [D, 0.5], [E, 0.5], [D, 0.5], [C, 0.5],
      [B, 1], [G, 1], [G, 1], [E, 1], [E, 0.5], [F, 0.5], [E, 0.5], [D, 0.5], [C, 1], [A, 1], [G, 0.5], [G, 0.5], [A, 1], [D, 1], [B, 1], [C, 3],
      [G, 1], [C, 1], [C, 0.5], [D, 0.5], [C, 0.5], [B, 0.5], [A, 1], [A, 1], [A, 1], [D, 1], [D, 0.5], [E, 0.5], [D, 0.5], [C, 0.5],
      [B, 1], [G, 1], [G, 1], [E, 1], [E, 0.5], [F, 0.5], [E, 0.5], [D, 0.5], [C, 1], [A, 1], [G, 0.5], [G, 0.5], [A, 1], [D, 1], [B, 1], [C, 3],
    ],
    bass: [43, 48, 53, 50, 43, 52, 53, 43, 48, 43, 48, 53, 50, 43, 52, 53, 43, 48],
  },
  quiet: {
    bpm: 84,
    voice: 'glow',
    beatsPerBar: 3,
    melody: [
      [G, 1.5], [A, 0.5], [G, 1], [E - 12, 3], [G, 1.5], [A, 0.5], [G, 1], [E - 12, 3],
      [D, 2], [D, 1], [B, 3], [C, 2], [C, 1], [G, 3],
      [A, 2], [A, 1], [C, 1.5], [B, 0.5], [A, 1], [G, 1.5], [A, 0.5], [G, 1], [E - 12, 3],
      [A, 2], [A, 1], [C, 1.5], [B, 0.5], [A, 1], [G, 1.5], [A, 0.5], [G, 1], [E - 12, 3],
    ],
    bass: [48, 48, 48, 48, 43, 43, 48, 48, 53, 53, 48, 48, 53, 53, 48, 48],
  },
}
