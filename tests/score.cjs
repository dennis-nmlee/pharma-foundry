'use strict'
// Deterministic audio, gesture, backgrounding and crossfade tests. No decoder needed.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const script=fs.readFileSync(require.resolve('../score.js'),'utf8')
const names=require('../score.js').name
for(const zh of [false,true]){
 const titles=Array.from({length:11},(_,n)=>names(n,zh))
 assert.equal(new Set(titles).size,11)
 for(const title of titles)assert.match(title,zh?/[\u4e00-\u9fff]/:/[A-Za-z]/)
}
assert.equal(names(0,true),'消失的一周')
assert.equal(names(10,false),'Lights Out')
assert.equal(names(-1,false),names(0,false))

function target(){
 const handlers={}
 return {
  addEventListener(key,fn){handlers[key]=fn},
  fire(key,opts={}){handlers[key]({isTrusted:true,...opts})}
 }
}
function player({fixed=false,bus=new Set()}={}){
 let now=0, frameId=0
 const frames=new Map(), voices=[], results=[]
 class Audio{
  constructor(){this.paused=true;this.calls=0;this.currentTime=0;voices.push(this)}
  get volume(){return this.gain??1}
  set volume(v){assert.ok(v>=0&&v<=1);if(!fixed)this.gain=v}
  play(){
   this.paused=false
   this.calls++
   return results.length?results.shift()():Promise.resolve()
  }
  pause(){this.paused=true}
 }
 class BroadcastChannel{
  constructor(){bus.add(this)}
  postMessage(data){for(const peer of bus)if(peer!==this)peer.onmessage({data})}
  close(){bus.delete(this)}
 }
 const doc=target()
 const win={...target(),Audio,BroadcastChannel,document:doc,performance:{now:()=>now},
  requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId},
  cancelAnimationFrame(id){frames.delete(id)}
 }
 const api=vm.runInNewContext(script+'\nPFScore',{window:win})
 function advance(ms){
  now+=ms
  const callbacks=[...frames.values()]
  frames.clear()
  for(const fn of callbacks)fn()
 }
 const audible=()=>voices.filter(a=>!a.paused&&a.volume>0)
 return {doc,win,api,voices,results,advance,audible}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
async function run(){
 const {doc,win,api,voices,results,advance,audible}=player()
 api.set(0,true)
 doc.fire('click',{isTrusted:false})
 assert.equal(voices.length,0)
 doc.fire('keydown')
 for(let i=0;i<50;i++)api.set(0,true)
 assert.equal(voices.length,1)
 assert.equal(voices[0].calls,1)
 assert.equal(voices[0].loop,true)
 assert.equal(voices[0].src,'assets/score0.mp3')
 assert.ok(api.status().pending)
 await settle()
 advance(500)
 const level=voices[0].volume
 assert.ok(level>0&&level<1)
 assert.ok(api.status().playing)
 api.set(1,true)
 await settle()
 advance(400)
 assert.equal(audible().length,2)
 assert.ok(voices[0].volume<level&&voices[1].volume<level)
 api.set(0,true) // Reverse the crossfade without restarting either clip.
 await settle()
 assert.equal(voices.length,2)
 advance(1100)
 assert.deepEqual(audible(),[voices[0]])
 api.set(1,true)
 await settle()
 advance(300)
 api.set(2,true)
 await settle()
 advance(400)
 assert.equal(audible().length,2)
 advance(1100)
 const current=voices.at(-1)
 assert.deepEqual(audible(),[current])
 assert.equal(current.src,'assets/score2.mp3')
 current.currentTime=37
 doc.hidden=true
 doc.fire('visibilitychange')
 assert.ok(current.paused)
 doc.fire('click')
 assert.ok(current.paused)
 doc.hidden=false
 doc.fire('visibilitychange')
 await settle()
 advance(500)
 assert.equal(current.currentTime,37)
 assert.deepEqual(audible(),[current])
 win.fire('pagehide')
 assert.ok(current.paused)
 win.fire('pageshow')
 await settle()
 advance(500)
 assert.deepEqual(audible(),[current])

 let finish
 results.push(()=>new Promise(resolve=>{finish=resolve}))
 api.set(3,true)
 assert.deepEqual(audible(),[current]) // Old cue continues during buffering.
 api.set(3,false)
 finish()
 await settle()
 advance(2000)
 assert.ok(voices.every(a=>a.paused))
 assert.equal(api.status().playing,false)
 results.push(()=>Promise.reject(Error('Blocked')))
 api.set(4,true)
 await settle()
 assert.equal(api.status().playing,false)
 const before=voices.length
 api.set(4,true)
 assert.equal(voices.length,before)
 doc.fire('click')
 await settle()
 advance(500)
 assert.equal(api.status().track,4)
 assert.equal(api.status().playing,true)
 voices.at(-1).onerror()
 assert.equal(api.status().playing,false)
 results.push(()=>{throw Error('Device unavailable')})
 doc.fire('click')
 assert.equal(api.status().playing,false)
 doc.fire('click')
 await settle()
 advance(500)
 assert.equal(api.status().playing,true)
 for(let n=5;n<11;n++){
  api.set(n,true)
  await settle()
  advance(1100)
  assert.equal(audible().length,1)
  assert.equal(audible()[0].src,'assets/score'+n+'.mp3')
 }
 console.log('11 bilingual cues, crossfades, interruptions, visibility, mute and playback retries passed.')

 const bus=new Set()
 const left=player({bus}), right=player({bus,fixed:true})
 left.doc.fire('click')
 assert.equal(left.voices.length,0)
 left.api.set(1,true)
 await settle()
 left.advance(500)
 assert.equal(left.audible().length,1)
 right.api.set(5,true)
 right.doc.fire('click')
 await settle()
 assert.equal(left.audible().length,0)
 assert.equal(right.audible().length,1)
 right.api.set(6,true)
 await settle()
 assert.equal(right.audible().length,1)
 left.api.set(7,true)
 assert.equal(left.audible().length,0)
 left.doc.fire('click')
 await settle()
 left.advance(500)
 assert.equal(left.audible().length,1)
 assert.equal(right.audible().length,0)
 console.log('Cross-tab handoff and fixed-volume playback passed.')
}
run().catch(err=>{console.error(err);process.exitCode=1})
