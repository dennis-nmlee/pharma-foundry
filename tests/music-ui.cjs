'use strict'
// Run with node tests/music-ui.cjs. Uses Chromium's native decoder and real game controls.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const F=require('../engine.js')
const S=require('../story.js')
const entry=pathToFileURL(require.resolve('../index.html')).href
const clone=structuredClone

// Only legal actions generate the saves. The browser casts each vote and
// closes the final quarter itself, including both bankruptcy confirmations.
function fixtures(){
 const endings=new Map()
 function finish(g,guided){
  for(let i=0;i<320;i++){
   const move=guided?F.view(g).next:'next'
   const before=move==='next'&&clone(g)
   assert.ok(F.act(g,move),move)
   if(g.status==='playing')continue
   assert.ok(before)
   endings.set(S.ending(g),{before,after:g})
   return
  }
  throw Error('Fixture could not complete the era')
 }
 finish(F.newGame('founder',1),false)
 finish(F.newGame('cliff',1),false)
 finish(F.newGame('founder',1),true)
 const second=F.newGame('founder',1)
 assert.ok(F.vote(second,S.view(second).id,0))
 assert.ok(F.act(second,'discover:0'))
 assert.ok(S.view(second).ready)
 const story=F.newGame('founder',1)
 for(let i=0;i<320&&story.launches<3;i++)assert.ok(F.act(story,F.view(story).next))
 assert.equal(story.launches,3)
 for(let mask=0;mask<64&&endings.size<9;mask++){
  const g=clone(story)
  for(let n=0;n<12;n++)assert.ok(F.vote(g,S.view(g).id,(mask>>n)&1))
  for(let choice=0;choice<3;choice++){
   if(endings.has(3+choice*2)&&endings.has(4+choice*2))continue
   const signed=clone(g)
   assert.ok(F.sign(signed,choice))
   finish(signed,true)
  }
 }
 assert.equal(endings.size,9)
 return {second,story,endings}
}

async function profile(browser,data,touch){
 const lang=touch?'zh':'en'
 const ctx=await browser.newContext({
  viewport:touch?{width:390,height:844}:{width:1366,height:820},
  locale:touch?'zh-CN':'en-US',hasTouch:touch,isMobile:touch,reducedMotion:'reduce'
 })
 const errors=[], heard=new Set()
 try{
  await ctx.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
  const page=await ctx.newPage()
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Keep references to native players without replacing play, pause or decoding.
  await page.addInitScript(()=>{
   const players=[]
   window.musicPlayers=()=>players.filter(a=>/\/assets\/score\d+\.mp3$/.test(a.src))
   window.Audio=new Proxy(window.Audio,{
    construct(target,args){
     const media=Reflect.construct(target,args)
     players.push(media)
     return media
    }
   })
  })
  const hit=selector=>touch?page.locator(selector).tap():page.locator(selector).click()
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pf.v1')))
  async function silent(enabled,fresh=false){
   assert.equal((await saved()).prefs.sound,enabled)
   const state=await page.evaluate(()=>({
    playing:PFScore.status().playing,active:musicPlayers().filter(a=>!a.paused).length,
    loaded:musicPlayers().length
   }))
   assert.equal(state.playing,false)
   assert.equal(state.active,0)
   if(fresh)assert.equal(state.loaded,0,'Music loaded before a user gesture')
  }
  async function listen(track,settled=false){
   const state=await page.evaluate(()=>PFScore.status())
   assert.equal(state.track,track,lang+' cue '+track+' expected, got '+JSON.stringify(state))
   assert.equal(state.enabled,true)
   await page.waitForFunction(({track,settled})=>{
    const active=musicPlayers().filter(a=>!a.paused)
    const audio=active.find(a=>a.currentSrc.endsWith('/assets/score'+track+'.mp3'))
    return PFScore.status().playing&&audio&&audio.loop&&Number.isFinite(audio.duration)&&
     audio.volume>0&&!audio.muted&&audio.currentTime>.05&&audio.played.length&&
     active.length<=(settled?1:2)
   },{track,settled})
   heard.add(track)
  }
  async function load(game){
   await page.evaluate(save=>localStorage.setItem('pf.v1',JSON.stringify(save)),
    {game,prefs:{lang,sound:true,motion:false,legacy:0,best:0}})
   await page.goto(entry+'?campus=1')
   assert.deepEqual((await saved()).game,game)
   await silent(true,true)
  }
  async function vote(game){
   const {id,ready}=S.view(game)
   assert.ok(ready)
   await hit('dialog [data-vote="'+id+'-0"]')
   assert.ok(F.vote(game,id,0))
   assert.deepEqual((await saved()).game,game)
  }

  await page.goto(entry)
  await silent(false,true)
  const original=(await saved()).game
  await hit('[data-film=music]')
  await listen(0)
  assert.equal(await page.locator('[data-film=music]').getAttribute('aria-pressed'),'true')
  assert.equal((await saved()).prefs.sound,true)
  await hit('[data-film=music]')
  await silent(false)
  assert.equal(await page.locator('[data-film=music]').getAttribute('aria-pressed'),'false')
  await page.reload()
  await silent(false,true)
  await hit('[data-film=music]')
  await listen(0)
  await page.reload()
  await silent(true,true)
  await hit('[data-scene="0"]')
  await listen(0)
  await hit('[data-film=campus]')
  await listen(1,true)
  await hit('.utility [data-ui=sound]')
  await silent(false)
  await page.reload()
  await hit('[data-film=campus]')
  await silent(false,true)
  await hit('.utility [data-ui=sound]')
  await listen(1)
  assert.equal((await saved()).prefs.sound,true)
  await hit('.utility [data-open=settings]')
  const music=page.locator('dialog [data-ui=sound]')
  assert.equal(await music.getAttribute('aria-pressed'),'true')
  assert.ok((await music.innerText()).includes(touch?'新药发现':'Discovery'))
  await hit('dialog [data-ui=close]')
  assert.deepEqual((await saved()).game,original)
  console.log(lang,'opening and campus controls, mute, save, reload and user gesture passed')

  const second=clone(data.second)
  await load(second)
  await hit('.case-tab')
  await vote(second)
  assert.equal(S.view(second).ready,false)
  await hit('dialog [data-ui=closeStory]')
  await listen(1) // Chapter two is still locked.
  const story=clone(data.story)
  await load(story)
  for(let n=0;n<12;n++){
   await hit(n?'dialog [data-open=story]':'.case-tab')
   assert.equal(S.view(story).n,n)
   const chapter=1+Math.floor(n/2)
   await listen([3,7,8].includes(n)?7:chapter)
   if(n===3){
    await hit('dialog [data-ui=close]')
    await listen(chapter)
    await hit('.case-tab')
    await listen(7)
   }
   await vote(story)
   await listen(chapter)
  }
  await hit('dialog [data-open=story]')
  await listen(6)
  assert.equal(await page.locator('dialog [data-charter]').count(),3)
  console.log(lang,'waiting between chapters, 12 votes, three urgent scenes and charter passed')

  for(let e=0;e<9;e++){
   const {before,after}=data.endings.get(e)
   await load(before)
   await hit('.turn [data-act=next]')
   if(after.status==='lost'){
    await listen(7)
    if(e===0){
     await hit('dialog [data-ui=back]')
     await listen(1)
     await hit('.turn [data-act=next]')
     await listen(7)
    }
    assert.deepEqual((await saved()).game,before)
    await hit('dialog [data-ui=confirm]')
   }
   assert.ok(await page.locator('dialog [data-ending="'+e+'"]').isVisible())
   assert.deepEqual((await saved()).game,after)
   await listen(e<2?10:[3,5,7].includes(e)?8:9)
  }
  assert.equal(heard.size,11)
  assert.deepEqual(errors,[])
  console.log(lang,'both loss warnings and all nine endings passed. All 11 local tracks played.')
 }catch(err){
  if(errors.length)console.error(lang,errors)
  throw err
 }finally{await ctx.close()}
}
async function main(){
 const data=fixtures()
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  for(const touch of [false,true])await profile(browser,data,touch)
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
