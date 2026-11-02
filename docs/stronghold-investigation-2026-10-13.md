# 要塞定位排查（2026-10-13）

## 结论与适用范围

目前没有本次反馈的种子、实际坐标、GTNH 版本或存档记录，因此尚不能确定反馈根因。
已核对网页代码、采集过的 RWG 运行时字节码、Forge 1.7.10 原生生成器和定位调用链。
没有修改要塞坐标公式，没有加载或生成玩家存档区块。

1. **标准 RWG 的候选区块公式暂未发现偏差。** 使用原生选择器指令生成 263 个种子、789 个点的参考，
   网页全部一致，包含负数种子、超过 JavaScript 安全整数范围的种子和 long 极值。
2. **坐标含义确实不同。** 网页显示起始区块角点，原生候选列表返回区块中心；
   末影之眼在存在结构组件时还可以返回传送门房间中心或起始楼梯中心。
3. **原有使用须知不准确，已修正。** 标准 RWG 的群系搜索返回 null，不存在本应执行却被网页遗漏的最终群系偏移。
4. **兼容性仍有缺口。** 网页固定标准 RWG 的 3 个点、distance=32、spread=3，
   不读取玩家实际存档的生成器、Forge 最终事件替换结果或历史生成记录。
   因而不能把基础公式对照通过当作所有 GTNH 版本/存档的正确性证明。

## 一、网页到生成器的调用链

地图：`worker → createRwgProvider.predictStructures → rwgStructures → gpuCompute.structures → native.predictStructures`。
GPU 加速只替换相关矿井/模组扫描，要塞仍走 CPU 的 `native.predictStructures`。
`navigation.strongholdLocations` 的独立辅助函数得到相同结果；当前 `app.js` 没有调用它，
不能把桌面旧版“前往要塞”菜单的群系搜索问题直接归因到当前网页。

`map.js` 以标记的世界坐标投影图标中心，没有额外的要塞坐标偏移。
测试覆盖 RWG 入口、GPU 协调器回退入口、单方块窗口和相邻窗口的正负坐标边界。

标准 RWG 创建 `new MapGenStronghold()`，再经过
`TerrainGen.getModdedMapGen(..., STRONGHOLD)`。后者仍是需要核实的运行时替换入口。
采集的 `ChunkManagerRealistic` 已变换 class 中，`func_150795_a` 只有 `aconst_null; areturn`，
与 alpha-1.5.2 源码的 `findBiomePosition` 一致，不移动候选，也不消耗搜索随机数。
Biomes O' Plenty 增加允许群系名单，本身不能让这个返回 null 的 RWG 方法执行群系迁移。

## 二、同一个要塞可能对应不同坐标

| 坐标来源 | 含义 |
| --- | --- |
| 网页图标 | 起始区块角点 `(chunkX*16, chunkZ*16)` |
| 原生 `getCoordList` 的候选 | 起始区块中心 `(chunkX*16+8, chunkZ*16+8)` |
| 原生起始楼梯中心 | 标准构造下为 `(chunkX*16+4, chunkZ*16+4)` |
| 有传送门组件引用时的原生定位目标 | 传送门房间包围盒中心，无固定相对偏移 |

关键调用链：

`ItemEnderEye.onItemRightClick → World.findClosestStructure("Stronghold") →
RWG ChunkGeneratorRealistic → MapGenStructure.func_151545_a →
components[0].func_151553_a → Stairs2.func_151553_a`。

`MapGenStructure` 虽然调用第一个组件，`Stairs2` 却重写了该方法：
有 `strongholdPortalRoom` 引用时返回传送门房间中心；没有引用时才返回自身楼梯中心。
因此，“第一个组件”不等于“定位始终指向第一间楼梯”，更不能认为所有差值都是 `+8,+8`。
本次用原生 `Stairs2` 方法指令配合受控组件输入，验证了两个分支。

组装时 `PortalRoom.buildComponent` 将自身写入起始楼梯的 `strongholdPortalRoom`。
已检查的 NBT 读取逻辑逐个恢复 `Children`，`Stairs2` 没有额外的该引用恢复方法。
**源码层面的推断：** 新组装结构与从存档重载结构可能使用不同定位目标。
尚未在完整 GTNH 实例中实测重载；其他模组补丁可能改变该行为。

此外，原生定位优先遍历已准备的 `structureMap`，只有没有合适记录时才回退至候选列表。
因此末影之眼返回的位置还受到已有结构记录影响，不能直接当作独立种子公式的真值。

## 三、可以确定与尚待确定的情况

- 如果 `Stronghold.dat` 的 `ChunkX/ChunkZ` 与网页标记所在区块一致，基础选点没有偏差；
  应继续比较 `SHStart` 与 `SHPR` 的 `BB`，确认用户比较的是哪一个目标。
- 如果起始区块不同，应核对实际种子、`level.dat` 的生成器类型和参数、GTNH/模组版本、
  服务器自定义生成器、世界是否升级或导入过旧区块，以及最终强制替换的生成器类。
- 如果存档没有起点记录，不能据此单独判定预测错误：该区域可能尚未生成，或记录不完整。
- 地物填充顺序不参与已核对的标准 RWG 要塞候选环形公式，不能直接沿用矿脉的顺序解释。
  建筑是否放置、是否受破坏与候选区块选点应分别核验。

需要反馈的最小信息：种子、网页坐标、游戏内实际坐标、GTNH 版本，以及实际坐标的获取方式
（建筑/传送门、末影之眼、其他地图工具）。进一步可只读核对该存档的 `level.dat` 与 `data/Stronghold.dat`。

## 四、复跑与证据边界

- `tools/worldgen-compiler/StrongholdOracle.java`：提取本地 Forge 源码编译后的
  `MapGenStronghold.class` 选择器与 `StructureStrongholdPieces$Stairs2.class` 定位方法。
  保留原生 Java RNG、三角函数和取整指令；仅替换世界 API、群系搜索和简单坐标容器。
- `tests/fixtures/stronghold-native-reference.json`：263 个种子的原生候选区块中心，
  保存输入选择器 class 的 SHA-256。不是由网页公式生成的预期值。
- `tests/stronghold-native.test.mjs`：将网页起始区块角点与原生中心减去 `(8,8)` 后逐点比较。

需要 JDK 17+ 和 ASM 9 的 `asm`、`asm-tree`、`asm-commons`：

```text
javac -cp <ASM-classpath> -d <classes> tools/worldgen-compiler/StrongholdOracle.java
java -cp <classes-and-ASM-classpath> StrongholdOracle <MapGenStronghold.class> tests/fixtures/stronghold-native-reference.json
node --test tests/stronghold-native.test.mjs
```

`MapGenStronghold.class` 的同一目录需要有配套的 `StructureStrongholdPieces$Stairs2.class`。
没有把 Minecraft 的 class/JAR/源码加入发布包。参考执行不进行建筑组装、区块放置或游戏存档操作。
测试通过不能代替用户实例的实际生成器和存档核验。

## 源码依据

- [RWG alpha-1.5.2 群系管理器](https://github.com/GTNewHorizons/Realistic-World-Gen/blob/alpha-1.5.2/src/main/java/rwg/world/ChunkManagerRealistic.java)
- [RWG alpha-1.5.2 区块生成器](https://github.com/GTNewHorizons/Realistic-World-Gen/blob/alpha-1.5.2/src/main/java/rwg/world/ChunkGeneratorRealistic.java)
- 本地 Forge 1.7.10 开发参考：`MapGenStronghold`、`MapGenStructure`、`StructureStrongholdPieces`、
  `StructureStart`、`StructureBoundingBox`、`ItemEnderEye`。
- 此项目既有运行时 class 采集与桌面项目的 `docs/reference/stronghold-prediction.md`。
  桌面报告中的“第一个组件中心”需结合本次确认的 `Stairs2` 虚方法分支解释。
