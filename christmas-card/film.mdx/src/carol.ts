import { DRUM, type Arrangement } from "@vixi/audio";
import { TUNES, type Mood } from "./tunes";

type Writer = Parameters<NonNullable<Arrangement["bar"]>>[0];

// The film's music: the mood's carol from tunes.ts (the same notes the page plays), placed on the
// cut's clock bar by bar. A calm carol sits over one bass note a bar and a soft pad; the party one
// over drums, claps, sleigh bells and a bass that bounces between root, octave and fifth.

const INSTRUMENT = { bell: "bell", box: "box", glow: "glow" } as const;

export function carol(mood: Mood) {
  const tune = TUNES[mood];
  const beat = 60 / tune.bpm;
  const notes: { midi: number; at: number; len: number }[] = [];
  let t = 0;
  for (const [midi, beats] of tune.melody) {
    if (midi) notes.push({ midi, at: t * beat, len: beats * beat });
    t += beats;
  }
  const barLen = tune.beatsPerBar * beat;
  /** The melody's notes in one bar, over the mood's accompaniment. */
  const play = (w: Writer, start: number, end: number) => {
    for (const n of notes) if (n.at >= start - 0.001 && n.at < end - 0.001) w.note(INSTRUMENT[tune.voice], n.midi, n.at, Math.min(n.len * 0.95, end + 2 - n.at), 0.8);
    const k = Math.round(start / barLen);
    const root = tune.bass[k % tune.bass.length];
    if (!tune.party) {
      w.note("bass", root, start, Math.max(0.1, end - start - 0.05), 0.55);
      w.chord("pad", [root + 12, root + 16, root + 19], start, Math.max(0.1, end - start), 0.3);
      return;
    }
    if (k === 0) w.drum(DRUM.crash, start, 0.6);
    [root, root + 12, root + 7, root + 12].forEach((m, i) => w.note("bass", m, start + i * beat, beat * 0.45, i % 2 ? 0.45 : 0.6));
    for (let i = 0; i < tune.beatsPerBar; i++) {
      const at = start + i * beat;
      if (i % 2 === 0) w.drum(DRUM.kick, at, 0.8);
      else { w.drum(DRUM.snare, at, 0.45); w.drum(DRUM.clap, at, 0.55); }
      w.drum(DRUM.hat, at + beat / 2, 0.35);
      // Sleigh bells on every eighth, the off-beats a touch louder.
      w.drum(DRUM.shaker, at, 0.3);
      w.drum(DRUM.shaker, at + beat / 2, 0.45);
    }
    // A kick pick-up into the next bar.
    w.drum(DRUM.kick, start + 2.5 * beat, 0.5);
  };
  return {
    bar(w, b) {
      play(w, b.bar.start, b.bar.end);
    },
    transition() {},
    ending(w, e) {
      const stop = Number.isFinite(e.end) ? e.end : e.at + 2;
      // The party keeps dancing under the wish, then lands on one last hit.
      let land = e.at;
      if (tune.party) {
        const playing = e.bars.slice(0, -1).filter((bar) => bar.end <= stop - 0.6);
        for (const bar of playing) play(w, bar.start, bar.end);
        land = playing.length ? playing[playing.length - 1].end : e.at;
        w.drum(DRUM.crash, land, 0.7);
        w.drum(DRUM.kick, land, 0.9);
      }
      const ring = Math.max(0.5, stop - land - 0.05);
      w.chord("pad", [60, 64, 67], land, ring, 0.4);
      w.note("bass", 48, land, ring, 0.5);
      [72, 76, 79, 84].forEach((m, i) => { const at = land + i * 0.12; if (at < stop - 0.1) w.note(INSTRUMENT[tune.voice], m, at, Math.min(1.5, stop - at), 0.6); });
    },
  } satisfies Arrangement;
}
