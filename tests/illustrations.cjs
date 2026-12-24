'use strict'
// node tests/illustrations.cjs — no browser, network, saved fixtures or art tools.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const F=require('../engine.js'), S=require('../story.js')
const subjects=require('../subjects.js'), exhibit=require('../exhibit.js')
const read=file=>readFileSync(join(__dirname,'..',file))
const reached={wide:6,beats:12,agenda:36,outcome:72,campus:80,end:12}
assert.deepEqual(exhibit.counts,reached)
const seen=new Set()
function hit(group,i,reason=group){
  assert.ok(Number.isInteger(i)&&i>=0&&i<reached[group],reason+' returned '+i)
  seen.add(group+'-'+i)
}

// Confirm the three opening shots and collect the three in-play campus transitions.
const opening=read('cinema.js').toString().match(/const frames=\[([^\]]+)\]/)[1].match(/[a-z]+/g)
assert.deepEqual(opening,['harbour','pier','tin'])
opening.forEach((name,i)=>{
  assert.equal(exhibit.source('wide',i)[0],name)
  hit('wide',i)
})
const css=read('harbour.css').toString()
for(const name of ['clinical','launch','legacy'])assert.ok(css.includes('assets/'+name+'.webp'))

function observe(s){
  const v=F.view(s), zh=F.view(s,'zh')
  if(s.expired)hit('wide',5)
  else if(s.launches)hit('wide',4)
  else if(s.approvals || v.projects.some(p=>p.stage>=2))hit('wide',3)
  for(const [group,cards] of Object.entries(v.sections)){
    cards.forEach((c,i)=>{
      const k=subjects.card(c,s)
      assert.equal(k,subjects.card(zh.sections[group][i],s),c.id)
      hit('campus',k,c.title)
    })
  }
  v.projects.forEach((p,i)=>{
    const k=subjects.project(p)
    assert.equal(k,subjects.project(zh.projects[i]))
    hit('campus',k,p.indication+' '+p.stageName)
  })
  hit('campus',subjects.scenario(s.mode),s.mode)
}
for(const mode of ['cliff','rescue','daily','founder'])observe(F.newGame(mode,3))
function count(group){return [...seen].filter(k=>k.startsWith(group+'-')).length}
for(let seed=1;seed<=300 && count('campus')<80;seed++){
  const s=F.newGame('founder',seed), field=seed%3
  function move(id){assert.ok(F.act(s,id),id);observe(s)}
  observe(s)
  const id=s.leads[field].id
  move('discover:'+field)
  const p=s.projects[0]
  for(let t=0;t<45 && s.status==='playing';t++){
    if(s.cash<55&&!s.grant)move('grant')
    if(!p.job){
      const allowed=F.actions(s)
      if(p.stage<4 && allowed.includes('deep:'+id))move('deep:'+id)
      else if(p.stage===4 && allowed.includes('study:'+id))move('study:'+id)
      else if(p.stage===5){
        for(const act of ['access:'+id+':0','train:'+id,'route:'+id,'stock:'+id,'launch:'+id]){
          if(F.actions(s).includes(act))move(act)
        }
      }else if(p.stage===7)break
    }
    move('next')
  }
}
assert.equal(count('campus'),80)
console.log('80 company illustrations reached through legal moves. English and Chinese mappings agree.')

// Finish real campaigns, including both insolvencies and an unsigned victory.
// Try both sides of each new case before following a particular decision sequence.
function finish(s,guide){
  for(let step=0;step<320 && s.status==='playing';step++){
    assert.ok(F.act(s,guide ? F.view(s).next : 'next'))
  }
  assert.notEqual(s.status,'playing')
  hit('end',S.ending(s))
}
finish(F.newGame('founder',1),false)
finish(F.newGame('cliff',1),false)
finish(F.newGame('founder',1),true)
for(let seed=1;seed<=12 && seen.size<218;seed++){
  const base=F.newGame('founder',seed)
  for(let j=0;j<320 && base.status==='playing' && (base.launches<3||Math.max(...base.projects.map(p=>p.age))<15);j++){
    assert.ok(F.act(base,F.view(base).next))
  }
  if(base.status!=='playing'||base.launches<3||base.cash<40)continue
  for(let mask=0;mask<64 && seen.size<218;mask++){
    const s=structuredClone(base)
    for(let i=0;i<12;i++){
      const {id,ready,n}=S.view(s)
      assert.ok(ready && n===i)
      hit('beats',n)
      if(!seen.has('agenda-'+id)){
        hit('agenda',id)
        for(const choice of [0,1]){
          const fork=structuredClone(s)
          assert.ok(F.vote(fork,id,choice))
          const [file,vote]=fork.minutes.votes.at(-1)
          hit('outcome',file*2+vote)
        }
      }
      assert.ok(F.vote(s,id,(mask>>i)&1))
    }
    for(const choice of [0,1,2]){
      const a=3+2*choice
      if(seen.has('end-'+a) && seen.has('end-'+(a+1)))continue
      const signed=structuredClone(s)
      assert.ok(F.sign(signed,choice))
      hit('end',9+signed.minutes.mandate)
      finish(signed,true)
    }
  }
}
for(const [group,size] of Object.entries(reached))assert.equal(count(group),size,group)
assert.equal(seen.size,218)
console.log('6 opening and campus views, 12 story beats, 36 cases, 72 outcomes, 3 charters and 9 endings reached.')

// All shipped files use VP8 stills. Validate the container, dimensions and sprite
// crops from the same frame markup the browser receives. Distinct rectangles
// establish asset coverage, not a subjective judgement of visual similarity.
const sheets=new Map()
function sheet(name){
  if(sheets.has(name))return sheets.get(name)
  const data=read('assets/'+name+'.webp')
  assert.equal(data.toString('ascii',0,4),'RIFF',name)
  assert.equal(data.readUInt32LE(4)+8,data.length,name+' truncated')
  assert.equal(data.toString('ascii',8,16),'WEBPVP8 ',name)
  assert.ok(data.readUInt32LE(16)+20<=data.length,name)
  assert.equal(data.readUIntBE(23,3),0x9d012a,name)
  const width=data.readUInt16LE(26)&0x3fff, height=data.readUInt16LE(28)&0x3fff
  const landscape=['clinical','launch','legacy','campus'].includes(name)
  assert.deepEqual([width,height],landscape?[1942,809]:[1536,1024],name)
  for(const [other,obj] of sheets)assert.ok(!obj.data.equals(data),other+' repeats '+name)
  const value={width,height,data,crops:[]}
  sheets.set(name,value)
  return value
}
for(const tag of seen){
  const [group,id]=tag.split('-')
  const [name,tile,cols,rows]=exhibit.source(group,+id)
  const {width,height,crops}=sheet(name)
  const html=exhibit.frame(group,+id)
  assert.ok(html.includes('data-art="'+tag+'"'),tag)
  assert.ok(html.includes('"assets/'+name+'.webp?v=1.4"'),tag)
  const rect=html.match(/viewBox="([^"]+)"/)
  assert.equal(!!rect,group!=='wide',tag)
  const [x,y,w,h]=rect?rect[1].split(' ').map(Number):[0,0,width,height]
  const left=width/cols*(tile%cols), top=height/rows*Math.floor(tile/cols)
  assert.ok(tile>=0 && tile<cols*rows,tag)
  assert.ok(x>=left && x+w<=left+width/cols && y>=top && y+h<=top+height/rows,tag)
  assert.ok(w>=width/cols-24 && h>=height/rows-24,tag+' crop too small')
  for(const other of crops){
    assert.ok(x+w<=other.x || x>=other.x+other.w || y+h<=other.y || y>=other.y+other.h,
      tag+' overlaps '+other.tag)
  }
  crops.push({tag,x,y,w,h})
}
assert.equal(sheets.size,22)
assert.equal([...sheets.values()].reduce((n,s)=>n+s.crops.length,0),218)
console.log('218 distinct non-overlapping source rectangles verified in 22 WebP files.')
sheet('campus') // The original campus backdrop is excluded from the 218.
