# 第三方数据与署名

本项目是非官方游戏。根目录的 [MIT 许可证](LICENSE) 适用于本项目的原创代码与原创像素美术。以下资料分别注明来源；第三方名称、商标、题目及外部网页内容归相应权利人所有。

## 赛事目录与题位

[赛季快照](src/season/pack.json) 的 `catalog` 按赛站保存公开的赛历信息、题目名称、链接和气球配色等。来源包括 [ICPC Contest Archive](https://icpc-contest-archive.github.io/)、[ICPC Archive](https://icpcarchive.github.io/)、各地赛站与主办方网页。逐站的 `source`、`link`、`board`、`ref` 及 `problems` 中的链接按可用性提供。缺失处会有模拟题位和颜色；冻结榜不当作终榜使用。

成都站 M 题 [Minimum Records](https://icpcarchive.github.io/Asia-East-Continent/Chengdu/The-2026-ICPC-Asia-Chengdu-Regional-Contest/problems/M-Minimum-Records.html) 的算法任务与样例来自原题。游戏以中文转述练习目标，提供自编的受限 C 解释器、参考实现和额外测试用例；并非官方题面或评测数据。仓库不打包整套题面、原始 PDF 或下载的榜单网页。

## 逐次提交回放 · XCPCIO

13 场的参赛队伍标签和提交事件来自 [xcpcio/board-data](https://github.com/xcpcio/board-data)，版权归 XCPCIO。上游的 [完整 MIT 许可](src/regional/archive/LICENSE) 也保留在生成的单文件中。游戏转换数据结构、插入玩家席位并调整队伍下标，不包含原始队员名单字段。

| 赛站 | 上游目录 |
| --- | --- |
| 东亚区总决赛 | [aec-2025](https://github.com/xcpcio/board-data/tree/main/data/icpc/50th/ecfinal) |
| 成都站 | [chengdu-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/chengdu) |
| 南昌站 | [nanchang-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/nanchang) |
| 南京站 | [nanjing-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/nanjing) |
| 上海站 | [shanghai-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/shanghai) |
| 沈阳站 | [shenyang-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/shenyang) |
| 武汉站 | [wuhan-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/wuhan) |
| 西安站 | [xian-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/xian) |
| 江西邀请赛 | [jiangxi-invitation-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/jiangxi-invitational) |
| 武汉邀请赛 | [wuhan-invitation-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/wuhan-invitational) |
| 沈阳邀请赛 | [shenyang-invitation-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/shenyang-invitational) |
| 深圳邀请赛 | [shenzhen-invitation-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/shenzhen-invitational) |
| 西安邀请赛 | [xian-invitation-2026](https://github.com/xcpcio/board-data/tree/main/data/icpc/51st/xian-invitational) |

## 终榜还原 · 公开比赛结果

下列 15 个赛站使用公开的机构、队名（如有）、席号或模拟编号、参赛类别及成绩数值还原比赛进度。每题数据为错误次数和通过时间，未通过的时间为空。错误时刻为游戏估算，非原始提交回放。此处的来源链接不表示原榜单以 MIT 许可发布，也不授予对相应站点内容的额外权利。

| 赛站 | 公开成绩来源 |
| --- | --- |
| 亚美尼亚 | [armenia-2026](https://nerc.itmo.ru/archive/2026/armenia/standings.html) |
| 格鲁吉亚 | [georgia-2026](https://nerc.itmo.ru/archive/2026/georgia/standings.html) |
| 横滨站 | [japan-2026](https://fileserv.icpc.jp/regional2026/standings.html) |
| 哈萨克斯坦 | [kazakhstan-2026](https://nerc.itmo.ru/archive/2026/kazakhstan/standings.html) |
| 北美锦标赛 | [nac-2026](https://nac.icpc.global/scoreboard/2026/nac/index.html) |
| 北欧亚总决赛 | [nerc-2026](https://nerc.itmo.ru/archive/2026/standings.html) |
| 俄罗斯西北 | [north-russia-2026](https://nerc.itmo.ru/archive/2026/northern/standings.html) |
| 西北欧站 | [nwerc-2026](https://scoreboard.2026.nwerc.eu/) |
| 西南欧站 | [swerc-2026](https://swerc.eu/2026/theme/scoreboard/) |
| 塔吉克斯坦 | [tajikistan-2026](https://nerc.itmo.ru/archive/2026/tajikistan/standings.html) |
| 土库曼斯坦 | [turkmenistan-2026](https://nerc.itmo.ru/archive/2026/turkmenistan/standings.html) |
| 乌拉尔 | [urals-2026](https://nerc.itmo.ru/archive/2026/ural/standings.html) |
| 越南中部 | [vietnam-central-2026](https://icpcvn.github.io/2026/central/scoreboard.html) |
| 越南北部 | [vietnam-northern-2026](https://icpcvn.github.io/2026/northern/scoreboard.html) |
| 巴库全球总决赛 | [wf-2025](https://worldfinals.icpc.global/scoreboard/2025/finals/index.html) |

## 模拟内容

其余练习站和虚拟校内关卡的成绩由程序生成。赛季路线、晋级门槛、学校默认出发城市、交通时长、NPC 和对白都用于游戏体验，不应当作实际参赛指南。若发现数据有误、遗漏署名或需要调整展示，可通过 [GitHub Issues](https://github.com/dashu-code/icpc-simulator/issues) 指明赛站和来源；请勿提交个人证件或非公开参赛资料。
