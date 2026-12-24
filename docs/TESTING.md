# Verification · 测试记录

**Pharma Foundry 1.1 · 24 December 2026**  
Reproduce from the repository root with Node.js 24.24.0 and Playwright 1.62.1. The browser runs used headless Chromium 143.0.7499.0 on Linux, local game files and disposable profiles.

**百年药企 1.1 · 2026 年 12 月 24 日**  
使用本地游戏文件及独立浏览器环境进行测试。可在项目根目录执行以下命令。

```sh
node tests/engine.cjs 150
node tests/finance.cjs 150
node tests/decisions.cjs
node tests/storage.cjs
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
node tests/browser.cjs
node tests/release.cjs
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. Browser tests simulate storage failures only in their isolated contexts.

## Release checks · 版本验证

| Suite | Passed | What the tests check |
| --- | ---: | --- |
| [Engine](../tests/engine.cjs) | 17 | 25 action families, evidence, capacity, upgrade effects, goal thresholds, replay and campaign policies |
| [Finance](../tests/finance.cjs) | 10 | Quarter preview, commercial settlement, fees, runway, expertise, forecast and score |
| [Decisions](../tests/decisions.cjs) | 16 | Launch comparisons, licence terms, research awards, incremental orders, expiry and accurate prices |
| [Storage](../tests/storage.cjs) | 6 | 27 malformed fixtures, 296 state round trips, interrupted saves, stale tabs, resumption and reset |
| [Browser](../tests/browser.cjs) | 6 | 477 clicks or taps across 51 control patterns, including a Founder win in 90 moves after 37 completed quarters |
| [Release](../tests/release.cjs) | 7 | Cash recovery through Boardroom and News, failed saves, tab conflicts, retry, UTC boundary, focus, repeated taps |

[3,000 campaign results](BALANCE.md) cover four scenarios and five policies. The independent ledger check replayed that same grid and matched all 111,403 quarter closes. The two runs represent the same set of campaigns.

49 组规则、决策、财务及存档测试和 13 组浏览器测试全部通过。四个场景、五种策略共模拟 3,000 局，独立复算 111,403 次季度结算，账目一致。

## What changed · 修复清单

| QA | Change and acceptance example | Test files |
| --- | --- | --- |
| PF-01 | A predicted loss requires confirmation. In Turnaround, hire four teams and inspect the acquisition. Taking the grant changes the close from −$1.2M to $20.8M. Zero cash remains playable. | finance, release |
| PF-02 | Compute postings using integer units. A $1.35M fee posts at $1.4M. Historical rows stay intact. | finance |
| PF-03–05 | Show save failures on the first failed action. Retry the pending state, detect changes in other tabs and preserve damaged saves until confirmed reset. | storage, release |
| PF-06–07 | Retry the same mode and seed after a loss. Compute whole quarters of runway without losing a turn to floating point. | release, finance |
| PF-08–10 | Distinguish launch and mature demand. Keep deal and bridge terms visible. Forecast known changes without assuming a successful trial. | decisions, finance |
| PF-11–13 | Disable awards that add no time, guard repeated inputs and explain potential demand versus additional orders. | decisions, release |
| PF-14–16 | Credit inherited approval expertise and the initial 220 points. End reports and time bonuses count only completed quarters. | finance, release |
| PF-17–18 | Keep the selected UTC date through confirmation. Return focus to the settings opener after a change. | release |
| PF-19–20 | Show limited offers even with an empty journal. Display exact post-expiry unit prices. | decisions, release, finance |

## Limits · 范围

A separate bilingual QA pass exercised 69 action variants each on English desktop and Chinese touch layouts. All 138 outcomes matched. A layout pass across 14 sizes, two languages and three campaign states checked 84 frames. Narrow phones have intentionally scrollable project cards. Short landscape windows require vertical scrolling to reach the next-quarter button.

Play in one tab. A stale tab checks the saved snapshot before a write. Browser storage cannot guarantee an atomic update when two tabs write simultaneously. These automated runs do not establish physical iOS compatibility, assistive-technology coverage, human retention or network availability in any particular location.

额外测试覆盖英文桌面端和中文触控端各 69 种操作，138 次结果均符合预期。14 种尺寸、两种语言和三种游戏状态共检查 84 个界面。窄屏项目卡可横向滑动，横屏高度不足时需向下滚动才能结算。请尽量只在一个页面中操作，两个页面同时写入时浏览器无法保证存档同步。测试未覆盖 iOS 真机、完整辅助技术、真人留存或特定地区的网络可用性。
