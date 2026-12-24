'use strict'

// Run with node tests/finance.cjs [seeds per policy and mode].
// The longer release sweep uses 150 seeds, the same grid as tests/engine.cjs.
const assert = require('node:assert/strict')
const F = require('../engine.js')
const { choose } = require('./engine.cjs')

const tenths = n => Math.round(n * 10)
const move = (s, ...actions) => {
  for (const id of actions) assert.ok(F.act(s, id), 'Rejected ' + id)
}

// Independent close calculation in whole dollars. Rates are per thousand packs.
// The generated policies never start an expansion or formulation. The targeted
// cases below cover the resulting changes to the forward order estimate.
function reference(s) {
  const post = dollars => Math.floor((dollars + 50000) / 100000)
  const overhead = post(1600000 + 800000 * (s.teams - 2) +
    60000 * (s.capacity - 10) + 5000 * s.quality)
  let capacity = s.capacity, made = 0, sales = 0, royalties = 0
  for (const p of s.projects) if (p.job?.kind === 'stock') capacity -= 4
  const products = s.projects.filter(p => p.stage >= 6)
  const priority = products.findIndex(p => p.id === s.priority)
  if (priority > 0) products.unshift(...products.splice(priority, 1))
  const stock = []
  for (const p of products) {
    function orders(offset) {
      const age = p.age + offset
      const percent = [100, 78, 54][p.access]
      const ramp = s.tech[11] || age >= 2 ? 100 : age === 1 ? 80 : 60
      const exclusivity = age < 16 ? 100 : age < 20 ? 55 : 30
      const modifier = s.market?.a === p.area && s.market.until > s.quarter + offset ? s.market.n : 0
      const access = s.minutes?.votes.filter(([id,choice])=>require('../cases.js')[id].options[choice][2]==='access').length||0
      const base = p.demand + (p.access===0&&access>=2?1:0) + modifier + (p.formula ? 2 : 0) + (p.expand ? 4 : 0)
      return Math.max(1, Math.floor((base * percent * ramp * exclusivity + 500000) / 1000000))
    }
    const demand = orders(0)
    const shipped = Math.min(demand, p.stock + capacity)
    const manufactured = Math.max(0, shipped - p.stock)
    made += manufactured
    capacity -= manufactured
    if (s.tech[10]) stock.push(Math.max(0, Math.min(2, orders(1)) - (p.stock + manufactured - shipped)))
    const price = (p.stage === 7 ? [780000, 936000, 1092000] : [1500000, 1800000, 2100000])[p.access]
    const revenue = post(shipped * price)
    const share = (s.bridge ? 12 : 0) + Math.round(100 * p.royalty)
    sales += revenue
    royalties += post(revenue * share * 1000)
  }
  made += Math.min(capacity, stock.reduce((x, y) => x + y, 0))
  const cost = made * (s.tech[9] ? 5 : 6)
  return {
    cash: (tenths(s.cash) + sales - royalties - cost - overhead) / 10,
    overhead: overhead / 10,
    production: (tenths(s.books.production) + cost) / 10,
    royalty: royalties / 10, revenue: sales / 10
  }
}

// A prior engine and its policy selector may also supply the input states.
// This lets us verify the new preview on a complete historical run as well.
function audit(seeds, engine = F, policy = choose) {
  let closes = 0, campaigns = 0, differences = 0
  const results = {won: 0, lost: 0, playing: 0}
  for (const mode of ['founder', 'rescue', 'cliff', 'daily']) {
    for (const strategy of ['staggered', 'parallel', 'thorough', 'partnership', 'guided']) {
      for (let seed = 1; seed <= seeds; seed++) {
        const s = engine.newGame(mode, Math.imul(seed, 0x9e3779b1) >>> 0)
        campaigns++
        for (let q = 1; q <= 96 && s.status === 'playing'; q++) {
          const opening = s.cash
          const done = new Set()
          for (let n = 0; ; n++) {
            assert.ok(n < 35, 'Decision loop')
            const id = policy(s, engine.actions(s), strategy, done)
            if (id === 'next') break
            assert.ok(engine.act(s, id))
            done.add(id)
          }
          const expected = reference(s)
          assert.equal(F.projectClose(s), expected.cash, [mode, strategy, seed, q].join('/'))
          assert.ok(engine.act(s, 'next'))
          const row = s.history.at(-1)
          const match = Object.keys(expected).every(k => row[k] === expected[k])
          if (!match) differences++
          if (engine === F) assert.ok(match, JSON.stringify({mode, strategy, seed, q, row, expected}))
          assert.equal(row.cash, s.cash)
          assert.equal(tenths(row.net), tenths(s.cash) - tenths(opening))
          closes++
        }
        results[s.status]++
      }
    }
  }
  return {campaigns, closes, differences, ...results}
}
module.exports = {audit,reference}

function preview(s) {
  const before = structuredClone(s)
  const cash = F.projectClose(s)
  assert.equal(F.projectClose(s), cash)
  assert.deepEqual(s, before, 'A preview mutated the game or consumed randomness')
  move(s, 'next')
  move(before, 'next')
  assert.deepEqual(s, before)
  assert.equal(s.cash, cash)
  return cash
}

const tests = []
const test = (label, check) => tests.push({label, check})

test('PF-01: an impending loss and the available grant are both visible before closing', () => {
  const s = F.newGame('rescue')
  move(s, 'hire', 'hire', 'hire', 'hire', 'diligence')
  assert.equal(s.cash, 4)
  assert.equal(preview(structuredClone(s)), -1.2)
  move(s, 'grant')
  assert.equal(preview(s), 20.8)
  for (const cash of [1.9, 2, 2.1]) {
    const edge = F.newGame()
    Object.assign(edge, {cash, grant: true, bridge: true})
    assert.equal(preview(edge), (tenths(cash) - 20) / 10)
    assert.equal(edge.status, cash < 2 ? 'lost' : 'playing')
    if (edge.status === 'lost') assert.equal(F.projectClose(edge), edge.cash)
  }
})

test('PF-01: marketed products, reservations, priority, safety stock and a pending study', () => {
  const s = F.newGame('cliff')
  const live = s.projects[0]
  Object.assign(live, {age: 15, demand: 9, stock: 0, royalty: .22})
  s.projects.push({...live, id:'PF-205', access:0, royalty:.18},
    {...live, id:'PF-206', stage:5, access:-1, royalty:0})
  s.tech[10] = true
  move(s, 'priority:PF-205', 'stock:PF-206', 'discover:0', 'study:PF-101')
  const expected = reference(s)
  assert.equal(preview(s), expected.cash)
  assert.equal(live.sales, 0)
  assert.equal(s.projects[1].sales, 9)
  assert.equal(s.projects[2].stock, 4)
  assert.equal(s.expired, 2)
  const insolvent = F.newGame('cliff')
  Object.assign(insolvent.projects[0], {age:20, stage:7, stock:0})
  insolvent.cash = 0
  assert.ok(preview(insolvent) < 0)
  assert.equal(insolvent.status, 'lost')
})

test('PF-02: exact ties post half up for overhead and royalties', () => {
  const s = F.newGame()
  move(s, 'hire', 'hire', 'hire', 'qa', 'capacity', 'capacity', 'diligence', 'license')
  assert.equal(s.cash, 51)
  for (let q = 1; q <= 10; q++) {
    assert.equal(preview(s), (510 - q * 52) / 10)
    assert.equal(s.history.at(-1).overhead, 5.2)
  }
  assert.equal(s.status, 'lost')
  const t = F.newGame('founder', 2)
  move(t, 'license')
  for (let i = 0; i < 80 && !t.launches; i++) move(t, F.view(t).next)
  assert.equal(t.launches, 1)
  preview(t)
  assert.equal(t.history.at(-1).revenue, 7.5)
  assert.equal(t.history.at(-1).royalty, 1.4)
  assert.equal(t.cash, 46.5)
})

test('PF-02/PF-15: the $40M gate, independent cash flow and completed quarters', () => {
  const s = F.newGame('cliff')
  const p = s.projects[0]
  Object.assign(p, {stage:7, age:20, access:0, demand:10, stock:0})
  s.projects.push({...p, id:'PF-205', area:1}, {...p, id:'PF-206', area:2})
  Object.assign(s, {quarter:4, quality:90, reach:160000, delivered:160, requested:160,
    approvals:3, launches:3, expired:3})
  s.history = Array.from({length:3}, () => ({...s.books, finance:5, revenue:2, net:7}))
  const change = tenths(F.projectClose(s)) - tenths(s.cash)
  for (const target of [399, 400, 401]) {
    const edge = structuredClone(s)
    edge.cash = (target - change) / 10
    assert.equal(preview(edge), target / 10)
    assert.equal(edge.status, target < 400 ? 'playing' : 'won')
    if (edge.status === 'won') {
      const noBonus = F.view({...edge, status:'playing'}).score
      assert.equal(F.view(edge).score - noBonus, 600 - 6 * 4)
      assert.equal(F.projectClose(edge), edge.cash)
    }
  }
  // Funding is excluded. Zero flow must still fail, +$0.1M must pass.
  for (const margin of [0, 1]) {
    const edge = structuredClone(s)
    edge.history[0].net = (50 - 40 - change + margin) / 10
    preview(edge)
    assert.equal(edge.status, margin === 0 ? 'playing' : 'won')
  }
})

test('PF-07: whole-quarter runway, break-even and profitable sales', () => {
  const s = F.newGame()
  move(s, 'hire', 'capacity', 'capacity', 'capacity', 'capacity', 'next')
  assert.equal(s.cash, 58.8)
  assert.equal(s.history[0].overhead, 4.2)
  for (const [cash, runway] of [[58.7,13], [58.8,14], [58.9,14]]) {
    assert.equal(F.view({...s,cash}).runway, runway)
  }
  move(s, ...Array(14).fill('next'))
  assert.equal(s.cash, 0)
  assert.equal(s.status, 'playing')
  const t = F.newGame('cliff')
  move(t, 'next')
  assert.equal(F.view(t).runway, null)
  Object.assign(t.history[0], {revenue:3.3, overhead:2, production:1.1, royalty:.2})
  assert.equal(F.view(t).runway, null)
})

test('PF-10: known formulation completion affects the forecast before the next close', () => {
  const s = F.newGame('cliff', 1)
  move(s, 'tech:8', 'next', 'tech:10', 'next', 'next', 'formula:PF-104', 'next')
  const before = structuredClone(s)
  assert.equal(F.view(s).projects[0].stats['Next Q'], '8k')
  assert.equal(F.view(s, 'zh').projects[0].stats['下季'], '8 千')
  assert.deepEqual(s, before)
  preview(s)
  assert.equal(F.view(s).projects[0].stats.Demand, '8k')
})

test('PF-10: expiry, expiring market windows, immediate ramp and uncertain indications', () => {
  for (const age of [0, 15, 19]) {
    const s = F.newGame('cliff')
    const p = s.projects[0]
    Object.assign(p, {age, stage:age >= 16 ? 7 : 6, demand:10, access:0})
    s.market = {a:0, n:3, until:2}
    s.tech[10] = true
    if (age === 0) s.upgrade = {i:11, left:1}
    const forecast = F.view(s).projects[0].stats['Next Q']
    assert.equal(forecast, age === 0 ? '10k' : age === 15 ? '6k' : '3k')
    preview(s)
    assert.equal(F.view(s).projects[0].stats.Demand, forecast)
  }
  const s = F.newGame('cliff')
  s.tech[10] = true
  move(s, 'expand:PF-104', 'next', 'next')
  const frozen = structuredClone(s)
  const p = F.view(s).projects[0]
  assert.equal(p.stats['Next Q'], p.stats.Demand)
  assert.match(p.details, /excludes the pending indication/)
  assert.deepEqual(s, frozen)
  preview(s)
})

test('PF-14: the inherited approval affects same-field and cross-field studies, with caps', () => {
  const s = F.newGame('cliff', 4)
  assert.deepEqual(s.exp, [1,0,0])
  move(s, 'discover:0')
  const p = F.view(s).projects[1]
  assert.equal(p.stats.Expertise, '+2%')
  assert.match(p.actions[0].desc, /97%/)
  move(s, 'study:PF-101')
  assert.equal(s.projects[1].job.odds, 97)
  // This seed's first study falls between the two odds. Only the credit differs.
  const credited = F.newGame('cliff', 147)
  const uncredited = structuredClone(credited)
  uncredited.exp[0] = 0
  for (const sample of [credited, uncredited]) move(sample, 'discover:0', 'study:PF-101', 'next')
  assert.equal(credited.projects[1].stage, 1)
  assert.equal(uncredited.projects[1].stage, 0)
  const t = F.newGame('cliff', 4)
  move(t, 'discover:1')
  Object.assign(t.projects[1], {stage:2, aptitude:0})
  t.tech[13] = true
  move(t, 'study:PF-102')
  assert.equal(t.projects[1].job.odds, 76)
  const capped = F.newGame('cliff', 4)
  capped.exp[0] = 4
  move(capped, 'discover:0')
  assert.equal(F.view(capped).projects[1].stats.Expertise, '+6%')
  move(capped, 'study:PF-101')
  assert.equal(capped.projects[1].job.odds, 98)
})

test('PF-14: one-time migration preserves a prior study, expanded indications and ledger rows', () => {
  const s = F.newGame('cliff', 4)
  s.exp[0] = 0
  move(s, 'next', 'discover:0', 'study:PF-101')
  s.projects[0].expand = true
  s.exp[1]++
  const expected = structuredClone(s)
  expected.exp[0]++
  assert.equal(expected.projects[1].job.odds, 95)
  F.restoreExpertise(s)
  F.restoreExpertise(s)
  assert.deepEqual(s, expected)
  for (const mode of ['founder','rescue','daily','cliff']) {
    const current = F.newGame(mode)
    F.restoreExpertise(current)
    assert.deepEqual(current, F.newGame(mode))
  }
})

test('PF-20: precise post-patent prices, plan quotes and sales agree in both languages', () => {
  const s = F.newGame('cliff', 3)
  move(s, ...Array(6).fill('next'))
  for (const [i, price] of [0.78, 0.936, 1.092].entries()) {
    const t = structuredClone(s)
    if (t.projects[0].access !== i) move(t, 'access:PF-104:' + i)
    const a = F.view(t).projects[0], b = F.view(t, 'zh').projects[0]
    assert.equal(a.stats['Price / 1k'], '$' + price + 'M')
    assert.equal(b.stats['千份价格'], a.stats['Price / 1k'])
    assert.ok(a.actions.find(x => x.id === 'access:PF-104:' + i).desc.includes('$' + price + 'M'))
    const expected = reference(t)
    preview(t)
    assert.equal(t.history.at(-1).revenue, expected.revenue)
    if (i === 1) {
      assert.equal(a.stats.Demand, '5k')
      assert.equal(expected.revenue, 4.7)
    }
  }
})

if (require.main === module) {
  const seeds = Number(process.argv[2] || 2)
  assert.ok(Number.isSafeInteger(seeds) && seeds > 0)
  for (const {label, check} of tests) {
    check()
    console.log('✓', label)
  }
  console.log(tests.length, 'finance groups passed')
  console.log('Independent settlement audit', audit(seeds))
}
