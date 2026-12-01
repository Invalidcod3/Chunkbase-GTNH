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
  const ix=Math.floor(px),iz=Math.floor(pz),dx=px-ix,dz=pz-iz;
  const {first:dy,cell,blend}=o.ys[y],p=o.p;
  const a=p[ix&255]+cell,b=p[(ix+1)&255]+cell;
  const aa=p[a]+(iz&255),ab=p[a+1]+(iz&255),ba=p[b]+(iz&255),bb=p[b+1]+(iz&255);
  const u=fade(dx);
  const low=lerp(lerp(gradient(p[aa],dx,dy,dz),gradient(p[ba],dx-1,dy,dz),u),
    lerp(gradient(p[ab],dx,dy-1,dz),gradient(p[bb],dx-1,dy-1,dz),u),blend);
  const high=lerp(lerp(gradient(p[aa+1],dx,dy,dz-1),gradient(p[ba+1],dx-1,dy,dz-1),u),
    lerp(gradient(p[ab+1],dx,dy-1,dz-1),gradient(p[bb+1],dx-1,dy-1,dz-1),u),blend);
  return lerp(low,high,fade(dz))*o.amplitude;
}
// Biomes O' Plenty 2.1.0.2308, ChunkProviderBOPHell.initializeNoiseField.
const shape=Array.from({length:17},(_,y)=>2*Math.cos(y*Math.PI*6/17)-10*Math.max(0,4-Math.min(y,16-y))**3);
const offsets=[0,-32,32];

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
    // Keep the draw if any of the nine sampled columns intersects base rock.
    // Later carvers, structures and the first processing chunk are unknown.
    const viable=offsets.some(dx=>offsets.some(dz=>rockInBand(x+dx,z+dz,base)));
    if(veinBands.size>=16384)veinBands.clear();
    veinBands.set(key,viable);
    return viable;
  }
  function rockCount(x,z,lo,hi) {
    const qx=Math.floor(x/4),qz=Math.floor(z/4),fx=x/4-qx,fz=z/4-qz;
    const plane=y=>lerp(lerp(density(qx,qz,y),density(qx+1,qz,y),fx),
      lerp(density(qx,qz+1,y),density(qx+1,qz+1,y),fx),fz);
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
  return {density,canHostOre,rockCount};
}
