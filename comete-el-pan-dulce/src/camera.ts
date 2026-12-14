import * as React from 'react'
import * as kunobi from 'kunobi'
import cascadeUrl from '../assets/facefinder.bin'
import { createFinder } from './finder'
import { unpackCascade, type Classifier } from './pico'
import { baseline, isOpen, measureMouth, openness, smoothFace, steer, toGray, type Face, type Mouth } from './tracking'

/*
 * The camera, as a game controller. Kunobi's `useCamera` hands the page one JPEG frame at a time;
 * each is decoded into a small upright mirror picture, pico.js finds the face in it (pooling the last
 * frames, src/finder.ts), and
 * src/tracking.ts says where the head is and whether the mouth is open. The result goes into a
 * plain object (`FaceState`) the game reads every animation frame, so React does not re-render per
 * camera frame. Nothing is saved: the pictures live in two small canvases on this device.
 *
 * Where Kunobi has no camera for this page (an older Kunobi, the web, a shared Space), `useCamera`
 * says `unsupported` and the page says the game needs a camera.
 */

export type CameraStatus = 'stopped' | 'unsupported' | 'permission' | 'starting' | 'ready' | 'error'
interface CameraFrame {
  bytes: ArrayBuffer
  width: number
  height: number
  rotation?: number
  mirrored?: boolean
  sequence: number
}
interface PageCamera {
  status: CameraStatus
  reason?: string
  session?: string
  frame?: CameraFrame
  start(): void
  stop(): void
  next(): void
}

const K = kunobi as Record<string, any>
const NO_CAMERA: PageCamera = { status: 'unsupported', start() {}, stop() {}, next() {} }
const useHostCamera: (options: { facing: 'user' }) => PageCamera = typeof K.useCamera === 'function' ? K.useCamera : () => NO_CAMERA

/** What the game reads from the camera, updated in place on every processed frame. */
export interface FaceState {
  /** A face was found within the last HOLD_MS: the eater stays where it was meanwhile. */
  seen: boolean
  /** Where the eater goes, 0 (left) to 1 (right). */
  x: number
  open: boolean
  /** How open the mouth is (see `openness`). */
  amount: number
  /** The last picture, upright and mirrored, for drawing the player's face. */
  picture: HTMLCanvasElement | null
  /** The last face found in `picture`, in its pixels; kept while it is lost. */
  face: Face | null
  /** For the diagnostic overlay. */
  stats: CameraStats
}

export interface CameraStats {
  /** Frames processed per second, over the last FRAMES_KEPT. */
  fps: number
  /** Milliseconds the face search took on the last frame. */
  ms: number
  /** Share of the last FRAMES_KEPT frames with a face, 0 to 1. */
  hits: number
  /** The last best pooled score (see MIN_SCORE in src/finder.ts). */
  best: number
  /** The last frame as the camera gave it. */
  frame: string
}

/**
 * The size of the picture pico reads (its longer side), and of the one the game shows. The search
 * costs about the same at 240, 320 or 400 (its smallest face is a share of the picture, so it
 * checks as many places); 320 scored faces a little higher than 240 on the test frames.
 */
const WORK = 320
const SHOW = 420
/** How long a lost face is held: the eater stays put and the mouth counts as closed. */
export const HOLD_MS = 2500
const FRAMES_KEPT = 30
const CALIBRATION_MS = 1100
const CALIBRATION_SAMPLES = 6

let classifier: Promise<Classifier> | null = null

/** The face cascade, read once from the asset the page ships (a data URL). */
function loadClassifier(): Promise<Classifier> {
  classifier ??= (async () => {
    const url = String(cascadeUrl)
    let bytes: Uint8Array
    const comma = url.indexOf(',')
    if (url.startsWith('data:') && url.slice(0, comma).endsWith(';base64')) {
      const text = atob(url.slice(comma + 1))
      bytes = new Uint8Array(text.length)
      for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
    } else bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
    return unpackCascade(bytes)
  })()
  classifier.catch(() => (classifier = null))
  return classifier
}

/** Draws `bitmap` upright and mirrored into `canvas`, its longer side `long` pixels. */
function drawUpright(canvas: HTMLCanvasElement, bitmap: ImageBitmap, rotation: number, mirrored: boolean, long: number) {
  const turn = ((Math.round(rotation / 90) % 4) + 4) % 4
  const w0 = turn % 2 ? bitmap.height : bitmap.width
  const h0 = turn % 2 ? bitmap.width : bitmap.height
  const k = long / Math.max(w0, h0)
  const w = Math.max(1, Math.round(w0 * k))
  const h = Math.max(1, Math.round(h0 * k))
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  // A mirror: flip what the camera did not already flip.
  if (!mirrored) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.translate(w / 2, h / 2)
  ctx.rotate((turn * Math.PI) / 2)
  const bw = bitmap.width * k
  const bh = bitmap.height * k
  ctx.drawImage(bitmap, -bw / 2, -bh / 2, bw, bh)
  ctx.restore()
  return ctx
}

export type CalibrationResult = 'ok' | 'noFace'

/**
 * The camera and what it sees. `start()` must run from a tap (Kunobi asks the person first).
 * `calibrate()` learns the closed mouth; until it has run, the mouth counts as open whenever the
 * face is seen widely open, against a zero baseline.
 */
export function useFaceControl() {
  const camera = useHostCamera({ facing: 'user' })
  const state = React.useRef<FaceState>({
    seen: false,
    x: 0.5,
    open: false,
    amount: 0,
    picture: null,
    face: null,
    stats: { fps: 0, ms: 0, hits: 0, best: 0, frame: '' },
  }).current
  const finder = React.useRef<{ session?: string; find: ReturnType<typeof createFinder> } | null>(null)
  const history = React.useRef<{ at: number[]; hit: boolean[] }>({ at: [], hit: [] }).current
  const work = React.useRef<HTMLCanvasElement | null>(null)
  const busy = React.useRef(false)
  const session = React.useRef<string | undefined>(undefined)
  session.current = camera.session
  const tracked = React.useRef<{ face: Face | null; seenAt: number; base: Mouth; samples: Mouth[] | null }>({
    face: null,
    seenAt: 0,
    base: { dark: 0, extent: 0 },
    samples: null,
  }).current
  const cam = React.useRef(camera)
  cam.current = camera

  const frame = camera.frame
  React.useEffect(() => {
    if (!frame || busy.current || typeof createImageBitmap !== 'function') return
    busy.current = true
    const forSession = camera.session
    let cancelled = false
    ;(async () => {
      const classify = await loadClassifier()
      const bitmap = await createImageBitmap(new Blob([frame.bytes], { type: 'image/jpeg' }))
      try {
        if (cancelled || forSession !== session.current) return
        work.current ??= document.createElement('canvas')
        state.picture ??= document.createElement('canvas')
        const rotation = frame.rotation ?? 0
        const mirrored = !!frame.mirrored
        const ctx = drawUpright(work.current, bitmap, rotation, mirrored, WORK)
        drawUpright(state.picture, bitmap, rotation, mirrored, SHOW)
        const { width, height } = work.current
        const gray = toGray(ctx.getImageData(0, 0, width, height).data, width, height)
        if (!finder.current || finder.current.session !== forSession) {
          finder.current = { session: forSession, find: createFinder(classify) }
          tracked.face = null
        }
        const now = performance.now()
        const held = now - tracked.seenAt < HOLD_MS
        const found = finder.current.find(gray, width, height, held ? tracked.face : null)
        if (found.face) {
          // This frame's own face when there is one (no lag), else the pooled one.
          tracked.face = smoothFace(held ? tracked.face : null, found.current ?? found.face, 0.6)
          tracked.seenAt = now
        }
        state.seen = !!found.face || held
        if (found.face && found.current && tracked.face) {
          const mouth = measureMouth(gray, width, height, tracked.face)
          tracked.samples?.push(mouth)
          state.amount = openness(mouth, tracked.base)
          state.open = isOpen(state.open, state.amount)
        } else if (!found.face) {
          // Lost: no free bites. The eater stays where it was.
          state.open = false
          state.amount = 0
        }
        // The picture's mirror is already applied, so the face is where it shows.
        if (tracked.face && found.face) state.x = steer(tracked.face.x, width, true)
        const scale = state.picture.width / width
        if (tracked.face) state.face = { ...tracked.face, x: tracked.face.x * scale, y: tracked.face.y * scale, size: tracked.face.size * scale }
        history.at.push(now)
        history.hit.push(!!found.face)
        if (history.at.length > FRAMES_KEPT) (history.at.shift(), history.hit.shift())
        const span = (history.at[history.at.length - 1] - history.at[0]) / 1000
        state.stats = {
          fps: span > 0 ? (history.at.length - 1) / span : 0,
          ms: found.ms,
          hits: history.hit.filter(Boolean).length / history.hit.length,
          best: found.best,
          frame: `${frame.width}×${frame.height} r${frame.rotation ?? 0}${frame.mirrored ? ' m' : ''}${found.near ? ' near' : ''}`,
        }
      } finally {
        bitmap.close()
      }
    })()
      .catch(() => {
        /* A frame that does not decode is skipped. */
      })
      .finally(() => {
        busy.current = false
        if (!cancelled && forSession === session.current) cam.current.next()
      })
    return () => {
      cancelled = true
    }
  }, [frame?.sequence, camera.session])

  /** Learns the closed mouth over about a second; `noFace` when the face was not seen enough. */
  const calibrate = React.useCallback(async (): Promise<CalibrationResult> => {
    tracked.samples = []
    const until = performance.now() + CALIBRATION_MS
    // Wait the second, and up to three more for a shy face.
    while (performance.now() < until || (tracked.samples.length < CALIBRATION_SAMPLES && performance.now() < until + 3000)) {
      await new Promise((r) => setTimeout(r, 100))
    }
    const samples = tracked.samples
    tracked.samples = null
    if (samples.length < 3) return 'noFace'
    tracked.base = baseline(samples)
    state.open = false
    return 'ok'
  }, [])

  return {
    status: camera.status,
    reason: camera.reason,
    start: camera.start,
    stop: camera.stop,
    calibrate,
    state,
  }
}
