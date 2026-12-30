import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as c from '../el-live-de-nico/src/classroom.ts'
import * as m from '../el-live-de-nico/src/math.ts'
import * as r from '../el-live-de-nico/src/report.ts'
import * as cu from '../el-live-de-nico/src/custom.ts'
import * as ro from '../el-live-de-nico/src/round.ts'
import * as te from '../el-live-de-nico/src/teacher.ts'

const SEEDS = Array.from({ length: 200 }, (_, i) => (i * 2654435761) >>> 0)
const LEVELS = ['inicial', 'medio', 'desafio']

/* ---------- math ---------- */

/**
 * What a label is worth, read as a student reads it, with the usual precedence:
 * sum = quotient (('+' | '−') quotient)*; quotient = signed ('/' signed)?; signed = '−' signed | '√' number | 'π' | number.
 */
function valueOf(label) {
  const tokens = label.match(/\d+(,\d+)?|\S/g)
  let at = 0
  const number = () => {
    const t = tokens[at++]
    assert.match(t ?? '', /^\d+(,\d{1,2})?$/, `cannot read ${label}`)
    return Number(t.replace(',', '.'))
  }
  const signed = () => {
    if (tokens[at] === '−') return at++, -signed()
    if (tokens[at] === '√') return at++, Math.sqrt(number())
    if (tokens[at] === 'π') return at++, Math.PI
    return number()
  }
  const quotient = () => {
    const a = signed()
    return tokens[at] === '/' ? (at++, a / signed()) : a
  }
  let value = quotient()
  while (tokens[at] === '−' || tokens[at] === '+') value = tokens[at++] === '−' ? value - quotient() : value + quotient()
  assert.equal(at, tokens.length, `cannot read ${label}`)
  return value
}

/** Solves every lock from what the students see, never from `answer`. */
const solvers = {
  wifi([list, rule]) {
    assert.equal(rule.order, 'asc')
    const pairs = list.symbols.map((id, i) => ({ id, v: valueOf(list.numbers[i]) })).sort((a, b) => a.v - b.v)
    assert.equal(new Set(list.symbols).size, 5)
    for (let i = 1; i < 5; i++) assert.ok(pairs[i].v - pairs[i - 1].v >= 0.05 - 1e-9, `tie in ${list.numbers}`)
    return pairs.map((p) => p.id)
  },
  aro([ring, bottle]) {
    return (bottle.bottleCm * ring.ringShadowCm) / bottle.bottleShadowCm
  },
  monitor([graph, goal]) {
    const slope = (graph.s2 - graph.s1) / (graph.d2 - graph.d1)
    const start = graph.s1 - slope * graph.d1
    return (goal.target - start) / slope
  },
  merch([one, two, asked]) {
    const det = one.shirts * two.caps - two.shirts * one.caps
    assert.notEqual(det, 0)
    const shirt = (one.total * two.caps - two.total * one.caps) / det
    const cap = (one.shirts * two.total - two.shirts * one.total) / det
    return asked?.ask === 'gorra' ? cap : shirt
  },
  sorteo([rules, question]) {
    let total = 1
    for (let i = 0; i < question.length; i++) total *= rules.repeat ? rules.symbols : rules.symbols - i
    if (question.ask === 'count') return total
    assert.equal(question.ask, 'chance')
    return (100 * question.codes) / total
  },
  stats([first, last]) {
    const all = [...first.views, ...last.views].sort((a, b) => a - b)
    assert.equal(all.length, 7)
    assert.equal(first.ask, last.ask)
    return first.ask === 'median' ? all[3] : all.reduce((a, b) => a + b, 0) / 7
  },
}

const solveFromFacts = (locks) => locks.map((l) => solvers[l.lock](l.parts.map((p) => p.facts)))
const lockOf = (seed, level, id) => m.makeLocks(seed, level, 'ENVIVO').find((l) => l.lock === id)

test('math: the test reads labels with the usual precedence', () => {
  assert.equal(valueOf('−π − 1'), -Math.PI - 1)
  assert.equal(valueOf('1 − π'), 1 - Math.PI)
  assert.equal(valueOf('π − 1'), Math.PI - 1)
  assert.equal(valueOf('−9/4'), -2.25)
  assert.equal(valueOf('−√2'), -Math.SQRT2)
  assert.equal(valueOf('−2,25'), -2.25)
})

test('math: six locks, deterministic, varied across teams', () => {
  const a = m.makeLocks(42, 'medio', 'ENVIVO'),
    b = m.makeLocks(42, 'medio', 'ENVIVO')
  assert.deepEqual(a, b)
  assert.deepEqual(a.map((l) => l.lock), [...m.LOCKS])
  const answers = new Set(SEEDS.slice(0, 40).map((s) => JSON.stringify(m.makeLocks(s, 'medio', 'ENVIVO').map((l) => l.answer.value))))
  assert.ok(answers.size >= 38)
  assert.equal(m.teamSeed(7, 'rojo'), m.teamSeed(7, 'rojo'))
  assert.notEqual(m.teamSeed(7, 'rojo'), m.teamSeed(7, 'azul'))
  assert.notEqual(m.teamSeed(7, 'rojo'), m.teamSeed(8, 'rojo'))
})

test('math: each lock gives different teams different answers', () => {
  for (const level of LEVELS)
    for (const id of m.LOCKS) {
      const seen = new Set(SEEDS.map((s) => JSON.stringify(lockOf(s, level, id).answer.value)))
      assert.ok(seen.size >= 20, `${id} ${level}: only ${seen.size} different answers`)
    }
})

test('math: every lock, level and seed has a well-formed answer that the parts determine', () => {
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const locks = m.makeLocks(seed, level, 'ENVIVO')
      for (const l of locks) {
        assert.ok(l.parts.length >= 2, `${l.lock} ${seed}`)
        l.parts.forEach((p, i) => assert.deepEqual([p.lock, p.part], [l.lock, i]))
        if (l.answer.kind === 'number') assert.ok(Number.isFinite(l.answer.value) && Math.abs(l.answer.value * 10 - Math.round(l.answer.value * 10)) < 1e-9)
      }
      const solved = solveFromFacts(locks)
      locks.forEach((l, i) => {
        if (l.answer.kind === 'order') assert.deepEqual(solved[i], l.answer.value, `${l.lock} ${level} ${seed}`)
        else assert.ok(Math.abs(solved[i] - l.answer.value) < 1e-9, `${l.lock} ${level} ${seed}: ${solved[i]} vs ${l.answer.value}`)
      })
      assert.equal(locks.map((l) => l.piece).join(''), 'ENVIVO')
    }
})

test('math: the door word is cut into six pieces that give it back', () => {
  for (const word of ['ENVIVO', 'TRANSMISION', 'en vivo ya']) {
    const pieces = m.makeLocks(1, 'medio', word).map((l) => l.piece)
    assert.equal(pieces.join(''), word.replace(/ /g, '').toUpperCase())
    const lengths = pieces.map((p) => p.length)
    assert.ok(Math.min(...lengths) >= 1 && Math.max(...lengths) - Math.min(...lengths) <= 1, `${word}: ${lengths}`)
  }
})

test('math: a door word too short for six pieces is refused', () => {
  for (const word of ['VIVO', 'en vi', '', 'CANCIO\u0301N'.slice(0, 5)]) assert.throws(() => m.makeLocks(1, 'medio', word), /6/, word)
  // Six code points, but five characters once the accent is joined to its letter.
  assert.throws(() => m.makeLocks(1, 'medio', 'MAGI\u0301A'), /6/)
  assert.throws(() => m.makeClassLocks(1, ['rojo'], 'medio', 'VIVO'), /6/)
  const pieces = m.makeLocks(1, 'medio', 'CANCIO\u0301N').map((l) => l.piece)
  assert.deepEqual(pieces, ['C', 'A', 'N', 'C', 'I', '\u00d3N'])
})

test('math: no two teams of a class share an answer to the same lock', () => {
  const teams = ['rojo', 'azul', 'verde', 'lila', 'oro', 'cian', 'rosa', 'gris']
  for (const level of LEVELS)
    for (const seed of SEEDS)
      for (let n = 1; n <= teams.length; n++) {
        const names = teams.slice(0, n)
        const room = m.makeClassLocks(seed, names, level, 'ENVIVO')
        assert.deepEqual(Object.keys(room), names)
        m.LOCKS.forEach((lock, i) => {
          const answers = names.map((t) => JSON.stringify(room[t][i].answer.value))
          assert.equal(new Set(answers).size, n, `${lock} ${level} seed ${seed}, ${n} teams: ${answers}`)
        })
        if (n === teams.length) {
          assert.deepEqual(m.makeClassLocks(seed, names, level, 'ENVIVO'), room)
          // The first team never needs re-salting, so it plays its own seed.
          assert.deepEqual(room.rojo, m.makeLocks(m.teamSeed(seed, 'rojo'), level, 'ENVIVO'))
        }
      }
  assert.throws(() => m.makeClassLocks(1, Array.from({ length: 200 }, (_, i) => `t${i}`), 'inicial', 'ENVIVO'), /different answers/)
})

test('math: numbers stay inside what a classroom can handle', () => {
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const by = Object.fromEntries(m.makeLocks(seed, level, 'ENVIVO').map((l) => [l.lock, l]))
      // Without a unit, "1.250" would read as a decimal, so those answers never reach four digits.
      for (const id of ['sorteo', 'stats']) assert.ok(by[id].answer.value > 0 && by[id].answer.value < 1000, `${id} ${seed}`)

      const numbers = by.wifi.parts[0].facts.numbers
      const negatives = numbers.filter((n) => valueOf(n) < 0).length
      assert.ok(level === 'inicial' ? negatives === 0 : negatives >= 1, `${level} ${numbers}`)
      assert.ok(numbers.filter((n) => /[√π]/.test(n)).length >= 2, `${numbers}`)
      assert.notDeepEqual(by.wifi.parts[0].facts.symbols, by.wifi.answer.value)

      const H = by.aro.answer.value
      assert.ok(Number.isInteger(H) && H >= 100 && H <= 220)
      assert.ok(Object.values({ ...by.aro.parts[0].facts, ...by.aro.parts[1].facts }).every(Number.isInteger))

      const g = by.monitor.parts[0].facts
      const day = by.monitor.answer.value
      assert.ok([g.d1, g.d2, g.s1, g.s2, by.monitor.parts[1].facts.target, day].every(Number.isInteger))
      assert.ok(g.d1 < g.d2 && day > g.d2 && g.maxDay >= g.d2 && g.maxDay < day, `monitor ${seed}`)
      assert.ok(g.maxSubs >= g.s2)

      const [one, two, asked] = by.merch.parts.map((p) => p.facts)
      assert.equal(by.merch.parts.length, level === 'inicial' ? 2 : 3)
      for (const c of [one, two]) assert.ok([c.shirts, c.caps].every((k) => Number.isInteger(k) && k >= 1 && k <= 4) && c.total % 100 === 0)
      assert.ok(by.merch.answer.value % 100 === 0 && by.merch.answer.value > 0)
      if (asked) assert.ok(['remera', 'gorra'].includes(asked.ask))

      const views = by.stats.parts.flatMap((p) => p.facts.views).sort((a, b) => a - b)
      assert.ok(views.every((v) => Number.isInteger(v) && v > 0))
      assert.ok(views[6] >= 2 * views[5], `no clear outlier in ${views}`)
      assert.equal(by.stats.parts[0].facts.ask, level === 'medio' ? 'mean' : 'median')
    }
})

/** The ways a student in Argentina would write a right answer. */
function typed({ value, unit }) {
  const comma = String(value).replace('.', ',')
  const out = [String(value), comma, ` ${comma} `]
  if (unit === 'cm') out.push(`${value} cm`, `${String(value / 100).replace('.', ',')} m`)
  if (unit === 'peso') out.push(`$${value}`, `$ ${value.toLocaleString('de-DE')}`, `${value} pesos`)
  if (unit === 'dia') out.push(`día ${value}`, `${value} días`)
  return out.concat(typedEn({ value, unit }))
}

/** The ways a student reading the page in English would write a right answer. */
function typedEn({ value, unit }) {
  const out = [String(value)]
  if (unit === 'cm') out.push(`${value} centimeters`, `${value / 100} m`, `${value / 100} meters`, `${value / 100} metres`)
  if (unit === 'peso') out.push(`$${value.toLocaleString('en-US')}`, value.toLocaleString('en-US'), `$${value.toLocaleString('en-US')}.00`)
  if (unit === 'dia') out.push(`day ${value}`, `the day ${value}`, `${value} days`)
  return out
}

test('math: every generated answer is accepted as typed, and a near miss is not', () => {
  for (const level of LEVELS)
    for (const seed of SEEDS)
      for (const l of m.makeLocks(seed, level, 'ENVIVO')) {
        const a = l.answer
        if (a.kind === 'order') {
          assert.ok(m.checkAnswer(a, a.value.join(' ')))
          assert.ok(m.checkAnswer(a, a.value.join(', ').toUpperCase()))
          assert.ok(!m.checkAnswer(a, [...a.value].reverse().join(' ')))
          assert.ok(!m.checkAnswer(a, a.value.slice(1).join(' ')))
        } else {
          for (const t of typed(a)) assert.ok(m.checkAnswer(a, t), `${l.lock} ${a.value}: ${t}`)
          for (const near of [a.value + 1, a.value - 0.1, a.value * 10]) assert.ok(!m.checkAnswer(a, near.toFixed(1)), `${l.lock} ${a.value}: ${near}`)
        }
      }
})

test('math: answers as students type them', () => {
  const cm = { kind: 'number', value: 180, unit: 'cm', tolerance: 0 }
  for (const t of ['180', ' 180 ', '180cm', '180 cm', '1,8 m', '1.8m', '1,80 metros', '180 CM.', '180 centimeters', '180 centimetres', '1.8 meters', '1.8 metres', '1.8 meter']) assert.ok(m.checkAnswer(cm, t), t)
  for (const t of ['180 meters', '1.8 centimeters', '180 feet']) assert.ok(!m.checkAnswer(cm, t), t)
  for (const t of ['18', '181', '', 'ciento ochenta', '1,8', '180 m', '$180', '180%', '180 pesos', '1 80']) assert.ok(!m.checkAnswer(cm, t), t)
  const peso = { kind: 'number', value: 4500, unit: 'peso', tolerance: 0 }
  for (const t of ['4500', '$4500', '$ 4.500', '4.500', '4500,0', '$4.500,00', '4500$', '4500 $', '4 500', '$ 4 500', '4 500 pesos', '4\u00a0500']) assert.ok(m.checkAnswer(peso, t), t)
  // A comma or a dot before exactly three digits groups thousands in money, in any language.
  for (const t of ['4,500', '$4,500', '$4,500.00', '4,500 pesos', '$ 4,500']) assert.ok(m.checkAnswer(peso, t), t)
  for (const t of ['4.5', '4,5', '45.00', '4500 cm', '$', '-4500', '45 00', '4 50', '4 5000', '4.500.00', '4,500,00', '4,50', '4.50']) assert.ok(!m.checkAnswer(peso, t), t)
  const bigPeso = { kind: 'number', value: 12500, unit: 'peso', tolerance: 0 }
  for (const t of ['12,500', '12.500', '$12,500', '$ 12.500,00', '12 500']) assert.ok(m.checkAnswer(bigPeso, t), t)
  assert.ok(m.checkAnswer({ kind: 'number', value: 1234567, unit: 'peso', tolerance: 0 }, '1,234,567'))
  const pct = { kind: 'number', value: 0.8, unit: null, tolerance: 0 }
  for (const t of ['0,8', '0.8', '4/5', '.8', '0,8%', '0,8 %']) assert.ok(m.checkAnswer(pct, t), t)
  for (const t of ['8', '-0,8', '4/0', '0,8,0', '8e-1', '0,80001']) assert.ok(!m.checkAnswer(pct, t), t)
  const day = { kind: 'number', value: 12, unit: 'dia', tolerance: 0 }
  for (const t of ['12', 'Día 12', 'el día 12', '12 dias', 'day 12', 'Day 12', 'the day 12', '12 days', '12 day']) assert.ok(m.checkAnswer(day, t), t)
  for (const t of ['day', '12 cm days', 'day 21']) assert.ok(!m.checkAnswer(day, t), t)
  for (const t of ['12 cm', '21', 'día']) assert.ok(!m.checkAnswer(day, t), t)
  // A bare article or a leading equals sign, as a student writes the result of a calculation.
  for (const t of ['el 12', 'the 12', 'El 12', '= 12', '=12']) assert.ok(m.checkAnswer(day, t), t)
  for (const t of ['= 180', '=180 cm', 'el 1,8 m']) assert.ok(m.checkAnswer(cm, t), t)
  for (const t of ['= $4.500', 'el $4500']) assert.ok(m.checkAnswer(peso, t), t)
  for (const t of ['el', '=', 'la 13', '== 12', 'el el 12', 'elmo 12']) assert.ok(!m.checkAnswer(day, t), t)
  const views = { kind: 'number', value: 250, unit: null, tolerance: 0 }
  for (const t of ['250', '250 mil', '250mil', '250 MIL', '250 mil vistas', '250 vistas', '250 mil visualizaciones']) assert.ok(m.checkAnswer(views, t), t)
  for (const t of ['250 millones', '250000', 'mil', '250 mil cm', '250 mil pesos', '25 mil', '250 milvistas x']) assert.ok(!m.checkAnswer(views, t), t)
  assert.ok(!m.checkAnswer(day, '12 mil'), 'only unit-less answers are in thousands')
  const big = { kind: 'number', value: 4.5, unit: null, tolerance: 0 }
  assert.ok(m.checkAnswer(big, '4.500'), 'a dot is decimal unless the answer is money')
  assert.deepEqual(m.parseAnswer(' 3/4 '), { num: 0.75, tokens: ['3', '4'] })
  assert.deepEqual(m.parseAnswer('Rayo, luna'), { tokens: ['rayo', 'luna'] })
  assert.ok(m.checkDoor('ENVIVO', ' en vivo ') && m.checkDoor('ENVIVO', 'envivó') && !m.checkDoor('ENVIVO', 'envio'))
  assert.ok(!m.checkDoor('ENVIVO', ''))
})

/* ---------- classroom ---------- */

const TEAMS = ['turbo', 'pixel', 'glitch', 'combo', 'turno', 'spawn', 'lag', 'crew']
const player = (i, team = null, tries = []) => ({ id: `u${String(i).padStart(2, '0')}`, name: `N${i}`, ch: 0, team, spot: '', tries, joined: i })
const crowd = (n, team = () => null) => Array.from({ length: n }, (_, i) => player(i, team(i)))
const stateOf = (players, extra = {}) => ({ ...Object.fromEntries(players.map((p) => [`p.${p.id}`, p])), ...extra })
const sizes = (teams) => Object.values(teams).map((ids) => ids.length)
const stageWith = (teams, extra = {}) => ({ phase: 'play', n: 1, seed: 7, startedAt: 1_000_000, pausedAt: null, pausedTotal: 0, teams, endedAt: null, seats: teams, ...extra })

/** Every player sits in exactly one team, and `moved` lists exactly those whose team differs from their choice. */
function checkProposal(players, { teams, moved }) {
  assert.deepEqual(Object.values(teams).flat().sort(), players.map((p) => p.id).sort())
  const now = Object.fromEntries(Object.entries(teams).flatMap(([t, ids]) => ids.map((id) => [id, t])))
  const changed = players.filter((p) => now[p.id] !== p.team).map((p) => ({ id: p.id, from: p.team, to: now[p.id] }))
  assert.deepEqual([...moved].sort((a, b) => (a.id < b.id ? -1 : 1)), changed)
}

test('classroom: room keys', () => {
  assert.equal(c.playerKey('a'), 'p.a')
  assert.equal(c.solvedKey(2, 'turbo', 'aro', 'u01'), 'solved.2.turbo.aro.u01')
  assert.equal(c.hintKey(2, 'turbo', 1), 'hint.2.turbo.1')
  assert.equal(c.doneKey(2, 'turbo', 'u01'), 'done.2.turbo.u01')
})

test('classroom: readers ignore junk and keep a stable order', () => {
  const state = stateOf([player(2), player(1)], { 'p.x': null, 'p.y': { name: '  ' }, 'p.z': { name: 'Zoe', tries: 'no' }, stage: 'x' })
  assert.deepEqual(c.playersIn(state).map((p) => p.id), ['z', 'u01', 'u02'])
  assert.deepEqual(c.playersIn(state)[0].tries, [])
  assert.equal(c.playersIn(state)[0].team, null)
  assert.deepEqual(c.playersIn(state, ['u02']).map((p) => p.id), ['u02'])
  // Another student's value is written by them: an emote or round this page never writes is left out.
  const odd = (v) => c.playersIn({ 'p.a': { name: 'Ana', ...v } })[0]
  for (const emote of [5, 'e1', { e: 5, at: 1 }, { e: 'e1' }, { e: 'e1', at: Infinity }]) assert.equal(odd({ emote }).emote, undefined)
  assert.deepEqual(odd({ emote: { e: 'e1', at: 7, x: 1 } }).emote, { e: 'e1', at: 7 })
  assert.equal(odd({ round: '2' }).round, undefined)
  assert.equal(odd({ round: 2 }).round, 2)
  assert.equal(c.stageIn(state), null)
  assert.equal(c.configIn(state), null)
  assert.deepEqual(c.movesIn(state), {})
  assert.deepEqual(c.grantIn({ grant: { turbo: 2, pixel: -1, lag: 'a' } }), { turbo: 2 })
  const stage = stageWith({ turbo: ['u01'] })
  assert.deepEqual(c.stageIn({ stage }), stage)
  const config = { level: 'medio', minutes: 20, teamCount: 6 }
  assert.deepEqual(c.configIn({ config }), config)
})

test('classroom: tries are capped and cut, dropping earlier rounds first', () => {
  const t = (n, at) => ({ n, lock: 'aro', answer: '1', ok: false, at })
  const before = { ...player(1), tries: [t(2, 0), ...Array.from({ length: 29 }, (_, i) => t(1, i + 1))] }
  const after = c.addAttempt(before, t(2, 100))
  assert.equal(c.MAX_TRIES, 30)
  assert.equal(after.tries.length, 30)
  assert.equal(after.tries.filter((x) => x.n === 2).length, 2)
  assert.equal(before.tries.length, 30)
  assert.equal(after.name, before.name)
  assert.equal(c.MAX_ANSWER, 24)
  assert.equal(c.addAttempt(player(1), { ...t(1, 1), answer: ` ${'x'.repeat(500)}` }).tries[0].answer, 'x'.repeat(24))
})

test('classroom: every wrong try costs, however long the log', () => {
  const t = (ok, at, n = 1) => ({ n, lock: 'wifi', answer: '1', ok, at })
  const stage = stageWith({ turbo: ['u01'] })
  const misses = (p) => c.missesOf('turbo', c.playersIn(stateOf([p])), stage)
  let p = player(1)
  for (let i = 0; i < 31; i++) p = c.addAttempt(p, t(false, i))
  assert.equal(p.tries.length, c.MAX_TRIES)
  assert.equal(misses(p), 31)
  for (let i = 0; i < 5; i++) p = c.addAttempt(p, t(true, 100 + i))
  assert.equal(misses(p), 31)
  // The newest right try stays in the log, and only one of them: older ones go first.
  assert.deepEqual(p.tries.filter((x) => x.ok).map((x) => x.at), [104])
  p = c.addAttempt(p, t(false, 200))
  assert.equal(misses(p), 32)
  assert.equal(p.tries.filter((x) => x.ok).length, 0)
  // A log longer than the cap is sliced when read; the count is not.
  const long = { ...p, tries: [...p.tries, ...p.tries], miss: { n: 1, count: 70 } }
  assert.equal(c.playersIn(stateOf([long]))[0].tries.length, c.MAX_TRIES)
  assert.equal(misses(long), 70)
  // A new round starts the count again.
  p = c.addAttempt(p, t(false, 300, 2))
  assert.deepEqual(p.miss, { n: 2, count: 1 })
  assert.equal(misses(p), 0)
  assert.equal(misses({ ...p, miss: { n: 1, count: -3 } }), 0)
})

test('classroom: a full class at its worst stays under 200 KB of room state', () => {
  const ids = Array.from({ length: 40 }, (_, i) => `participant-${String(i).padStart(2, '0')}-0123456789abcdef`)
  const teams = Object.fromEntries(TEAMS.map((team, i) => [team, ids.slice(i * 5, i * 5 + 5)]))
  const at = 1_766_900_000_000
  const state = {
    stage: stageWith(teams, { n: 99, seed: 4294967295, startedAt: at, pausedAt: at, pausedTotal: 3_600_000, endedAt: at }),
    config: { level: 'desafio', minutes: 90, teamCount: 8 },
    moves: Object.fromEntries(ids.map((id) => [id, 'glitch'])),
    grant: Object.fromEntries(TEAMS.map((team) => [team, 9])),
  }
  ids.forEach((id, i) => {
    let p = { ...player(i, 'glitch'), id, name: 'N'.repeat(16), spot: 'monitor', emote: { e: 'wave', at }, joined: at }
    for (let k = 0; k < 40; k++) p = c.addAttempt(p, { n: 99, lock: 'monitor', answer: 'x'.repeat(60), ok: false, at })
    state[c.playerKey(id)] = p
    for (const lock of m.LOCKS) state[c.solvedKey(99, TEAMS[Math.floor(i / 5)], lock, id)] = { by: id, at, tries: 30 }
  })
  const bytes = Buffer.byteLength(JSON.stringify(state))
  assert.ok(bytes < 200 * 1024, `${bytes} bytes`)
})

test('classroom: teamOf uses the lobby choice, the organizer move, then the frozen roster', () => {
  const players = [player(1, 'pixel')]
  const playing = stageWith({ turbo: ['u01'] })
  assert.equal(c.teamOf('u01', null, {}, players), 'pixel')
  assert.equal(c.teamOf('u01', null, { u01: 'lag' }, players), 'lag')
  assert.equal(c.teamOf('u01', { ...playing, phase: 'lobby' }, {}, players), 'pixel')
  for (const phase of ['play', 'paused', 'end']) assert.equal(c.teamOf('u01', { ...playing, phase }, { u01: 'lag' }, players), 'turbo')
  assert.equal(c.teamOf('u09', playing, { u09: 'lag' }, players), null)
  assert.equal(c.teamOf('u09', null, {}, players), null)
})

test('classroom: 30 students in 6 teams all land in range, and two windows agree', () => {
  const ids = TEAMS.slice(0, 6)
  for (const players of [crowd(30), crowd(30, () => 'turbo'), crowd(30, (i) => ids[i % 2]), crowd(30, (i) => (i < 9 ? 'lag' : ids[i % 6]))]) {
    const proposal = c.proposeTeams(players, 6, TEAMS)
    checkProposal(players, proposal)
    assert.deepEqual(Object.keys(proposal.teams), ids)
    assert.ok(sizes(proposal.teams).every((n) => n >= 3 && n <= 6), `${sizes(proposal.teams)}`)
    assert.deepEqual(c.proposeTeams([...players].reverse(), 6, TEAMS), proposal)
  }
  assert.deepEqual(sizes(c.proposeTeams(crowd(30), 6, TEAMS).teams), [5, 5, 5, 5, 5, 5])
  assert.equal(c.proposeTeams(crowd(30, () => 'turbo'), 6, TEAMS).moved.length, 24)
})

test('classroom: every class size from 6 to 40 gets teams of 3 to 6, whatever was chosen', () => {
  for (let n = 6; n <= 40; n++)
    for (let count = 2; count <= 8; count++)
      for (const players of [crowd(n), crowd(n, () => 'pixel'), crowd(n, (i) => TEAMS[(i * 7) % count])]) {
        const proposal = c.proposeTeams(players, count, TEAMS)
        checkProposal(players, proposal)
        assert.ok(sizes(proposal.teams).every((s) => s >= 3 && s <= 6), `${n} in ${count}: ${sizes(proposal.teams)}`)
      }
})

test('classroom: proposeTeams moves the fewest people', () => {
  const seven = crowd(11, (i) => (i < 7 ? 'turbo' : 'pixel'))
  const one = c.proposeTeams(seven, 2, TEAMS)
  checkProposal(seven, one)
  assert.deepEqual(one.moved, [{ id: 'u06', from: 'turbo', to: 'pixel' }])
  // Seven in the whole class cannot stay together: the other team needs three.
  assert.equal(c.proposeTeams(crowd(7, () => 'turbo'), 2, TEAMS).moved.length, 3)
  // Valid choices stay, even with fewer teams used than the teacher asked for.
  const fine = crowd(12, (i) => (i < 6 ? 'turbo' : 'pixel'))
  assert.deepEqual(c.proposeTeams(fine, 4, TEAMS).moved, [])
  // A team the teacher no longer shows is emptied.
  const gone = crowd(10, (i) => (i < 5 ? 'turbo' : 'crew'))
  assert.equal(c.proposeTeams(gone, 2, TEAMS).moved.length, 5)
})

test('classroom: proposeTeams says when and why the asked number of teams was not used', () => {
  const of = (players, count) => {
    const { teams, teamCount, reason } = c.proposeTeams(players, count, TEAMS)
    assert.equal(teamCount, Object.keys(teams).length)
    return [teamCount, reason]
  }
  const two = crowd(12, (i) => (i < 6 ? 'turbo' : 'pixel'))
  assert.deepEqual(of(two, 4), [2, 'keptChoices'])
  assert.deepEqual(of(two, 2), [2, null])
  assert.deepEqual(of(crowd(12), 4), [4, null])
  assert.deepEqual(of(crowd(12), 8), [4, 'sizeLimits'])
  assert.deepEqual(of(crowd(30), 2), [5, 'sizeLimits'])
  assert.deepEqual(of(crowd(4), 4), [1, 'sizeLimits'])
  assert.deepEqual(of(crowd(4), 1), [1, null])
})

test('classroom: under six students play as one team', () => {
  for (const players of [crowd(1), crowd(4), crowd(5, (i) => (i < 3 ? 'pixel' : 'turbo'))]) {
    const proposal = c.proposeTeams(players, 4, TEAMS)
    checkProposal(players, proposal)
    assert.equal(Object.keys(proposal.teams).length, 1)
  }
  assert.deepEqual(Object.keys(c.proposeTeams(crowd(5, (i) => (i < 3 ? 'pixel' : 'turbo')), 4, TEAMS).teams), ['pixel'])
  assert.deepEqual(c.proposeTeams([], 4, TEAMS), { teams: {}, moved: [], teamCount: 0, reason: null })
})

test('classroom: a latecomer joins the smallest team that is there', () => {
  const stage = stageWith({ turbo: ['a', 'b', 'c', 'd'], pixel: ['e', 'f', 'g'], lag: ['h', 'i', 'j'] })
  assert.equal(c.latecomerTeam(stage, { turbo: ['a', 'b'], pixel: ['e', 'f', 'g'], lag: ['h', 'i', 'j'] }), 'turbo')
  assert.equal(c.latecomerTeam(stage, stage.teams), 'lag')
  assert.equal(c.latecomerTeam(stage, { turbo: ['a'], pixel: ['e', 'f'] }), 'turbo')
  assert.equal(c.latecomerTeam(stage, {}), 'lag')
})

test('classroom: played seconds skip the countdown and the pauses', () => {
  const s = stageWith({})
  assert.equal(c.elapsedPlay(s, s.startedAt - 3000), 0)
  assert.equal(c.elapsedPlay({ ...s, pausedTotal: 20_000 }, s.startedAt + 90_000), 70)
  assert.equal(c.elapsedPlay({ ...s, phase: 'paused', pausedAt: s.startedAt + 30_000 }, s.startedAt + 90_000), 30)
  assert.equal(c.elapsedPlay({ ...s, phase: 'lobby' }, s.startedAt + 90_000), 0)
})

test('classroom: start, pause, resume and end keep the played seconds', () => {
  const T = 1_000_000
  const at = (sec) => T + sec * 1000
  const teams = { turbo: ['a', 'b'] }
  const start = c.startStage(null, teams, 7, at(0))
  assert.deepEqual(start, stageWith(teams))
  assert.notEqual(start.seats.turbo, start.teams.turbo)
  assert.equal(c.startStage(start, teams, 9, at(5)), start)
  assert.equal(c.resumeStage(start, at(5)), start)

  const p1 = c.pauseStage(start, at(60))
  assert.equal(c.pauseStage(p1, at(70)), p1)
  assert.equal(c.startStage(p1, teams, 9, at(70)), p1)
  // A student joins during the pause: the new stage shows the same clock to everyone.
  const joined = { ...p1, teams: { turbo: ['a', 'b', 'late'] } }
  assert.equal(c.elapsedPlay(joined, at(90)), 60)
  const r1 = c.resumeStage(joined, at(100))
  assert.equal(r1.pausedAt, null)
  assert.equal(r1.pausedTotal, 40_000)
  assert.equal(c.elapsedPlay(r1, at(100)), 60)

  const p2 = c.pauseStage(r1, at(130))
  assert.equal(c.elapsedPlay(p2, at(500)), 90)
  const r2 = c.resumeStage(p2, at(200))
  assert.equal(r2.pausedTotal, 110_000)
  assert.equal(c.elapsedPlay(r2, at(210)), 100)

  const end = c.endStage(r2, at(220))
  assert.equal(end.phase, 'end')
  assert.equal(c.elapsedPlay(end, at(999)), 110)
  for (const same of [c.endStage(end, at(300)), c.pauseStage(end, at(300)), c.resumeStage(end, at(300))]) assert.equal(same, end)
  const endedPaused = c.endStage(p2, at(400))
  assert.equal(endedPaused.endedAt, at(130))
  assert.equal(endedPaused.pausedAt, null)
  assert.equal(c.elapsedPlay(endedPaused, at(999)), 90)
  assert.equal(c.startStage(end, teams, 9, at(300)).n, 2)

  // Paused during the countdown: resuming does not add the seconds before the start.
  const early = c.resumeStage(c.pauseStage(start, at(-2)), at(30))
  assert.equal(early.pausedTotal, 30_000)
  assert.equal(c.elapsedPlay(early, at(40)), 10)
})

test('classroom: the clock freezes on pause and resumes without gaining or losing seconds', () => {
  const s = stageWith({})
  const at = (sec) => s.startedAt + sec * 1000
  assert.equal(c.timeLeft(s, at(-3), 600, 0, 10), 600)
  assert.equal(c.timeLeft(s, at(60), 600, 2, 10), 520)
  assert.equal(c.timeLeft(s, at(9999), 600, 0, 10), 0)
  const paused = { ...s, phase: 'paused', pausedAt: at(60) }
  for (const sec of [60, 61, 500, 5000]) assert.equal(c.timeLeft(paused, at(sec), 600, 2, 10), 520)
  const resumed = { ...s, pausedTotal: 440_000 }
  assert.equal(c.timeLeft(resumed, at(500), 600, 2, 10), 520)
  assert.equal(c.timeLeft(resumed, at(530), 600, 2, 10), 490)
  assert.equal(c.timeLeft({ ...s, phase: 'end', endedAt: at(100) }, at(900), 600, 0, 10), 500)
  assert.equal(c.timeLeft({ ...paused, phase: 'end', endedAt: at(300) }, at(900), 600, 0, 10), 540)
  assert.equal(c.timeLeft({ ...s, phase: 'lobby' }, at(900), 600, 0, 10), 600)
})

const PARTS = m.makeLocks(1, 'medio', 'ENVIVO').flatMap((l) => l.parts)

test('classroom: parts stay inside the team, and a leaver only moves their own', () => {
  for (const size of [1, 2, 3, 4, 5, 6])
    for (let offset = 0; offset < 8; offset++) {
      const seats = Array.from({ length: size }, (_, i) => `s${i}`)
      const all = c.dealTeam(PARTS, seats, seats, offset)
      assert.deepEqual(Object.keys(all).sort(), PARTS.map((p) => c.partId(p)).sort())
      // With two or more members nobody holds a whole lock.
      if (size > 1) for (const lock of m.LOCKS) assert.ok(new Set(PARTS.filter((p) => p.lock === lock).map((p) => all[c.partId(p)])).size > 1, `${lock} ${size} ${offset}`)
      if (size === 1) continue
      const present = seats.slice(1)
      const after = c.dealTeam(PARTS, seats, present, offset)
      for (const p of PARTS) {
        const id = c.partId(p)
        assert.ok(present.includes(after[id]), id)
        if (all[id] !== 's0') assert.equal(after[id], all[id])
      }
    }
  assert.deepEqual(c.dealTeam(PARTS, ['a'], [], 0), {})
  assert.equal(c.partId({ lock: 'aro', part: 1 }), 'aro.1')
})

test('classroom: a latecomer changes no holder and still has something to read', () => {
  for (const size of [2, 3, 5, 6]) {
    const seats = Array.from({ length: size }, (_, i) => `s${i}`)
    const before = c.dealTeam(PARTS, seats, seats)
    const present = [...seats, 'late']
    const after = c.dealTeam(PARTS, seats, present)
    assert.deepEqual(after, before)
    const seen = c.partsSeenBy(after, present, 'late', seats)
    const most = Math.max(...seats.map((id) => Object.values(after).filter((h) => h === id).length))
    assert.equal(seen.length, most)
    // Ties go to the first seat, whatever order the present list comes in.
    assert.deepEqual(c.partsSeenBy(after, [...present].reverse(), 'late', seats), seen)
    assert.equal(after[seen[0]], 's0')
    assert.deepEqual(c.partsSeenBy(after, present, 's1', seats), Object.keys(after).filter((part) => after[part] === 's1'))
    // With a seat away, the others keep their own parts.
    const short = c.dealTeam(PARTS, seats, present.filter((id) => id !== 's0'))
    for (const [part, holder] of Object.entries(before)) if (holder !== 's0') assert.equal(short[part], holder)
  }
  assert.deepEqual(c.partsSeenBy({}, ['late'], 'late'), [])
})

test('classroom: locksFor is the class rooms of the playing teams, in data order', () => {
  const stage = stageWith({ lag: ['c'], turbo: ['a'], pixel: ['b'] })
  const room = c.locksFor(stage, TEAMS, 'medio', 'ENVIVO')
  assert.deepEqual(Object.keys(room), ['turbo', 'pixel', 'lag'])
  assert.deepEqual(room, m.makeClassLocks(stage.seed, ['turbo', 'pixel', 'lag'], 'medio', 'ENVIVO'))
})

const ROSTER = [player(1), player(2), player(3), player(4)]
const STAGE = stageWith({ turbo: ['u01', 'u02'], pixel: ['u03', 'u04'] })
const solve = (team, lock, by, at, tries = 1, sec) => [c.solvedKey(1, team, lock, by), { by, at, tries, sec }]

test('classroom: a forged, foreign or old solve opens nothing', () => {
  const state = {
    ...Object.fromEntries([
      solve('turbo', 'aro', 'u03', 5),
      solve('turbo', 'wifi', 'u02', 9),
      solve('turbo', 'wifi', 'u01', 6, 2),
      solve('lag', 'wifi', 'u01', 6),
      solve('pixel', 'stats', 'nobody', 6),
    ]),
    'solved.0.turbo.merch.u01': { by: 'u01', at: 6, tries: 1 },
    'solved.1.turbo.merch.u01': { by: 'u02', at: 6, tries: 1 },
    'solved.1.pixel.aro.u03': 'yes',
  }
  assert.deepEqual(c.validSolved(state, STAGE, ROSTER), { turbo: { wifi: { by: 'u01', at: 6, tries: 2, sec: 0 } }, pixel: {} })
  assert.deepEqual(c.validSolved(state, STAGE, ROSTER.slice(2)).turbo, {})
})

test('classroom: an outsider writing first does not block the team', () => {
  const start = STAGE.startedAt
  const forged = Object.fromEntries([solve('turbo', 'aro', 'u03', 1), ['done.1.turbo.u03', { by: 'u03', at: 1, sec: 1 }]])
  const others = m.LOCKS.filter((l) => l !== 'aro').map((lock) => solve('turbo', lock, 'u01', start + 20_000))
  const state = { ...forged, ...Object.fromEntries([...others, solve('turbo', 'aro', 'u02', start + 50_000)]), 'done.1.turbo.u01': { by: 'u01', at: start + 60_000, sec: 60 } }
  assert.ok(!(c.solvedKey(1, 'turbo', 'aro', 'u02') in forged))
  assert.deepEqual(c.validSolved(state, STAGE, ROSTER).turbo.aro, { by: 'u02', at: start + 50_000, tries: 1, sec: 50 })
  assert.deepEqual(c.validDone(state, STAGE, ROSTER).turbo, { by: 'u01', at: start + 60_000, sec: 60 })
})

test('classroom: a moved student keeps the locks opened for the old team', () => {
  const moved = stageWith({ turbo: ['u02'], pixel: ['u03', 'u04', 'u01'] }, { seats: STAGE.teams })
  const state = Object.fromEntries([solve('turbo', 'aro', 'u01', 5), solve('pixel', 'wifi', 'u01', 8)])
  const solved = c.validSolved(state, moved, ROSTER)
  assert.equal(solved.turbo.aro.by, 'u01')
  assert.equal(solved.pixel.wifi.by, 'u01')
})

test('classroom: hints stop at the limit plus the grant, and sabotage spends none', () => {
  const hint = (by, k) => ({ by, at: k, lock: 'aro' })
  const state = { 'hint.1.turbo.1': hint('u03', 1), 'hint.1.turbo.2': hint('u01', 2), 'hint.1.turbo.3': hint('u02', 3) }
  const of = (s) => c.validHints(s, STAGE, ROSTER, 3).turbo.map((h) => h.k)
  assert.deepEqual(of(state), [2, 3])
  assert.equal(c.nextHintKey(state, STAGE, 'turbo', ROSTER, 3), 'hint.1.turbo.4')
  const full = { ...state, 'hint.1.turbo.4': hint('u01', 4), 'hint.1.turbo.5': hint('u01', 5) }
  assert.deepEqual(of(full), [2, 3, 4])
  assert.equal(c.nextHintKey(full, STAGE, 'turbo', ROSTER, 3), null)
  assert.deepEqual(of({ ...full, grant: { turbo: 1 } }), [2, 3, 4, 5])
  assert.equal(c.nextHintKey({ ...full, grant: { turbo: 2 } }, STAGE, 'turbo', ROSTER, 3), 'hint.1.turbo.6')
  assert.deepEqual(c.validHints({ 'hint.0.turbo.1': hint('u01', 1), 'hint.1.lag.1': hint('u01', 1) }, STAGE, ROSTER, 3), { turbo: [], pixel: [] })
  assert.equal(c.nextHintKey({}, STAGE, 'lag', ROSTER, 3), null)
})

test('classroom: two hints asked at once: the refused one takes the next key, and counts the first as used', () => {
  const hint = (by, k) => ({ by, at: k, lock: 'aro' })
  const one = { 'hint.1.turbo.1': hint('u01', 1) }
  // Both teammates saw 1 used and picked key 2; the room kept u02's, so u01 retries with 3.
  assert.equal(c.nextHintKey(one, STAGE, 'turbo', ROSTER, 3), 'hint.1.turbo.2')
  assert.equal(c.nextHintKey(one, STAGE, 'turbo', ROSTER, 3, ['hint.1.turbo.2']), 'hint.1.turbo.3')
  // With one hint left, the other's took it: no retry, nothing past the limit.
  const two = { ...one, 'hint.1.turbo.2': hint('u02', 2) }
  assert.equal(c.nextHintKey(two, STAGE, 'turbo', ROSTER, 3, ['hint.1.turbo.3']), null)
  // A taken key the state already shows is not counted twice.
  assert.equal(c.nextHintKey(two, STAGE, 'turbo', ROSTER, 3, ['hint.1.turbo.2']), 'hint.1.turbo.3')
})

const allLocks = (team, by, at) => Object.fromEntries(m.LOCKS.map((lock, i) => solve(team, lock, by, at + i * 1000)))
const done = (team, by, at, sec) => ({ [c.doneKey(1, team, by)]: { by, at, sec } })

test('classroom: a solve time is held to what the stage says', () => {
  const start = STAGE.startedAt
  const paused = { ...STAGE, pausedTotal: 20_000 }
  const of = (sec) => c.validSolved(Object.fromEntries([solve('turbo', 'aro', 'u01', start + 100_000, 1, sec)]), paused, ROSTER).turbo.aro.sec
  assert.deepEqual([of(90), of(100), of(1), of(9999), of(undefined), of('95'), of(NaN)], [90, 100, 80, 100, 80, 80, 80])
})

test('classroom: done counts only with every lock open, from a member, in this round', () => {
  const start = STAGE.startedAt
  const state = {
    ...allLocks('turbo', 'u01', start + 10_000),
    ...done('turbo', 'u02', start + 40_000, 40),
    ...done('turbo', 'u01', start + 30_000, 30),
    ...done('pixel', 'u01', start + 30_000, 30),
    ...done('pixel', 'u03', start + 1000, 1),
    'done.0.pixel.u03': { by: 'u03', at: start, sec: 1 },
  }
  assert.deepEqual(c.validDone(state, STAGE, ROSTER), { turbo: { by: 'u01', at: start + 30_000, sec: 30 } })
  const five = Object.fromEntries(Object.entries({ ...allLocks('pixel', 'u03', start), ...done('pixel', 'u03', start + 9000, 9) }).filter(([k]) => !k.includes('stats')))
  assert.deepEqual(c.validDone(five, STAGE, ROSTER), {})
})

test('classroom: a forged finish time is held to what the stage says', () => {
  const start = STAGE.startedAt
  const locks = allLocks('turbo', 'u01', start + 100_000) // last lock at 105 s
  const of = (at, sec, stage = STAGE) => c.validDone({ ...locks, ...done('turbo', 'u02', at, sec) }, stage, ROSTER).turbo
  assert.deepEqual(of(start + 1000, 1), { by: 'u02', at: start + 105_000, sec: 105 })
  assert.equal(of(start + 110_000, 1).sec, 110)
  assert.equal(of(start + 110_000, 9999).sec, 110)
  // 20 s of pause, before or after the finish: an honest time is kept either way.
  const paused = { ...STAGE, pausedTotal: 20_000 }
  assert.equal(of(start + 120_000, 100, paused).sec, 100)
  assert.equal(of(start + 120_000, 120, paused).sec, 120)
  assert.equal(of(start + 120_000, 1, paused).sec, 100)
  assert.equal(of(start + 110_000, 110, { ...STAGE, pausedTotal: 500_000 }).sec, 110)
})

test('classroom: misses are the wrong tries of everyone who played for the team this round', () => {
  const missed = (i, count, n = 1) => ({ ...player(i), miss: { n, count } })
  const players = [missed(1, 2), missed(2, 1), missed(3, 1), missed(4, 9, 0)]
  assert.equal(c.missesOf('turbo', players, STAGE), 3)
  assert.equal(c.missesOf('pixel', players, STAGE), 1)
  assert.equal(c.missesOf('lag', players, STAGE), 0)
})

test('classroom: a moved student\'s wrong tries cost only the team they were made for', () => {
  const start = STAGE.startedAt
  const wrong = (at) => ({ n: 1, lock: 'wifi', answer: '1', ok: false, at })
  let u01 = player(1)
  for (const at of [start + 1000, start + 2000]) u01 = c.addAttempt(u01, wrong(at))
  const moved = c.moveInStage(STAGE, 'u01', 'pixel', start + 5000)
  // Before any try for pixel: turbo keeps its 2, pixel gets none of them.
  assert.equal(c.missesOf('turbo', [u01], moved), 2)
  assert.equal(c.missesOf('pixel', [u01], moved), 0)
  u01 = c.addAttempt(u01, wrong(start + 6000))
  assert.equal(c.missesOf('turbo', [u01], moved), 2)
  assert.equal(c.missesOf('pixel', [u01], moved), 1)
  // Moved back: the next miss is turbo's again.
  const back = c.moveInStage(moved, 'u01', 'turbo', start + 7000)
  u01 = c.addAttempt(u01, wrong(start + 8000))
  assert.equal(c.missesOf('turbo', [u01], back), 3)
  assert.equal(c.missesOf('pixel', [u01], back), 1)
  // Tries the log already dropped (the oldest) stay with the team the oldest logged one was made for.
  const capped = { ...u01, tries: u01.tries.slice(1), miss: { n: 1, count: 4 } }
  assert.equal(c.missesOf('turbo', [capped], back) + c.missesOf('pixel', [capped], back), 4)
  assert.equal(c.missesOf('turbo', [capped], back), 3)
  // A student never moved still counts miss.count, the log aside.
  assert.equal(c.missesOf('pixel', [{ ...player(3), miss: { n: 1, count: 7 } }], moved), 7)
})

test('classroom: standings go by finish time, then locks open, then the last lock', () => {
  const stage = stageWith({ a: [], b: [], d: [], e: [], f: [], g: [] })
  const lock = (at) => ({ by: 'x', at, tries: 1 })
  const solved = { a: { wifi: lock(10) }, b: { wifi: lock(5), aro: lock(30) }, d: { wifi: lock(5), aro: lock(20) }, e: {}, f: {}, g: {} }
  // f got out later on the wall clock but played less (a pause in between).
  const table = c.standings(stage, solved, { f: { by: 'x', at: 90, sec: 70 }, g: { by: 'x', at: 80, sec: 75 } })
  assert.deepEqual(table.map((r) => r.team), ['f', 'g', 'd', 'b', 'a', 'e'])
  assert.deepEqual(table.map((r) => r.position), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(table[2], { team: 'd', position: 3, open: 2, lastAt: 20, doneSec: null })
})

/* ---------- report ---------- */

const START = STAGE.startedAt
const tried = (lock, ok = false, n = 1) => ({ n, lock, answer: '1', ok, at: START })
/** turbo: u01 and u02 try twice each. pixel: u03 does everything, u04 stays quiet. */
function round(extra = {}) {
  const players = [
    { ...player(1), tries: [tried('wifi'), tried('wifi', true), tried('aro', true, 0)] },
    { ...player(2), tries: [tried('aro'), tried('aro', true)] },
    { ...player(3), tries: [tried('wifi'), tried('wifi'), tried('wifi', true), tried('puerta')] },
    { ...player(4), tries: [tried('merch', true, 0)] },
    player(5),
  ]
  const state = {
    stage: { ...STAGE, phase: 'end', pausedTotal: 10_000, endedAt: START + 900_000 },
    config: { level: 'desafio', minutes: 20, teamCount: 2 },
    ...Object.fromEntries([
      solve('turbo', 'wifi', 'u01', START + 70_000, 2, 70),
      solve('turbo', 'aro', 'u02', START + 130_000, 2, 130),
      solve('pixel', 'wifi', 'u03', START + 111_000, 3, 101),
      solve('pixel', 'merch', 'u01', START + 5000),
    ]),
    'hint.1.turbo.1': { by: 'u01', at: 1, lock: 'aro' },
    'hint.1.turbo.2': { by: 'u01', at: 2, lock: 'aro' },
    'hint.1.pixel.1': { by: 'u04', at: 3, lock: 'merch' },
    'hint.1.pixel.2': { by: 'u03', at: 4, lock: 'aro' },
    'hint.1.pixel.3': { by: 'u01', at: 5, lock: 'stats' },
    ...extra,
  }
  const holders = { turbo: { 'wifi.0': 'u01', 'wifi.1': 'u02', 'aro.0': 'u01', 'monitor.0': 'u02' }, pixel: { 'wifi.0': 'u04', 'merch.0': 'u03' } }
  return r.buildReport(state, c.stageIn(state), players, holders)
}

test('report: topics count opened teams, median tries and time, and valid hints', () => {
  const report = round()
  assert.deepEqual([report.at, report.level, report.minutes], [START + 900_000, 'desafio', 20])
  assert.deepEqual(report.topics.map((t) => t.lock), [...m.LOCKS])
  const [wifi, aro, monitor, merch, , stats] = report.topics
  assert.deepEqual(wifi, { lock: 'wifi', opened: 2, teams: 2, medianTries: 2.5, medianSec: 86, hints: 0, hintTeams: 0 })
  assert.deepEqual(aro, { lock: 'aro', opened: 1, teams: 2, medianTries: 2, medianSec: 130, hints: 3, hintTeams: 2 })
  assert.deepEqual(monitor, { lock: 'monitor', opened: 0, teams: 2, medianTries: 0, medianSec: null, hints: 0, hintTeams: 0 })
  // u01 is not in pixel: its solve and its hint are ignored.
  assert.deepEqual([merch.opened, merch.hints, stats.hints], [0, 1, 0])
})

test('report: each student has their own round, parts held and parts used', () => {
  const [one, two, three, four, ...rest] = round().students
  assert.deepEqual(rest, [])
  assert.deepEqual(one, { id: 'u01', name: 'N1', team: 'turbo', correctBy: ['wifi'], triesBy: { wifi: 2 }, hints: 2, heldParts: ['wifi', 'aro'], heldUsed: ['wifi', 'aro'] })
  assert.deepEqual([two.heldParts, two.heldUsed], [['wifi', 'monitor'], ['wifi']])
  assert.deepEqual([three.triesBy, three.heldParts, three.heldUsed], [{ wifi: 3 }, ['merch'], []])
  assert.deepEqual([four.correctBy, four.triesBy, four.hints, four.heldUsed], [[], {}, 1, ['wifi']])
})

test('report: a right answer dropped from a capped log still counts through the solve', () => {
  const report = round(Object.fromEntries([solve('pixel', 'stats', 'u04', START + 200_000)]))
  assert.deepEqual(report.students[3].correctBy, ['stats'])
})

test('report: teams show how the work was shared', () => {
  const [turbo, pixel] = round({ 'done.1.turbo.u01': { by: 'u01', at: START + 500_000, sec: 490 } }).teams
  assert.deepEqual(turbo, { team: 'turbo', members: 2, locks: 2, doneSec: null, spread: 1, silent: [], perLockPeople: { wifi: 1, aro: 1 } })
  assert.deepEqual(pixel, { team: 'pixel', members: 2, locks: 1, doneSec: null, spread: 0, silent: ['u04'], perLockPeople: { wifi: 1 } })
  const all = { ...allLocks('turbo', 'u01', START + 100_000), ...done('turbo', 'u02', START + 200_000, 190.4) }
  assert.deepEqual([round(all).teams[0].doneSec, round(all).teams[0].locks], [190, 6])
})

test('report: spread is 1 minus the normalised Gini of attempts per member', () => {
  assert.equal(r.spreadOf([4, 4, 4]), 1)
  assert.equal(r.spreadOf([9, 0, 0]), 0)
  assert.equal(r.spreadOf([3, 1]), 0.5)
  assert.equal(r.spreadOf([2, 1, 0]), 0.33)
  assert.equal(r.spreadOf([0, 0, 0]), 0)
  assert.equal(r.spreadOf([]), 0)
  assert.equal(r.spreadOf([5]), 1)
})

test('report: an empty round and a missing config still make a report', () => {
  const stage = stageWith({ turbo: ['u01'] })
  const report = r.buildReport({}, stage, [player(1)], {})
  assert.deepEqual([report.at, report.level, report.minutes], [stage.startedAt, 'medio', 15])
  assert.deepEqual([report.teams[0].spread, report.teams[0].silent, report.students[0].heldParts], [0, ['u01'], []])
  assert.deepEqual(r.struggles(report), [])
})

test('report: struggles puts first the topics more teams needed a hint for', () => {
  assert.deepEqual(r.struggles(round()), [
    { lock: 'aro', teamsNeedingHint: 2, of: 2 },
    { lock: 'merch', teamsNeedingHint: 1, of: 2 },
  ])
})

test('report: the packed report loses nothing', () => {
  const report = round()
  assert.deepEqual(r.unpackReport(JSON.parse(JSON.stringify(r.packReport(report)))), report)
})

test('report: a pause after a solve takes nothing off its time', () => {
  // Opened at minute 3, then five minutes of pause.
  const state = Object.fromEntries([solve('turbo', 'aro', 'u01', START + 180_000, 1, 180)])
  const stage = stageWith({ turbo: ['u01'] }, { phase: 'end', pausedTotal: 300_000, endedAt: START + 600_000 })
  assert.equal(r.buildReport(state, stage, [player(1)], {}).topics[1].medianSec, 180)
})

test('report: a stored value that is not a report unpacks to null', () => {
  const good = () => JSON.parse(JSON.stringify(r.packReport(round())))
  assert.ok(r.unpackReport(good()))
  const broken = (change) => {
    const value = good()
    change(value)
    return r.unpackReport(value)
  }
  for (const value of [null, undefined, {}, [], 'x', 1]) assert.equal(r.unpackReport(value), null)
  const changes = {
    version: (p) => (p.v = 2),
    level: (p) => (p.level = 'facil'),
    'a time no Date holds': (p) => (p.at = 1e300),
    'no students': (p) => delete p.students,
    'five topics': (p) => p.topics.pop(),
    'team index': (p) => (p.students[0][2] = p.teams.length),
    'negative team index': (p) => (p.students[0][2] = -1),
    'truncated student': (p) => p.students[0].pop(),
    'truncated topic': (p) => p.topics[0].pop(),
    'truncated team': (p) => p.teams[0].pop(),
    'silent index': (p) => (p.teams[0][5] = [p.students.length]),
    'short tries': (p) => p.students[0][4].pop(),
    'row not a list': (p) => (p.teams[0] = null),
    'lock bits': (p) => (p.students[0][3] = 64),
  }
  for (const [name, change] of Object.entries(changes)) assert.equal(broken(change), null, name)
})

test('report: the worst class saves in one op under 8 KB', () => {
  const at = 1_766_900_000_000
  const players = Array.from({ length: 40 }, (_, i) => ({
    ...player(i),
    id: `01234567-89ab-cdef-0123-4567890abc${String(i).padStart(2, '0')}`,
    name: 'ñ'.repeat(c.MAX_NAME),
    tries: Array.from({ length: c.MAX_TRIES }, (_, k) => tried(m.LOCKS[k % 6], true, 99)),
  }))
  const teams = Object.fromEntries(TEAMS.map((team, i) => [team, players.slice(i * 5, i * 5 + 5).map((p) => p.id)]))
  const stage = stageWith(teams, { n: 99, startedAt: at, endedAt: at + 5_400_000, phase: 'end' })
  const worst = r.buildReport({ config: { level: 'desafio', minutes: 90, teamCount: 8 } }, stage, players, {})
  for (const s of worst.students) Object.assign(s, { correctBy: [...m.LOCKS], heldParts: [...m.LOCKS], heldUsed: [...m.LOCKS], hints: 99, triesBy: Object.fromEntries(m.LOCKS.map((l) => [l, 30])) })
  for (const t of worst.topics) Object.assign(t, { opened: 8, teams: 8, medianTries: 999.5, medianSec: 5400, hints: 99, hintTeams: 8 })
  for (const t of worst.teams) Object.assign(t, { members: 40, locks: 6, doneSec: 5400, spread: 0.99, silent: teams[t.team], perLockPeople: Object.fromEntries(m.LOCKS.map((l) => [l, 40])) })
  const bytes = r.reportSize(r.packReport(worst))
  assert.equal(bytes, Buffer.byteLength(JSON.stringify(r.packReport(worst))))
  assert.ok(bytes < 8 * 1024, `${bytes} bytes`)
  assert.ok(r.reportSize(worst) > 8 * 1024, 'the readable shape is why the packed one exists')
})

/* ---------- custom questions (custom.ts) ---------- */

test('custom: a "pregunta" entry replaces its slot for every team, keeping the door piece', () => {
  const gens = m.makeLocks(7, 'medio', 'ENVIVO')
  const data = { merch: { kind: 'pregunta', parts: ['Dato uno', 'Dato dos', ' '], answers: ['Belgrano'] } }
  const locks = cu.resolveLocks(gens, data)
  assert.equal(locks.length, 6)
  const merch = locks.find((l) => l.lock === 'merch')
  assert.deepEqual(merch.custom, ['Belgrano'])
  assert.deepEqual(merch.parts, [{ lock: 'merch', part: 0, facts: {} }, { lock: 'merch', part: 1, facts: {} }])
  assert.equal(merch.piece, gens[3].piece)
  for (const l of locks.filter((x) => x.lock !== 'merch')) assert.equal(l, gens.find((g) => g.lock === l.lock))
  const other = cu.resolveLocks(m.makeLocks(99, 'medio', 'ENVIVO'), data).find((l) => l.lock === 'merch')
  assert.deepEqual(other.custom, merch.custom)
})

test('custom: a half-written question leaves the generated lock', () => {
  const gens = m.makeLocks(3, 'inicial', 'ENVIVO')
  for (const entry of [
    { kind: 'pregunta', parts: [], answers: ['x'] },
    { kind: 'pregunta', parts: ['a'], answers: [] },
    { kind: 'pregunta', parts: ['a'] },
    { kind: 'otra', parts: ['a'], answers: ['x'] },
    { topic: 'x', parts: ['a'], question: 'q' },
    null,
  ]) {
    assert.deepEqual(cu.resolveLocks(gens, { aro: entry }), gens)
  }
})

test('custom: answers compare without case, accents, punctuation or a leading article', () => {
  const ok = ['Manuel Belgrano', 'la Revolución de Mayo']
  for (const said of ['manuel belgrano', '  MANUEL   BELGRANO. ', 'Manuel Belgrano!', 'revolucion de mayo', 'La revolución de mayo', 'el Manuel Belgrano'])
    assert.ok(cu.checkCustom(ok, said), said)
  for (const said of ['', '   ', 'Belgrano', 'revolucion', 'mayo de revolucion', 'manuel belgrano san martin']) assert.equal(cu.checkCustom(ok, said), false, said)
})

test('custom: a number answer accepts the same number however it is written', () => {
  for (const said of ['1810', ' 1810 ', '1810.']) assert.ok(cu.checkCustom(['1810'], said), said)
  for (const said of ['2,5', '2.5', '5/2']) assert.ok(cu.checkCustom(['2,5'], said), said)
  for (const said of ['181', '1811', '2,4', 'mil ochocientos diez']) assert.equal(cu.checkCustom(['1810', '2,5'], said), false, said)
})

test('custom: checkLock uses the question\'s answers or the generator\'s', () => {
  const [wifi, aro] = m.makeLocks(11, 'medio', 'ENVIVO')
  assert.ok(cu.checkLock(aro, `${aro.answer.value} cm`))
  assert.ok(cu.checkLock(wifi, wifi.answer.value.join(' ')))
  const asked = { ...aro, custom: ['Tales'] }
  assert.ok(cu.checkLock(asked, 'tales'))
  assert.equal(cu.checkLock(asked, `${aro.answer.value}`), false)
})

/* ---------- the round as a team plays it (round.ts) ---------- */

const stageAt = (over = {}) => ({ phase: 'play', n: 1, seed: 5, startedAt: 100_000, pausedAt: null, pausedTotal: 0, teams: { a: ['x'] }, seats: { a: ['x'] }, endedAt: null, ...over })

const clockAt = (offset, n = 1) => ({ offset, n })

test('round: the room clock reads the organizer\'s clock off a start, a pause and an end', () => {
  const none = { offset: 0, n: null }
  // Their clock is 60 s ahead: they wrote the start at their now (observed now + 60 s) plus the countdown.
  assert.deepEqual(ro.nextClock(null, stageAt({ startedAt: 1_060_000 + ro.COUNTDOWN_MS }), 1_000_000, none), clockAt(60_000))
  // Network delay is not skew.
  assert.deepEqual(ro.nextClock(null, stageAt({ startedAt: 999_000 + ro.COUNTDOWN_MS }), 1_000_000, none), clockAt(0))
  // Behind by 30 s, read off the start, then confirmed by a pause and an end.
  const playing = stageAt()
  const behind = ro.nextClock(null, { ...playing, startedAt: 470_000 + ro.COUNTDOWN_MS }, 500_000, none)
  assert.deepEqual(behind, clockAt(-30_000))
  assert.deepEqual(ro.nextClock(playing, { ...playing, phase: 'paused', pausedAt: 470_200 }, 500_000, behind), behind)
  assert.deepEqual(ro.nextClock(playing, { ...playing, phase: 'end', endedAt: 470_200 }, 500_000, behind), behind)
  // A reading higher by more than network delay is the better one (the start itself came late).
  assert.deepEqual(ro.nextClock(playing, { ...playing, phase: 'paused', pausedAt: 480_000 }, 500_000, behind), clockAt(-20_000))
})

test('round: a pause seen late (a locked phone) cannot pull the clock back', () => {
  const playing = stageAt()
  const right = clockAt(0)
  // The pause was written at 500 000 and this phone only saw it 4 minutes later.
  const late = ro.nextClock(playing, { ...playing, phase: 'paused', pausedAt: 500_000 }, 740_000, right)
  assert.deepEqual(late, right)
  // Nor an end seen late.
  assert.deepEqual(ro.nextClock(playing, { ...playing, phase: 'end', endedAt: 500_000 }, 740_000, right), right)
  // A new round starts over from its own start.
  const next = stageAt({ n: 2, startedAt: 900_000 + ro.COUNTDOWN_MS + 15_000 })
  assert.deepEqual(ro.nextClock({ ...playing, phase: 'end', endedAt: 1 }, next, 900_000, clockAt(60_000)), clockAt(15_000, 2))
})

test('round: a stage found on arrival, after a reconnect, or a change that tells no time keeps the clock', () => {
  const old = stageAt({ startedAt: 10_000 })
  assert.deepEqual(ro.nextClock(undefined, old, 9_000_000, clockAt(0)), clockAt(0))
  assert.deepEqual(ro.nextClock(null, old, 9_000_000, clockAt(0), false), clockAt(0))
  const playing = stageAt()
  assert.deepEqual(ro.nextClock(playing, { ...playing, teams: { a: ['x', 'y'] } }, 9_000_000, clockAt(5_000)), clockAt(5_000))
  const paused = { ...playing, phase: 'paused', pausedAt: 200_000 }
  assert.deepEqual(ro.nextClock(paused, { ...paused, phase: 'play', pausedAt: null, pausedTotal: 5_000 }, 9_000_000, clockAt(5_000)), clockAt(5_000))
  assert.deepEqual(ro.nextClock(playing, null, 9_000_000, clockAt(5_000)), clockAt(5_000))

  // observeStage: while reconnecting the stage is forgotten, so a change made meanwhile is found, not seen.
  let seen = ro.observeStage(ro.UNSEEN, null, true, 1_000, true)
  assert.equal(seen.stage, null)
  seen = ro.observeStage(seen, playing, true, 100_000 - ro.COUNTDOWN_MS, true)
  assert.deepEqual(seen.clock, clockAt(0))
  seen = ro.observeStage(seen, playing, false, 200_000, true)
  assert.equal(seen.stage, undefined)
  assert.deepEqual(seen.clock, clockAt(0))
  // Back after five minutes: the pause made meanwhile tells nothing (it would read −5 min).
  const back = ro.observeStage(seen, { ...playing, phase: 'paused', pausedAt: 200_000 }, true, 500_000, true)
  assert.deepEqual(back.clock, clockAt(0))
  assert.equal(back.stage.phase, 'paused')
  // The same stage again changes nothing.
  assert.equal(ro.observeStage(back, back.stage, true, 600_000, true), back)
})

test('round: my value merges the room\'s with this window\'s without rolling anything back', () => {
  const t = (n, lock, at, ok = false) => ({ n, lock, answer: String(at), ok, at })
  const room = { name: 'Ana', spot: 'aro', tries: [t(1, 'aro', 1), t(1, 'aro', 2), t(1, 'aro', 3)], miss: { n: 1, count: 3 }, emote: { e: 'e1', at: 50 } }
  // A stale local value (written before the room got two more tries) with a newer spot.
  const local = { name: 'Ana', spot: 'monitor', tries: [t(1, 'aro', 1)], miss: { n: 1, count: 1 }, emote: { e: 'e0', at: 10 } }
  const merged = ro.mergeMine(room, local)
  assert.equal(merged.spot, 'monitor')
  assert.deepEqual(merged.tries.map((x) => x.at), [1, 2, 3])
  assert.deepEqual(merged.miss, { n: 1, count: 3 })
  assert.deepEqual(merged.emote, { e: 'e1', at: 50 })
  // A newer local try is kept; a later round's miss wins over a higher count of an older one.
  const next = ro.mergeMine(room, { tries: [t(2, 'wifi', 9)], miss: { n: 2, count: 1 } })
  assert.deepEqual(next.tries.map((x) => x.at), [1, 2, 3, 9])
  assert.deepEqual(next.miss, { n: 2, count: 1 })
  assert.deepEqual(ro.mergeMine({ miss: { n: 2, count: 1 } }, { miss: { n: 1, count: 7 } }).miss, { n: 2, count: 1 })
  // No room value yet (joining), and the cap: other rounds go first.
  assert.deepEqual(ro.mergeMine(undefined, { name: 'Beto' }), { name: 'Beto' })
  const many = Array.from({ length: c.MAX_TRIES }, (_, i) => t(2, 'aro', 100 + i))
  const capped = ro.mergeMine({ tries: [t(1, 'aro', 1), ...many.slice(0, 10)] }, { tries: many })
  assert.equal(capped.tries.length, c.MAX_TRIES)
  assert.ok(capped.tries.every((x) => x.n === 2))
})

test('round: default team count is one per five students, a single team under six', () => {
  assert.equal(ro.defaultTeamCount(0, 8), 1)
  assert.equal(ro.defaultTeamCount(5, 8), 1)
  assert.equal(ro.defaultTeamCount(6, 8), 2)
  assert.equal(ro.defaultTeamCount(14, 8), 3)
  assert.equal(ro.defaultTeamCount(30, 8), 6)
  assert.equal(ro.defaultTeamCount(60, 8), 8)
  assert.equal(ro.defaultTeamCount(30, 0), 0)
})

test('round: holders deal every part of the team, and the two parts of a lock go to different people', () => {
  const stage = stageAt({ seed: 77, teams: { turbo: ['a', 'b', 'c'] }, seats: { turbo: ['a', 'b', 'c'] } })
  const locks = ro.roundLocks(stage, ['turbo', 'pixel'], 'medio', 'ENVIVO', {})
  assert.deepEqual(Object.keys(locks), ['turbo'])
  const holders = ro.teamHolders(stage, 'turbo', locks.turbo, ['a', 'b', 'c'])
  assert.equal(Object.keys(holders).length, locks.turbo.flatMap((l) => l.parts).length)
  for (const l of locks.turbo) assert.equal(new Set(l.parts.map((p) => holders[`${p.lock}.${p.part}`])).size, l.parts.length)
  assert.deepEqual(ro.presentOf(stage, 'turbo', ['c', 'a', 'zz']), ['a', 'c'])
  assert.deepEqual(ro.presentOf(stage, 'turbo', null), ['a', 'b', 'c'])
})

test('round: the report credits the parts to who was on the team at the end, not to who left', () => {
  // c left the room mid-round; d moved from pixel to turbo.
  const stage = stageAt({ seed: 77, teams: { turbo: ['a', 'b', 'd'], pixel: ['e'] }, seats: { turbo: ['a', 'b', 'c'], pixel: ['d', 'e'] } })
  const locks = ro.roundLocks(stage, ['turbo', 'pixel'], 'medio', 'ENVIVO', {})
  const holders = ro.endHolders(stage, locks, ['a', 'b', 'd', 'e'])
  const turbo = new Set(Object.values(holders.turbo))
  assert.ok(!turbo.has('c'))
  assert.deepEqual([...turbo].sort(), ['a', 'b', 'd'])
  assert.equal(Object.keys(holders.turbo).length, locks.turbo.flatMap((l) => l.parts).length)
  assert.deepEqual(new Set(Object.values(holders.pixel)), new Set(['e']))
  // Presence unknown: the roster at the end.
  assert.ok(!Object.values(ro.endHolders(stage, locks, null).turbo).includes('c'))
})

test('round: repeated wrong answers are told apart from new ones', () => {
  const players = [
    { id: 'a', tries: [{ n: 1, lock: 'aro', answer: '180 CM', ok: false, at: 1 }, { n: 0, lock: 'aro', answer: '150', ok: false, at: 1 }] },
    { id: 'b', tries: [{ n: 1, lock: 'aro', answer: '2,5', ok: false, at: 2 }, { n: 1, lock: 'monitor', answer: '9', ok: false, at: 2 }] },
    { id: 'z', tries: [{ n: 1, lock: 'aro', answer: '170', ok: false, at: 2 }] },
  ]
  const tried = ro.triedAnswers(players, ['a', 'b'], 1, 'aro')
  assert.ok(tried.has(ro.sameAnswer('180cm')))
  assert.ok(tried.has(ro.sameAnswer('2.5')))
  assert.equal(tried.has(ro.sameAnswer('150')), false)
  assert.equal(tried.has(ro.sameAnswer('170')), false)
  assert.equal(ro.triesOn(players[0], 1, 'aro'), 1)
})

test('round: viewers grow from the start to the goal, and the clock reads m:ss', () => {
  assert.equal(ro.viewersAt(0, 900, 1000, 5000), 1000)
  assert.equal(ro.viewersAt(900, 900, 1000, 5000), 5000)
  assert.equal(ro.viewersAt(5000, 900, 1000, 5000), 5000)
  let last = 0
  for (let s = 0; s <= 900; s += 30) {
    const v = ro.viewersAt(s, 900, 1000, 5000)
    assert.ok(v >= last)
    last = v
  }
  assert.equal(ro.clock(0), '0:00')
  assert.equal(ro.clock(59.2), '1:00')
  assert.equal(ro.clock(605), '10:05')
  assert.equal(ro.clock(-3), '0:00')
})

test('round: everyone gets a recognition, none about errors, and the first try goes to one person', () => {
  const tries = (list) => list.map(([lock, ok, at]) => ({ n: 1, lock, answer: 'x', ok, at }))
  const players = [
    { id: 'door', tries: tries([['puerta', true, 50]]) },
    { id: 'solver', tries: tries([['aro', false, 20], ['aro', true, 21], ['monitor', true, 30]]) },
    { id: 'early', tries: tries([['wifi', false, 5]]) },
    { id: 'asker', tries: [] },
    { id: 'holder', tries: [] },
    { id: 'trier', tries: tries([['merch', false, 40]]) },
    { id: 'quiet', tries: [] },
    { id: 'old', tries: [{ n: 0, lock: 'aro', answer: 'x', ok: true, at: 1 }] },
  ]
  const solved = { aro: { by: 'solver', at: 21, tries: 2, sec: 1 }, monitor: { by: 'solver', at: 30, tries: 1, sec: 2 }, stats: { by: 'door', at: 35, tries: 1, sec: 3 } }
  const recs = ro.recognitions({
    n: 1,
    members: players.map((p) => p.id),
    players,
    solved,
    done: { by: 'door', at: 50, sec: 4 },
    hints: [{ by: 'asker', at: 10, lock: 'aro' }],
    holders: { 'aro.0': 'holder', 'wifi.0': 'quiet', 'stats.1': 'quiet' },
  })
  assert.deepEqual(recs, {
    door: { kind: 'door' },
    solver: { kind: 'opened', locks: ['aro', 'monitor'] },
    early: { kind: 'first' },
    asker: { kind: 'hint', lock: 'aro' },
    holder: { kind: 'data', locks: ['aro'] },
    trier: { kind: 'tried' },
    quiet: { kind: 'data', locks: ['stats'] },
    old: { kind: 'crew' },
  })
})

/* ---------- the teacher ---------- */

const roundStage = (over = {}) => ({ phase: 'play', n: 2, seed: 9, startedAt: 1000, pausedAt: null, pausedTotal: 0, teams: { a: ['x', 'y', 'z'], b: ['u', 'v', 'w'] }, seats: { a: ['x', 'y', 'z'], b: ['u', 'v', 'w'] }, endedAt: null, ...over })

test('classroom: a move mid-round changes the rosters, never the seats', () => {
  const stage = roundStage()
  const moved = c.moveInStage(stage, 'x', 'b', 3000)
  assert.deepEqual(moved.teams, { a: ['y', 'z'], b: ['u', 'v', 'w', 'x'] })
  assert.deepEqual(moved.seats, stage.seats)
  assert.equal(stage.teams.a.length, 3, 'the old stage is not touched')
  // Moving back puts them last again; the seats still say where they started.
  assert.deepEqual(c.moveInStage(moved, 'x', 'a', 3000).teams.a, ['y', 'z', 'x'])
  // Nothing to do: already there, a team not playing, or the round not running.
  assert.equal(c.moveInStage(stage, 'x', 'a', 3000), stage)
  assert.equal(c.moveInStage(stage, 'x', 'glitch', 3000), stage)
  const ended = roundStage({ phase: 'end', endedAt: 5000 })
  assert.equal(c.moveInStage(ended, 'x', 'b', 3000), ended)
  assert.deepEqual(c.moveInStage(roundStage({ phase: 'paused', pausedAt: 3000 }), 'u', 'a', 3000).teams.a, ['x', 'y', 'z', 'u'])
  // A latecomer on no roster yet is simply added.
  assert.deepEqual(c.moveInStage(stage, 'new', 'a', 3000).teams.a, ['x', 'y', 'z', 'new'])
})

test('round: a stage change is fresh only on a page that has been on screen for a moment', () => {
  assert.equal(ro.isFresh(true, 0, 5_000), true)
  assert.equal(ro.isFresh(false, 0, 5_000), false)
  assert.equal(ro.isFresh(true, 4_500, 5_000), false)
  assert.equal(ro.isFresh(true, 5_000 - ro.VISIBLE_SETTLE_MS, 5_000), true)
  // A phone that slept in the lobby wakes up to a start 4 minutes old: not fresh, so the clock stays.
  const start = stageAt({ startedAt: 1_000_000 + ro.COUNTDOWN_MS })
  const woke = 1_240_000
  let seen = ro.observeStage(ro.UNSEEN, null, true, 900_000, true)
  seen = ro.observeStage(seen, start, true, woke, ro.isFresh(true, woke - 200, woke))
  assert.deepEqual(seen.clock, clockAt(0, null))
  assert.equal(seen.stage.n, 1, 'the stage is remembered')
})

const pl = (id, team, over = {}) => ({ id, name: id, ch: 0, team, spot: 'centro', tries: [], joined: id.charCodeAt(0), ...over })

test('teacher: the next round keeps the teacher\'s move, then last round\'s team, then the pick', () => {
  const players = [pl('x', 'a'), pl('y', 'a'), pl('n', 'b'), pl('q', null)]
  const last = roundStage({ phase: 'end', endedAt: 9000, teams: { a: ['x'], b: ['y'] } })
  const out = te.lobbyChoices(players, { x: 'c' }, last)
  assert.deepEqual(out.map((p) => p.team), ['c', 'b', 'b', null])
  assert.deepEqual(te.lobbyChoices(players, {}, null).map((p) => p.team), ['a', 'a', 'b', null])
  assert.deepEqual(out.map((p) => p.id), ['x', 'y', 'n', 'q'], 'the order stays')
  // Seven want team a; the teacher moved the last one there. The proposal moves someone else out.
  const class7 = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'b1', 'b2', 'b3', 'b4', 'c1', 'c2'].map((id, i) => pl(id, id[0], { joined: i + 1 }))
  const choices = te.lobbyChoices(class7, { b4: 'a' }, null)
  const proposal = c.proposeTeams(choices, 2, ['a', 'b', 'c'])
  assert.ok(proposal.teams.a.includes('b4'), 'the teacher\'s move is kept')
  assert.ok(!proposal.moved.some((m) => m.id === 'b4'))
})

test('teacher: a team\'s watch says where it is stuck, who is quiet, away or new, never an open lock', () => {
  const t = (lock, ok, n = 2) => ({ n, lock, answer: '1', ok, at: 2000 })
  const stage = c.moveInStage(roundStage(), 'u', 'a', 3000)
  const players = [
    pl('x', 'a', { tries: [t('aro', false), t('aro', false), t('wifi', false), t('wifi', true)], spot: 'aro', round: 2 }),
    pl('y', 'a', { tries: [t('merch', false, 1)], spot: 'monitor', round: 2 }),
    pl('z', 'a', { spot: 'aro', round: 1 }),
    pl('u', 'a', { tries: [t('sorteo', false)], spot: 'aro', round: 2 }),
  ]
  const spotLock = { router: 'wifi', aro: 'aro', monitor: 'monitor', merch: 'merch', celular: 'sorteo', camara: 'stats', puerta: 'puerta' }
  const solved = { wifi: { by: 'x', at: 2000, tries: 2, sec: 1 } }
  const w = te.teamWatch(stage, 'a', players, solved, ['x', 'y', 'u'], spotLock)
  assert.deepEqual(w.fails, { aro: 2, wifi: 1 }, "u's wrong try was made for b, before the move")
  assert.equal(w.stuck, 'aro', 'the open wifi lock is never where they are stuck')
  // z walked in another round and is away: neither counts at a spot.
  assert.deepEqual(w.at, { aro: 2, monitor: 1 })
  assert.deepEqual(w.quiet, ['y'], 'round 1 tries do not count; away members are not "quiet"')
  assert.deepEqual(w.away, ['z'])
  assert.deepEqual(w.movedIn, { u: 'b' }, 'u came from b: moved, not late')
  assert.deepEqual(w.late, [])
  assert.deepEqual(w.movedOut, {})
  assert.deepEqual(te.teamWatch(stage, 'b', players, {}, null, spotLock).movedOut, { u: 'a' })
  assert.deepEqual(w.triesBy, { x: 4, y: 0, z: 0, u: 1 })
  // The team u left keeps u's wrong try: it was made there.
  assert.equal(te.teamWatch(stage, 'b', players, {}, null, spotLock).fails.sorteo, 1)
  assert.equal(te.teamWatch(stage, 'a', [], {}, null, spotLock).stuck, null)
})

test('teacher: moved in, moved out and late are told apart', () => {
  const stage = c.moveInStage(c.moveInStage(roundStage(), 'x', 'b', 3000), 'late', 'a', 3000)
  assert.deepEqual(te.rosterChanges(stage, 'a'), { movedIn: {}, movedOut: { x: 'b' }, late: ['late'] })
  assert.deepEqual(te.rosterChanges(stage, 'b'), { movedIn: { x: 'a' }, movedOut: {}, late: [] })
  // Moved back where they started: no change at all.
  assert.deepEqual(te.rosterChanges(c.moveInStage(stage, 'x', 'a', 3000), 'a').movedOut, {})
})

test('teacher: standing long at a shut lock counts toward stuck, an open one never does', () => {
  const spotLock = { aro: 'aro', monitor: 'monitor', camara: 'stats' }
  const t = (lock) => ({ n: 2, lock, answer: '1', ok: false, at: 2000 })
  const players = [pl('x', 'a', { tries: [t('stats')], spot: 'aro', round: 2 }), pl('y', 'a', { spot: 'aro', round: 2 })]
  // Just arrived at aro: the wrong try at stats weighs more.
  let since = te.trackDwell({}, { aro: 2 }, 10_000)
  assert.deepEqual(since, { aro: 10_000 })
  assert.equal(te.teamWatch(roundStage(), 'a', players, {}, null, spotLock, since, 10_000).stuck, 'stats')
  // Two of the dwell steps there: aro weighs 2, stats 1.
  since = te.trackDwell(since, { aro: 2 }, 10_000 + 2 * te.STUCK_DWELL_MS)
  assert.deepEqual(since, { aro: 10_000 }, 'the first time seen is kept')
  assert.equal(te.teamWatch(roundStage(), 'a', players, {}, null, spotLock, since, 10_000 + 2 * te.STUCK_DWELL_MS).stuck, 'aro')
  // Open, it is never stuck; and leaving the spot forgets the time.
  const solved = { aro: { by: 'x', at: 1, tries: 1, sec: 1 } }
  assert.equal(te.teamWatch(roundStage(), 'a', players, solved, null, spotLock, since, 10_000 + 2 * te.STUCK_DWELL_MS).stuck, 'stats')
  assert.deepEqual(te.trackDwell(since, { monitor: 1 }, 99), { monitor: 99 })
  // No fails and no dwell: nothing.
  assert.equal(te.teamWatch(roundStage(), 'a', [pl('y', 'a', { spot: 'aro', round: 2 })], {}, null, spotLock, {}, 10_000).stuck, null)
})

test('classroom: a round keeps the level and minutes it started with', () => {
  const teams = { a: ['x'], b: ['y'] }
  const start = c.startStage(null, teams, 7, 1000, { level: 'desafio', minutes: 20 })
  assert.equal(start.level, 'desafio')
  assert.equal(start.minutes, 20)
  const parsed = c.stageIn({ stage: JSON.parse(JSON.stringify(start)) })
  assert.equal(parsed.level, 'desafio')
  assert.equal(parsed.minutes, 20)
  const nextConfig = { level: 'inicial', minutes: 10, teamCount: 2 }
  assert.deepEqual(c.playedWith(parsed, nextConfig), { level: 'desafio', minutes: 20 }, 'the config for the next round does not change this one')
  const ended = c.endStage(parsed, 5000)
  assert.deepEqual(c.playedWith(ended, nextConfig), { level: 'desafio', minutes: 20 }, 'nor its end screens or report')
  assert.deepEqual(c.playedWith(c.stageIn({ stage: { ...ended, phase: 'lobby' } }), nextConfig), { level: 'inicial', minutes: 10 })
  assert.deepEqual(c.playedWith(null, nextConfig), { level: 'inicial', minutes: 10 })
  // A stage written before the copy falls back to the config.
  const { level, minutes, ...old } = start
  assert.deepEqual(c.playedWith(c.stageIn({ stage: old }), nextConfig), { level: 'inicial', minutes: 10 })
  // A bad level in the stage is not taken.
  assert.equal(c.stageIn({ stage: { ...start, level: 'facil' } }).level, undefined)
  // The report reads the round's.
  const report = r.buildReport({ stage: ended, config: nextConfig }, ended, [], { a: {}, b: {} })
  assert.equal(report.level, 'desafio')
  assert.equal(report.minutes, 20)
})

test('classroom: removeFromStage takes a new organizer off the rosters, seats stay', () => {
  const stage = roundStage()
  const out = c.removeFromStage(stage, 'x')
  assert.deepEqual(out.teams, { a: ['y', 'z'], b: ['u', 'v', 'w'] })
  assert.deepEqual(out.seats, stage.seats)
  assert.equal(c.removeFromStage(stage, 'nobody'), stage)
  const ended = roundStage({ phase: 'end', endedAt: 5000 })
  assert.equal(c.removeFromStage(ended, 'x'), ended)
  assert.deepEqual(c.removeFromStage(roundStage({ phase: 'paused', pausedAt: 3000 }), 'u').teams.b, ['v', 'w'])
  // Their parts go to the teammates present (the roster here); nobody else's change.
  const parts = [0, 1, 2, 3, 4, 5].map((i) => ({ lock: 'aro', part: i }))
  const before = c.dealTeam(parts, stage.seats.a, ro.presentOf(stage, 'a', null))
  const after = c.dealTeam(parts, out.seats.a, ro.presentOf(out, 'a', null))
  assert.ok(Object.values(before).includes('x'))
  assert.ok(!Object.values(after).includes('x'))
  for (const [part, id] of Object.entries(before)) if (id !== 'x') assert.equal(after[part], id)
})

test('classroom: a try counts for the team it was made for; each student ends in one team', () => {
  let stage = c.moveInStage(roundStage(), 'x', 'b', 3000)
  stage = c.moveInStage(stage, 'x', 'a', 5000)
  stage = c.withJoins({ ...stage, teams: { ...stage.teams, b: [...stage.teams.b, 'late'] } }, [{ id: 'late', team: 'b', at: 4000 }])
  assert.equal(c.teamAt(stage, 'x', 2000), 'a')
  assert.equal(c.teamAt(stage, 'x', 3500), 'b')
  assert.equal(c.teamAt(stage, 'x', 6000), 'a')
  assert.equal(c.teamAt(stage, 'late', 4500), 'b')
  assert.equal(c.teamAt(stage, 'nobody', 1), null)
  assert.equal(c.finalTeam(stage, 'x'), 'a')
  // The joins survive the room (stageIn) and are bounded.
  assert.deepEqual(c.stageIn({ stage: JSON.parse(JSON.stringify(stage)) }).joins, stage.joins)
  const many = c.withJoins(stage, Array.from({ length: 300 }, (_, i) => ({ id: 'x', team: 'a', at: 9000 + i })))
  assert.equal(many.joins.length, 120)

  // The report: members add up to the students; who tried a lock goes where the try was made.
  const tr = (lock, at, ok = false) => ({ n: 2, lock, answer: '1', ok, at })
  const moved = c.moveInStage(roundStage(), 'u', 'a', 3000)
  const players = ['x', 'y', 'z', 'u', 'v', 'w'].map((id) => pl(id, null, { tries: id === 'u' ? [tr('aro', 2000), tr('wifi', 4000)] : [] }))
  const ended = c.endStage(moved, 9000)
  const report = r.buildReport({ stage: ended }, ended, players, { a: {}, b: {} })
  const byTeam = Object.fromEntries(report.teams.map((t) => [t.team, t]))
  assert.equal(byTeam.a.members + byTeam.b.members, players.length, 'members sum to the students')
  assert.deepEqual([byTeam.a.members, byTeam.b.members], [4, 2])
  assert.deepEqual(byTeam.b.perLockPeople, { aro: 1 }, 'the try before the move stays with b')
  assert.deepEqual(byTeam.a.perLockPeople, { wifi: 1 })
  assert.equal(report.students.find((s) => s.id === 'u').team, 'a')
})

test('round: one team only for a handful of students', () => {
  assert.equal(ro.minTeams(5), 1)
  assert.equal(ro.minTeams(6), 2)
  assert.equal(ro.minTeams(30), 2)
})

test('classroom: one lead window, claimed only when it has gone quiet', () => {
  const lead = { id: 'profe#lap', at: 10_000 }
  assert.deepEqual(c.leadIn({ lead }), lead)
  assert.equal(c.leadIn({ lead: { id: '', at: 1 } }), null)
  assert.equal(c.leadIn({}), null)
  assert.equal(c.leaderOf(lead, 'profe#lap', 11_000), 'lead', 'mine')
  assert.equal(c.leaderOf(lead, 'profe#lap', 99_000), 'lead', 'mine even if late: it beats again')
  // Another window, the same person's phone included: follows while the lead is fresh.
  assert.equal(c.leaderOf(lead, 'profe#phone', 10_000 + c.LEAD_STALE_MS), 'follow')
  assert.equal(c.leaderOf(lead, 'p2#w', 12_000), 'follow')
  // Quiet past LEAD_STALE_MS (tab closed, app quit, or reopened with a new id): claim.
  assert.equal(c.leaderOf(lead, 'profe#reopened', 10_001 + c.LEAD_STALE_MS), 'claim')
  assert.equal(c.leaderOf(null, 'p2#w', 0), 'claim', 'no lead yet')
  assert.equal(c.leaderOf(lead, undefined, 0), 'follow')
  // A duplicated tab copies sessionStorage: the same id, so both "lead" (accepted, see leaderOf).
  assert.equal(c.leaderOf(lead, 'profe#lap', 11_000), 'lead')
  assert.ok(c.LEAD_BEAT_MS * 2 < c.LEAD_STALE_MS, 'a beat or two can be lost before a claim')
  // A stage written with the old `lead` field: ignored.
  assert.equal('lead' in c.stageIn({ stage: { ...roundStage(), lead: 'profe' } }), false)
})

/* ---------- sim ---------- */

const si = await import('../el-live-de-nico/src/sim.ts')
const LIVE = JSON.parse((await import('node:fs')).readFileSync(new URL('../el-live-de-nico/data/live.json', import.meta.url), 'utf8'))
const SIM_SPOTS = { wifi: 'router', aro: 'aro', monitor: 'monitor', merch: 'merch', sorteo: 'celular', stats: 'camara', puerta: 'puerta' }

/**
 * A whole simulated class with no page: the bots join, the round starts, the clock runs in steps of `step`
 * seconds of play and the round ends as the organizer ends it (every team out or out of time). `grantAt`
 * gives the hint-asker team one more hint at that second, as the teacher would.
 */
function runSim({ seed = 7, step = 1, level = 'medio', grantAt = null } = {}) {
  const teamIds = LIVE.teams.map((t) => t.id)
  const bots = si.simClass(LIVE.bots, teamIds)
  let st = {}
  const set = (op) => (st = { ...st, [op.key]: op.value })
  bots.forEach((b, i) => set(si.simJoinOp(b, i, 'centro')))
  const players = c.playersIn(st)
  const { teams } = c.proposeTeams(players, si.SIM_TEAMS, teamIds)
  const t0 = 1_000_000
  set({ key: 'stage', value: c.startStage(null, teams, seed, t0, { level, minutes: LIVE.minutes }) })
  const limit = LIVE.minutes * 60
  const ctx = { bots, locks: ro.roundLocks(c.stageIn(st), teamIds, level, LIVE.doorWord, LIVE.locks), maxHints: LIVE.hints, limit, penalty: LIVE.penaltySeconds, spots: SIM_SPOTS, doorWord: LIVE.doorWord }
  const plan = si.simPlans(c.stageIn(st), teamIds, limit, SIM_SPOTS)
  let ops = 0
  for (let sec = step; sec <= limit + step; sec += step) {
    const now = t0 + sec * 1000
    if (grantAt !== null && sec === grantAt) {
      const asker = Object.keys(teams).find((t) => si.profileOf(c.stageIn(st), t, teamIds) === 'hint-asker')
      set({ key: 'grant', value: { [asker]: 1 } })
    }
    for (const ev of si.due(plan, sec - step, sec)) for (const op of si.simOps(st, c.stageIn(st), ev, now, ctx)) (set(op), ops++)
    const stage = c.stageIn(st)
    const everyone = c.playersIn(st)
    const done = c.validDone(st, stage, everyone)
    if (Object.keys(stage.teams).every((t) => done[t] || ro.teamTimeLeft(stage, t, everyone, now, limit, LIVE.penaltySeconds) <= 0)) {
      set({ key: 'stage', value: c.endStage(stage, now) })
      break
    }
  }
  const stage = c.stageIn(st)
  const everyone = c.playersIn(st)
  const holders = Object.fromEntries(Object.keys(stage.teams).map((t) => [t, ro.teamHolders(stage, t, ctx.locks[t], stage.seats[t])]))
  return { st, stage, teams, teamIds, bots, ops, report: r.buildReport(st, stage, everyone, holders, LIVE.hints), everyone }
}

test('sim: the class is 4 teams of 4 with two quiet bots, and a plan is the same for the same seed', () => {
  const bots = si.simClass(LIVE.bots, LIVE.teams.map((t) => t.id))
  assert.equal(bots.length, 16)
  assert.equal(new Set(bots.map((b) => b.team)).size, 4)
  assert.equal(bots.filter((b) => b.quiet).length, 2)
  assert.equal(new Set(bots.map((b) => b.name)).size, 16)
  const a = si.simPlan(42, 'turbo', 'fast', 900, SIM_SPOTS)
  assert.deepEqual(a, si.simPlan(42, 'turbo', 'fast', 900, SIM_SPOTS))
  assert.notDeepEqual(a, si.simPlan(43, 'turbo', 'fast', 900, SIM_SPOTS))
  assert.deepEqual(runSim({ seed: 9 }).report, runSim({ seed: 9 }).report)
})

test('sim: right and wrong texts are what they say, on every lock and level', () => {
  for (const level of LEVELS)
    for (const seed of SEEDS.slice(0, 60))
      for (const lock of cu.resolveLocks(m.makeLocks(seed, level, LIVE.doorWord), LIVE.locks)) {
        assert.ok(cu.checkLock(lock, si.rightText(lock)), `${lock.lock} ${level} ${seed}: ${si.rightText(lock)}`)
        for (let j = 0; j < 4; j++) assert.ok(!cu.checkLock(lock, si.wrongText(lock, j)), `${lock.lock} ${level} ${seed}: ${si.wrongText(lock, j)}`)
      }
})

test('sim: a whole class ends within the round with stuck, quiet and hint signals in the report', () => {
  for (const seed of [1, 7, 99, 2024, 31337]) {
    for (const level of LEVELS) {
      const { stage, report, teams, teamIds } = runSim({ seed, level })
      const sec = c.elapsedPlay(stage, stage.endedAt)
      assert.equal(stage.phase, 'end', `${seed} ${level}`)
      assert.ok(sec <= LIVE.minutes * 60, `ended at ${sec}`)
      const prof = (t) => si.profileOf(stage, t, teamIds)
      const row = (p) => report.teams.find((t) => prof(t.team) === p)
      // fast, hint-asker and steady get out, the fast one first; the stuck one does not, and merch costs.
      assert.ok(row('fast').doneSec !== null && row('steady').doneSec !== null && row('hint-asker').doneSec !== null, `${seed} ${level} ${JSON.stringify(report.teams)}`)
      assert.ok(row('fast').doneSec < row('steady').doneSec)
      assert.equal(row('stuck-on-merch').doneSec, null)
      assert.equal(row('stuck-on-merch').locks, 5)
      const merch = report.topics.find((t) => t.lock === 'merch')
      assert.equal(merch.opened, 3)
      assert.ok(merch.hintTeams >= 2, `${seed} ${level} ${JSON.stringify(report.topics)}`)
      assert.equal(r.struggles(report)[0]?.lock, 'merch')
      // Two quiet members, and the hint-asker used every hint.
      assert.equal(report.teams.reduce((n, t) => n + t.silent.length, 0), 2)
      assert.ok(report.topics.reduce((n, t) => n + t.hints, 0) >= LIVE.hints + 1)
      assert.equal(Object.keys(teams).length, 4)
    }
  }
})

test('sim: the stuck team shows as stuck on merch in the teacher view', () => {
  const { st, stage, teamIds, everyone } = runSim({ seed: 5 })
  const stuck = Object.keys(stage.teams).find((t) => si.profileOf(stage, t, teamIds) === 'stuck-on-merch')
  const watch = te.teamWatch(stage, stuck, everyone, c.validSolved(st, stage, everyone)[stuck], null, SIM_SPOTS)
  assert.ok(watch.fails.merch >= 7)
  const quiet = Object.keys(stage.teams).flatMap((t) => te.teamWatch(stage, t, everyone, {}, null, SIM_SPOTS).quiet)
  assert.equal(quiet.length, 2)
})

test('sim: bots type the real door word, and a near miss when wrong', () => {
  const { st, stage } = runSim({ seed: 13 })
  const door = Object.values(st).filter((v) => v && Array.isArray(v.tries)).flatMap((v) => v.tries).filter((t) => t.lock === 'puerta')
  assert.ok(door.some((t) => t.ok) && door.some((t) => !t.ok))
  for (const t of door) assert.equal(m.checkDoor(LIVE.doorWord, t.answer), t.ok, t.answer)
  for (const word of [LIVE.doorWord, 'AAAAAA', 'ABCDEF', 'EN VIVO']) assert.ok(!m.checkDoor(word, si.nearMiss(word)), word)
  assert.equal(stage.phase, 'end')
})

test('sim: a hint the teacher grants is used by the hint-asker team', () => {
  const plain = runSim({ seed: 11 })
  const granted = runSim({ seed: 11, grantAt: 30 })
  const asked = (x) => {
    const t = Object.keys(x.stage.teams).find((k) => si.profileOf(x.stage, k, x.teamIds) === 'hint-asker')
    return c.validHints(x.st, x.stage, x.everyone, LIVE.hints)[t].length
  }
  assert.equal(asked(plain), LIVE.hints)
  assert.equal(asked(granted), LIVE.hints + 1)
})

test('sim: nothing happens while paused or before the countdown ends, and the clock changes speed without a jump', () => {
  const { stage } = runSim({ seed: 3 })
  const ctx = { bots: [], locks: {}, maxHints: 3, limit: 900, penalty: 10, spots: SIM_SPOTS, doorWord: LIVE.doorWord }
  const ev = { at: 1, team: 'turbo', kind: 'walk', who: 0, spot: 'aro' }
  assert.deepEqual(si.simOps({}, { ...stage, phase: 'paused' }, ev, stage.startedAt + 5000, ctx), [])
  assert.deepEqual(si.simOps({}, { ...stage, phase: 'play' }, ev, stage.startedAt - 1, ctx), [])
  const clock = { real: 1000, sim: 5000, speed: 1 }
  assert.equal(si.simNow(clock, 2000), 6000)
  const fast = si.withSpeed(clock, si.FAST, 2000)
  assert.equal(si.simNow(fast, 2000), 6000)
  assert.equal(si.simNow(fast, 3000), 16000)
  // Timers stalled for a minute (a hidden tab): the class goes on from where it was, it does not jump 10 minutes.
  assert.equal(si.simAt(fast, 3000, 63000, 1000), 26000)
  const resumed = si.afterGap(fast, 3000, 63000, 1000)
  assert.equal(si.simNow(resumed, 63000), 26000)
  assert.equal(si.simNow(resumed, 63500), 31000)
  assert.equal(si.afterGap(fast, 3000, 3200, 1000), fast)
})

test('sim: practice teammates walk to where the student is, or react; never try', () => {
  const stage = c.startStage(null, { turbo: ['you', 'bot-1', 'bot-2'] }, 1, 0)
  const st = { 'p.bot-1': { name: 'A', ch: 1, team: 'turbo', spot: 'centro', tries: [], joined: 1 }, 'p.bot-2': { name: 'B', ch: 2, team: 'turbo', spot: 'centro', tries: [], joined: 2 } }
  const rng = m.mulberry32(5)
  const places = Object.values(SIM_SPOTS)
  for (let i = 0; i < 50; i++) {
    const op = si.practiceStep(st, stage, ['bot-1', 'bot-2'], 'aro', places, rng, 10)
    if (!op) continue
    assert.match(op.key, /^p\.bot-/)
    assert.deepEqual(op.value.tries, [])
  }
  assert.equal(si.practiceStep(st, { ...stage, phase: 'end' }, ['bot-1'], 'aro', places, rng, 10), null)
})

test('round: only a room with no place left is "full"; any other refusal is practice', () => {
  assert.equal(ro.roomIsFull({ status: 'over_budget', budget: 'participants', limit: 48 }), true)
  assert.equal(ro.roomIsFull({ status: 'over_budget', budget: 'rate', limit: 60 }), false)
  assert.equal(ro.roomIsFull({ status: 'unsupported', reason: 'Shared state is not available here.' }), false)
  assert.equal(ro.roomIsFull(undefined), false)
})

test('math: the door opens with its word in any language the page ships', async () => {
  const fs = await import('node:fs')
  const live = JSON.parse(fs.readFileSync(new URL('../el-live-de-nico/data/live.json', import.meta.url), 'utf8'))
  const en = JSON.parse(fs.readFileSync(new URL('../el-live-de-nico/locales/en.json', import.meta.url), 'utf8'))
  const words = [live.doorWord, en['data.live.doorWord'].text]
  assert.deepEqual(words, ['ENVIVO', 'GOLIVE'])
  for (const t of ['envivo', 'En vivo', 'ÉN VIVO', 'golive', 'Go live', 'GO-LIVE']) assert.ok(m.opensDoor(words, t), t)
  for (const t of ['', 'vivo', 'live', 'envivogolive']) assert.ok(!m.opensDoor(words, t), t)
  assert.ok(!m.opensDoor([live.doorWord], 'golive'))
})

test('round: a student who joins mid-round gets the room clock from the next beat', () => {
  const stage = stageAt()
  // The phone is 40 s behind the organizer: the beat it sees arrive is stamped 40 s ahead of it.
  let seen = ro.observeStage(ro.UNSEEN, stage, true, 1_000_000, true, ro.lastWriteAt(stage, { at: 1_038_000 }))
  // Found on arrival: an old beat says nothing.
  assert.deepEqual(seen.clock, { offset: 0, n: null })
  seen = ro.observeStage(seen, stage, true, 1_003_000, true, ro.lastWriteAt(stage, { at: 1_043_000 }))
  assert.deepEqual(seen.clock, clockAt(40_000))
  // A later beat that arrives late reads lower: kept.
  seen = ro.observeStage(seen, stage, true, 1_010_000, true, ro.lastWriteAt(stage, { at: 1_048_000 }))
  assert.deepEqual(seen.clock, clockAt(40_000))
  // The same beat again changes nothing; a beat seen while the page was hidden is remembered, not read.
  assert.equal(ro.observeStage(seen, stage, true, 1_011_000, true, 1_048_000), seen)
  const hidden = ro.observeStage(seen, stage, true, 1_012_000, false, 1_100_000)
  assert.deepEqual(hidden.clock, clockAt(40_000))
  assert.equal(hidden.wrote, 1_100_000)
  // A move's join is a write too; network delay is not skew.
  const moved = { ...stage, joins: [{ id: 'x', team: 'a', at: 1_001_000 }] }
  assert.equal(ro.lastWriteAt(moved, null), 1_001_000)
  assert.equal(ro.lastWriteAt(moved, { at: 1_000_500 }), 1_001_000)
  assert.equal(ro.lastWriteAt(stage, null), null)
  const lobby = ro.observeStage(ro.UNSEEN, stageAt({ phase: 'lobby' }), true, 1_000_000, true, 1)
  assert.deepEqual(ro.observeStage(lobby, stageAt({ phase: 'lobby' }), true, 1_000_000, true, 1_090_000).clock, { offset: 0, n: null })
  assert.deepEqual(ro.clockFromWrite(stage, 1_001_000, 1_000_000, { offset: 0, n: null }), clockAt(0))
})

test('round: the lobby offers the count the teacher\'s setup shows', () => {
  // Nothing set: one team under six students, as the proposal makes (it used to offer 2).
  for (const students of [0, 1, 3, 5]) assert.equal(ro.lobbyTeamCount(students, undefined, 8), 1)
  // A setting is kept while the class arrives, as the setup's stepper shows it.
  for (const students of [1, 5]) assert.equal(ro.lobbyTeamCount(students, 4, 8), 4)
  // Under six, the proposal makes one team whatever the setting.
  const five = Array.from({ length: 5 }, (_, i) => ({ ...player(i + 1), team: i % 2 ? 'pixel' : 'turbo' }))
  assert.equal(Object.keys(c.proposeTeams(five, 2, ['turbo', 'pixel']).teams).filter((t) => c.proposeTeams(five, 2, ['turbo', 'pixel']).teams[t].length).length, 1)
  assert.equal(ro.lobbyTeamCount(6, undefined, 8), ro.defaultTeamCount(6, 8))
  assert.equal(ro.lobbyTeamCount(6, 1, 8), 2)
  assert.equal(ro.lobbyTeamCount(30, 6, 8), 6)
  assert.equal(ro.lobbyTeamCount(30, 12, 8), 8)
  assert.equal(ro.lobbyTeamCount(30, undefined, 0), 0)
})

test('a lobby change stays shown until the room holds it, compared by content', () => {
  const base = { name: 'Aye', ch: 0, team: 'turbo', tries: [] }
  const sent = { name: 'Aye', ch: 3, team: 'turbo', tries: [] }
  // Kunobi answers before its new state arrives, and every update rebuilds the values: a copy of the old one is not "changed".
  assert.equal(ro.overlaySettled(structuredClone(base), base, sent), false)
  assert.equal(ro.overlaySettled({ tries: [], team: 'turbo', ch: 3, name: 'Aye' }, base, sent), true)
  // Another window of the same student, or the organizer taking the value out.
  assert.equal(ro.overlaySettled({ ...base, ch: 5 }, base, sent), true)
  assert.equal(ro.overlaySettled(undefined, base, sent), true)
  assert.equal(ro.overlaySettled(base, base, undefined), false)
  assert.equal(ro.sameValue({ a: 1, b: undefined }, { a: 1 }), true)
  assert.equal(ro.sameValue([1, 2], { 0: 1, 1: 2 }), false)
})

test('a lobby write the room did not take goes again; a refused one does not', () => {
  for (const s of ['unavailable', 'over_budget', 'not_joined']) assert.equal(ro.retryableWrite(s), true, s)
  for (const s of ['denied', 'rejected', 'revoked', 'applied']) assert.equal(ro.retryableWrite(s), false, s)
})
