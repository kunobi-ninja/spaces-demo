// The logic of the "Comete el pan dulce" demo that does not need a browser: the family cup
// (countdown, board, winner, streak, "someone passed you") and the face reading (mouth and head)
// on made-up grayscale pictures. Node runs the demo's TypeScript as it is (type stripping).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  afterRound,
  dayBefore,
  dayKey,
  liveStreak,
  nextStreak,
  rankOf,
  ranking,
  timeLeft,
  whoPassed,
  winnerOf,
  withName,
} from '../comete-el-pan-dulce/src/contest.ts'
import { clusterDetections, instantiateDetectionMemory } from '../comete-el-pan-dulce/src/pico.ts'
import { baseline, bestFace, isOpen, measureMouth, openness, smoothFace, steer, toGray } from '../comete-el-pan-dulce/src/tracking.ts'

const END = '2026-12-24T23:59:00-03:00'

test('the countdown says days, hours and minutes, and ends at endsAt', () => {
  const end = Date.parse(END)
  assert.deepEqual(timeLeft(end - (3 * 1440 + 4 * 60 + 5) * 60000, END), { ended: false, days: 3, hours: 4, minutes: 5 })
  assert.deepEqual(timeLeft(end - 59 * 60000, END), { ended: false, days: 0, hours: 0, minutes: 59 })
  assert.equal(timeLeft(end, END).ended, true)
  assert.equal(timeLeft(end + 1, END).ended, true)
  // A date that does not parse never ends the cup.
  assert.equal(timeLeft(Date.now(), 'next Christmas').ended, false)
})

test('days are calendar days, and the day before crosses months and years', () => {
  assert.equal(dayKey(new Date(2026, 11, 4, 23, 59)), '2026-12-04')
  assert.equal(dayBefore('2026-12-01'), '2026-11-30')
  assert.equal(dayBefore('2027-01-01'), '2026-12-31')
})

test('a streak grows by playing on consecutive days and lapses after a missed day', () => {
  const p = { streak: 3, day: '2026-12-13' }
  assert.equal(liveStreak(p, '2026-12-13'), 3)
  assert.equal(liveStreak(p, '2026-12-14'), 3)
  assert.equal(liveStreak(p, '2026-12-15'), 0)
  assert.equal(nextStreak(p, '2026-12-13'), 3)
  assert.equal(nextStreak(p, '2026-12-14'), 4)
  assert.equal(nextStreak(p, '2026-12-16'), 1)
  assert.equal(nextStreak(undefined, '2026-12-16'), 1)
})

const players = {
  a: { name: 'Ana', best: 900, games: 4, streak: 2, day: '2026-12-14', bestAt: '2026-12-14T10:00:00Z' },
  b: { name: 'Beto', best: 900, games: 2, streak: 1, day: '2026-12-10', bestAt: '2026-12-13T10:00:00Z' },
  c: { name: 'Caro', best: 300, games: 1 },
  d: { name: '  ', best: 5000 },
  e: { name: 'Sin puntaje' },
}

test('the board is best first, ties go to whoever got there first, and rows without a name or score are left out', () => {
  const rows = ranking(players, '2026-12-14')
  assert.deepEqual(rows.map((r) => r.id), ['b', 'a', 'c'])
  assert.equal(rows[0].streak, 0, "Beto's streak lapsed")
  assert.equal(rows[1].streak, 2)
  assert.equal(winnerOf(rows)?.name, 'Beto')
  assert.equal(rankOf(rows, 'c'), 3)
  assert.equal(rankOf(rows, 'zz'), 0)
  assert.equal(winnerOf(ranking({ x: { name: 'X', best: 0 } }, '2026-12-14')), null)
  assert.equal(winnerOf([]), null)
})

test('after a round, my row keeps my best, counts the game and remembers who I was ahead of', () => {
  const rows = ranking(players, '2026-12-14')
  const first = afterRound(undefined, { name: 'Dani', score: 600, today: '2026-12-14', now: 'T1', rows, myId: 'me' })
  assert.deepEqual(first, { name: 'Dani', best: 600, games: 1, streak: 1, day: '2026-12-14', bestAt: 'T1', under: 'Caro' })
  const worse = afterRound(first, { name: 'Dani', score: 100, today: '2026-12-15', now: 'T2', rows, myId: 'me' })
  assert.equal(worse.best, 600)
  assert.equal(worse.bestAt, 'T1', 'a worse round keeps the time of the best')
  assert.equal(worse.games, 2)
  assert.equal(worse.streak, 2)
})

test('"someone passed you" names who I was ahead of and now beats my best', () => {
  const me = { name: 'Dani', best: 600, under: 'Caro\nBeto' }
  // Ana was already ahead of me, so she did not pass me; Beto and Caro did, and Beto is higher.
  const now = ranking({ ...players, me, c: { name: 'Caro', best: 700 } }, '2026-12-14')
  assert.equal(whoPassed(now, me, 'me'), 'Beto')
  const both = ranking({ me, b: { name: 'Beto', best: 650 }, c: { name: 'Caro', best: 700 } }, '2026-12-14')
  assert.equal(whoPassed(both, me, 'me'), 'Caro')
  assert.equal(whoPassed(ranking({ me, c: { name: 'Caro', best: 300 } }, '2026-12-14'), me, 'me'), null)
  assert.equal(whoPassed(now, undefined, 'me'), null)
  assert.equal(whoPassed(now, { best: 10 }, 'me'), null)
})

test('giving a name after playing joins the rounds to the row already under that name', () => {
  const rows = ranking(players, '2026-12-14')
  const pending = afterRound(undefined, { name: '', score: 950, today: '2026-12-14', now: 'T9', rows, myId: 'me' })
  const merged = withName({ name: 'Caro', best: 300, games: 1, streak: 2, day: '2026-12-13', bestAt: 'T0' }, pending, { name: 'Caro', rows, myId: 'c' })
  assert.deepEqual(merged, { name: 'Caro', best: 950, games: 2, streak: 3, day: '2026-12-14', bestAt: 'T9', under: 'Beto\nAna' })
  const fresh = withName(undefined, pending, { name: 'Eli', rows, myId: 'eli' })
  assert.equal(fresh.best, 950)
  assert.equal(fresh.games, 1)
})

/* ---------- face reading, on made-up pictures ---------- */

const W = 120
const H = 120
const FACE = { x: 60, y: 50, size: 60, score: 50 }

/** A face-coloured picture with a dark mouth `tall` pixels high (a closed mouth is a 1-pixel line). */
function picture(tall) {
  const gray = new Uint8Array(W * H).fill(180)
  const top = Math.round(FACE.y + 0.22 * FACE.size)
  for (let y = top; y < top + tall; y++) for (let x = 50; x <= 70; x++) gray[y * W + x] = 35
  return gray
}

test('grayscale weighs green the most', () => {
  assert.deepEqual([...toGray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 200, 200, 200, 255], 2, 2)], [51, 178, 25, 200])
})

test('an open mouth measures darker and taller than a closed one', () => {
  const closed = measureMouth(picture(1), W, H, FACE)
  const open = measureMouth(picture(14), W, H, FACE)
  assert.ok(open.dark > closed.dark + 0.15, JSON.stringify({ open, closed }))
  assert.ok(open.extent > closed.extent + 0.15)
  const base = baseline([closed, closed, measureMouth(picture(2), W, H, FACE)])
  assert.ok(openness(closed, base) < 0.05)
  assert.ok(openness(open, base) > 0.2)
})

test('the mouth opens past one threshold and closes below a lower one, so it does not flicker', () => {
  assert.equal(isOpen(false, 0.08), false)
  assert.equal(isOpen(false, 0.12), true)
  assert.equal(isOpen(true, 0.08), true, 'still open between the thresholds')
  assert.equal(isOpen(true, 0.03), false)
})

test('the best face is the surest one over the minimum score', () => {
  assert.equal(bestFace([[10, 10, 20, 5]]), null)
  assert.deepEqual(bestFace([[10, 20, 30, 40], [50, 60, 40, 90]]), { x: 60, y: 50, size: 40, score: 90 })
})

test('the face glides between frames, jumps to a new place, and holds when lost', () => {
  const a = { x: 100, y: 100, size: 40, score: 50 }
  const glided = smoothFace(a, { x: 110, y: 100, size: 40, score: 60 }, 0.5)
  assert.equal(glided.x, 105)
  assert.deepEqual(smoothFace(a, { x: 300, y: 100, size: 40, score: 60 }), { x: 300, y: 100, size: 40, score: 60 })
  assert.equal(smoothFace(a, null), a)
})

test('steering is a mirror and a small lean covers the screen', () => {
  // In a picture already mirrored, the face on the right of the picture steers right.
  assert.equal(steer(60, 120, true), 0.5)
  assert.ok(steer(80, 120, true) > 0.8)
  assert.equal(steer(110, 120, true), 1)
  // In a picture the camera did not mirror, it is the other way round.
  assert.ok(steer(80, 120, false) < 0.2)
  assert.equal(steer(0, 120, true), 0)
})

test('the detection memory pools the last frames, so a face missed in some is still found', () => {
  const remember = instantiateDetectionMemory(3)
  const face = [100, 80, 40, 30]
  assert.deepEqual(remember([face]), [face])
  assert.equal(remember([]).length, 1)
  assert.equal(remember([[102, 81, 40, 25]]).length, 2)
  // Pooled, the two frames make one face scoring their sum.
  const [pooled] = clusterDetections(remember([]), 0.2)
  assert.equal(pooled[3], 25)
  // Three empty frames after the last face, it is forgotten.
  assert.equal(remember([]).length, 1)
  assert.equal(bestFace(clusterDetections(remember([]), 0.2), 1), null)
})
