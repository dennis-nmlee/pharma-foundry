/* The Seventeenth Stop. Fictional, bilingual board minutes.
   All case selection is independent of the clinical and market random stream. */
'use strict'
const PFStory = (() => {
 const cases = typeof module!=='undefined' && module.exports ? require('./cases.js') : PFCasebook
 const axes=['trust','access','supply','control']
 const names=[['Trust','公信力'],['Access','可及性'],['Supply','供应'],['Control','自主权']]
 const chapters=[
   ['The yellow copies','黄色复写联'],['The witness list','证人名单'],['One signature','一处签名'],
   ['A perfect quarter','完美的一季'],['The last ferry','末班渡轮'],['The seventeenth stop','第十七站']
 ]
 const beats=[
   ['At your first board meeting, a junior archivist sets a biscuit tin on the table. Inside are yellow dispatch slips from a defunct clinic network. Each bears a pencilled 17. Your company has just inherited its contracts.',
    '第一次董事会上，年轻的档案员放下一只饼干铁盒。里面是已停办诊所网络的黄色发货复写联，每张都用铅笔写着“17”。今天起，你的公司接手了它的合同。'],
   ['The finance chief calls it an old route code. The archivist slides over a map. Sixteen routes. On the back of the last slip someone wrote, “Ask who signs for the rain.”',
    '财务总监说那是旧线路代码。档案员递来地图，一共只有十六条线。最后一张单背面写着：“下雨的时候，谁签收？”'],
   ['The medical director finds a second set of initials on every slip. The same people who recruited volunteers at island clinics also signed for the deliveries. One agrees to meet you.',
    '医学总监在每张单上找到第二组签名缩写。负责在岛上诊所招募志愿者的人，竟然也签了收货单。其中一人答应见你。'],
   ['A retired nurse puts a wet envelope on the table. “I signed when the van reached the harbour. There was still an hour of water between that van and us.”',
    '退休护士将一个潮湿的信封放在桌上。“货车到港，我就签字。可从码头到我们这里，还隔着一个小时的水路。”'],
   ['The factory director brings two clocks from the old depot. One stopped at dispatch. The other stopped when a clinic called back. Only the first time ever reached the board.',
    '厂长从旧仓库搬来两只计时钟。第一只在发货时停下，第二只在诊所回电后停下。董事会从来只见到第一个时间。'],
   ['The archivist holds a carbon copy against the glass. A second line appears under the signature. “Responsible until receipt.” The initials belong to the finance chief sitting opposite you.',
    '档案员把复写联举到窗前。签字下透出一行字：“负责至实际签收。”缩写属于坐在你对面的财务总监。'],
   ['He opens his briefcase. Years ago he financed the ferry privately after procurement cut the route. He counted deliveries at the harbour to keep the contract alive. The annual report called that quarter flawless.',
    '他打开公文包。多年前，采购部门砍掉了渡轮预算，他便自掏腰包付船费。为了保住合同，他把到港当作送达。年报称那一季履约完美。'],
   ['The payer wants the same measure in your next contract. A harbour scan earns full payment. The nurse sends a photograph of a jetty with nobody on it.',
    '支付方希望新合同沿用这个指标。码头扫码即可全额结算。护士却发来一张照片，栈桥上空无一人。'],
   ['A storm shuts the crossing. The factory director has room for one extra manifest. On a conference call the island clinics start reading out dates. Every date is a missing receipt.',
    '暴雨封航。厂长手里只剩一份加急运单。电话会上，岛上各诊所开始逐一报出日期。每个日期，都对应一张缺失的回执。'],
   ['The archivist finally tells you why she kept the tin. As a child, she waited on the jetty with her father. He was the ferryman. His handwritten 17 meant one more stop after the official sixteen.',
    '档案员终于说出了留下铁盒的原因。小时候她跟父亲一起在栈桥边等货。父亲就是摆渡人。他写的“17”，是十六个正式站点之外的最后一站。'],
   ['A bidder arrives with a clean set of accounts and a condition. Close the archive before the deal. The nurse asks for one page of the new contract, the page that defines delivery.',
    '收购方带来一本干净的账册，唯一条件是成交前封存档案。护士只向你要新合同里的一页，写着如何定义“送达”的那页。'],
   ['At dawn the board meets at the harbour. The archivist lays out a blank yellow slip. “If you put the island on the books today, who will still be responsible when your patent runs out?”',
    '黎明，董事会在港口召开。档案员放下一张空白的黄色复写联。“今天若把海岛正式写进账里，等专利到期，还有谁来负责？”']
 ]
 const mandates=[
   [['Open the records','公开账册'],['Publish the dispatch gap. Four Trust votes and quality of 92 give the clinics an independent audit office.','公开配送缺口。公信力达 4 票且质量达 92，诊所可成立独立审计室。']],
   [['Fund the crossing','保障渡运'],['Make the island a formal stop. Four votes each in Access and Supply secure a year-round service.','将海岛列为正式站点。可及性和供应各达 4 票，可保障全年通航。']],
   [['Keep the concession','保留经营权'],['Seek staff ownership. Four Control votes and no bridge loan keep the route in employee hands.','争取员工持股。自主权达 4 票且未使用过桥融资，员工可保有航线。']]
 ]
 const endings=[
  [['The locked gate','落锁的大门'],['Before the first launch, the liquidator cuts power to the campus. The nurse retrieves the tin at auction. At the jetty the archivist is already writing down the names of the clinics that still call.','首款产品上市前，清算人切断园区电源。护士在拍卖会上买回铁盒。栈桥上，档案员仍在记录打来电话的诊所。']],
  [['The handover','交接清单'],['The last payroll clears. Creditors take the brands. A rival agrees to continue deliveries only after the nurse hands over a stack of signed receipts. The next van carries someone else’s badge.','最后一笔工资付清，债权人接收了品牌。护士交出一叠签收回执，同行才答应继续配送。下一辆货车印着别家的标记。']],
  [['The sealed archive','封存的档案'],['The company survives its first patent cliff. At the ceremony the successor finds a tin under the lectern. Your board ended its term without deciding who would sign at the seventeenth stop.','公司挺过了第一次专利悬崖。交接典礼上，继任者在讲台下找到铁盒。你的董事会任期已满，第十七站由谁签收，仍未表决。']],
  [['The second clock','第二只钟'],['The archivist opens a clinic-led audit office. Its first report corrects years of harbour scans. At the next board meeting the second clock runs until the nurse calls. This time the directors wait.','档案员主持的诊所审计室开门了。首份报告更正了多年的码头记录。下一次董事会上，第二只钟一直走到护士打来电话。这一次，董事们等到了最后。']],
  [['The public hearing','公开听证'],['Your disclosure brings an external supervisor. The finance chief takes the witness chair and gives up his seat. Next winter, a public register records every crossing, including the cancelled ones.','公开账目后，外部督导进驻。财务总监坐上证人席，交出董事席位。次年冬天，每一班渡轮都在公示册里，停航的也算。']],
  [['The winter ferry','冬季渡轮'],['A second crew keeps the ferry running after the tourist season. On the first winter crossing a girl in a yellow coat signs the manifest in the clinic office. Her father used to make this trip for free.','第二班船员让渡轮在淡季继续运营。冬天首航，一位穿黄衣的姑娘在诊所签下运单。过去，她的父亲常常免费跑这一趟。']],
  [['The seasonal line','季节航线'],['The island wins a place on the map, with summer sailings only. At the annual meeting the nurse sets an empty chair beside the board. She has booked it for the first winter passenger.','海岛终于出现在地图上，却只在夏季通航。年会上，护士在董事会旁放了一把空椅子。她把它留给冬天的第一位乘客。']],
  [['The crew buyout','船员收购'],['The staff fund buys the concession. Its first dividend pays for a relief skipper. The finance chief takes the early ferry as a passenger, buys a ticket and asks for a receipt.','员工基金买下经营权。第一笔分红聘来了替班船长。财务总监第一次以乘客身份坐早班船，买了票，还要了一张收据。']],
  [['The licence plate','新的车牌'],['A holding company wins the concession and licenses the old logo back to you. Everything looks the same until the archivist turns over a slip. The right to set the timetable now belongs to a distant board.','控股公司拿到经营权，又把旧标识授权给你。直到档案员翻过单据，变化才显现出来。决定班次的权力，已交给远方的董事会。']]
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
 function available(s){
  return s.launches>=3?12:Math.min(12,1+Math.floor((s.quarter-1)/2)+Number(s.approvals>0)+Number(s.launches>0)+Number(s.expired>0))
 }
 function view(s){
  const votes=s.minutes?.votes||[], n=votes.length, counts=tally(votes), choice=s.minutes?.mandate??null
  const active=s.status==='playing', ready=n<available(s)
  const ballot=n===12&&s.launches>=1&&choice===null
  const id=n<12?index(s.seed,votes):null
  const due=Math.max(1,1+2*(n-Number(s.approvals>0)-Number(s.launches>0)-Number(s.expired>0)))
  return {votes,n,counts,choice,ready:ready&&active,ballot:ballot&&active,id,due}
 }
 function ending(s){
  if(s.status==='playing')return null
  if(s.status==='lost')return s.launches===0?0:1
  const {counts:c,choice}=view(s)
  if(choice===0)return c.trust>=4&&s.quality>=92?3:4
  if(choice===1)return c.access>=4&&c.supply>=4?5:6
  if(choice===2)return c.control>=4&&!s.bridge?7:8
  return 2
 }
 function valid(s){
  if(!Object.hasOwn(s,'minutes'))return true
  const m=s.minutes
  if(!m||!Array.isArray(m.votes)||!m.votes.length||m.votes.length>available(s)||m.votes.length>12)return false
  let last=1,prior=[]
  for(const row of m.votes){
   if(!Array.isArray(row)||row.length!==3)return false
   const [id,c,q]=row
   if(!Number.isInteger(q)||q<last||q>s.quarter||![0,1].includes(c)||id!==index(s.seed,prior))return false
   // Reject votes in the unplayed quarter and impossible early unlocks.
   if(s.status!=='playing'&&q===s.quarter)return false
   const inherited=s.mode==='cliff'
   const earliest={quarter:q,approvals:inherited||q>=4?s.approvals:0,
    launches:q>=7?s.launches:inherited?1:q>=5?Math.min(1,s.launches):0,
    expired:q>=(inherited?7:17)?s.expired:0}
   if(prior.length>=available(earliest))return false
   last=q;prior.push(row)
  }
  return m.mandate===null||(m.votes.length===12&&s.launches>=1&&[0,1,2].includes(m.mandate))
 }
 function choose(s,id,c,book,note){
  const state=view(s)
  if(!state.ready||state.id!==id||![0,1].includes(c))return false
  const [en,zh,axis,cost]=cases[id].options[c]
  if(cost>s.cash)return false
  if(cost)book(s,'other',-cost)
  if(state.counts[axis]===1){
   if(axis==='control')book(s,'finance',5)
   if(axis==='supply')s.capacity+=2
   if(axis==='trust')s.quality=Math.min(100,s.quality+3)
   // The access effect is consumed in the shared demand calculation.
  }
  s.minutes??={votes:[],mandate:null}
  s.minutes.votes.push([id,c,s.quarter])
  const spent=cost?' −$'+cost+'M':''
  note(s,'File 17 · '+en+spent,'17 号档案 · '+zh+spent)
  return true
 }
 function sign(s,c,note){
  if(!view(s).ballot||![0,1,2].includes(c))return false
  s.minutes.mandate=c
  note(s,'Charter · '+mandates[c][0][0],'最终决议 · '+mandates[c][0][1])
  return true
 }
 return {view,ending,valid,choose,sign,tally,axes,names,chapters,beats,cases,mandates,endings}
})()
if(typeof module!=='undefined')module.exports=PFStory
