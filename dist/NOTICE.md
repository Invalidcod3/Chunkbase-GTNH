# 来源、许可与开发状态

本项目为非官方 GTNH 种子预览工具。预测不保证世界中实际生成的结果；模组名称及素材归各自权利人所有。

源码、问题反馈和来源更正：[Chunkbase-GTNH](https://github.com/Invalidcod3/Chunkbase-GTNH)。

## 代码

地图交互和部分预测逻辑移植自 [Amidst-GTNH](https://github.com/Invalidcod3/Amidst-GTNH)，参考提交为 `c5e09fedf99ee211b8073d38060b048fb4e03179`。该参考项目包含 Amidst 及其贡献者的工作。随附 `LICENSE.txt` 为 GPL-3.0；Web 移植代码遵循该许可。网页作者为 InvalidCode，源码仓库为 [Chunkbase-GTNH](https://github.com/Invalidcod3/Chunkbase-GTNH)，完整部署包应同时提供对应的 `chunkbase-gtnh-source.zip`。

## 模组与图标

RWG2 Smooth 的浏览器地形函数来自 [GTNewHorizons/Realistic-World-Gen-2 2.0.6](https://github.com/GTNewHorizons/Realistic-World-Gen-2/tree/2.0.6)  和 [2.0.9](https://github.com/GTNewHorizons/Realistic-World-Gen-2/tree/2.0.9) 的噪声、群系选择、地形与地表算法，保留原作者及 GTNH 维护者的权利。移植适配与重建脚本位于源码包的 `tools/rwg2-compiler/`、`tools/compile-rwg2.py`；固定输入和生成文件的 SHA-256 分别位于 `packs/rwg2/provenance.json` 与 `packs/rwg2-209/provenance.json`。不包含 Minecraft 或模组 JAR。

RWG2 出生点使用种子估算；海底神殿、天然传送门、洞室 LootGames、Roguelike／Thaumcraft 与刷怪笼使用本地 Amidst-GTNH v0.4 系列的候选规则。新增海底神殿、下界门和暮色罂粟图标沿用该项目素材。地表、洞穴和地标计算通过固定原始 JAR 方法的离线重放对照，不代表运行中世界或已有存档实测。

2026-11-01 同步该项目的 Phantasmagoric Inferno 殷红色、Tainted Land 紫黑色，以及 LootGames 熔岩洞室橙框／河道洞室青框图标。图标边框构造移植自 `GtnhOverworldStructureType`，原始图案保持不变；对应源码哈希和重建程序随源码包提供。

矿物译名对照 [Kiwi233/Translation-of-GTNH](https://github.com/Kiwi233/Translation-of-GTNH)，固定版本 `d2635d9e7137f7886ad29f9d20c8b445cefa9e09`，感谢 Kiwi 及该项目贡献者。本页提取实际使用的材料名称，用于界面显示和双语搜索；没有更改预测标识或采集记录。汉化项目 README 标注翻译内容采用 CC-BY-NC-SA，同时仓库附有 MIT LICENSE；原始许可与来源清单随附于 `i18n/Translation-of-GTNH-LICENSE.txt`、`i18n/Translation-of-GTNH-NOTICE.txt` 和 `i18n/resource-translation-sources.json`。

Chunkbase NH 页面主题来自维护者提供的 Illustrator / PDF 设计。NH 标志为源稿中的矢量图形；界面 SVG 和 Minecraft / Minecraft Ten 字体来自同目录所附素材，维度后备方块图标来自原 Amidst 的 profileicons。此说明记录素材来源，不改变其原有权利归属。

维度立体图标 `assets/ui/dimension-*.png` 使用本地 GT5-Unofficial 源码中的 `assets/gtneioreplugin/textures/blocks/*_{top,front,right}.png`，对应 `DimensionHelper` 的缩写映射。通过 `tools/ImportDimensionIcons.java` 按 Amidst `ProspectingTextures.dimensionIcon` 相同的最近邻采样和三面仿射变换生成；原素材权利归其作者所有。NH 矢量标志同时用于浏览器标签页图标。

资源图标 `assets/resources/` 复用本地采集的 GT/Visual Prospecting 矿石贴图。小行星优先匹配相同维度、相同矿脉的贴图，否则复用同矿物贴图；冰矿脉按 GT5 OreMixes 的主要矿物、MaterialBuilder 的材质与配色叠加在浮冰上。流体使用 GT5、IC2、GalaxySpace 和 Minecraft 的静态首帧，自动生成的流体使用对应材质色。筛选中的矿物图标使用相同立方体投影与侧面明暗，流体保持平面。`tools/import-resource-icons.py` 与 `tools/RenderResourceIcons.java` 可重建这些显示素材，图标目录不包含预测参数、存档或运行时代码。

当前使用的模组标记来自旧项目已跟踪图标，逐个对应原地图中的图标。来源包括 Minecraft、Hardcore Ender Expansion、Draconic Evolution、Galacticraft 和 GalaxySpace。保留来源不意味着这些第三方素材自动适用项目的 GPL 许可。

新增村庄、下界要塞、LootGames、Tinkers' Construct、AE2 及尖塔标记同样沿用参考项目中的对应图标；Automagy 尖塔与旧图一致使用 Thaumcraft 祭坛图标。资源绘制规则移植自参考项目的 `ProspectingOverlay`。资源算法依据原 Worker / GregTech 的预测规则；维护者私有包中的配置来自 GregTech / GalacticGreg，名称、配色和纹理由 Visual Prospecting 提供。默认分发包不包含该运行时资源目录或纹理。

末地小行星使用参考项目中的 GregTech 硅岩粉、白钨矿粉和铂粉标记。完整包的 2.9.0+ 矿脉算法读取 GalacticGreg 初始化的矿物权重，并按输入种子的全新末地计算岛屿避让。2.8.4 的矿脉及末地小行星预测依据 [GT5U 5.09.51.482](https://github.com/GTNewHorizons/GT5-Unofficial/tree/5.09.51.482) 的 OreMixes、GTWorldgenerator 和 WorldgenGTOreLayer。RWG-Alpha 主世界可依据地形估算矿脉重抽，实际区块加载顺序和岩层仍可能影响结果。原 Worker 的 HEE 避让读取已加载世界，可能与输入种子的全新末地不同。

暮色森林的 17 类可预测特征沿用原魔法地图图标，刷怪笼候选沿用 Minecraft 标记。暮色底图、原版洞穴及 Hodgepodge 随机数优化在私有维护包中编译为浏览器函数。暮色配色运行参考 Amidst 的默认配色规则生成；命名空间是本工具声明的旧群系别名。刷怪笼仅为候选，额外生成事件和存档变化可能影响实际结果。

| 来源 | 当前用途 | 授权核对入口 |
| --- | --- | --- |
| Minecraft / Amidst | 要塞、矿井、末影之眼、程序图标 | [Minecraft EULA](https://www.minecraft.net/eula)、原项目 |
| Hardcore Ender Expansion | 三类末地岛屿材质 | [GTNH 分支说明](https://github.com/GTNewHorizons/Hardcore-Ender-Expansion) |
| Draconic Evolution | 混沌核心标记 | [GTNH 分支](https://github.com/GTNewHorizons/Draconic-Evolution) |
| Galacticraft | 月球村庄、星球地牢及火星洞穴图标 | [GTNH 分支许可](https://github.com/GTNewHorizons/Galacticraft/blob/master/LICENSE.txt) |
| GalaxySpace | 谷神星、木卫一、土卫二、海卫八、冥王星地牢图标 | [官方项目](https://www.curseforge.com/minecraft/mc-mods/galaxy-space-addon-for-galacticraft) |

第三方素材保留各自的权利和许可，公开再分发授权尚未逐项确认。来源说明、免责声明和联系渠道不代替必要的授权。

## 实际支持边界

RWG2 Smooth：按所选 GTNH 2.9.0（RWG2 2.0.6）或 2.9.1（RWG2 2.0.9）的默认大陆参数与 Perlin 噪声重放群系底图，含海岸、河流、火山和熔岩洞标记群系。首屏先显示原生群系选择预览，再细化为地形/地表结果；预览边界可能变化。已接入种子出生点估算、要塞、矿井、Village Names 村庄与海底神殿、天然传送门、洞室 LootGames、Roguelike／Thaumcraft 地表结构及刷怪笼候选。相关地形检查使用 RWG2 引擎，不回退到 Alpha 地形。固定样本通过 JVM 与原始 JAR 方法字节码对照；这不等同于完整游戏世界实测。

已接入：末地圆形示意底图；月球及部分星球的单一生物群系；HEE 岛屿和塔、混沌岛、主世界要塞/矿井、月球村庄/地牢、火星洞穴及部分星球地牢预测。

新增：LootGames 地牢、主世界史莱姆空岛、AE2 陨石候选、下界要塞和 Automagy 尖塔候选；下界史莱姆空岛算法已移植，但当前环境关闭。RWG 村庄位于私有本地函数包。原 Java 离线对照已通过；村庄、矿井及新增模组结构也通过当前实例样本复核。下界要塞仍以原 Java 离线对照为依据。

本地私有包另支持 Roguelike 地牢、Thaumcraft 灵气节点和邪术祭坛。已通过 20 组实例查询对照，保留原 Worker 对不确定区块的省略规则。Roguelike 的入口图标沿用参考 Amidst 对应的 Minecraft 结构图标，节点／祭坛沿用 Thaumcraft 图标。维护者需显式安装已校准的地表结构配置。

矿脉和流体的模式切换、筛选、详情及 CSV／JSON／JourneyMap 导出已接通；真实资源预测可通过显式安装已校准的私有包启用。41 个维度、252 组实例数值对照通过。未安装函数包时显示待接入状态，不展示示例矿脉。

基础 `dist/` 已含 RWG2 Smooth/BOP 底图；RWG-Alpha、暮色底图、洞穴函数和真实资源配置由完整校准发布包提供。本文其余旧版接入记录不代表所有能力都适用于 RWG2。HEE 结果按全新末地计算，岛屿形状不是实际方块轮廓。配置和模组版本会影响结果。

JVM 中间包、游戏 JAR、原始配置、存档、认证令牌和运行时采集目录均不包含在静态网页包中。
