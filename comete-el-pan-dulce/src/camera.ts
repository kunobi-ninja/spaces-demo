import * as React from 'react'
import * as kunobi from 'kunobi'
import cascadeUrl from '../assets/facefinder.bin'
import { clusterDetections, runCascade, unpackCascade, type Classifier } from './pico'
import { baseline, bestFace, isOpen, measureMouth, openness, smoothFace, steer, toGray, type Face, type Mouth } from './tracking'

/*
 * The camera, as a game controller. Kunobi's `useCamera` hands the page one JPEG frame at a time;
 * each is decoded into a small upright mirror picture, pico.js finds the face in it, and
 * src/tracking.ts says where the head is and whether the mouth is open. The result goes into a
 * plain object (`FaceState`) the game reads every animation frame, so React does not re-render per
 * camera frame. Nothing is saved: the pictures live in two small canvases on this device.
 *
 * Where Kunobi has no camera for this page (an older Kunobi, the web, a shared Space), `useCamera`
 * says `unsupported` and the game is played with a finger.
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
  /** A face was found within the last second. */
  seen: boolean
  /** Where the eater goes, 0 (left) to 1 (right). */
  x: number
  open: boolean
  /** How open the mouth is (see `openness`). */
  amount: number
  /** The last picture, upright and mirrored, for drawing the player's face. */
  picture: HTMLCanvasElement | null
  /** The face in `picture`, in its pixels. */
  face: Face | null
}

/** The size of the picture pico reads (its longer side), and of the one the game shows. */
const WORK = 240
const SHOW = 420
const LOST_AFTER_MS = 1000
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
  const state = React.useRef<FaceState>({ seen: false, x: 0.5, open: false, amount: 0, picture: null, face: null }).current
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
        const found = bestFace(
          clusterDetections(
            runCascade({ pixels: gray, nrows: height, ncols: width, ldim: width }, classify, {
              shiftfactor: 0.1,
              minsize: Math.round(Math.min(width, height) * 0.18),
              maxsize: Math.min(width, height),
              scalefactor: 1.1,
            }),
            0.2,
          ),
        )
        const now = performance.now()
        tracked.face = smoothFace(found ? tracked.face : null, found) ?? (now - tracked.seenAt < LOST_AFTER_MS ? tracked.face : null)
        if (found) tracked.seenAt = now
        state.seen = !!found || now - tracked.seenAt < LOST_AFTER_MS
        if (tracked.face && found) {
          const mouth = measureMouth(gray, width, height, tracked.face)
          tracked.samples?.push(mouth)
          state.amount = openness(mouth, tracked.base)
          state.open = isOpen(state.open, state.amount)
          // The face picture's mirror is already applied, so the face is where it shows.
          state.x = steer(tracked.face.x, width, true)
        } else if (!state.seen) {
          state.open = false
          state.amount = 0
        }
        const scale = state.picture.width / width
        state.face = tracked.face && { ...tracked.face, x: tracked.face.x * scale, y: tracked.face.y * scale, size: tracked.face.size * scale }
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
    available: camera !== NO_CAMERA && camera.status !== 'unsupported',
    start: camera.start,
    stop: camera.stop,
    calibrate,
    state,
  }
}
