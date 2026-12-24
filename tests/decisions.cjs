'use strict'

// Run with node --test tests/decisions.cjs from the repository root.
// Every fixture starts with a fresh seed and uses legal moves only.
const {test} = require('node:test')
const assert = require('node:assert/strict')
const F = require('../engine.js')
const project = (s,lang='en') => F.view(s,lang).projects[0]
const description = (s,id,lang) => project(s,lang).actions.find(a=>a.id===id).desc
const offer = (s,lang) => F.view(s,lang).sections.events.find(c=>c.id==='event')
function play(s,...ids) {
  for (const id of ids) assert.equal(F.act(s,id),true,'Unexpectedly blocked '+id+' in Q'+s.quarter)
  return s
}
const advance = (s,n=1) => play(s,...Array(n).fill('next'))

function ready(deal,tech=false) {
  const s = F.newGame('founder',deal==='acquire'?2:1)
  if (deal==='acquire') play(s,'diligence')
  play(s,deal)
  for (let n=0;n<40 && s.projects[0].stage<5;n++) {
    if (tech) {
      const upgrade = ['tech:8','tech:10','tech:11'].find(id=>F.actions(s).includes(id))
      if (upgrade) play(s,upgrade)
    }
    play(s,F.view(s).next)
  }
  assert.equal(s.projects[0].stage,5)
  return play(s,'train:PF-104','route:PF-104','stock:PF-104','next')
}

for (const tech of [false,true]) test('PF-08 launch and mature demand, launch intelligence '+tech,()=>{
  const s = ready('license',tech)
  assert.equal(s.tech[11],tech)
  for (const [plan,mature,initial] of [[0,14,8],[1,11,7],[2,8,5]]) {
    const id = 'access:PF-104:'+plan
    const launch = tech?mature:initial
    assert.ok(description(s,id).includes('Launch demand '+launch+'k · mature (Q3) '+mature+'k'))
    assert.ok(description(s,id,'zh').includes('上市首季需求 '+launch+' 千 · 成熟期（第 3 季）'+mature+' 千'))
    const branch = play(structuredClone(s),id,'launch:PF-104')
    assert.equal(project(branch).stats.Demand,launch+'k')
    advance(branch)
    assert.equal(branch.requested,launch)
    advance(branch)
    assert.equal(project(branch).stats.Demand,mature+'k')
  }
})

for (const [deal,percent,fee] of [['license',18,6],['flex',22,13],['acquire',0,0]]) {
  for (const bridge of [false,true]) test('PF-09 '+deal+' contract, bridge '+bridge,()=>{
    const s = ready(deal)
    if (bridge) play(s,'qa','bridge')
    const terms = paid=>{
      const en=project(s).stats, zh=project(s,'zh').stats
      assert.equal(en.Royalty,percent?percent+'%':undefined)
      assert.equal(en['Bridge share'],bridge?'12%':undefined)
      assert.equal(en['Launch fee'],fee&&!paid?'$'+fee+'M':undefined)
      assert.equal(zh['许可分成'],en.Royalty)
      assert.equal(zh['过桥融资分成'],en['Bridge share'])
      assert.equal(zh['上市费'],en['Launch fee'])
    }
    terms(false)
    const cash=s.cash
    play(s,'access:PF-104:0','launch:PF-104')
    assert.equal(s.cash,cash-fee)
    terms(true)
    advance(s)
    terms(true)
    const {revenue,royalty}=s.history.at(-1)
    if (percent) assert.equal(revenue,12)
    assert.equal(royalty,Math.round(revenue*(percent+(bridge?12:0))/10)/10)
  })
}

test('PF-10 known completion and uncertain outcome use different forecasts',()=>{
  const s = play(F.newGame('cliff',1),'tech:8','next','tech:10','next','next')
  const formula=play(structuredClone(s),'formula:PF-104','next')
  const before=structuredClone(formula)
  assert.equal(project(formula).stats['Next Q'],'8k')
  assert.equal(project(formula,'zh').stats['下季'],'8 千')
  assert.deepEqual(formula,before)
  advance(formula)
  assert.equal(project(formula).stats.Demand,'8k')
  const expand=play(s,'expand:PF-104','next','next')
  const rng=expand.rng
  assert.match(project(expand).details,/excludes the pending indication/)
  assert.match(project(expand,'zh').details,/不含待批适应症/)
  assert.equal(expand.rng,rng)
})

for (const [mode,seed,remaining] of [['founder',5,0],['daily',20261224,1],['daily',20261022,4]]) {
  test('PF-11 innovation prize with '+remaining+'Q remaining',()=>{
    const s=advance(F.newGame(mode,seed),2)
    assert.equal(s.boost,remaining)
    assert.equal(s.event.i,0)
    const en=offer(s,'en').actions[1], zh=offer(s,'zh').actions[1]
    assert.ok(en.desc.includes('(+%Q)'.replace('%',4-remaining)))
    assert.ok(zh.desc.includes('(+% 季)'.replace('%',4-remaining)))
    assert.equal(!!en.disabled,remaining===4)
    assert.equal(!!zh.disabled,remaining===4)
    if (remaining===4) {
      const before=structuredClone(s)
      assert.equal(F.act(s,'event:1'),false)
      assert.deepEqual(s,before)
      play(s,'event:0')
      assert.equal(s.cash,before.cash+5)
    } else {
      play(s,'event:1')
      assert.equal(s.boost,4)
      for (const lead of F.view(s).sections.discovery) assert.ok(parseInt(lead.stats.Success)<=98)
      advance(s,4)
      assert.equal(s.boost,0)
    }
    assert.equal(s.event,null)
  })
}

for (const [kind,bonus,time] of [['formula',2,2],['expand',4,3]]) {
  test('PF-13 '+kind+' quotes approval versus baseline across access and expiry',()=>{
    for (const elapsed of [0,5,8]) for (const plan of [0,1,2]) {
      const s=advance(F.newGame('cliff',1),elapsed)
      if (plan!==1) play(s,'access:PF-104:'+plan)
      const id=kind+':PF-104'
      const en=description(s,id,'en'), zh=description(s,id,'zh')
      assert.ok(en.includes('+'+bonus+'k potential demand'))
      assert.ok(zh.includes('+'+bonus+' 千 潜在需求'))
      const base=advance(structuredClone(s),time)
      advance(play(s,id),time)
      assert.ok(s.projects[0][kind])
      assert.equal(s.projects[0].age,base.projects[0].age)
      const actual=project(base).stats.Demand+' → '+project(s).stats.Demand
      if (elapsed===0 && plan===2) assert.equal(actual,kind==='formula'?'4k → 5k':'4k → 6k')
      assert.ok(en.endsWith(actual),en+' ≠ '+actual)
      assert.ok(zh.endsWith(actual.replaceAll('k',' 千')))
      assert.ok(F.view(s).log.some(line=>line.includes('Potential demand +'+bonus+'k')))
      assert.ok(F.view(s,'zh').log.some(line=>line.includes('潜在需求 +'+bonus+' 千')))
    }
  })
}

test('PF-19 deadline is advisory and disappears after claim or expiry',()=>{
  const s=advance(F.newGame('founder',1),2)
  assert.equal(s.log.length,0)
  assert.equal(offer(s).subtitle,'3Q left')
  assert.doesNotMatch(F.view(s).hint,/expires/)
  advance(s,2)
  const before=structuredClone(s)
  for (const lang of ['en','zh']) {
    const v=F.view(s,lang)
    for (const text of [v.hint,v.advance.desc]) assert.match(text,lang==='en'?/expires this quarter/:/本季到期/)
    assert.equal(v.next,'discover:0')
  }
  assert.deepEqual(s,before)
  play(s,'event:0')
  advance(before)
  for (const branch of [s,before]) {
    assert.equal(offer(branch),undefined)
    assert.doesNotMatch(F.view(branch).hint,/expires/)
    assert.doesNotMatch(F.view(branch,'zh').advance.desc,/本季到期/)
  }
})

test('PF-20 all three off-patent prices reconcile with shipments and sales',()=>{
  for (const [plan,price] of [[0,0.78],[1,0.936],[2,1.092]]) {
    const s=advance(F.newGame('cliff',3),6)
    const id='access:PF-104:'+plan
    for (const lang of ['en','zh']) assert.ok(description(s,id,lang).includes('$'+price+'M/'))
    if (plan!==1) play(s,id)
    assert.equal(project(s).stats['Price / 1k'],'$'+price+'M')
    assert.equal(project(s,'zh').stats['千份价格'],'$'+price+'M')
    const delivered=s.delivered
    advance(s)
    assert.equal(s.history.at(-1).revenue,Math.round((s.delivered-delivered)*price*10)/10)
    if (plan===1) assert.equal(s.history.at(-1).revenue,4.7)
  }
})
