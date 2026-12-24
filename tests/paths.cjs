'use strict'
// Branch enumeration at one legal checkpoint. Only F.act, F.vote, F.sign modify the state.
const assert=require('node:assert/strict')
const base=process.argv[2]?require('node:path').resolve(process.argv[2]):require('node:path').resolve(__dirname,'..')
const F=require(base+'/engine.js'), S=require(base+'/story.js'), Store=require(base+'/storage.js')
const {reference}=require(base+'/tests/finance.cjs')
const original=F.newGame('cliff',3)
const moves=[], totals={prefixCloses:0,leaves:0,finishes:0,ledgerChecks:0,cardChoices:0,corruptLoads:0,restores:0,byEnding:Array(9).fill(0)}
const visited=new Set(), observed=new Set(), cardRows=new Set()
function close(s){
 const e=reference(s)
 assert.equal(F.projectClose(s),e.cash)
 assert.ok(F.act(s,'next'))
 const h=s.history.at(-1)
 for(const k in e)assert.equal(h[k],e[k])
 totals.ledgerChecks++
}
let wait=0
for(let i=0;i<200;i++){
 let id=F.view(original).next
 if(original.event)id='event:0'
 else if(id==='qa'&&original.quality>=86&&wait++<5)id='next'
 if(original.quarter===34&&id==='next')break
 moves.push(id)
 if(id==='next'){close(original);totals.prefixCloses++}
 else assert.ok(F.act(original,id))
}
assert.equal(original.quarter,34)
assert.equal(original.status,'playing')
assert.equal(original.launches,3)
assert.equal(original.quality,92)
assert.equal(original.bridge,false)
assert.equal(original.minutes,undefined)
function traverse(s,path) {
 const v=S.view(s)
 assert.equal(v.n,path.length)
 if(v.n<12) {
  assert.ok(v.ready)
  for(const c of [0,1]){
    const t=structuredClone(s)
    assert.ok(F.vote(t,v.id,c))
    assert.equal(t.rng,s.rng)
    assert.ok(S.valid(t))
    cardRows.add(v.id)
    observed.add(v.id+'-'+c)
    traverse(t,path+c)
  }
  return
 }
 assert.equal(v.ballot,true)
 assert.equal(visited.has(path),false)
 visited.add(path)
 totals.leaves++
 for(const sign of [0,1,2]){
   const t=structuredClone(s)
   assert.ok(F.sign(t,sign))
   assert.ok(S.valid(t))
   close(t)
   assert.equal(t.status,'won',path+'/'+sign)
   const branch=[v.counts.trust>=v.threshold?3:4,Math.min(v.counts.supply,v.counts.access)>=4?5:6,v.counts.control>=v.threshold?7:8][sign]
   assert.equal(S.ending(t),branch)
   const raw=JSON.stringify({game:t,prefs:{lang:'zh'}})
   const restored=Store.open({getItem:()=>raw})
   assert.equal(restored.status,'ok')
   assert.equal(S.ending(restored.data.game),branch)
   totals.restores++
   totals.finishes++
   totals.byEnding[branch]++
 }
}
traverse(original,'')
assert.equal(totals.leaves,4096)
assert.equal(totals.finishes,12288)
assert.ok(totals.byEnding.slice(3).every(n=>n>0))
totals.cardChoices=observed.size
totals.distinctCards=cardRows.size
console.log(JSON.stringify({mode:'cliff',seed:3,q:34,cash:original.cash,moves,...totals},null,2))
