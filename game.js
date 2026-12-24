'use strict'
;(() => {
const $ = id=>document.getElementById(id)
const app=$('app'), drawer=$('drawer'), notice=$('notice')
const names=['founder','rescue','cliff','daily']
const randomSeed=()=>Math.floor(Math.random()*4294967294)+1
const store=PFStorage.open()
let prefs={lang:navigator.language.startsWith('zh')?'zh':'en',sound:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,legacy:0,best:0}
let game=store.data?.game||F.newGame('founder',randomSeed()), v, panel='', pending, toastTimer, audio, lastFocus
if(store.data){
 Object.assign(prefs,store.data.prefs)
 F.restoreExpertise(game)
}
function updateRecord(){
 prefs.best=Math.max(prefs.best,F.view(game,prefs.lang).score)
}
function commit(options){
 updateRecord()
 store.save(game,prefs,options)
 render()
}
function canChange(){
 if(store.isCurrent())return true
 render()
 show('settings')
 return false
}
const t=(en,zh)=>prefs.lang==='zh'?zh:en
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=x=>x>=1000000?(x/1e6).toFixed(1)+'M':x>=10000?(x/1e3).toFixed(0)+'k':x.toLocaleString('en-US')
const money=x=>(x<0?'−':'')+'$'+(+Math.abs(x).toFixed(1))+'M'
const signed=x=>(x>0?'+':'')+money(x)
const date=q=>t('Year '+Math.ceil(q/4),'第 '+Math.ceil(q/4)+' 年')+' · Q'+((q-1)%4+1)
const scene=mode=>({founder:t('Founder','创始人'),rescue:t('Turnaround','绝境重生'),cliff:t('Patent cliff','专利悬崖'),daily:t('Daily challenge','每日挑战')})[mode]
const title=k=>({
 home:t('Campus','园区'),pipeline:t('Pipeline','管线'),discovery:t('Discovery','发现'),tech:t('Upgrades','科技'),operations:t('Production','生产'),deals:t('Deals','交易'),board:t('Boardroom','董事会'),events:t('News','动态'),collection:t('Milestones','成就'),help:t('How to play','玩法指南'),settings:t('Settings','设置'),modes:t('New game','新游戏'),report:t('Quarter preview','季度预览'),summary:t('Era report','时代总结'),confirm:t('Confirm decision','确认决策')
})[k]||''
const btn=(kind,target,html,cls='',label='',extra='')=>`<button type="button" data-${kind}="${esc(target)}" class="${cls}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''} ${extra}>${html}</button>`
const open=(...a)=>btn('open',...a), ui=(...a)=>btn('ui',...a)
const named=(k,n=21)=>open(k,icon(k,n),'square',title(k))
function storageMessage(){
 switch(store.status){
  case 'damaged':return t('Damaged save preserved. This session cannot be saved until you reset.','损坏的存档已保留。重置前，当前进度无法保存。')
  case 'conflict':return t('The save changed elsewhere. Reload the latest game to continue.','其他页面已更改存档。请载入最新进度后继续。')
  case 'unavailable':return t('Storage unavailable. Progress is in memory only.','本地存储不可用。进度仅保留在当前页面。')
  case 'unsaved':return t('Unsaved progress. Retry before leaving.','进度尚未保存，离开前请重试。')
  default:return ''
 }
}
function recovery(){
 if(store.status==='conflict')return ui('reload',t('Load latest save','载入最新进度')+icon('right'),'row')
 if(['unavailable','unsaved'].includes(store.status))return ui('retrySave',t('Retry saving','重试保存')+icon('right'),'row')
 return ''
}
function cashPreview(){
 if(v.status!=='playing')return ''
 const after=F.projectClose(game)
 return '<div class="forecast'+(after<0?' risk':'')+'">'+line(t('Cash after this quarter','本季结算后现金'),money(after))+'</div>'
}
const fresh=()=>!v.projects.length && v.quarter===1
const advance=()=>btn('act',v.advance.id,`${t('Next quarter','下一季')}${icon('play',23)}`,'next',v.advance.disabled||'',v.advance.disabled?'disabled':'')
const line=(a,b)=>`<span>${esc(a)}</span><strong>${esc(b)}</strong>`
function header(){
 const metric=(k,img,name,value,tip)=>open(k,`<i>${icon(img,23)}</i><span>${line(name,value)}</span>`,'metric '+img,name+' · '+value+' — '+tip)
 return `<header><div class="brand"><img src="assets/mark.svg" width="43" height="43" alt=""><h1>${t('PHARMA<br><em>FOUNDRY</em>','百年药企<br><em>PHARMA FOUNDRY</em>')}</h1></div>
 <div class="metrics">
 ${metric('board','cash',t('Cash','现金'),money(v.cash),t('Open financial report','查看财报'))}
 ${metric('board','teams',t('Free teams','空闲团队'),v.free+' / '+v.teams,t('Hire a research team','招聘研究团队'))}
 ${metric('operations','reach',t('Patient reach','累计覆盖'),fmt(v.reach),t('Cumulative quarterly coverage','按季累计覆盖人次'))}
 ${metric('collection','score',t('Score','得分'),fmt(v.score),t('View milestones','查看成就'))}
 </div>
 <div class="utility">${ui('lang',t('中文','EN'),'switch',t('简体中文','English'))}${ui('sound',icon(prefs.sound?'sound':'mute'),'square mute',t('Toggle sound','切换音效'))}${named('help')}${named('settings')}</div></header>`
}
function nav(){
 const items=['home','pipeline','tech','deals','board','collection']
 return `<nav aria-label="${t('Game sections','游戏菜单')}">${items.map(k=>open(k,icon(k,24)+'<span>'+title(k)+'</span>','navitem '+k,'',k==='home'?'aria-current="page"':'')).join('')}</nav>`
}
function pin(k,img,name,sub){
 return open(k,`<b>${icon(img,20)}</b><span>${name}<small>${sub}</small></span><em></em>`,'pin '+k)
}
function brief(){
 if(v.status!=='playing')return ''
 const offer=v.sections.events.find(c=>c.actions.length)
 if(!offer&&!v.log.length)return ''
 const latest=v.log[0]?.replace(/^Q[0-9]+ · /,'')
 const headline=offer?offer.title+' · '+offer.subtitle:latest
 return open('events',icon(offer?'spark':'report',17)+'<span>'+esc(headline)+'</span>'+icon('right',15),'bulletin'+(offer?' offer':''))
}
function map(){
 const p=v.projects.filter(x=>x.stage<6), events=v.sections.events
 const objective=v.status!=='playing'?title('summary'):fresh()?t('Discover your first compound','发现首个候选化合物'):v.goal
 const tip=v.status!=='playing'?v.ending:fresh()?t('Pick a research card below to begin.','选择下方研究卡，开启首条研发管线。'):v.hint
 return `<section class="map" aria-label="${title('home')}">
 <div class="land"></div>
 <div class="map-tools">${open('modes',icon('modes',19)+scene(v.mode)+icon('down',16),'mode')}${open('events',icon('events',22)+(events.length?'<b>'+events.length+'</b>':''),'square news',title('events'))}</div>
 ${open(v.status==='playing'?'guide':'summary',`<i>${icon('collection',23)}</i><span><small>${t('CURRENT OBJECTIVE','当前目标')}</small><strong>${esc(objective)}</strong><small class="tip">${esc(tip)}</small></span>${icon('right',18)}`,'quest')}
 ${pin('discovery','discovery',t('Discovery Lab','发现实验室'),t('Research','研究'))}
 ${pin('pipeline','lab',t('Headquarters','总部'),t(p.length+' in development','研发中 '+p.length))}
 ${pin('operations','operations',t('Production','生产中心'),t(v.capacity+'k capacity','产能 '+v.capacity+' 千'))}
 ${brief()}
 </section>`
}
function rarity(n){
 return [t('Standard','标准'),t('Rare','稀有'),t('Elite','卓越')][n]
}
function leadButton(c){
 const a=c.actions[0], area=c.area
 return open('lead:'+c.id,`${molecule(area)}<span class="lead-main"><small class="rarity tier${c.rarity}">${icon('spark',14)}${rarity(c.rarity)}</small>
 <strong>${esc(c.title)}</strong><small class="sub">${esc(c.subtitle||c.body)}</small><small class="odds">${esc(Object.values(c.stats)[0])} ${t('odds','成功率')} · ${esc(Object.values(c.stats)[1])} ${t('demand','需求')}</small></span><span class="lead-cost">${a?.cost?money(a.cost):''}${icon('right',17)}</span>`,'lead area'+area)
}
function steps(p){
 const stages=[t('Pre','临床前'),'I','II','III',t('Review','审评'),t('Prep','筹备'),t('Live','上市')]
 return `<div class="steps">${stages.map((name,i)=>`<span class="${i<p.stage?'done':i===p.stage?'now':''}"><b style="--fill:${i===p.stage&&p.remaining?Math.max(10,100*(1-p.remaining/p.duration)):0}%"></b>${name}</span>`).join('')}</div>`
}
function projectButton(p){
 return open('p:'+p.id,`<div class="p-head">${molecule(p.area)}<span><strong>${esc(p.name)}</strong> <small>${esc(p.id)}</small><span class="sub">${esc(p.stageName)} · ${esc(p.indication)}</span></span>${icon('right',18)}</div>
 ${steps(p)}<span class="status">${icon(p.remaining?'time':p.stage>=6?'reach':'spark',16)}${esc(p.summary)}</span>`,'project area'+p.area)
}
function dock(){
 const first=!v.projects.length, playing=v.status==='playing', n=v.projects.length
 const heads=first?t('Choose a research path','选择研究方向'):t('Research pipeline','研发管线')
 const signal=first?'':open('board',[
   [t('Sales','销售'),money(v.revenue)],[t('R&D','研发'),money(v.rd)],[t('Net','净额'),signed(v.net)],[t('Supply','供货率'),v.supply+'%']
 ].map(pair=>'<span>'+line(...pair)+'</span>').join(''),'signals')
 const show=first?v.sections.discovery.filter(c=>Number.isInteger(c.area)).slice(0,3).map(leadButton).join(''):
 [...v.projects].sort((a,b)=>Number(a.stage>=6)-Number(b.stage>=6)||Number(!!a.remaining)-Number(!!b.remaining)).slice(0,3).map(projectButton).join('')
 return `<section class="dock">
 <div class="rack">${signal}<div class="rack-head"><h2>${icon(first?'discovery':'pipeline',23)}${heads}${n?'<b>'+n+'</b>':''}</h2>
 ${first?open('discovery',t('Compare','对比')+icon('right',15),'more'):open('discovery',icon('plus',17)+t('Discover','发现'),'more')+open('pipeline',t('View all','查看全部')+icon('right',15),'more')}</div>
 <div class="cards ${!first?'active':''}">${show}${!first&&n<3?open('discovery',icon('plus',20)+t('New project','新建项目'),'empty'):''}</div></div>
 <div class="turn">${playing?open('report',icon('date',20)+date(v.quarter)+icon('right',14),'clock',title('report')+' · '+date(v.quarter)):'<div class="clock">'+date(Math.max(1,v.quarter-1))+'</div>'}
 ${open('board',line(t('Last quarter','上季净额'),signed(v.net)),'income '+(v.net<0?'minus':''))}
 ${playing?advance():open('summary',title('summary')+icon('arrow'),'next')}
 </div></section>`
}
function render(){
 v=F.view(game,prefs.lang)
 document.documentElement.lang=t('en','zh-CN')
 document.body.classList.toggle('still',!prefs.motion)
 const alert=storageMessage()
 app.innerHTML=gradients+header()+(alert?'<div role="alert">'+open('settings',esc(alert)+icon('right',16),'warning')+'</div>':'')+'<main>'+nav()+'<div class="world">'+map()+dock()+'</div></main>'
}

function stats(s){
 return s?`<dl>${Object.entries(s).map(([k,x])=>`<div><dt>${esc(k)}</dt><dd class="${x==='✓'?'good':''}">${esc(x)}</dd></div>`).join('')}</dl>`:''
}
function action(a,i=0){
 return btn('act',a.id,`<span><strong>${esc(a.label)}</strong>${a.desc?'<small>'+esc(a.desc)+'</small>':''}${a.disabled?'<small class="blocked">'+esc(a.disabled)+'</small>':''}</span>
 <b>${a.cost?money(a.cost):''}${icon(a.disabled?'lock':a.danger?'close':'arrow',17)}</b>`,
 'action '+(a.danger?'danger':i===0?'prime':''),'',a.disabled?'disabled':'')
}
function card(c,k){
 const badge=c.id.startsWith('badge')
 const hasArt=Number.isInteger(c.area)
 return `<article class="${c.active?'earned ':''}${hasArt?'family area'+c.area:''} ${k}" data-card="${esc(c.id)}">
 <div class="article-head">${hasArt?molecule(c.area):badge||k==='tech'?'<i>'+icon(c.active?'check':badge?'lock':'tech',22)+'</i>':''}
 <div>${c.rarity!=null?'<small class="rarity tier'+c.rarity+'">'+rarity(c.rarity)+'</small>':''}<h3>${esc(c.title)}</h3>
 ${c.subtitle?'<strong class="meta">'+esc(c.subtitle)+'</strong>':''}</div></div>
 ${c.body?'<p>'+esc(c.body)+'</p>':''}${stats(c.stats)}
 ${(c.actions||[]).map(action).join('')}</article>`
}
function intro(text){return '<p class="intro">'+esc(text)+'</p>'}
function grid(k,cards=v.sections[k]){
 if(k==='tech'){
  const groups=[...new Set(cards.map(c=>c.group))]
  return intro(t('One upgrade at a time. Follow the prerequisites within each branch.','每次建设一项科技，按分支内的前置要求逐步解锁。'))+`<div class="tree">${groups.map((g,i)=>`<section class="area${i%3}"><h3>${icon(['discovery','report','operations','board'][i])}${esc(g)}</h3>${cards.filter(c=>c.group===g).map(c=>card(c,k)).join('')}</section>`).join('')}</div>`
 }
 return `<div class="grid ${k}">${cards.map(c=>card(c,k)).join('')}</div>`
}
function project(p){
 return `<article class="family area${p.area}"><div class="article-head">${molecule(p.area)}<div><span class="rarity tier${p.rarity}">${rarity(p.rarity)}</span><h3>${esc(p.stageName)} · ${esc(p.indication)}</h3><strong class="meta">${esc(p.summary)}</strong></div></div>
 ${steps(p)}
 ${stats(p.stats)}
 <p>${esc([p.details].flat().join(' '))}</p>
 ${p.stage===5&&p.actions.some(a=>a.id.startsWith('access:')&&a.disabled===t('Current plan','当前方案'))?
   p.actions.filter(a=>!a.id.startsWith('access:')&&!a.danger).map(action).join('')+'<h3>'+t('Coverage','准入方案')+'</h3>'+p.actions.filter(a=>a.id.startsWith('access:')||a.danger).map(action).join(''):
   p.actions.map(action).join('')}${p.remaining?advance():''}
 </article>${open('pipeline',title('pipeline')+icon('right',16),'row')}${p.stage>=5?open('operations',title('operations')+icon('right',16),'row'):''}`
}
function financial(){
 const hist=v.history.slice(-14)
 const max=Math.max(1,...hist.flatMap(h=>[h.revenue,h.rd]))
 return `<article class="finance"><div class="totals">${[[t('Cash','现金'),money(v.cash)],[t('Sales','销售'),money(v.revenue)],[t('R&D','研发'),money(v.rd)],[t('Runway','可维持'),v.runway===null?'∞':v.runway+'Q']].map(([k,x])=>'<div>'+line(k,x)+'</div>').join('')}</div>
 ${hist.length?`<div class="bars">${hist.map((h,i)=>`<span title="${date(v.quarter-hist.length+i)} · ${t('Sales','销售')} ${money(h.revenue)} / ${t('R&D','研发')} ${money(h.rd)}"><i style="height:${100*h.revenue/max}%"></i><i style="height:${100*h.rd/max}%"></i></span>`).join('')}</div><small class="legend">${t('Sales','销售')} <b>${t('Research','研发')}</b> · ${date(v.quarter-hist.length)} — ${date(v.quarter-1)}</small>`:''}
 ${cashPreview()}
 <p>${t('Runway uses operating costs and sales, before new investments. Sales and R&D show the last closed quarter.','可维持季度数按运营成本及销售额估算，未计新投资。销售和研发取自上个结算季度。')}</p>
 </article>`
}
function modes(){
 const day=dailyDate()
 return intro(t('Each new game replaces your local campaign. Your best score and legacy carry over.','新游戏会替换本机当前进度，保留最高分和传承。'))+names.map((mode,i)=>btn('start',mode,
 `<i>${icon(['discovery','board','time','date'][i],24)}</i><span><strong>${scene(mode)}${i===3?' · '+day+' UTC':''}</strong><small>${[
 t('Start with two teams and build your first pipeline.','从两个团队出发，打造第一条研发管线。'),
 t('Rescue a Phase III project with only $42M in base capital.','基础资金仅 $42M，挽救 III 期项目。'),
 t('Six protected quarters left. Parallel studies can drain your cash before a successor launches.','只剩六季专利保护。同时开展多项研究，可能在新品上市前耗尽现金。'),
 t('A shared UTC seed, a market bonus and no legacy advantage.','全球统一 UTC 日期种子，市场红利，无传承加成。')][i]}</small></span>${icon('right')}`,'row scenario','',i===3?'data-date="'+day+'"':'')).join('')
}
function dailyDate(){return new Date().toISOString().slice(0,10)}
function settings(){
 return recovery()+ui('lang',t('Language','语言')+'<b>'+t('中文','English')+'</b>','row')+
 ['sound','motion'].map(k=>ui(k,(k==='sound'?t('Sound effects','音效'):t('Animation','动画'))+'<b>'+ (prefs[k]?t('On','开'):t('Off','关'))+'</b>','row','',`aria-pressed="${prefs[k]}"`)).join('')+
 open('help',title('help')+icon('right'),'row')+open('modes',title('modes')+icon('right'),'row')+
 ui('reset',t('Reset all progress','重置全部进度')+icon('right'),'row danger')+
 (store.status==='ok'?intro(t('Saved automatically on this device after every move. Keep one game tab open.','每步操作后自动保存在本机，请仅打开一个游戏标签页。')):'')+disclaimer()
}
function disclaimer(){return '<p class="fine">'+t('Fictional game. Timelines, probabilities and finances are simplified for play. No industry benchmarks, treatment advice or investment guidance.','纯属虚构。时间、概率和财务数据均为简化游戏设定，不代表行业基准，也不构成医疗或投资建议。')+'</p>'}
function help(){
 const items=[
 [t('Your first three moves','前三步'),t('Choose a compound. Fund a study. Select the date to preview closing cash. Press Next quarter to resolve work across the campus. Time stops between turns.','选择候选化合物，资助研究，点日期预览期末现金，再点“下一季”结算整个园区的工作。回合之间时间暂停。')],
 [t('Evidence and safety','证据与安全'),t('Each study uses one team. Extended studies cost more time and cash but build stronger evidence. After a setback, try again or stop and shift resources. Four successful stages and independent review are mandatory.','每项研究占用一个团队。扩展研究耗时更长、成本更高，但能积累更多证据。遇挫可以重试或终止项目。必须通过四个研究阶段和独立审评。')],
 [t('Cash runway','现金与运营'),t('Costs are paid when you commit. Overhead is charged each quarter. $1M means one million in fictional funds. The board offers two one-time funding options. Negative cash at quarter close ends the game.','投入时立即扣款，每季结算固定成本。$1M 代表一百万虚拟资金。董事会提供两项一次性融资。季末现金为负即告失败。')],
 [t('Launch and access','上市与准入'),t('Choose coverage, train the launch team, set up distribution and build inventory. Demand normally ramps from 60% to 80% to 100% in the first three quarters. Wider access increases demand. Increase capacity before shortages damage your supply record. Reach counts coverage each quarter, including repeat coverage.','选择准入方案、培训团队、铺设渠道并准备库存。上市前三季的需求通常依次达到 60%、80%、100%。扩大覆盖会增加需求。短缺会降低累计供货率，应提前扩产。覆盖人次按季累计，包含重复覆盖。')],
 [t('Replace the first product','接续创新'),t('Exclusivity lasts 16 quarters from launch. Fund a successor early, or bring in a Phase II asset through Deals. New formulations and indications require fresh review.','上市后享有 16 季独占期。尽早研发新品，或通过交易引入 II 期资产。新剂型和新适应症需另行审评。')],
 [t('Complete an era','完成时代目标'),t('Grow to three products in two fields, survive expiry, and meet the quality, access, supply and finance goals in the boardroom. Each completed era adds $5M starting capital up to $25M.','在两个领域推出三款产品，经历专利到期，并满足董事会的质量、可及性、供货和财务要求。每完成一个时代，初始资金增加 $5M，最多 $25M。')]]
 return items.map(([k,d],i)=>`<details ${i===0?'open':''}><summary>${k}</summary><p>${d}</p></details>`).join('')+open('board',t('See era objectives','查看时代目标')+icon('right'),'row')+disclaimer()
}
function body(k){
 const [type,id]=k.split(':')
 if(type==='p')return project(v.projects.find(p=>p.id===id))
 if(type==='lead')return card(v.sections.discovery.find(c=>c.id===id),'discovery')+intro(t('Success estimates the first study only. Demand is the potential market per quarter.','成功率仅指首次研究。需求是每季度潜在市场规模。'))+open('discovery',t('Compare all','对比全部')+icon('right'),'row')
 switch(k){
 case 'discovery':return intro(t('Compare first-study odds with potential demand. Start small, or back a bigger market.','权衡首次研究成功率和潜在市场需求。可以稳步起步，也可以挑战更大的市场。'))+grid(k)
 case 'pipeline':return intro(t('Select a programme to review evidence and decide its next step.','选择项目，审阅证据并决定下一步。'))+'<div class="grid pipe">'+v.projects.map(projectButton).join('')+open('discovery',icon('plus')+t('New discovery','发现新项目'),'empty')+'</div>'
 case 'board':return financial()+grid(k)
 case 'operations':return stats({[t('Inventory','库存')]:v.inventory+'k',[t('Supply reliability','累计供货率')]:v.supply+'%',[t('Quality','质量')]:v.quality+' / 100'})+grid(k)
 case 'events':return grid(k)+(v.log.length?'<h3>'+t('Company journal','企业日志')+'</h3><ol class="log">'+v.log.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ol>':intro(t('Research results, time-limited offers and market changes will appear here.','这里会显示研究结果、限时机会和市场变化。')))
 case 'collection':return stats({[t('Best score','最高分')]:prefs.best,[t('Era progress','时代进度')]:v.progress+'%',[t('Legacy','传承')]:prefs.legacy+'/5'})+grid(k)+card(v.sections.board.find(c=>c.id==='goals'),k)
 case 'report':return intro(v.advance.desc)+cashPreview()+stats({[t('Free teams','空闲团队')]:v.free+'/'+v.teams,[t('In progress','进行中')]:v.projects.filter(p=>p.remaining).length,[t('Completing this quarter','本季完成')]:v.projects.filter(p=>p.remaining===1).length})+(game.event?open('events',t('Review offer','查看限时奖励')+' · '+esc(v.sections.events.find(c=>c.id==='event').subtitle)+icon('right'),'row'):'')+advance()
 case 'settings':return settings()
 case 'help':return help()
 case 'modes':return modes()
 case 'summary':return `<div class="end"><i>${icon(v.status==='won'?'collection':'time',38)}</i><h2>${v.status==='won'?t('An enduring enterprise','基业长青'):t('Out of cash','资金耗尽')}</h2><p>${esc(v.ending)}</p>${stats({[t('Score','得分')]:v.score,[t('Reach','覆盖')]:fmt(v.reach),[t('Last quarter','最后结算季度')]:date(Math.max(1,v.quarter-1)),[t('Quarters completed','已完成季度')]:v.quarter-1})}${btn('start',v.status==='won'?'founder':v.mode,t(v.status==='won'?'Begin next era':'Try again',v.status==='won'?'开启新时代':'重新挑战')+icon('arrow'),'next','',v.status==='lost'?'data-retry="true"':'')}${open('modes',t('Choose a scenario','选择场景')+icon('right'),'row')}</div>`
 case 'confirm':return intro(pending.message)+(pending.loss?
   (pending.loss.offers?open('events',t('Review $5M offer in News','前往动态查看 $5M 奖励')+icon('right'),'next'):'')+
   (pending.loss.funding?open('board',t('Review funding in Boardroom','前往董事会查看融资')+icon('right'),pending.loss.offers?'row':'next'):'')+
   ui('back',t('Cancel','取消'),pending.loss.offers||pending.loss.funding?'row':'next')+ui('confirm',pending.label,'row danger'):
   ui('confirm',pending.label+icon('right'),'next')+ui('back',t('Cancel','取消'),'row'))
 default:return grid(k)
 }
}

function guide(){
 const p=v.projects.find(p=>p.actions.some(a=>a.id===v.next))
 if(p)return show('p:'+p.id)
 for(const [k,cards] of Object.entries(v.sections)){
  const c=cards.find(c=>c.actions?.some(a=>a.id===v.next))
  if(c)return show(k==='discovery'?'lead:'+c.id:k)
 }
 return show('report')
}
function show(k,keep=false){
 if(!k||k==='home'){close();window.scrollTo(0,0);return}
 if(k==='guide')return guide()
 if(!drawer.open)lastFocus=document.activeElement
 const pos=keep?drawer.scrollTop:0
 panel=k
 const p=k.startsWith('p:')?v.projects.find(p=>'p:'+p.id===k):null
 const label=p?p.id+' · '+p.name:k.startsWith('lead:')?title('discovery'):title(k)
 drawer.className=['board','pipeline','discovery','deals','operations','collection','tech'].includes(k)?'wide '+k:'compact'
 drawer.innerHTML=`<div class="sheet"><div class="sheet-head">${icon(p?'pipeline':k.startsWith('lead:')?'discovery':k,23)}<h2 id="dialog-title">${esc(label)}</h2><strong>${money(v.cash)}</strong>${ui('close',icon('close'),'square',t('Close','关闭'))}</div>
 <div class="sheet-body">${storageMessage()?'<div class="save-alert" role="alert">'+esc(storageMessage())+'</div>':''}${body(k)}</div></div>`
 if(!drawer.open)drawer.showModal()
 drawer.scrollTop=pos
 drawer.querySelector('[data-ui="close"]').focus({preventScroll:true})
}
function close(){
 panel=''
 drawer.close()
 const opener=lastFocus?.isConnected?lastFocus:lastFocus?.dataset?.open?app.querySelector('[data-open="'+lastFocus.dataset.open+'"]'):null
 opener?.focus({preventScroll:true})
 lastFocus=null
}
function say(message,celebrate=false){
 clearTimeout(toastTimer)
 if(!message){notice.className='';return}
 ;(drawer.open?drawer:document.body).append(notice)
 notice.textContent=message
 notice.className='appear'+(celebrate?' yay':'')
 toastTimer=setTimeout(()=>notice.className='',3300)
}
function ping(win=false){
 if(!prefs.sound)return
 try{
  audio ||= new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  ;(win?[523,659,784,1047]:[620,810]).forEach((hz,i)=>{
   const n=audio.createOscillator(),g=audio.createGain(),time=audio.currentTime+i*.075
   n.type='sine';n.frequency.value=hz;g.gain.setValueAtTime(.04,time);g.gain.exponentialRampToValueAtTime(.0001,time+.3)
   n.connect(g);g.connect(audio.destination);n.start(time);n.stop(time+.32)
  })
 } catch(e){}
}
function confetti(){
 if(!prefs.motion)return
 const layer=$('effects')
 for(let i=0;i<34;i++){
  const el=document.createElement('i')
  el.style.cssText='--a:'+Math.round(Math.random()*360)+'deg;--d:'+(60+Math.random()*230)+'px;--color:'+['#5af6d8','#ffc663','#b4a3ff','#fff'][i%4]
  layer.append(el);setTimeout(()=>el.remove(),1300)
 }
}
function confirmMove(message,label,fn,loss=false){
 pending={message,label,fn,from:panel,loss}
 show('confirm')
}
function start(mode,reset=false,seed=randomSeed()){
 if(!canChange())return
 if(reset)prefs={...prefs,legacy:0,best:0}
 game=F.newGame(mode,seed,prefs.legacy)
 close();commit({reset});ping()
 say(v.log[0]||v.goal)
}
function requestStart(d){
 // Bind the date shown in the menu even when confirmation crosses midnight UTC.
 const retry=d.retry==='true'
 const seed=retry?game.seed:d.date?Number(d.date.replaceAll('-','')):randomSeed()
 const label=scene(d.start)+(d.start==='daily'?' · '+String(seed).replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3')+' UTC':'')
 const message=retry?t('Retry '+label+' with the same starting conditions?','使用相同初始条件重新挑战'+label+'？'):
   t('Replace the current game with '+label+'?','替换当前进度并开始'+label+'？')
 return confirmMove(message,t('Start game','开始游戏'),()=>start(d.start,false,seed))
}
function findAction(id){
 return [v.advance,...v.projects.flatMap(p=>p.actions),...Object.values(v.sections).flat().flatMap(c=>c.actions||[])].find(a=>a.id===id)
}
function act(id,confirmed=false){
 const a=findAction(id)
 if(!a||a.disabled)return
 const turn=id===v.advance.id, from=panel, before=v
 if(!canChange())return
 if(!confirmed&&a.danger)return confirmMove(a.desc,a.label,()=>act(id,true))
 if(!confirmed&&turn){
  const balance=F.projectClose(game)
  if(balance<0){
   const funding=['grant','bridge'].map(findAction).some(a=>a&&!a.disabled)
   const offers=game.event&&game.event.until>v.quarter
   const msg=t('Closing cash will be '+money(balance)+'. This will end your company.','预计结算现金为 '+money(balance)+'，公司将因资金耗尽而结束经营。')+
    (funding?t(' Board funding is still available.','董事会仍可提供融资。'):'')+
    (offers?t(' News has a $5M offer.','动态中有一项 $5M 奖励。'):'')
   return confirmMove(msg,t('End quarter and accept loss','确认结算并结束经营'),()=>act(id,true),{funding,offers})
  }
 }
 if(!F.act(game,id))return
 close()
 if(before.status!=='won'&&game.status==='won')prefs.legacy=Math.min(5,Math.max(prefs.legacy,game.legacy)+1)
 commit()
 let p=v.projects.find(p=>!before.projects.some(old=>old.id===p.id))
 const win=v.status==='won'||p||v.projects.some(p=>p.stage>0&&p.stage<7&&p.stage!==before.projects.find(o=>o.id===p.id)?.stage)
 if(win)confetti()
 ping(win)
 if(v.status!=='playing')return show('summary')
 if(p)return show('p:'+p.id)
 if(id==='diligence')return show('deals')
 if(/^(access|train|route|stock|educate|distribution|education):/.test(id))return show('p:'+id.split(':')[1])
 if(['qa','capacity','hire','grant','bridge'].includes(id)&&['operations','board'].includes(from))show(from)
 let msg=turn?date(v.quarter)+' · '+signed(v.net):a.label+(a.cost?'  −'+money(a.cost):'')
 if(turn&&v.log[0]&&v.log[0]!==before.log[0]){
   const step=v.projects.find(p=>p.stage>0&&p.stage!==before.projects.find(o=>o.id===p.id)?.stage)
   if(step&&step.stage<7)msg=step.name+' · '+t('Reached ','进入')+step.stageName
   else if(game.event||!step)msg=v.log[0]
 }
 if(id.startsWith('launch:'))msg=t('Launched! 16 quarters of patent protection.','上市成功！享有 16 季专利保护。')
 if(turn&&game.event&&!before.sections.events.find(c=>c.id==='event'))msg+=' · '+t('New offer in News','动态中有限时机会')
 if(!turn&&!id.startsWith('launch:')&&v.log[0]&&!game.event)msg=money(v.cash)+t(' remaining · ',' 余额 · ')+v.free+t(' teams free',' 个团队空闲')
 say(msg,win)
}
// A repeated pointer activation must not spend twice or advance two quarters.
let lastPress
function repeated(e,id){
 const now=e.timeStamp
 // Touch click counts can keep rising across deliberate taps on Chromium.
 const twice=lastPress?.id===id&&(
  e.pointerType==='touch'?now-lastPress.time<210:e.detail===2)
 lastPress={id,time:now}
 return twice
}
document.addEventListener('keydown',e=>{
 if(e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.closest('button'))e.preventDefault()
})
document.addEventListener('click',e=>{
 if(e.target===drawer){
  const r=drawer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 say('')
 const d=b.dataset,k=d.ui
 if(d.open){lastPress=null;return show(d.open)}
 if(d.act){
  if(!repeated(e,panel+'|'+d.act))act(d.act)
  return
 }
 lastPress=null
 if(d.start)return requestStart(d)
 if(k==='retrySave'){
  commit()
  show('settings')
  if(store.status==='ok')say(t('Progress saved.','进度已保存。'))
  return
 }
 if(k==='reload')return confirmMove(t('Load the latest save? Unsaved moves in this tab will be lost.','载入最新存档？本页未保存的操作会丢失。'),t('Load latest save','载入最新进度'),()=>location.reload())
 if(k==='close')return close()
 if(k==='confirm')return pending.fn()
 if(k==='back')return show(pending.from)
 if(k==='reset')return confirmMove(t('Clear this campaign, all legacy bonuses and the best score on this device?','清除本机当前游戏、传承加成及最高分？'),t('Reset game','重置游戏'),()=>start('founder',true))
 if(k==='lang')prefs.lang=t('zh','en')
 if(k==='sound'||k==='motion')prefs[k]=!prefs[k]
 if(k==='sound')ping()
 store.save(game,prefs,{prefsOnly:true});render()
 if(panel)show(panel,true)
 ;(panel?drawer:app).querySelector('[data-ui="'+k+'"]')?.focus({preventScroll:true})
})
drawer.addEventListener('cancel',e=>{e.preventDefault();close()})
updateRecord()
if(store.status==='ok')store.save(game,prefs)
render()
if(v.status!=='playing')show('summary')
else if(store.data&&(game.quarter>1||game.projects.length))say(t('Game restored · ','已恢复游戏 · ')+date(v.quarter))
})()
