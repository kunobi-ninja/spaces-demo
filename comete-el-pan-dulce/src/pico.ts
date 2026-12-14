/*
 * pico.js by Nenad Markus, MIT License: https://github.com/nenadmarkus/picojs (pico.js, commit
 * 535a770). A face detector in about a hundred lines: a cascade of decision trees that compare
 * pairs of pixel intensities. Changes for this page: an ES module with types instead of a global
 * `pico` object, and the loop variable of the detection memory declared (it leaked as a global).
 * The cascade it reads is assets/facefinder.bin; see CREDITS.md.
 */

/** A grayscale picture: one byte per pixel, `ldim` bytes per row. */
export interface PicoImage {
  pixels: Uint8Array
  nrows: number
  ncols: number
  ldim: number
}

export interface PicoParams {
  shiftfactor: number
  minsize: number
  maxsize: number
  scalefactor: number
}

/** A detection: `[row, col, size, score]`. */
export type Detection = [number, number, number, number]
export type Classifier = (r: number, c: number, s: number, pixels: Uint8Array, ldim: number) => number

export function unpackCascade(bytes: Uint8Array): Classifier {
  const dview = new DataView(new ArrayBuffer(4))
  const int32 = (p: number) => {
    dview.setUint8(0, bytes[p + 0]), dview.setUint8(1, bytes[p + 1]), dview.setUint8(2, bytes[p + 2]), dview.setUint8(3, bytes[p + 3])
    return dview.getInt32(0, true)
  }
  const float32 = (p: number) => {
    dview.setUint8(0, bytes[p + 0]), dview.setUint8(1, bytes[p + 1]), dview.setUint8(2, bytes[p + 2]), dview.setUint8(3, bytes[p + 3])
    return dview.getFloat32(0, true)
  }
  // Skip the first 8 bytes (the cascade version and data used while learning).
  let p = 8
  const tdepth = int32(p)
  p += 4
  const ntrees = int32(p)
  p += 4
  const tcodesLs: number[] = []
  const tpredsLs: number[] = []
  const threshLs: number[] = []
  for (let t = 0; t < ntrees; ++t) {
    // The binary tests in the trees' inner nodes.
    tcodesLs.push(0, 0, 0, 0)
    for (const b of bytes.slice(p, p + 4 * Math.pow(2, tdepth) - 4)) tcodesLs.push(b)
    p = p + 4 * Math.pow(2, tdepth) - 4
    // The predictions in the leaves.
    for (let i = 0; i < Math.pow(2, tdepth); ++i) {
      tpredsLs.push(float32(p))
      p += 4
    }
    // The threshold.
    threshLs.push(float32(p))
    p += 4
  }
  const tcodes = new Int8Array(tcodesLs)
  const tpreds = new Float32Array(tpredsLs)
  const thresh = new Float32Array(threshLs)
  const pow2tdepth = Math.pow(2, tdepth) >> 0

  return function classifyRegion(r, c, s, pixels, ldim) {
    r = 256 * r
    c = 256 * c
    let root = 0
    let o = 0.0
    for (let i = 0; i < ntrees; ++i) {
      let idx = 1
      for (let j = 0; j < tdepth; ++j)
        // '>> 8' is an integer division, which matters for speed.
        idx =
          2 * idx +
          Number(
            pixels[((r + tcodes[root + 4 * idx + 0] * s) >> 8) * ldim + ((c + tcodes[root + 4 * idx + 1] * s) >> 8)] <=
              pixels[((r + tcodes[root + 4 * idx + 2] * s) >> 8) * ldim + ((c + tcodes[root + 4 * idx + 3] * s) >> 8)],
          )
      o = o + tpreds[pow2tdepth * i + idx - pow2tdepth]
      if (o <= thresh[i]) return -1
      root += 4 * pow2tdepth
    }
    return o - thresh[ntrees - 1]
  }
}

export function runCascade(image: PicoImage, classifyRegion: Classifier, params: PicoParams): Detection[] {
  const { pixels, nrows, ncols, ldim } = image
  const { shiftfactor, minsize, maxsize, scalefactor } = params
  let scale = minsize
  const detections: Detection[] = []
  while (scale <= maxsize) {
    const step = Math.max(shiftfactor * scale, 1) >> 0
    const offset = (scale / 2 + 1) >> 0
    for (let r = offset; r <= nrows - offset; r += step)
      for (let c = offset; c <= ncols - offset; c += step) {
        const q = classifyRegion(r, c, scale, pixels, ldim)
        if (q > 0.0) detections.push([r, c, scale, q])
      }
    scale = scale * scalefactor
  }
  return detections
}

export function clusterDetections(dets: Detection[], iouthreshold: number): Detection[] {
  dets = dets.sort((a, b) => b[3] - a[3])
  const iou = (det1: Detection, det2: Detection) => {
    const [r1, c1, s1] = det1
    const [r2, c2, s2] = det2
    const overr = Math.max(0, Math.min(r1 + s1 / 2, r2 + s2 / 2) - Math.max(r1 - s1 / 2, r2 - s2 / 2))
    const overc = Math.max(0, Math.min(c1 + s1 / 2, c2 + s2 / 2) - Math.max(c1 - s1 / 2, c2 - s2 / 2))
    return (overr * overc) / (s1 * s1 + s2 * s2 - overr * overc)
  }
  // Non-maximum suppression: each cluster is the average of the detections that overlap its best one.
  const assigned = new Array(dets.length).fill(false)
  const clusters: Detection[] = []
  for (let i = 0; i < dets.length; ++i) {
    if (assigned[i]) continue
    let r = 0
    let c = 0
    let s = 0
    let q = 0
    let n = 0
    for (let j = i; j < dets.length; ++j)
      if (iou(dets[i], dets[j]) > iouthreshold) {
        assigned[j] = true
        r += dets[j][0]
        c += dets[j][1]
        s += dets[j][2]
        q += dets[j][3]
        n += 1
      }
    clusters.push([r / n, c / n, s / n, q])
  }
  return clusters
}

/**
 * A memory of the last `size` frames' detections: each call stores this frame's and returns them
 * all together, so a face missed in one frame is still found from the others, and clustering the
 * lot gives a steadier, higher-scoring face (the method of pico's own webcam example).
 */
export function instantiateDetectionMemory(size: number): (dets: Detection[]) => Detection[] {
  let n = 0
  const memory: Detection[][] = []
  for (let i = 0; i < size; ++i) memory.push([])
  return function updateMemory(dets) {
    memory[n] = dets
    n = (n + 1) % memory.length
    let all: Detection[] = []
    for (let i = 0; i < memory.length; ++i) all = all.concat(memory[i])
    return all
  }
}
