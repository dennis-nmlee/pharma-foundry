# Verification · 测试记录

**Pharma Foundry 1.4 · 25 December 2026**  
Reproduce from the repository root with Node.js 24.24.0 and Playwright 1.62.1. The browser runs used headless Chromium 143.0.7499.0 on Linux, local game files and disposable profiles.

**百年药企 1.4 · 2026 年 12 月 25 日**  
使用本地游戏文件及独立浏览器环境进行测试。可在项目根目录执行以下命令。

```sh
node tests/engine.cjs 150
node tests/finance.cjs 150
node tests/decisions.cjs
node tests/storage.cjs
node tests/story.cjs
node tests/score.cjs
node tests/paths.cjs
node tests/contract.cjs
node tests/outlook.cjs
node tests/illustrations.cjs
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
node tests/browser.cjs
node tests/release.cjs
node tests/recheck.cjs
node tests/story-ui.cjs
node tests/music-ui.cjs
node tests/premiere.cjs
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. Browser tests simulate storage failures only in their isolated contexts.

## Reproduce on GitHub Pages · 在线复测

**[Open the verification page](https://dennis-nmlee.github.io/pharma-foundry/tests/live.html)**. Choose Desktop or Phone and run 28 checks. Change the viewport and repeat. The first 20 rows correspond to the original QA findings. The last eight exercise voting and reload, nine finales, the prologue and automatic follow-up, cash comparisons, both hospital pledges, the illustration archive, four hearing paths and the duration of all 11 recordings. The page uses a temporary in-memory save, with a fresh Founder preview at the end. Its simulated button activations are complemented by the Playwright click and touch runs below.

**[打开在线复测页](https://dennis-nmlee.github.io/pharma-foundry/tests/live.html)**，选择桌面或手机，运行 28 项检查。前 20 项对应原先问题，后八项检查剧情投票、重载、九种结局、序幕及自动表决、经营推演、两类保供合同、原画馆、四种听证路径和 11 首配乐。测试只用临时内存存档。切换尺寸即可重测。

## Version 1.4 · 新增验证

The default entry test opens the full title sequence, switches languages on all three scenes, casts a vote, verifies the second vote opens on discovery and stays closed if time alone passes, and checks that replay, comparison and browsing leave the campaign intact. The business and late-game fixture tests use the direct campus link with `?campus=1` to skip the opening and keep the board on manual prompts. The public tester uses the same game with temporary storage.

| Test | Scope |
| --- | --- |
| [Music controls](../tests/score.cjs) | Check transitions, mute, visibility, blocked playback, cross-tab handoff and fixed-volume playback. |
| [Music in play](../tests/music-ui.cjs) | English desktop and Chinese touch profiles. Real MP3 decoding and elapsed time, gesture gating, saved preferences, 12 votes, emergencies and all nine endings. |
| [Opening](../tests/premiere.cjs) | English desktop and Chinese touch. Scene controls, automatic vote, saved campaign, gallery paging and zoom. |
| [Illustrations](../tests/illustrations.cjs) | 6 full views, 12 narrative scenes, 36 cases, 72 consequences, 80 company scenes, 3 charters and 9 endings. 218 non-overlapping picture regions in 22 local WebP files. The old campus is excluded. |
| [Contracts](../tests/contract.cjs) | 9 tests covering eligibility, both deposits, each delivery target, early closure, payment and invalid saves. |
| [Outlook](../tests/outlook.cjs) | 1,866 alternative moves checked against actual quarter closes. |

The opening uses a sequence of illustrated scenes with timed transitions. Portrait and landscape layouts use different crops. The art review compared 16 × 16 average RGB samples across all 23,653 picture pairs. All signatures differed. This is a duplicate check, not an assessment of artistic merit.

默认入口测试覆盖桌面英文与移动端中文，验证序幕、语言切换、第二次自动表决、原画馆与存档。22 个本地 WebP 文件内共 218 幅插画，旧园区底图未计入。保供验证覆盖签约、履约与失约，推演验证将 1,866 次预测与实际季末结算对照。

## Release checks · 版本验证

| Suite | Passed | What the tests check |
| --- | ---: | --- |
| [Engine](../tests/engine.cjs) | 17 | 25 action families, evidence, capacity, upgrade effects, goal thresholds, replay and campaign policies |
| [Finance](../tests/finance.cjs) | 10 | Quarter preview, commercial settlement, fees, runway, expertise, forecast and score |
| [Decisions](../tests/decisions.cjs) | 16 | Launch comparisons, licence terms, research awards, incremental orders, expiry and accurate prices |
| [Storage](../tests/storage.cjs) | 10 | Legacy votes and endings, 29 malformed fixtures, 296 state round trips, interrupted saves, stale tabs, resumption and reset |
| [Browser](../tests/browser.cjs) | 6 | 489 clicks or taps across 52 control patterns, including a Founder win in 90 moves after 37 completed quarters |
| [Release](../tests/release.cjs) | 7 | Cash recovery through Boardroom and News, failed saves, tab conflicts, retry, UTC boundary, focus, repeated taps |
| [Recheck](../tests/recheck.cjs) | 40 | Each original reproduction in English on desktop and in Chinese with touch emulation |
| [Story](../tests/story.cjs) | 384 campaigns | 4,229 votes, 295 charters, 4,909 save checks, 14,769 ledger checks and 20 malformed story fixtures |
| [Branches](../tests/paths.cjs) | 12,288 variants | All vote strings and three charter choices from one late-game checkpoint |
| [Story UI](../tests/story-ui.cjs) | 2 profiles | Each language tested with 36 cases × two options, three charters, nine endings and an unsigned-charter warning |

[3,000 campaign results](BALANCE.md) cover four scenarios and five policies. The independent ledger check replayed that same grid and matched all 111,403 quarter closes. The two runs represent the same set of campaigns.

53 组规则、决策、财务及存档测试和 13 组浏览器测试全部通过。四个场景、五种策略共模拟 3,000 局，独立复算 111,403 次季度结算，账目一致。

### Checks specific to this update

- Fixed the first story vote when a player has no previous board minutes. Opening, casting and reloading that vote are covered in both languages.
- Kept the earlier four-vote thresholds for campaigns already past the review in version 1.3. The new five-vote condition applies only after the new whistleblower inquiry.
- The published check uses media metadata and a temporary save. The separate browser playback suite uses real clicks and taps. Neither assesses speaker fidelity on physical handsets.

## Original regression cases · 原有问题回归

Each row has a desktop and a phone-layout reproduction. The detailed assertions are in [recheck.cjs](../tests/recheck.cjs). The phone profile uses Chromium touch events, a 390 × 844 viewport, Simplified Chinese and the Shanghai time zone. Desktop uses 1366 × 820, English and the Los Angeles time zone.

| ID | Observed on both profiles | Result |
| --- | --- | --- |
| PF-01 | Cancelling preserved state. Taking the grant changed a projected −$1.2M close to $20.8M. | Pass |
| PF-02 | Ten $5.2M charges closed at −$1M. An 18% share on $7.5M posted at $1.4M. | Pass |
| PF-03 | The first failed save showed an alert. Retry preserved the pending move. | Pass |
| PF-04 | Neither a language toggle nor another move replaced a newer Q2 save. | Pass |
| PF-05 | Eight damaged fixtures survived opening without a write or a crash. | Pass |
| PF-06 | Retry restored each of the four original scenarios and its opening financial state. | Pass |
| PF-07 | A $58.8M balance showed 14 quarters of runway. After 14 closes, zero remained playable. | Pass |
| PF-08 | Broad coverage quoted 8k at launch and 14k at maturity. Launch sales were $12M. | Pass |
| PF-09 | Both $6M/18% and $13M/22% licence structures carried through to sale. | Pass |
| PF-10 | The known format completion predicted 8k orders. The next turn delivered that demand. | Pass |
| PF-11 | A zero-gain focus renewal left the $5M alternative available. | Pass |
| PF-12 | Independent rapid mouse events, touch pairs and double-clicks committed once. A deliberate next turn still worked. | Pass after correction |
| PF-13 | In the regional scenario, 2k and 4k more potential yielded 1k and 2k extra orders. | Pass |
| PF-14 | The inherited approval added two percentage points. The committed odds were 97%. | Pass |
| PF-15 | The first-quarter loss showed Q1 and one ledger row. | Pass |
| PF-16 | The inherited company showed a current and best score of 220. | Pass |
| PF-17 | The displayed UTC date survived midnight in both simulated time zones. | Pass |
| PF-18 | Closing Settings after sound, motion and language changes restored focus. | Pass |
| PF-19 | A first offer stayed visible with an empty journal and disappeared on claim. | Pass |
| PF-20 | Five thousand units at $0.936M per thousand produced a $4.7M posting. | Pass |

## New and residual issues · 新发现与修复

- **Rapid purchases.** The earlier build trusted the desktop double-click count. Two fast independent mouse events could each report a count of one. A busy touch run also exposed the short purchase window. Version 1.2 checks the interval as well, with 235 ms for Next quarter and 350 ms for purchases. Keyboard repeat is suppressed separately.
- **Small-screen notice.** The new gold tab left a 320-pixel English offer title a few pixels short. Reducing its padding restored the full duration. The repeat check covered 84 combinations of size, language and offer.
- **Story saves.** A damaged record could assign later votes to quarter one. Validation now rejects impossible early sequences and votes dated after the final close. Invalid data is preserved for recovery.
- **Finishing without a vote.** A player who has started the file receives a warning before an unsigned win. They can go back or accept the sealed ending. Untouched campaigns keep their previous flow.
- **Preview mode.** Settings now warns when using a memory-only verification campaign.

## Limits · 范围

Automated play uses isolated profiles. During parallel stress testing, Chromium renderer processes crashed while repeatedly replacing campaign fixtures. The browser tests now use smaller batches of reloads. This leaves an open question about very long sessions on low-memory devices. Short landscape viewports still need vertical scrolling. Keep one active tab because local storage cannot guarantee atomic simultaneous writes.

These runs cover two viewport sizes on the public verification page, separate touch emulation, a 14-size layout matrix, and deterministic simulations. They do not measure a physical iPhone or Android browser, human enjoyment, or network access in a particular location.

此次修复包含快速连点、小屏倒计时、异常投票日期、未签署决议提醒和测试模式存档提示。并发压力测试中连续替换存档曾导致 Chromium 渲染进程退出，后改为分批验证。低内存设备上的超长会话仍需真机检查。手机横屏高度较小时需上下滚动。请尽量只在一个页面中操作，浏览器无法保证两个页面同时写入的原子性。
