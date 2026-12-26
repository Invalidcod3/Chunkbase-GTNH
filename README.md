# ChunkbaseNH

网页地址：https://chunkbasenh.beyomoes.com/

面向 GregTech: New Horizons 的浏览器种子地图。提供生物群系、结构、矿脉与流体筛选；地图计算在浏览器内完成，无需应用后端。

- [文档索引](docs/index.md)
- [v0.3.1 发布说明](docs/release-v0.3.1.md)

## 功能

- 设置中的“世界生成模式”和“矿脉生成算法”可以独立选择。默认使用 **RWG2 Smooth（2.9.1+）** 和 **GTNH 2.9.0+**。如果在 2.9.0 使用经典地形，选 **RWG-Alpha**，矿脉仍选 **GTNH 2.9.0+**。末地小行星跟随矿脉算法。详见[版本选择](docs/rwg2-smooth.md)与 [2.8.4 存档回归](docs/ore-generation-2.8.4.md)。
- RWG2 支持种子出生点估算、Roguelike／神秘时代结构、海底神殿、天然传送门、洞室 LootGames 和刷怪笼候选；保持原有入口和简单设置。
- 完整校准包包含 GTNH 2.9.0-beta-3 环境的 42 个维度底图与 41 个资源维度。
- 兴趣点、矿脉、流体、生物群系筛选，Roguelike 地牢按八种类型独立筛选。
- Amidst 风格图标、坐标网格与点位信息；双击 X/Z 编辑坐标并跳转。
- GPU 加速、计算线程数与算力分配设置；中文和英文界面。
- 深色界面、可折叠筛选面板、浏览器本地偏好保存；窄屏仅作基础适配。
- 使用须知和更新日志均可选择主世界模式。已读须知的用户会在新版本首次打开时看到更新日志，关闭后可从顶部的「信息」按钮再次查看。

地图按部署目录和已标识的环境保存视图。同一环境更新函数包或默认配置后，会恢复上次的种子、生成器、维度、坐标、缩放及筛选。升级时优先读取与旧版配置精确匹配的记录。若只能按校准环境匹配，且存在多个有效旧视图，页面保留旧记录并使用初始视图。

在「设置 → 种子历史」可切回最近 12 个视图。每个种子、维度和主世界生成模式组合各记一条，保留上次停留的坐标与缩放。切换时沿用当前的图层、筛选及其他配置。

设备报告的内存不高于 4 GiB 或逻辑处理器不超过 2 个时，网页会缩小 RWG 缓存，并在计算全部空闲一分钟后释放最后一个 Worker。已绘制的地图仍可查看，遇到新的计算任务时自动重建引擎。「设置 → 计算并行度」可查看实际线程上限。

刷新页面或重访旧视野时，网页会从浏览器的 IndexedDB 复用已完成的群系底图瓦片。预览和未算完的部分会继续计算，结构与资源按当前视野扫描。同一站点最多缓存 1024 块，原始样本合计最多 32 MiB，按写入时间淘汰。缓存校验失败或被浏览器清理时，相应瓦片会重新生成。地图右键菜单里的「重载地图」可主动重算当前世界的底图。

预测基于所附环境的生成规则，不能保证与不同模组版本、配置、已生成区块或存档修改一致。部分结构显示候选位置。导出与存档导入的底层代码保留，当前界面暂不提供入口。

## 本地开发

需要以下任一 Node.js 版本，推荐使用 24.x LTS 的最新补丁版。无第三方 npm 运行依赖。

| 版本分支 | 最低版本 |
| --- | --- |
| 22.x | 22.23.4 |
| 24.x | 24.22.1 |
| 26.x | 26.12.1 |

最低版本依据 [2026-10-21 Node.js 安全更新](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)，包含 TLS 证书校验等漏洞修复。各分支分别要求不低于表中版本；例如 24.19.0 不满足要求。其他主版本不在当前支持范围内。

本地开发、测试、构建及 Wrangler 命令行上传均应使用上述版本，可先运行 `node --version` 确认。Node.js 不随静态部署包发布，Cloudflare Pages 上的网站无需 Node.js 后端。

```sh
npm run dev
npm run check
npm test
```

开发服务器默认地址为 `http://127.0.0.1:4173/`，默认使用 `dist/` 中的基础引擎。请通过 HTTP 打开，不支持直接双击 HTML。

`node tools/check.mjs` 在独立 Node 进程中解析并链接静态模块，不执行页面或函数包。检查器使用随源码提供的 [Acorn](tools/vendor/acorn/README.md) 识别字面量动态导入和相对模块 URL，核对文件名大小写、版本目录隔离、静态循环依赖和首屏误加载。运行时拼接路径和实际交互由浏览器测试覆盖。可传入解压后的站点目录复查发布包。

按需运行 `npm run lint`。首次运行会通过 npm 获取 ESLint 10.17.0，禁用安装脚本。该检查覆盖网页、测试和工具中的重复键、数值精度丢失等问题，手写网页代码每行最多五条语句。编辑器可读取 [.editorconfig](.editorconfig)。日常开发、测试和离线构建仍可只用 Node.js。

`npm run test:browser` 使用临时 Chrome 配置和本机 HTTP 服务检查缩放、图层切换和结构筛选。测试使用固定地图样本，经页面和真实 Worker 运行。可用 `RWG_TEST_CHROME` 指定 Chrome 可执行文件。

完整的 Python 回归在 Windows、Python 3.12 和 JDK 21 上验证，覆盖 JVM 附加、中文路径和采集流程。先按 Maven 目录布局把 ASM 9.8 的 `asm` 和 `asm-commons` 放入 `.test-work/noise-compiler/repository/org/ow2/asm/`，例如 `asm/9.8/asm-9.8.jar`。在项目根目录运行以下命令。

```sh
node tools/build-agent.mjs
python tools/build-profile-agent.py
python -m unittest discover -s tests -p "test_*.py" -v
```

## 构建发布包

维护函数包可使用 [统一工作流](docs/worldgen-workflow.md)：`python tools/worldgen-workflow.py`。它区分已有运行时重新发布和从实例重采集，提供环境检查、独立工作目录、校准失败停止及恢复执行。

```sh
# 基础静态包与源码包
npm run build

# 完整发布源码 ZIP 已附 runtime/，可直接重建同一环境的部署包
npm run build:release
npm run verify:release
```

在维护者采集工作区第一次生成完整包时：

```sh
node tools/build-release.mjs --runtime-dir private-packs/rwg-local-preview
```

更新已有站点时，将已确认上线的部署包解压到 `artifacts/deployed/`，或传入 `--previous-deploy <当前在线部署的解压目录>`。本地打包不会改变这个目录。回滚时显式传入当前在线部署，保留旧标签页所需的模块。[版本保留与回滚](docs/release.md#保留上一版与回滚)

完整发布产物位于 `artifacts/`：

| 文件 | 用途 |
| --- | --- |
| `chunkbase-gtnh-source.zip` | 网页源码、测试、工具、文档以及本次发布所需的浏览器函数包 |
| `chunkbase-gtnh-cloudflare.zip` | 可直接上传 Cloudflare Pages 的完整静态网站，根目录为 `index.html` |
| `RELEASE-SHA256SUMS.txt` | 两个 ZIP 的 SHA-256 校验值 |
| `release-report.json` | 构建目录、文件数量及环境标识 |

源码仓库的 `dist/` 包含基础引擎及 RWG2 Smooth 底图；完整发布源码 ZIP 另附 `runtime/`，包含 RWG-Alpha、其他维度和资源函数包，以便不安装 Minecraft 也能重建该版本。`runtime/` 默认不纳入 Git，它作为版本发布附件提供。仅克隆仓库时，从同版本源码附件取得 `runtime/` 后再构建完整包。改变游戏环境需要重新采集与校准，见 [环境重建](docs/local-delivery.md)。

## 目录

| 目录 | 内容 |
| --- | --- |
| `dist/` | 手工维护的网页源码、引擎和界面素材，不是可删除的构建缓存 |
| `tests/` | 可独立运行的 Node.js 回归测试与固定参考数据 |
| `tools/` | 构建、验证、采集和素材导入工具；采集工具的外部依赖见对应文档 |
| `tools/release-assets.mjs` | 打包时生成 Cloudflare 响应头和 404 页面 |
| `docs/` | 架构、功能、验证与历史开发记录 |
| `runtime/` | 完整源码发布附件中附带的已编译浏览器函数及必要环境数据 |

游戏 JAR、存档、原始采集会话、连接凭据、编译缓存和本机诊断文件不进入发布包。

## 制作与许可

网页作者：**InvalidCode**。基于 [Amidst-GTNH](https://github.com/Invalidcod3/Amidst-GTNH) 与 Amidst 的工作；Amidst 原作者为 Skidoodle（skiphs），并包含其他贡献者的工作。感谢 GTNH、各模组作者及维护团队，矿物译名参考 Kiwi 的 [Translation-of-GTNH](https://github.com/Kiwi233/Translation-of-GTNH)。

网页代码遵循 [GPL-3.0](LICENSE)。第三方代码、素材与译文保留各自来源及许可，详见 [来源说明](dist/NOTICE.md)。
