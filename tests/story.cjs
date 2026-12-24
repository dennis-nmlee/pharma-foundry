'use strict'

// Run with node tests/story.cjs. Add --traces to print a replay for each ending.
// No web access, real saves, edited campaigns or random-number overrides.
const assert = require('node:assert/strict')
const F = require('../engine.js')
const S = require('../story.js')
const Storage = require('../storage.js')
const {reference} = require('./finance.cjs')

const modes = ['founder', 'rescue', 'cliff', 'daily']
const policies = ['idle', 'unsigned', 'trust', 'continuity', 'control', 'bridge', 'first', 'second']
const money = n => Math.round(n * 10)
const counts = {campaigns:0, won:0, lost:0, playing:0, closes:0, votes:0, charters:0, saves:0}
const samples = new Map()
const endings = Array(9).fill(0)
const branches = new Set()
const votesCast = new Set()
const effects = {trust:0, access:0, supply:0, control:0}
const observed = new Set()
const requirePair = pair => {
  assert.equal(pair.length,2)
  assert.match(pair[0],/[a-z]/i)
  assert.match(pair[1],/[\u4e00-\u9fff]/u)
}

function checkContent() {
  assert.equal(S.cases.length,36)
  assert.equal(S.endings.length,9)
  assert.equal(S.chapters.length,6)
  assert.equal(S.beats.length,12)
  assert.equal(S.mandates.length,3)
  for (const pair of [...S.names, ...S.chapters, ...S.beats, ...S.mandates.flat(), ...S.endings.flat()]) requirePair(pair)
  for (const lang of [0,1]) {
    for (const category of ['title','scene']) assert.equal(new Set(S.cases.map(c => c[category][lang])).size,36)
    assert.equal(new Set(S.endings.map(e => e[0][lang])).size,9)
  }
  for (const c of S.cases) {
    requirePair(c.title)
    requirePair(c.scene)
    assert.equal(c.options.length,2)
    assert.equal(c.aftermath.length,2)
    assert.notEqual(c.options[0][2], c.options[1][2])
    assert.ok(c.options.some(o => o[3] === 0), 'A no-cost option must be available')
    for (const option of c.options) {
      requirePair(option.slice(0,2))
      assert.ok(S.axes.includes(option[2]) && [0,1,2,3].includes(option[3]))
    }
    for (const response of c.aftermath) requirePair(response)
  }
}

function device(raw = null) {
  return {getItem:() => raw, setItem:(key,value) => {
    assert.equal(key,'pf.v1')
    raw=value
  }}
}
function reloaded(s) {
  const d=device(), store=Storage.open(d)
  assert.ok(store.save(s,{lang:'zh'}),'A valid story could not save')
  const loaded=Storage.open(d)
  assert.equal(loaded.status,'ok')
  assert.deepEqual(loaded.data.game,s)
  assert.deepEqual(S.view(loaded.data.game),S.view(s))
  assert.equal(S.ending(loaded.data.game),S.ending(s))
  counts.saves++
  return loaded.data.game
}

function refuse(s,action) {
  const original=JSON.stringify(s)
  assert.equal(action(),false)
  assert.equal(JSON.stringify(s),original,'A rejected action modified the campaign')
}

function expectedEnding(s) {
  if(s.status==='playing')return null
  if(s.status==='lost')return Number(s.launches>0)
  const m=s.minutes
  if(m?.mandate==null)return 2
  const count=key=>m.votes.filter(([id,c])=>S.cases[id].options[c][2]===key).length
  if(m.mandate===0)return count('trust')>=S.view(s).threshold && s.quality>=92 ? 3:4
  if(m.mandate===1)return Math.min(count('access'),count('supply'))>=4 ? 5:6
  return count('control')>=S.view(s).threshold && !s.bridge ? 7:8
}

function pick(v,s,policy) {
  const opts=S.cases[v.id].options
  const free=opts.findIndex(o=>o[3]===0)
  const prefer=keys=>keys.map(k=>opts.findIndex(o=>o[2]===k)).find(i=>i>=0)??free
  let choice=free
  if(policy==='first')choice=0
  if(policy==='second')choice=1
  if(policy==='trust')choice=prefer(['trust'])
  if(policy==='control'||policy==='bridge')choice=prefer(['control'])
  if(policy==='continuity')choice=prefer(v.counts.access<=v.counts.supply?['access','supply']:['supply','access'])
  if(opts[choice][3]>s.cash){
    refuse(s,()=>F.vote(s,v.id,choice))
    observed.add('insufficient')
    return free
  }
  return choice
}

function vote(s,v,c) {
  assert.equal(Math.floor(v.id/3),v.n)
  const [en,zh,key,cost]=S.cases[v.id].options[c]
  const {cash,quality,capacity,rng}=s, {other,finance}=s.books
  const perk=v.counts[key]===1, grant=perk&&key==='control'?5:0
  const before=v.n, audit=S.audit(s,v,cost)
  assert.ok(F.vote(s,v.id,c))
  votesCast.add(v.id+'/'+c)
  counts.votes++
  const after=S.view(s)
  assert.equal(after.n,before+1)
  assert.equal(after.counts[key],v.counts[key]+1)
  assert.deepEqual(after.votes.at(-1),[v.id,c,s.quarter])
  assert.ok(s.log[0][1].includes(en) && s.log[0][2].includes(zh))
  assert.equal(money(s.cash),money(cash)+Math.round(10*(grant-cost-audit)))
  assert.equal(money(s.books.other),money(other)+Math.round(10*(cost+audit)))
  assert.equal(money(s.books.finance),money(finance)+10*grant)
  assert.equal(s.rng,rng,'Board voting changed the market or clinical draw')
  assert.equal(s.quality,Math.min(100,quality+(perk&&key==='trust'?3:0)))
  assert.equal(s.capacity,capacity+(perk&&key==='supply'?2:0))
  if(perk)effects[key]++
  refuse(s,()=>F.vote(s,v.id,c))
}

function close(s,opening) {
  const expected=reference(s)
  assert.equal(F.projectClose(s),expected.cash)
  assert.ok(F.act(s,'next'))
  const row=s.history.at(-1)
  for(const k of Object.keys(expected))assert.equal(row[k],expected[k],k+' at '+s.mode+'/'+s.seed+' Q'+(s.quarter-1))
  assert.equal(row.cash,s.cash)
  assert.equal(money(row.net),money(s.cash)-opening)
  assert.equal(money(row.net),money(row.revenue)+money(row.finance)-money(row.overhead)-money(row.other)-money(row.royalty)-money(row.rd)-money(row.production))
  counts.closes++
}

function play(mode,seed,policy) {
  let s=F.newGame(mode,seed)
  const moves=[]
  let signedAt=null
  for(let q=1;q<=96 && s.status==='playing';q++){
    const opening=money(s.cash)
    assert.equal(S.ending(s),null)
    for(let step=0;;step++){
      assert.ok(step<60,'Decision loop')
      const v=S.view(s)
      if(v.ready) {
        const c=pick(v,s,policy)
        vote(s,v,c)
        moves.push(['vote',v.id,c])
        s=reloaded(s)
        continue
      }
      if(v.ballot && policy!=='unsigned'){
        const charter={idle:0,trust:0,continuity:1,control:2,bridge:2,first:1,second:0}[policy]
        assert.ok(s.launches>0 && v.n===12 && s.status==='playing' && signedAt===null)
        assert.ok(F.sign(s,charter))
        assert.equal(s.minutes.mandate,charter)
        refuse(s,()=>F.sign(s,0))
        signedAt=s.quarter
        moves.push(['sign',charter])
        counts.charters++
        s=reloaded(s)
        continue
      }
      let id=policy==='idle'?'next':F.view(s).next
      if(['control','continuity','trust'].includes(policy)&&s.event)id='event:0'
      if(policy==='control'&&id==='bridge')id='next'
      if(policy==='bridge'&&!s.bridge&&s.cash<=30)id='bridge'
      moves.push(id)
      if(id==='next'){close(s,opening);break}
      assert.ok(F.act(s,id),'Illegal move '+id)
    }
  }
  s=reloaded(s)
  counts.campaigns++
  counts[s.status]++
  const ending=S.ending(s)
  assert.equal(ending,expectedEnding(s))
  if(ending===null)return
  endings[ending]++
  refuse(s,()=>F.vote(s,S.view(s).id??0,0))
  refuse(s,()=>F.sign(s,1))
  if(ending>=3){
    assert.ok(signedAt!==null && signedAt<=s.quarter-1)
    branches.add(ending)
  }
  if(!samples.has(ending)){
    const trace={ending,title:S.endings[ending][0][0],mode,seed,policy,signedAt,quarters:s.quarter-1,
      votes:S.view(s).counts,quality:s.quality,bridge:s.bridge,moves}
    assert.deepEqual(replay(trace),s,'A fresh replay did not recover the same ending')
    samples.set(ending,trace)
  }
}

function replay(trace) {
  const s=F.newGame(trace.mode,trace.seed)
  for(const a of trace.moves){
    if(typeof a==='string')assert.ok(F.act(s,a))
    else if(a[0]==='vote')assert.ok(F.vote(s,a[1],a[2]))
    else if(a[0]==='sign')assert.ok(F.sign(s,a[1]))
    else throw Error('Unknown replay command')
  }
  assert.equal(S.ending(s),trace.ending)
  return s
}

function checkTransitions() {
  const empty=F.newGame('rescue',3)
  for(const action of ['capacity','capacity','hire','hire'])assert.ok(F.act(empty,action))
  assert.equal(empty.cash,0)
  assert.equal(pick(S.view(empty),empty,'first'),1)
  assert.ok(F.vote(empty,0,1))
  assert.equal(empty.cash,0)
  const s=F.newGame('founder',3)
  assert.equal(s.minutes,undefined)
  assert.equal(S.valid(s),true)
  assert.deepEqual(reloaded(s),s)
  refuse(s,()=>F.sign(s,0))
  refuse(s,()=>F.vote(s,1,0))
  refuse(s,()=>F.vote(s,0,-1))
  refuse(s,()=>F.vote(s,0,2))
  const other=structuredClone(s)
  assert.ok(F.vote(s,0,0))
  assert.ok(F.vote(other,0,1))
  assert.notEqual(S.view(s).id,S.view(other).id,'The vote should affect a later case')
  assert.equal(s.rng,other.rng)
  assert.match(S.view(s).gate[0],/candidate/)
  refuse(s,()=>F.vote(s,S.view(s).id,0))
  assert.ok(F.act(s,'next'))
  assert.equal(S.view(s).ready,false)
  assert.ok(F.act(s,'next'))
  assert.equal(S.view(s).ready,false)
  assert.ok(F.act(s,'discover:0'))
  assert.equal(S.view(s).ready,true)
  // Two Access votes add one thousand orders only to Broad coverage.
  const cliff=F.newGame('cliff',141000003)
  const id=cliff.projects[0].id
  assert.ok(F.act(cliff,'access:'+id+':0'))
  const demand=s=>parseInt(F.view(s).projects[0].stats.Demand,10)
  const baseline=demand(cliff)
  assert.ok(F.vote(cliff,0,0))
  assert.equal(demand(cliff),baseline)
  const card=S.view(cliff).id
  const c=S.cases[card].options.findIndex(o=>o[2]==='access')
  assert.ok(c>=0)
  assert.ok(F.vote(cliff,card,c))
  assert.equal(demand(cliff),baseline+1)
  assert.ok(F.act(cliff,'access:'+id+':1'))
  assert.equal(demand(cliff),demand(F.newGame('cliff',141000003)))
}

function malformed() {
  const s=replay(samples.get(3))
  const corruptions=[
    g=>{g.minutes=null},
    g=>{g.minutes={}},
    g=>{g.minutes.votes=[]},
    g=>{g.minutes.votes.push([36,0,1])},
    g=>{g.minutes.votes[0]=null},
    g=>{g.minutes.votes[0].push('extra')},
    g=>{g.minutes.votes[0][0]=99},
    g=>{g.minutes.votes[3][0]=g.minutes.votes[0][0]},
    g=>{g.minutes.votes[0][1]=2},
    g=>{g.minutes.votes[0][1]='1'},
    g=>{g.minutes.votes[0][2]=0},
    g=>{g.minutes.votes[0][2]=1.5},
    g=>{g.minutes.votes.at(-1)[2]=g.quarter+1},
    g=>{g.minutes.votes.at(-1)[2]=g.quarter},
    g=>{for(const row of g.minutes.votes) row[2]=1},
    g=>{g.minutes.votes.at(-1)[2]=1},
    g=>{g.minutes.mandate=3},
    g=>{g.minutes.mandate='1'},
    g=>{g.minutes.votes.pop()},
    g=>{g.launches=0}
  ]
  for(const mutate of corruptions){
    const g=structuredClone(s)
    mutate(g)
    const original=JSON.stringify({game:g})
    const d=device(original), slot=Storage.open(d)
    assert.equal(slot.status,'damaged',mutate.toString())
    assert.equal(slot.data,null)
    assert.equal(slot.save(s,{}),false)
    assert.equal(d.getItem(),original)
  }
  return corruptions.length
}

function main() {
  checkContent()
  checkTransitions()
  for(const mode of modes)for(let i=1;i<=12;i++)for(const strategy of policies)
    play(mode, mode==='daily'?20260100+i:i, strategy)
  console.log('Story campaigns',counts)
  console.log('Second-vote benefits',effects)
  console.log('Card options',votesCast.size,'of 72. Charter outcomes',branches.size,'of 6.')
  console.table(S.endings.map(([title],i)=>({ending:title[0],count:endings[i],mode:samples.get(i)?.mode,
    seed:samples.get(i)?.seed,policy:samples.get(i)?.policy,sign:samples.get(i)?.signedAt,finish:samples.get(i)?.quarters})))
  assert.equal(samples.size,9)
  assert.equal(votesCast.size,72)
  assert.equal(branches.size,6)
  assert.ok(Object.values(effects).every(n=>n>0))
  assert.ok(observed.has('insufficient'))
  console.log(malformed(),'malformed story saves preserved.')
  const traces=Array.from(samples.values()).sort((a,b)=>a.ending-b.ending)
  if(process.argv.includes('--traces'))console.log(JSON.stringify(traces))
}
if(require.main===module)main()
module.exports={replay}
