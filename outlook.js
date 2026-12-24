/* One decision at a time, then the ordinary quarter close. Alternatives are
   independent. Never advance the clock, sample a study or look ahead at a deal. */
'use strict'
const PFOutlook = (() => {
  const engine = typeof module!=='undefined' && module.exports ? require('./engine.js') : F
  const tenths = n => Math.round(n*10)

  function compare(s,lang='en') {
    if(s.status!=='playing')return []
    const t=(en,zh)=>lang==='zh'?zh:en
    const v=engine.view(s,lang), base=engine.projectClose(s)
    const offers=new Map(), choices=[]
    function include(card,panel){
      for(const a of card.actions)if(!a.disabled&&!a.danger)offers.set(a.id,{a,card,panel})
    }
    for(const [section,list] of Object.entries(v.sections)){
      for(const c of list)include(c,section==='discovery'?'lead:'+c.id:section)
    }
    for(const p of v.projects)include(p,'p:'+p.id)
    function option(id,score,reason,title){
      const ref=offers.get(id)
      if(!ref)return
      const {a,card,panel}=ref
      choices.push({id,score,reason,panel,title:title||(card.name?card.name+' · ':'')+a.label})
    }

    const products=s.projects.filter(p=>p.stage>=6)
    const active=s.projects.filter(p=>p.stage<6)
    const fields=new Set(products.map(p=>p.area))
    const protectedQ=products.filter(p=>p.stage===6).map(p=>16-p.age)
    const expiring=products.length>0&&(!protectedQ.length||Math.max(...protectedQ)<=6)
    const low=base<20
    const urgent=s.event?.until===s.quarter+1
    const goalQuality=s.minutes?.mandate===0?92:90
    const broad=products.some(p=>p.access===0)
    const needLaunch=products.length<3||fields.size<2||expiring

    if(base<45)option('grant',low?135:84,t('Receive $22M without royalties. This does not count towards the four-quarter cash flow goal.','一次性获得 $22M，无需销售分成，融资不计入经营净流量。'))
    if(low)option('bridge',base<0?121:88,s.minutes?.mandate===2?
      t('Receive $36M for 12% of sales. This rules out employee ownership.','获得 $36M，付出 12% 销售分成，员工将无法持股。'):
      t('Receive $36M now. The lender takes 12% of sales starting this quarter.','即时获得 $36M，从本季起支付 12% 销售分成。'))
    if(s.event){
      option('event:0',low?130:urgent?111:68,urgent?
        t('Take $5M before the offer expires this quarter. You give up the other reward.','本季截止，领取 $5M 即放弃另一项奖励。'):
        t('Take $5M today and give up the other reward.','即刻领取 $5M，放弃另一项奖励。'))
      const benefit=s.event.i===2&&s.quality<100
        ?t('Quality rises to '+Math.min(100,s.quality+3)+'.','质量升至 '+Math.min(100,s.quality+3)+'。')
        :offers.get('event:1')?.a.desc
      if(benefit)option('event:1',urgent?110:70,t('Forfeit $5M. ','放弃 $5M。')+benefit)
    }

    // Current orders already include volume ramp, patent age and temporary
    // market conditions. Stock only covers the corresponding product.
    const available=s.capacity-4*s.projects.filter(p=>p.job?.kind==='stock').length
    const demand=v.projects.filter(p=>p.stage>=6).reduce((n,p)=>{
      const orders=parseInt(p.stats[t('Demand','需求')],10)
      const stock=parseInt(p.stats[t('Stock','库存')],10)
      return n+Math.max(0,orders-stock)
    },0)
    const gap=demand-available
    if(gap>0)option('capacity',105,t('Short by '+gap+'k packs this quarter. Add 6k capacity at a higher fixed cost.','本季缺货 '+gap+' 千份。扩产 6 千份会增加固定开支。'))
    if(s.quality<goalQuality)option('qa',products.length>=2?85:39,
      t('Quality moves from '+s.quality+' to '+Math.min(100,s.quality+6)+' towards the '+goalQuality+' target.','质量由 '+s.quality+' 升至 '+Math.min(100,s.quality+6)+'，目标为 '+goalQuality+'。'))
    if(!v.free&&active.some(p=>!p.job&&p.stage<5))option('hire',79,t('Start another study now and add $0.8M to every quarter’s overhead.','可立即并行研究，每季增加 $0.8M 固定开支。'))

    function investment(i,score,why){
      const id='tech:'+i
      option(id,score,why,offers.get(id)?.card.title)
    }
    if(active.some(p=>p.stage<3)&&!low)investment(4,53,
      t('Invest for two quarters to cut one quarter from future Phase III studies.','建设两季，后续 III 期研究可缩短一季。'))
    if(products.length&&s.quality<goalQuality&&!low)investment(8,61,
      t('Wait one quarter for six quality points and access to the plant upgrades.','一季后提升 6 点质量，解锁工厂升级。'))
    if(products.length&&gap>0)investment(9,81,
      t('In two quarters add 4k capacity and save $0.1M per 1k packs. The current gap remains.','两季后增加 4 千产能，每千份节省 $0.1M。本季缺口仍在。'))
    if(products.length>1&&gap<=0&&!low)investment(10,47,
      t('Build a stock buffer with spare capacity after two quarters. Carrying stock uses cash.','两季后可利用闲置产能备货，提前生产会占用资金。'))

    for(const p of s.projects){
      const at=kind=>kind+':'+p.id
      if(p.stage<4&&!p.job){
        // Read the committed time, evidence and odds from the engine's offer.
        for(const kind of ['study','deep']){
          const id=at(kind), a=offers.get(id)?.a
          if(a)option(id,(kind==='study'?87:80)+p.stage,a.desc+t(kind==='study'?'. Frees the team sooner.':'. Uses the team a quarter longer.',kind==='study'?'，团队更快空出。':'，多占用团队一季。'))
        }
      }else if(p.stage===4){
        option(at('deep'),94,t('Evidence is '+p.evidence+'/76. Answer the reviewer for 10 more points.','证据 '+p.evidence+'/76，回复审评补充 10 点。'))
        option(at('study'),99,t('Submit now for a one-quarter review. Approval still leaves a launch to fund.','审评需一季，获批后仍要预留上市预算。'))
      }else if(p.stage===5){
        option(at('launch'),119,p.milestone?
          t('Pay the $'+p.milestone+'M milestone. Sales and the patent clock both start now.','支付 $'+p.milestone+'M 里程碑款，本季开始销售并计入专利期。'):
          t('Start shipping now. This uses the first of 16 protected quarters.','本季开始供货，占用 16 季保护期中的第一季。'))
        if(p.access<0)for(const plan of [0,1,2]){
          const id=at('access')+':'+plan
          option(id,96-plan,offers.get(id)?.a.desc)
        }
        option(at('stock'),92,t('Reserve 4k capacity for the launch batch. Existing orders compete for the rest.','首批库存占用 4 千产能，现有订单只能使用剩余产能。'))
        option(at('train'),90,t('Prepare care teams before launch. Revenue waits for all four launch tasks.','提前培训照护团队，四项准备齐全后方可上市销售。'))
        option(at('route'),89,t('Connect the distribution network. No shipments until launch.','接通配送网络，上市后才能发货。'))
      }else if(p.stage>=6){
        if(!broad)option(at('access')+':0',products.length>=2?82:56,t('Broader access meets the coverage condition but pays less per pack.','普惠准入满足覆盖方案要求，每份售价较低。'))
        if(gap>0&&products.length>1)option(at('priority'),76,t('Serve this product first. Other orders may go unfilled.','优先供应此产品，其他订单可能无法满足。'))
        if(gap<=0&&p.stage===6&&p.age<13){
          option(at('expand'),58,t('An 82% chance at 4k more potential demand. Review ties up one team.','82% 机会增加 4 千潜在需求，审评占用一个团队。'))
          option(at('formula'),57,t('A two-quarter review can add 2k potential orders. Patent expiry stays fixed.','两季审评后可增加 2 千潜在需求，专利到期日不变。'))
        }
      }
    }

    if(needLaunch&&active.length<2){
      const replacement=!active.length&&expiring
      const leads=v.sections.discovery
      const demandKey=t('Demand','需求'),oddsKey=t('Success','成功率')
      const peakVolume=Math.max(...leads.map(c=>parseInt(c.stats[demandKey],10)))
      const peakOdds=Math.max(...leads.map(c=>parseInt(c.stats[oddsKey],10)))
      for(const c of leads){
        const id='discover:'+c.area
        const odds=c.stats[oddsKey], volume=c.stats[demandKey]
        const newField=fields.size===1&&!fields.has(c.area)
        const reason=t(odds+' first-study odds and '+volume+' potential orders. ', '首项研究成功率 '+odds+'，潜在需求 '+volume+'。')+
          (newField?t('Diversifies the portfolio.','拓展新领域。'):
            parseInt(odds,10)===peakOdds?t('Best odds on the shortlist.','入选项目中成功率最高。'):
            parseInt(volume,10)===peakVolume?t('Largest market on the shortlist.','入选项目中潜在市场最大。'):
            t('First study funded separately.','首项研究另付费用。'))
        option(id,(active.length?46:81)+(newField?6:0),reason,c.title+' · '+c.subtitle)
      }
      if(s.deal){
        const name=s.deal.p.name
        option('license',replacement?103:active.length?42:72,replacement?
          t('Start a Phase II successor. Pay $6M on launch and 18% of sales.','引进 II 期接续产品，上市支付 $6M 并分成 18%。'):
          t('Skip two research stages for a $6M launch fee and an 18% royalty.','跳过两个研究阶段，上市支付 $6M 并分成 18%。'),t('License ','许可引进 ')+name)
        option('flex',replacement?100:low?71:41,t('Pay $5M less up front. At launch owe $13M plus 22% of sales.','首付少 $5M，上市需支付 $13M 并分成 22%。'),t('Lower advance · ','低首付 · ')+name)
        option('acquire',replacement?101:54,t('Add a team and avoid royalties. Payroll rises $0.8M each quarter.','增加一支团队并免付分成，每季固定开支增加 $0.8M。'),t('Acquire ','收购 ')+name)
      }
    }
    const result=[]
    for(const {score,...candidate} of choices.sort((a,b)=>b.score-a.score)){
      const {id}=candidate
      let cash
      if(id.startsWith('discover:')){
        // Discovery replaces a lead randomly. Only its visible up-front
        // cost affects this close, so never sample a replacement.
        cash=(tenths(base)-tenths(offers.get(id).a.cost))/10
      }else{
        // Never read the campaign seed or RNG. This allowlist of actions
        // changes only deterministic terms before settlement.
        const data={}
        for(const key of Object.keys(s))if(key!=='rng'&&key!=='seed')data[key]=s[key]
        const branch=JSON.parse(JSON.stringify(data))
        if(!engine.act(branch,id))continue
        cash=engine.projectClose(branch)
      }
      const delta=(tenths(cash)-tenths(base))/10
      if(base<0&&delta<=0)continue
      result.push({...candidate,cash,delta,risk:cash<0})
      if(result.length===3)break
    }
    return result
  }
  return {compare}
})()
if(typeof module!=='undefined')module.exports=PFOutlook
