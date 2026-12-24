# Campaign checks · 经营模拟测试

The base comparison leaves the optional story file unopened. Its outcomes in version 1.2 match version 1.1. Story-active runs are reported separately below. The engine is pure JavaScript. Run the tests from the repository root with Node.js.

```sh
node tests/engine.cjs
```

The optional positive integer argument sets the number of seeds **per mode and policy**. The default is 24. No game files or browser saves are modified by this command.

## What the checks establish

- Both language views must return the same button IDs, charges and availability. Repeated reads cannot modify cash, queued work, or future random draws.
- In sampled states, the suite tries every button on a private copy. Disabled choices must leave the state unchanged. A second playthrough restored through JSON each quarter must agree exactly with the first.
- Each simulated quarter closes against a separate cash calculation. Closing cash equals opening cash plus sales and financing less R&D, operating expenses, production, royalties and other costs. Cumulative reach counts units supplied, in thousands. It does not deduplicate people.
- Some tests use controlled fixtures with altered cash, stages or technology flags to isolate one rule at a time. They check review thresholds, launch inventory, manufacturing priorities, patent erosion, funding and technology effects. These fixtures are excluded from the campaign results.

## Comparison method

Each policy sees current choices. It cannot inspect future random draws. Campaigns start from ordinary new games with no legacy bonus. Each policy and mode uses the same starting seed set, calculated as the low 32 bits of the seed index times 2,654,435,761, from index one. Choices change the order of subsequent random draws.

The cap is 96 completed quarters. A campaign still playable at that point is counted as open. It is neither a win nor a cash failure. The first-launch statistic measures the first **new** product launched, including in a start with a product already on sale. Win timing counts completed quarters. Reported medians use the lower middle observation for even samples.

### Policies

| Policy | Decisions |
| --- | --- |
| Staggered | Begin with a single lead. Invest extra in Phase II. Add a second active programme when sales and reserves support it. |
| Parallel | Start two leads when reserves allow. Prefer shorter studies and answer evidence requests at filing. |
| Thorough | Use extended studies at every research stage when affordable. |
| Partnership | Prefer a Phase II licence, then institutional help when available. Keep the same research preference as staggered. |
| Guided | Always take the move suggested by the game's own next-action hint. |

The first four policies share grant, bridge funding, QA and capacity rules. They stop adding leads once four assets are in the company. This ceiling is a bot simplification. The game allows a rolling pipeline.

## Results · Version 1.2

Run these commands with Node.js 24.24.0 to reproduce the comparison and independently recompute the ledger on the same campaign grid.

```sh
node tests/engine.cjs 150
node tests/finance.cjs 150
```

All 17 engine groups and 10 finance groups passed. The engine exercised 25 action families. The 3,000 runs yielded 2,758 wins, 191 insolvencies and 51 open campaigns. All 111,403 closes matched the independent calculation.

### Outcomes per 150 campaigns

Each cell shows wins / insolvencies / still playing at the 96-quarter cap.

| Policy | Founder | Turnaround | Patent cliff | Daily |
| --- | ---: | ---: | ---: | ---: |
| Staggered | 150 / 0 / 0 | 148 / 0 / 2 | 150 / 0 / 0 | 149 / 1 / 0 |
| Parallel | 132 / 3 / 15 | 147 / 2 / 1 | 48 / 102 / 0 | 111 / 8 / 31 |
| Thorough | 148 / 2 / 0 | 134 / 16 / 0 | 147 / 3 / 0 | 144 / 6 / 0 |
| Partnership | 146 / 4 / 0 | 147 / 1 / 2 | 114 / 36 / 0 | 145 / 5 / 0 |
| Guided | 150 / 0 / 0 | 149 / 1 / 0 | 150 / 0 / 0 | 149 / 1 / 0 |

### Founder pacing

| Median | First launch quarter | Completed quarters to win | Actions in wins | Score in wins |
| --- | ---: | ---: | ---: | ---: |
| Staggered | 12 | 38 | 88 | 1,527 |
| Parallel | 13 | 30 | 85 | 1,564 |
| Thorough | 15 | 46 | 97 | 1,502 |
| Partnership | 9 | 34 | 78 | 1,634 |
| Guided | 13 | 40 | 83 | 1,513 |

### Interpreting the comparison

- Following the hints won 598 of 600 campaigns. Time to completion and score still vary.
- Parallel research produced the fastest median Founder victory but only 48 wins in 150 Patent cliff runs. A licence brought forward the first launch in Founder at the cost of a launch payment and royalties.
- All 51 open campaigns had exhausted their patents. Of those, 50 missed positive operating cash flow, 37 missed the cash target and 19 missed the supply target. These groups overlap. Each had at least five legal moves. The four-asset limit on the first four policies constrains their recovery options.

The bots count quarter advances as actions and omit menu navigation. This sample cannot measure human enjoyment, playtime or retention.

## 中文摘要

四个场景各使用五种策略，每种组合测试 150 个起始种子。3,000 局中，2,758 局获胜，191 局资金耗尽，51 局在第 96 季后仍可继续。独立复算 111,403 次季度结算，账目全部一致。第一张表按胜局、破产、仍在经营排列。

跟随提示的 600 局中有 598 局获胜。创始人模式下，并行策略获胜所需季度的中位数最少，但在专利悬崖场景只赢了 48 局。未结束的 51 局中有 50 局经营现金流未达标。策略程序有项目数量限制，真人玩家仍可另作选择。模拟结果不能衡量真人游玩时长、体验或留存。

## Story campaigns · 剧情模拟

Run `node tests/story.cjs --traces` to print one legal action sequence for every ending. This sweep covers four modes, 12 seeds per mode, and eight policies including a deliberate no-development policy. It yielded 330 wins, 53 insolvencies and one open game after 96 quarters. The 48 idle starts account for 47 of the losses. These outcomes test reachability. They do not measure human win rates.

| Outcome / 结局 | Count | Example start | Policy |
| --- | ---: | --- | --- |
| The locked gate · 落锁的大门 | 41 | Founder 1 | idle |
| The handover · 交接清单 | 12 | Patent cliff 1 | idle |
| The sealed archive · 封存的档案 | 48 | Founder 1 | unsigned |
| The second clock · 第二只钟 | 60 | Founder 1 | trust |
| The public hearing · 公开听证 | 36 | Founder 1 | second |
| The winter ferry · 冬季渡轮 | 49 | Founder 1 | ferry |
| The seasonal line · 季节航线 | 47 | Founder 1 | first |
| The crew buyout · 船员收购 | 54 | Founder 1 | control |
| The licence plate · 新的车牌 | 36 | Founder 2 | control |

A separate `node tests/paths.cjs` run reaches one reproducible checkpoint at quarter 34 in Patent cliff, seed 3. It tries all 4,096 sequences of 12 binary decisions there, then all three charters. The resulting 12,288 branches share the same opening. All six signed outcomes appeared. Each branch reconciled cash at the close and recovered its ending after a save and reload.

另行模拟 384 局剧情，含 48 局刻意不研发的策略。共 330 局胜利、53 局破产、1 局在 96 季后仍可继续。九个结局全部可达。另从同一合法存档出发，穷举 4,096 种投票组合和三项决议，检查了 12,288 个分支的结算及读档结果。
