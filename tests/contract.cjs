'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const F=require('../engine.js')
const S=require('../story.js')
const saves=require('../storage.js')
const outlook=require('../outlook.js')

const card=(s,lang='en')=>F.view(s,lang).sections.deals.find(c=>c.id==='ferry')
const move=(s,...ids)=>{for(const id of ids)assert.ok(F.act(s,id),'Rejected '+id)}
function vote(s){
  const {id,ready}=S.view(s)
  assert.ok(ready)
  assert.ok(F.vote(s,id,S.cases[id].options.findIndex(o=>o[3]===0)))
}
function eligible(seed=1){
  const s=F.newGame('cliff',seed)
  vote(s)
  vote(s)
  return s
}
function slot(s){
  const memory={raw:JSON.stringify({game:s}),getItem(){return this.raw},setItem(k,v){this.raw=v}}
  return saves.open(memory)
}
function restore(s){
  const saved=slot(s)
  assert.equal(saved.status,'ok')
  assert.deepEqual(saved.data.game,s)
  assert.ok(saved.save(s,{}))
  return saved.data.game
}
function settle(s){
  const before=structuredClone(s)
  const cash=F.projectClose(s)
  assert.equal(F.projectClose(s),cash)
  for(const row of outlook.compare(s)){
    const branch=structuredClone(s)
    move(branch,row.id,'next')
    assert.equal(row.cash,branch.cash)
  }
  assert.deepEqual(before,s)
  move(s,'next')
  assert.equal(s.cash,cash)
  assert.equal(s.history.at(-1).cash,cash)
  restore(s)
}

test('Requires both votes and a launch. No legacy state is added by reading an offer.',()=>{
  const s=F.newGame('cliff',1)
  assert.equal(card(s),undefined)
  vote(s)
  assert.equal(F.act(s,'ferry:1'),false)
  assert.equal(card(s),undefined)
  vote(s)
  const before=structuredClone(s)
  assert.equal(card(s).title,'Hospital continuity fund')
  assert.equal(card(s,'zh').title,'医院保供基金')
  assert.deepEqual(card(s).actions.map(a=>a.label),['Sign supply pledge','Sign access pledge'])
  assert.deepEqual(card(s,'zh').actions.map(a=>a.label),['签署保供承诺','签署普惠保供承诺'])
  assert.deepEqual(card(s).actions.map(a=>[a.id,a.cost]),[['ferry:0',2],['ferry:1',4]])
  assert.equal(F.act(s,'ferry:2'),false)
  assert.deepEqual(s,before)
  settle(s)
  assert.equal(card(s).actions.length,2)
  assert.ok(!Object.hasOwn(s,'ferry'))
  const founder=F.newGame('founder',1)
  vote(founder)
  move(founder,'discover:0')
  vote(founder)
  assert.equal(F.act(founder,'ferry:0'),false)
  assert.equal(card(founder),undefined)
  for(let i=0;i<50&&!founder.launches;i++)move(founder,F.view(founder).next)
  assert.equal(founder.launches,1)
  assert.equal(card(founder).actions.length,2)
  move(founder,'ferry:0')
  restore(founder)
  settle(founder)
})

for(const bid of [0,1])test('Hospital pledge '+bid+' posts one cost and exactly one payment at the third close',()=>{
  let s=eligible()
  const cost=bid?4:2, payout=bid?12:6
  if(bid)move(s,'access:PF-104:0')
  const twin=structuredClone(s)
  move(s,'ferry:'+bid)
  assert.equal(s.cash,twin.cash-cost)
  assert.equal(s.books.other,twin.books.other+cost)
  assert.deepEqual(s.ferry,{bid,start:1,done:0,status:'active'})
  for(let i=1;i<=5;i++){
    s=restore(s)
    assert.equal(F.act(s,'ferry:0'),false)
    assert.equal(F.act(s,'ferry:1'),false)
    assert.deepEqual(card(s).actions,[])
    move(twin,'next')
    settle(s)
    assert.equal(s.ferry.done,Math.min(i,3))
    assert.equal(s.ferry.status,i<3?'active':'paid')
    assert.equal(s.history.at(-1).finance,i===3?payout:0)
    assert.equal(s.cash,Math.round((twin.cash-cost+(i>=3?payout:0))*10)/10)
    assert.equal(s.rng,twin.rng)
  }
  assert.equal(card(s).stats['Checks passed'],'3 / 3')
  assert.ok(s.log.some(([q,en,zh])=>q===3&&en.startsWith('Hospital continuity fund')&&
    zh.startsWith('医院保供基金')&&en.includes('Funding received')&&zh.includes('获得资助')))
})

test('Broad shipment is required each time. Losing coverage in quarter three cancels the award.',()=>{
  const s=eligible()
  move(s,'ferry:1')
  assert.equal(card(s).stats['If closed now'],'Fail')
  move(s,'access:PF-104:0')
  assert.equal(card(s,'zh').stats['若现在结算'],'达标')
  settle(s)
  settle(s)
  const baseline=F.projectClose(s)
  const without=structuredClone(s)
  delete without.ferry
  assert.equal(baseline,F.projectClose(without)+12)
  move(s,'access:PF-104:1')
  move(without,'access:PF-104:1')
  assert.equal(F.projectClose(s),F.projectClose(without))
  settle(s)
  assert.deepEqual(s.ferry,{bid:1,start:1,done:2,status:'failed'})
  assert.equal(s.history.at(-1).finance,0)
  assert.match(s.log[0][1],/No broad-coverage product shipped/)
  move(s,'access:PF-104:0')
  settle(s)
  assert.equal(s.ferry.status,'failed')
  assert.equal(F.act(s,'ferry:0'),false)
})

test('Supply thresholds use this close only, with exact boundary, stock and broad access fixtures',()=>{
  // Controlled demand isolates the boundary from the random lead profile.
  function boundary(bid,demand,capacity,stock,access=0){
    const s=eligible()
    Object.assign(s.projects[0],{demand,stock,access})
    s.capacity=capacity
    s.requested=1000
    s.delivered=1000
    move(s,'ferry:'+bid)
    settle(s)
    return s.ferry.status
  }
  assert.equal(boundary(0,10,9,0),'active')
  assert.equal(boundary(0,10,8,0),'failed')
  assert.equal(boundary(0,10,8,1),'active')
  assert.equal(boundary(0,1,1,0),'active')
  assert.equal(boundary(1,10,9,0),'failed')
  assert.equal(boundary(1,10,9,1),'active')
  assert.equal(boundary(1,10,10,0,1),'failed')
})

test('Malformed hospital pledges are preserved and cannot create a second payment',()=>{
  const s=eligible()
  move(s,'ferry:0')
  settle(s)
  const bad=[
    g=>delete g.minutes, g=>g.ferry=null, g=>g.ferry.status='paid',
    g=>g.ferry.start=3, g=>g.ferry.start=0, g=>g.ferry.bid=2,
    g=>g.ferry.done=-1, g=>g.ferry.done=0, g=>g.ferry.done=2, g=>g.ferry.done=0.5,
    g=>g.ferry.status='unknown', g=>g.ferry.status='failed', g=>g.launches=0,
    g=>g.history[0].other=0, g=>g.history[0].reach=0,
    g=>g.projects[0].age=0, g=>g.minutes.votes[1][2]=2
  ]
  for(const corrupt of bad){
    const clone=structuredClone(s)
    corrupt(clone)
    const stored=slot(clone)
    assert.equal(stored.status,'damaged',String(corrupt))
    assert.equal(stored.save(s,{}),false)
  }
  settle(s)
  settle(s)
  const clone=structuredClone(s)
  clone.history[2].finance=0
  assert.equal(slot(clone).status,'damaged')
  s.ferry.status='active'
  assert.equal(slot(s).status,'damaged')
})

test('Insolvency closes an unfinished pledge without a premature grant',()=>{
  const s=eligible()
  for(let i=0;i<6;i++)move(s,'next')
  move(s,'ferry:0',...Array(6).fill('hire'),'capacity','capacity')
  assert.ok(F.projectClose(s)<0)
  settle(s)
  assert.equal(s.status,'lost')
  assert.deepEqual(s.ferry,{bid:0,start:7,done:1,status:'failed'})
  assert.equal(s.history.at(-1).finance,0)
  assert.equal(F.act(s,'ferry:1'),false)
})

test('A news grant in quarter three posts alongside the hospital funding exactly once',()=>{
  const s=eligible()
  move(s,'ferry:0','next','next','event:0')
  assert.equal(s.books.finance,5)
  settle(s)
  assert.equal(s.history.at(-1).finance,11)
  assert.equal(s.ferry.status,'paid')
  settle(s)
  assert.equal(s.history.at(-1).finance,0)
})

test('Old fulfilled contracts survive the 120-quarter ledger window',()=>{
  const s=F.newGame('founder',3)
  for(let i=0;i<120&&s.launches<2;i++){
    if(S.view(s).ready&&S.view(s).n<2)vote(s)
    move(s,F.view(s).next)
  }
  assert.equal(s.launches,2)
  move(s,'capacity','capacity','ferry:0')
  for(let i=0;i<126;i++){
    move(s,'next')
    restore(s)
  }
  assert.equal(s.history.length,120)
  assert.equal(s.ferry.status,'paid')
  assert.equal(F.act(s,'ferry:0'),false)
})
