'use strict'
// Run with node tests/storage.cjs. No browser, network or real player data.
const assert = require('node:assert/strict')
const F = require('../engine.js')
const story = require('../story.js')
const PFStorage = require('../storage.js')
const prefs = {lang: 'en', sound: false, motion: true, legacy: 2, best: 1234}
const create = () => F.newGame('founder', 1, 2)
const encode = game => JSON.stringify({game, prefs})
const act = (game, ...moves) => {
  for (const id of moves) assert.ok(F.act(game, id), 'Expected legal move ' + id)
  return game
}
function device(raw = null) {
  return {
    raw, writes: 0,
    getItem(key) {
      assert.equal(key, 'pf.v1')
      if (this.denyReads) throw Error('Read denied')
      return this.raw
    },
    setItem(key, value) {
      assert.equal(key, 'pf.v1')
      if (this.denyWrites) throw Error('Quota exceeded')
      this.raw = value
      this.writes++
    }
  }
}

let passed = 0
function test(name, fn) {
  fn()
  passed++
  console.log('✓', name)
}

test('Load a v1 campaign, apply preferences, preserve best and legacy, reset explicitly', () => {
  const d = device(encode(create())), store = PFStorage.open(d)
  const {game} = store.data
  assert.deepEqual(store.data, JSON.parse(d.raw))
  assert.ok(store.save(game, {...prefs, lang: 'zh', legacy: 0, best: 0}, {prefsOnly: true}))
  assert.deepEqual(PFStorage.open(d).data, {game, prefs: {...prefs, lang: 'zh'}})
  const cleared = {...prefs, legacy: 0, best: 0}
  assert.ok(store.save(F.newGame(), cleared, {reset: true}))
  assert.deepEqual(PFStorage.open(d).data.prefs, cleared)
})

test('Refresh v1.3 votes and both hospital pledges without repeating any payments', () => {
  for (const bid of [0, 1]) {
    const current = F.newGame('cliff', 1)
    assert.ok(F.vote(current, 1, 0))
    assert.ok(F.vote(current, 3, 0))
    delete current.minutes.drugs // Historic minutes had no drug snapshots.
    if (bid) act(current, 'access:PF-104:0')
    act(current, 'ferry:' + bid, 'next')
    const old = structuredClone(current)
    const packs = bid ? '8/8' : '6/6'
    old.log[0] = [1, 'Harbour ferry · 1/3 · ' + packs + 'k · Delivery confirmed',
      '港湾渡轮 · 1/3 · ' + packs + ' 千份 · 已确认送达']
    old.log[1] = bid ? [1, 'Sign island route −$4M', '签约海岛航线 −$4M'] :
      [1, 'Sign coastal route −$2M', '签约沿岸航线 −$2M']
    old.log[2 + bid] = [1, 'File 17 · Sponsor clinic journeys', '17 号档案 · 资助异地就诊']
    old.log[3 + bid] = [1, 'File 17 · Renew the private atlas −$2M', '17 号档案 · 续订商业图谱 −$2M']
    const d = device(encode(old)), loaded = PFStorage.open(d), stale = PFStorage.open(d)
    assert.equal(loaded.status, 'ok')
    assert.deepEqual(loaded.data.game, current)
    assert.equal(d.writes, 0)
    const g = loaded.data.game
    assert.ok(loaded.save(g, {...prefs, sound: true}, {prefsOnly: true}))
    assert.deepEqual(PFStorage.open(d).data, {game: current, prefs: {...prefs, sound: true}})
    assert.equal(stale.save(stale.data.game, prefs), false)
    assert.equal(stale.status, 'conflict')
    act(g, 'next', 'next', 'next')
    assert.equal(g.ferry.status, 'paid')
    assert.deepEqual(g.history.map(row => row.finance), [0, 0, bid ? 12 : 6, 0])
    assert.deepEqual(g, act(current, 'next', 'next', 'next'))
    assert.ok(loaded.save(g, prefs))
    assert.deepEqual(PFStorage.open(d).data.game, g)
  }
})

test('Retain a v1.3 founder vote unlocked by quarter before the first discovery', () => {
  const old = F.newGame('founder', 1)
  assert.ok(F.vote(old, 1, 0))
  delete old.minutes.drugs
  act(old, 'next', 'next')
  old.minutes.votes.push([3, 0, 3])
  old.log = [[3, 'File 17 · Sponsor clinic journeys', '17 号档案 · 资助异地就诊']]
  const slot = PFStorage.open(device(encode(old)))
  assert.equal(slot.status, 'ok')
  const {game} = slot.data
  assert.deepEqual(game.minutes, old.minutes)
  assert.deepEqual(game.log, [[3, 'Board · ' + story.cases[3].options[0][0],
    '董事会 · ' + story.cases[3].options[0][1]]])
  assert.equal(game.cash, old.cash)
  assert.equal(game.rng, old.rng)
  assert.ok(slot.save(game, prefs))
})

function portfolio() {
  const g = F.newGame('cliff', 3)
  for (let i = 0; i < 200 && g.launches < 3; i++) act(g, g.event ? 'event:0' : F.view(g).next)
  assert.equal(g.launches, 3)
  return g
}

test('Restore each legacy charter with a truncated log, preserving the chosen mandate', () => {
  const g = portfolio()
  for (let i = 0; i < 12; i++) {
    const {id} = story.view(g)
    assert.ok(F.vote(g, id, story.cases[id].options.findIndex(o => o[3] === 0)))
  }
  const labels = [['Open the records', '公开账册'], ['Fund the crossing', '保障渡运'],
    ['Keep the concession', '保留经营权']]
  delete g.minutes.drugs
  delete g.minutes.review
  labels.forEach(([en, zh], i) => {
    const signed = structuredClone(g)
    assert.ok(F.sign(signed, i))
    signed.log = signed.log.slice(0, 1)
    const old = structuredClone(signed)
    old.log[0] = [g.quarter, 'Charter · ' + en, '最终决议 · ' + zh]
    const slot = PFStorage.open(device(encode(old)))
    assert.equal(slot.status, 'ok')
    assert.deepEqual(slot.data.game, signed)
  })
})

test('A completed legacy campaign retains its four-vote ending without a retroactive review', () => {
  for (const [path, mandate, ending] of [['000100010001', 0, 3], ['000100010011', 2, 7]]) {
    const g = portfolio()
    for (const c of path) assert.ok(F.vote(g, story.view(g).id, Number(c)))
    assert.ok(F.sign(g, mandate))
    for (let i = 0; i < 100 && g.status === 'playing'; i++) act(g, g.event ? 'event:0' : F.view(g).next)
    assert.equal(g.status, 'won')
    assert.equal(story.ending(g), ending + 1, 'Current review raises the threshold to five')
    // Represent the same vote pattern under the previous save schema.
    delete g.minutes.review
    delete g.minutes.drugs
    g.log = []
    const slot = PFStorage.open(device(encode(g)))
    assert.equal(slot.status, 'ok')
    assert.equal(story.ending(slot.data.game), ending)
    assert.deepEqual(slot.data.game, g)
  }
})

test('First write failure is visible immediately. Retry saves the exact pending state', () => {
  const d = device(), s = PFStorage.open(d), g = create()
  assert.equal(s.data, null)
  assert.ok(s.save(g, prefs))
  act(g, 'next')
  d.denyWrites = true
  assert.equal(s.save(g, prefs), false)
  assert.equal(s.status, 'unsaved')
  assert.equal(PFStorage.open(d).data.game.quarter, 1)
  d.denyWrites = false
  assert.equal(s.save(g, {...prefs, motion: false}, {prefsOnly: true}), false)
  assert.equal(s.status, 'unsaved')
  assert.equal(PFStorage.open(d).data.game.quarter, 1)
  assert.ok(s.save(g, prefs))
  assert.equal(s.status, 'ok')
  assert.deepEqual(PFStorage.open(d).data.game, g)
})

test('Recover from unavailable storage without overwriting an unseen campaign', () => {
  for (const raw of [null, encode(create()), '{invalid']) {
    const d = device(raw), g = create()
    d.denyReads = true
    const s = PFStorage.open(d)
    assert.equal(s.status, 'unavailable')
    assert.ok(s.isCurrent(), 'Allow in-memory play')
    assert.equal(s.save(g, prefs), false)
    assert.equal(d.writes, 0)
    act(g, 'next')
    d.denyReads = false
    assert.equal(s.save(g, prefs), raw === null)
    assert.equal(s.status, raw === null ? 'ok' : 'conflict')
    if (raw !== null) assert.equal(d.raw, raw)
    else assert.equal(PFStorage.open(d).data.game.quarter, 2)
  }
  const d = device(encode(create())), s = PFStorage.open(d)
  const g = act(s.data.game, 'next')
  d.denyReads = true
  assert.equal(s.save(g, prefs), false)
  d.denyReads = false
  assert.ok(s.save(g, prefs))
  assert.equal(s.status, 'ok')
})

test('Stale settings, moves, resets and retries cannot overwrite a newer slot or revive a deleted one', () => {
  for (const change of ['next', 'won', 'removed']) {
    const d = device(encode(create())), a = PFStorage.open(d)
    const stale = Array.from({length: 5}, () => PFStorage.open(d))
    if (change === 'removed') d.raw = null
    else {
      const g = a.data.game
      if (change === 'won') {
        for (let i = 0; i < 250 && g.status === 'playing'; i++) act(g, F.view(g).next)
        assert.equal(g.status, 'won')
        assert.ok(a.save(g, {...prefs, best: 1800, legacy: 3}))
      } else assert.ok(a.save(act(g, 'next'), prefs))
    }
    const before = d.raw
    assert.equal(stale[0].isCurrent(), false)
    assert.equal(stale[1].save(create(), {...prefs, lang: 'zh'}, {prefsOnly: true}), false)
    assert.equal(stale[2].save(create(), {...prefs, motion: false}, {prefsOnly: true}), false)
    assert.equal(stale[3].save(act(create(), 'discover:0'), prefs), false)
    assert.equal(stale[4].save(create(), prefs, {reset: true}), false)
    for (const s of stale) {
      assert.equal(s.status, 'conflict')
      assert.equal(s.save(create(), prefs), false)
    }
    assert.equal(d.raw, before)
  }
})

test('Damaged records are preserved until explicit reset, including nested fields and timers', () => {
  const edits = [
    g => { delete g.books }, g => { g.history = [null] }, g => { g.exp = [] },
    g => { g.projects[1].id = g.projects[0].id }, g => { g.projects[0].job.left = 0 },
    g => { g.mode = 'other' }, g => { g.leads[0].rarity = 9 }, g => { g.tech[0] = 4 },
    g => { g.log = [null] }, g => { g.event = {i: 4, until: 2} }, g => { g.market = {} },
    g => { g.log = [[1, 'File 17 · Sponsor clinic journeys', '17 号档案 · 资助异地就诊']] },
    g => { g.log = [[1, 'Charter · Fund the crossing', '最终决议 · 保障渡运']] },
    g => { g.deal.cost = -10 }, g => { g.upgrade = {i: 12, left: -1} },
    g => { g.collection = {} }, g => { g.projects[0].job.kind = 'file' },
    g => { g.projects[0].job.left = 15 }, g => { delete g.projects[0].job.gain },
    g => { g.leads[0].id = g.deal.p.id }, g => { g.projects[0].stock = -1 },
    g => { g.history[0].cash = null }, g => { g.rng = null }, g => { g.serial = 101 }
  ]
  const bad = ['{invalid', '', 'null', '{"game":{}}', encode(create()).replace('"cash":130', '"cash":1e999')]
  for (const edit of edits) {
    const g = act(create(), 'discover:0', 'discover:1', 'deep:PF-101', 'next')
    edit(g)
    bad.push(encode(g))
  }
  for (const raw of bad) {
    const d = device(raw), s = PFStorage.open(d)
    assert.equal(s.data, null)
    assert.equal(s.status, 'damaged')
    assert.equal(s.save(create(), prefs), false)
    assert.equal(s.save(create(), prefs, {prefsOnly: true}), false)
    assert.equal(d.writes, 0)
    assert.equal(d.raw, raw)
    assert.ok(s.save(create(), prefs, {reset: true}))
    assert.equal(s.status, 'ok')
    assert.deepEqual(PFStorage.open(d).data.game, create())
  }
  const d = device('{invalid'), old = PFStorage.open(d)
  d.raw = encode(act(create(), 'next'))
  assert.equal(old.save(create(), prefs, {reset: true}), false)
  assert.equal(old.status, 'conflict')
  assert.equal(PFStorage.open(d).data.game.quarter, 2)
  console.log(' ', bad.length, 'malformed save fixtures')
})

test('Every intermediate state restores through all four scenarios and both endings', () => {
  const d = device(), s = PFStorage.open(d)
  let states = 0
  for (const mode of ['founder', 'rescue', 'cliff', 'daily']) {
    const g = F.newGame(mode, 1)
    for (let i = 0; i < 250; i++) {
      assert.ok(s.save(g, prefs))
      assert.deepEqual(PFStorage.open(d).data.game, g)
      states++
      if (g.status !== 'playing') break
      act(g, F.view(g).next)
    }
    assert.equal(g.status, 'won')
  }
  const g = act(F.newGame('rescue', 1), 'capacity', 'capacity', 'hire', 'hire', 'next')
  assert.equal(g.status, 'lost')
  assert.ok(s.save(g, prefs))
  assert.deepEqual(PFStorage.open(d).data.game, g)
  console.log(' ', states + 1, 'state round trips')
})

console.log(passed, 'storage suites passed')
