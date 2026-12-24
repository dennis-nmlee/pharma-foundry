'use strict'
// Smoke test the public entry point. No injected campaign or test-mode flags.
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')
const F = require('../engine.js')
const S = require('../story.js')
const entry = pathToFileURL(require.resolve('../index.html')).href

async function profile(browser, touch) {
  const lang=touch?'zh':'en', l=Number(touch)
  const viewport=touch?{width:390,height:844}:{width:1366,height:820}
  const ctx=await browser.newContext({viewport,locale:touch?'zh-CN':'en-US',isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
  const errors=[]
  try {
    await ctx.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
    const page=await ctx.newPage()
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const el=selector=>page.locator(selector)
    const hit=selector=>touch?el(selector).tap():el(selector).click()
    const leave=()=>hit('dialog [data-ui=close]')
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pf.v1')))
    const check=async label=>{
      const invalid=await page.evaluate(()=>{
        const root=document.querySelector('#prologue:not([hidden]),dialog[open]')||document.querySelector('#app')
        const bad=[root,...root.querySelectorAll('button,.sheet-head,.sheet-body,.file-cover,.dispatch,.folio-grid,.folio-steps,.film-choices,.narrative')].filter(
          e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2
        ).map(e=>[e.className||e.localName,e.clientWidth,e.scrollWidth])
        if(document.documentElement.scrollWidth>innerWidth+1)bad.push('document')
        if(/undefined|NaN|\[object Object\]|\uFFFD/.test(root.innerText))bad.push('invalid text')
        return bad
      })
      assert.deepEqual(invalid,[],lang+' '+label)
    }
    await page.goto(entry)
    await el('[data-film=story]').waitFor()
    assert.equal(await el('#app[inert]').count(),1)
    const expected=(await saved()).game
    assert.equal(expected.quarter,1)
    assert.equal(expected.minutes,undefined)
    const labels=[['The Missing Week','消失的一周'],['The call','那通电话'],['The blank row','空白的那一行']]
    const frame=async (n,i=l)=>{
      assert.equal(await el('#film-title').innerText(),labels[n][i])
      assert.equal(await el('[aria-current=step]').getAttribute('data-scene'),String(n))
      await el('.take.playing').evaluate(img=>img.decode())
      await check('frame '+n)
    }
    await frame(0)
    assert.equal(await el('#prologue.auto').count(),touch?0:1)
    if(!touch)await hit('[data-film=pause]')
    await hit('[data-film=language]')
    await frame(0,1-l)
    await hit('[data-film=language]')
    await frame(0)
    assert.equal((await saved()).prefs.lang,lang)
    assert.deepEqual((await saved()).game,expected)
    for(const n of [1,2]){
      if(touch)await hit('[data-scene="'+n+'"]')
      else await page.keyboard.press('ArrowRight')
      await frame(n)
      await hit('[data-film=language]')
      await frame(n,1-l)
      await hit('[data-film=language]')
      await frame(n)
    }
    await hit('[data-film=pause]')
    await frame(0)
    await hit('[data-film=story]')
    assert.equal(await el('#app[inert]').count(),0)
    const board=async()=>{
      const {id,n}=S.view(expected)
      await el('dialog[open].story').waitFor()
      await check('story '+n)
      assert.equal(await el('dialog [data-vote]').count(),2)
      assert.equal(await el('dialog .dispatch h3').innerText(),S.cases[id].title[l])
      assert.equal(await el('.panorama').getAttribute('data-art'),'beats-'+n)
      assert.equal(await el('.agenda-shot').getAttribute('data-art'),'agenda-'+id)
    }
    await board()
    const {id}=S.view(expected)
    const c=S.cases[id].options.findIndex(o=>o[3]===0)
    await hit('[data-vote="'+id+'-'+c+'"]')
    assert.ok(F.vote(expected,id,c))
    assert.deepEqual((await saved()).game,expected)
    await check('signed vote')
    assert.equal(await el('.panorama').getAttribute('data-art'),'outcome-'+(2*id+c))
    await hit('[data-ui=closeStory]')
    await hit('.turn [data-act=next]')
    assert.ok(F.act(expected,'next'))
    assert.equal(await el('dialog[open]').count(),0)
    // Separate intended turns by more than the double-click interval.
    await page.waitForTimeout(560)
    await hit('.turn [data-act=next]')
    assert.ok(F.act(expected,'next'))
    assert.equal(expected.quarter,3)
    assert.equal(await el('dialog[open]').count(),0)
    await hit('.lead.area0')
    await hit('dialog [data-act="discover:0"]')
    assert.ok(F.act(expected,'discover:0'))
    await board()
    await leave()
    const stable=await saved()
    assert.deepEqual(stable.game,expected)
    console.log(lang,'opening, language, three scenes, first vote and automatic discovery vote passed')

    await hit('.turn .clock')
    await hit('dialog [data-open=outlook]')
    await check('compare')
    const moves=el('dialog .alternative')
    assert.equal(await moves.count(),3)
    for(const row of await moves.all()){
      const amount=await row.locator('b').evaluate(b=>b.firstChild.textContent)
      const panel=await row.getAttribute('data-open')
      if(panel.startsWith('lead:')){
        const lead=F.view(expected,lang).sections.discovery.find(x=>x.id===panel.slice(5))
        const copy=structuredClone(expected)
        assert.ok(F.act(copy,lead.actions[0].id))
        assert.equal(amount,'$'+F.projectClose(copy)+'M')
      }
    }
    const target=await moves.first().getAttribute('data-open')
    await hit('dialog .alternative >> nth=0')
    if(target.startsWith('lead:'))assert.ok(await el('dialog [data-card="'+target.slice(5)+'"]').isVisible())
    else assert.ok(await el('dialog [data-act]').count())
    assert.deepEqual(await saved(),stable)
    await leave()
    await hit('.utility [data-open=settings]')
    await hit('[data-ui=premiere]')
    await frame(0)
    assert.equal(await el('[data-film=story]').innerText(),touch?'继续剧情':'Continue story')
    await hit('[data-film=campus]')
    assert.deepEqual(await saved(),stable)
    await hit('.navitem.collection')
    await hit('dialog [data-open=gallery]')
    const sources=new Set()
    for(const [group,size] of Object.entries({wide:6,beats:12,agenda:36,outcome:72,campus:80,end:12})){
      await hit('dialog [data-group='+group+']')
      for(let offset=0;offset<size;offset+=12){
        await check(group+' page '+offset)
        const tiles=await el('.folio-grid .picture').evaluateAll(items=>items.map(e=>{
          const image=e.querySelector('image,img')
          return [e.dataset.art,image.getAttribute('href')||image.getAttribute('src'),e.querySelector('svg')?.getAttribute('viewBox')||'',e.clientWidth,e.clientHeight]
        }))
        assert.equal(tiles.length,Math.min(12,size-offset))
        for(const [idx,[key,file,crop,w,h]] of tiles.entries()){
          assert.equal(key,group+'-'+(offset+idx))
          assert.ok(w>0&&h>0&&file)
          sources.add(file+' '+crop)
        }
        if(offset+12<size)await hit('[data-ui=nextPage]')
      }
      if(size>12){
        assert.ok(await el('[data-ui=nextPage]').isDisabled())
        await hit('[data-ui=prevPage]')
        await hit('[data-ui=nextPage]')
      }
      await hit('[data-image="'+(size-1)+'"]')
      await check('zoom '+group)
      assert.equal(await el('.zoom').getAttribute('data-art'),group+'-'+(size-1))
      await hit('[data-ui=nextArt]')
      assert.equal(await el('.zoom').getAttribute('data-art'),group+'-0')
      await hit('[data-ui=previousArt]')
      await hit('[data-ui=artBack]')
      assert.ok(await el('[data-image="'+(size-1)+'"]').isVisible())
    }
    assert.equal(sources.size,218)
    await leave()
    assert.deepEqual(await saved(),stable)
    await page.reload()
    await hit('[data-film=story]')
    await board()
    assert.deepEqual(await saved(),stable)
    assert.deepEqual(errors,[])
    console.log(lang,'move preview, replay,',sources.size,'unique gallery rectangles, zoom, pagination and Q3 save recovery passed')
  } finally {await ctx.close()}
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {
    for(const touch of [false,true])await profile(browser,touch)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
