# How to play · 玩法与规则

[Play online · 在线游玩](https://dennis-nmlee.github.io/pharma-foundry/) · [README](../README.md) · [Simulation source · 模拟引擎](../engine.js)

**All companies, indications and compounds are fictional.** Monetary values, evidence points, probabilities, time, market access and patent rules are invented for play. This game provides no medical, business or investment advice. It uses no real patient records.

**企业、适应症和候选项目均为虚构。** 金额、证据点数、概率、时间、市场准入和专利规则都为游戏设定，不代表行业基准，不构成医疗、商业或投资建议。游戏不使用真实患者资料。

## Your opening · 如何开局

1. Compare the three leads. Luma drift has steadier odds. Orin echo offers more potential demand. A rare Vesper haze lead is available on the opening draw.
2. Fund one study, then press **Next quarter**. A study ties up a team. Another team can start something else, but the most expensive studies come later.
3. Aim for at least one extended study. A standard programme with no bonuses produces only 71 evidence against the required 76.
4. Read the news before each close. An expiring award can pay for the next study. Once a product starts earning, commission its successor while the patent still protects revenue.

先比较三个项目。流光症研发相对稳定，星回症市场较大，开局的暮霭症项目至少为稀有级。资助首项研究后点击**下一季**。研究会占用一个团队，另一个团队能并行工作，但需为后期研究保留现金。建议至少进行一次深入研究。没有加成时，四次常规研究只能获得 71 点证据，申报需 76 点。每次结算前查看动态，及时领取限时奖励。第一款产品开始销售后，趁专利仍有效尽早研发下一代产品。

| Scenario / 场景 | Initial conditions / 初始条件 |
|---|---|
| Founder / 创始人 | $120M, two teams, no products / 两个团队，从零开始 |
| Turnaround / 绝境重生 | $42M, a Phase III candidate with 59 evidence / 接手证据 59 点的 III 期项目 |
| Patent cliff / 专利悬崖 | $48M, one marketed product with six protected quarters left / 一款在售产品，专利保护还剩六季 |
| Daily / 每日挑战 | UTC date seed, $96–112M, initial research and market bonuses, no legacy bonus / 按 UTC 日期生成，同日同起点，带有研究和市场加成，无传承加成 |

Tap the campus date to preview the current close. The balance includes committed spending, overhead, sales, production and revenue shares. The preview leaves research outcomes and random draws untouched. A negative balance triggers a second decision. Check the available grant, bridge funding or News award before accepting a loss. Closing with exactly zero keeps the company running.

点击园区日期可预览结算现金，包括已投入的费用、固定开支、销售、生产成本及分成。预览不会改变研究结果或随机序列。若预计结算现金为负，系统会要求再次确认。可先查看科研资助、过桥融资或动态奖励。现金刚好为零仍可继续经营。

## The Missing Week · 消失的一周

**Play story** opens the first vote. There are three possible cases at each decision. The campaign seed and your previous choices determine which case you face. Reading and voting leave the clock and trial draws untouched. The most advanced drug leads the story. You can stop a project or license a later-stage candidate. The reporting system is shared across the company. Earlier decisions retain the product you had then. A later-stage start lets you revisit earlier decisions.

点**进入剧情**开启表决。每次由种子和先前表决从三个议题中选出一个。阅读和表决不消耗季度，也不改变研究随机数。剧情跟随进度最快的药品，可终止项目或引进后期候选药。全公司共用随访系统，已签纪要保留当时的项目。后期场景可回顾早期决定。

| Chapter / 章节 | First vote / 第一次表决 | Second vote / 第二次表决 |
| --- | --- | --- |
| Discovery / 新药发现 | First meeting / 首次会议 | Choose a lead / 选定项目 |
| Clinical trials / 临床试验 | Phase I / I 期 | Phase II / II 期 |
| Review / 注册审评 | Phase III / III 期 | Approval / 获批 |
| Launch / 上市 | First launch / 首次上市 | First sales quarter closed / 上市满一季 |
| Safety / 上市后监测 | Two quarters on sale / 上市满两季 | Four quarters on sale / 上市满四季 |
| Patent expiry / 专利到期 | Six protected quarters left / 保护期剩六季 | Last protected quarter / 保护期最后一季 |

The fourth vote decides whether to trace Lia’s call. The eighth decides whether to publish Vale’s draft. Do both and Ren leads an open review with no extra fee. Do one and an outside review costs up to $2M. Do neither and a whistleblower triggers an inquiry costing up to $5M. The ninth vote shows the total including the review. Insurance takes any review cost beyond available funds. The ledger records what you pay under Other costs.

第四票决定是否追查小禾的来电，第八票决定是否公开韦总的草稿。两项都做，任医生主持公开复核，无额外费用。只做一项，外部复核费最多 2 百万。两项都不做，内部举报触发调查，费用最多 5 百万。第九票显示含复核费的总价，复核费超出可用现金的部分由保险承担。实际支出计入其他成本。

| Second vote in each category / 每项累计第二票 | One-time change / 一次性变化 |
| --- | --- |
| Trust · 公信力 | +3 quality up to 100 / 质量 +3，最高 100 |
| Access · 可及性 | Each broad plan gains 1k potential demand before ramp and patent effects / 每款普惠产品增加 1 千潜在需求，再计上市及专利系数 |
| Supply · 供应 | +2k plant capacity, with normal recurring overhead / 产能增加 2 千，照常计入固定开支 |
| Control · 自主权 | $5M funding, excluded from sustainable cash flow / 获得 5 百万融资，不计入可持续现金流 |

After 12 votes and at least one launch, sign one of three charters. The charter is binding. The game checks the conditions at the successful close. Independent oversight needs four Trust votes and quality of 92. Lifelong follow-up needs four Access and four Supply votes. Staff ownership needs four Control votes and no bridge financing. A whistleblower inquiry raises the Trust and Control thresholds to five. Saves that passed this point before version 1.4 retain their original thresholds. Missing a condition gives a different outcome for that charter. Finishing unsigned or running out of cash before or after launch accounts for the other three endings.

完成 12 次投票且至少有一款产品上市，即可选择三项决议之一，签署后无法更改。胜利结算时，独立患者委员会需要公信力至少 4 票且质量至少 92，终身随访需要可及性和供应各至少 4 票，员工持股需要自主权至少 4 票且未使用过桥融资。若因举报触发调查，公信力和自主权的门槛各升至 5 票。旧版已通过该节点的存档沿用原门槛。未达条件会触发该项决议的另一结局。未签署就获胜、上市前破产和上市后破产另有三个结局。

## Development · 研发

All costs below use millions of fictional dollars. A quarter is one turn. Time stops between turns. New leads cost $4M, $6M or $8M by rarity. The discovery pool refreshes every six quarters and replaces a selected card immediately. Keep up to five unfinished projects. Stopping one permanently frees its slot and any assigned team. Sunk costs remain spent.

下表金额单位为百万虚拟货币。每回合一季，回合之间时间暂停。普通、稀有和卓越级项目分别花费 4、6、8。选中的卡牌会立即补位，全部候选卡每六季刷新一次。最多同时保留五个未上市项目。终止项目会释放名额和所占团队，已花费用不退。

| Stage / 阶段 | Standard cost / 常规费用 | Quarters / 季数 | Base chance / 基础成功率 | Evidence / 证据 | Extended surcharge / 深入研究加价 |
|---|---:|---:|---:|---:|---:|
| Preclinical · feasibility, selectivity and safety / 临床前可行性、选择性及安全性 | 3 | 1 | 89% | 16 | 2 |
| Phase I · safety profile / I 期安全性 | 5 | 2 | 85% | 17 | 2 |
| Phase II · early signal / II 期初步获益信号 | 9 | 2 | 72% | 18 | 3 |
| Phase III · confirmation / III 期确证 | 15 | 3 | 79% | 20 | 4 |

The card displays the final odds at commitment. Add the lead's aptitude, two points per approval in that field (up to six), applicable upgrades and any research award. An extended study takes one extra quarter, adds ten percentage points and earns eight extra evidence on success. All core study odds cap at 98%. Each successful study also has a 12% chance of four breakthrough evidence.

The inherited Patent cliff approval contributes expertise immediately. Research focus adds four percentage points to newly started studies for up to four quarters. Accepting it tops up the remaining duration to four. It is unavailable if four or more quarters already remain.

专利悬崖开局已获批的产品会立即计入领域经验。集中研发使新启动的研究成功率提高四个百分点，领取时将剩余时间补至四季。剩余时间已有四季或以上时，此选项不可用。

An inconclusive study gives no evidence. Redesign the study at 60% of its selected cost rounded up, with nine extra percentage points per unsuccessful attempt at this stage, capped at 18. Earlier stages never need repeating. A $7M partnership adds two evidence per future successful core study.

The reviewer requires four passed stages, at least 76 evidence and quality of 80. If short, answer questions with a $4M, two-quarter evidence update worth ten points. File for $5M and one quarter. A cleared dossier receives approval when review ends. Funding cannot waive the rules. Inherited and licensed assets arrive with previous stages credited.

面板显示立项时的最终概率。成功率包含候选项目特性、同领域每次获批带来的 2 个百分点加成（最多 6）、科技和限时研究奖励。深入研究多用一季，成功率增加 10 个百分点，通过后额外获得 8 点证据。四个主要研究阶段的成功率上限为 98%。每次通过还有 12% 的机会取得突破，额外获得 4 点证据。

结果不明确时不增加证据。重做费用按本次所选研究类型的 60% 向上取整，同一阶段每次受挫增加 9 个百分点，最多 18。已经通过的阶段无需重做。投入 7 与研究所合作，以后每次主要研究通过可额外获得 2 点证据。

独立审评要求四阶段全部通过、证据至少 76、质量至少 80。证据不足时花费 4，用两季补充 10 点证据。申报费用为 5，审评为一季，结束时符合条件即获批。资金无法绕过标准。接手或引进的项目已通过前序阶段。

## Market access and supply · 准入与供应

Prepare education ($3M), distribution ($3M), and 4k launch packs ($4M and one quarter, reserving 4k production capacity). Choose access before launch. The first plan is free, each change costs $3M. A launch can ship during its first quarter.

上市前投入 3 用于教育、3 用于配送，另花费 4 生产首批四千份库存，耗时一季并占用四千产能。首次选择准入方案免费，后续每次更改花费 3。上市当季即可供货。

| Plan / 方案 | Share of potential demand / 潜在需求比例 | Sales per 1k shipped / 每千份销售额 |
|---|---:|---:|
| Broad · full reimbursement / 普惠覆盖 | 100% | $1.5M |
| Shared · co-pay / 共付覆盖 | 78% | $1.8M |
| Regional · contract / 区域准入 | 54% | $2.1M |

Demand equals potential plus approved extensions and the current market modifier, multiplied by the access share, launch ramp and patent multiplier. Round to the nearest thousand, at least 1k. The first two quarters receive 60% and 80% of normal demand. From quarter three the full market is available. Six-quarter market windows can add 3k potential or remove 2k in one field.

After sixteen selling quarters, generic competition reduces price to 52% of the original and demand to 55%. Four quarters later demand drops to 30%. A reviewed new format costs $8M and two quarters for 2k more potential. A new indication requires a separate $14M, three-quarter study and review with an 82% pass chance for 4k more potential. Both require the same quality and evidence thresholds. Neither resets the patent clock. An additional indication builds expertise but diversification is counted by original launch field.

The plant starts at 10k per quarter. Expansion adds 6k for $12M. It manufactures against current orders after using available stock. A chosen priority product goes first, then older projects. Launch stock reservations reduce available capacity. The forecast upgrade uses spare capacity after orders to build buffers. Unfilled demand counts against lifetime reliability. Reach counts coverage each quarter, including repeats.

**Example.** A mature product with 10k potential, shared coverage and no modifiers draws 8k orders. From zero inventory, shipping 8k yields $14.4M sales and costs $4.8M to produce. At $2M overhead and no royalties or other expenses, cash rises $7.6M.

需求量以潜在市场加上获批扩展与市场变化为基础，再乘准入、上市爬坡和专利系数。按千份四舍五入，最低一千份。前两季分别达到正常需求的 60% 和 80%，第三季起达到正常水平。六季的市场窗口可让某领域潜在需求增加三千或减少两千。

销售满十六季后，仿制竞争使价格降至原来的 52%，需求降至 55%。四季后需求进一步降至 30%。新剂型花费 8，审评两季，通过后潜在需求增加两千。新适应症另需花费 14，用三季独立研究与审评，通过率 82%，通过后潜在需求增加四千。两者都须满足证据和质量门槛，也不会重置专利期。新适应症可以积累经验，领域多样性按产品原上市领域计算。

工厂初始每季产能一万。投入 12 可增加六千。优先使用库存，再按订单生产。优先供货产品先分配产能，其余按立项先后分配。首批备货占用产能。需求预测升级只用满足当期订单后的剩余产能补充安全库存。缺货影响累计供货率。覆盖按季累计，包含重复人次。

**示例**　成熟产品的潜在市场为一万份，采用共付覆盖且无其他修正，需求为八千。若期初无库存，销售额为 14.4，生产成本为 4.8。固定开支为 2 且没有分成或其他支出时，本季现金增加 7.6。

The access panel distinguishes first-quarter orders from mature demand. The forecast includes known changes such as a qualifying format review finishing this turn or launch intelligence coming online. A trial that still needs a successful roll and future market events remain uncertain. Compare plans using the exact unit price. For example, shared coverage after expiry pays $0.936M per 1k units.

准入面板区分上市首季订单与成熟期需求。预测纳入本季确定完成的合规剂型审评或上市洞察升级。仍需随机判定的研究和未来市场事件不计入。比较方案时可查看精确单价，例如专利到期后共付方案每千份销售额为 $0.936M。

## Financing and transactions · 财务与交易

Spend when you commit. At each close, the engine pays operating costs, ships products, resolves work and upgrades, then checks cash and goals. Amounts are rounded to the nearest $0.1M before posting. Halfway amounts round up in magnitude. For example, 18% of $7.5M posts as a $1.4M charge. Existing ledger entries keep their original values. The last quarter's net change includes financing. The four-quarter sustainability test excludes financing.

- Net cash change = sales + funds received − R&D − overhead − production − royalties − other spending.
- Overhead = 1.6 + 0.8 × extra teams above two + 0.06 × extra capacity above 10k measured in thousands + 0.005 × quality. Hire a team for $9M, up to eight total. Spend $8M to add six quality, capped at 100.
- Normal production costs $0.6M per 1k. Runway divides cash by recent recurring net burn before new investments. An infinity symbol means the observed operating margin covers costs. Future patents, orders and investment can change that.
- At $70M cash or less, collect a one-time $22M grant. At $30M or less, accept $36M once in exchange for 12% of all future sales. Limited awards appear every six quarters for three turns, offering $5M or an operating benefit.
- A Phase II asset is available on an eight-quarter offer cycle. Pay $2M for due diligence to reveal integration costs of $0M, $4M, $8M or $12M on top of a $23–31M valuation. Acquisition brings one team. A license brings no team. Pay $8M now, $6M at launch and 18% of sales, or negotiate $3M now, $13M at launch and 22% of sales. Bridge and licensing shares add together.

决定投入时立即付款。季末顺序为扣除运营成本、供货销售、结算研究与升级、检查现金和目标。入账金额按绝对值四舍五入至 0.1。例如 7.5 的 18% 按 1.4 扣款。旧账目保留原值。上季净变动包括融资，四季可持续经营考核扣除融资。

- 现金净变动 = 销售 + 融资和资助 − 研发 − 固定开支 − 生产 − 分成 − 其他支出。
- 固定开支 = 1.6 + 0.8 × 超出两个的团队数 + 0.06 × 超出一万的产能千份数 + 0.005 × 质量。花费 9 组建团队，最多八个。花费 8 使质量增加 6，上限 100。
- 常规生产每千份成本为 0.6。可维持季数按现金除以近期经营净消耗估算，未计新投资。无穷符号表示当前经营收入足以覆盖运营开支，专利、订单与投资仍会改变结果。
- 现金不超过 70 时可一次性领取 22 的科研资助。不超过 30 时可一次性融资 36，代价是支付未来全部销售额的 12%。每六季出现一次为期三季的奖励，可选择 5 的现金或运营加成。
- II 期资产交易以八季为周期。先支付 2 开展尽调，确认估值 23–31 之外还需 0、4、8 或 12 的整合成本。收购增加一个团队。许可引进不含团队。可选首付 8、上市付 6、销售分成 18%，或协商首付 3、上市付 13、销售分成 22%。过桥融资和许可分成叠加。

## Hospital continuity fund · 医院保供基金

Complete two votes and launch a product to unlock the offer in **Deals**. The inherited Patent cliff product counts. The deposit is booked to Other costs at signature. Fulfilment uses actual shipments divided by all orders for the current quarter. Campaign-wide reliability is a separate metric.

| One bid per era / 每时代一次 | Deposit / 保证金 | Requirement in each of three quarters / 连续三季目标 | Funding / 资助 |
| --- | ---: | --- | ---: |
| Supply / 保供 | $2M | At least 90% and 1k shipped / 供货率至少 90%，实际发货至少 1 千份 | $6M |
| Access / 普惠保供 | $4M | 100% and at least one broad product shipped / 供货率 100%，且有普惠产品实际发货 | $12M |

The signing quarter counts as the first. One missed target or closing the era early ends the contract without payment. All three successful closes earn a single funding payment at the third close. This includes the deposit and is excluded from the four-quarter operating goal. Review the sales forecast again after changing a plan or reserving capacity.

完成两次表决并有产品上市，即可到交易中投标，专利悬崖的继承产品也计入。签约当季开始，按各季实际发货量与全部订单量之比判定。任一季失约或时代提前结束，将损失保证金，且不能再次投标。三季达标后一次性收到含保证金的资助，该款不计入四季经营目标。

## Compare moves · 经营推演

Open the quarter date or Boardroom. The baseline is cash after closing without a further purchase. Each alternative assumes only that move, then the same close. It includes the impact on demand, supply, royalties and any qualifying hospital funding. Forecasts expose no future trial results. Selecting an alternative opens the regular decision page for review.

点日期或董事会进入经营推演。基准为不再追加决策时的季末现金。每项方案只模拟执行该项后立即结算，包括需求、供货、分成及当季可能获得的医院保供资助。点击方案只会打开相应操作页面，不会自动扣款。

## Upgrade tree · 科技树

One upgrade can be underway at a time. Benefits apply once installed. Committed studies retain their original terms.  
同一时间只能建设一项科技。完成后开始生效，已经启动的研究仍按原条件执行。

| ID | Investment / 科技 | Requires / 前置 | $M | Q / 季 | Effect / 效果 |
|---|---|---|---:|---:|---|
| D1 | AI target discovery / AI 靶点发现 | — | 7 | 1 | Discovery −$2M / 发现成本减 2 |
| D2 | High-throughput screening / 高通量筛选 | D1 | 10 | 2 | Keep higher of two rarity draws / 两次抽取保留较高稀有度 |
| D3 | Computational chemistry / 计算化学 | D1 | 9 | 2 | Preclinical +5 points / 临床前成功率加 5 个百分点 |
| D4 | Predictive toxicology / 预测毒理学 | D3 | 12 | 2 | Phase I +4 points and +6 evidence / I 期成功率加 4 个百分点，证据加 6 |
| E1 | Digital trial operations / 数字化临床运营 | — | 13 | 2 | Phase III −1Q / III 期缩短一季 |
| E2 | Clinical data quality / 临床数据质控 | E1 | 12 | 2 | +3 evidence in each clinical phase / 每一临床阶段证据加 3 |
| E3 | Real-world evidence / 真实世界证据 | E2 | 14 | 2 | New indication −$6M and −1Q / 新适应症节省 6 和一季 |
| E4 | Regulatory document AI / 智能注册文档 | E1 | 10 | 2 | Filing −$3M and response −1Q / 申报节省 3，答疑缩短一季 |
| O1 | Automated quality control / 自动化质控 | — | 10 | 1 | +6 quality up to 100 / 质量加 6，最高 100 |
| O2 | Smart plant and maintenance / 智能生产与预测维护 | O1 | 15 | 2 | +4k capacity and $0.5M per 1k / 产能加四千，每千份生产成本降至 0.5 |
| O3 | Demand forecasting / 需求预测 | O1 | 11 | 2 | Next-quarter estimate and up to 2k buffer / 下季预测，备货最多两千 |
| O4 | Launch intelligence / 上市洞察 | O3 | 14 | 2 | Immediate full demand / 跳过上市爬坡期 |
| P1 | Portfolio risk optimisation / 组合风险优化 | — | 11 | 2 | Repeat cost drops from 60% to 45% before rounding / 重做成本由 60% 降至 45%，再向上取整 |
| P2 | Precision research / 精准医学研究 | P1 | 19 | 3 | Phase II–III +4 points per other field with experience, max +8 / II–III 期每个有经验的其他领域加 4 个百分点，最多 8 |

## Finishing an era · 完成时代

A negative balance at quarter close ends the campaign. Meet all seven conditions together at a close to win. The first six track three launches, two original fields, one expired patent, quality ≥90, cumulative shipments ≥90% of orders, and at least 140,000 coverage units with a broad plan active. The seventh requires at least $40M cash and positive aggregate net cash flow over four completed quarters after subtracting funds received.

Score rewards coverage up to 650k, approvals, launches, quality improvements, reliability, breakthroughs and upgrades. The time bonus is 600 minus six per completed quarter, with a minimum of zero. The report identifies the last quarter actually closed. Each completed era adds $5M to the next starting reserve up to $25M, except in the daily challenge. New games replace the local campaign. Resetting all progress clears accumulated rewards too.

季末现金为负即告失败。需在同一次季末检查中同时完成七项目标。前三项为三款产品上市、覆盖两个原始领域、经历一次专利到期。其余四项为质量至少 90、累计供货率至少 90%、累计覆盖至少 14 万人次且有一款产品采用普惠方案、现金至少 40 且最近四个完整季度扣除融资和资助后的合计现金净变动为正。

得分奖励累计覆盖（最高计 65 万）、获批、上市、质量提升、供货率、突破和科技升级。越早完成时代，时间奖励越高，最高 600 分，每完成一季递减 6 分，最低为零。总结显示最后实际结算的季度。每完成一个时代，未来初始资金增加 5，上限 25，每日挑战除外。新游戏会替换本机存档。重置全部进度也会清除累积奖励。

After a loss, **Try again** starts the same scenario with the original seed. Selecting Daily in the scenario menu uses the UTC date shown there, even if midnight passes during confirmation. Reopen the menu to see the new day.

失败后点击**重新挑战**，会使用原来的随机种子重开同一场景。选择每日挑战时按菜单显示的 UTC 日期开局，确认期间跨过零点也不变。重新打开菜单可查看新一天的挑战。
