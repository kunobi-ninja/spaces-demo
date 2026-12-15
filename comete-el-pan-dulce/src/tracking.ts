/*
 * Reading a face from a small grayscale picture: where the head is (to steer the eater) and whether
 * the mouth is open (to eat). Plain functions over pixel arrays, with no browser or imports, so the
 * repository's tests check them with made-up pictures (scripts/*.test.mjs). src/camera.ts feeds
 * them the camera's frames and the face pico.js finds.
 *
 * The mouth: the lower middle of the face box, compared with the skin above it. An open mouth is a
 * dark hole there; a closed one is a thin line. A short calibration with the mouth closed gives the
 * person's own baseline (beards, lipstick and light differ), and two thresholds (hysteresis) keep
 * the answer from flickering between frames.
 */

/** A face found in the picture: its centre (`x` across, `y` down) and size, in the picture's pixels. */
export interface Face {
  x: number
  y: number
  size: number
  score: number
}

/** What the mouth region looks like in one picture. */
export interface Mouth {
  /** Share of the region's pixels that are much darker than the skin, 0 to 1. */
  dark: number
  /** Tallest run of dark rows, in face heights. */
  extent: number
}

/** How sure pico must be that a spot is a face (its detection score). */
export const MIN_FACE_SCORE = 30
/** Openness above this opens the mouth; below CLOSE_AT closes it again. */
export const OPEN_AT = 0.1
export const CLOSE_AT = 0.05
/** How much of the face's centre range steers the whole width (1 is the full picture). */
export const STEER_RANGE = 0.45

/** RGBA pixels (from a canvas) to one byte of brightness per pixel. */
export function toGray(rgba: ArrayLike<number>, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height)
  for (let i = 0, p = 0; i < out.length; i++, p += 4) out[i] = (rgba[p] * 2 + rgba[p + 1] * 7 + rgba[p + 2]) / 10
  return out
}

/** The best face among pico's clustered detections (`[row, col, size, score]`), or null. */
export function bestFace(detections: ArrayLike<number>[], minScore = MIN_FACE_SCORE): Face | null {
  let best: Face | null = null
  for (const [r, c, s, q] of detections as number[][]) {
    if (q >= minScore && (!best || q > best.score)) best = { x: c, y: r, size: s, score: q }
  }
  return best
}

/** Follows a face from frame to frame: moves part of the way to the new one, so the eater glides. */
export function smoothFace(prev: Face | null, next: Face | null, follow = 0.55): Face | null {
  if (!next) return prev
  if (!prev) return next
  // A jump across the picture is a new face: take it as is.
  if (Math.hypot(next.x - prev.x, next.y - prev.y) > prev.size * 1.5) return next
  const k = (a: number, b: number) => a + (b - a) * follow
  return { x: k(prev.x, next.x), y: k(prev.y, next.y), size: k(prev.size, next.size), score: next.score }
}

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

/** The mean brightness of a box (in pixels, clamped to the picture). */
function meanOf(gray: ArrayLike<number>, width: number, height: number, x0: number, y0: number, x1: number, y1: number) {
  const ax = clampInt(x0, 0, width - 1)
  const bx = clampInt(x1, 0, width - 1)
  const ay = clampInt(y0, 0, height - 1)
  const by = clampInt(y1, 0, height - 1)
  let sum = 0
  let n = 0
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++, n++) sum += gray[y * width + x]
  return n ? sum / n : 0
}

/** Measures the mouth of `face` in a grayscale picture. */
export function measureMouth(gray: ArrayLike<number>, width: number, height: number, face: Face): Mouth {
  const s = face.size
  // The skin between the eyes and the mouth, for what "dark" means in this light.
  const skin = meanOf(gray, width, height, face.x - 0.22 * s, face.y - 0.02 * s, face.x + 0.22 * s, face.y + 0.12 * s)
  const limit = skin * 0.62
  const x0 = clampInt(face.x - 0.17 * s, 0, width - 1)
  const x1 = clampInt(face.x + 0.17 * s, 0, width - 1)
  const y0 = clampInt(face.y + 0.14 * s, 0, height - 1)
  const y1 = clampInt(face.y + 0.42 * s, 0, height - 1)
  const cols = x1 - x0 + 1
  let dark = 0
  let total = 0
  let run = 0
  let tallest = 0
  for (let y = y0; y <= y1; y++) {
    let rowDark = 0
    for (let x = x0; x <= x1; x++) if (gray[y * width + x] < limit) rowDark++
    dark += rowDark
    total += cols
    run = rowDark / cols > 0.25 ? run + 1 : 0
    if (run > tallest) tallest = run
  }
  return { dark: total ? dark / total : 0, extent: s > 0 ? tallest / s : 0 }
}

/** The closed-mouth baseline from calibration samples: the median of each measure. */
export function baseline(samples: Mouth[]): Mouth {
  if (!samples.length) return { dark: 0, extent: 0 }
  const median = (xs: number[]) => {
    const sorted = [...xs].sort((a, b) => a - b)
    const m = sorted.length >> 1
    return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2
  }
  return { dark: median(samples.map((m) => m.dark)), extent: median(samples.map((m) => m.extent)) }
}

/** How open the mouth is compared with the person's closed mouth: about 0 closed, 0.2 and up wide open. */
export function openness(mouth: Mouth, base: Mouth): number {
  return mouth.dark - base.dark + 0.6 * (mouth.extent - base.extent)
}

/** Open or closed now, given what it was: it takes more to open than to stay open. */
export function isOpen(wasOpen: boolean, amount: number, openAt = OPEN_AT, closeAt = CLOSE_AT): boolean {
  return wasOpen ? amount > closeAt : amount > openAt
}

/**
 * Where the eater goes, 0 (left of the screen) to 1 (right), for a face at `x` in a picture
 * `width` wide. Like a mirror: moving your head to your right moves the eater right. A picture the
 * camera already mirrored needs no flip. The middle STEER_RANGE of the picture covers the whole
 * screen, so a small lean is enough.
 */
export function steer(x: number, width: number, mirrored: boolean, range = STEER_RANGE): number {
  const seen = mirrored ? x / width : 1 - x / width
  return Math.max(0, Math.min(1, (seen - 0.5) / range + 0.5))
}
