import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createLocalServer} from '../dist/start-local.mjs';
import {runChromeFixture} from './run-chrome-fixture.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const webgpu = process.argv.includes('--webgpu');
const route = webgpu ? '/smoke?webgpu' : '/smoke';
const mines = webgpu && await readFile(new URL('../tests/fixtures/mineshaft-starts-291.json',import.meta.url));
const script = await readFile(new URL('../tests/browser/map-smoke.mjs', import.meta.url));
const notices = await readFile(new URL('../tests/browser/startup-notices.mjs', import.meta.url));
const recovery = await readFile(new URL('../tests/browser/startup-recovery.mjs', import.meta.url));
const filters = await readFile(new URL('../tests/browser/resource-filters.mjs', import.meta.url));
const fluidFrame = await readFile(new URL('../tests/browser/fluid-frame.mjs', import.meta.url));
const catalogs = await readFile(new URL('../tests/browser/optional-catalogs.mjs', import.meta.url));
const rasterBudget = await readFile(new URL('../tests/browser/raster-budget-worker.mjs', import.meta.url));
const provider = await readFile(new URL('../tests/browser/map-provider.mjs', import.meta.url));
const packs = ['rwg2-smooth-291','rwg2-smooth'].map(id => ({
  id, environmentId:'smoke-'+id, apiVersion:1, browserExecutable:true, entry:'./'+id+'.js', overworldGenerators:[id],
  dimensions:[{key:'overworld', capabilities:['biomes','structures','resources'], structureKinds:['ROGUELIKE_DUNGEON','VANILLA_SPAWNER_DUNGEON'],
    biomePreview:'direct', resourceModes:['ORES']}],
}));
packs[0].dimensions.push({key:'moon',capabilities:['biomes'],biomePreview:'direct'});
packs[0].dimensions[0].capabilities.push('spawn');
packs[0].dimensions.push({key:'fixture_planet',id:92,zh:'测试星球',en:'Test planet',capabilities:['biomes'],uniformBiome:'fixture:moon'});
packs[0].biomes = [
  {key:'fixture:moon',zh:'校准月球',en:'Calibrated Moon',color:'#45ae82'},
  {key:'fixture:bamboo',zh:'竹林',en:'Bamboo Forest',color:'#4dbb56',tags:['FOREST']},
];
packs[0].dimensions[0].resourceModes.push('FLUID');
packs[0].dimensions[0].resourceOptions={
  ORES:[{id:'ore.mix.iron',name:'Iron'},{id:'ore.mix.copper',name:'Copper'}],
  FLUID:[{id:'oil',name:'Oil'},{id:'gas',name:'Gas'}],
};
const releasePlants=Promise.withResolvers(),releaseMinerals=Promise.withResolvers();
let failFirstPlants=true;
let failNextRegistry = false;
let historySamples = 0;
let terrainReleases = 0;
const server = await createLocalServer(dist);
const serve = server.listeners('request')[0];
const result = Promise.withResolvers();
const startMap = Promise.withResolvers();
server.removeListener('request', serve);
server.on('request', (req, res) => {
  if (req.url === route) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<!doctype html><iframe title="Map" width="390" height="720" src="/"></iframe><script type="module" src="/smoke.mjs"></script>');
  } else if (req.url === '/smoke.mjs') {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(script);
  } else if (webgpu && req.url === '/mineshaft-starts-291.json') {
    res.writeHead(200,{'Content-Type':'application/json'}).end(mines);
  } else if (req.url === '/startup-notices.mjs') {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(notices);
  } else if (req.url === '/startup-recovery.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(recovery);
  } else if (req.url === '/resource-filters.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(filters);
  } else if (req.url === '/fluid-frame.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(fluidFrame);
  } else if (req.url === '/optional-catalogs.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(catalogs);
  } else if (req.url === '/data/vegetation-catalog.js' && failFirstPlants) {
    failFirstPlants=false;
    res.writeHead(503).end();
  } else if (req.url.startsWith('/data/vegetation-catalog.js?retry=')) {
    releasePlants.promise.then(()=>serve(req,res));
  } else if (req.url === '/assets/resources/catalog.js') {
    releaseMinerals.promise.then(()=>serve(req,res));
  } else if (req.method === 'POST' && req.url === '/release-plants') {
    releasePlants.resolve();res.end('ok');
  } else if (req.method === 'POST' && req.url === '/release-minerals') {
    releaseMinerals.resolve();res.end('ok');
  } else if (req.url.split('?')[0] === '/raster-budget-worker.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(rasterBudget);
  } else if (req.url === '/app.js') {
    startMap.promise.then(() => serve(req,res));
  } else if (req.method === 'POST' && req.url === '/start-map') {
    startMap.resolve();
    res.end('ok');
  } else if (req.method === 'POST' && req.url === '/fail-next-registry') {
    failNextRegistry = true;
    res.end('ok');
  } else if (req.url === '/history-samples') {
    if (req.method === 'POST') historySamples++;
    res.end(String(historySamples));
  } else if (req.url === '/terrain-releases') {
    if (req.method === 'POST') terrainReleases++;
    res.end(String(terrainReleases));
  } else if (req.url === '/packs/registry.json') {
    res.setHeader('Cache-Control','no-store');
    if (failNextRegistry) {
      failNextRegistry = false;
      res.writeHead(503).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({schemaVersion:1,packs}));
  } else if (packs.some(pack => req.url === '/packs/'+pack.id+'.js')) {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(provider);
  } else if (req.method === 'POST' && req.url === '/smoke-result') {
    let message = '';
    req.setEncoding('utf8').on('data', part => { message += part; });
    req.on('end', () => {
      res.end('ok');
      if (message === 'ok') result.resolve();
      else result.reject(new Error(message));
    });
  } else serve(req, res);
});
await runChromeFixture(server, route, result.promise);
if (webgpu) console.log('WebGPU matched CPU flags and 214 saved mineshafts over 89,517 chunks.');
console.log('Browser passed startup notices, environment failure and recovery, delayed settings, registry and tile recovery, zoom and pan, freeze/resume, layer cache, filters, profile warnings, dungeon failure, world switching, exports, compute preferences, read-only seed history, blocked IndexedDB, persistent tile reuse, isolation and eviction checks.');
