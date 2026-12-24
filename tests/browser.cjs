'use strict'

/**
 * End-to-end playtests of the shipping game, served from disk.
 * Run with: node tests/browser.cjs
 * Requires Playwright + Chromium. Set CHROMIUM_PATH to use a system browser.
 * This script uses isolated profiles and rejects remote requests.
 */
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')
const F = require('../engine.js')
const {campaign} = require('./engine.cjs')
const entry = pathToFileURL(path.resolve(__dirname, '../index.html')).href
const executablePath = process.env.CHROMIUM_PATH
const errors = []
const exercised = new Set()
let clicks = 0
let checks = 0
const copy = obj => JSON.parse(JSON.stringify(obj))

async function test(title, run) {
  await run()
  assert.deepEqual(errors, [], 'Runtime or network failures')
  console.log('✓', title)
  checks++
}

async function profile(browser, width, height, mobile = false) {
  const context = await browser.newContext({
    viewport: {width,height}, hasTouch: mobile, isMobile: mobile,
    locale: 'en-US', reducedMotion: 'reduce'
  })
  await context.route(/^https?:/, route => {
    errors.push('Remote request: ' + route.request().url())
    return route.abort()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(2500)
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(request.url()))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(entry)
  assert.deepEqual(errors, [])
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('pf.v1')))
  const game = async () => (await save()).game
  const ui = key => '[data-ui="' + key + '"]'
  const nav = key => '[data-open="' + key + '"]'
  const act = key => '[data-act="' + key + '"]'
  const layer = () => page.locator('dialog[open]')
  async function scope() {
    return (await layer().count()) ? layer().last() : page
  }
  async function visible(css) {
    return (await scope()).locator(css + ':visible').first().isVisible()
  }
  let previousTouch
  async function click(css) {
    const target = (await scope()).locator(css + ':visible').first()
    if (mobile) {
      // A deliberate second purchase or turn falls outside the accidental double-tap window.
      // Rapid input is exercised separately in the release regression tests.
      if (previousTouch === css && css.startsWith('[data-act=')) await page.waitForTimeout(240)
      await target.tap()
      previousTouch = css
    }
    else await target.click()
    clicks++
    exercised.add(css.replace(/:[^"]+"/, ':*"'))
  }
  async function close() {
    if (await visible(ui('close'))) await click(ui('close'))
    else if (await layer().count()) await page.keyboard.press('Escape')
  }
  async function open(key) {
    if (!await visible(nav(key))) await close()
    if (!await visible(nav(key)) && await visible(nav('home'))) await click(nav('home'))
    await click(nav(key))
  }
  // Check all screen states, including panels that need scrolling on narrow phones.
  async function layout(where) {
    const problems = await page.evaluate(() => {
      const issues = []
      const root = document.querySelector('dialog[open]') || document.body
      const w = document.documentElement.clientWidth
      if (document.documentElement.scrollWidth > w+1) issues.push('document wider than ' + w)
      if (root.scrollWidth > root.clientWidth+1) issues.push('panel overflow')
      if (/\b(?:undefined|NaN)\b|\[object Object\]/.test(root.innerText)) issues.push('bad data binding')
      if (!document.documentElement.lang) issues.push('missing language')
      for (const b of root.querySelectorAll('button')) {
        const r = b.getBoundingClientRect()
        if (!r.width || !r.height || getComputedStyle(b).visibility === 'hidden') continue
        const name = b.getAttribute('aria-label') || b.getAttribute('aria-labelledby') ||
          b.innerText.trim() || b.title
        if (!name) issues.push('unnamed: ' + b.outerHTML.slice(0,90))
        if (Math.min(r.width,r.height) < 23.5) issues.push('target < 24px: ' + name)
      }
      if (!document.images.length && !root.querySelector('button')) issues.push('empty page')
      if ([...document.images].some(im => im.complete && !im.naturalWidth)) issues.push('missing image')
      return issues
    })
    assert.deepEqual(problems,[],where+' at '+width+'px: '+problems.join(', '))
  }
  async function persist() {
    const before = await game()
    await page.reload()
    assert.deepEqual(await game(), before, 'Reload changed local game')
  }
  // Seed a reproducible scenario or preterminal fixture, preserving UI settings.
  async function loadFixture(state) {
    await page.evaluate(s => {
      const data = JSON.parse(localStorage.getItem('pf.v1'))
      data.game = s
      localStorage.setItem('pf.v1', JSON.stringify(data))
    }, state)
    await page.reload()
    assert.deepEqual(await game(), copy(state))
  }
  async function start(mode) {
    const css = '[data-start="' + mode + '"]'
    if (!await visible(css)) await open('modes')
    await click(css)
    if (await visible(ui('confirm'))) await click(ui('confirm'))
    assert.equal((await game()).mode, mode, 'Wrong start mode')
    assert.equal((await game()).quarter, 1)
    await layout(mode)
    return game()
  }
  // Act through real controls, then compare the entire autosave with the same
  // action run by the engine independently. No DOM event injection.
  async function play(id) {
    const before = await game()
    const view = F.view(before, 'en')
    const p = view.projects.find(x => x.actions.some(a => a.id === id))
    const section = Object.keys(view.sections).find(k =>
      view.sections[k].some(c => c.actions?.some(a => a.id === id)))
    const dest = p ? 'p:' + p.id : section
    const css = act(id)
    if (!await visible(css)) await close()
    if (section === 'discovery' && await visible(nav('lead:lead' + id.split(':')[1]))) {
      await open('lead:lead' + id.split(':')[1])
    }
    if (!await visible(css) && dest) {
      if (p && !await visible(nav(dest))) await open('pipeline')
      await open(dest)
    }
    if (!await visible(css) && !dest) await open('home')
    assert.equal(F.act(before, id), true, 'Expected valid test move ' + id)
    await click(css)
    if (await visible(ui('confirm'))) await click(ui('confirm'))
    assert.deepEqual(await game(),copy(before),'UI and engine diverged on ' + id + ' at Q' + view.quarter)
    return before
  }
  return {page, save, game, ui, nav, act, click, close, open, layout, persist, loadFixture, start, play,
    visible, dispose: () => context.close()}
}

async function walk(browser,width,height,mobile) {
  const c = await profile(browser,width,height,mobile)
  const {page,open,click,close,ui,play,game,layout,persist} = c
  const locale = () => page.locator('html').getAttribute('lang')
  const initial = await game()
  assert.equal((await c.save()).prefs.motion,false, 'System motion preference ignored')
  assert.equal(initial.mode,'founder')
  assert.equal(initial.quarter,1)
  assert.equal(initial.projects.length,0)
  assert.equal(await locale(),'en')
  await layout('Campus')
  assert.ok(await page.locator('[aria-live="polite"]').count())
  if (!mobile) {
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.matches('button,a')), true)
    await open('help')
    assert.ok(await page.locator('dialog[open]').count())
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 0)
  }
  for(const lang of ['en','zh']) {
    for (const panel of ['discovery','pipeline','operations','tech','deals','board','events','collection','help','settings','modes']) {
      await open(panel)
      await layout(lang+' '+panel)
      await close()
    }
    await click(ui('lang'))
    const langNow = await locale()
    assert.equal(langNow.split('-')[0],lang === 'en' ? 'zh' : 'en')
    await persist()
    assert.equal(await locale(), langNow)
  }
  assert.deepEqual(await game(),initial,'Menus changed game')
  await open('settings')
  for (const key of ['sound','motion']) {
    const previous = await c.save()
    await click(ui(key))
    assert.notDeepEqual(await c.save(),previous,'Unchanged '+key)
    await click(ui(key))
    assert.deepEqual(await c.save(),previous)
  }
  await close()
  await open('guide')
  assert.ok(await c.visible(c.act(F.view(initial).next)), 'Guidance should expose an opening move')
  await close()
  await open('home')
  for (const id of ['discover:0','deep:PF-101','discover:1','study:PF-102','next','next']) {
    await play(id)
    if (id === 'study:PF-102') {
      await open('guide')
      assert.ok(await c.visible(c.act('next')), 'Quarter preview needs a time control')
    }
    await layout(id)
  }
  const result = await game()
  assert.equal(result.quarter,3)
  assert.equal(result.projects.length,2)
  await persist()
  await play('event:1')
  await persist()
  await c.dispose()
}

async function scenarios(browser) {
  const c = await profile(browser,390,844,true)
  const {game,play,start,persist,loadFixture} = c
  const today = await start('daily')
  await play('discover:2')
  await persist()
  assert.deepEqual(await start('daily'),today,'Daily replay changed initial scenario')
  await start('rescue')
  assert.equal((await game()).projects[0].stage,3)
  for (const action of ['hire','flex','bridge','grant']) await play(action)
  assert.equal((await game()).projects[1].milestone,13)
  await start('cliff')
  assert.equal((await game()).projects[0].stage,6)
  const id = (await game()).projects[0].id
  for (const action of ['priority:'+id,'access:'+id+':2','formula:'+id, 'next','next','event:0',
      'expand:'+id,'next','next','next','next']) await play(action)
  assert.equal((await game()).projects[0].stage,7)
  assert.ok((await game()).projects[0].formula)
  await start('founder')
  assert.equal((await game()).projects.length,0)
  for (const branch of [[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13]]) {
    if (branch[0] !== 0) await start('founder')
    for (const i of branch) {
      let current = await play('tech:'+i)
      while (current.upgrade) current = await play('next')
      assert.ok(current.tech[i])
    }
  }
  await start('founder')
  for (const id of ['discover:0','archive:PF-101']) await play(id)
  assert.equal((await game()).projects.length,0)
  await play('partner')
  await play('license')
  assert.equal((await game()).projects[0].stage,2)
  await start('founder')
  await play('diligence')
  await play('acquire')
  assert.equal((await game()).mergers,1)
  const insolvent = F.newGame()
  while (insolvent.cash >= 2) assert.ok(F.act(insolvent,'next'))
  assert.equal(insolvent.status,'playing')
  await loadFixture(insolvent)
  await play('next')
  assert.equal((await game()).status,'lost')
  await persist()
  await start('founder')
  assert.equal((await game()).status,'playing')
  await c.dispose()
}

async function victory(browser) {
  const c = await profile(browser,1440,900)
  let run
  for(let seed=1; seed<=20; seed++) {
    run = campaign('founder', seed)
    if(run.s.status === 'won') break
  }
  assert.equal(run.s.status,'won','No winning seed found')
  await c.loadFixture(F.newGame('founder',run.s.seed))
  const stages = new Set()
  for (const [i,id] of run.moves.entries()) {
    const s = await c.play(id)
    for(const p of s.projects) stages.add(p.stage)
    if(i%10===7) await c.layout('Campaign after '+id)
    if(i===20) await c.persist()
  }
  assert.equal(stages.size,8,'Campaign did not see every stage')
  assert.deepEqual(await c.game(),copy(run.s))
  await c.layout('Win')
  await c.persist()
  console.log('  Seed', run.s.seed, 'won in', run.moves.length, 'moves after',run.s.quarter-1,'completed quarters')
  const nextEra = await c.start('founder')
  assert.equal(nextEra.legacy,1)
  assert.equal(nextEra.cash,125)
  await c.open('settings')
  await c.click(c.ui('reset'))
  await c.click(c.ui('back'))
  assert.deepEqual(await c.game(),nextEra)
  await c.open('settings')
  await c.click(c.ui('reset'))
  await c.click(c.ui('confirm'))
  assert.equal((await c.game()).legacy,0)
  assert.equal((await c.game()).cash,120)
  assert.equal((await c.save()).prefs.best,0)
  await c.dispose()
}

async function corruption(browser) {
  const c = await profile(browser,390,844,true)
  const badShape = await c.save()
  badShape.game.leads[0].rarity = 4
  for (const bad of [JSON.stringify(badShape),'{invalid save']) {
    await c.page.evaluate(input => localStorage.setItem('pf.v1',input),bad)
    await c.page.reload()
    assert.ok(await c.page.locator('.warning').isVisible())
    assert.equal(await c.page.evaluate(() => localStorage.getItem('pf.v1')),bad)
  }
  await c.open('settings')
  await c.click(c.ui('reset'))
  await c.click(c.ui('confirm'))
  await c.play('discover:1')
  await c.persist()
  // Simulate a private session with no storage access, then play in memory.
  await c.page.addInitScript(() => {
    Object.defineProperty(window,'localStorage',{ get(){ throw new DOMException('Unavailable','SecurityError') } })
  })
  await c.page.reload()
  assert.ok(await c.page.locator('.warning').isVisible())
  await c.open('guide')
  await c.click(c.act('discover:0'))
  await c.click(c.act('study:PF-101'))
  await c.close()
  await c.click(c.act('next'))
  assert.ok((await c.page.locator('.clock').innerText()).includes('Q2'))
  await c.dispose()
}

async function main() {
  const browser = await chromium.launch({executablePath,headless:true})
  console.log('Chromium',browser.version())
  try {
    await test('Desktop controls, keyboard, bilingual panels, autosave and concurrent research',
      () => walk(browser,1440,900,false))
    await test('Portrait touch navigation and bilingual panels',() => walk(browser,390,844,true))
    await test('Narrow portrait and bilingual panels',() => walk(browser,320,568,true))
    await test('Daily replay, scenario switching, upgrades, archiving, licensing, M&A, insolvency and restart',
      () => scenarios(browser))
    await test('Full victory, autosave reconciliation, legacy and deliberate reset',() => victory(browser))
    await test('Corrupt JSON recovery and in-memory play with blocked storage',() => corruption(browser))
    console.log(checks, 'suites passed,', clicks, 'clicks or taps,', exercised.size, 'distinct control patterns')
  } finally {
    await browser.close()
  }
}
main().catch(err => { console.error(err); process.exitCode=1 })
