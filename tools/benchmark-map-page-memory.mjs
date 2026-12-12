import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createLocalServer} from '../dist/start-local.mjs';
import {runChromeFixture} from './run-chrome-fixture.mjs';

const root = new URL('../private-packs/rwg-local-preview/',import.meta.url);
const app = await readFile(new URL('app.js',root),'utf8');
const lowMemory = process.argv.includes('--low-memory');
const oreDisplay = process.argv.includes('--ore-display');
const budgetModule = await readFile(new URL('device-budget.js',root),'utf8');

// This function is appended only to the isolated measurement server's response.
async function probe(view,pool,lowMemory) {
  const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
  let initialMs, initialHash;
  async function sample(stage,details={}) {
    const tiles = [...view.tiles.values()];
    const estimate = await performance.measureUserAgentSpecificMemory();
    const workerBytes = estimate.breakdown.filter(b=>b.attribution.some(a=>a.scope==='DedicatedWorkerGlobalScope'))
      .reduce((n,b)=>n+b.bytes,0);
    const row = {stage,...details,width:view.width,height:view.height,step:view.step(),workers:pool.clients.length,initialMs,initialHash,
      tiles:tiles.length,markers:view.markers.length,pending:view.tileScheduler.pendingCount,workerBytes,pageBytes:estimate.bytes,
      samples:tiles.reduce((n,t)=>n+(t.data?.byteLength||0),0),
      tileCanvas:tiles.reduce((n,t)=>n+(t.image?t.image.width*t.image.height*4:0),0),
      mainCanvas:view.canvas.width*view.canvas.height*4,textures:view.gpuRenderer?.textureBytes||0};
    await fetch('/sample',{method:'POST',body:JSON.stringify(row)});
  }
  try {
    if (lowMemory) {
      while (!view.tiles.size || !view.isFullyLoaded()) {
        if (performance.now()>180000) throw Error('Timed out waiting for initial exact tiles');
        await delay(100);
      }
      initialMs = Math.round(performance.now());
      let hash=2166136261;
      for (const [,tile] of [...view.tiles].sort(([a],[b])=>a.localeCompare(b))) {
        for (const index of tile.data) hash=Math.imul(hash^index,16777619);
      }
      initialHash=hash>>>0;
    } else await delay(15000);
    await sample('initial');
    view.zoom(16);
    await delay(18000);
    await sample('wide');
    view.pan(8192,4096);view.changed();
    await delay(12000);
    await sample('pan');
    view.setFrozen(true);
    await delay(68000);
    await sample('frozen-idle');
    if (lowMemory) {
      const started=performance.now();
      const data=await pool.request('sampleBiomes',{seed:view.seed,dimension:view.dimension,config:{overworldGenerator:'rwg2-smooth-291'},x:1024,z:-2048,width:4,height:4,step:4});
      if (data?.length!==16) throw Error('Missing samples after idle');
      await sample('resumed',{requestMs:Math.round(performance.now()-started),biomeIndices:[...data]});
    }
    await fetch('/done',{method:'POST',body:'ok'});
  } catch (error) { await fetch('/done',{method:'POST',body:String(error.stack||error)}); }
}

async function probeOres(view,pool,scan,loadWorld,config) {
  try {
    view.showBiomes=false;
    loadWorld({markerMode:'ORES',config:{...config,oreTerrainCheck:false},position:{x:512,z:512,level:8}});
    while (!scan.loadedBounds || !view.resources.length || view.viewportPending) {
      if (performance.now()>60000) throw Error('Ore viewport did not finish');
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    const elapsed=Math.round(performance.now());
    let hash=2166136261;
    for (const marker of view.resources) {
      const json=JSON.stringify(marker,Object.keys(marker).sort());
      for (let i=0;i<json.length;i++) hash=Math.imul(hash^json.charCodeAt(i),16777619);
    }
    await new Promise(resolve=>setTimeout(resolve,600));
    const memory=await performance.measureUserAgentSpecificMemory();
    const row={stage:'ores',bounds:scan.loadedBounds,markers:view.resources.length,hash:hash>>>0,
      elapsed,workers:pool.clients.length,pageBytes:memory.bytes};
    await fetch('/sample',{method:'POST',body:JSON.stringify(row)});
    await fetch('/done',{method:'POST',body:'ok'});
  } catch(error){await fetch('/done',{method:'POST',body:String(error.stack||error)});}
}

for (const threads of oreDisplay ? [1,1,1] : lowMemory ? [1,4] : [2,8]) {
  const server = await createLocalServer(fileURLToPath(root));
  const serve = server.listeners('request')[0], result = Promise.withResolvers();
  let pid;
  server.removeListener('request',serve);
  server.on('request',async (req,res)=>{
    res.setHeader('Cross-Origin-Opener-Policy','same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy','require-corp');
    if (req.url==='/start') {
      res.writeHead(200,{'Content-Type':'text/html'}).end('<script>localStorage.setItem("amidst-compute-parallelism-v1","'+threads+'");location.replace("/")</script>');
    } else if (lowMemory && req.url==='/device-budget.js') {
      // The page and its workers see the same hardware hints. Physical CPU and RAM stay unchanged.
      res.writeHead(200,{'Content-Type':'text/javascript'}).end(
        "Object.defineProperties(navigator,{deviceMemory:{value:2},hardwareConcurrency:{value:4}});\n"+budgetModule);
    } else if (req.url==='/app.js') {
      const run=oreDisplay ? '('+probeOres.toString()+')(view,workerClient,viewportScan,loadWorld,config);'
        : '('+probe.toString()+')(view,workerClient,'+lowMemory+');';
      res.writeHead(200,{'Content-Type':'text/javascript'}).end(app+'\n;'+run);
    } else if (req.method==='POST' && ['/done','/sample'].includes(req.url)) {
      try {
        let body=''; for await (const part of req) body+=part;
        if (req.url==='/done') {
          if (body!=='ok') throw Error(body);
          result.resolve();
        } else {
          const row=JSON.parse(body);
          if (process.platform==='win32') {
            // Dedicated profile, one tab. Exclude spare renderers and browser/GPU processes.
            const command = [
              '$renderer = Get-CimInstance Win32_Process -Filter "ParentProcessId='+pid+'" | Where-Object {$_.CommandLine -match "--type=renderer"} | ForEach-Object {Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue} | Sort-Object WorkingSet64 -Descending | Select-Object -First 1',
              '$private = Get-CimInstance Win32_PerfFormattedData_PerfProc_Process -Filter ("IDProcess="+$renderer.Id)',
              '[pscustomobject]@{WorkingSet64=$renderer.WorkingSet64; PrivateMemorySize64=$renderer.PrivateMemorySize64; PeakWorkingSet64=$renderer.PeakWorkingSet64; WorkingSetPrivate=$private.WorkingSetPrivate} | ConvertTo-Json -Compress',
            ].join('\n');
            Object.assign(row,JSON.parse(execFileSync('powershell',['-NoProfile','-Command',command],{windowsHide:true,encoding:'utf8'})));
          }
          console.log(JSON.stringify({threads,...row}));
        }
        res.end('ok');
      } catch(error) {res.writeHead(500).end();result.reject(error);}
    } else serve(req,res);
  });
  await runChromeFixture(server,'/start',result.promise,lowMemory?350000:250000,{
    flags:[lowMemory||oreDisplay?'--window-size=900,650':'--window-size=1920,1080','--enable-blink-features=ForceEagerMeasureMemory'],
    onSpawn:value=>{pid=value;},
  });
}
