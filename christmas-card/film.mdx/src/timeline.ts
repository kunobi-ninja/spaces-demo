/*
 * When things happen in the card, in seconds from its start. The page's animation and the film
 * (film.mdx) read the same moments, so both tell the same 18-second story: the title, the tree,
 * each photo shown big and then flying onto the tree, a quick montage of every photo to the beat,
 * the star and the wish.
 */
export const LENGTH = 18
export const MOMENTS = {
  greet: 0.2,
  family: 0.6,
  tree: 1.8,
  photos: 2.9,
  montage: 10.2,
  star: 13.4,
  lights: 13.6,
  wish: 14.2,
}
/** The tree and photos pull back for the wish to this scale, around this point (in card widths). */
export const PULL = { scale: 0.8, y: 0.4 }
export const MIN_PHOTOS = 3
export const MAX_PHOTOS = 6

/** How long a photo stays big in the middle before it flies to the tree, and how long the flight takes. */
export const HERO = { hold: 0.75, fly: 0.45 }
/** The photo shown big: its width and the height of its centre, in card widths. */
export const STAGE = { w: 0.74, y: 0.98 }
/** The montage shows every photo once, big, within this many seconds. */
export const MONTAGE = 3

/** When photo `i` of `n` pops up big; it reaches the tree `HERO.hold + HERO.fly` later. */
export const photoAt = (i: number, n: number) => MOMENTS.photos + i * Math.min(1.4, 7 / Math.max(1, n))
/** When photo `i` of `n` fills the screen in the montage, and for how long. */
export const montageAt = (i: number, n: number) => ({ at: MOMENTS.montage + (i * MONTAGE) / Math.max(1, n), len: MONTAGE / Math.max(1, n) })

/** A polaroid's height for its width, caption included (both in card widths). */
export const polaroidTall = (w: number) => w * 1.18 + 0.075

/**
 * Where photo `i` of `n` hangs, in card widths: its centre `x`, its top `y` (the card is 16/9
 * widths tall), its width `w` and its tilt in degrees. Two rows, the top one fuller.
 */
export function slot(i: number, n: number) {
  const top = Math.ceil(n / 2)
  const row = i < top ? 0 : 1
  const inRow = row === 0 ? top : n - top
  const k = row === 0 ? i : i - top
  const w = n <= 4 ? 0.3 : 0.26
  const spread = inRow === 1 ? 0 : inRow === 2 ? 0.5 : 0.62
  const x = 0.5 + (inRow === 1 ? 0 : (k / (inRow - 1) - 0.5) * spread)
  // The second row hangs below the first.
  const y = (row === 0 ? 0.7 : 0.7 + polaroidTall(w) + 0.07) + (k % 2 ? 0.04 : 0)
  const tilt = [-6, 5, -3, 7, -5, 4][i % 6]
  return { x, y, w, tilt }
}
