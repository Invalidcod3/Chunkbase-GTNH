# Chunkbase NH 首次加载与 Cloudflare 部署性能复核报告（2026-12-03）

- **对应简报**：[map-first-load-2026-12-03.md](map-first-load-2026-12-03.md)（基于生产站点 `chunkbasenh.beyomoes.com` 过去 7 天约 1,340 次页面浏览，其中中国大陆约 1,080 次 / 80.6%）
- **复核方式**：基于仓库源码、构建配置与静态依赖图只读核查（未改动源码与测试）
- **核心结论**：结合源码与静态依赖统计，定位出 **4 类可实证的冷启动与回访瓶颈**，直接解释了线上“页面完整加载 P75 = 8.99 秒（中国大陆 10.25 秒）、处理项 7.25 秒、弹窗截图开始下载前等待 1.26 秒、筛选面板 93 次布局偏移”等现象；同时明确排除 **2 项非前端代码瓶颈**，避免在无收益方向上消耗改造精力。

---

## 一、首块真实地形的串行等待链（对应简报问题 1 & 2）

在冷缓存条件下，从打开首页 `GET /` 到画布绘制出**第一块真实 RWG2 地形瓦片**，需要经过约 **10–13 层串行网络跳数**：

1. **HTML 文档加载**：`GET /` 返回 [dist/index.html](../dist/index.html)。`<head>` 仅通过 `<link rel="modulepreload">` 预加载了 `page-language.js` 与 `notice-diagram.js`（[dist/index.html#L14-L16](../dist/index.html#L14-L16)），**并未预加载核心入口 `app.js` 或函数包目录 `packs/registry.json`**；`<script type="module" src="./app.js">` 位于文档底部 [dist/index.html#L442](../dist/index.html#L442)。
2. **`app.js` 静态模块树下载与解析**：[dist/app.js](../dist/app.js) 静态导入 **64 个 ESM 模块、最大深度 4 层**（合计 **567.1 KiB 原始 / 144.7 KiB gzip**）。浏览器必须全部下载并解析整棵依赖树后，才开始执行 `app.js` 第 1 行。
3. **启动清单与 Worker 初始化**：执行到 [dist/app.js#L93-L99](../dist/app.js#L93-L99) 才发起 `fetch('./packs/registry.json')`（34.3 KiB raw / 3.8 KiB gzip）、`fetch('./environment.json')`、`fetch('./build-info.json')` 与 `new Worker('./engine/worker.js')`；而 [dist/engine/worker.js](../dist/engine/worker.js) 又包含 **17 个静态模块、最大深度 3 层**（**100.5 KiB 原始 / 36.3 KiB gzip**）。
4. **首屏请求门控**：[dist/app.js#L728-L789](../dist/app.js#L728-L789) 必须 `await startupData` 全部落地后，才调用 `view.setWorld(seed, dimension)`，并在下一帧 `requestAnimationFrame` 的 `ensureTiles()` 中发出首个 `sampleBiomes` 请求。
5. **默认生成器动态加载**：Worker 收到首个 `sampleBiomes` 后，[dist/engine/packs.js#L138-L141](../dist/engine/packs.js#L138-L141) 才开始动态拉取 [rwg2-209/factory.js](../dist/packs/rwg2-209/factory.js)（0.8 KiB raw / 0.4 KiB gzip）、[rwg2-209/selection.js](../dist/packs/rwg2-209/selection.js)（**848.8 KiB raw / 125.4 KiB gzip**）、[rwg2-209/profile.json](../dist/packs/rwg2-209/profile.json)（96.9 KiB raw / 8.8 KiB gzip），随后继续导入 [rwg2/factory.js](../dist/packs/rwg2/factory.js) → [dist/engine/rwg-provider.js](../dist/engine/rwg-provider.js) 等子模块，完成首次采样并回传主线程绘制。

对占 80.6% 流量的中国大陆跨境访问而言，单次 RTT 往往在 200–400 ms，10+ 跳串行请求再叠加全站 `max-age=0` 回访重验证，构成了首屏慢与 `domComplete` 拉长的主因。

---

## 二、按潜在收益排序的问题清单、最小验证实验与验收指标

### 1. `[P0]` 全站 `max-age=0, must-revalidate` + 关键入口未预加载

* **源码依据**：
  * [tools/release-assets.mjs#L6-L10](../tools/release-assets.mjs#L6-L10) 为 `_headers` 的 `/*` 统一设置了 `Cache-Control: public, max-age=0, must-revalidate`。这导致**即使是热缓存回访用户**，每次打开页面也必须把 64 + 17 个 JS 模块、CSS、字体与 ~100 张静态图标逐一向 Cloudflare 节点发起 `304` 条件重验证，无法零往返复用本地浏览器缓存。
  * [dist/index.html#L14-L16,L442](../dist/index.html#L14-L16) 未在 `<head>` 预加载 `app.js` 及其核心运行路径模块，也未提前触发 `packs/registry.json` 获取。
* **最小验证实验**：
  1. 先对不变或版本化的静态素材（如 `assets/` 下的图标、字体、发布截图）在 `_headers` 放开长期缓存（例如 `max-age=86400`，若路径带版本/指纹可进一步使用 `immutable`），HTML 与不带指纹的入口文件保持 `must-revalidate` 保证更新及时。
  2. 在 `<head>` 为 `app.js` 核心入口与 `packs/registry.json` 增加预加载提示（或评估在 Worker 初始化阶段预热默认生成器模块），避免等整棵静态树执行完才发后续请求。
* **验收指标**：
  * 热缓存回访（在 Chrome DevTools / 代理模拟 300 ms RTT）下的 `304` 条件请求数显著下降。
  * 冷/热缓存下的“首块真实地形绘制时间”和网络瀑布总串行跳数明显缩短。
  * `npm run verify:release` 校验通过，更新站点后客户端不出现新旧脚本混用报错。

### 2. `[P0]` 启动时无条件并发拉取 ~100 张当前不可见 PNG 图标

* **源码依据**：
  * [dist/app.js#L221-L226](../dist/app.js#L221-L226)：在 `await startupData` **之前**同步遍历整个 `assetNames` 表（含暮色森林 20+ 图标、太空各行星、Roguelike 全部子类型等），一次创建 **89 个 `new Image()`、触发 62 张独立 PNG 请求**（合计 **66.3 KiB**）。
  * [dist/theme-ui.js#L28-L30,L69-L78,L269](../dist/theme-ui.js#L28-L30)：初始化 `dimensionMenu.sync()` 时，为处于隐藏收起状态的维度下拉列表一次性生成全部 **42 个维度图标 `<img src="./assets/ui/dimension-*.png">`**，且未设置 `loading="lazy"`。
  * 这近 100 个图标请求在首屏全部并发发出，不仅与 `registry.json`、`worker.js`、`rwg2-209/selection.js` 及弹窗截图争夺并发连接与带宽，而且全部计入 `domComplete`（对应 Cloudflare 面板 **P75 页面完整加载 8.99 秒 / 处理 7.25 秒**）。
* **最小验证实验**：
  1. 结构图标改为**绘制命中或图例展示时按需加载**（可直接参考 [dist/resource-view.js#L21](../dist/resource-view.js#L21) 已有的资源图标按需缓存与 `onload` 重绘机制），首屏最多只预热当前维度常用几项。
  2. `dimensionMenu` 的 42 个隐藏下拉选项改为**首次打开菜单时再渲染选项 DOM**（或至少为选项图标加上 `loading="lazy"`）。
* **验收指标**：
  * 冷启动到 `window.load` 的 HTTP 请求数减少 **~90–100 个**，`domComplete` 明显下降。
  * 切换维度、打开维度菜单以及主世界/暮色/太空结构图标渲染无缺失或持久空白。

### 3. `[P1]` `app.js` 关键路径静态导入 230+ KiB 交互后才用到的纯数据目录

* **源码依据**：经静态依赖追踪，以下大体积模块在首屏默认视角（主世界 `STRUCTURE` 图层、未点开搜索/导出）下完全用不到，却阻塞了 `app.js` 启动与 `startupData` 发起：
  * `app.js -> theme-ui.js -> biome-search.js ->` [dist/data/vegetation-catalog.js](../dist/data/vegetation-catalog.js)（**164.3 KiB raw / 13.0 KiB gzip**，深度 3）
  * `app.js -> resource-icons.js ->` [dist/assets/resources/catalog.js](../dist/assets/resources/catalog.js)（**54.0 KiB raw**，深度 2，默认 `STRUCTURE` 图层不用）
  * `app.js -> theme-ui.js -> biome-search-ui.js ->` [dist/assets/vegetation/catalog.js](../dist/assets/vegetation/catalog.js)（**6.7 KiB raw**，深度 3）
  * `app.js -> resource-names.js ->` [dist/i18n/resource-terms.js](../dist/i18n/resource-terms.js)（**15.2 KiB raw**，主线程与 Worker 双方均静态导入）
  * `app.js -> map-exports.js ->` [dist/export.js](../dist/export.js)（**14.1 KiB raw**，仅导出时使用）
* **最小验证实验**：
  * 先拆分体积最大的两处：将 `biome-search` + `data/vegetation-catalog.js`（164.3 KiB）改为聚焦或输入 `#biome-search` 时动态 `import()`；将 `assets/resources/catalog.js`（54.0 KiB）改为切换到 `ORES` / `FLUID` 图层时动态 `import()`。
* **验收指标**：
  * `app.js` 首屏静态模块树原始体积减少 **~220 KiB（约 39%）**，启动到首个 `sampleBiomes` 发出的时间提前。
  * 群系植被反查与矿脉/流体图标渲染功能及对应单测全部通过。

### 4. `[P2]` 弹窗截图延迟与筛选面板布局偏移（对应简报问题 3 及线上异常）

1. **更新弹窗截图等待 1.26 秒的成因与优化**：
   * **依据**：[dist/index.html#L207-L208,L226-L227](../dist/index.html#L207-L208) 中 `map-context-menu.png`（~60 KiB）与 `ore-verification.png` 均位于默认关闭的 `<dialog id="update-dialog">` 内且带有 `loading="lazy"`。浏览器必须先等 [dist/startup-notices.js](../dist/startup-notices.js) 及其 3 个依赖完成加载并由 [dist/notice-dialogs.js](../dist/notice-dialogs.js#L59) 调用 `showModal()` 后，才会开始发现并下载这两张图片——这直接对应简报中 **1.26 秒的“开始加载前等待”**。已读回访用户因弹窗不打开，不会触发懒加载下载（无额外传输）。
   * **最小验证实验**：将 60 KiB PNG 替换为压缩 WebP 或较小的弹窗预览缩略图（`<a>` 保留点击查看原图），并在 `showUpdate()` / `showUsage()` **确定打开弹窗时**再即时赋值 `src`（去掉闭合弹窗上 `loading="lazy"` 的额外探测等待）。
   * **验收指标**：仅看得到弹窗的用户其弹窗 LCP 明显缩短；已读回访用户图片传输量为 0；弹窗图片下载不挤占地图核心包与瓦片请求。
2. **筛选面板 `#filter-panel` 出现 93 次 CLS 的成因与优化**：
   * **依据**：窄屏（`<= 700px`）下，[dist/index.html#L97](../dist/index.html#L97) 初始虽给 `#filter-panel` 标了 `data-initializing` 隐藏视觉内容，但面板节点仍占展开宽度；直到 `app.js` 下载完 64 个模块并 `await startupData` 后，[dist/theme-ui.js#L157-L158](../dist/theme-ui.js#L157-L158) 才调用 `collapse(true)` 将宽度收缩为 `0`，造成一次迟到的视口布局偏移。
   * **最小验证实验**：在窄屏媒体查询（`<= 700px`）中让未显式展开前的侧边栏初始布局直接处于收起宽度（或零占宽状态），避免脚本就绪后才触发宽度收缩。
   * **验收指标**：移动端/窄屏冷启动 CLS 保持 `0`，不再记录 `#filter-panel` 布局偏移。

---

## 三、明确不属于前端代码瓶颈的两项（无需在代码中强行优化）

* **HTML 1.63 秒 TTFB（占 LCP 66%）**：Cloudflare Analytics 同窗口内 Pages Functions 调用量为 0，说明页面是纯静态边缘直出，1.63 秒 TTFB 主要来自中国大陆到 Cloudflare 边缘节点的跨境 DNS/TLS 建连与链路延迟。改写前端 JS 无法降低 HTML 自身的 TTFB，只能通过压缩 TTFB 之后的串行跳数和重复验证来降低总体耗时。
* **自定义字体文件**：`MinecraftTen-VGORe.ttf`（6.9 KiB）与 `MinecraftRegular-Bmg3.otf`（10.8 KiB）体积极小，且 CSS 已配置 `font-display: swap`，不会阻塞首屏渲染或抢占大带宽。

---

## 四、建议的分步交接与验证顺序

> **约束前提**：保持零第三方 npm 运行时依赖，不破坏任何世界生成结果与 JVM 参考对比校验（`tests/fixtures/*.json`）。每一阶段请独立出实测对照表，明确区分**首次访问、升级后首次回访、已读回访**以及**冷缓存 / 热缓存**。

1. **阶段 1（最小改动、零破坏风险）**：
   * 延迟加载 `app.js#L221-L226` 的 62 张结构 PNG 与 `theme-ui.js` 的 42 张隐藏维度图标 PNG；
   * 修正窄屏（`<= 700px`）`#filter-panel` 初始未折叠导致的迟到布局偏移。
2. **阶段 2（削减首屏 JS 体积与回访 304 往返）**：
   * 将 `data/vegetation-catalog.js` 与 `assets/resources/catalog.js` 移出 `app.js` 首屏静态导入链，改为交互/切图层时动态 `import()`；
   * 细化 `tools/release-assets.mjs` 的 `_headers` 缓存策略（静态资源分路径长缓存），并在 `dist/index.html` `<head>` 预加载关键入口。
3. **阶段 3（弹窗专项优化）**：
   * 在“确定展示弹窗时才加载小图/WebP、点击看原图”改造后，对照测量弹窗 LCP、首块真实地形绘制时间与已读回访零传输，确认没有反向抢占地图请求。
