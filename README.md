# ICPC 全球赛季

从校门口出发，坐高铁去成都，找好自己的座位。第一题交上去，等屏幕跳出 `Accepted`，再看看志愿者什么时候把气球送到你桌边。

**[下载游戏 · 单文件 HTML](https://github.com/dashu-code/icpc-simulator/releases/latest/download/ICPC-Simulator.html)** · [版本与校验值](https://github.com/dashu-code/icpc-simulator/releases) · [赛事来源](THIRD_PARTY_NOTICES.md)

下载后用电脑浏览器打开 `ICPC-Simulator.html` 就能玩。不用安装 Node.js，不用注册账号，也不用联网。**这是一款非官方模拟游戏，不是在线评测系统。**

![成都站实机画面：48 桌考场、气球、志愿者和实时榜单](docs/screenshots/arena.png)

## 第一次上场

1. **领取参赛证**：填写学校、校区城市和昵称。可以用简称查找，也可以自填学校。
2. **选比赛**：走「赛季征程」，或在「自由练习」中直接选一站。想先看效果，选**成都站**，入场后点「看一遍演示」。
3. **选人和座位**：单人、双人或三人参赛。选择自己的桌号、座位与分工，调整队友的读题、编程和验算能力。
4. **选考场**：12、24 或 48 桌，可选精选席位、高手、中游、下游、均匀、正态、双峰或随机。换同教室的队伍不会改变全场排名的计算范围。
5. **出发**：按路线步行、坐校车、大巴、高铁或飞机。可跳过旅程；抵达后确认入场才开始计时。

| [赛季征程](docs/screenshots/lobby.png) | [组队与选座](docs/screenshots/squad.png) |
| --- | --- |
| ![参赛大厅](docs/screenshots/lobby.png) | ![组队界面](docs/screenshots/squad.png) |
| [领取参赛证](docs/screenshots/registration.png) | [乘高铁去成都](docs/screenshots/journey.png) |
| ![首次报到](docs/screenshots/registration.png) | ![高铁旅程](docs/screenshots/journey.png) |

**赛季征程**从校内选拔、网络预选、亚洲区域现场赛，一路到东亚区总决赛、全球总决赛。各关目标依次是 1、2、3、4、4 题，达标后还要交卷才晋级。路线、晋级门槛、车程和志愿者送气球的过程都是游戏设定，不代表官方规则或实际交通时刻。

**自由练习**独立存档，不影响赛季。各学校的赛季进度分开保留。浏览器通过本机存储保存资料及进度；禁用存储时只能在当前页面暂存。清理浏览器数据、更换浏览器或移动 HTML 文件都可能读不到原进度。点击外部题面、榜单或资料链接时才需要网络。

## 哪些是真实回放？

v1.0.0 快照含 **138 场**自由练习：2025-12-29 至 2026-12-28 窗口内 129 场，另列 7 场日期待核的赛事和 2 场跨年总决赛。不是实时赛历，也不声称覆盖全球全部赛事。

| 模式 | 数量 | 赛场里发生的事 |
| --- | ---: | --- |
| 提交回放 | 13 | 按 64,189 条公开提交记录重放题号、时间和结果。玩家是额外加入的队伍。 |
| 终榜还原 | 15 | 依据通过时间和错误次数还原。错误发生的时刻是估算，统一标为 `RJ`，不推测错误类型。 |
| 赛制模拟 | 110 | 模拟队伍根据能力、题目难度和电脑占用安排做题与提交，结果不是历史成绩。 |

共有 1,738 个题位，其中 1,057 个有题名。**成都站 M 题《Minimum Records》**能实际编写受限 C 循环体，使用本地解释器跑样例与自建数据共 231 组，还可导出 C 文件。其余题通过分配读题、上机、验算与交题来模拟，不会编译笔记，也不提交到官方评测机。比赛中可打开「赛题与数据来源」查看本站口径。

## 从源码构建

安装 Node.js 20 或更高版本。在仓库根目录执行以下命令，构建与单元测试均无需安装第三方依赖：

```sh
git clone https://github.com/dashu-code/icpc-simulator.git
cd icpc-simulator
npm run build
npm test
```

双击生成的 `outputs/ICPC-全球赛季.html`。发布版只是将同一文件改名为 `ICPC-Simulator.html`，不需要本地服务器。Windows 用户也可以自行创建快捷方式，图标在 [docs/icpc.ico](docs/icpc.ico)。

额外检查：

```sh
# 需要 PATH 中有 gcc：独立穷举、C11 交叉校验和计分验证
npm run test:gcc

# 需要已安装的 Google Chrome 和 gcc；Playwright 仅用于测试
npm ci
npm run test:browser
```

浏览器检查涵盖五关晋级、自由练习、存档兼容与异常、组队选座、志愿者送气球、封榜揭榜、导出 C、手机窄屏，以及 138 场赛事和 3,312 组场地配置。

## 代码地图

| 目录或文件 | 内容 |
| --- | --- |
| [`src/regional/build.cjs`](src/regional/build.cjs) | 把页面、样式、模块、像素画与数据内联为独立 HTML |
| [`src/regional/`](src/regional/) | `lobby` 报到和大厅、`journey` 路线、`trip-art` 旅程动画、`live` 比赛主循环 |
| [`src/regional/hall-plan.js`](src/regional/hall-plan.js) | 考场席位和对手分布；`dispatch.js`、`volunteers.js` 管理送球 |
| [`src/regional/cjudge/`](src/regional/cjudge/) | 受限 C 解释器，配合 `judge.js` 与 `teammate/` 实现本地评测和队友验算 |
| [`src/score/`](src/score/) | 计分、罚时、封榜、排名与回放快照 |
| [`src/season/pack.json`](src/season/pack.json) | 赛事目录、题位、外部来源、回放及终榜数值 |
| [`src/regional/check/`](src/regional/check/) | 跨模块、浏览器与 GCC 检查；`data.js` 由构建生成 |

欢迎在 [Issues](https://github.com/dashu-code/icpc-simulator/issues) 反馈问题。请附上赛站、操作步骤、浏览器及屏幕尺寸；截图前请遮住不想公开的昵称或学校信息。

## 许可与致谢

原创程序与像素美术使用 [MIT 许可证](LICENSE)。提交回放数据感谢 [XCPCIO / board-data](https://github.com/xcpcio/board-data)，保留上游 [MIT 声明](src/regional/archive/LICENSE)。赛事名称、题目、其他榜单与外部资料不因本仓库的 MIT 许可而重新授权，详见[第三方说明](THIRD_PARTY_NOTICES.md)。本项目与 ICPC 及各赛站无官方隶属或背书关系。
