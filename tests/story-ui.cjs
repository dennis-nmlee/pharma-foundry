'use strict'

// Browser proof of all votes, charter routes and outcomes on disposable local saves.
// Run from the project root with node tests/story-ui.cjs after installing Playwright.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const F = require('../engine.js')
const S = require('../story.js')
const entry = pathToFileURL(require.resolve('../index.html')).href+'?campus=1'
const clone = structuredClone
const advance = (s,id) => assert.ok(F.act(s,id), id)

// Build each fixture with public engine actions only. No injected balances,
// forced approvals, vote counts, victory flags or manually edited save fields.
function fixtures() {
  const cards = new Map(), end = new Map(), ballot = new Map()
  function finish(initial, guided) {
    const s = clone(initial)
    for (let j=0;j<320;j++) {
      const id = guided ? F.view(s).next : 'next'
      const before = id==='next' && clone(s)
      advance(s,id)
      if (s.status!=='playing') {
        assert.ok(before)
        const e=S.ending(s)
        if (!end.has(e)) end.set(e,{before,after:s})
        return
      }
    }
    throw Error('Campaign exceeded fixture limit')
  }
  finish(F.newGame('founder',1),false)
  finish(F.newGame('cliff',1),false)
  finish(F.newGame('founder',1),true)
  // Leave the agenda open while building the company, then catch up before
  // closing the era. Different seeds and an early vote mask cover all files.
  for (let seed=1;seed<=12;seed++) {
    const base=F.newGame('founder',seed)
    for (let j=0; j<320&&base.status==='playing'&&(base.launches<3||Math.max(...base.projects.map(p=>p.age))<15); j++) advance(base,F.view(base).next)
    if (base.launches<3||base.status!=='playing'||base.cash<40) continue
    for (let mask=0;mask<64;mask++) {
      const s=clone(base)
      for(let j=0;j<12;j++){
        const x=S.view(s)
        assert.ok(x.ready && S.valid(s))
        if(!cards.has(x.id))cards.set(x.id,clone(s))
        assert.ok(F.vote(s,x.id,(mask>>j)&1))
      }
      assert.ok(S.view(s).ballot)
      for(let choice=0;choice<3;choice++){
        if(!ballot.has(choice))ballot.set(choice,clone(s))
        if(end.has(3+2*choice)&&end.has(4+2*choice))continue
        const run=clone(s)
        assert.ok(F.sign(run,choice))
        finish(run,true)
      }
      if(cards.size===36&&end.size===9)return {cards,end,ballot}
    }
  }
  throw Error('Not all 36 cases and 9 endings reached')
}

async function check(browser,fixtures,touch) {
  const lang=touch?'zh':'en', i=Number(touch)
  const ctx=await browser.newContext({
    viewport:touch?{width:390,height:844}:{width:1440,height:900},
    hasTouch:touch,isMobile:touch,reducedMotion:'reduce',locale:touch?'zh-CN':'en-US'
  })
  const issues=[]
  try {
    await ctx.route(/^https?:/,route=>{issues.push(route.request().url());return route.abort()})
    let page
    // Release decoded campus textures between independent batches of
    // fixtures. All save/resume assertions stay within their original tab.
    const freshTab=async()=>{
      if(page)await page.close()
      page=await ctx.newPage()
      page.setDefaultTimeout(5500)
      page.on('pageerror',e=>issues.push(e.message))
      page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
      await page.goto(entry)
    }
    let interactions=0, screens=0
    const click=async selector=>{
      const el=page.locator(selector)
      if(touch) await el.tap()
      else await el.click()
      interactions++
    }
    const saved=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pf.v1')).game)
    const load=async game=>{
      await page.evaluate(data=>localStorage.setItem('pf.v1',JSON.stringify(data)),
         {game,prefs:{lang,sound:false,motion:false,best:0,legacy:0}})
      await page.reload()
      assert.deepEqual(await saved(),game)
    }
    const inspect=async (label,...required)=>{
      const result=await page.evaluate(()=>{
        const d=document.querySelector('dialog[open]')
        const controls=d.querySelectorAll('.choice,.file-cover p,.file-cover h3,.dispatch,.vote-note,.mandate-counts,.verdict,.minute[open],.sheet-head,.sheet-body')
        const over=[...controls].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2)
          .map(el=>[el.className,el.clientWidth,el.scrollWidth])
        const {left,right}=d.getBoundingClientRect()
        if(left<-.5||right>innerWidth+.5||document.documentElement.scrollWidth>innerWidth+1)over.push(['window',left,right,innerWidth])
        return {over,text:d.innerText.replace(/\s+/g,' ')}
      })
      screens++
      assert.doesNotMatch(result.text,/undefined|NaN|\[object Object\]|\uFFFD/,label)
      assert.deepEqual(result.over,[],label+' overflow')
      for(const needle of required)assert.ok(result.text.includes(needle.replace(/\s+/g,' ')),label+' missing '+needle)
    }
    let tested=0
    for(const [id,before] of fixtures.cards){
      if(tested%6===0)await freshTab()
      const card=S.cases[id]
      for(const c of [0,1]){
        const label=lang+' file '+(id+1)+' choice '+c
        await load(before)
        await click('.case-tab')
        assert.equal(await page.locator('dialog [data-vote]').count(),2)
        await inspect(label,card.title[i],card.scene[i],S.scene(before,before.minutes?.votes.length||0)[i],
          ...card.options.map(o=>o[i]))
        const sel='dialog [data-vote="'+id+'-'+c+'"]'
        assert.equal(await page.locator(sel).getAttribute('data-fee'),String(card.options[c][3]))
        await click(sel)
        const expected=clone(before)
        assert.ok(F.vote(expected,id,c))
        assert.deepEqual(await saved(),expected,label)
        await inspect(label+' receipt',card.options[c][i],card.aftermath[c][i])
        if(c===0){
          await click('dialog .minute summary >> nth=0')
          await inspect(label+' minutes',card.title[i],card.scene[i],card.aftermath[c][i])
        }
        if(id===0&&c===0){
          await click('dialog .file-guide summary')
          await inspect(label+' guide',S.names[0][i])
          await click('dialog [data-open=story]')
          const next=S.view(expected).id
          await inspect(label+' follow-on',S.cases[next].title[i])
          await page.reload()
          assert.deepEqual(await saved(),expected)
          await click('.case-tab')
          await inspect(label+' resume',S.cases[next].title[i])
        }
      }
      if(++tested%12===0)console.log(lang,tested,'files, both votes and receipts checked')
    }
    await freshTab()
    for(const [n,s] of fixtures.ballot){
      await load(s)
      await click('.case-tab')
      assert.equal(await page.locator('dialog [data-charter]').count(),3)
      await inspect(lang+' ballot',...S.mandates.map(m=>m[0][i]))
      const sel='dialog [data-charter="'+n+'"]'
      await click(sel)
      await inspect(lang+' confirm',S.mandates[n][0][i])
      await click('dialog [data-ui=back]')
      assert.deepEqual(await saved(),s)
      await click(sel)
      await click('dialog [data-ui=confirm]')
      const expected=clone(s)
      assert.ok(F.sign(expected,n))
      assert.deepEqual(await saved(),expected)
      await inspect(lang+' signed',S.mandates[n][0][i])
      await page.reload()
      await click('.case-tab')
      assert.equal(await page.locator('dialog [data-charter]').count(),0)
      assert.deepEqual(await saved(),expected)
    }
    console.log(lang,'three charter cancellations, signatures and reloads checked')
    await freshTab()
    for(const [e,{before,after}] of fixtures.end){
      await load(before)
      await click('.turn [data-act=next]')
      if(after.status==='lost')await click('dialog [data-ui=confirm]')
      assert.deepEqual(await saved(),after)
      for(let attempt=0;attempt<2;attempt++){
        if(attempt)await page.reload()
        assert.ok(await page.locator('dialog [data-ending="'+e+'"]').isVisible(),lang+' ending '+e)
        await inspect(lang+' ending '+e,...S.endings[e].map(copy=>copy[i]))
      }
      await click('dialog [data-ui=close]')
      await click('.case-tab')
      await inspect(lang+' archive '+e,S.endings[e][0][i])
      assert.equal(await page.locator('dialog [data-vote],dialog [data-charter]').count(),0)
    }
    // Once the player engages with the story, a winning move must offer a
    // way back to the unfinished file before closing with no follow-up commitment.
    const unsig=clone(fixtures.end.get(2).before)
    const id=S.view(unsig).id, free=S.cases[id].options.findIndex(o=>o[3]===0)
    assert.ok(F.vote(unsig,id,free))
    await load(unsig)
    await click('.turn [data-act=next]')
    const warning=touch?'不签署，结束本时代':'Finish without signing'
    await inspect(lang+' unsigned warning',warning)
    assert.deepEqual(await saved(),unsig)
    await click('dialog [data-open=story]')
    await inspect(lang+' return to file',S.cases[S.view(unsig).id].title[i])
    await click('dialog [data-ui=close]')
    assert.deepEqual(await saved(),unsig)
    await click('.turn [data-act=next]')
    await inspect(lang+' repeat warning',warning)
    await click('dialog [data-ui=confirm]')
    advance(unsig,'next')
    assert.deepEqual(await saved(),unsig)
    assert.ok(await page.locator('dialog [data-ending="2"]').isVisible())
    await inspect(lang+' unsigned ending',S.endings[2][0][i])
    console.log(lang,'unsigned charter guard and explicit acceptance checked')
    assert.deepEqual(issues,[])
    console.log(lang,'9 endings and reloads verified,',interactions,'interactions,',screens,'dialog inspections')
  }finally{await ctx.close()}
}

async function main(){
  const data=fixtures()
  console.log('Legal fixtures',data.cards.size,'cases,',data.ballot.size,'charters,',data.end.size,'endings')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{
    const results=await Promise.allSettled([check(browser,data,false), check(browser,data,true)])
    for(const r of results)if(r.status==='rejected')console.error(r.reason)
    assert.ok(results.every(r=>r.status==='fulfilled'))
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
