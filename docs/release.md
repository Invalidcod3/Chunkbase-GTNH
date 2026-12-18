# 源码与网页发布

当前版本为 0.3.1。[源码仓库](https://github.com/Invalidcod3/Chunkbase-GTNH)

本版内容见 [v0.3.1 发布说明](release-v0.3.1.md)。发布附件由维护者在完成验证后手动上传。

## 生成与检查

本地开发机、构建机及运行 Wrangler 的环境均需满足 [Node.js 版本要求](../README.md#本地开发)：22.x 不低于 22.23.4、24.x 不低于 24.22.1，或 26.x 不低于 26.12.1。推荐使用 24.x LTS 的最新补丁版，操作前先运行 `node --version` 确认。

1. `npm run check` 与 `npm test`。
2. 在维护者工作区执行 `node tools/build-release.mjs --runtime-dir private-packs/rwg-local-preview`；解压完整源码发布包后执行 `npm run build:release`。
3. `npm run verify:release` 检查 ZIP 校验和、CRC、归档路径、敏感文件、已知凭据格式以及 Cloudflare 文件数量/大小限制。
4. 将源码 ZIP 解压到独立目录，运行检查、测试和 `npm run build:release`。重建后的网页 ZIP 应与原网页 ZIP 的 SHA-256 一致。

构建不会改写或删除采集工作区。它使用当前 `dist/`，附加指定浏览器包的 `packs/`、环境配置、构建标识与校准来源；不会复制旧 UI、诊断页面、游戏 JAR 或原始采集目录。新 staging 目录及两个 ZIP 的路径记录在 `artifacts/release-report.json`。

完整包构建及验包时按 [view-profile.json](../tools/view-profile.json) 的顺序，将每个文件的 CRLF 转为 LF，分别计算 SHA-256，再对拼接的小写十六进制字符串计算 SHA-256。所得 `viewProfileId` 用于[兼容历史视图](map-memory-management.md#首次安装与恢复)。旧包可缺少该字段，已有值与实际输入不符会停止构建。校准输入发生变动后，先复核维度 ID、生成器和资源配置，再决定是否在 [preferences.js](../dist/preferences.js) 里将新指纹加入兼容范围。不要以版本号或环境名称代替校验。

发布包同时包含 RWG2 Smooth 与 RWG-Alpha。构建合并 `dist/packs/` 与指定运行时的目录，同 ID 采用当前仓库版本；旧运行时不能覆盖新增的 Smooth 入口。设置中的默认模式是 Smooth，旧存档可手动选择 Alpha。RWG2 的固定环境与支持范围见 [模式说明](rwg2-smooth.md)。

### 保留上一版与回滚

**确认发布成功后**，将实际上传的部署 ZIP 解压到干净目录，核对入口和 `release-layout.json` 后，用整份目录替换本机的 `artifacts/deployed/`。入口应位于 `artifacts/deployed/index.html`。不要把几个版本叠加解压。构建只读取这个目录，预览包和本地构建报告不会改变已上线版本的记录。

也可用 `--previous-deploy` 单次指定当前在线部署的解压目录，或填写对应构建报告中的 `deploymentDirectory`。

```sh
node tools/build-release.mjs --runtime-dir private-packs/rwg-local-preview --previous-deploy <当前在线部署的解压目录>
node tools/verify-release.mjs
```

部署包共用一份界面素材，保留当前及紧邻上一代的完整 JS 和 JSON。每代以全部运行文件的路径和字节计算 SHA-256，页面模块、Worker 和函数包一起放入 `r/<SHA-256>/`。首次迁移从旧部署逐字节保留平铺地址；下一代升级后保留上一个版本目录。页签跨过两个不同运行版本后，若首次打开已移除的模块，需要刷新页面。仅重打同一代会继续保留已有上一代。总数超过 1,000 时构建会在写出发布 ZIP 前停止。

构建报告通过 `retentionSource` 记录选择依据，`layout.current` 和 `layout.previous` 记录版本哈希。依次优先使用显式传入的 `--previous-deploy`、同版源码包中的 `runtime/retained.json`、已确认上线的 `artifacts/deployed/`。构建不会根据 `release-report.json`、版本号或文件日期推测线上版本。所选部署的入口或运行文件校验失败时，构建停止。全新站点没有历史输入时只打包当前代，报告中 `retentionSource` 为 `null`。更新已有站点前，请将 `layout.previous.hash` 与当前线上 `release-layout.json` 的 `current` 比对。同代重打时检查其已保留的上一代。

**回滚 B 到 A** 时，解压 A 的完整源码包，从 A 运行下列命令，把当前在线的 B 作为上一代带入回滚包。这样新打开的页面运行 A，仍开着的 B 标签页可以首次加载 B 的模块。直接重新上传当年的 A 部署包只包含当时保留的历史。

```sh
node tools/build-release.mjs --previous-deploy <B 部署包的解压目录>
node tools/verify-release.mjs
```

有三份解压好的标准部署包时，可用临时 Chrome 配置在同一回环地址演练升级与回滚。三个参数分别是原站、候选版本和按上面步骤重建的回滚包，均须带版本目录。测试会在切换后让旧页面首次核查下界矿脉，回滚后让新版页面首次搜索植被，检查两次延迟加载的版本目录与种子恢复。随后用两种非默认地形与矿脉算法搭配及一组默认搭配往返，比较再次升级前后的种子、算法、坐标、缩放和末地候选数。

v0.3.1 关闭时会丢弃独立的矿脉算法字段。新版为每份视图额外保留一条非默认选择，只有站点、安装环境、种子、维度和地形生成器都相符且主记录没有算法字段时才恢复。切回默认值会清除这条记录。浏览器禁止写入或清空本地存储时，无法通过此机制找回旧版丢失的选择。

```sh
node tools/test-release-browser.mjs <原站目录> <候选包目录> <回滚包目录>
```

相同站点路径和环境的视图偏好随版本保留。磁盘瓦片沿用运行版本、环境和调色板隔离。只对包内版本目录下的 JS 设置一年浏览器缓存，首页、JSON 和平铺地址均重新验证。Pages 对重叠规则按顺序处理，生成的规则先移除通用缓存头，再设置 `immutable`。[Cloudflare 响应头规则](https://developers.cloudflare.com/pages/configuration/headers/)

### RWG-Alpha 校准

打包前会核对 `packs/rwg/spawn-provenance.json`、对应源码、地形参考数据和实际安装的引擎及配置。发布校验还会分别读取源码 ZIP 与部署 ZIP 的当前代，检查清单一致。上一代按其归档哈希原样保留。

如果看到 `Stale RWG-Alpha calibration`，先检查列出的文件。完整源码附件应使用与其源码匹配的 `runtime/`。维护者已有本地采集数据时，可运行以下命令重新校准和组装。若其他报告也已过期，先执行相应校准并检查差异，或按[统一工作流](worldgen-workflow.md)重新采集。请保留真实校准结果，不要手改清单中的哈希。

```sh
node tools/calibrate-spawn.mjs
python tools/build-rwg-preview.py --resources --surface --asteroids --twilight --dungeons --space
node tools/build-release.mjs --runtime-dir private-packs/rwg-local-preview
node tools/verify-release.mjs --check-git
```

## GitHub

仓库保留 `dist/`、`tests/`、`tools/`、`docs/`、README、LICENSE 和包元数据。不要提交 `.openai/`、`.github/`、`deploy/`、`artifacts/`、`private-packs/`、运行凭据或游戏实例。前三个目录也不收录进源码 ZIP；本地副本可保留。Cloudflare 响应头和 404 页面由 `tools/release-assets.mjs` 在打包时生成，构建不依赖本地部署目录。GitHub Actions 工作流不再随仓库发布。

以 `v0.3.1` 创建版本发布，附上：

- `chunkbase-gtnh-source.zip`：完整可重建源码，含本次部署的浏览器函数包。
- `chunkbase-gtnh-cloudflare.zip`：完整静态部署包。
- `RELEASE-SHA256SUMS.txt`：校验和。

GitHub 自动生成的 Source code ZIP 只包含 Git 已跟踪文件；它不等同于另附的完整源码 ZIP。完整包的 `runtime/` 已保留生成后代码与校准来源；Java 原始游戏文件不随包提供。重新采集而非重复打包需要本机游戏环境及相关工具，见 [本地重建](local-delivery.md)。

维护者在 Web 仓库中提交准备发布的改动、重新构建后，运行 `node tools/verify-release.mjs --check-git`。除常规发布校验外，该命令还会把源码 ZIP 中的文件与当前提交（`HEAD`）逐字节比较，列出未提交、漏打包或内容不同的文件。随附件提供的 `runtime/` 不参与 Git 比较。独立解压源码包后仍可运行 `npm run verify:release`，无需 Git。

普通源码统一使用 LF 换行。`.gitattributes` 对逐字节校验的桌面快照、RWG2 和 RWG-Alpha 参考数据禁用换行转换。请保留这些文件的原始格式，以便 Git 克隆、源码 ZIP 与来源记录的校验值一致。

## Cloudflare Pages

新项目建议名为 `chunkbase-gtnh`。这是纯静态网站，不需要数据库、Pages Functions、应用密钥或服务器端环境变量。

### 控制台上传

在 Workers & Pages 中创建 Pages 的直接上传项目，选择 `chunkbase-gtnh-cloudflare.zip` 并部署。上传的 ZIP 根目录直接含 `index.html`，不要再套一层源码目录。

### 命令行

通过官方 Wrangler 登录后，使用构建报告中的 `deploymentDirectory`：

```sh
npx wrangler pages project create chunkbase-gtnh --production-branch main
npx wrangler pages deploy <deploymentDirectory> --project-name chunkbase-gtnh --branch main
```

Wrangler 上传目录，控制台可以上传 ZIP。直接上传项目以后不能直接切换为 Git 集成项目；需要自动部署时另行配置合适的项目。详见 [Cloudflare 官方直接上传文档](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

`_headers` 让未带内容哈希的模块与环境目录在更新后重新验证缓存，并设置正确的内容类型保护。独立 `404.html` 避免不存在的模块路径被当作地图首页返回。

部署后检查首页、主世界/暮色/太空维度、矿物/流体筛选、设置与信息面板，并核对完整包环境标识。网站域名改变后，旧本地预览的浏览器偏好不会自动迁移。
