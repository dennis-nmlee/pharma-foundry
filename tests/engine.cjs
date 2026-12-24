'use strict'

/**
 * Zero-dependency contract tests and seeded campaign comparison.
 * Run from the repository root with node tests/engine.cjs.
 * Each bot sees current action availability and state, never the next roll.
 */
const assert = require('node:assert/strict')
const F = require('../engine.js')
const modes = ['founder', 'rescue', 'cliff', 'daily']
const copy = obj => JSON.parse(JSON.stringify(obj))
const fresh = (mode = 'founder', seed = 1, legacy = 0) => F.newGame(mode, seed, legacy)
const repeat = (n, f) => Array.from({length: n}, (_, i) => f(i))
const quantile = (values, p) => values.length
  ? [...values].sort((a,b) => a-b)[Math.floor((values.length-1)*p)] : '—'
const fraction = (n, d) => (100*n/d).toFixed(2) + '%'
const seen = new Set()
const tests = []
function test(name, run) {
  tests.push({name,run})
}
function close(actual, expected, message, epsilon = 1e-6) {
  assert.ok(Math.abs(actual-expected) <= epsilon,
    (message || 'Number mismatch') + ': ' + actual + ' expected ' + expected)
}
function accept(s, id) {
  assert.equal(F.act(s, id), true, 'Unexpectedly rejected ' + id)
  seen.add(id.split(':')[0])
}
function refuse(s, id) {
  const before = copy(s)
  assert.equal(F.act(s, id), false, 'Unexpectedly accepted ' + id)
  assert.deepEqual(s, before, 'Rejected action changed the campaign: ' + id)
}
function numbers(obj) {
  if (typeof obj === 'number') assert.ok(Number.isFinite(obj))
  if (obj && typeof obj === 'object') Object.values(obj).forEach(numbers)
}
function generator(seed) {
  let x = seed >>> 0
  return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function list(v) {
  const cards = [...v.projects, ...Object.values(v.sections).flat()]
  return cards.flatMap(c => c.actions || []).concat(v.advance || [])
}
function valid(s) {
  assert.ok(Number.isFinite(s.cash))
  assert.ok(Number.isInteger(s.quarter) && s.quarter >= 1)
  assert.ok(['playing','won','lost'].includes(s.status))
  const ids = new Set()
  for (const p of s.projects) {
    assert.ok(!ids.has(p.id))
    ids.add(p.id)
    assert.ok(Number.isInteger(p.stage) && p.stage >= 0 && p.stage <= 7)
    assert.ok([0,1,2].includes(p.area))
    assert.ok([0,1,2].includes(p.rarity))
    if (p.stock !== undefined) assert.ok(p.stock >= 0)
  }
}
function contract(s, deep = false) {
  const before = copy(s)
  const v = F.view(s, 'en')
  const z = F.view(s, 'zh')
  const enabled = F.actions(s)
  assert.deepEqual(s, before, 'Reading the interface mutated campaign or RNG state')
  valid(s)
  numbers(v)
  numbers(z)
  assert.equal(v.quarter, s.quarter)
  assert.equal(v.cash, s.cash)
  assert.equal(v.status, s.status)
  assert.ok(v.free >= 0 && v.free <= v.teams)
  assert.ok(v.capacity > 0 && v.inventory >= 0)
  for (const k of ['quality','supply','progress']) assert.ok(v[k] >= 0 && v[k] <= 100, k)
  assert.equal(v.sections.tech.length, 14)
  assert.equal(v.sections.discovery.length, 3)
  assert.equal(v.projects.length, s.projects.length)
  assert.ok(v.projects.every(p => p.remaining >= 0 && p.remaining <= p.duration))
  for (const k of ['discovery','operations','deals','tech','board','events','collection'])
    assert.ok(Array.isArray(v.sections[k]), 'Missing section ' + k)
  const en = list(v)
  const zh = list(z)
  const signature = a => [a.id, a.cost || 0, !!a.disabled]
  assert.deepEqual(en.map(signature), zh.map(signature))
  assert.equal(new Set(en.map(a=>a.id)).size, en.length, 'A button ID occurs more than once')
  if (s.status === 'playing') {
    assert.ok(enabled.includes('next'), 'Quarter cannot progress')
    assert.ok(enabled.includes(v.next), 'CTA is unavailable: ' + v.next)
    assert.deepEqual([...enabled].sort(), en.filter(a => !a.disabled).map(a => a.id).sort())
    assert.notEqual(v.advance.label, z.advance.label)
  } else {
    assert.deepEqual(enabled, [])
    assert.ok(v.ending && z.ending && v.ending !== z.ending)
  }
  if (deep) {
    for (const a of en) {
      const sim = copy(s)
      if (a.disabled || s.status !== 'playing') {
        refuse(sim, a.id)
      } else {
        accept(sim, a.id)
        valid(sim)
        if (a.cost > 0 && a.id !== 'next') {
          close(s.cash - sim.cash, a.cost, 'Displayed charge for ' + a.id, 0.051)
        }
      }
    }
  }
  return v
}

test('All starts are deterministic. Language and repeated views preserve the campaign.', () => {
  for (const mode of modes) {
    const s = fresh(mode, 700372)
    assert.deepEqual(s, fresh(mode, 700372))
    contract(s, true)
    for (const id of ['bad','study:PF-0000','discover:-1','tech:999','launch:PF-9999','next:next']) refuse(s,id)
    assert.deepEqual(s, fresh(mode, 700372))
  }
  assert.notDeepEqual(fresh('daily', 20260602), fresh('daily', 20260603))
})
test('First discovery for each area, blocked shortcuts, task exclusivity and archive', () => {
  for (let i=0; i<3; i++) {
    const s = fresh()
    accept(s, 'discover:'+i)
    assert.equal(s.projects.length, 1)
    const p = s.projects[0]
    assert.equal(p.area, i)
    assert.equal(p.stage, 0)
    refuse(s, 'launch:'+p.id)
    refuse(s, 'formula:'+p.id)
    contract(s,true)
    const dropped = copy(s)
    accept(dropped, 'archive:'+p.id)
    assert.equal(dropped.projects.length,0)
    accept(s, 'study:'+p.id)
    refuse(s, 'study:'+p.id)
    refuse(s, 'deep:'+p.id)
    assert.ok(F.view(s, 'en').free < F.view(s, 'en').teams)
    contract(s,true)
  }
})
test('Insolvency without intervention ends the game. Ended campaigns cannot spend or advance.', () => {
  const s = fresh()
  for (let i=0; i<200 && s.status === 'playing'; i++) accept(s,'next')
  assert.equal(s.status,'lost')
  contract(s,true)
  for (const id of ['next','grant','bridge','discover:1']) refuse(s,id)
})

/* Test every offered button once per sampled quarter on independent clones.
 * Replay the actual choices from a second serialized campaign for equality.
 */
function stress(mode, seed) {
  const rand = generator(seed+100)
  const s = fresh(mode,seed)
  let loaded = copy(s)
  for (let q=0; q<55 && s.status==='playing'; q++) {
    contract(s,q%4===0)
    const opening = s.cash
    for (let turn=0; turn<8; turn++) {
      const menu = F.actions(s).filter(id => id !== 'next')
      if (turn===7 || !menu.length || rand()<.34) break
      const id = menu[Math.floor(rand()*menu.length)]
      accept(s,id)
      accept(loaded,id)
      valid(s)
    }
    accept(s,'next')
    accept(loaded,'next')
    assert.deepEqual(loaded,s, 'JSON save/resume changed deterministic results')
    loaded = copy(s)
    reconcile(s, opening)
  }
  contract(s, true)
}
function reconcile(s, opening) {
  const h = s.history.at(-1)
  close(h.cash, s.cash, 'Ledger closing cash')
  close(h.net, s.cash - opening, 'Ledger delta',.051)
  close(h.net,h.revenue+h.finance-h.rd-h.other-h.overhead-h.production-h.royalty,'Ledger composition',.051)
  for(const k of ['revenue','finance','rd','other','overhead','production','royalty']) assert.ok(h[k]>=0,k)
  assert.equal(s.reach,s.delivered*1000)
  assert.ok(s.delivered<=s.requested)
  valid(s)
}
test('Random decisions, rejected actions, round-trip replay and quarterly ledger', () => {
  for (const mode of modes) for (const seed of [6,77,908]) stress(mode,seed)
})

const strategies = ['staggered','parallel','thorough','partnership','guided']
function choose(s, options, strategy, done) {
  if (strategy==='guided') return F.view(s,'en').next
  const can = id => options.includes(id)
  const first = ids => ids.find(can)
  const pending = s.projects.filter(p=>p.stage<6).sort((a,b)=>b.stage-a.stage)
  const launched = s.projects.filter(p=>p.stage>=6)
  const onPatent = launched.filter(p=>p.stage===6)
  const n = launched.length
  const cash = s.cash
  const reserve = n ? 35 : 65
  if (cash < reserve && can('grant') && !done.has('grant')) return 'grant'
  if (cash < 23 && can('bridge') && !done.has('bridge')) return 'bridge'
  if (can('event:1') && !done.has('event:1')) return 'event:1'
  for (const p of pending) {
    if (p.stage !== 5) continue
    const id = p.id
    const access = launched.some(l=>l.access===0) ? 1 : 0
    const launch = first(['launch:'+id,'stock:'+id,'train:'+id,'route:'+id,
      ...(p.access < 0 ? ['access:'+id+':'+access] : [])])
    if (launch) return launch
  }
  if (s.quality < 80 && can('qa')) return 'qa'
  for (const p of pending) {
    if (p.stage > 4) continue
    const full = p.stage===4 ? p.evidence<76
      : strategy==='thorough' || (strategy!=='parallel' && p.stage===2)
    const study = first((full ? ['deep','study'] : ['study','deep']).map(k=>k+':'+p.id))
    if (study) return study
  }
  if (s.quality < 90 && n && cash>32 && can('qa')) return 'qa'
  if (n && cash>35 && s.capacity < Math.min(60,8*(onPatent.length+1)+3*(n-onPatent.length)) && can('capacity')) return 'capacity'
  if (n+pending.length < 4 && pending.length < (strategy==='parallel' || (n && cash>85) ? 2 : 1)) {
    if (!pending.length || cash > reserve) {
      if (strategy==='partnership' && cash>30) {
        const deal = first(['license','partner'])
        if (deal && !done.has(deal)) return deal
      }
      const areas = [0,1,2].sort((a,b) =>
        s.projects.filter(p=>p.area===a).length - s.projects.filter(p=>p.area===b).length)
      const lead = first(areas.map(i=>'discover:'+i))
      if (lead) return lead
    }
  }
  if (cash > 80 && n) {
    const upgrade = first([8,9,10,6,5,7,3,4,11,2,1,0,12,13].map(i=>'tech:'+i))
    if (upgrade) return upgrade
  }
  return 'next'
}
function campaign(mode='founder', seed=1, strategy='staggered', audit=false, horizon=96) {
  const s = fresh(mode,seed)
  const moves = []
  let peak = s.cash, firstLaunch = null, firstExpiry = null
  for (let i=0;i<horizon && s.status==='playing';i++) {
    const opening=s.cash
    const done=new Set()
    for (let t=0; t<36; t++) {
      const options=F.actions(s)
      assert.ok(options.includes('next'), 'No legal way to advance')
      const id=choose(s,options,strategy,done)
      if (audit) contract(s, i%5===0)
      if (t===35) throw Error('Decision loop in '+mode+' / '+seed+' / '+strategy+' / '+[...done].join(','))
      accept(s,id)
      moves.push(id)
      done.add(id)
      if (id.startsWith('launch:') && firstLaunch===null) firstLaunch=s.quarter
      if (id==='next') break
    }
    reconcile(s,opening)
    peak=Math.max(peak,s.cash)
    if (s.projects.some(p=>p.stage===7) && firstExpiry===null) firstExpiry=s.quarter
  }
  if (audit) contract(s,true)
  return {s,moves,peak,firstLaunch,firstExpiry}
}
module.exports = {campaign,choose,compare}

function compare(count) {
  let total=0, won=0, lost=0
  const rows=[]
  const unresolved=[]
  for (const mode of modes) for (const strategy of strategies) {
    const results = repeat(count,i => campaign(mode,Math.imul(i+1,0x9e3779b1)>>>0,strategy))
    const wins = results.filter(r=>r.s.status==='won')
    const losses = results.filter(r=>r.s.status==='lost')
    const open = results.filter(r=>r.s.status==='playing')
    for (const run of open) {
      assert.ok(F.actions(run.s).includes('next'))
      unresolved.push(run.s)
    }
    const launches = results.filter(r=>r.firstLaunch!==null).map(r=>r.firstLaunch)
    const peaks = results.map(r=>r.peak)
    total+=count
    won+=wins.length
    lost+=losses.length
    rows.push({
      mode, strategy, won:wins.length, lost:losses.length,
      open:count-wins.length-losses.length,
      launch:quantile(launches,.5),
      win:quantile(wins.map(r=>r.s.quarter-1),.5),
      moves:quantile(wins.map(r=>r.moves.length),.5),
      score:quantile(wins.map(r=>F.view(r.s).score),.5),
      peak:quantile(peaks,.5), max:Math.max(...peaks)
    })
  }
  console.table(rows)
  console.log(total,'campaigns,',won,'won,',lost,'lost,',total-won-lost,'ongoing at cap.',fraction(won,total),'won.')
  if (unresolved.length) console.log('At cap', {
    allExpired:unresolved.filter(s=>s.projects.length && s.projects.every(p=>p.stage===7)).length,
    nonpositiveFlow:unresolved.filter(s=>s.history.slice(-4).reduce((n,h)=>n+h.net-h.finance,0)<=0).length,
    belowSupplyTarget:unresolved.filter(s=>F.view(s).supply<90).length,
    belowCashTarget:unresolved.filter(s=>s.cash<40).length,
    minimumLegalActions:Math.min(...unresolved.map(s=>F.actions(s).length))
  })
  return rows
}

function advanceJob(s,p) {
  for (let q=0; p.job && q<7; q++) accept(s,'next')
  assert.equal(p.job,null)
}

test('Boundary fixtures for evidence, quality, independent review and launch readiness', () => {
  const s = fresh('rescue',413)
  s.cash = 200
  const p = s.projects[0]
  p.stage=4
  p.evidence=75
  refuse(s,'launch:'+p.id)
  refuse(s,'study:'+p.id)
  accept(s,'deep:'+p.id)
  assert.equal(p.job.kind,'reply')
  advanceJob(s,p)
  assert.equal(p.stage,4)
  assert.equal(p.evidence,85)
  s.quality=79
  refuse(s,'study:'+p.id)
  s.quality=80
  p.evidence=76
  accept(s,'study:'+p.id)
  assert.equal(p.job.kind,'file')
  advanceJob(s,p)
  assert.equal(p.stage,5)
  assert.equal(s.approvals,1)
  refuse(s,'launch:'+p.id)
  accept(s,'access:'+p.id+':0')
  accept(s,'train:'+p.id)
  accept(s,'route:'+p.id)
  accept(s,'stock:'+p.id)
  refuse(s,'launch:'+p.id)
  advanceJob(s,p)
  assert.equal(p.stock,4)
  accept(s,'launch:'+p.id)
  assert.equal(p.stage,6)
  refuse(s,'launch:'+p.id)
  accept(s,'next')
  assert.ok(s.reach>0)
  assert.equal(s.reach,s.delivered*1000)
})
test('A matched market fixture checks prices, margins, capacity and generic pressure', () => {
  const base=fresh('cliff',42)
  const p=base.projects[0]
  Object.assign(p,{demand:10,stock:0})
  const results=[]
  for(let i=0;i<3;i++) {
    const s=copy(base)
    s.projects[0].access=i
    accept(s,'next')
    const h=s.history.at(-1)
    const units=[10,8,5][i]
    assert.equal(s.reach,units*1000)
    close(h.production,units*.6)
    close(h.revenue,units*[1.5,1.8,2.1][i])
    close(h.net,h.revenue-h.production-2)
    results.push(h.revenue)
  }
  assert.ok(results[0]>results[2])
  p.access=0
  p.age=15
  accept(base,'next')
  assert.equal(p.stage,7)
  assert.equal(base.expired,1)
  const before=base.history.at(-1).revenue
  accept(base,'next')
  const after=base.history.at(-1).revenue
  close(before,15)
  close(after,4.7)
  assert.ok(after<before*.5)
})
test('A limited plant cannot ship more than inventory plus capacity', () => {
  const s=fresh('cliff',9)
  const p=s.projects[0]
  Object.assign(p,{demand:14,stock:0,access:0})
  const q=copy(p)
  q.id='PF-999'
  s.projects.push(q)
  accept(s,'priority:'+q.id)
  accept(s,'next')
  assert.equal(s.delivered,s.capacity)
  assert.equal(p.sales,0)
  assert.equal(q.sales,15)
  assert.ok(F.view(s,'en').supply<90)
})
test('Every innovation needs time and investment. Adjacent branches cannot be skipped.', () => {
  const s=fresh('founder',83)
  s.cash=500
  const required=[-1,0,0,2,-1,4,5,4,-1,8,8,10,-1,12]
  for(const [i,req] of required.entries()) if(req>=0) refuse(s,'tech:'+i)
  for(let i=0;i<14;i++) {
    const start=s.cash
    accept(s,'tech:'+i)
    assert.ok(start>s.cash)
    assert.equal(s.tech[i],false)
    assert.ok(s.upgrade.left>=1 && s.upgrade.left<=3)
    refuse(s,'tech:'+i)
    for(let q=0; s.upgrade && q<4;q++) accept(s,'next')
    assert.equal(s.tech[i],true)
    refuse(s,'tech:'+i)
  }
  assert.equal(s.quality,86)
  assert.equal(s.capacity,14)
  const start=s.cash
  const rarity=s.leads[0].rarity
  accept(s,'discover:0')
  close(start-s.cash,2+rarity*2)
  const p=s.projects[0]
  p.stage=3
  accept(s,'study:'+p.id)
  assert.equal(p.job.time,2)
  assert.equal(p.job.gain,23)
  assert.ok(p.job.odds<100)
  contract(s,true)
})
test('Limited outside funding, legacy cap and level daily start', () => {
  const s=fresh()
  refuse(s,'grant')
  refuse(s,'bridge')
  s.cash=20
  accept(s,'grant')
  assert.equal(s.cash,42)
  refuse(s,'grant')
  s.cash=20
  accept(s,'bridge')
  assert.equal(s.cash,56)
  refuse(s,'bridge')
  assert.equal(fresh('founder',1,1).cash,fresh().cash+5)
  assert.equal(fresh('founder',1,9).legacy,5)
  assert.deepEqual(fresh('daily',92923,4),fresh('daily',92923,0))
})

test('Technology effects on matched study, launch and production fixtures', () => {
  function getJob(stage, tech=-1, misses=0, evidence=80) {
    const s=fresh('rescue',89)
    if(tech>=0) s.tech[tech]=true
    const p=s.projects[0]
    Object.assign(p,{stage,misses,evidence,aptitude:0})
    s.exp=[0,1,1]
    accept(s,(evidence<76?'deep:':'study:')+p.id)
    return {...p.job,cost:s.books.rd}
  }
  assert.equal(getJob(0,2).odds-getJob(0).odds,5)
  assert.equal(getJob(1,3).odds-getJob(1).odds,4)
  assert.equal(getJob(1,3).gain-getJob(1).gain,6)
  assert.equal(getJob(3,4).time-getJob(3).time,-1)
  assert.equal(getJob(2,5).gain-getJob(2).gain,3)
  assert.equal(getJob(4,7).cost-getJob(4).cost,-3)
  assert.equal(getJob(4,7,0,70).time-getJob(4,-1,0,70).time,-1)
  assert.ok(getJob(3,12,1).cost<getJob(3,-1,1).cost)
  assert.equal(getJob(2,13).odds-getJob(2).odds,8)
  function product(tech=-1) {
    const s=fresh('cliff',829)
    s.cash=150
    const p=s.projects[0]
    Object.assign(p,{stock:0,demand:8,access:0,age:0})
    if(tech>=0) s.tech[tech]=true
    accept(s,'next')
    return s
  }
  const base=product()
  assert.ok(product(9).history.at(-1).production<base.history.at(-1).production)
  assert.ok(product(10).projects[0].stock>base.projects[0].stock)
  assert.ok(product(11).reach>base.reach)
  const alt=product(6)
  for(const s of [base,alt]) accept(s,'expand:'+s.projects[0].id)
  assert.equal(alt.projects[0].job.time,base.projects[0].job.time-1)
  assert.equal(alt.cash-base.cash,6)
  // Equal starting seeds provide reproducible rarity draws.
  const rarity = flag => repeat(160,n=>{
    const s=fresh('founder',Math.imul(n+1,0x9e3779b1)>>>0)
    s.tech[1]=flag
    accept(s,'discover:0')
    return s.leads[0].rarity
  }).reduce((a,b)=>a+b,0)
  assert.ok(rarity(true)>rarity(false))
})

test('Deal expiry, integration diligence, license terms and post-launch royalty streams', () => {
  const s=fresh('founder',492)
  const offer=copy(s.deal)
  const bought=copy(s)
  refuse(bought,'acquire')
  accept(bought,'diligence')
  assert.ok(bought.deal.known)
  accept(bought,'acquire')
  close(bought.cash,120-2-offer.cost-offer.extra)
  assert.equal(bought.projects[0].id,offer.p.id)
  assert.equal(bought.teams,3)
  assert.equal(bought.mergers,1)
  assert.equal(bought.projects[0].royalty,0)
  const licensed=copy(s)
  const negotiated=copy(s)
  accept(negotiated,'flex')
  assert.equal(negotiated.cash,117)
  assert.equal(negotiated.projects[0].milestone,13)
  assert.equal(negotiated.projects[0].royalty,.22)
  accept(licensed,'license')
  const p=licensed.projects[0]
  assert.equal(licensed.cash,112)
  assert.equal(p.stage,2)
  assert.equal(p.royalty,.18)
  assert.equal(p.milestone,6)
  assert.equal(licensed.teams,2)
  Object.assign(p,{stage:5,evidence:82,access:0,train:true,route:true,stock:4})
  accept(licensed,'launch:'+p.id)
  assert.equal(licensed.cash,106)
  assert.equal(p.milestone,0)
  accept(licensed,'next')
  close(licensed.history.at(-1).royalty,p.sales*.18,'License royalty',.051)
  while(s.quarter<offer.until) accept(s,'next')
  assert.notEqual(s.deal?.p.id,offer.p.id)
})
test('Discovery limit, parallel studies and knowledge from shared research', () => {
  const s=fresh()
  accept(s,'partner')
  for(let i=0; i<5; i++) accept(s,'discover:'+(i%3))
  refuse(s,'discover:0')
  const [a,b,c]=s.projects
  for (const p of [a,b]) {
    accept(s,'deep:'+p.id)
    assert.equal(p.job.gain,26)
  }
  refuse(s,'study:'+c.id)
  accept(s,'hire')
  accept(s,'study:'+c.id)
  assert.equal(F.view(s,'en').free,0)
  accept(s,'next')
  assert.equal(a.job.left,1)
  assert.equal(b.job.left,1)
  assert.equal(c.job,null)
  accept(s,'next')
  assert.equal(F.view(s,'en').free,3)
})
test('New formulation and extra indication require separate reviews', () => {
  let approved=0,failed=0
  for(let seed=1;seed<=80;seed++) {
    const s=fresh('cliff',seed)
    const p=s.projects[0]
    accept(s,'formula:'+p.id)
    assert.equal(p.formula,false)
    refuse(s,'expand:'+p.id)
    advanceJob(s,p)
    assert.equal(p.formula,true)
    accept(s,'expand:'+p.id)
    assert.equal(p.expand,false)
    advanceJob(s,p)
    if(p.expand) approved++
    else failed++
    assert.equal(p.stage,6)
  }
  assert.ok(approved>0 && failed>0)
})
test('Forecasting fills current orders before safety stock and events expire', () => {
  const s=fresh('cliff',9542)
  s.tech[10]=true
  const p=s.projects[0]
  Object.assign(p,{demand:5,stock:0,access:0})
  s.projects.push({...p,id:'PF-777'})
  accept(s,'next')
  assert.equal(s.delivered,10)
  assert.equal(s.requested,10)
  assert.equal(F.view(s).inventory,0)
  accept(s,'next')
  assert.ok(s.event)
  const alt=copy(s)
  const cash=alt.cash
  accept(alt,'event:0')
  close(alt.cash,cash+5)
  refuse(alt,'event:1')
  const until=s.event.until
  while(s.quarter<until) accept(s,'next')
  assert.equal(s.event,null)
  refuse(s,'event:0')
})
test('Seven victory requirements, negative operating cash and end-of-era lock', () => {
  const base=fresh('cliff',102)
  const first=base.projects[0]
  Object.assign(first,{stage:7,age:17,access:0})
  base.projects.push({...first,id:'PF-995',stage:6,age:2,area:1},
    {...first,id:'PF-996',stage:6,age:2,area:1})
  const prior={finance:0,rd:0,revenue:10,production:0,overhead:0,royalty:0,other:0,net:10}
  Object.assign(base,{cash:100,approvals:3,launches:3,expired:1,capacity:40,quality:90,delivered:300,
    requested:300,reach:300000,history:[{...prior},{...prior},{...prior}]})
  const negative = [
    s=>{s.projects.pop();s.launches=2},
    s=>{s.projects.forEach(p=>p.area=0)},
    s=>{s.expired=0;s.projects[0].age=0;s.projects[0].stage=6},
    s=>{s.quality=89},
    s=>{s.requested=400},
    s=>{s.reach=0;s.delivered=s.requested=0},
    s=>{s.projects.forEach(p=>p.access=1)},
    s=>{s.cash=1},
    s=>{s.history.forEach(h=>{h.finance=32;h.rd=32})}
  ]
  for (const alter of negative) {
    const s=copy(base)
    alter(s)
    accept(s,'next')
    assert.equal(s.status,'playing',String(alter))
  }
  accept(base,'next')
  assert.equal(base.status,'won')
  contract(base,true)
  refuse(base,'next')
})
test('A complete unmodified founder run reaches victory with a replacement and a positive operating result', () => {
  const result=campaign('founder',1,'staggered',true)
  assert.ok(result.s.launches>=3)
  assert.ok(result.firstExpiry>result.firstLaunch)
  assert.equal(result.s.status,'won')
  assert.ok(result.s.history.slice(-4).reduce((n,h)=>n+h.net-h.finance,0)>0)
  assert.ok(F.view(result.s).sections.collection.some(c=>c.title==='Century house' && c.active))
})
test('Stopping research after the first launch loses the patent windfall over time', () => {
  for (let seed=1;seed<=10;seed++) {
    const s=fresh('founder',seed)
    for(const id of campaign('founder',seed).moves) {
      accept(s,id)
      if (s.launches>0) break
    }
    assert.equal(s.launches,1)
    for(let q=0;q<240 && s.status==='playing';q++) accept(s,'next')
    assert.equal(s.expired,1)
    assert.equal(s.status,'lost')
    assert.ok(s.history.length<=120)
  }
})
if (require.main === module) {
  const count=Number(process.argv[2] || 24)
  assert.ok(Number.isSafeInteger(count) && count>0)
  for (const {name,run} of tests) {
    run()
    console.log('✓',name)
  }
  console.log(tests.length,'test groups passed')
  compare(count)
  console.log('Action families exercised:',[...seen].sort().join(', '))
}
