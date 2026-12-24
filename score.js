/* Local music. A render only selects a cue. The first gesture unlocks playback. */
'use strict'
const PFScore=(()=>{
 const titles=[
  ['The Missing Week','消失的一周'],
  ['Discovery','新药发现'],
  ['The Volunteer','志愿者'],
  ['An Unanswered Call','未接来电'],
  ['Market Pressure','市场压力'],
  ['The Hearing','听证会'],
  ['Patent Sunset','专利落日'],
  ['Emergency Session','紧急会议'],
  ['An Honest Legacy','诚信传承'],
  ['The Empty Chair','空椅子'],
  ['Lights Out','熄灯']
 ]
 const win=typeof window==='undefined'?null:window
 const doc=win?.document
 const cue=i=>Number.isInteger(i)&&i>=0&&i<titles.length?i:0
 const name=(i,zh)=>titles[cue(i)][zh?1:0]
 const level=.46
 let track=0, enabled=false, unlocked=false, away=false, elsewhere=false
 let lead=null, tail=null, frame=null, revision=0, pending=false, channel=null

 function status(){
  const playing=!!(lead && lead.index===track && !pending && !lead.audio.paused)
  return {track,enabled,playing,pending,unlocked}
 }
 function pause(voice){
  if(!voice)return
  voice.audio.onerror=null
  voice.audio.pause()
  if(voice.adjustable)voice.audio.volume=0
 }
 function cancel(){
  // Invalidate any play promise that settles after a mute or a scene change.
  revision++
  pending=false
  if(frame!==null)win.cancelAnimationFrame(frame)
  frame=null
 }
 function quiet(){
  cancel()
  pause(tail)
  tail=null
  pause(lead) // Keep the playhead for the return to this scene.
 }
 function claim(){
  if(!win.BroadcastChannel)return
  try{
   if(!channel){
    channel=new win.BroadcastChannel('pharma-foundry.score')
    channel.onmessage=e=>{
     if(e.data!=='playing'||doc.hidden||away)return
     elsewhere=true
     quiet()
    }
   }
   channel.postMessage('playing')
  }catch{} // Sandboxed embeds can restrict cross-tab messaging.
 }
 function voice(index){
  const audio=new win.Audio()
  audio.loop=true
  // Some mobile browsers only expose the device's volume controls.
  try{audio.volume=0}catch{}
  const adjustable=audio.volume===0
  audio.src='assets/score'+index+'.mp3'
  return {audio,index,adjustable}
 }
 function select(){
  // If a third scene interrupts a crossfade, retain the louder voice.
  const next=lead?.index===track?lead:tail?.index===track?tail:null
  let old=null
  for(const v of [lead,tail]){
   if(!v||v===next)continue
   if(!v.audio.paused&&v.audio.volume>(old?.audio.volume||0)){
    pause(old)
    old=v
   }else pause(v)
  }
  tail=old
  lead=next||voice(track)
  if(!lead.adjustable||tail&&!tail.adjustable){
   pause(tail)
   tail=null
  }
 }
 function fade(id){
  if(!lead.adjustable)return
  const start=win.performance.now(), duration=tail?1050:480
  const from=lead.audio.volume, out=tail?.audio.volume||0
  function tick(){
   if(id!==revision)return
   const p=Math.min(1,(win.performance.now()-start)/duration)
   const angle=p*Math.PI/2
   lead.audio.volume=from+(level-from)*Math.sin(angle)
   if(tail)tail.audio.volume=out*Math.cos(angle)
   if(p<1)frame=win.requestAnimationFrame(tick)
   else{
    pause(tail)
    tail=frame=null
   }
  }
  tick()
 }
 function play(){
  if(!enabled||!unlocked||away||elsewhere||!win?.Audio||doc.hidden)return
  if(lead?.index===track&&(pending||!lead.audio.paused))return
  cancel()
  const id=revision
  function failed(){
   if(id!==revision)return
   quiet()
   lead=null // Retry on the next gesture, never in a render loop.
  }
  try{
   select()
   pending=true
   lead.audio.onerror=failed
   Promise.resolve(lead.audio.play()).then(()=>{
    if(id!==revision)return
    pending=false
    claim()
    fade(id)
   }).catch(failed)
  }catch{failed()}
 }
 function set(index,on){
  const next=cue(index)
  if(track===next&&enabled===!!on)return
  track=next
  enabled=!!on
  if(enabled)play()
  else quiet()
 }
 function gesture(e){
  if(!e.isTrusted||e.repeat||doc.hidden||away)return
  unlocked=true
  elsewhere=false
  play()
 }
 function visibility(){
  if(away||doc.hidden)return quiet()
  elsewhere=false
  play()
 }
 if(doc){
  doc.addEventListener('click',gesture,true)
  doc.addEventListener('keydown',gesture,true)
  doc.addEventListener('visibilitychange',visibility)
  win.addEventListener('pagehide',()=>{
   away=true
   quiet()
   channel?.close()
   channel=null
  })
  win.addEventListener('pageshow',()=>{away=false;visibility()})
 }
 return {set,status,name}
})()
if(typeof module!=='undefined')module.exports=PFScore
