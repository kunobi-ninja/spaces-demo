import { clusterDetections, instantiateDetectionMemory, runCascade, type Classifier, type Detection } from './pico'
import { bestFace, type Face } from './tracking'

/*
 * Finding the face in each grayscale frame with pico: the cascade's detections of the last
 * MEMORY_FRAMES frames are pooled and clustered (pico's own webcam method), and the best cluster
 * over MIN_SCORE is the face. A cluster's score is the sum of its detections' scores across those
 * frames, so it is several times a single frame's. The numbers were measured on test frames; see
 * MIN_SCORE.
 */

export const MEMORY_FRAMES = 5
/**
 * The pooled score a face needs. Measured at 320 px on 17 test frames (a real frontal face
 * moved, near and far, tilted 10 to 15 degrees, darkened, low contrast, noisy, mouth open, mouth
 * covered by a hand; and frames with no face, eyes covered, half out of the picture): a face in
 * all 5 pooled frames scored 397 to 814, a face pico saw in only 1 of the 5 frames 79 to 163
 * (57 at 240 px, an open mouth), and no frame without a whole face pooled above 4. 40 is ten
 * times the worst empty frame and still takes a face seen in a single frame of the five.
 */
export const MIN_SCORE = 40
/** Every this many frames the whole picture is searched, even while a face is followed. */
const FULL_SEARCH_EVERY = 6

export interface Found {
  face: Face | null
  /** The face in this frame alone, when it is where the pooled one is: it follows without lag. */
  current: Face | null
  /** The best pooled score, whether or not it passed MIN_SCORE. */
  best: number
  /** Milliseconds the cascade took on this frame. */
  ms: number
  /** Whether only the area around the last face was searched. */
  near: boolean
}

const MIN_FRACTION = 0.15

export function createFinder(classify: Classifier, { memory = MEMORY_FRAMES, minScore = MIN_SCORE, near = true } = {}) {
  const remember = instantiateDetectionMemory(memory)
  let frames = 0
  return function find(gray: Uint8Array, width: number, height: number, last: Face | null): Found {
    const t0 = performance.now()
    const small = Math.min(width, height)
    let dets: Detection[]
    const local = near && last && frames++ % FULL_SEARCH_EVERY !== 0
    if (local) {
      // Only around the last face, at sizes near its own: a fraction of the work.
      const m = last.size * 0.9
      const x0 = Math.max(0, Math.floor(last.x - last.size / 2 - m))
      const y0 = Math.max(0, Math.floor(last.y - last.size / 2 - m))
      const x1 = Math.min(width, Math.ceil(last.x + last.size / 2 + m))
      const y1 = Math.min(height, Math.ceil(last.y + last.size / 2 + m))
      const ncols = x1 - x0
      const nrows = y1 - y0
      const pixels = new Uint8Array(ncols * nrows)
      for (let y = 0; y < nrows; y++) pixels.set(gray.subarray((y + y0) * width + x0, (y + y0) * width + x1), y * ncols)
      dets = runCascade({ pixels, nrows, ncols, ldim: ncols }, classify, {
        shiftfactor: 0.1,
        minsize: Math.max(small * MIN_FRACTION, last.size * 0.6),
        maxsize: Math.min(Math.min(ncols, nrows), last.size * 1.6),
        scalefactor: 1.1,
      }).map(([r, c, s, q]) => [r + y0, c + x0, s, q] as Detection)
    } else {
      frames = 1
      dets = runCascade({ pixels: gray, nrows: height, ncols: width, ldim: width }, classify, {
        shiftfactor: 0.1,
        minsize: Math.round(small * MIN_FRACTION),
        maxsize: small,
        scalefactor: 1.1,
      })
    }
    const ms = performance.now() - t0
    const clusters = clusterDetections(remember(dets), 0.2)
    const best = clusters.reduce((b, d) => Math.max(b, d[3]), 0)
    const face = bestFace(clusters, minScore)
    const here = face && bestFace(clusterDetections(dets, 0.2), 1)
    const current = here && Math.hypot(here.x - face.x, here.y - face.y) < face.size * 0.6 ? here : null
    return { face, current, best, ms, near: !!local }
  }
}
