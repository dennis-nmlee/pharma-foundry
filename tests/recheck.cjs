'use strict'
/**
 * Independent regression cases for the 20 pre-release QA findings.
 * Run CHROMIUM_PATH=/path/to/chromium node tests/recheck.cjs
 * The target is a local game directory. No user storage or network is accessed.
 * Legal campaign states are prepared in the engine and resumed using the normal
 * browser save path. Deliberately damaged saves, clocks and I/O failures are isolated.
 */
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const dir = path.resolve(process.argv[2]||path.resolve(__dirname,'..'))
const F = require(path.join(dir,'engine.js'))
const entry = pathToFileURL(path.join(dir,'index.html')).href+'?campus=1'
const slot = 'pf.v1'
const next = '.turn [data-act="next"]'
const close = 'dialog [data-ui=close]'
const accept = 'dialog [data-ui=confirm]'
const back = 'dialog [data-ui=back]'
const project = '.cards .project'
const settings = '.utility [data-open=settings]'
const board = '.navitem.board'
const action = id=>'dialog [data-act="'+id+'"]'
const act = (s,...a)=>{for (const id of a)assert.equal(F.act(s,id),true,id+' must work at Q'+s.quarter);return s}
const go = (mode,seed,...a)=>act(F.newGame(mode,seed),...a)
const many = n=>Array(n).fill('next')
const founder = (...a)=>go('founder',1,...a)
const turnaround = ()=>go('rescue',1,'capacity','capacity','hire','hire')
function prepareDeal(deal='license',seed=1,launched=false){
 const s=go('founder',seed,deal)
 for(let i=0;i<100 && s.projects[0].stage<5;i++)act(s,F.view(s).next)
 assert.equal(s.projects[0].stage,5)
 const id=s.projects[0].id
 act(s,'train:'+id,'route:'+id,'stock:'+id,'next')
 if(launched)act(s,'access:'+id+':0','launch:'+id)
 return s
}
async function sweep(browser,mobile){
 const lang=mobile?'zh':'en'
 const name=mobile?'zh-touch':'en-desktop'
 const viewport=mobile?{width:390,height:844}:{width:1366,height:820}
 const timezoneId=mobile?'Asia/Shanghai':'America/Los_Angeles'
 const results=[]
 const numbers=process.env.FILTER?.split(',').map(Number)
 async function test(n,scenario){
  if(numbers&&!numbers.includes(n))return
  const id='PF-'+String(n).padStart(2,'0')
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,locale:mobile?'zh-CN':'en-US',timezoneId,reducedMotion:'reduce'})
  const errors=[]
  await ctx.route(/^https?:/,route=>{errors.push('network '+route.request().url());return route.abort()})
  ctx.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})})
  const p=await ctx.newPage()
  p.setDefaultTimeout(3500)
  const press=(selector,page=p)=>mobile?page.locator(selector).tap():page.locator(selector).click()
  const read=(page=p)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const game=async(page=p)=>(await read(page)).game
  const load=async(s,prefs={})=>{
   const raw=typeof s==='string'?s:JSON.stringify({game:s,prefs:{lang,motion:false,sound:false,legacy:0,best:0,...prefs}})
   await p.evaluate(([k,v])=>localStorage.setItem(k,v),[slot,raw])
   await p.reload()
   return raw
  }
  const text=async(selector='dialog')=>p.locator(selector).innerText()
  const stat=async label=>p.locator('dialog dt').getByText(label,{exact:true}).count().then(async()=>p.locator('dialog dt').evaluateAll((nodes,label)=>nodes.find(n=>n.textContent===label)?.nextElementSibling?.textContent,label))
  const vis=sel=>p.locator(sel).isVisible()
  const tr=(x,y)=>mobile?y:x
  const check=async()=>{
   await p.goto(entry)
   const observed=await scenario({p,press,load,read,game,text,stat,vis,tr,ctx})
   assert.deepEqual(errors,[])
   return observed
  }
  try {
   const observed=await check()
   results.push({id,status:'pass',observed})
   console.log(name,id,'PASS',JSON.stringify(observed))
  }catch(e){
   results.push({id,status:'fail',reason:e.message.slice(0,750),errors})
   console.error(name,id,'FAIL',e.stack?.slice(0,800),errors)
  }finally{await ctx.close()}
 }
 await test(1, async({load,game,press,text})=>{
  const s=go('rescue',1,'hire','hire','hire','hire','diligence')
  assert.equal(s.cash,4)
  await load(s)
  const saved=await game()
  await press(next)
  assert.match(await text(),/−\$1\.2M/)
  await press(back)
  assert.deepEqual(await game(),saved)
  await press('.turn .clock')
  assert.match(await text('dialog .forecast'),/−\$1\.2M/)
  await press(action('next'))
  await press('dialog [data-open=board]')
  await press(action('grant'))
  await press(close)
  await press(next)
  const end=await game()
  assert.equal(end.cash,20.8)
  assert.equal(end.quarter,2)
  return {cancelPreservesState:true,risk:-1.2,afterGrant:end.cash}
 })
 await test(2,async({load,press,text,game})=>{
  const s=founder('hire','hire','hire','qa','capacity','capacity','diligence','license',...many(9))
  await load(s)
  await press(next)
  assert.match(await text(),/−\$1M/)
  await press(accept)
  const end=await game()
  assert.equal(end.status,'lost')
  assert.equal(end.cash,-1)
  assert.deepEqual(end.history.map(h=>h.overhead),Array(10).fill(5.2))
  const royalty=prepareDeal('license',2,true)
  await load(royalty)
  await press(next)
  const last=(await game()).history.at(-1)
  assert.equal(last.revenue,7.5)
  assert.equal(last.royalty,1.4)
  return {closes:end.history.length,overhead:5.2,final:end.cash,revenue:last.revenue,royalty:last.royalty}
 })
 await test(3,async({p,press,game,vis,text,load})=>{
  await load(founder())
  await p.evaluate(()=>{window.allow=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Temporarily full','QuotaExceededError')}})
  await press(next)
  assert.ok(await vis('#app [role=alert]'))
  assert.equal((await game()).quarter,1)
  assert.match(await text('.turn .clock'),/Q2/)
  await p.evaluate(()=>{Storage.prototype.setItem=window.allow})
  await press('#app .warning')
  await press('dialog [data-ui=retrySave]')
  assert.equal((await game()).quarter,2)
  assert.equal(await vis('#app [role=alert]'),false)
  await p.reload()
  assert.match(await text('.turn .clock'),/Q2/)
  await p.addInitScript(()=>{const original=Storage.prototype.getItem;let fail=true;Storage.prototype.getItem=function(k){if(k==='pf.v1'&&fail){fail=false;throw new DOMException('Try later','InvalidStateError')}return original.call(this,k)}})
  await p.reload()
  assert.ok(await vis('#app [role=alert]'))
  await press('#app .warning')
  await press('dialog [data-ui=retrySave]')
  assert.ok(await vis('dialog [data-ui=reload]'))
  assert.equal((await game()).quarter,2)
  return {firstFailureAlert:true,restoredQ:2,transientRead:'unseen progress preserved'}
 })
 await test(4,async({p,press,game,read,load,ctx})=>{
  await load(founder())
  const other=await ctx.newPage()
  other.setDefaultTimeout(3500)
  await other.goto(entry)
  await press(next)
  const saved=await read()
  await press('.utility [data-ui=lang]',other)
  assert.ok(await other.locator('#app [role=alert]').isVisible())
  assert.deepEqual(await read(),saved)
  await press(next,other)
  assert.deepEqual(await read(),saved)
  await p.reload()
  assert.equal((await game()).quarter,2)
  return {quarter:2,stalePrefsBlocked:true,staleMoveBlocked:true}
 })
 await test(5,async({load,p,press,vis,text})=>{
  const samples=[]
  for(const damage of [s=>delete s.books,s=>s.history.push(null),s=>s.exp=[],s=>s.leads[0].id=s.projects[0].id,s=>s.projects[0].job.left=0,s=>s.leads[0].rarity=10,s=>s.mode='unknown']){
   const s=founder('discover:0','deep:PF-101')
   damage(s);samples.push(s)
  }
  samples.push('{malformed')
  for(const sample of samples){
   const raw=await load(sample)
   assert.ok(await vis('#app [role=alert]'))
   await press(board)
   assert.doesNotMatch(await text(),/NaN|undefined/)
   await press(close)
   await press(next)
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),slot),raw)
  }
  return {preservedDamagedSlots:samples.length}
 })
 await test(6,async({load,press,game,vis})=>{
  const retries=[]
  for(const mode of ['rescue','cliff','daily','founder']){
   const seed=mode==='daily'?20261224:1
   const s=mode==='rescue'?turnaround():go(mode,seed)
   for(let i=0;i<260&&s.status==='playing';i++)act(s,'next')
   assert.equal(s.status,'lost')
   await load(s)
   const initial=await game()
   await press('dialog [data-retry=true]')
   await press(back)
   assert.equal((await game()).status,'lost')
   assert.ok(await vis('dialog [data-open=modes]'))
   await press('dialog [data-retry=true]')
   await press(accept)
   const end=await game()
   const fresh=go(mode,seed)
   for (const key of ['mode','cash','seed','rng','legacy','leads','projects'])assert.deepEqual(end[key],fresh[key],mode+' '+key)
   assert.equal(initial.mode,end.mode)
   retries.push([end.mode,end.cash])
  }
  return {sameOpening:retries}
 })
 await test(7,async({load,press,text,game})=>{
  const s=founder('hire','capacity','capacity','capacity','capacity','next')
  assert.equal(s.cash,58.8)
  await load(s)
  await press(board)
  assert.match(await text('dialog .totals'),/14Q/)
  act(s,...many(13))
  await load(s)
  await press(next)
  const end=await game()
  assert.equal(end.cash,0)
  assert.equal(end.status,'playing')
  return {cash:58.8,runway:14,after14:end.cash,status:end.status}
 })
 await test(8,async({load,press,text,game,stat,tr})=>{
  await load(prepareDeal())
  await press(project)
  const label=await text(action('access:PF-104:0'))
  assert.match(label,/8\s*(k|千).*14\s*(k|千)/)
  await press(action('access:PF-104:0'))
  await press(action('launch:PF-104'))
  await press(project)
  assert.match(await stat(tr('Demand','需求')),/^8\s*(k|千)$/)
  await press(close)
  await press(next)
  const s=await game()
  assert.equal(s.history.at(-1).revenue,12)
  assert.equal(s.requested,8)
  act(s,'next')
  await load(s)
  await press(project)
  assert.match(await stat(tr('Demand','需求')),/^14\s*(k|千)$/)
  return {launch:8,mature:14,sales:12}
 })
 await test(9,async({load,press,tr,stat,game})=>{
  const rows=[]
  for (const [deal,pct,fee] of [['license',18,6],['flex',22,13]]){
   const s=prepareDeal(deal)
   await load(s);await press(project)
   assert.equal(await stat(tr('Royalty','许可分成')),pct+'%')
   assert.equal(await stat(tr('Launch fee','上市费')),'$'+fee+'M')
   await press(action('access:PF-104:0'))
   await press(action('launch:PF-104'))
   await press(next)
   const last=(await game()).history.at(-1)
   assert.equal(last.royalty,pct===18?2.2:2.6)
   await press(project)
   assert.equal(await stat(tr('Royalty','许可分成')),pct+'%')
   assert.equal(await stat(tr('Launch fee','上市费')),undefined)
   rows.push({deal,fee,pct,royalty:last.royalty})
  }
  return rows
 })
 await test(10,async({load,press,game,tr,stat})=>{
  const s=go('cliff',1,'tech:8','next','tech:10','next','next','formula:PF-104','next')
  await load(s)
  await press(project)
  assert.match(await stat(tr('Next Q','下季')),/^8\s*(k|千)$/)
  assert.equal((await game()).rng,s.rng)
  await press(close);await press(next);await press(project)
  assert.match(await stat(tr('Demand','需求')),/^8\s*(k|千)$/)
  return {forecastQ6:8,actualQ6:8}
 })
 await test(11,async({load,press,game,text,p})=>{
  const s=go('daily',20261022,'next','next')
  assert.equal(s.boost,4)
  await load(s)
  await press('.news')
  assert.equal(await p.locator(action('event:1')).isDisabled(),true)
  assert.match(await text(action('event:1')),/\+0\s*(Q|季)/)
  await press(action('event:0'))
  const end=await game()
  assert.equal(end.cash,s.cash+5)
  assert.equal(end.boost,4)
  return {boost:4,refresh:'disabled',alternative:5}
 })
 await test(12,async({p,press,load,game})=>{
  const times=[]
  const rapid=async selector=>{
   const l=p.locator(selector)
   await l.scrollIntoViewIfNeeded()
   await p.evaluate(()=>{window.inputTrace=[];document.addEventListener('click',e=>window.inputTrace.push(e.timeStamp),true)})
   if(!mobile)await l.dblclick()
   else {
   const r=await l.boundingBox()
   for(let i=0;i<2;i++)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
   }
   const delta=await p.evaluate(()=>window.inputTrace[1]-window.inputTrace[0])
   assert.ok(Number.isFinite(delta),'Missing pointer event for '+selector)
   times.push(Math.round(delta))
  }
  await load(founder())
  await rapid(next)
  assert.equal((await game()).quarter,2)
  await p.waitForTimeout(270)
  await press(next)
  assert.equal((await game()).quarter,3)
  await load(founder())
  await press(board)
  await rapid(action('hire'))
  assert.equal((await game()).teams,3,'Hire pair interval in ms '+times[1])
  return {rapidAdvances:1,afterDeliberate:2,rapidHires:1,pairIntervalsMs:times}
 })
 await test(13,async({load,press,tr,stat,text,game})=>{
  const rows=[]
  for(const [kind,potential,delta,quarters] of [['formula',2,1,2],['expand',4,2,3]]){
   const s=go('cliff',1,'access:PF-104:2')
   await load(s);await press(project)
   const label=await text(action(kind+':PF-104'))
   assert.ok(label.includes(tr('potential demand','潜在需求')))
   assert.ok(label.includes(tr('4k → '+(4+delta)+'k','4 千 → '+(4+delta)+' 千')))
   await press(action(kind+':PF-104'))
   const acquired=await game()
   act(acquired,...many(quarters-1))
   await load(acquired)
   await press(next)
   await press(project)
   assert.equal(parseInt(await stat(tr('Demand','需求'))),4+delta)
   assert.equal((await game()).projects[0].age,10+quarters)
   rows.push({kind,potential,actualIncrease:delta})
  }
  return rows
 })
 await test(14,async({load,press,tr,stat,text,game})=>{
  const s=go('cliff',4,'discover:0')
  await load(s);await press('[data-open="p:PF-101"]')
  assert.equal(await stat(tr('Expertise','经验加成')),'+2%')
  assert.match(await text(action('study:PF-101')),/97%/)
  await press(action('study:PF-101'))
  const end=await game()
  assert.equal(end.projects.find(x=>x.id==='PF-101').job.odds,97)
  return {bonus:2,committedOdds:97}
 })
 await test(15,async({load,press,tr,stat,game})=>{
  const s=turnaround()
  await load(s);await press(next);await press(accept)
  assert.equal(await stat(tr('Last quarter','最后结算季度')),tr('Year 1 · Q1','第 1 年 · Q1'))
  assert.equal(await stat(tr('Quarters completed','已完成季度')),'1')
  assert.equal((await game()).history.length,1)
  return {label:'Y1 Q1',ledgerRows:1}
 })
 await test(16,async({load,press,tr,stat,read,text})=>{
  await load(founder());await press('.mode');await press('dialog [data-start=cliff]');await press(accept)
  assert.match(await text('.metric.score'),/220/)
  await press('.navitem.collection')
  assert.equal(await stat(tr('Best score','最高分')),'220')
  assert.equal((await read()).prefs.best,220)
  return {best:220,current:220}
 })
 await test(17,async({p,load,press,text,game})=>{
  await load(founder(),{legacy:3})
  await p.clock.setFixedTime(new Date('2026-12-24T23:59:59Z'))
  await press('.mode')
  assert.match(await text('dialog [data-start=daily]'),/2026-12-24 UTC/)
  await p.clock.setFixedTime(new Date('2026-12-25T00:00:01Z'))
  await press('dialog [data-start=daily]')
  assert.match(await text(),/2026-12-24 UTC/)
  await press(accept)
  const end=await game()
  assert.equal(end.seed,20261224)
  assert.equal(end.legacy,0)
  return {timezoneId,seed:end.seed,legacy:end.legacy}
 })
 await test(18,async({p,load,press})=>{
  await load(founder())
  const opener=p.locator(settings)
  for(const [k,how] of [['sound','Escape'],['motion','close'],['lang','Escape']]){
   await opener.press('Enter')
   await p.locator('dialog [data-ui='+k+']').press('Space')
   if(how==='close')await press(close);else await p.keyboard.press('Escape')
   assert.ok(await opener.evaluate(el=>el===document.activeElement),k)
  }
  return {openerRestored:['sound','motion','lang']}
 })
 await test(19,async({p,load,press,vis,text,game})=>{
  const s=founder('next','next')
  assert.equal(s.log.length,0)
  await load(s)
  await p.locator('#notice.appear').waitFor({state:'hidden',timeout:5000})
  assert.ok(await vis('.bulletin.offer'))
  assert.match(await text('.bulletin.offer'),/3\s*(Q|季)/)
  await press('.bulletin.offer')
  await press(action('event:0'))
  assert.equal((await game()).event,null)
  assert.equal(await vis('.bulletin.offer'),false)
  return {journalRows:0,visibleUntilClaim:true}
 })
 await test(20,async({load,press,stat,tr,game})=>{
  const s=go('cliff',3,...many(6))
  await load(s);await press(project)
  assert.equal(await stat(tr('Price / 1k','千份价格')),'$0.936M')
  assert.equal(parseInt(await stat(tr('Demand','需求'))),5)
  await press(close);await press(next)
  const last=(await game()).history.at(-1)
  assert.equal(last.revenue,4.7)
  return {rate:0.936,orders:5,sales:last.revenue}
 })
 return {name,viewport,lang,timezoneId,results}
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const profiles=await Promise.all([sweep(browser,false),sweep(browser,true)])
  const flat=profiles.flatMap(x=>x.results)
  const out={browser:browser.version(),target:path.basename(dir),mechanism:'Isolated local Chromium, resumed campaign fixtures, desktop click and mobile tap',passed:flat.filter(x=>x.status==='pass').length,total:flat.length,profiles}
  console.log('Passed',out.passed,'/',out.total)
  if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify(out,null,2)+'\n')
  if(out.passed!==out.total)process.exitCode=1
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
