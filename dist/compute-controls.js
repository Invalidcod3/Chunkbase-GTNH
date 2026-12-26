import {
  gpuModeAtLevel, gpuLevelForMode, gpuComputeLevel, readGpuPreference, writeGpuPreference,
  MAX_PARALLELISM, readParallelismSelection, writeParallelismSelection,
} from './gpu-settings.js';
import {normalizeAllocation, refinementWorkers, readAllocation, writeAllocation} from './compute-allocation.js';

const gpuLevels = [
  {zh:'关闭', en:'Off',
    detailZh:'使用兼容绘图和 CPU 计算。',
    detailEn:'Compatibility rendering and CPU computation.'},
  {zh:'轻量绘图', en:'Light rendering',
    detailZh:'可用时由 GPU 处理配色、缩放与合成。',
    detailEn:'GPU colors, zoom and composition when available.'},
  {zh:'增强绘图', en:'Enhanced rendering',
    detailZh:'在绘图加速基础上，优先请求高性能设备。',
    detailEn:'GPU rendering with a high-performance device preference.'},
  {zh:'计算加速', en:'Compute',
    detailZh:'额外计算矿井候选和末地群系范围，至少 1,024 个采样点或区块时尝试 GPU。',
    detailEn:'Also computes mineshaft candidates and End biome areas; attempts GPU for batches of at least 1,024 samples or chunks.'},
  {zh:'扩展计算', en:'Extended compute',
    detailZh:'额外计算史莱姆空岛、下界尖塔，并尝试 RWG2 批量群系混合；实测较慢时自动使用 CPU。',
    detailEn:'Also computes slime islands and Nether spires, and tries RWG2 batch biome blending; uses CPU when measured faster.'},
];

const renderingMessages = {
  off:['当前：兼容绘制','Current: compatibility rendering'],
  starting:['正在检查 GPU 绘制…','Checking GPU rendering…'],
  active:['当前：GPU 底图绘制已启用','Current: GPU biome rendering enabled'],
  unavailable:['当前环境不支持 GPU 绘制，已使用兼容绘制','GPU rendering unavailable; using compatibility rendering'],
  lost:['GPU 连接中断，已使用兼容绘制；恢复后会重新检查','GPU connection lost; using compatibility rendering until recovery'],
  failed:['GPU 绘制检查未通过或运行异常，已使用兼容绘制','GPU check or rendering failed; using compatibility rendering'],
};

const computeMessages = {
  off:['计算：CPU','Compute: CPU'],
  idle:['计算：等待所选档位支持的新查询；已有缓存继续复用','Compute: waiting for a new supported query; cached data is reused'],
  starting:['计算：GPU 后台自检中，当前查询使用 CPU…','Compute: GPU checks running in background; queries use CPU…'],
  ready:['计算：所选档位的本机检查通过','Compute: device checks passed for the selected level'],
  active:['计算：已完成 GPU 查询','Compute: GPU query completed'],
  partial:['计算：部分线程使用 GPU，异常线程已回退 CPU','Compute: some workers use GPU; affected workers use CPU'],
  unavailable:['计算：WebGPU 不可用，继续使用 CPU','Compute: WebGPU unavailable; using CPU'],
  lost:['计算：GPU 连接中断，已回退 CPU，可手动重试','Compute: GPU device lost; using CPU, retry available'],
  failed:['计算：检查未通过或运行异常，已回退 CPU，可手动重试','Compute: check or execution failed; using CPU, retry available'],
};

const capacityReasons = {
  device:['根据设备提示控制并行度','Limited by device hints'],
  startup:['新线程未能启动，已停止扩张','Worker creation failed; expansion stopped'],
  timeout:['线程启动超时，已停止扩张','Worker startup timed out; expansion stopped'],
  worker:['线程运行异常，已停止扩张','Worker failed; expansion stopped'],
};

export function bindComputeControls({$, view, pool, getLanguage, storage}) {
  if (storage === undefined) {
    // Browsers may deny access to the localStorage property itself.
    try { storage = globalThis.localStorage; } catch {}
  }
  const customInput = $('custom-threads');
  let savedCustom = Number(customInput.value);
  let capacity, gpuComputeState = 'off';

  function renderGpuLevel() {
    const language = getLanguage();
    const level = gpuLevelForMode(gpuModeAtLevel($('gpu-rendering').value));
    const entry = gpuLevels[level];
    $('gpu-level-label').textContent = `${level} / 4 · ${entry[language]}`;
    $('gpu-rendering').setAttribute('aria-valuetext', entry[language]);
    $('gpu-level-detail').textContent = language === 'zh' ? entry.detailZh : entry.detailEn;
  }

  function renderParallelism() {
    const zh = getLanguage() === 'zh';
    const level = Number($('compute-parallelism').value);
    const custom = level === 5;
    let label;
    if (custom) {
      const count = Number(customInput.value);
      const valid = Number.isInteger(count) && count >= 1 && count <= MAX_PARALLELISM;
      const number = valid ? count : '—';
      label = zh ? `自定义：${number} 个线程` : `Custom: ${number} workers`;
    } else {
      label = zh ? `${level} 个计算线程` : `${level} compute worker${level === 1 ? '' : 's'}`;
    }
    $('parallelism-label').textContent = label;
    $('compute-parallelism').setAttribute('aria-valuetext', label);
    $('custom-threads-row').hidden = !custom;
    $('parallelism-note').textContent=zh
      ?'默认按设备能力选用 1 或 2 个线程。第 5 档可自定义 1～64 个线程，实际数量受设备上限限制。更多线程会增加内存开销。空闲一分钟后释放额外线程，低配置设备也会释放主计算线程，下次计算时重新启动。'
      :'The default is 1 or 2 workers. Level 5 allows 1–64 workers within device limits. More workers use more memory. After one idle minute extra workers are released. On lower-end devices the primary worker also stops and restarts when needed.';
    renderParallelismStatus();
  }

  function renderAllocation() {
    const zh = getLanguage() === 'zh';
    const balance = normalizeAllocation($('compute-allocation').value);
    let label = zh ? `观感倾向 ${balance}%` : `Clarity preference ${balance}%`;
    if (balance === 0) label = zh ? '速度优先' : 'Speed first';
    if (balance === 100) label = zh ? '观感优先' : 'Clarity first';
    $('allocation-label').textContent = label;
    $('compute-allocation').setAttribute('aria-valuetext', label);

    const ready = capacity ? Math.min(capacity.ready, capacity.effective) : 0;
    const status = $('allocation-status');
    if (capacity?.sleeping) status.textContent = zh ? '计算线程已休眠，有新任务时自动启动。' : 'Workers are idle and will restart for new work.';
    else if (ready === 0) status.textContent = zh ? '等待计算线程就绪…' : 'Waiting for workers…';
    else if (ready === 1) status.textContent = zh ? '单线程：先出图，再精化。' : 'One worker: coverage first, then refinement.';
    else {
      const quality = refinementWorkers(ready, balance);
      status.textContent = zh ? `就绪线程分配：出图 ${ready-quality} · 精化 ${quality}`
        : `Ready worker allocation: coverage ${ready-quality} · refinement ${quality}`;
    }
    $('allocation-note').textContent=zh?'向右增加把粗预览变清晰的线程比例，至少保留一个出图线程；比例按就绪线程数取整。无精化任务时全部线程可用于出图，最终精度相同。直接生成完整瓦片的维度不增加额外精化。':
      'Move right to reserve more workers for refining previews, keeping at least one for coverage. Shares are rounded to ready workers. Unused capacity returns to coverage; final precision is unchanged. Dimensions that generate complete tiles directly need no extra refinement.';
  }

  function renderParallelismStatus() {
    if (!capacity) return;
    const {requested, effective, ready, started, draining, reason} = capacity;
    const zh = getLanguage() === 'zh';
    let status = zh ? `目标 ${requested} · 当前上限 ${effective} · 已就绪 ${ready} · 启动中 ${started-ready}`
      : `Requested ${requested} · Current limit ${effective} · Ready ${ready} · Starting ${started-ready}`;
    if (draining) status += zh ? ` · 等待回收 ${draining}` : ` · Draining ${draining}`;
    const reasonText = capacityReasons[reason];
    if (reasonText) status += (zh ? '。' : '. ') + reasonText[zh ? 0 : 1];
    $('parallelism-status').textContent = status;
    $('parallelism-retry').hidden = !['startup','timeout','worker'].includes(reason);
  }

  function renderGpuStatus(status = view.gpuState ?? {state:'off',mode:'off'}) {
    const column = getLanguage() === 'zh' ? 0 : 1;
    const computing = gpuComputeLevel(status.mode) >= 3;
    $('gpu-status').textContent = (renderingMessages[status.state] ?? renderingMessages.failed)[column];
    $('gpu-compute-status').hidden = !computing;
    $('gpu-compute-status').textContent = (computeMessages[gpuComputeState] ?? computeMessages.failed)[column];
    const retryRendering = ['unavailable','lost','failed'].includes(status.state);
    const retryCompute = computing && ['unavailable','lost','failed','partial'].includes(gpuComputeState);
    $('gpu-retry').hidden = !retryRendering && !retryCompute;
  }

  function render() {
    renderGpuStatus();
    renderGpuLevel();
    renderParallelism();
    renderAllocation();
  }

  view.onGpuStatus = renderGpuStatus;
  pool.onGpuComputeStatus = state => {
    gpuComputeState = state;
    renderGpuStatus();
  };
  pool.onParallelismStatus = status => {
    // The pool reports after each job, including regions that do not publish
    // a frame. Unchanged capacity must not redraw the map or settings.
    if (capacity && Object.keys(status).every(key => status[key] === capacity[key])) return;
    capacity = status;
    // Keep four tile requests in flight at low settings, then grow with ready workers.
    view.tileConcurrency = Math.max(4, Math.min(status.effective, status.ready + 1));
    view.allocation = status.allocation;
    view.allocationWorkers = Math.max(1, Math.min(status.effective, status.ready));
    view.dirty = true;
    renderParallelismStatus();
    renderAllocation();
  };

  function setGpuMode(mode) {
    const level = gpuComputeLevel(mode);
    gpuComputeState = level ? 'idle' : 'off';
    pool.setGpuCompute(level);
    view.setGpuMode(mode);
  }

  function commitParallelism() {
    const level = Number($('compute-parallelism').value);
    if (level === 5) {
      if (!customInput.reportValidity()) return;
      savedCustom = Number(customInput.value);
    } else {
      customInput.value = savedCustom;
    }
    pool.setParallelism(level === 5 ? savedCustom : level);
    renderParallelism();
    writeParallelismSelection(storage, level, savedCustom);
  }

  function applyAllocation() {
    const value = normalizeAllocation($('compute-allocation').value);
    if (value !== pool.allocation) pool.setAllocation(value);
  }

  $('gpu-rendering').oninput = renderGpuLevel;
  $('gpu-rendering').onchange = () => {
    const mode = gpuModeAtLevel($('gpu-rendering').value);
    setGpuMode(mode);
    renderGpuLevel();
    writeGpuPreference(storage, mode);
  };
  $('gpu-retry').onclick = () => setGpuMode(gpuModeAtLevel($('gpu-rendering').value));
  $('compute-parallelism').oninput = renderParallelism;
  $('compute-parallelism').onchange = commitParallelism;
  customInput.oninput = renderParallelism;
  customInput.onchange = commitParallelism;
  $('parallelism-retry').onclick = () => {
    pool.retryCapacity();
    view.retryFailedTiles();
  };
  $('compute-allocation').oninput = applyAllocation;
  $('compute-allocation').onchange = () => {
    applyAllocation();
    writeAllocation(storage, $('compute-allocation').value);
  };

  function restore() {
    const {level, custom, threads} = readParallelismSelection(storage);
    const allocation = readAllocation(storage);
    const mode = readGpuPreference(storage);
    savedCustom = custom;
    customInput.value = custom;
    $('compute-parallelism').value = level;
    $('compute-allocation').value = allocation;
    $('gpu-rendering').value = gpuLevelForMode(mode);
    pool.setAllocation(allocation);
    pool.setParallelism(threads);
    setGpuMode(mode);
    render();
  }
  return {restore, render};
}
