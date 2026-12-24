# Verification · 测试记录

Local release checks, 24 December 2026. These checks use the actual game and a browser-local save. No external product analytics or human playtime data were collected.

2026 年 12 月 24 日本地版本测试。使用实际游戏与本地存档，不采集外部统计或真人时长数据。

## Rules and economy · 规则与经济系统

Node.js 24.24.0 ran `node tests/engine.cjs 100`. All 17 test groups passed across 25 action families. See the [simulation table and sampling limits](BALANCE.md). The 2,000 campaigns yielded 1,841 wins, 124 cash failures and 35 unfinished games at the 96-quarter cutoff. No sampled unfinished game was locked out of actions. One founder policy won sooner by running parallel trials but lost more often. A guided start usually won, leaving speed and final score as harder challenges.

17 组引擎测试通过，覆盖 25 类操作。2,000 次模拟中有 1,841 局获胜、124 局资金耗尽、35 局到第 96 季仍可继续。并行研发可能更快，但失败风险更大。跟随引导通常能过关，进阶挑战在于效率与得分。

## Chromium · 浏览器

Playwright 1.62.1 and headless Chromium 143.0.7499.0 on Linux, using isolated profiles and the local game files. Set `CHROMIUM_PATH` to the installed browser and run `node tests/browser.cjs`. The run passed **6 suites, 477 clicks or taps, 51 distinct control patterns**. No external game requests, console errors or page exceptions were detected.

| Test / 测试 | Observed / 结果 |
|---|---|
| 1440 × 900 desktop | Keyboard entry and Escape, both languages, concurrent studies, settings and resume passed / 键盘、双语、并行研究、设置与恢复通过 |
| 390 × 844 touch | Portrait controls, panel navigation, action costs and reload passed / 竖屏、触控、操作成本与重载通过 |
| 320 × 568 touch | Narrow layout and EN/ZH panels passed / 窄屏与中英文界面通过 |
| Scenarios | Daily replay, rescue, patent expiry, all 14 upgrades, licensing, acquisition, lifecycle, bankruptcy, restart passed / 每日重玩、救援、专利到期、14 项升级、许可、收购、生命周期、破产与重开通过 |
| Seed 1 full founder run | Victory at displayed Q38 after 90 moves, all eight stages, every autosave reconciled with the engine. Legacy and reset passed / 第 38 季获胜，90 步，八阶段逐步核对，传承与重置通过 |
| Storage failures | Invalid JSON, invalid rarity and unavailable storage were recoverable / 损坏的 JSON、异常稀有度及禁用存储可恢复或继续 |

Visual inspection of additional sizes included 1280 × 720, 1184 × 700, 1024 × 768 and 890 × 650. Refinements included shorter phone objectives, fitting the next-quarter control above the bottom navigation, a quarter preview, persistent news, direct coverage comparisons and foregrounding remaining launch tasks. Study feedback and score effects respect the motion setting.

额外检查了上述多种分辨率。改进包括小屏目标文字、底部导航与结算按钮位置、季度预览、事件摘要、准入方案比较和上市任务顺序。

The README images are Chromium screenshots. The opening view uses a fresh founder game with seed 1. The other three show states from that same reproducible campaign, including a Chinese-language mobile view. The test run covers representative combinations. It cannot establish that every possible random sequence or device behaves identically. Device emulation does not test physical iOS hardware. This is a basic accessibility check, without a formal audit, assistive-technology panel or external human playtest. Local runs establish no particular network's access to GitHub Pages.

截图取自 Chromium 中种子为 1 的实际游戏，包括中文竖屏。测试覆盖代表性路径，无法穷举所有随机组合或设备。手机模拟不等于 iOS 真机测试。无障碍检查为基础检查，未开展正式审计或外部真人试玩。本地测试不证明任何特定网络可以访问 GitHub Pages。
