import {createBiomeRasterCache,defaultRasterCacheBytes} from './engine/biome-raster-cache.js';
import {createRwgProvider} from './engine/rwg-provider.js';
import {createDungeonPredictor} from './engine/dungeons.js';
import {deviceBudget,deviceHints} from './device-budget.js';

const tile={x:0,z:0,width:512,height:512,step:1},data=new Uint16Array(tile.width*tile.height);
data[0]=37;
function oldestTile(cache){
  for(let n=0;n<3;n++)cache.put('world',{...tile,x:n*tile.width},data);
  return cache.get('world',tile)?.[0] ?? null;
}
// RWG has its own exact-only raster cache. Replaying an evicted tile calls the engine again.
let calls=0;
const strip=new Int32Array(32);
const rwg=createRwgProvider({configure(){},finalSamples(x,z,w){calls++;return strip.subarray(0,w);}},
  {noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}}, {0:'test:biome'},
  {registry:{get:()=>({index:37})},now:()=>0});
async function readRwg(n){
  const before=calls;
  const result=await rwg.sampleBiomes({...tile,x:n*1024,step:2,dimension:'overworld',seed:'5'});
  if(result.length!==data.length || result[0]!==37)throw Error('Invalid RWG raster');
  return calls===before;
}
for(let n=0;n<5;n++)await readRwg(n);
// Revisit a chunk after generating more than 256, but fewer than 512, masks.
// Disable the completed-result cache so the second visit actually looks at terrain.
async function retainedDungeonMask(cacheLimit) {
  let masks=0;
  const air=new Uint8Array(65536).fill(1);
  const predict=createDungeonPredictor({configure(){},mask(){masks++;return air;}},
    {undergroundLakes:false,undergroundLavaLakes:false},()=>200,{cacheLimit,resultCacheLimit:0,now:()=>0});
  function scan(i) {
    const x=i*64+23;
    return predict({dimension:'overworld',seed:'5',bounds:{minX:x,maxX:x+1,minZ:23,maxZ:24}},[]);
  }
  await scan(0);
  for(let i=1;i<=320 && masks<320;i++)await scan(i);
  if(masks<320 || masks>=512)throw Error('Dungeon fixture missed the cache boundary');
  const before=masks;
  await scan(0);
  return masks===before;
}
const compactDevice=deviceBudget(deviceHints()).compactMemory;
const dungeonHit=await retainedDungeonMask();
Object.defineProperty(navigator,'deviceMemory',{value:2,configurable:true});
const compactDungeonHit=await retainedDungeonMask(), overrideDungeonHit=await retainedDungeonMask(512);
self.postMessage({
  budget:defaultRasterCacheBytes(),compact:defaultRasterCacheBytes(true),
  oldest:oldestTile(createBiomeRasterCache()),override:oldestTile(createBiomeRasterCache(2*1024*1024)),
  compactDevice,rwgHits:[await readRwg(0),await readRwg(3)],dungeonHit,compactDungeonHit,overrideDungeonHit,
});
