/* Pharma Foundry. One quarter is one player-controlled turn.
   All numbers, names and outcomes are invented for the game. */
const F = (() => {
  'use strict';
  const story=typeof module!=='undefined' && module.exports ? require('./story.js') : PFStory;
  // Saves and views use $M. Add already-posted money as integer tenths.
  // Compute positive charges in thousandths, round half up, then apply the sign.
  const tenths = value => Math.round(value * 10);
  const posting = thousandths => Math.floor((thousandths + 50) / 100) / 10;
  const r = x => tenths(x) / 10 + 0;
  const sum = (a, f) => r(a.reduce((n, p) => n + f(p), 0));
  const qleft = (s, end) => Math.max(0, end - s.quarter);
  const live = p => p.stage >= 6;
  const tr = lang => (en, zh) => lang === 'zh' ? zh : en;
  const area = (t, i) => [t('Luma drift','流光症'), t('Vesper haze','暮霭症'), t('Orin echo','星回症')][i];
  const stage = (t, i) => [t('Preclinical','临床前'),t('Phase I','I 期'),t('Phase II','II 期'),t('Phase III','III 期'),t('Review','审评'),t('Launch prep','上市筹备'),t('On market','已上市'),t('Off patent','专利到期')][i];
  const plans = t => [t('Broad coverage','普惠覆盖'),t('Shared coverage','共付覆盖'),t('Regional focus','区域准入')];
  const tech = t => [
    // branch, prerequisite, cost, time, title, benefit
    [0,-1,7,1,t('AI target discovery','AI 靶点发现'),t('Discovery costs $2M less.','发现成本降低 $2M。')],
    [0,0,10,2,t('High-throughput screening','高通量筛选'),t('New leads draw twice for rarity. Keep the higher tier.','新线索抽取两次，保留更高稀有度。')],
    [0,0,9,2,t('Computational chemistry','计算化学'),t('Preclinical success +5 points.','临床前成功率 +5 个百分点。')],
    [0,2,12,2,t('Predictive toxicology','预测毒理学'),t('Phase I evidence +6 and success +4 points.','I 期证据 +6，成功率 +4 个百分点。')],
    [1,-1,13,2,t('Digital trial operations','数字化临床运营'),t('Phase III takes one fewer quarter.','III 期缩短一季度。')],
    [1,4,12,2,t('Clinical data quality','临床数据质控'),t('Each new clinical stage yields +3 evidence.','每个临床阶段新增 3 点证据。')],
    [1,5,14,2,t('Real-world evidence','真实世界证据'),t('Indication studies cost $6M less and take 1Q less.','新适应症研究节省 $6M 和一季度。')],
    [1,4,10,2,t('Regulatory document AI','智能注册文档'),t('Filing costs $3M less. Responses take 1Q less.','申报省 $3M，答疑缩短一季度。')],
    [2,-1,10,1,t('Automated quality control','自动化质控'),t('Quality +6, capped at 100.','质量 +6，上限 100。')],
    [2,8,15,2,t('Smart plant & maintenance','智能生产与预测维护'),t('Capacity +4k. Unit cost falls from $600 to $500.','产能 +4 千。单位成本从 $600 降至 $500。')],
    [2,8,11,2,t('Demand forecasting','需求预测'),t('Plan a quarter ahead and hold a 2k buffer per product.','提前一季预测，每款产品备货 2 千。')],
    [2,10,14,2,t('Launch intelligence','上市洞察'),t('Skip the slow demand ramp for new launches.','新产品上市即达到成熟需求。')],
    [3,-1,11,2,t('Portfolio risk optimisation','组合风险优化'),t('Reduce repeat study costs by another 25%.','重复研究再省 25%。')],
    [3,12,19,3,t('Precision research platform','精准医学研究平台'),t('For Phase II–III, +4 success points per other field mastered, up to +8.','II–III 期每掌握一个其他领域，成功率 +4 个百分点，最多 +8。')]
  ];
  function roll(s) {
    let x = s.rng;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    s.rng = x >>> 0;
    return s.rng / 4294967296;
  }
  const pick = (s, n) => Math.floor(roll(s)*n);
  function note(s, en, zh, quarter=s.quarter) {
    s.log.unshift([quarter,en,zh]);
    if (s.log.length > 48) s.log.pop();
  }
  function ledger() {
    return {revenue:0, finance:0, rd:0, overhead:0, production:0, royalty:0, other:0};
  }
  function book(s, key, delta) {
    const amount=tenths(delta);
    s.cash=(tenths(s.cash)+amount)/10;
    s.books[key]=(tenths(s.books[key])+(key==='revenue'||key==='finance'?amount:-amount))/10;
  }
  function lead(s, a, floor=0) {
    const u = Math.max(roll(s),s.tech[1] ? roll(s) : 0);
    const rarity = Math.max(floor,u > .92 ? 2 : u > .63 ? 1 : 0);
    const code = s.serial++, name = ['Luveo','Orlune','Cevora','Mirevi','Sonuli','Veyro','Tavilo','Arunel','Yovari','Averyn','Elioro','Zuviel'][code%12];
    return {id:'PF-'+code,name:name+' '+(code%100),area:a,rarity,
      demand:7+a*2+rarity+pick(s,3), aptitude:6-a*5+rarity*3+pick(s,4),
      stage:0, evidence:0, job:null, misses:0, access:-1, train:false, route:false,
      stock:0, formula:false, expand:false, royalty:0, milestone:0, age:0, sales:0};
  }
  function offer(s) {
    s.deal={p:lead(s,pick(s,3),1),cost:23+pick(s,9),extra:pick(s,4)*4,known:false,until:s.quarter+8};
    Object.assign(s.deal.p,{stage:2,evidence:35});
  }
  function newGame(mode='founder',seed=1,legacy=0) {
    const daily = mode==='daily';
    legacy = daily ? 0 : Math.min(5,Math.max(0,Math.floor(legacy)));
    const s = {mode,seed,rng:Math.imul(seed,0x9e3779b1)>>>0||319,legacy,serial:101,quarter:1,cash:120+legacy*5,
      quality:80,capacity:10,teams:2,exp:[0,0,0],projects:[],history:[],log:[],books:ledger(),
      tech:Array(14).fill(false),upgrade:null,deal:null,partner:false,grant:false,bridge:false,
      priority:'',reach:0,delivered:0,requested:0,expired:0,approvals:0,launches:0,
      collection:[],mergers:0,breaks:0,event:null,boost:0,market:null,status:'playing'};
    s.leads=[0,1,2].map(i=>lead(s,i,i===1?1:0));
    if (mode==='cliff' || mode==='rescue') {
      const p=lead(s,0);
      if (mode==='cliff') {
        Object.assign(p,{stage:6,access:1,age:10,stock:2,train:true,route:true,evidence:82});
        s.launches=s.approvals=1;
        s.exp[p.area]=1;
        s.cash=48+legacy*5;
        note(s,'Six quarters of protection left. Start a successor or license a head start.','只剩六季专利保护。自研下一代，或引进外部项目。');
      } else {
        Object.assign(p,{stage:3,evidence:59});
        s.cash=42+legacy*5;
        note(s,'Save a late-stage programme with a thin cash reserve. Check the board for funding.','资金紧张，挽救后期项目。可向董事会申请融资。');
      }
      s.projects.push(p); s.collection.push(p.id+' · '+p.name);
    } else if(daily) {
      s.boost=1+pick(s,6);
      s.cash=96+pick(s,5)*4;
      s.market={a:pick(s,3),n:3,until:18};
      note(s,'Daily brief: meet the same goals with a rotating market bonus and no legacy.','每日挑战：随机市场红利，不使用传承加成，达成相同目标。');
    }
    offer(s);
    return s;
  }
  // The original cliff start counted the inherited approval but omitted its
  // Luma expertise. Each further approval or expanded indication earns one.
  function restoreExpertise(s) {
    if(s.mode!=='cliff')return;
    const earned=s.approvals+s.projects.filter(p=>p.expand).length;
    if(s.exp.reduce((total,x)=>total+x,0)+1===earned)s.exp[0]++;
  }
  const free = s => s.teams - s.projects.filter(p=>p.job && p.job.kind!=='stock').length;
  const overhead = s => posting(1600+(s.teams-2)*800+(s.capacity-10)*60+s.quality*5);
  const supply = s => s.requested ? Math.floor(100*s.delivered/s.requested) : 100;
  function goals(s) {
    const products=s.projects.filter(live);
    return [products.length>=3,new Set(products.map(p=>p.area)).size>=2,s.expired>=1,
      s.quality>=90,supply(s)>=90,s.reach>=140000 && products.some(p=>p.access===0),
      s.cash>=40 && s.history.length>=4 &&
        s.history.slice(-4).reduce((total,h)=>total+tenths(h.net)-tenths(h.finance),0)>0];
  }
  function study(s,p,deep) {
    const i=p.stage, t=s.tech, related=Math.min(6,s.exp[p.area]*2);
    const other=s.exp.filter((x,a)=>a!==p.area && x>0).length;
    let odds=[89,85,72,79][i]+p.aptitude+related+Math.min(p.misses*9,18)
      +(deep?10:0)+(i===0 && t[2]?5:0)+(i===1 && t[3]?4:0)+(i>=2 && t[13]?other*4:0)
      +(s.boost>0?4:0);
    const cost=[3,5,9,15][i]+(deep?[2,2,3,4][i]:0);
    return {kind:'study',odds:Math.min(98,odds),
      cost:Math.ceil(cost*(p.misses?(t[12]?.45:.6):1)),
      gain:[16,17,18,20][i]+(deep?8:0)+(t[5] && i>0?3:0)+(i===1 && t[3]?6:0)+(s.partner?2:0),
      time:[1,2,2,3][i]+(deep?1:0)-(i===3 && t[4]?1:0)};
  }
  function job(p,j) {p.job={...j,left:j.time};}
  function finish(s,p) {
    const j=p.job,id=p.id;
    p.job=null;
    if (j.kind==='study') {
      const a=stage(tr('en'),p.stage), b=stage(tr('zh'),p.stage);
      if (pick(s,100)>=j.odds) {
        p.misses++;
        const e=['Selectivity unclear','Safety evidence incomplete','Signal unclear','Confirmation inconclusive'][p.stage];
        const z=['选择性不明','安全性证据不足','信号不明确','确证结果不明'][p.stage];
        note(s,id+' · '+a+': '+e+'. Redesign at lower cost or stop.',id+' · '+b+'：'+z+'。可降本重做或终止。');
        return;
      }
      p.evidence+=j.gain; p.stage++; p.misses=0;
      if(pick(s,100)<12) {
        p.evidence+=4; s.breaks++;
        note(s,id+' · Breakthrough! +4 evidence.',id+' · 取得突破！证据 +4。');
      }
      note(s,id+' · '+a+' passed. +'+j.gain+' evidence.',id+' · '+b+'通过。证据 +'+j.gain+'。');
      if (p.stage===4 && p.evidence<76)
        note(s,id+' · Reviewer requests more supporting evidence.',id+' · 审评要求补充证据。');
    } else if (j.kind==='reply') {
      p.evidence+=10;
      note(s,id+' · Supporting evidence +10. Ready to file.',id+' · 补充证据 +10。可以申报。');
    } else if (j.kind==='file') {
      if (p.stage===4 && s.quality>=80 && p.evidence>=76) {
        p.stage=5; s.approvals++; s.exp[p.area]++;
        note(s,id+' · Approved! Set access and prepare the launch.',id+' · 审评通过！制定准入方案，准备上市。');
      }
    } else if (j.kind==='stock') {
      p.stock+=4;
      note(s,id+' · 4k launch packs released.',id+' · 4 千份首批库存已放行。');
    } else if (j.kind==='expand') {
      if (pick(s,100)<j.odds && s.quality>=80 && p.evidence>=76) {
        p.expand=true; s.exp[(p.area+1)%3]++;
        note(s,id+' · New indication approved. Potential demand +4k.',id+' · 新适应症获批。潜在需求 +4 千。');
      } else note(s,id+' · New use remains unapproved. Original launch unaffected.',id+' · 新适应症未获批。原上市产品不受影响。');
    } else if (j.kind==='formula') {
      if(s.quality>=80 && p.evidence>=76) {
        p.formula=true;
        note(s,id+' · New format approved. Potential demand +2k.',id+' · 新剂型获批。潜在需求 +2 千。');
      }
    }
  }
  const priceThousandths = p => [15,18,21][p.access]*(p.stage===7?52:100);
  const price = p => priceThousandths(p)/1000;
  const unitPrice = n => '$'+n+'M';
  function need(s,p,offset=0,fullRamp=s.tech[11]) {
    const m=s.market, trend=m && m.a===p.area && m.until>s.quarter+offset ? m.n : 0;
    const age=p.age+offset, ramp=fullRamp?1:[.6,.8,1][Math.min(2,age)];
    const generic=age<16?1:age<20?.55:.3;
    return Math.max(1,Math.round((p.demand+(p.expand?4:0)+(p.formula?2:0)+trend+(s.minutes&&p.access===0&&story.tally(s.minutes.votes).access>=2?1:0))
      *[1,.78,.54][Math.max(0,p.access)]*ramp*generic));
  }
  // Only guaranteed changes enter the forecast. No trial or market draws.
  function forecastDemand(s,p) {
    const format=p.job?.kind==='formula' && p.job.left===1 && s.quality>=80 && p.evidence>=76;
    const fullRamp=s.tech[11] || (s.upgrade?.i===11 && s.upgrade.left===1);
    return need(s,format?{...p,formula:true}:p,1,fullRamp);
  }

  // Keep the original action IDs and save key so existing pledges settle once.
  const continuityFund = ['Hospital continuity fund','医院保供基金'];
  const pledges = [
    {label:['Sign supply pledge','签署保供承诺'],deposit:2,funding:6},
    {label:['Sign access pledge','签署普惠保供承诺'],deposit:4,funding:12}
  ];
  // Only this quarter's actual shipments count. Stock built for later
  // quarters and earlier periods of overperformance cannot fill a gap.
  function service(orders) {
    const demand=sum(orders,x=>x.demand), shipped=sum(orders,x=>x.shipped);
    const broad=sum(orders,x=>x.p.access===0?x.shipped:0);
    return {demand,shipped,broad,met:[
      shipped>=1 && shipped*10>=demand*9, broad>=1 && shipped===demand
    ]};
  }
  // Plan all shipments once, without touching the campaign. Research and
  // upgrade outcomes are resolved after sales and cannot change closing cash.
  function settlement(s) {
    const result={cash:s.cash,books:{...s.books},orders:[]};
    book(result,'overhead',-overhead(s));
    let capacity=s.capacity-s.projects.filter(p=>p.job?.kind==='stock').length*4;
    const cost=s.tech[9]?5:6;
    const products=s.projects.filter(live).sort((a,b)=>Number(b.id===s.priority)-Number(a.id===s.priority));
    for(const p of products) {
      const demand=need(s,p), made=Math.min(Math.max(0,demand-p.stock),capacity);
      capacity-=made;
      const shipped=Math.min(demand,p.stock+made), revenue=posting(shipped*priceThousandths(p));
      const share=Math.round(p.royalty*100)+(s.bridge?12:0);
      book(result,'production',-made*cost/10);
      book(result,'revenue',revenue);
      book(result,'royalty',-posting(tenths(revenue)*share));
      result.orders.push({p,demand,shipped,revenue,stock:p.stock+made-shipped});
    }
    // Spare capacity can build buffers only after all current orders.
    if(s.tech[10])for(const order of result.orders) {
      const target=Math.min(2,forecastDemand(s,order.p));
      const made=Math.min(Math.max(0,target-order.stock),capacity);
      order.stock+=made;
      capacity-=made;
      book(result,'production',-made*cost/10);
    }
    if(s.ferry?.status==='active'){
      const {bid,done}=s.ferry;
      const pass=service(result.orders).met[bid];
      result.ferry={...s.ferry,done:done+Number(pass),status:!pass?'failed':done===2?'paid':'active'};
      if(result.ferry.status==='paid')book(result,'finance',pledges[bid].funding);
    }
    return result;
  }
  const projectClose = s => s.status==='playing'?settlement(s).cash:s.cash;
  function advance(s) {
    const result=settlement(s);
    s.cash=result.cash;
    s.books=result.books;
    for(const {p,demand,shipped,revenue,stock} of result.orders) {
      p.stock=stock; p.sales=revenue; p.age++;
      s.requested+=demand; s.delivered+=shipped; s.reach+=shipped*1000;
      if(shipped<demand) note(s,p.id+' · Supply gap '+(demand-shipped)+'k. Expand capacity.',p.id+' · 缺货 '+(demand-shipped)+' 千。请扩充产能。');
      if (p.age===13) note(s,p.id+' · Patent cliff in 3Q. Check the pipeline.',p.id+' · 距专利到期仅三季。请检查研发管线。');
      if (p.age===16) {
        p.stage=7; s.expired++;
        note(s,p.id+' · Patent expired. Generic entry cuts price 48% and demand 45%.',p.id+' · 专利到期，仿制竞争使价格降 48%，需求降 45%。');
      }
    }
    for (const p of s.projects) if(p.job && --p.job.left===0) finish(s,p);
    if(s.upgrade && --s.upgrade.left===0) {
      const i=s.upgrade.i; s.upgrade=null;s.tech[i]=true;
      if(i===8) s.quality=Math.min(100,s.quality+6);
      if(i===9) s.capacity+=4;
      note(s,tech(tr('en'))[i][4]+' online.',tech(tr('zh'))[i][4]+'已启用。');
    }
    const b=s.books;
    const net=(tenths(b.revenue)+tenths(b.finance)-tenths(b.rd)-tenths(b.other)-
      tenths(b.overhead)-tenths(b.production)-tenths(b.royalty))/10;
    s.history.push({...b,net,cash:s.cash,reach:s.reach});
    if(s.history.length>120)s.history.shift();
    s.books=ledger();
    s.quarter++;
    if (s.boost>0) s.boost--;
    if (s.cash<0) s.status='lost';
    else if (goals(s).every(Boolean)) s.status='won';
    if(result.ferry){
      const f=s.ferry=result.ferry;
      const {broad,shipped,demand}=service(result.orders);
      const tally=shipped+'/'+demand+'k', progress=f.done+'/3';
      let en,zh;
      if(f.status==='paid'){
        const reward='$'+pledges[f.bid].funding+'M';
        en='Funding received +'+reward;
        zh='获得资助 +'+reward;
      }else if(f.status==='failed'){
        const gap=f.bid===1&&!broad;
        en=(gap?'No broad-coverage product shipped':'Supply target missed')+'. Deposit forfeited.';
        zh=(gap?'普惠产品未发货':'供货不达标')+'，保证金不予退回。';
      }else if(s.status!=='playing'){
        f.status='failed';
        en='Era ended early. No funding.';
        zh='时代提前结束，未获得资助。';
      }else{
        en='Shipment target met';
        zh='本季发货达标';
      }
      // Other close entries are dated before the quarter counter rolls over.
      note(s,continuityFund[0]+' · '+progress+' · '+tally+' · '+en,
        continuityFund[1]+' · '+progress+' · '+shipped+'/'+demand+' 千份 · '+zh,s.quarter-1);
    }
    if (s.status!=='playing')return;
    if (s.deal?.until<=s.quarter || !s.deal && s.quarter%8===1) offer(s);
    if(s.market && s.market.until<=s.quarter) s.market=null;
    if(!s.market && s.quarter%8===5) {
      const n=pick(s,2)?3:-2,a=pick(s,3);
      s.market={a,n,until:s.quarter+6};
      note(s,area(tr('en'),a)+(n>0?' · New access window. Potential demand +3k.':' · A competitor entered. Potential demand −2k.'),
        area(tr('zh'),a)+(n>0?' · 新准入窗口。潜在需求 +3 千。':' · 竞品上市。潜在需求 −2 千。'));
    }
    if(s.event && s.quarter>=s.event.until)s.event=null;
    if(s.quarter%6===3)s.event={i:pick(s,3),until:s.quarter+3};
    if (s.quarter%6===1) for(let i=0;i<3;i++)s.leads[i]=lead(s,i);
  }

  // Build the same available decisions for rendering and dispatch. No RNG on reads.
  function build(s,lang,want) {
    const zh=lang==='zh', t=tr(lang), enabled=new Map(), q=s.quarter;
    const Q=n=>n+(zh?' 季':'Q'), money=n=>'$'+r(n)+'M', k=n=>n+(zh?' 千':'k');
    const full=s.projects.filter(p=>!live(p)).length>=5;
    const limit=full && t('Five active projects. Finish or stop one.','仅限五个在研项目。先完成或终止一个。');
    const busy=!free(s) && t('All teams busy','所有团队忙碌中');
    const acts=[], projects=[], sections={discovery:[],operations:[],deals:[],tech:[],board:[],events:[],collection:[]};
    const C=(where,id,title,body='',props={})=>{
      const card={id,title,body,actions:[],...props};sections[where].push(card);return card;
    };
    function A(card,id,label,cost,desc,disabled,fn,key='other',danger=false) {
      const a={id,label,desc};
      if(cost)a.cost=cost;
      if(danger)a.danger=true;
      if(disabled || cost>s.cash || s.status!=='playing')
        a.disabled=disabled || (cost>s.cash?t('Insufficient cash','现金不足'):t('Era ended','时代结束'));
      else enabled.set(id,()=>{
        if(cost)book(s,key,-cost);
        fn();
      });
      acts.push(a);
      if(card)card.actions.push(a);
      return a;
    }
    const add=p=>{s.projects.push(p);s.collection.push(p.id+' · '+p.name)};
    const no=t('Complete','已完成');
    const costLead=p=>4+p.rarity*2-(s.tech[0]?2:0);
    for(const p of s.leads) {
      const i=p.area;
      const c=C('discovery','lead'+i,p.name,
        [t('Steadier odds, smaller market.','成功率较高，市场较小。'),t('Balanced risk and reach.','风险与覆盖均衡。'),t('Wider reach, harder science.','覆盖广，研发难度大。')][i],
        {area:i,rarity:p.rarity,subtitle:area(t,i),stats:{[t('Success','成功率')]:study(s,p,false).odds+'%',[t('Demand','需求')]:k(p.demand)}});
      A(c,'discover:'+i,t('Discover','立项'),costLead(p),
        t('Secure this lead for preclinical work.','获得候选项目，进入临床前阶段。'),limit,
        ()=>{add(p);s.leads[i]=lead(s,i)},'rd');
    }
    const jobs={study:t('Study','研究'),reply:t('Evidence update','补充证据'),file:t('Independent review','独立审评'),
      stock:t('First production','首批生产'),expand:t('Indication trial','新适应症试验'),formula:t('Format review','剂型审评')};
    const caps=s.capacity-s.projects.filter(p=>p.job?.kind==='stock').length*4;
    const tasks=[];
    for (const p of s.projects) {
      const {id,area:i,stage:d,job:j}=p;
      const c={id,name:p.name,area:i,indication:area(t,i),rarity:p.rarity,stage:d,stageName:stage(t,d),
        remaining:j?.left||0,duration:j?.time||0,stats:{},actions:[]};
      projects.push(c);
      const P=(name,label,cost,desc,disabled,fn,key='rd',danger=false)=>A(c,name+':'+id,label,cost,desc,disabled,fn,key,danger);
      c.summary=j ? jobs[j.kind]+' · '+Q(j.left) : d<4 ? p.misses?t('Inconclusive · redesign','未达标 · 重新设计'):t('Ready to study','可开始研究') :
        d===4?p.evidence<76?t('More evidence needed','需补充证据'):t('Ready to submit','可申报') :
        d===5?t('Approved · prepare launch','已获批 · 筹备上市'):d===6?Q(16-p.age)+t(' protected','保护期'):t('Generic competition','仿制竞争');
      c.stats={[t('Evidence','证据')]:p.evidence+' / 76',[t('Potential','潜在需求')]:k(p.demand),[t('Expertise','经验加成')]:'+'+Math.min(6,s.exp[i]*2)+'%'};
      if(d<4) {
        c.details=[t('Test feasibility, selectivity and safety.','验证可行性、选择性及安全性。'),t('Establish a safety profile.','确立安全性证据。'),t('Look for an early benefit signal.','评估早期获益信号。'),t('Confirm the signal on a larger scale.','扩大研究，验证前期结论。')][d]
          +t(' Four passes and 76 evidence required.',' 需通过四阶段并取得 76 点证据。');
        if(p.misses)c.details+=t(' Inconclusive results earn a cheaper redesign.',' 未达标后可折价重新研究。');
        if(!j)for(const deep of [false,true]) {
          const z=study(s,p,deep);
          P(deep?'deep':'study',deep?t('Extended study','深入研究'):t('Start study','启动研究'),z.cost,
            Q(z.time)+' · '+z.odds+t('% success · +','% 成功率 · +')+z.gain+t(' evidence',' 证据'),busy,()=>job(p,z));
        }
        if(j)c.details+=' '+j.odds+t('% success · +','% 成功率 · +')+j.gain+t(' evidence',' 证据');
      }
      if(d===4) {
        c.details=t('Independent review requires 76 evidence, four passes and 80 quality.','独立审评需 76 点证据、四阶段通过且质量达 80。');
        if(!j){
          if(p.evidence<76) {
            const time=s.tech[7]?1:2;
            P('deep',t('Answer reviewer','回复审评'),4,Q(time)+t(' · +10 evidence',' · +10 证据'),busy,()=>job(p,{kind:'reply',time}));
          }
          P('study',t('File dossier','提交申报'),s.tech[7]?2:5,t('1Q · submit the evidence package','1 季 · 提交证据包'),
            p.evidence<76?t('Answer reviewer first','先回复审评'):s.quality<80?t('Quality below 80','质量低于 80'):busy,()=>job(p,{kind:'file',time:1,cost:s.tech[7]?2:5}));
        }
      }
      if(d===5) {
        c.details=t('Choose access. Arrange education, distribution and four thousand packs before launch.','选择准入方式，落实教育、配送与四千份库存后上市。');
        c.stats={[t('Stock','库存')]:k(p.stock),[t('Education','教育')]:p.train?'✓':'—',[t('Distribution','配送')]:p.route?'✓':'—'};
      }
      if(live(p)) {
        c.details=plans(t)[p.access]+(p.age<2&&!s.tech[11]?t(' · Sales start gradually.',' · 销量逐步增长。'):'')
          +t(' · After 16Q, generic competition cuts price and volume.',' · 16 季后仿制竞争拉低价格与销量。');
        c.stats={[t('Sales','销售额')]:money(p.sales),[t('Demand','需求')]:k(need(s,p)),[t('Stock','库存')]:k(p.stock),[t('Price / 1k','千份价格')]:unitPrice(price(p))};
        if(s.tech[10]) {
          c.stats[t('Next Q','下季')]=k(forecastDemand(s,p));
          if(j?.kind==='expand'&&j.left===1)c.details+=t(' Forecast excludes the pending indication.',' 下季预测不含待批适应症。');
        }
        if(p.formula)c.stats[t('New format','新剂型')]='✓';
        if(p.expand)c.stats[t('Also covers','新增覆盖')]=area(t,(i+1)%3);
        if(!j) {
          // Compare the same future quarter with and without approval, including known expiry dates.
          const impact=(kind,time,bonus)=>' · +'+k(bonus)+t(' potential demand · orders at completion if approved ',' 潜在需求 · 届时若获批，订单量 ')
            +k(need(s,p,time))+' → '+k(need(s,{...p,[kind]:true},time));
          if(!p.formula)P('formula',t('New formulation','新剂型'),8,Q(2)+t(' review',' 审评')+impact('formula',2,2),busy,()=>job(p,{kind:'formula',time:2}));
          if(!p.expand) {
            const time=s.tech[6]?2:3;
            P('expand',t('New indication','新适应症'),s.tech[6]?8:14,Q(time)+' · '+area(t,(i+1)%3)+t(' · 82% study & review',' · 研究及审评通过率 82%')+impact('expand',time,4),busy,()=>job(p,{kind:'expand',time,odds:82}));
          }
        }
        P('priority',s.priority===id?t('First in line','优先供货'):t('Prioritise supply','优先供货'),0,t('Allocate plant capacity here first.','优先分配工厂产能。'),s.priority===id&&no,()=>s.priority=id);
      }
      if(d>=5) {
        for(let a=0;a<3;a++) {
          const trial={...p,access:a};
          const orders=d===5
            ? t('Launch demand ','上市首季需求 ')+k(need(s,trial))+t(' · mature (Q3) ',' · 成熟期（第 3 季）')+k(need(s,trial,2))
            : k(need(s,trial))+t(' demand',' 需求');
          A(c,'access:'+id+':'+a,plans(t)[a],p.access<0?0:3,
            orders+' · '+unitPrice(price(trial))+t('/1k · ','/千份 · ')+[t('full reimbursement','全额报销'),t('co-pay','共付'),t('regional contract','区域协议')][a],
            a===p.access && t('Current plan','当前方案'),()=>p.access=a);
        }
        if(d===5) {
          if(!p.train)P('train',t('Fund education','资助教育'),3,t('Prepare information for care teams.','为照护团队准备资料。'),false,()=>p.train=true,'other');
          if(!p.route)P('route',t('Set distribution','安排配送'),3,t('Set up deliveries to hospital pharmacies.','安排向医院药房配送。'),false,()=>p.route=true,'other');
          if(p.stock<4 && !j)P('stock',t('Build stock','建立库存'),4,t('1Q · reserve 4k plant capacity','1 季 · 占用 4 千产能'),caps<4&&t('Plant busy','产能不足'),()=>job(p,{kind:'stock',time:1}),'production');
          P('launch',t('Launch','上市'),p.milestone,t('Begin 16Q of patent protection.','开启 16 季专利保护期。'),
            (p.access<0||!p.train||!p.route||p.stock<4||s.quality<80)&&t('Complete preparations first','请完成筹备'),
            ()=>{p.stage=6;p.milestone=0;s.launches++;note(s,id+' · Launched!',id+' · 上市成功！')},'other');
        }
      }
      // Include running contract terms after building each stage's statistics.
      if(p.royalty)c.stats[t('Royalty','许可分成')]=Math.round(p.royalty*100)+'%';
      if(s.bridge)c.stats[t('Bridge share','过桥融资分成')]='12%';
      if(p.milestone)c.stats[t('Launch fee','上市费')]=money(p.milestone);
      if(d<6) {
        if(!j)tasks.push(...c.actions.filter(a=>!a.disabled));
        P('archive',t('Stop project','终止项目'),0,t('Lose this lead permanently and free its team.','永久放弃此项目，释放团队。'),false,
          ()=>s.projects.splice(s.projects.indexOf(p),1),'other',true);
      }
    }
    const demand=sum(s.projects.filter(live),p=>need(s,p));
    const factory=C('operations','plant',t('Production lines','生产线'),
      t('Supply is automatic. Shortfalls hurt lifetime reliability. Older projects have priority by default.','自动生产。缺货会降低累计可靠度。默认按立项先后供货。'),
      {stats:{[t('Demand','需求')]:k(demand),[t('Available','可用产能')]:k(caps),[t('Cost / 1k','千份成本')]:money(s.tech[9]?.5:.6)}});
    A(factory,'capacity',t('Expand plant','扩建工厂'),12,t('+6k capacity · about $0.4M more overhead','产能 +6 千 · 固定开支约增 $0.4M'),false,()=>s.capacity+=6);
    const quality=C('operations','quality',t('Quality assurance','质量保障'),t('80 required for approval. Aim for 90 to close your era.','审评至少需要 80。时代目标为 90。'),{subtitle:s.quality+' / 100'});
    A(quality,'qa',t('Train inspectors','培训质检员'),8,t('Quality +6, up to 100.','质量 +6，最高 100。'),s.quality>=100&&no,()=>s.quality=Math.min(100,s.quality+6));
    if(s.ferry||(s.status==='playing'&&s.launches>0&&s.minutes?.votes.length>=2)){
      const f=s.ferry;
      const terms=[t('Fill ≥90% of orders and ship at least 1k packs','供货率 ≥90%，发货量至少 1 千份'),
        t('Fill 100% of orders and ship a broad-coverage product','供货率 100%，且须实际供应普惠产品')];
      const card=C('deals','ferry',t(...continuityFund),
        f?terms[f.bid]+t(' each quarter.','，每季均须达标。'):
        t('Hospitals need a steady supply for refills. Choose one pledge and meet it for three quarters starting now. One miss forfeits the deposit.','医院需要稳定供药，患者才能按时续方。选一项承诺，从本季起连续三季达标。任一季未达标即失去保证金。'),
        {active:f?.status==='paid',subtitle:!f?t('One pledge per era','每个时代限一次'):f.status==='active'?t('Under contract','履约中'):
          f.status==='paid'?t('Funding received','已获资助'):t('Contract closed without funding','合同结束，未获资助')});
      if(!f)pledges.forEach(({label,deposit,funding},i)=>{
        A(card,'ferry:'+i,t(...label),deposit,terms[i]+t(' each quarter for $'+funding+'M total.','，三季达标共获 $'+funding+'M。'),
          false,()=>{s.ferry={bid:i,start:q,done:0,status:'active'}});
      });
      if(!want){
        card.stats={};
        if(f){
          card.stats[t('Checks passed','达标季度')]=f.done+' / 3';
          card.stats[t('Funding','资助')]=money(f.status==='failed'?0:pledges[f.bid].funding);
        }
        if(!f||f.status==='active'){
          const now=service(settlement(s).orders);
          card.stats[t('Projected shipments','本季预计发货')]=now.shipped+'/'+k(now.demand);
          card.stats[t('Broad shipments','普惠发货')]=k(now.broad);
          if(f)card.stats[t('If closed now','若现在结算')]=now.met[f.bid]?t('Pass','达标'):t('Fail','违约');
        }
      }
    }
    const partner=C('deals','partnerCard',t('Kiteglass Institute','风筝研究所'),t('Share research expertise across your portfolio.','所有项目共享研究经验。'),{active:s.partner});
    A(partner,'partner',t('Join institute','合作研究'),7,t('+2 evidence on every new study.','每项新研究额外获得 2 点证据。'),s.partner&&no,()=>s.partner=true,'rd');
    if(s.deal) {
      const {p,cost,known,extra,until}=s.deal;
      const c=C('deals','biotech',['Elynt Works','Fennora Labs','Virello Arc'][p.area]+' · '+p.name,
        t('Phase II lead. Acquire the team and asset or license the asset alone.','II 期项目。收购团队与资产，或仅引进项目。'),
        {area:p.area,rarity:p.rarity,subtitle:area(t,p.area)+' · '+Q(until-q)+t(' left','剩余'),
          stats:{[t('Valuation','估值')]:money(cost),[t('Integration','整合成本')]:known?money(extra):'$0–12M',[t('Demand','需求')]:k(p.demand),[t('Success','成功率')]:study(s,p,false).odds+'%'}});
      if(!known)A(c,'diligence',t('Due diligence','开展尽调'),2,t('Reveal the integration cost before buying.','收购前确认整合成本。'),false,()=>s.deal.known=true);
      A(c,'acquire',t('Acquire biotech','收购企业'),cost+(known?extra:0),t('+1 team · no royalties · includes integration after diligence','团队 +1 · 无分成 · 尽调后显示总价'),limit||(!known&&t('Run due diligence first','先尽调'))||s.teams>=8&&t('Team limit','团队已满'),()=>{s.teams++;s.mergers++;add(p);s.deal=null});
      A(c,'license',t('License asset','许可引进'),8,t('$6M at launch + 18% of sales.','上市时支付 $6M，另付销售额的 18%。'),limit,()=>{p.royalty=.18;p.milestone=6;add(p);s.deal=null});
      A(c,'flex',t('Negotiate lower advance','协商下调首付'),3,t('$13M at launch + 22% of sales. Lower cash risk if the study fails.','上市时支付 $13M，另付销售额的 22%。降低研发失败风险敞口。'),limit,()=>{p.royalty=.22;p.milestone=13;add(p);s.deal=null});
    }
    const list=tech(t);
    list.forEach(([g,pre,cost,time,title,body],i)=>{
      const needPre=pre>=0&&!s.tech[pre], pending=s.upgrade?.i===i;
      const c=C('tech','tech'+i,title,body,{group:[t('Discovery','发现'),t('Evidence','证据'),t('Operations','运营'),t('Portfolio','组合')][g],
        subtitle:pending?Q(s.upgrade.left)+t(' left','剩余'):needPre?t('Needs ','前置：')+list[pre][4]:s.tech[i]?no:Q(time),active:s.tech[i]});
      if(!s.tech[i])A(c,'tech:'+i,pending?t('Installing','建设中'):t('Invest','投资'),cost,Q(time),needPre?t('Requires '+list[pre][4],'需要'+list[pre][4]):s.upgrade&&t('Upgrade underway','已有升级进行中'),()=>s.upgrade={i,left:time},'rd');
    });
    const finance=C('board','capital',t('Capital & talent','资本与人才'),t('Fixed costs apply every quarter, even during research.','研发期间每季度仍需支付固定开支。'),
      {stats:{[t('Overhead','固定开支')]:money(overhead(s)),[t('Free teams','空闲团队')]:free(s)+' / '+s.teams}});
    A(finance,'hire',t('Hire team','组建团队'),9,t('Run another project · +$0.8M per quarter','并行项目 +1 · 每季开支 +$0.8M'),s.teams>=8&&no,()=>s.teams++);
    A(finance,'grant',t('Research grant','科研资助'),0,t('One-time +$22M at $70M or less.','现金不高于 $70M 时可一次性获得 $22M。'),s.grant?no:s.cash>70&&t('Cash above $70M','现金高于 $70M'),()=>{s.grant=true;book(s,'finance',22)});
    A(finance,'bridge',t('Bridge funding','过桥融资'),0,t('One-time +$36M for 12% of future sales.','一次性获得 $36M，支付未来销售额的 12%。'),s.bridge?no:s.cash>30&&t('Cash above $30M','现金高于 $30M'),()=>{s.bridge=true;book(s,'finance',36)});
    const h=s.history.at(-1)||{...ledger(),net:0};
    C('board','ledger',t('Last quarter','上季收支'),t('Net includes one-time investments and financing.','净变动包括一次性投资和融资。'),
      {stats:Object.fromEntries([t('Sales','销售'),t('Funding','融资'),t('Research','研发'),t('Overhead','固定开支'),t('Production','生产'),t('Royalties','分成'),t('Other costs','其他成本'),t('Net cash','现金净变动')].map((v,i)=>[v,money(h[['revenue','finance','rd','overhead','production','royalty','other','net'][i]])]))});

    if(s.event) {
      const {i,until}=s.event;
      const c=C('events','event',[t('Innovation prize','创新奖'),t('Regional alliance','区域合作'),t('Visiting fellows','客座学者')][i],
        t('Choose one reward before the offer closes.','在限时机会结束前选择一项奖励。'),{subtitle:Q(until-q)+t(' left','剩余')});
      A(c,'event:0',t('Take funding','获得资金'),0,t('Receive $5M now.','立即获得 $5M。'),false,()=>{book(s,'finance',5);s.event=null});
      const extra=Math.max(0,4-s.boost);
      const focus=t('New studies +4 success points (98% cap). ','新研究成功率 +4 个百分点（上限 98%）。')
        +Q(s.boost)+' → '+Q(s.boost+extra)+' (+'+Q(extra)+')';
      const blocked=i===0&&!extra?t('Already active for at least 4Q','当前加成已达 4 季或以上'):i===2&&s.quality===100&&no;
      A(c,'event:1',[t('Research focus','集中研发'),t('Factory support','工厂支持'),t('Quality workshop','质量研讨会')][i],0,
        [focus,t('Capacity +2k.','产能 +2 千。'),t('Quality +3.','质量 +3。')][i],blocked,
        ()=>{if(i===0)s.boost=4;if(i===1)s.capacity+=2;if(i===2)s.quality=Math.min(100,s.quality+3);s.event=null});
    }
    if(s.market) {
      const {a,n,until}=s.market;
      C('events','market',area(t,a),t('Potential demand ','潜在需求 ')+(n>0?'+':'')+k(n)+' · '+Q(until-q),{area:a});
    }
    if(s.boost)C('events','boost',t('Research focus','集中研发'),t('New studies +4 success points.','新研究成功率 +4 个百分点。'),{subtitle:Q(s.boost)});
    const checks=goals(s);
    const targets=[t('Launch 3 products','上市 3 款产品'),t('Cover 2 fields','覆盖 2 个领域'),t('Weather a patent cliff','经历一次专利到期'),t('Achieve 90 quality','质量达到 90'),t('Supply ≥90% of demand','供货率至少 90%'),t('140k reach & broad access on 1 product','覆盖 14 万人次且至少 1 款普惠准入'),t('$40M cash & positive 4Q cash flow excluding funding','现金 $40M 且四季净流量为正（不含融资）')];
    C('board','goals',t('Era objectives','时代目标'),t('Meet all seven at quarter close to unlock a new era.','季度末达成全部七项目标后开启新时代。'),
      {stats:Object.fromEntries(targets.map((v,i)=>[v,checks[i]?'✓':'—']))});
    [[t('First spark','星火'),s.collection.length>0],[t('Breakthrough','突破'),s.breaks>0],[t('Cleared for launch','获批'),s.approvals>0],[t('First launch','首次上市'),s.launches>0],[t('Integrator','并购专家'),s.mergers>0],[t('Patent veteran','穿越专利悬崖'),s.expired>0],[t('Century house','百年药企'),s.status==='won']].forEach(([title,active],i)=>C('collection','badge'+i,title,'',{active,subtitle:active?t('Unlocked','已解锁'):t('Locked','未解锁')}));
    C('collection','library',t('Compound archive','候选档案'),s.collection.slice(-30).join(' • '),{subtitle:String(s.collection.length)});
    const deadline=s.status==='playing'&&s.event?.until===q+1?t('News offer expires this quarter. ','动态中的奖励本季到期。'):'';
    const turn=A(null,'next',t('Next quarter','下一季度'),0,deadline+t('Resolve all work and pay ','结算全部项目，支付 ')+money(overhead(s))+t(' overhead.',' 固定成本。'),false,()=>advance(s));
    if(want)return {enabled,acts};
    const pending=s.projects.filter(p=>!live(p)), products=s.projects.filter(live);
    const retiring=products.length && products.every(p=>p.stage===7) && !checks[6];
    const needProject=!pending.length && (s.launches<3 || !checks[1] || retiring);
    const shortage=sum(products,p=>Math.max(0,need(s,p)-p.stock))>caps;
    const activeIds=new Set(products.map(p=>p.area));
    const choices=sections.discovery.filter(c=>!c.actions[0].disabled)
      .sort((a,b)=>Number(activeIds.has(a.area))-Number(activeIds.has(b.area)));
    let next=tasks.find(a=>!a.id.startsWith('access:')||s.projects.find(p=>p.id===a.id.split(':')[1]).access<0)?.id;
    if(!next && needProject)next=choices[0]?.actions[0].id;
    if(shortage && enabled.has('capacity') && s.cash>=26) next='capacity';
    if(s.cash<35 || !next && !pending.some(p=>p.job)&&s.launches<3)
      next=enabled.has('grant')?'grant':enabled.has('bridge')?'bridge':next;
    if(!next && s.launches>=3) {
      const id=s.projects.find(live)?.id;
      next=!checks[3]?'qa':shortage?'capacity':!checks[5]&&!products.some(p=>p.access===0)?'access:'+id+':0':'next';
    }
    if(!enabled.has(next))next='next';
    const goal=!s.collection.length?t('Discover your first lead','发现首个候选项目'):!s.approvals?t('Earn your first approval','取得首次批准'):!s.launches?t('Launch your first product','完成首次上市'):targets[checks.indexOf(false)]||t('Close the quarter','完成本季度');
    const move=acts.find(a=>a.id===next);
    const hint=deadline+(next==='next'?t('Advance time to resolve work and sales.','推进时间，结算研究和销售。'):
      next==='capacity'?t('Orders exceed available supply. Expand production.','订单超出供货能力，请扩产。'):
      next.startsWith('discover:')?(retiring?t('Patents expired. Start a successor.','专利已到期，启动后续研发。'):s.launches===1?t('Choose another field to diversify.','选择另一个领域，分散风险。'):t('Pick a candidate to start research.','选择候选项目，开始研究。')):
      move?move.label+(move.desc?' · '+move.desc:''):goal);
    const burn=h.revenue>0?tenths(h.overhead)+tenths(h.production)+tenths(h.royalty)-tenths(h.revenue):tenths(overhead(s));
    return {mode:s.mode,quarter:q,cash:s.cash,teams:s.teams,free:free(s),reach:s.reach,revenue:h.revenue,rd:h.rd,net:h.net,
      runway:burn<=0?null:Math.max(0,Math.floor(tenths(s.cash)/burn)),quality:s.quality,capacity:s.capacity,inventory:sum(s.projects,p=>p.stock),supply:supply(s),
      legacy:s.legacy,score:Math.round(Math.min(650,s.reach/1000)+s.approvals*120+(s.quality-80)*4+s.launches*100+(s.requested?supply(s):0)+s.tech.filter(Boolean).length*15+s.breaks*10+(s.status==='won'?Math.max(0,600-6*(q-1)):0)),
      status:s.status,ending:s.status==='won'?t('A lasting company. Carry $5M more into your next era, up to $25M.','基业长青。下个时代额外带入 $5M，上限 $25M。'):s.status==='lost'?t('Cash ran out. Preserve runway and use Board funding before the next close.','现金耗尽。下次结算前请保留运营资金并利用董事会融资。'):'',
      goal,hint,progress:Math.round(100*checks.filter(Boolean).length/7),next,history:s.history,
      log:s.log.map(([n,en,cn])=>'Q'+n+' · '+(zh?cn:en)),projects,sections,advance:turn};
  }
  function act(s,id) {
    const {enabled,acts}=build(s,'en',true);
    if(!enabled.has(id))return false;
    if(id!=='next') {
      const a=acts.find(x=>x.id===id),b=build(s,'zh',true).acts.find(x=>x.id===id);
      const prefix=id.includes('PF-')?id.split(':')[1]+' · ':id.startsWith('discover:')?s.leads[Number(id.split(':')[1])].name+' · ':'';
      const suffix=a.cost?' −$'+a.cost+'M':'';
      note(s,prefix+a.label+suffix,prefix+b.label+suffix);
    }
    enabled.get(id)();
    return true;
  }
  return {vote:(s,id,c)=>story.choose(s,id,c,book,note), sign:(s,c)=>story.sign(s,c,note),
          newGame,restoreExpertise,projectClose,act,view:(s,lang='en')=>build(s,lang,false),actions:s=>Array.from(build(s,'en',true).enabled.keys())};
})();
if(typeof module!=='undefined')module.exports=F;
