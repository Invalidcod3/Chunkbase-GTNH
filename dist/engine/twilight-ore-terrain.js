import { JavaRandom } from './random.js';
import { improvedOctave } from './improved-noise.js';

// Twilight Forest 2.7.47 biome root heights. Resolve via the installed palette
// so a pack with remapped biome IDs samples the same terrain.
const roots = {
  clearing: .125, dark_forest: .125, dark_forest_center: .125, deep_mushrooms: .125,
  enchanted_forest: .1, fire_swamp: .1, firefly_forest: .125, glacier: .1,
  highlands: 3.5, highlands_center: 10.5, mushrooms: .1, oak_savanna: .2,
  stream: -.5, lake: -1.8, snowy_forest: .2, swamp: -.125, thornlands: 6,
  twilight_forest: .1, dense_forest: .2,
};
const fade = t => t*t*t*(t*(t*6-15)+10);
const lerp = (a,b,t) => a+t*(b-a);
function gradient(hash,x,z) {
  const h=hash&15, u=h<8?x:0, v=h<4?0:(h===12||h===14?x:z);
  return ((h&1)?-u:u)+((h&2)?-v:v);
}
export function twilightDepthNoise(seed) {
  const random=new JavaRandom(seed), octaves=[];
  // ChunkProviderTwilightForest constructs two stacks (4 and 10 octaves)
  // before the 16-octave depth field. Their permutations consume the same RNG.
  for(let i=0;i<30;i++) {
    const octave=improvedOctave(random);
    if(i>=14) octaves.push(octave);
  }
  return (qx,qz)=>{
    let sum=0, frequency=1;
    for(const {ox,oz,p} of octaves) {
      const x=(qx*200*frequency)%16777216+ox, z=(qz*200*frequency)%16777216+oz;
      const ix=Math.floor(x), iz=Math.floor(z), dx=x-ix, dz=z-iz;
      const a=p[p[ix&255]]+iz, b=p[p[(ix+1)&255]]+iz;
      const low=lerp(gradient(p[a&255],dx,dz),gradient(p[b&255],dx-1,dz),fade(dx));
      const high=lerp(gradient(p[(a+1)&255],dx,dz-1),gradient(p[(b+1)&255],dx-1,dz-1),fade(dx));
      sum+=lerp(low,high,fade(dz))/frequency;
      frequency*=.5;
    }
    return sum;
  };
}
const weights=Array.from({length:25},(_,i)=>10/Math.sqrt((i%5-2)**2+(Math.floor(i/5)-2)**2+.2));
const landmarkRadius={SMALL_HOLLOW_HILL:48,MEDIUM_HOLLOW_HILL:64,LARGE_HOLLOW_HILL:80,
  HYDRA_LAIR:64,YETI_LAIR:64,TROLL_LAIR:96,FINAL_CASTLE:96};
function remember(cache,key,make,limit) {
  if(cache.has(key))return cache.get(key);
  if(cache.size>=limit)cache.delete(cache.keys().next().value);
  const value=make();cache.set(key,value);return value;
}
export function createTwilightOreTerrain(seed,palette,biomes,features) {
  const landmarks=new Map(), samples=new Map();
  let depth;
  const rootById=new Map(Object.entries(palette).map(([id,key])=>[Number(id),roots[key.replace(/^twilightforest:/,'')]]));
  function upperSample(x,z,lowestOreY) {
    const sample=remember(samples,x+','+z,()=>{
      const tile=biomes(x/4-2,z/4-2,5,5,true);
      const center=rootById.get(tile[12]);
      let total=0, sum=0;
      for(let i=0;i<25;i++) {
        const id=tile[i], root=rootById.get(id);
        // Glaciers, highlands and their transitions have extra relief.
        if(root===undefined||root>=3.5||palette[id]==='twilightforest:glacier')return {upper:Infinity};
        const w=weights[i]/(root+2)/(root>center?2:1);
        sum+=w*root;total+=w;
      }
      // Native zero-density level at 8-block vertical spacing, compressed 2:1.
      return {level:34+17*(4*sum/total-1)/8};
    },4096);
    if(sample.upper!==undefined)return sample.upper;
    // Native depth is clamped to [-1/2.8,1/8]. Most candidates fit even
    // at the bottom of this interval, avoiding noise and landmark queries.
    const lower=Math.ceil(sample.level-3.4/2.8)+1;
    if(lower>=lowestOreY)return lower;
    depth??=twilightDepthNoise(seed);
    let d=depth(x/4,z/4)/8000;
    d=(d<0?-d*.3:d)*3-2;
    d=d<0?Math.max(d/2,-1)/2.8:Math.min(d,1)/8;
    return sample.upper=Math.ceil(sample.level+3.4*d)+1;
  }
  function ceiling(x,z,lowestOreY=Infinity,offsets=[0,-32,32]) {
    // A single compatible column suffices to retain the candidate. Only
    // reject once the entire neighbourhood and the landmark veto agree.
    let highest=-Infinity;
    for(const dx of offsets)for(const dz of offsets) {
      highest=Math.max(highest,upperSample(x+dx,z+dz,lowestOreY));
      if(highest>=lowestOreY)return highest;
    }
    const bx=Math.floor(x/256)*256,bz=Math.floor(z/256)*256;
    const nearby=remember(landmarks,bx+','+bz,()=>features(bx-128,bz-128,512,512)
      .map(value=>value.split('|')).filter(([kind])=>Object.hasOwn(landmarkRadius,kind)),64);
    for(const [kind,fx,fz] of nearby) {
      if(Math.max(Math.abs(x-Number(fx)),Math.abs(z-Number(fz)))<=landmarkRadius[kind]+32)return Infinity;
    }
    return highest;
  }
  // Point checks use a single native 4-block column, with the same landmark allowance.
  ceiling.column=(x,z)=>ceiling(Math.floor(x/4)*4,Math.floor(z/4)*4,Infinity,[0]);
  const deadrock=id=>palette[id]==='twilightforest:highlands_center'||palette[id]==='twilightforest:thornlands';
  ceiling.hasDeadrock=(x,z)=>{
    // Voronoi selects one of four parent cells at (block - 2) / 4. For
    // centres x±32, z±32 their union fits in the parent range -9..+8.
    if(!biomes(x/4-9,z/4-9,18,18,true).some(deadrock))return false;
    // Check the 25 full-resolution centres, padding 65 to a multiple of four.
    const ids=biomes(x-32,z-32,68,68,false);
    for(let dz=0;dz<=64;dz+=16)for(let dx=0;dx<=64;dx+=16)
      if(deadrock(ids[dz*68+dx]))return true;
    return false;
  };
  return ceiling;
}
