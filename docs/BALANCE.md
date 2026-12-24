# Campaign checks · 经营模拟测试

The engine is pure JavaScript. Run the tests from the repository root with Node.js.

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

The cap is 96 completed quarters. A campaign still playable at that point is counted as open. It is neither a win nor a cash failure. The first-launch statistic measures the first **new** product launched, including in a start with a product already on sale. Win timing uses the displayed quarter when the end screen appears. Reported medians use the lower middle observation for even samples.

### Policies

| Policy | Decisions |
| --- | --- |
| Staggered | Begin with a single lead. Invest extra in Phase II. Add a second active programme when sales and reserves support it. |
| Parallel | Start two leads when reserves allow. Prefer shorter studies and answer evidence requests at filing. |
| Thorough | Use extended studies at every research stage when affordable. |
| Partnership | Prefer a Phase II licence, then institutional help when available. Keep the same research preference as staggered. |
| Guided | Always take the move suggested by the game's own next-action hint. |

The first four policies share grant, bridge funding, QA and capacity rules. They stop adding leads once four assets are in the company. This ceiling is a bot simplification. The game allows a rolling pipeline.

## Results

Reproduction command on Node.js 24.24.0

```sh
node tests/engine.cjs 100
```

All 17 test groups passed. The suite exercised 25 action families. The comparison ran 100 seeds per cell across four scenarios and five policies. The 2,000 runs yielded 1,841 wins, 124 insolvencies and 35 campaigns still running after 96 quarters.

### Outcomes per 100 campaigns

Each cell shows wins / insolvencies / still playing.

| Policy | Founder | Rescue | Patent cliff | Daily |
| --- | ---: | ---: | ---: | ---: |
| Staggered | 100 / 0 / 0 | 98 / 0 / 2 | 100 / 0 / 0 | 99 / 1 / 0 |
| Parallel | 88 / 2 / 10 | 98 / 2 / 0 | 30 / 70 / 0 | 73 / 6 / 21 |
| Thorough | 100 / 0 / 0 | 88 / 12 / 0 | 100 / 0 / 0 | 98 / 2 / 0 |
| Partnership | 98 / 2 / 0 | 97 / 1 / 2 | 77 / 23 / 0 | 99 / 1 / 0 |
| Guided | 100 / 0 / 0 | 99 / 1 / 0 | 100 / 0 / 0 | 99 / 1 / 0 |

### Founder pacing

| Median | First launch quarter | Win quarter | Actions in wins | Score in wins |
| --- | ---: | ---: | ---: | ---: |
| Staggered | 12 | 39 | 88 | 1,521 |
| Parallel | 13 | 31 | 86 | 1,554 |
| Thorough | 15 | 48 | 97 | 1,501 |
| Partnership | 9 | 35 | 78 | 1,622 |
| Guided | 13 | 42 | 84 | 1,509 |

### What changed and what remains uncertain

- Early hint-following tests showed that after three launches in one field the guide could fill all five research slots with the next field. The revised guide suggests diversification earlier and avoids adding work to a full schedule. It now wins 398 of 400 test runs. A player who follows every hint can complete the game quite reliably. Improving speed and score is a harder objective.
- Starting in parallel produced the fastest median Founder win, but its cash commitments hurt the patent-cliff scenario. Earlier licensing brought the first sale forward, at the cost of a launch payment and ongoing royalties. No tested policy led on every measure.
- All 35 open runs had four off-patent products. Of those, 34 lacked positive four-quarter operating cash flow, 24 missed the cash threshold and 14 missed the supply threshold. These groups overlap. The smallest available action list still contained 15 choices. Legal actions alone cannot guarantee recovery from an exhausted treasury.
- The highest quarter-end or starting cash balance in the comparison was $156.4M. In a separate check, ten founders stopped research and investment immediately after their first launch. All ten eventually lost money after patent expiry and became insolvent within 240 more quarters. These checks cannot exclude every profitable strategy in an uncapped game.
- An early test found that a rounded zero could change sign after JSON reload. The engine now normalises zero. A second regression test verifies that building inventory buffers cannot displace another product's current orders.

The bots exercise game rules. Their actions include quarter advances and exclude interface navigation. The tests give no human session-length, enjoyment, or retention estimate.

## 中文摘要

在四个场景中分别采用错峰、并行、深入研究、外部合作和跟随提示五种策略，每种组合运行 100 个相同起始种子。17 组测试通过，覆盖 25 类操作。共运行 2,000 局，1,841 局获胜，124 局资金耗尽，35 局在 96 个季度后仍可继续。上表每格按胜局、破产、仍在经营排列。

创业模式下，跟随提示首次上市的中位时间为第 13 季，获胜时间为第 42 季，获胜局操作次数中位数为 84。并行开发能加快部分局次的进度，却容易在专利悬崖场景中耗尽资金。35 局未结束的模拟均有四款专利到期产品，策略程序此时已停止新增项目，玩家仍可另行决策。模拟结果不能证明真人平均游玩十分钟。
