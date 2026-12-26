import {JavaRandom} from './random.js';
import {improvedOctave} from './improved-noise.js';

const fade=t=>t*t*t*(t*(t*6-15)+10);
const lerp=(a,b,t)=>a+(b-a)*t;
const gradientX=[1,-1,1,-1,1,-1,1,-1,0,0,0,0,1,0,-1,0];
const gradientY=[1,1,-1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1];
const gradientZ=[0,0,0,0,1,1,-1,-1,1,1,-1,-1,0,1,0,-1];
function gradient(hash,x,y,z) {
  const i=hash&15;
  return gradientX[i]*x+gradientY[i]*y+gradientZ[i]*z;
}
function stack(random,count,horizontal,vertical) {
  return Array.from({length:count},(_,i)=>{
    const octave=improvedOctave(random), amplitude=2**i;
    const ys=[];
    // The game's bulk sampler reuses gradients until Y enters another lattice
    // cell. Reproduce that even when we query just one of its 17 planes.
    let previous=-1,first;
    for(let y=0;y<=16;y++) {
      const pos=octave.oy+y*(vertical/amplitude), floor=Math.floor(pos), cell=floor&255;
      if(cell!==previous){first=pos-floor;previous=cell;}
      ys.push({cell,first,blend:fade(pos-floor)});
    }
    return {...octave,amplitude,scale:horizontal/amplitude,ys};
  });
}
function octaveValue(o,x,z,y) {
  const px=(x*o.scale)%16777216+o.ox, pz=(z*o.scale)%16777216+o.oz;
  return bulkValue(o,px,pz,o.ys[y]);
}
function bulkValue(o,px,pz,{first:dy,cell,blend}) {
  const ix=Math.floor(px),iz=Math.floor(pz),dx=px-ix,dz=pz-iz;
  const p=o.p;
  const a=p[ix&255]+cell,b=p[(ix+1)&255]+cell;
  const aa=p[a]+(iz&255),ab=p[a+1]+(iz&255),ba=p[b]+(iz&255),bb=p[b+1]+(iz&255);
  const u=fade(dx);
  const low=lerp(lerp(gradient(p[aa],dx,dy,dz),gradient(p[ba],dx-1,dy,dz),u),
    lerp(gradient(p[ab],dx,dy-1,dz),gradient(p[bb],dx-1,dy-1,dz),u),blend);
  const high=lerp(lerp(gradient(p[aa+1],dx,dy,dz-1),gradient(p[ba+1],dx-1,dy,dz-1),u),
    lerp(gradient(p[ab+1],dx,dy-1,dz-1),gradient(p[bb+1],dx-1,dy-1,dz-1),u),blend);
  return lerp(low,high,fade(dz))*o.amplitude;
}

// BOP samples sand and thickness on the noise generator's X,Y plane, placing
// world Z on its Y axis. The bulk sampler starts a fresh 16-row run per chunk.
function surfaceNoise(o,x,z) {
  const py=o.oy+z*o.scale, cell=Math.floor(py);
  let first=py-cell;
  for(let i=z-1;i>=z-(z&15);i--) {
    const prev=o.oy+i*o.scale;
    if(Math.floor(prev)!==cell)break;
    first=prev-cell;
  }
  return bulkValue(o,(x*o.scale)%16777216+o.ox,o.oz,{first,cell:cell&255,blend:fade(py-cell)});
}
function gravelNoise(o,x,z) {
  const px=x*o.scale+o.ox,pz=z*o.scale+o.oz;
  const ix=Math.floor(px),iz=Math.floor(pz),dx=px-ix,dz=pz-iz,p=o.p;
  const a=p[p[ix&255]]+(iz&255),b=p[p[(ix+1)&255]]+(iz&255);
  const low=lerp(gradient(p[a],dx,0,dz),gradient(p[b],dx-1,0,dz),fade(dx));
  const high=lerp(gradient(p[a+1],dx,0,dz-1),gradient(p[b+1],dx-1,0,dz-1),fade(dx));
  return lerp(low,high,fade(dz))*o.amplitude;
}
function surfaceOctaves(random,scale) {
  return Array.from({length:4},(_,i)=>({...improvedOctave(random),amplitude:2**i,scale:scale/2**i}));
}
// Whether the biome's top and filler, respectively, are replaceable netherrack.
const surfaceHosts=new Map([
  ['Hell',[true,true]],['Boneyard',[true,true]],['Undergarden',[false,true]],
  ['Corrupted Sands',[false,false]],['Phantasmagoric Inferno',[false,false]],
  ['Visceral Heap',[false,false]],['Polar Chasm',[false,false]],
]);
// Biomes O' Plenty 2.1.0.2308, ChunkProviderBOPHell.initializeNoiseField.
const shape=Array.from({length:17},(_,y)=>2*Math.cos(y*Math.PI*6/17)-10*Math.max(0,4-Math.min(y,16-y))**3);
const cardinalOffsets=[[-32,0],[32,0],[0,-32],[0,32]];

export function createNetherOreTerrain(seed) {
  const random=new JavaRandom(seed);
  const low=stack(random,16,684.412,2053.236), high=stack(random,16,684.412,2053.236);
  const selector=stack(random,8,684.412/80,2053.236/60);
  const cache=new Map(), veinBands=new Map();
  function sum(octaves,x,z,y) {
    let v=0;
    for(const o of octaves)v+=octaveValue(o,x,z,y);
    return v;
  }
  function density(x,z,y) {
    const key=x+','+z+','+y;
    if(cache.has(key))return cache.get(key);
    const t=(sum(selector,x,z,y)/10+1)/2;
    let value;
    if(t<=0)value=sum(low,x,z,y);
    else if(t>=1)value=sum(high,x,z,y);
    else value=lerp(sum(low,x,z,y),sum(high,x,z,y),t);
    value=value/512-shape[y];
    if(y>13)value=lerp(value,-10,Math.fround((y-13)/3));
    if(cache.size>=16384)cache.delete(cache.keys().next().value);
    cache.set(key,value);
    return value;
  }
  function rockInBand(x,z,base) {
    // Ore centres and offsets are on the native 4-block horizontal lattice.
    // Test both ends and every interior knot of the piecewise linear Y profile.
    const qx=x/4,qz=z/4,lo=Math.max(0,base-1),hi=Math.min(127,base+8);
    if (lo > hi) return false;
    const first=Math.floor(lo/8),last=Math.floor(hi/8);
    for(let y=first+1;y<=last;y++)if(density(qx,qz,y)>0)return true;
    return lerp(density(qx,qz,first),density(qx,qz,first+1),(lo%8)/8)>0 ||
      lerp(density(qx,qz,last),density(qx,qz,last+1),(hi%8)/8)>0;
  }
  function canHostOre(x,z,base) {
    const key=x+','+z+','+base;
    if(veinBands.has(key))return veinBands.get(key);
    // The first processing chunk is unknown. An empty centre needs rock in
    // at least two cardinal columns for the map to keep this draw.
    let viable=rockInBand(x,z,base);
    if(!viable) {
      let hits=0, misses=0;
      for(const [dx,dz] of cardinalOffsets) {
        if(rockInBand(x+dx,z+dz,base)) {
          if(++hits===2){viable=true;break;}
        } else if(++misses===3)break;
      }
    }
    if(veinBands.size>=16384)veinBands.clear();
    veinBands.set(key,viable);
    return viable;
  }
  function columnPlane(x,z) {
    const qx=Math.floor(x/4),qz=Math.floor(z/4),fx=x/4-qx,fz=z/4-qz;
    return y=>lerp(lerp(density(qx,qz,y),density(qx+1,qz,y),fx),
      lerp(density(qx,qz+1,y),density(qx+1,qz+1,y),fx),fz);
  }
  function rockCount(x,z,lo,hi) {
    const plane=columnPlane(x,z);
    let count=0,previous,low,high;
    for(let y=Math.max(0,lo);y<=Math.min(127,hi);y++) {
      const row=y>>3;
      if(row!==previous){
        low=previous===row-1?high:plane(row);
        high=plane(row+1);
        previous=row;
      }
      if(lerp(low,high,(y%8)/8)>0)count++;
    }
    return count;
  }
  function solidColumn(x,z) {
    const plane=columnPlane(x,z),knots=[];
    return y=>{
      const row=y>>3,low=knots[row]??=plane(row),high=knots[row+1]??=plane(row+1);
      return lerp(low,high,(y&7)/8)>0;
    };
  }
  let shoreOctaves,depthOctaves;
  const probeColumns=new Map();
  function probeColumn(x,z) {
    const key=x+','+z;
    if(probeColumns.has(key))return probeColumns.get(key);
    shoreOctaves??=surfaceOctaves(random,1/32);
    depthOctaves??=surfaceOctaves(random,1/16);
    const sum=(octaves,noise)=>octaves.reduce((s,o)=>s+noise(o,x,z),0);
    // Use the midpoint of BOP's small per-column random offsets.
    const column={
      depth:Math.trunc(sum(depthOctaves,surfaceNoise)/3+3+.125),
      sand:sum(shoreOctaves,surfaceNoise)+.1>0,
      gravel:sum(shoreOctaves,gravelNoise)+.1>0,
      solid:solidColumn(x,z),
    };
    probeColumns.set(key,column);
    return column;
  }
  // Called only on a verification's 5x5 grid, for the native nine-block probe.
  function hasHostColumn(x,z,base,biomeName,caveColumn) {
    const hi=base+8,raw=rockCount(x,z,base,hi);
    if(raw<5)return false;
    const hosts=surfaceHosts.get(biomeName);
    if(!hosts)return true;
    const column=probeColumn(x,z),depth=column.depth;
    const carved=caveColumn?.(x,z);
    if(raw===9 && depth>=0 && 9-(depth+1)>=5 && !carved?.subarray(base,hi+1).includes(1))return true;
    let [top,filler]=hosts,remaining=-1,hits=0;
    // Start above the shoreline and far enough above the band to exhaust any
    // preceding surface. Air resets the layer, lava below Y32 carries it on.
    const start=Math.min(124,Math.max(34,hi)+Math.max(0,depth)+1);
    for(let y=start;y>=base;y--) {
      if(!column.solid(y)) {
        if(y>=32)remaining=-1;
        continue;
      }
      let host=true;
      if(remaining===-1) {
        if(depth<=0){top=false;filler=true;}
        else if(y>=28 && y<=33){filler=!column.sand;top=filler&&!column.gravel;}
        remaining=depth;
        host=y>=31?top:filler;
      } else if(remaining>0) {
        remaining--;
        host=filler;
      }
      // The surface pass runs before carving. A cave removes a host without
      // introducing a new surface on the block below it.
      if(y<=hi && host && !carved?.[y] && ++hits===5)return true;
    }
    return false;
  }
  return {density,canHostOre,rockCount,solidColumn,hasHostColumn};
}
