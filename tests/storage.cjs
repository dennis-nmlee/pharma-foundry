'use strict'
// Run with node tests/storage.cjs. No browser, network or real player data.
const assert = require('node:assert/strict')
const F = require('../engine.js')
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
