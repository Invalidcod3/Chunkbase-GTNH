# 文档索引

## 使用与发布

- [v0.3.1 发布说明](release-v0.3.1.md)
- [v0.3.0 发布说明（历史）](release-v0.3.0.md)
- [v0.2.2 发布说明（历史）](release-v0.2.2.md)
- [v0.2.1 发布说明（历史）](release-v0.2.1.md)
- [v0.1.0 发布说明（历史）](release-v0.1.0.md)
- [发布源码与 Cloudflare 部署](release.md)
- [本地包与环境重建](local-delivery.md)
- [函数包统一工作流](worldgen-workflow.md)
- [页面布局与交互](theme-layout.md)
- [设备兼容性](device-compatibility-2026-09-16.md)

## 实现

- [数据流与架构](architecture.md)
- [RWG2 Smooth 与主世界模式切换](rwg2-smooth.md)
- [GPU 加速](gpu-rendering.md)
- [算力分配](compute-allocation.md)
- [地图性能](map-performance.md)
- [地图内存管理](map-memory-management.md)
- [坐标网格](coordinate-grid.md)
- [扩展维度](extra-dimensions.md)
- [资源预测与地形重抽](resource-prediction.md)
- [2.8.4 矿脉版本](ore-generation-2.8.4.md)
- [末地与小行星](asteroids.md)
- [出生点](spawn-sync.md)
- [村庄预测](village-prediction.md)
- [要塞定位排查](stronghold-investigation-2026-10-13.md)
- [暮色与刷怪笼](twilight-and-dungeons.md)
- [地牢扫描与并行复用](dungeon-performance.md)

## 检查与性能复测

以下命令均从 Web 仓库根目录运行。完整预览指 `private-packs/rwg-local-preview/`，只做源码检查时无需准备它。

| 用途 | 入口与输入 |
| --- | --- |
| 基础回归 | `node tools/check.mjs` 检查模块图与本地引用，`node --test tests/*.test.mjs` 运行单元和参考数据测试。[开发环境](../README.md#本地开发)列出可选的 ESLint 和 Python 校验步骤。 |
| 浏览器交互 | `node tools/test-map-browser.mjs` 使用临时 Chrome 验证启动与恢复、视图切换、筛选、绘制和导出。传入 `--webgpu` 可在支持 WebGPU 的机器上对照矿井存档。 |
| 完整预览 | `node tools/verify-extra-preview.mjs` 和 `node tools/verify-resource-preview.mjs` 核对维度、菜单与图层。另用 `node tools/verify-asteroid-preview.mjs` 及 `node tools/verify-parallel-preview.mjs --dungeons --allocation=100` 检查 Worker 结果与顺序。 |
| 性能定位 | [瓦片内存基准](../tools/benchmark-map-memory.mjs)和[地牢基准](../tools/benchmark-dungeons.mjs)的输入不同，分别见[地图内存](map-memory-management.md)与[地牢性能](dungeon-performance.md)。`node tools/profile-core.mjs` 使用完整预览，在 `.test-work/cpu-profile-2026-09-15/` 写入并覆盖同名采样文件。 |
| 发布及回滚 | [发布步骤](release.md)说明如何在构建后核对源码 ZIP 与 Git、保留上一代运行目录，以及用 [Chrome 切换三个部署目录](../tools/test-release-browser.mjs)。 |

## 历史记录

- [工程审计与修复进度](audit-2026-11-30.md)按复核日期区分原始问题和后续结论。[首开复测](map-first-load-verification-2026-12-03.md)记录了可选目录对首屏和首次搜索的不同影响。
- [发布前开发记录](development-history.md)、`audit-*`、`fixes-*` 及带日期的性能数据保留当时的输入、测量和复核依据。[早期兼容性脚本](../tools/audit-compute-compatibility.mjs)与[复查脚本](../tools/audit-followup-2026-09-15.mjs)沿用原路径，便于查阅旧报告。当前支持范围以 README、发布说明和随包环境目录为准。
