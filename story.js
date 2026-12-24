/* The Missing Week. The board's decisions never consume clinical or market draws. */
'use strict'
const PFStory = (() => {
 const cases = typeof module!=='undefined' && module.exports ? require('./cases.js') : PFCasebook
 const axes=['trust','access','supply','control']
 const names=[['Trust','公信力'],['Access','可及性'],['Supply','供应'],['Control','自主权']]
 const chapters=[
  ['Discovery · One last bet','新药发现 · 最后一搏'],['Clinical trials · The volunteer','临床试验 · 志愿者'],
  ['Review · A missing week','注册审评 · 消失的一周'],['Launch · The price of silence','药品上市 · 沉默的代价'],
  ['Safety · Under oath','上市后监测 · 听证席上'],['Patent expiry · What remains','专利到期 · 留下什么']
 ]
 const beats=[
  ['Your first day as CEO. Vale, your finance chief, slides a budget across the table. “We can afford a breakthrough. We can’t afford to be wrong twice.” Dr. Ren, your medical director, wants the hospitals at the table.','你接掌了一家药企。第一次开董事会，财务总监韦总递来一张预算表。“钱够我们赌一次，输不起第二次。”医学总监任医生想请医院一起做决定。'],
  ['The board backs a candidate. Ren wants a way for volunteers to call the trial team after hours. Vale wants the money held back for a second study if the first fails.','董事会选定了候选药。任医生想设一条夜间热线，让志愿者随时能找到试验团队。韦总想把钱留给可能重做的试验。'],
  ['Lia, a night-shift dispatcher, wants to volunteer. “If I miss an appointment, will someone call?” Ren writes her number on the back of Lia’s consent form.','上夜班的调度员小禾想报名参加试验。“如果我错过了复诊，会有人打给我吗？”任医生把自己的电话写在知情同意书背面。'],
  ['Lia enrols. Early signs of benefit bring investors back. Then Lia misses her week-six visit. At midnight a message reaches the clinic. “I was in the emergency room. My heart was racing.” Nobody knows why.','小禾入组。初步疗效让投资人重回谈判桌。第六周，小禾却没来复诊。午夜，诊所收到留言。“我去了急诊，心跳得太快了。”原因还不清楚。'],
  ['Ren reports the episode for assessment. She finds a separate problem in the board summary. Every missed visit displays as “no concerns”. A blank has become an answer.','任医生把这次情况上报评估。她又发现董事会简报里有个问题。所有缺席的随访都显示“无异常”。空白竟然成了结论。'],
  ['Approval comes with continued monitoring. The review could not establish what caused Lia’s symptoms. Ren finds the same reporting rule at other sites. How many calls went unanswered?','药品获批，仍须持续监测。审评没能确定小禾出现症状的原因。任医生在其他中心发现了相同的报表规则。到底还有多少通电话没人回？'],
  ['The first packs reach pharmacies. A reporter has the original investor slide. “Why did your company say nobody reported a problem?” Vale asks for ten minutes alone with you.','首批药品上架。记者拿着当初的融资演示稿来访。“贵公司为什么说没人报告过问题？”韦总请你单独谈十分钟。'],
  ['Vale shows you a draft with a footnote about missing visits. “I took it out before the financing vote. I thought the hospitals would catch up.” Now your biggest buyer wants that draft.','韦总拿出一版草稿，脚注提到了漏访。“融资表决前是我删的。我以为医院会补齐。”现在，最大的买家要看这份草稿。'],
  ['The hearing opens. Lia brings her phone. The timestamp proves she left a message before the investor meeting. Who saw it, and what did the board do next?','听证会开场。小禾带来了手机。时间戳证明她在投资人会议前就留了言。谁看到过？董事会后来做了什么？'],
  ['The panel finds no proof the drug caused the episode. It does find that missed visits vanished from public summaries. Lia asks to speak. “I want to know who gets the next call.”','专家组没有找到药物导致这次症状的确证，却查明公开简报隐去了漏访记录。小禾要求发言。“我想知道，下一个电话谁来接？”'],
  ['With cheaper competitors approaching, the board puts the follow-up desk on the cuts list. Lia now represents the volunteers. She asks for five minutes at your last budget meeting.','低价竞品逼近，董事会把随访热线列入裁撤名单。小禾现在代表志愿者，想在你最后一次预算会上发言五分钟。'],
  ['At the patent handover, Lia reads the first line of her old consent form. “You may contact us at any time.” She puts it down. “How long does any time last?”','专利交接会上，小禾念出旧知情同意书的第一行。“您可随时联系我们。”她放下纸。“随时，到哪一天为止？”']
 ]
 const gates=[
  ['Open the board meeting','召开董事会'],['Choose a candidate in Discovery or Deals','通过发现或交易选定候选药'],
  ['Enter Phase I','进入 I 期'],['Enter Phase II','进入 II 期'],['Enter Phase III','进入 III 期'],['Win approval','取得上市批准'],
  ['Launch your first product','首款产品上市'],['Close its first quarter on sale','完成上市后首季结算'],['Complete two quarters on sale','上市满两季'],
  ['Complete four quarters on sale','上市满四季'],['Reach the final six quarters of protection','进入专利保护的最后六季'],['Reach the last protected quarter','进入专利保护的最后一季']
 ]
 const mandates=[
  [['Give patients the records','让患者掌管记录'],['Transfer oversight to an independent patient council. It needs 4 Trust votes and quality of 92.','将监督权交给独立患者委员会。需公信力 4 票、质量 92。']],
  [['Guarantee lifelong follow-up','承诺终身随访'],['Commit future margins to a clinic network. It needs 4 Access and 4 Supply votes.','以未来利润支持诊所网络。需可及性和供应各 4 票。']],
  [['Back a staff buyout','支持员工收购'],['Keep the safety team and its budget under staff control. It needs 4 Control votes and no bridge loan.','员工接管安全团队及其预算。需自主权 4 票，且未用过桥融资。']]
 ]
 const endings=[
  [['The dark lab','熄灯的实验室'],['The money runs out before the first launch. Ren spends her last paid afternoon calling the hospitals. On the empty floor one lamp stays on until the last call ends.','首款药上市前资金耗尽。任医生在最后一个工作日下午逐一联系医院。空荡的楼层里，那盏灯一直亮到最后一通电话结束。']],
  [['The transfer list','移交清单'],['Creditors sell the brands. Ren negotiates a transfer of the follow-up line to the buyer. The first caller asks if she can still speak to the same nurse. The new operator has no names.','债权人出售品牌。任医生争取让买家接手随访热线。第一位来电者问能不能找原来的护士。新接线员手里没有名单。']],
  [['The empty chair','空椅子'],['Your company survives the patent cliff. You leave without a binding decision. At the next budget meeting the board votes to close the follow-up desk. Nobody has invited the volunteers.','公司挺过专利悬崖，你却没留下有约束力的决议。下次预算会上，董事会投票关闭随访热线。没人邀请志愿者。']],
  [['The right to correct','更正的权利'],['An independent council takes custody of the reporting rules. Its first chair is Lia. Her first correction changes two words in the old report. “No concerns” becomes “visit missed”.','独立委员会接管报告规则，小禾当选首任主席。她在旧报告上做的第一次更正，是把“无异常”改为“未随访”。']],
  [['A seat surrendered','让出的席位'],['The council refuses to certify the records. An outside monitor takes your seat, and Vale testifies in public. This time the missing visits appear on the first page.','委员会拒绝为记录背书。外部督导接替你的席位，韦总公开作证。这一次，漏访数据出现在第一页。']],
  [['Still on the line','电话有人接'],['The clinics keep their staff through the price collapse. Years later, Lia calls after a night shift. The nurse remembers her voice and asks if this is a good time to talk.','药价跳水，诊所保住了随访团队。多年后，小禾下完夜班打来电话。护士听出她的声音，先问她现在方不方便说话。']],
  [['Office hours','仅限工作时间'],['The fund pays for daytime clinics only. On her way home at dawn, Lia hears the old recorded greeting. She writes the opening hours beside the promise on her consent form.','基金只够维持日间门诊。凌晨下班路上，小禾又听到那段熟悉的自动语音。她在知情同意书的承诺旁写下了接听时间。']],
  [['The keys','交钥匙'],['The staff buy the business. Their first dividend hires a night nurse. On your last evening you leave the keys with her. She takes a call before you reach the lift.','员工买下公司，用首笔分红聘请夜班护士。离任当晚，你把钥匙递给她。你还没走到电梯，她已经接起了电话。']],
  [['A familiar voice','熟悉的声音'],['An investor outbids the staff. The recorded greeting still uses Ren’s voice, but the contract now pays the call centre for closing cases quickly. Lia asks for a copy of the new rules.','投资人出价超过员工。欢迎语仍是任医生的声音，合同却开始按结案速度给客服付费。小禾要求查看新规则。']]
 ]
 function tally(votes=[]){
  const counts={trust:0,access:0,supply:0,control:0}
  for(const [id,choice] of votes) counts[cases[id].options[choice][2]]++
  return counts
 }
 // Each of twelve slots draws one of three distinct historical parallels.
 function index(seed,votes){
  let code=seed>>>0
  for(const [id,c] of votes)code=(Math.imul(code,31)+id*7+c+1)>>>0
  return votes.length*3+code%3
 }
 // The oldest marketed drug takes priority. A later acquisition can carry on a
 // stalled or discontinued programme. Signed scenes retain the original name.
 function lead(s){
  return s.projects.reduce((a,p)=>!a||p.stage>a.stage||p.stage===a.stage&&p.age>a.age?p:a,null)
 }
 function available(s){
  const p=lead(s)
  if(!p)return 1
  if(p.stage<6)return [2,3,4,5,5,6][p.stage]
  return p.stage===7?12:p.age>=15?12:p.age>=10?11:p.age>=4?10:p.age>=2?9:p.age>=1?8:7
 }
 // Public review, direct recontact and disclosure, for each of the 3 possible agendas.
 const selected=(v,n,choices)=>!!v[n]&&v[n][1]===choices[v[n][0]%3]
 function inquiry(v){
  const outside=selected(v,2,[0,1,1]), traced=selected(v,3,[1,0,1]), disclosed=selected(v,7,[0,1,0])
  const risk=Number(!traced)+Number(!disclosed)
  return {outside,traced,disclosed,risk,charge:[0,2,5][risk],threshold:risk===2?5:4}
 }
 function view(s){
  const votes=s.minutes?.votes||[], n=votes.length, counts=tally(votes), choice=s.minutes?.mandate??null
  const active=s.status==='playing', ready=n<available(s)
  const ballot=n===12&&s.launches>=1&&choice===null
  const id=n<12?index(s.seed,votes):null
  const audit=inquiry(votes)
  if(n>=9&&s.minutes.review===undefined)audit.threshold=4 // Preserve existing v1.3 outcomes.
  return {votes,n,counts,choice,ready:ready&&active,ballot:ballot&&active,id,gate:gates[n],...audit}
 }
 function prescription(s,i){
  if(i<0)return ''
  const m=s.minutes
  if(i<(m?.votes.length||0))return m.drugs?.[i]||''
  const p=lead(s)
  return p?p.id+' · '+p.name:''
 }
 function scene(s,i){
  const m=s.minutes,v=m?.votes||[],{outside,traced,disclosed,risk}=inquiry(v)
  const prior=v[i-1], a=prior&&cases[prior[0]].options[prior[1]][2]
  let extra
  if(i===1)extra=a==='control'?['You kept control. Now the hospitals want guarantees.','你保住了自主权，医院要你拿出保障。']:['The hospitals want to know how you’ll fund the trial.','你的首轮表决为会议带来了一位外部伙伴。']
  if(i===2)extra=a==='access'||a==='trust'?['Your funding terms gave the clinics a voice.','你争取的资助条款让诊所有了发言权。']:['The board asks Ren to keep costs in check.','董事会要求任医生控制开支。']
  if(i===3)extra=outside?['Your independent panel gets a copy.','你设立的独立评议组收到了副本。']:['Only the site has the recording.','只有试验中心留着录音。']
  if(i===4)extra=traced?['Your follow-up team retrieves Lia’s note before the file closes.','按你的要求，团队在结案前找回了小禾的记录。']:outside?['Routine checks miss her call. Your outside reviewers flag it.','常规核查漏掉了电话，你请来的外部评审发现了问题。']:['Your routine checks missed the call. Lia sends Ren her emergency bill.','常规核查漏掉了来电，小禾把急诊账单寄给任医生。']
  if(i===5)extra=a==='trust'||a==='access'?['A patient group offers to check the other files.','患者组织愿意帮忙核对其他记录。']:['Vale asks for the cost of reopening the files.','韦总要先核算重查记录的开支。']
  if(i===6)extra=traced?['You can show a dated follow-up record.','你有注明日期的随访记录。']:['There is no timely callback on file.','记录里找不到及时回电的证据。']
  if(i===7)extra=a==='trust'||a==='access'?['The terms you offered brought buyers to the table.','你开出的条件吸引了买家。']:['Buyers are testing the limits of your terms.','买家开始试探你的底线。']
  if(i===8)extra=[
   ['Your follow-up and disclosure let Ren lead a public review.','你安排了追访并公开资料，任医生得以主持公开复核。'],
   disclosed?['Your disclosure exposes the missed callback. An outside auditor takes over.','你公开的资料证实无人及时回电。外部审计接手。']:['You kept the draft private. A nurse releases your dated callback log.','你没公开草稿，一名护士公布了有日期的回访记录。'],
   ['You left the call unchecked and the draft private. A whistleblower triggers a formal inquiry.','你没有追查来电，也没公开草稿。内部举报触发了正式调查。']
  ][risk]
  if(i===9)extra=a==='supply'?['The panel calls your operations chief first.','听证组首先传唤了运营总监。']:a==='control'?['Counsel asks who authorised the summary.','律师追问是谁批准了这份简报。']:['The hospitals put their own records on the table.','医院出示了自己的记录。']
  if(i===10)extra=disclosed?['Your published figures give her a case.','你公开的数据成了她的论据。']:['She has had to compile the figures herself.','她只好自己逐一汇总数据。']
  if(i===11)extra=a==='access'||a==='supply'?['Clinic directors come to defend your service plans.','诊所负责人到场支持你的服务计划。']:['Investors arrive with a competing offer.','投资人带来了另一份报价。']
  return beats[i].map((line,j)=>{
   const drug=prescription(s,i),last=prescription(s,i-1)
   const changed=i>1&&drug&&last&&drug!==last
   const bridge=changed?(j?'主力药已更换，随访系统仍是同一套。':'A new drug leads the portfolio. It shares the same reporting system. '):''
   const pre=i===0&&drug?(j?'董事会正在重审早期决定。':'The board reopens the original decisions. '):''
   const addon=extra?extra[j]:'', sep=j?'':' '
   return pre+bridge+([1,4,7,8,9,11].includes(i)?[addon,line]:[line,addon]).filter(Boolean).join(sep)
  })
 }
 function ending(s){
  if(s.status==='playing')return null
  if(s.status==='lost')return s.launches===0?0:1
  const {counts:c,choice,threshold}=view(s)
  if(choice===0)return c.trust>=threshold&&s.quality>=92?3:4
  if(choice===1)return c.access>=4&&c.supply>=4?5:6
  if(choice===2)return c.control>=threshold&&!s.bridge?7:8
  return 2
 }
 // Earlier editions unlocked files by time. Accept their valid history, but
 // never offer a new appointment before the actual project reaches its gate.
 function dateLimit(s,q){
  const cliff=s.mode==='cliff',rescue=s.mode==='rescue'
  const oldLaunch=q>=7?s.launches:cliff?1:q>=5?Math.min(1,s.launches):0
  const old=oldLaunch>=3?12:1+Math.floor((q-1)/2)+Number((cliff||q>=4)&&s.approvals>0)+Number(oldLaunch>0)+Number(q>=(cliff?7:17)&&s.expired>0)
  const marketed=cliff?1:rescue?5:7
  const age=cliff?q+9:q-marketed
  const possible=!s.collection.length?1:s.launches&&q>=marketed?age>=15?12:age>=10?11:age>=4?10:age>=2?9:age>=1?8:7:s.approvals&&q>=marketed-1?6:rescue||q>=3?5:4
  return Math.max(old,possible)
 }
 function valid(s){
  if(!Object.hasOwn(s,'minutes'))return true
  const m=s.minutes
  if(!m||!Array.isArray(m.votes)||!m.votes.length||m.votes.length>12)return false
  if('review' in m&&(m.votes.length<9||!Number.isFinite(m.review)||m.review<0||m.review>5||!Number.isInteger(m.review*10)))return false
  if('drugs' in m&&(!Array.isArray(m.drugs)||m.drugs.length!==m.votes.length||m.drugs.some(x=>x!==''&&!s.collection.includes(x))))return false
  let last=1,prior=[]
  for(const row of m.votes){
   if(!Array.isArray(row)||row.length!==3)return false
   const [id,c,q]=row
   if(!Number.isInteger(q)||q<last||q>s.quarter||![0,1].includes(c)||id!==index(s.seed,prior))return false
   if(s.status!=='playing'&&q===s.quarter||prior.length>=dateLimit(s,q))return false
   last=q;prior.push(row)
  }
  return m.mandate===null||(m.votes.length===12&&s.launches>=1&&[0,1,2].includes(m.mandate))
 }
 // If there is no spare cash, the insurer takes the balance of the review fee.
 const audit=(s,state,cost)=>state.n===8?Math.min(state.charge,Math.max(0,Math.round((s.cash-cost)*10)/10)):0
 function choose(s,id,c,book,note){
  const state=view(s)
  if(!state.ready||state.id!==id||![0,1].includes(c))return false
  const [en,zh,axis,cost]=cases[id].options[c]
  if(cost>s.cash)return false
  const charge=audit(s,state,cost)
  if(cost)book(s,'other',-cost)
  if(charge)book(s,'other',-charge)
  if(state.counts[axis]===1){
   if(axis==='control')book(s,'finance',5)
   if(axis==='supply')s.capacity+=2
   if(axis==='trust')s.quality=Math.min(100,s.quality+3)
  }
  s.minutes??={votes:[],mandate:null}
  s.minutes.drugs??=s.minutes.votes.map(()=>'')
  s.minutes.drugs.push(prescription(s,state.n))
  s.minutes.votes.push([id,c,s.quarter])
  if(state.n===8){
   s.minutes.review=charge
   note(s,'Independent review · $'+charge+'M','独立复核 · $'+charge+'M')
  }
  const spent=cost?' −$'+cost+'M':''
  note(s,'Board · '+en+spent,'董事会 · '+zh+spent)
  return true
 }
 function sign(s,c,note){
  if(!view(s).ballot||![0,1,2].includes(c))return false
  s.minutes.mandate=c
  note(s,'Legacy · '+mandates[c][0][0],'最终决议 · '+mandates[c][0][1])
  return true
 }
 return {view,ending,valid,choose,sign,tally,axes,names,chapters,beats,cases,mandates,endings,scene,prescription,audit,inquiry,gates}
})()
if(typeof module!=='undefined')module.exports=PFStory
