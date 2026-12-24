'use strict'

// Run with node tests/release.cjs. Tests use disposable file-based contexts.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const F = require('../engine.js')
const entry = pathToFileURL(require.resolve('../index.html')).href+'?campus=1'
const slot = 'pf.v1'
const errors = []
const game = async p => p.evaluate(key => JSON.parse(localStorage.getItem(key)).game, slot)
const lastClick = new WeakMap()
const click = async (p,selector) => {
  if(lastClick.get(p)===selector&&selector.includes('data-act')) await p.waitForTimeout(selector.includes('next')?280:390)
  lastClick.set(p,selector)
  await p.locator(selector).click()
}
const next = '.turn [data-act="next"]'
const close = 'dialog [data-ui="close"]'
const accept = 'dialog [data-ui="confirm"]'
const back = 'dialog [data-ui="back"]'
async function load(p, state, lang='en') {
  await p.evaluate(({key,state,lang}) => {
    localStorage.setItem(key,JSON.stringify({game:state,prefs:{lang,sound:false,motion:false,legacy:0,best:0}}))
  },{key:slot,state,lang})
  await p.reload()
}
function run(mode, ...moves) {
  const s = F.newGame(mode,1)
  for(const id of moves)assert.ok(F.act(s,id),id)
  return s
}

async function main(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  let count=0
  async function check(name,test,mobile=false) {
    const ctx = await browser.newContext({locale:'en-US', reducedMotion:'reduce',
      viewport:mobile?{width:390,height:844}:{width:1366,height:840},isMobile:mobile,hasTouch:mobile})
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(String(e))))
    const p = await ctx.newPage()
    p.setDefaultTimeout(4000)
    await p.goto(entry)
    try{
      await test(p)
      assert.deepEqual(errors,[])
      console.log('✓',name)
      count++
    }finally{await ctx.close()}
  }
  try{
    await check('Cash warning, cancellation, board funding and exact zero', async p=>{
      const s=run('rescue','hire','hire','hire','hire','diligence')
      for(const lang of ['en','zh']){
        await load(p,s,lang)
        await click(p,next)
        assert.match(await p.locator('dialog').innerText(),/−\$1\.2M/)
        assert.deepEqual(await game(p),s)
        await click(p,back)
        assert.deepEqual(await game(p),s)
        await click(p,'.clock')
        assert.match(await p.locator('dialog .forecast.risk').innerText(),/−\$1\.2M/)
        await click(p,'dialog [data-act=next]')
        await click(p,'dialog [data-open=board]')
        await click(p,'dialog [data-act=grant]')
        await click(p,close)
        await click(p,next)
        assert.equal((await game(p)).cash,20.8)
      }
      const exact=run('founder')
      exact.cash=2
      await load(p,exact)
      await click(p,next)
      assert.equal((await game(p)).cash,0)
      assert.equal((await game(p)).status,'playing')
      const busy=run('founder','discover:0','deep:PF-101')
      busy.cash=1.9
      await load(p,busy)
      await click(p,'.project')
      await click(p,'dialog [data-act=next]')
      assert.match(await p.locator('dialog').innerText(),/−\$0\.1M/)
      await click(p,back)
      assert.deepEqual(await game(p),busy)
      assert.match(await p.locator('#dialog-title').innerText(),/PF-101/)
      const lastChance=run('founder','next','next')
      Object.assign(lastChance,{cash:1,bridge:true,grant:true})
      await load(p,lastChance)
      await click(p,next)
      assert.equal(await p.locator('dialog [data-open=board]').count(),0)
      await click(p,'dialog [data-open=events]')
      await click(p,'dialog [data-act="event:0"]')
      await click(p,next)
      assert.equal((await game(p)).cash,4)
      assert.equal((await game(p)).status,'playing')
    })
    await check('A failed save is announced on the first move and can be retried',async p=>{
      await p.evaluate(()=>{
        window.restoreStorage=Storage.prototype.setItem
        Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}
      })
      await click(p,'.navitem.board')
      await click(p,'dialog [data-act=hire]')
      assert.ok(await p.locator('dialog [role=alert]').isVisible())
      assert.equal((await game(p)).teams,2)
      await click(p,close)
      await click(p,'.warning')
      await p.evaluate(()=>{Storage.prototype.setItem=window.restoreStorage})
      await click(p,'[data-ui=retrySave]')
      assert.equal((await game(p)).teams,3)
      assert.equal(await p.locator('.warning,.save-alert').count(),0)
      await p.reload()
      assert.equal((await game(p)).teams,3)
    })
    await check('An older tab cannot overwrite the latest slot and can load it',async p=>{
      const other=await p.context().newPage()
      await other.goto(entry)
      await click(p,next)
      const newer=await game(p)
      await click(other,'.utility [data-ui=lang]')
      assert.deepEqual(await game(p),newer)
      await click(other,next)
      assert.ok(await other.locator('dialog [data-ui=reload]').isVisible())
      await click(other,'dialog [data-ui=reload]')
      await Promise.all([other.waitForEvent('load'),click(other,accept)])
      assert.deepEqual(await game(other),newer)
      assert.equal(await other.locator('.warning').count(),0)
    })
    await check('A loss retries the same mode and seed and identifies the last closed quarter',async p=>{
      for(const mode of ['founder','rescue','cliff','daily']){
        const original=F.newGame(mode,mode==='daily'?20261224:1)
        const lost=structuredClone(original)
        while(lost.status==='playing'&&lost.quarter<240)assert.ok(F.act(lost,'next'))
        assert.equal(lost.status,'lost')
        await load(p,lost)
        const q=lost.quarter-1
        assert.ok((await p.locator('dialog').innerText()).includes('Year '+Math.ceil(q/4)+' · Q'+((q-1)%4+1)))
        await click(p,'dialog [data-retry]')
        await click(p,back)
        assert.deepEqual(await game(p),lost)
        await click(p,'dialog [data-retry]')
        await click(p,accept)
        assert.deepEqual(await game(p),original)
      }
    })
    await check('Daily date stays fixed across UTC midnight and inherited points count immediately',async p=>{
      await p.clock.setFixedTime(new Date('2026-12-24T23:59:59Z'))
      await click(p,'.mode')
      await p.clock.setFixedTime(new Date('2026-12-25T00:00:01Z'))
      await click(p,'[data-start=daily]')
      assert.match(await p.locator('dialog').innerText(),/2026-12-24 UTC/)
      await click(p,accept)
      assert.equal((await game(p)).seed,20261224)
      await click(p,'.mode')
      await click(p,'[data-start=cliff]')
      await click(p,accept)
      await click(p,'.navitem.collection')
      assert.equal(await p.locator('dialog dl dd').first().textContent(),'220')
    })
    await check('Double-clicks advance or hire once. Keyboard focus returns after changing a setting',async p=>{
      const r=await p.locator(next).boundingBox()
      for(let i=0;i<3;i++) await p.mouse.click(r.x+r.width/2,r.y+r.height/2)
      assert.equal((await game(p)).quarter,2)
      await p.waitForTimeout(260)
      await p.locator(next).dblclick()
      assert.equal((await game(p)).quarter,3)
      await click(p,'.navitem.board')
      await p.locator('[data-act=hire]').dblclick()
      assert.equal((await game(p)).teams,3)
      await click(p,close)
      for(const key of ['sound','lang','motion']){
        const opener=p.locator('.utility [data-open=settings]')
        await opener.press('Enter')
        await p.locator('dialog [data-ui='+key+']').press('Space')
        await p.keyboard.press('Escape')
        assert.ok(await opener.evaluate(el=>document.activeElement===el),key)
      }
    })
    await check('Rapid and deliberate taps, first offer, narrow cash preview',async p=>{
      const r=await p.locator(next).boundingBox()
      const tap=()=>p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
      await tap()
      await tap()
      assert.equal((await game(p)).quarter,2)
      await p.waitForTimeout(260)
      await tap()
      assert.equal((await game(p)).quarter,3)
      assert.ok(await p.locator('.bulletin.offer').isVisible())
      await click(p,'.clock')
      assert.ok(await p.locator('dialog .forecast').isVisible())
      await click(p,'dialog [data-open=events]')
      await click(p,'[data-act="event:0"]')
      assert.equal((await game(p)).event,null)
      assert.equal(await p.locator('.bulletin.offer').count(),0)
    },true)
    console.log(count,'release suites passed')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
