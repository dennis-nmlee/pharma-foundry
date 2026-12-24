/* One browser-local campaign. No view or action is computed from an unchecked save. */
'use strict'
const PFStorage = (() => {
  const story = typeof module!=='undefined' && module.exports ? require('./story.js') : PFStory
  const key = 'pf.v1'
  const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  const bool = x => typeof x === 'boolean'
  const text = x => typeof x === 'string'
  const integer = (x, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(x) && x >= min && x <= max
  const money = n => Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER / 100
  const ledgerKeys = ['revenue', 'finance', 'rd', 'overhead', 'production', 'royalty', 'other']
  const ledger = row => record(row) && ledgerKeys.every(k => money(row[k]) && row[k] >= 0)
  const historyRow = row => ledger(row) && money(row.net) && money(row.cash) && integer(row.reach)
  const field = n => integer(n, 0, 2)
  const validLog = entry => Array.isArray(entry) && entry.length === 3 &&
    integer(entry[0], 1) && text(entry[1]) && text(entry[2])

  function validJob(job, stage) {
    if (job === null) return true
    if (!record(job) || !integer(job.time, 1, 4) || !integer(job.left, 1, job.time)) return false
    switch (job.kind) {
      case 'study': return stage < 4 && integer(job.odds, 0, 100) &&
        integer(job.gain, 1) && integer(job.cost, 1)
      case 'reply': return stage === 4 && job.time <= 2
      case 'file': return stage === 4 && job.time === 1 && integer(job.cost, 1)
      case 'stock': return stage === 5 && job.time === 1
      case 'expand': return stage >= 6 && integer(job.odds, 0, 100) && integer(job.time, 2, 3)
      case 'formula': return stage >= 6 && job.time === 2
      default: return false
    }
  }

  function validProject(p) {
    return record(p) && text(p.id) && /^PF-[1-9][0-9]*$/.test(p.id) && text(p.name) &&
      field(p.area) && field(p.rarity) && integer(p.stage, 0, 7) &&
      integer(p.demand, 1) && integer(p.aptitude, -100, 100) &&
      integer(p.evidence) && integer(p.misses) && validJob(p.job, p.stage) &&
      integer(p.access, p.stage >= 6 ? 0 : -1, 2) &&
      [p.train, p.route, p.formula, p.expand].every(bool) &&
      integer(p.stock) && integer(p.age) && money(p.sales) && p.sales >= 0 &&
      [0, .18, .22].includes(p.royalty) && [0, 6, 13].includes(p.milestone)
  }

  function validPledge(s) {
    if (!Object.hasOwn(s, 'ferry')) return true
    const f = s.ferry
    if (!record(f) || !integer(f.bid, 0, 1) || !integer(f.start, 1, s.quarter) ||
        !integer(f.done, 0, 3) || !s.launches || !s.minutes || s.minutes.votes.length < 2 ||
        f.start < s.minutes.votes[1][2]) return false
    const elapsed = s.quarter - f.start
    if (!s.projects.some(p => p.stage >= 6 && p.age >= elapsed)) return false
    // History retains only the last 120 closes. Reconcile any visible deposit
    // and payout with the recorded ledger, including the signing quarter.
    const row = q => q === s.quarter ? s.books : s.history.at(q - s.quarter)
    if (elapsed <= 120 && !(row(f.start)?.other >= (f.bid ? 4 : 2))) return false
    for (let i = 0; i < f.done; i++) {
      const q = f.start + i
      if (q >= s.quarter) return false
      if (s.quarter - q < 120 && !(row(q)?.reach >= (q===1 ? 0 : row(q-1)?.reach) + 1000)) return false
    }
    switch (f.status) {
      case 'active': return f.done < 3 && elapsed === f.done && s.status === 'playing'
      case 'paid': return f.done === 3 && elapsed >= 3 &&
        (elapsed > 122 || row(f.start+2)?.finance >= (f.bid ? 12 : 6))
      case 'failed': return f.done < 3 && (elapsed > f.done ||
        (f.done > 0 && elapsed === f.done && s.status !== 'playing'))
      default: return false
    }
  }

  function validGame(s) {
    if (!record(s) || !['founder', 'rescue', 'cliff', 'daily'].includes(s.mode) ||
        !['playing', 'won', 'lost'].includes(s.status) || !money(s.cash) ||
        !integer(s.seed) || !integer(s.rng, 1, 0xffffffff) || !integer(s.serial, 101) ||
        !integer(s.legacy, 0, 5) || !integer(s.quarter, 1, 1e8) ||
        !integer(s.quality, 0, 100) || !integer(s.capacity, 1) || !integer(s.teams, 2, 8) ||
        ![s.grant, s.bridge, s.partner].every(bool) || !text(s.priority) ||
        ![s.reach, s.delivered, s.requested, s.expired, s.approvals, s.launches,
          s.breaks, s.mergers, s.boost].every(n => integer(n)) || s.delivered > s.requested) return false

    if (!ledger(s.books) || !Array.isArray(s.history) || s.history.length > 120 ||
        !s.history.every(historyRow) || !Array.isArray(s.log) || !s.log.every(validLog) ||
        !Array.isArray(s.collection) || !s.collection.every(text) ||
        !Array.isArray(s.exp) || s.exp.length !== 3 || !s.exp.every(n => integer(n)) ||
        !Array.isArray(s.tech) || s.tech.length !== 14 || !s.tech.every(bool)) return false

    const {upgrade, market, event, deal} = s
    if (upgrade !== null && !(record(upgrade) && integer(upgrade.i, 0, 13) &&
                              integer(upgrade.left, 1, 3) && !s.tech[upgrade.i])) return false
    if (market !== null && !(record(market) && field(market.a) &&
                             [-2, 3].includes(market.n) && integer(market.until, 1))) return false
    if (event !== null && !(record(event) && field(event.i) && integer(event.until, 1))) return false
    if (deal !== null && !(record(deal) && bool(deal.known) && integer(deal.cost, 23, 31) &&
        [0, 4, 8, 12].includes(deal.extra) && integer(deal.until, 1) &&
        record(deal.p) && deal.p.stage === 2 && deal.p.job === null)) return false

    if (!Array.isArray(s.projects) || !Array.isArray(s.leads) || s.leads.length !== 3) return false
    const ids = new Set()
    for (const p of [...s.projects, ...s.leads, ...(deal ? [deal.p] : [])]) {
      if (!validProject(p) || ids.has(p.id) || !integer(Number(p.id.slice(3)), 101, s.serial - 1)) return false
      ids.add(p.id)
    }
    return story.valid(s) && validPledge(s) && s.leads.every((p, i) => p.area === i && p.stage === 0 && p.job === null) &&
      s.projects.filter(p => p.job && p.job.kind !== 'stock').length <= s.teams &&
      s.projects.filter(p => p.job?.kind === 'stock').length * 4 <= s.capacity
  }

  // Missing preferences use the device defaults supplied by the UI.
  function preferences(input) {
    const out = {}
    if (record(input)) {
      if (['en', 'zh'].includes(input.lang)) out.lang = input.lang
      if (bool(input.sound)) out.sound = input.sound
      if (bool(input.motion)) out.motion = input.motion
      if (bool(input.following)) out.following = input.following
      if (integer(input.legacy, 0, 5)) out.legacy = input.legacy
      if (integer(input.best)) out.best = input.best
    }
    return out
  }

  // Release 1.3 stored rendered text. Refresh only its recognised entries
  // after validation. Never replay a vote, post a cost or reroll a project.
  function refreshLog({minutes, log}) {
    // The log is newest first and can lose older entries after 48 messages.
    // The minutes retain every vote in chronological order, including ties.
    let remaining = minutes?.votes.length ?? 0
    for (const entry of log) {
      const [q, en, zh] = entry
      if (en.startsWith('Board · ')) {
        remaining--
      } else if (en.startsWith('File 17 · ')) {
        const vote = minutes?.votes[--remaining]
        if (!vote || vote[2] !== q) throw Error('Missing vote')
        const [label, cn, , cost] = story.cases[vote[0]].options[vote[1]]
        const spent = cost ? ' −$' + cost + 'M' : ''
        entry[1] = 'Board · ' + label + spent
        entry[2] = '董事会 · ' + cn + spent
      } else if (en.startsWith('Charter · ')) {
        if (minutes?.mandate == null) throw Error('Missing mandate')
        const [label, cn] = story.mandates[minutes.mandate][0]
        entry[1] = 'Legacy · ' + label
        entry[2] = '最终决议 · ' + cn
      } else if (en === 'Sign coastal route −$2M') {
        entry[1] = 'Sign supply pledge −$2M'
        entry[2] = '签署保供承诺 −$2M'
      } else if (en === 'Sign island route −$4M') {
        entry[1] = 'Sign access pledge −$4M'
        entry[2] = '签署普惠保供承诺 −$4M'
      } else if (en.startsWith('Harbour ferry · ')) {
        entry[1] = en.replace(/^Harbour ferry/, 'Hospital continuity fund')
          .replace('Delivery confirmed', 'Shipment target met')
          .replace('No broad shipment', 'No broad-coverage product shipped')
        entry[2] = zh.replace(/^港湾渡轮/, '医院保供基金').replace('已确认送达', '本季发货达标')
      }
    }
  }

  function decode(raw) {
    const saved = JSON.parse(raw)
    if (!record(saved) || !validGame(saved.game)) throw Error('Invalid campaign')
    refreshLog(saved.game)
    return {game: saved.game, prefs: preferences(saved.prefs)}
  }

  function open(storage) {
    // Access the browser getter inside try blocks. It can throw before getItem runs.
    const device = () => storage ?? localStorage
    let snapshot = null, data = null, status = 'ok'
    try {
      snapshot = device().getItem(key)
    } catch {
      // Only a verified empty slot can be claimed when this read later recovers.
      status = 'unavailable'
    }
    if (snapshot !== null) {
      try {
        data = decode(snapshot)
      } catch {
        status = 'damaged'
      }
    }

    // Snapshot bytes are the revision token, including on original v1 saves.
    // localStorage has no atomic compare-and-swap. Check again immediately before writing.
    function checkSlot() {
      if (status === 'conflict') return false
      try {
        if (device().getItem(key) !== snapshot) {
          status = 'conflict'
          return false
        }
        return true
      } catch {
        if (status !== 'damaged') status = 'unavailable'
        return null
      }
    }
    // A read error permits memory-only play. A known competing save blocks moves.
    function isCurrent() {
      return checkSlot() !== false
    }

    function save(game, prefs, {reset = false, prefsOnly = false} = {}) {
      if (status === 'conflict' || (status === 'damaged' && (!reset || prefsOnly))) return false
      const settings = preferences(prefs)
      try {
        if (prefsOnly && snapshot !== null) {
          // A toggle must never commit a different game or undo an era award.
          const prior = decode(snapshot)
          if (JSON.stringify(prior.game) !== JSON.stringify(game)) {
            if (checkSlot()) status = 'unsaved'
            return false
          }
          game = prior.game
          const old = prior.prefs
          for (const k of ['best', 'legacy']) {
            if (k in old) settings[k] = old[k]
          }
        }
        if (!validGame(game)) throw Error('Invalid campaign')
        const raw = JSON.stringify({game, prefs: settings})
        if (!checkSlot()) return false
        if (raw !== snapshot) device().setItem(key, raw)
        snapshot = raw
        status = 'ok'
        return true
      } catch {
        if (status !== 'damaged') status = 'unsaved'
        return false
      }
    }

    return {data, get status() { return status }, save, isCurrent}
  }

  return {open}
})()
if (typeof module !== 'undefined') module.exports = PFStorage
