'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const F=require('../engine.js')
const S=require('../story.js')
const {compare}=require('../outlook.js')
const {campaign}=require('./engine.cjs')
const move=(s,id)=>assert.ok(F.act(s,id),'Blocked '+id)
const step=(s,n)=>{for(let i=0;i<n;i++)move(s,'next')}

function review(s){
  const before=structuredClone(s)
  const guard=new Proxy(s,{get(obj,key){
    if(key==='rng'||key==='seed')throw Error('Read hidden draw state')
    return obj[key]
  }})
  const en=compare(guard),zh=compare(guard,'zh')
  assert.deepEqual(en,compare(s,'en'))
  assert.deepEqual(s,before)
  assert.ok(en.length<=3)
  assert.equal(new Set(en.map(x=>x.id)).size,en.length)
  const decisions=rows=>rows.map(({title,reason,...rest})=>rest)
  assert.deepEqual(decisions(en),decisions(zh))
  const unchanged=structuredClone(s)
  move(unchanged,'next')
  const v=F.view(s)
  for(const [i,x] of en.entries()){
    assert.ok(x.title&&x.reason)
    assert.match(zh[i].reason,/[\u4e00-\u9fff]/)
    assert.doesNotMatch(x.reason,/undefined|NaN/)
    const target=x.panel.startsWith('p:')?v.projects.filter(p=>'p:'+p.id===x.panel):
      x.panel.startsWith('lead:')?v.sections.discovery.filter(p=>'lead:'+p.id===x.panel):v.sections[x.panel]
    assert.ok(target.some(c=>c.actions.some(a=>!a.disabled&&!a.danger&&a.id===x.id)))
    const fork=structuredClone(s)
    move(fork,x.id)
    move(fork,'next')
    assert.equal(x.cash,fork.cash)
    assert.equal(x.delta,(Math.round(fork.cash*10)-Math.round(unchanged.cash*10))/10)
    assert.equal(x.risk,fork.status==='lost')
  }
  return en
}

test('Founder, rescue and patent cliff openings offer different strategic choices',()=>{
  assert.deepEqual(review(F.newGame()).map(c=>c.id),['discover:0','discover:1','discover:2'])
  const rescue=review(F.newGame('rescue'))
  assert.equal(rescue.find(x=>x.id==='grant').cash,62)
  assert.equal(rescue.find(x=>x.id==='deep:PF-104').cash,21)
  assert.equal(rescue.find(x=>x.id==='study:PF-104').cash,25)
  const cliff=F.newGame('cliff')
  assert.deepEqual(review(cliff).slice(0,2).map(c=>c.id),['license','flex'])
  move(cliff,'diligence')
  assert.ok(review(cliff).some(c=>c.id==='acquire'))
})

test('Negative cash, zero, expiring funding and terminal state are distinct',()=>{
  const s=F.newGame()
  step(s,25)
  move(s,'grant')
  step(s,31)
  move(s,'bridge')
  step(s,30)
  assert.equal(s.quarter,87)
  const rows=review(s)
  assert.equal(rows.find(x=>x.id==='event:0').cash,9)
  assert.equal(rows.find(x=>x.cash===-2).risk,true)
  assert.equal(rows.find(x=>x.cash===0).risk,false)
  step(s,4)
  assert.equal(s.status,'lost')
  assert.deepEqual(compare(s),[])
})

test('Every displayed alternative settles as quoted across four campaigns and story choices',()=>{
  let checked=0
  const seen=new Set()
  for(const mode of ['founder','daily','cliff','rescue']){
    const s=F.newGame(mode,1)
    for(const id of campaign(mode,1,mode==='founder'?'guided':'staggered').moves){
      const rows=review(s)
      for(const c of rows)seen.add(c.id.split(':')[0])
      checked+=rows.length
      // Story projections branch separately so the recorded policy remains legal.
      if(S.view(s).ready){
        const branch=structuredClone(s)
        while(S.view(branch).ready){
          const current=S.view(branch).id
          const choice=S.cases[current].options.findIndex(o=>o[3]===0)
          assert.ok(F.vote(branch,current,choice))
        }
        checked+=review(branch).length
      }
      move(s,id)
    }
    if(s.status!=='playing')assert.deepEqual(compare(s),[])
  }
  for(const id of ['launch','access','study','stock','capacity','event','deep'])assert.ok(seen.has(id),id)
  assert.ok(checked>500)
  console.log(checked+' action projections reconciled with actual closes')
})
