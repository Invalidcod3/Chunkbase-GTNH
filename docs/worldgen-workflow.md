# 函数包统一工作流

入口为 `python tools/worldgen-workflow.py`，只使用 Python 标准库，复用已有采集器、编译器、校准和发布脚本。配置路径支持空格和中文，所有相对路径以配置文件所在目录为基准。Windows 的 JVM 附加通道存在中文路径限制，因此 `refresh` 要求工具源码所在路径只含 ASCII 字符（检查时会明确提示）；游戏实例路径可保留中文，`release` 不受此限制。

需要 Python 3.10+ 和满足 `package.json` 要求的 Node.js；全量重采集另外需要 JDK 17+、已有离线编译缓存和明确指定的游戏实例。

## 已有完整运行时：重新发布网页

适合更新界面、搜索或交互，沿用同一整合包环境。无需启动游戏或重新采集。

```text
python tools/worldgen-workflow.py init --mode release --config private-packs/release-workflow.json
python tools/worldgen-workflow.py check --config private-packs/release-workflow.json
python tools/worldgen-workflow.py plan --config private-packs/release-workflow.json
python tools/worldgen-workflow.py run --config private-packs/release-workflow.json
```

`init` 自动选择项目中的 `runtime/` 或 `private-packs/rwg-local-preview/`，可在配置中修改。检查会拒绝只有 RWG2 的基础 `dist/`，要求完整函数包和环境元数据。执行会运行所有 Node 测试、Python 的运行时工具和工作流测试、完整打包和归档校验。需要采集器 JAR 的 JVM 集成测试在 `refresh` 中重新构建辅助程序后执行；重新发布现有运行时不依赖这些采集工具。

`release` 和 `refresh` 均支持可选的 `previousDeploy` 配置项。可填写当前在线部署包的解压目录。未指定时，工作流将本机的 `artifacts/deployed/` 一同复制到隔离工作区，并在恢复执行前检查其内容是否改变。同版源码附件重建仍优先使用 `runtime/` 自带的历史文件。[版本保留与回滚](release.md#保留上一版与回滚)

## 更新整合包：从实例重新采集

```text
python tools/worldgen-workflow.py init --mode refresh --config private-packs/refresh-workflow.json
```

填写生成的 JSON：

| 字段 | 内容 |
|---|---|
| `environment` | 当前已审查配方为 `GTNH 2.9.0-beta-3`；新环境会明确停止，需先扩展适配及环境元数据 |
| `instance` | 包含 `.minecraft/mods` 和 `.minecraft/config` 的实例目录 |
| `pid` | 已启动的对应游戏 Java 进程 ID；必须自行核对，不自动猜测 |
| `compilerCache` | 已有离线缓存目录，默认 `.test-work/noise-compiler`。重采集开始前会检查 Maven 启动器、配置、编译插件及 TeaVM、ASM 的关键文件。单独编译 RWG2 时可用 `--compiler-cache` 指定同一目录。 |
| `referenceSource` | 已审查的 Amidst-GTNH 源码根目录，包含 `gtnh-worker/` |
| `rwg2Sources` / `rwg2Jar` | RWG2 源码 JAR 和原始 JAR；当前适配固定 2.0.6 的哈希 |
| `mappings` | MCP stable 12 CSV 目录（`methods.csv`、`fields.csv`） |
| `coverageTargets` / `extraTargets` | 已审查的 RWG 覆盖及额外取样计划 JSON，不是旧参考结果 |

取样计划格式为 `{"targets":[{"seed":"0","chunk":[0,0]}]}`。实际维护应覆盖各群系、边界、负坐标和大整数种子，不能用一个样本代替覆盖计划。既有工作区可选择 `private-packs/runtime-session/coverage-targets.json` 及对应额外计划；必须核对它们是否仍覆盖新环境。

然后运行：

```text
python tools/worldgen-workflow.py check --config private-packs/refresh-workflow.json
python tools/worldgen-workflow.py check --config private-packs/refresh-workflow.json --probe-worker
python tools/worldgen-workflow.py plan --config private-packs/refresh-workflow.json
python tools/worldgen-workflow.py run --config private-packs/refresh-workflow.json
```

`check` 只检查本地输入；`--probe-worker` 只发送只读 hello。`plan` 不执行任何命令。`run` 才会对明确指定的 JVM 附加现有采集器：读取生效配置、注册表和生成类，并随后发送校准查询；不启动游戏、不修改启动参数、不进行部署。保持实例的模组和配置不变。

单独采集资源时，前置检查使用协议 21 的只读 `prospecting_catalog`。该接口可避开通用 `hello` 枚举扩展群系时遇到的 255 上限。全量工作流仍需通过群系相关检查。[资源采集器](../tools/capture-resources.py)

阶段顺序：

1. `capture`：检查 Worker 协议，采集 RWG、资源、洞穴/暮色、小行星、扩展维度、固定群系和出生点输入。
2. `compile`：提取保守 JVM 依赖闭包，调用已审查切片适配器，编译 RWG、暮色、洞穴、空间、出生点和 RWG2。RWG2 保留原始 JAR 对照。
3. `calibrate`：生成/读取查询计划，重新采集游戏端参考值，逐项校准并产生绑定代码与输入哈希的报告。空间群系的元数据依赖本阶段的参考值，随后完成准备。
4. `package`：组装所有可选函数包，运行测试、完整发布构建和 ZIP 校验。校准失败时不会进入此阶段。

## 隔离、日志与恢复

每次运行创建 `artifacts/worldgen-workflow/<运行标识>/workspace/`，复制当前源码及明确选择的输入。不会修改原 `dist/`、既有采集目录或已发布的 v0.2.1 ZIP。全量更新不会复制旧的 `runtime-session` 或旧校准报告。编译缓存和参考源码复制到独立目录，可能需要额外磁盘空间；工具不会自动下载或安装依赖。

运行目录包含 `state.json`、`logs/<步骤>.log` 和失败重试前保存的 `failed-outputs/`。状态记录输入指纹和已完成产物的 SHA-256，不保存 Worker token。命令参数以数组传递，不拼接 shell 命令。

分阶段执行和恢复：

```text
python tools/worldgen-workflow.py run --config private-packs/refresh-workflow.json --until capture
python tools/worldgen-workflow.py status --resume artifacts/worldgen-workflow/<运行标识>
python tools/worldgen-workflow.py run --config private-packs/refresh-workflow.json --resume artifacts/worldgen-workflow/<运行标识>
```

只跳过记录为成功且产物哈希一致的步骤。失败步骤的新输出必须重新产生，不把旧文件当成功结果。项目源码、独立工作区源码、配置或外部输入（包括编译缓存）已改变时需开始新运行；旧证据完整保留。修改适配代码后也应开始新运行，避免拿旧校准结果发布。异常强制终止可能留下运行锁；核对锁内 PID 已退出后，才能移除锁再恢复。

完成后终端给出独立工作区的 `artifacts/chunkbase-gtnh-cloudflare.zip` 路径，另有源码 ZIP 和 `RELEASE-SHA256SUMS.txt`。使用该次运行的路径，不要误拿项目根目录下的历史 ZIP。更新未完成前不要使用工作区里的中间产物。

## 遇到人工适配时

| 停止原因 | 处理位置 |
|---|---|
| 新整合包环境 | `worldgen_steps.py`、各输入适配器、`build-rwg-preview.py`、`build-release.mjs` 的环境身份与配置 |
| Worker 协议变化 | `worker-query.py`、各 capture 脚本、Java 采集器及校准器；完整链当前仍有协议 21 限制，不能只放宽一个判断 |
| RWG 类、对象布局或 surface 变化 | `worldgen-compiler/runtime-profile.json`、`surface-adapter-profile.json`、`terrain-profile.py` 和 Java 适配器 |
| 暮色/洞穴/空间类变化 | `generation-adapters.json`、`space-compiler/accepted-inputs.json` 与对应编译器 |
| RWG2 源码或 JAR 变化 | `rwg2-compiler/profile.json`、Java 适配源码、原始 JAR 对照与映射 |
| 资源注册表、维度或群系别名变化 | 资源采集器、`dimension-names.json`、`space-biome-aliases.json` 和查询计划 |
| 数值校准失败 | 对应 `calibrate-*.mjs` 的日志、该次采集样本和浏览器输出 |

不存在“自动接受新哈希”或“忽略校准继续发布”开关。保守依赖提取报告可能包含完整 Minecraft/Forge 的未解析类；统一入口保留报告，仍要求后续固定切片编译与校准通过，不把依赖闭包声明成完整游戏运行时。

当前统一入口的验证包括模拟失败/恢复测试和真实完整运行时的发布流程。对新实例的整套在线重采集必须使用明确的实例与 PID 实测，离线测试不能替代该验收。
