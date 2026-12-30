import assert from 'node:assert/strict'
import { register } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'

// estudio-belleza/src/model.ts imports React, the `kunobi` module and the service pictures; these
// tests use its plain functions, so stubs will do.
register(
  `data:text/javascript,${encodeURIComponent(
    `export async function resolve(specifier, context, next) {
      if (specifier === 'react') return { url: 'data:text/javascript,export const useState = () => []; export const useEffect = () => {}', shortCircuit: true }
      if (specifier === 'kunobi') return { url: 'data:text/javascript,export const edit = () => {}; export const useStore = () => {}; export const useStoreStatus = () => {}', shortCircuit: true }
      if (specifier.endsWith('.webp')) return { url: 'data:text/javascript,export default "img"', shortCircuit: true }
      return next(specifier, context)
    }`
  )}`
)
const m = await import(resolve(import.meta.dirname, '../estudio-belleza/src/model.ts'))

const pad = (n) => String(n).padStart(2, '0')
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const ahead = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return key(d)
}
const ERR = { past: 'past', overlap: 'overlap', member: 'member', gone: 'gone', reused: 'reused' }

/** A one-person studio open every day 9 to 19, a $15.000 and a $40.000 service and a $25.000 gift card. */
function studio(mode) {
  return {
    name: 'Test',
    giftLeftover: mode,
    services: {
      corte: { name: 'Corte', duration: 60, price: 1500000, active: 'yes', category: 'unas' },
      masaje: { name: 'Masaje', duration: 60, price: 4000000, active: 'yes', category: 'masajes' },
    },
    hours: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [`h${d}`, { weekday: d, start: '09:00', end: '19:00', member: '' }])),
    team: {},
    absences: {},
    closures: {},
    holidays: {},
    agenda: {},
    requests: {},
    decisions: {},
    payments: {},
    coupons: { g: { code: 'GIFT-ANA', kind: 'fixed', amount: 2500000, percent: 0, maxUses: 0, active: 'yes', until: '', services: '', note: '' } },
  }
}
/** A client's request with the gift card, written as the page writes it. */
function ask(d, owner, id, date, start, service = 'corte') {
  const s = d.services[service]
  const list = JSON.parse(d.requests[owner]?.list ?? '[]')
  list.push({ id, date, start, duration: 60, services: [{ id: service, name: s.name, price: s.price }], member: 'any', coupon: 'GIFT-ANA' })
  d.requests[owner] = { name: owner, phone: '11 2345 6789', list: JSON.stringify(list), busy: '[]' }
}
const turnOf = (d, owner, id) => m.turns(d).find((t) => t.owner === owner && t.id === id)
const confirm = (d, owner, id) => m.applyDecision(d, turnOf(d, owner, id), 'confirmed', { errors: ERR })
const answer = (d, owner, id) => m.readDecisions(d, owner).find((a) => a.id === id)

test('keep mode: a $25.000 card on a $15.000 turn leaves $10.000, then pays $10.000 of the next one', () => {
  const d = studio('keep')
  ask(d, 'ana', 't1', ahead(3), 600)
  const first = turnOf(d, 'ana', 't1')
  assert.equal(first.total, 0)
  assert.deepEqual(first.pricing.card, { mode: 'keep', amount: 2500000, before: 2500000, left: 1000000, lost: 0 })
  confirm(d, 'ana', 't1')
  assert.equal(answer(d, 'ana', 't1').couponOff, 1500000)
  assert.equal(answer(d, 'ana', 't1').cardLeft, 1000000)
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 1000000)
  // Two quick bookings with the same card: the second sees only what the first left.
  ask(d, 'ana', 't2', ahead(4), 600)
  ask(d, 'bea', 't3', ahead(5), 600)
  assert.equal(turnOf(d, 'ana', 't2').total, 500000)
  confirm(d, 'ana', 't2')
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 0)
  // Every client holding the card sees its balance now.
  assert.equal(answer(d, 'ana', 't1').cardLeft, 0)
  const third = turnOf(d, 'bea', 't3')
  assert.equal(third.pricing.couponProblem, 'spent')
  assert.equal(third.total, 1500000)
  assert.ok(third.flags.includes('coupon'))
  confirm(d, 'bea', 't3')
  assert.equal(answer(d, 'bea', 't3').coupon, undefined)
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 0)
})

test('keep mode: the balance never goes below zero, even on a dearer turn', () => {
  const d = studio('keep')
  ask(d, 'ana', 't1', ahead(3), 600, 'masaje')
  const t = turnOf(d, 'ana', 't1')
  assert.equal(t.pricing.coupon.discount, 2500000)
  assert.equal(t.total, 1500000)
  confirm(d, 'ana', 't1')
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 0)
  // An answer saved without what it took counts as the whole card.
  assert.deepEqual(m.cardBalance({ amount: 2500000 }, [{ off: null }], 'keep'), { used: 1, spent: 2500000, left: 0 })
  assert.equal(m.cardBalance({ amount: 2500000 }, [{ off: 3000000 }], 'keep').left, 0)
})

test('a cancelled turn, one the client called off and a no-show give the amount back', () => {
  const d = studio('keep')
  ask(d, 'ana', 't1', ahead(3), 600)
  confirm(d, 'ana', 't1')
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 1000000)
  // The studio cancels it.
  m.applyDecision(d, turnOf(d, 'ana', 't1'), 'cancelled', { errors: ERR })
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 2500000)
  // A refused request never took anything.
  ask(d, 'ana', 't2', ahead(4), 600)
  m.applyDecision(d, turnOf(d, 'ana', 't2'), 'declined', { errors: ERR })
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 2500000)
  // The client calls off a confirmed turn; the studio takes note.
  ask(d, 'ana', 't3', ahead(5), 600)
  confirm(d, 'ana', 't3')
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 1000000)
  const row = d.requests.ana
  row.list = JSON.stringify(JSON.parse(row.list).map((b) => (b.id === 't3' ? { ...b, cancelledAt: new Date().toISOString() } : b)))
  m.recordWithdrawal(d, 'ana', 't3', { gone: 'gone', past: 'past' })
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 2500000)
  // A past turn marked «No vino».
  d.decisions.bea = { items: JSON.stringify([{ id: 'p1', state: 'confirmed', date: ahead(-2), start: 600, duration: 60, services: 'corte', asked: 'any', total: 0, coupon: 'GIFT-ANA', couponOff: 1500000 }]) }
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 1000000)
  m.markNoShow(d, 'bea', 'p1', true, { gone: 'gone', future: 'future' })
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 2500000)
})

test('once mode: the card pays one turn and what is left is lost', () => {
  const d = studio('once')
  ask(d, 'ana', 't1', ahead(3), 600)
  ask(d, 'ana', 't2', ahead(4), 600)
  const first = turnOf(d, 'ana', 't1')
  assert.equal(first.total, 0)
  assert.deepEqual(first.pricing.card, { mode: 'once', amount: 2500000, before: 2500000, left: 0, lost: 1000000 })
  confirm(d, 'ana', 't1')
  assert.equal(answer(d, 'ana', 't1').cardLeft, 0)
  const second = turnOf(d, 'ana', 't2')
  assert.equal(second.pricing.couponProblem, 'spent')
  assert.equal(second.total, 1500000)
  // Cancelled, the card can be used again, whole.
  m.applyDecision(d, turnOf(d, 'ana', 't1'), 'cancelled', { errors: ERR })
  assert.equal(m.cardLeft(d, 'GIFT-ANA'), 2500000)
  assert.equal(turnOf(d, 'ana', 't2').total, 0)
})

test('the studio confirms at the price it saw: a card spent meanwhile changes the total', () => {
  const d = studio('keep')
  ask(d, 'ana', 't1', ahead(3), 600)
  ask(d, 'bea', 't2', ahead(3), 720)
  const seen = turnOf(d, 'bea', 't2')
  confirm(d, 'ana', 't1')
  assert.notEqual(turnOf(d, 'bea', 't2').total, seen.total)
})

test('a client cannot write a balance: what their row says is never read', () => {
  const d = studio('keep')
  ask(d, 'ana', 't1', ahead(3), 600)
  const list = JSON.parse(d.requests.ana.list)
  list[0].cardLeft = 99999999
  list[0].couponOff = 0
  d.requests.ana.list = JSON.stringify(list)
  assert.equal(turnOf(d, 'ana', 't1').pricing.card.before, 2500000)
  // Percent codes keep their own limit of uses.
  d.coupons.p = { code: 'DIEZ', kind: 'percent', percent: 10, amount: 0, maxUses: 1, active: 'yes', until: '', services: '', note: '' }
  assert.equal(m.pricingOf(d, { date: ahead(3), services: [{ id: 'corte' }], coupon: 'DIEZ' }, () => [{ off: 150000 }]).couponProblem, 'used')
})

test('holidays: national ones are closed until the owner says she opens', () => {
  const d = studio('keep')
  const now = new Date(2026, 11, 28, 10, 0)
  const list = m.holidays(d, '2026-12-28', '2027-12-31')
  assert.deepEqual(list.map((h) => h.date), ['2027-01-01', '2027-03-24', '2027-04-02', '2027-05-01', '2027-05-25', '2027-06-20', '2027-07-09', '2027-12-08', '2027-12-25'])
  assert.equal(list[0].key, 'newYear')
  assert.equal(list[0].open, null)
  const hint = m.dayHints(d, ['2027-01-01', '2027-01-02'], ['corte'], 60, 'any', now)
  assert.deepEqual(hint[0], { kind: 'closed', reason: '', holiday: 'newYear' })
  assert.notEqual(hint[1].kind, 'closed')
  assert.deepEqual(m.freeSlots(d, '2027-01-01', ['corte'], 60, 'any', now), [])
  assert.equal(m.hoursOn(d, '2027-01-01'), null)
  // «Sí, abro»: a normal day.
  d.holidays['2027-01-01'] = { open: 'yes' }
  assert.ok(m.freeSlots(d, '2027-01-01', ['corte'], 60, 'any', now).length > 0)
  assert.equal(m.hoursOn(d, '2027-01-01'), '09:00–19:00')
  // «No»: closed again; taken off the list: a normal day.
  d.holidays['2027-01-01'] = { open: 'no' }
  assert.equal(m.dayHints(d, ['2027-01-01'], ['corte'], 60, 'any', now)[0].kind, 'closed')
  d.holidays['2027-01-01'] = { removed: 'yes' }
  assert.equal(m.holidays(d, '2027-01-01', '2027-01-01')[0].removed, true)
  assert.ok(m.freeSlots(d, '2027-01-01', ['corte'], 60, 'any', now).length > 0)
})

test('holidays: the owner adds her own, and a request on a closed holiday is flagged', () => {
  const d = studio('keep')
  const now = new Date(2026, 11, 28, 10, 0)
  d.holidays['2027-01-06'] = { name: 'Día de Reyes', open: 'no' }
  // A row without a name or with a date that does not exist means nothing.
  d.holidays['2027-01-07'] = { open: 'no' }
  d.holidays['2027-02-30'] = { name: 'Nada', open: 'no' }
  const own = m.holidays(d, '2027-01-02', '2027-03-01')
  assert.deepEqual(own.map((h) => [h.date, h.key, h.name]), [['2027-01-06', '', 'Día de Reyes']])
  assert.deepEqual(m.dayHints(d, ['2027-01-06', '2027-01-07'], ['corte'], 60, 'any', now).map((h) => h.kind === 'closed' && h.reason), ['Día de Reyes', false])
  // A client that writes a request on a closed holiday anyway: the studio sees it is out of hours.
  ask(d, 'ana', 't1', '2027-01-06', 600)
  assert.ok(turnOf(d, 'ana', 't1').flags.includes('outsideHours'))
})

test('the 2026 list matches the official calendar, one day each, in order', () => {
  const dates = m.NATIONAL_HOLIDAYS.map(([date]) => date)
  assert.deepEqual(dates, [...dates].sort())
  assert.equal(new Set(dates).size, dates.length)
  for (const date of dates) assert.ok(m.isDay(date), date)
  assert.equal(dates.filter((x) => x.startsWith('2026-')).length, 20)
  // Movable 2026 holidays as the decree set them.
  for (const x of ['2026-06-15', '2026-08-17', '2026-10-12', '2026-11-23']) assert.ok(dates.includes(x), x)
})
