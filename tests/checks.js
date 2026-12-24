'use strict'
// The caller supplies game documents and disposable in-memory saves. This suite never opens browser storage.
async function checkRelease({F, PFStorage, page, load, saved, fault, overwrite, tick, result}) {
  const frame = page.defaultView
  const doc = () => frame.document
  const find = sel => doc().querySelector(sel)
  const check = (ok, reason) => { if (!ok) throw Error(reason) }
  const same = (a,b) => JSON.stringify(a)===JSON.stringify(b)
  const text = sel => find(sel)?.innerText || ''
  const stat = key => Array.from(doc().querySelectorAll('dialog dt')).find(dt=>dt.textContent===key)?.nextElementSibling?.textContent
  const visible = sel => !!find(sel)?.getClientRects().length
  function click(sel) {
    const button = find(sel)
    check(button && !button.disabled && visible(sel),'Missing or disabled control '+sel)
    button.focus({preventScroll:true})
    button.click()
  }
  const next = '.turn [data-act="next"]'
  const project = '.cards .project'
  const close = 'dialog [data-ui=close]'
  const back = 'dialog [data-ui=back]'
  const accept = 'dialog [data-ui=confirm]'
  const board = '.navitem.board'
  const action = id => 'dialog [data-act="'+id+'"]'
  const game = () => saved().game
  const play = (s,...moves) => {
    for (const id of moves) check(F.act(s,id),'Unavailable move '+id+' at Q'+s.quarter)
    return s
  }
  const steps = n => Array(n).fill('next')
  const start = (mode,seed,...moves) => play(F.newGame(mode,seed),...moves)
  const founder = (...moves) => start('founder',1,...moves)
  const empty = () => start('rescue',1,'capacity','capacity','hire','hire')
  function licensed(kind='license',seed=1) {
    const s = start('founder',seed,kind)
    for(let i=0;i<80 && s.projects[0].stage<5;i++) play(s,F.view(s).next)
    check(s.projects[0].stage===5,'Approval not reached')
    return play(s,'train:PF-104','route:PF-104','stock:PF-104','next')
  }
  async function run(n, test) {
    const id = n>20?'ST-0'+(n-20):'PF-'+String(n).padStart(2,'0')
    let ok=false, note
    try { note=await test(); ok=true }
    catch(error) { note=error.message||String(error) }
    finally { fault(false) }
    result(id,ok,note)
  }
  await run(1,async()=>{
    await load(start('rescue',1,'hire','hire','hire','hire','diligence'))
    const before=saved()
    click(next)
    check(text('dialog').includes('−$1.2M'),'No projected loss')
    click(back)
    check(same(before,saved()),'Cancellation changed the campaign')
    click('.turn .clock')
    check(text('dialog .forecast').includes('−$1.2M'),'Preview disagrees')
    click(action('next')); click('dialog [data-open=board]'); click(action('grant')); click(close); click(next)
    check(game().cash===20.8 && game().quarter===2,'Wrong balance after grant')
    return 'Cancel kept the campaign. Grant changed −$1.2M to $20.8M.'
  })
  await run(2,async()=>{
    const s=founder('hire','hire','hire','qa','capacity','capacity','diligence','license',...steps(9))
    await load(s)
    click(next); click(accept)
    check(game().cash===-1 && game().status==='lost' && game().history.every(h=>h.overhead===5.2),'Bad overhead or balance')
    const x=play(licensed('license',2),'access:PF-104:0','launch:PF-104','next').history.at(-1)
    check(x.revenue===7.5 && x.royalty===1.4,'Royalty did not round up')
    return '10 closes at $5.2M leave −$1M. An 18% fee on $7.5M posts as $1.4M.'
  })
  await run(3,async()=>{
    await load(founder())
    fault(true)
    click(next)
    check(visible('#app [role=alert]') && game().quarter===1 && text('.turn .clock').includes('Q2'),'First failed write was not announced')
    fault(false)
    click('.warning'); click('dialog [data-ui=retrySave]')
    check(game().quarter===2 && !visible('#app [role=alert]'),'Retry did not recover the pending quarter')
    return 'The first write failure raised an alert. Retry saved Q2.'
  })
  await run(4,async()=>{
    await load(founder())
    const newer = saved()
    play(newer.game,'next')
    overwrite(JSON.stringify(newer))
    click('.utility [data-ui=lang]')
    check(visible('#app [role=alert]') && same(newer,saved()),'Stale preference replaced the new slot')
    click(next)
    check(same(newer,saved()),'Stale action replaced the new slot')
    return 'A newer Q2 slot survived both a stale language switch and an attempted move.'
  })
  await run(5,async()=>{
    const mutations=[s=>delete s.books,s=>s.history.push(null),s=>s.exp=[],s=>s.leads[0].id=s.projects[0].id,s=>s.projects[0].job.left=0]
    for(const alter of mutations){
      const s=founder('discover:0','deep:PF-101')
      alter(s)
      let bytes=JSON.stringify({game:s,prefs:{}})
      const prior=bytes
      const store=PFStorage.open({getItem:()=>bytes,setItem:(key,value)=>{bytes=value}})
      check(store.status==='damaged' && !store.data,'Damaged state accepted')
      store.save(founder(),{})
      check(bytes===prior,'Damaged slot overwritten')
    }
    const bad=founder()
    delete bad.books
    await load(bad)
    check(visible('#app [role=alert]'),'Damaged slot not announced')
    click(board)
    check(!/NaN|undefined/.test(text('dialog')),'Broken financial report')
    click(close);click(next)
    check(!saved().game.books,'Invalid slot overwritten')
    return 'All five malformed records were preserved. The recovery UI remained usable.'
  })
  await run(6,async()=>{
    await load(play(empty(),'next'))
    click('dialog [data-retry=true]');click(back)
    check(game().status==='lost','Retry cancellation changed the loss')
    click('dialog [data-retry=true]');click(accept)
    check(game().mode==='rescue' && game().seed===1 && game().cash===42,'Incorrect retry')
    return 'Try again retained Turnaround, seed 1 and $42M.'
  })
  await run(7,async()=>{
    const s=founder('hire','capacity','capacity','capacity','capacity','next')
    await load(s)
    click(board)
    check(s.cash===58.8 && text('dialog .totals').includes('14Q'),'Wrong runway')
    play(s,...steps(14))
    check(s.cash===0 && s.status==='playing','Zero should still be playable')
    return 'At $58.8M the panel showed 14Q. Fourteen closes left $0.'
  })
  await run(8,async()=>{
    await load(licensed())
    click(project)
    check(/8k.*14k/.test(text(action('access:PF-104:0'))),'Missing launch or mature demand')
    click(action('access:PF-104:0'));click(action('launch:PF-104'));click(next)
    check(game().requested===8 && game().history.at(-1).revenue===12,'Launch orders diverged')
    const mature=play(game(),'next')
    check(F.view(mature).projects[0].stats.Demand==='14k','Mature orders diverged')
    return 'Broad coverage quoted and delivered 8k at launch and 14k at maturity.'
  })
  await run(9,async()=>{
    for(const [kind,pct,fee,charge] of [['license',18,6,2.2],['flex',22,13,2.6]]){
      await load(licensed(kind))
      click(project)
      check(stat('Royalty')===pct+'%' && stat('Launch fee')==='$'+fee+'M','Missing preparation terms')
      click(action('access:PF-104:0'));click(action('launch:PF-104'));click(next);click(project)
      check(stat('Royalty')===pct+'%' && !stat('Launch fee') && game().history.at(-1).royalty===charge,'Wrong post-launch terms')
    }
    return '18% and 22% remained visible. Charges were $2.2M and $2.6M.'
  })
  await run(10,async()=>{
    const s=start('cliff',1,'tech:8','next','tech:10','next','next','formula:PF-104','next')
    await load(s)
    click(project)
    check(stat('Next Q')==='8k' && s.rng===game().rng,'Incorrect forecast or extra random draw')
    click(close);click(next);click(project)
    check(stat('Demand')==='8k','Orders disagreed with forecast')
    return 'A known completion raised the forecast and actual orders to 8k.'
  })
  await run(11,async()=>{
    const s=start('daily',20261022,'next','next')
    await load(s)
    click('.news')
    check(find(action('event:1'))?.disabled && text(action('event:1')).includes('+0Q'),'Zero-benefit option remained active')
    click(action('event:0'))
    check(game().cash===s.cash+5 && game().boost===4,'Alternative lost')
    return 'Research focus at 4Q could not consume the prize. The $5M option worked.'
  })
  await run(12,async()=>{
    const issue=(sel,type,detail)=>find(sel).dispatchEvent(new frame.PointerEvent('click',{bubbles:true,pointerType:type,detail}))
    await load(founder())
    issue(next,'mouse',1);issue(next,'mouse',1)
    check(game().quarter===2,'Two independent rapid mouse clicks advanced twice')
    await tick(270)
    issue(next,'mouse',1)
    check(game().quarter===3,'A deliberate second turn was blocked')
    await load(founder())
    click(board)
    issue(action('hire'),'touch',1);issue(action('hire'),'touch',2)
    check(game().teams===3,'Rapid taps hired twice')
    return 'Rapid pointer events caused one turn and one hire. A deliberate second turn worked.'
  })
  await run(13,async()=>{
    for(const [kind,bonus,time,quantity] of [['formula',2,2,5],['expand',4,3,6]]){
      const s=start('cliff',1,'access:PF-104:2')
      await load(s)
      click(project)
      const quote=text(action(kind+':PF-104'))
      check(quote.includes('+'+bonus+'k potential demand') && quote.includes('4k → '+quantity+'k'),'Incorrect expansion quote')
      click(action(kind+':PF-104'))
      const end=play(game(),...steps(time))
      check(F.view(end).projects[0].stats.Demand===quantity+'k' && end.projects[0].age===10+time,'Wrong expansion or patent clock')
    }
    return 'Regional orders rose from 4k to 5k or 6k. Patent age advanced normally.'
  })
  await run(14,async()=>{
    await load(start('cliff',4,'discover:0'))
    click('[data-open="p:PF-101"]')
    check(stat('Expertise')==='+2%' && text(action('study:PF-101')).includes('97%'),'Wrong inherited bonus')
    click(action('study:PF-101'))
    check(game().projects.find(p=>p.id==='PF-101').job.odds===97,'Committed odds disagree')
    return 'The inherited approval contributed two points. The committed odds were 97%.'
  })
  await run(15,async()=>{
    await load(empty())
    click(next);click(accept)
    check(stat('Last quarter')==='Year 1 · Q1' && stat('Quarters completed')==='1' && game().history.length===1,'Report and ledger disagree')
    return 'The loss report showed Q1 and one completed quarter.'
  })
  await run(16,async()=>{
    await load(founder())
    click('.mode');click('dialog [data-start=cliff]');click(accept);click('.navitem.collection')
    check(text('.metric.score').includes('220') && stat('Best score')==='220' && saved().prefs.best===220,'Initial record mismatch')
    return 'Current and best score both started at 220.'
  })
  await run(17,async()=>{
    await load(founder())
    click('.mode')
    const selector='dialog [data-start=daily]'
    const shown=text(selector).match(/\d{4}-\d{2}-\d{2}/)?.[0]
    check(shown,'Missing UTC challenge date')
    const RealDate=frame.Date
    try {
      const tomorrow=Date.parse(shown+'T00:00:00Z')+86400000
      frame.Date=class extends RealDate {constructor(...args){super(...(args.length?args:[tomorrow]))} static now(){return tomorrow}}
      click(selector)
      check(text('dialog').includes(shown),'Date changed after midnight')
      click(accept)
      check(game().seed===Number(shown.replaceAll('-','')) && game().legacy===0,'Wrong UTC seed')
    } finally { frame.Date=RealDate }
    return 'The selected UTC date survived a simulated midnight. Seed '+game().seed+'.'
  })
  await run(18,async()=>{
    await load(founder())
    const settings='.utility [data-open=settings]'
    for(const key of ['motion','lang']){
      click(settings); click('dialog [data-ui='+key+']');click(close)
      check(doc().activeElement===find(settings),'Settings opener lost focus after '+key)
    }
    return 'Changing motion or language and closing restored focus to Settings.'
  })
  await run(19,async()=>{
    const s=founder('next','next')
    await load(s,'zh')
    check(!s.log.length && visible('.bulletin.offer') && /3\s*季/.test(text('.bulletin.offer')),'Missing first award in Chinese')
    click('.bulletin.offer');click(action('event:0'))
    check(!visible('.bulletin.offer') && game().event===null,'Claimed award remained visible')
    return 'With an empty journal, the Chinese offer showed three quarters left and cleared on claim.'
  })
  await run(20,async()=>{
    await load(start('cliff',3,...steps(6)))
    click(project)
    check(stat('Price / 1k')==='$0.936M' && stat('Demand')==='5k','Price or orders rounded incorrectly')
    click(close);click(next)
    check(game().history.at(-1).revenue===4.7,'Incorrect revenue')
    return '5k at $0.936M per 1k posted $4.7M after rounding.'
  })
  await run(21,async()=>{
    await load(founder())
    click('.case-tab')
    const free='dialog [data-vote][data-fee="0"]'
    const choice=Array.from(doc().querySelectorAll(free)).find(x=>!x.disabled)
    check(choice,'No free vote in the opening case')
    const before=game()
    choice.click()
    const after=game()
    check(after.minutes?.votes?.length===1 && after.quarter===before.quarter && after.rng===before.rng,'The vote was missing or changed the simulation clock')
    await load(after)
    check(same(game().minutes,after.minutes),'The vote did not survive reload')
    return 'A free opening vote survived reload without changing the quarter or random sequence.'
  })
  await run(22,async()=>{
    // Generated with node tests/story.cjs --traces. Each route ends one turn before closing.
    const routes=[
      ["founder",1,"The dark lab",[["vote",1,1],"next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next"]],
      ["cliff",1,"The transfer list",[["vote",1,1],["vote",4,1],["vote",7,1],["vote",10,1],["vote",13,1],["vote",16,0],["vote",18,0],["vote",23,0],["vote",24,1],["vote",29,0],["vote",30,0],"next","next","next","next","next",["vote",35,1],["sign",0],"next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next","next"]],
      ["founder",1,"The empty chair",[["vote",1,1],"discover:0",["vote",4,1],"study:PF-101","next",["vote",7,1],"study:PF-101","next","next",["vote",10,1],"study:PF-101","next","next",["vote",13,1],"study:PF-101","next","next","next","study:PF-101","next",["vote",16,0],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",18,0],"discover:1","study:PF-107","next",["vote",23,0],"study:PF-107","next",["vote",24,1],"capacity","grant","next","study:PF-107","next",["vote",29,0],"next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",30,0],"study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","next","launch:PF-107","discover:2","study:PF-117","next","capacity","study:PF-117","next","next",["vote",35,1],"study:PF-117","next","next","study:PF-117","next","next","next","deep:PF-117","next","next","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",1,"The right to correct",[["vote",1,1],"discover:0",["vote",4,1],"study:PF-101","next",["vote",7,1],"study:PF-101","next","event:0","next",["vote",10,0],"study:PF-101","next","next",["vote",12,0],"study:PF-101","next","next","next","event:0","study:PF-101","next",["vote",16,0],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",18,0],"discover:1","study:PF-107","next",["vote",23,0],"study:PF-107","next",["vote",24,0],"next","study:PF-107","next",["vote",28,0],"event:0","next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",31,1],"event:0","study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","capacity","next","launch:PF-107","discover:2","study:PF-117","next","study:PF-117","next","capacity","next",["vote",34,0],["sign",0],"study:PF-117","next","event:0","next","study:PF-117","next","next","next","deep:PF-117","next","next","event:0","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",1,"A seat surrendered",[["vote",1,1],"discover:0",["vote",4,1],"study:PF-101","next",["vote",7,1],"study:PF-101","next","next",["vote",10,1],"study:PF-101","next","next",["vote",13,1],"study:PF-101","next","next","next","study:PF-101","next",["vote",16,1],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",19,1],"discover:1","study:PF-107","next",["vote",23,1],"study:PF-107","next",["vote",25,1],"capacity","grant","next","study:PF-107","next",["vote",28,1],"next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",32,1],"study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","next","launch:PF-107","discover:2","study:PF-117","next","capacity","study:PF-117","next","next",["vote",34,1],["sign",0],"study:PF-117","next","next","study:PF-117","next","next","next","deep:PF-117","next","next","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",1,"Still on the line",[["vote",1,1],"discover:0",["vote",4,1],"study:PF-101","next",["vote",7,0],"study:PF-101","next","event:0","next",["vote",9,0],"study:PF-101","next","next",["vote",13,1],"study:PF-101","next","next","next","event:0","study:PF-101","next",["vote",16,1],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",19,1],"discover:1","study:PF-107","next",["vote",23,1],"study:PF-107","next",["vote",25,1],"capacity","grant","next","study:PF-107","next",["vote",28,0],"event:0","next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",30,0],"event:0","study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","next","launch:PF-107","discover:2","study:PF-117","next","capacity","study:PF-117","next","next",["vote",34,0],["sign",1],"study:PF-117","next","event:0","next","study:PF-117","next","next","next","deep:PF-117","next","next","event:0","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",1,"Office hours",[["vote",1,0],"discover:0",["vote",3,0],"study:PF-101","next",["vote",7,0],"study:PF-101","next","next",["vote",9,0],"study:PF-101","next","next",["vote",13,0],"study:PF-101","next","next","next","study:PF-101","next",["vote",15,0],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",19,0],"discover:1","study:PF-107","grant","next",["vote",22,0],"study:PF-107","next",["vote",24,0],"capacity","next","study:PF-107","next",["vote",27,0],"next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",31,0],"study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","next","launch:PF-107","discover:2","study:PF-117","next","capacity","study:PF-117","next","next",["vote",33,0],["sign",1],"study:PF-117","next","next","study:PF-117","next","next","next","deep:PF-117","next","next","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",1,"The keys",[["vote",1,0],"discover:0",["vote",3,0],"study:PF-101","next",["vote",7,1],"study:PF-101","next","event:0","next",["vote",10,1],"study:PF-101","next","next",["vote",13,1],"study:PF-101","next","next","next","event:0","study:PF-101","next",["vote",16,0],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","launch:PF-101",["vote",18,0],"discover:1","study:PF-107","next",["vote",23,0],"study:PF-107","next",["vote",26,0],"capacity","next","study:PF-107","next",["vote",28,1],"event:0","next","study:PF-107","next","next","next","deep:PF-107","next","next",["vote",32,1],"event:0","study:PF-107","next","access:PF-107:0","train:PF-107","route:PF-107","stock:PF-107","next","launch:PF-107","discover:2","study:PF-117","next","capacity","study:PF-117","next","next",["vote",34,1],["sign",2],"study:PF-117","next","event:0","next","study:PF-117","next","next","next","deep:PF-117","next","next","event:0","study:PF-117","next","access:PF-117:0","train:PF-117","route:PF-117","stock:PF-117","next","launch:PF-117","qa","qa"]],
      ["founder",2,"A familiar voice",[["vote",2,1],"discover:0",["vote",3,0],"study:PF-101","next",["vote",7,1],"study:PF-101","next","event:0","next","study:PF-101","next","next",["vote",10,1],"study:PF-101","next","next",["vote",13,1],"study:PF-101","next","event:0","next","next","deep:PF-101","next","next","study:PF-101","next",["vote",16,0],"access:PF-101:0","train:PF-101","route:PF-101","stock:PF-101","next","event:0","launch:PF-101",["vote",18,0],"discover:1","study:PF-111","next",["vote",21,1],"study:PF-111","next",["vote",24,1],"next","study:PF-111","next",["vote",27,1],"next","study:PF-111","next","event:0","next","study:PF-111","next","next","next",["vote",31,1],"deep:PF-111","next","next","event:0","study:PF-111","next","access:PF-111:0","train:PF-111","route:PF-111","stock:PF-111","capacity","next","launch:PF-111","discover:2","study:PF-121","next",["vote",34,1],["sign",2],"study:PF-121","next","next","study:PF-121","next","event:0","next","study:PF-121","next","next","study:PF-121","next","next","next","event:0","deep:PF-121","next","next","study:PF-121","next","access:PF-121:0","train:PF-121","route:PF-121","stock:PF-121","next","launch:PF-121","qa","qa"]]
    ]
    for (const [n,[mode,seed,name,moves]] of routes.entries()) {
      const s=F.newGame(mode,seed)
      for (const m of moves) {
        const ok=typeof m==='string'?F.act(s,m):m[0]==='vote'?F.vote(s,m[1],m[2]):F.sign(s,m[1])
        check(ok,'Move rejected on route '+(n+1))
      }
      check(s.status==='playing','Unexpected early ending')
      await load(s)
      click(next)
      if (visible(accept))click(accept)
      const box='dialog [data-ending="'+n+'"]'
      check(visible(box)&&text(box).includes(name),'Wrong ending on route '+(n+1))
      check(game().status===(n<2?'lost':'won')&&game().quarter===s.quarter+1,'Wrong close on route '+(n+1))
    }
    return '9/9 endings appeared at the expected close. Each route started with a fresh seed and used legal decisions.'
  })
  await run(23,async()=>{
    await load(founder())
    click('.utility [data-open=settings]');click('dialog [data-ui=premiere]')
    check(visible('#prologue [data-film=story]'),'Opening hidden')
    click('[data-scene="1"]');click('[data-scene="2"]')
    check(text('#film-title')==='The blank row','Opening navigation failed')
    click('[data-film=story]')
    check(visible('[data-art=beats-0]')&&visible('.agenda-shot'),'Opening case missing')
    click('dialog [data-vote][data-fee="0"]')
    check(visible('dialog [data-art^=outcome]'),'Decision illustration missing')
    click('dialog [data-ui=closeStory]')
    click(next);click(next)
    check(!visible('[data-art=beats-1]'),'Time alone advanced the trial')
    click('.lead.area0');click(action('discover:0'))
    check(game().quarter===3&&visible('[data-art=beats-1]'),'Second vote failed to open')
    return 'The opening led to an illustrated decision. The next vote opened on choosing a lead.'
  })
  await run(24,async()=>{
    await load(founder())
    const before=game()
    click('.turn .clock');click('dialog [data-open=outlook]')
    check(doc().querySelectorAll('dialog .alternative').length===3,'No opening comparison')
    click('dialog .alternative')
    check(visible('dialog [data-act^="discover:"]')&&same(before,game()),'Review changed the company')
    return 'All three opening alternatives were available. Reviewing one left the company unchanged.'
  })
  await run(25,async()=>{
    for(const bid of [0,1]){
      const s=start('cliff',1)
      for(let i=0;i<2;i++){
        const x=PFStory
        const id=x.view(s).id
        check(F.vote(s,id,x.cases[id].options.findIndex(a=>!a[3])),'Cannot prepare a hospital offer')
      }
      if(bid)play(s,'access:PF-104:0')
      await load(s)
      click('.navitem.deals')
      const sign=action('ferry:'+bid)
      click(sign);click(back)
      check(same(game(),s),'Cancelled bid charged a deposit')
      click(sign);click(accept);click(close)
      for(let i=0;i<3;i++)click(next)
      const actual=game()
      check(actual.ferry?.status==='paid'&&actual.history.at(-1).finance===(bid?12:6),'Hospital funding or status was wrong')
    }
    return 'Cancellation kept the deposit. Both three-quarter contracts paid their promised amounts.'
  })
  await run(26,async()=>{
    await load(founder(),'zh')
    const before=game(),seen=new Set(),urls=new Set()
    click('.navitem.collection');click('dialog [data-open=gallery]')
    for(const key of ['wide','beats','agenda','outcome','campus','end']){
      click('dialog [data-group="'+key+'"]')
      for(let n=0;n<8;n++){
        for(const el of doc().querySelectorAll('dialog [data-image] .picture')){
          const image=el.querySelector('image,img')
          urls.add(image.getAttribute('href')||image.getAttribute('src'))
          seen.add(el.dataset.art)
        }
        const fwd=find('dialog [data-ui=nextPage]')
        if(!fwd||fwd.disabled)break
        click('dialog [data-ui=nextPage]')
      }
    }
    check(seen.size===218&&urls.size===22,'Unexpected illustration count')
    for(const url of urls){
      const img=new frame.Image()
      img.src=url
      await img.decode()
      check(img.naturalWidth>=1500,'Small or missing sheet')
    }
    click('dialog [data-image]');click('dialog [data-ui=nextArt]')
    check(visible('.zoom[data-art=end-1]')&&same(before,game()),'Gallery changed game or failed to zoom')
    return '218 illustrations found. All 22 art files decoded. Browsing in Chinese left the save intact.'
  })
  await run(27,async()=>{
    const costs=[]
    for(const trace of [true,false])for(const disclose of [true,false]){
      const s=F.newGame('cliff',3)
      for(let n=0;n<8;n++){
        const {id}=PFStory.view(s)
        let choice=PFStory.cases[id].options.findIndex(o=>o[3]===0)
        if(n===3)choice=[1,0,1][id%3]^Number(!trace)
        if(n===7)choice=[0,1,0][id%3]^Number(!disclose)
        check(F.vote(s,id,choice),'Cannot reach hearing')
      }
      await load(s)
      click('.case-tab')
      const fee=[0,2,5][Number(!trace)+Number(!disclose)]
      check(text('dialog').includes('Includes review $'+fee+'M'),'Wrong audit preview')
      click('dialog [data-vote][data-fee="0"]')
      check(game().minutes.review===fee&&game().books.other===s.books.other+fee,'Review not booked')
      costs.push(fee)
    }
    return 'All four paths reached the hearing. Review costs matched the two decisions ($'+costs.join('M, $')+'M).'
  })
  await run(28,async()=>{
    await load(founder())
    const before=game()
    click('.utility [data-open=settings]');click('dialog [data-ui=premiere]')
    click('[data-film=music]')
    check(saved().prefs.sound&&find('[data-film=music]').getAttribute('aria-pressed')==='true','Music toggle failed')
    click('[data-film=music]')
    check(!saved().prefs.sound&&same(before,game()),'Music changed the campaign')
    const lengths=[43,62,65,62,64,62,64,43,52,52,46]
    await Promise.all(lengths.map((len,i)=>new Promise((resolve,reject)=>{
      const a=new frame.Audio(),timer=setTimeout(()=>reject(Error('Music '+i+' timed out')),25000)
      a.preload='metadata'
      a.onloadedmetadata=()=>{
        clearTimeout(timer)
        if(Math.abs(a.duration-len)<0.15)resolve()
        else reject(Error('Unexpected duration for music '+i))
      }
      a.onerror=()=>{clearTimeout(timer);reject(Error('Missing music '+i))}
      a.src=new URL('../assets/score'+i+'.mp3',document.baseURI).href
    })))
    return 'All 11 MP3 files loaded with expected durations. Music controls preserved the campaign.'
  })
}
