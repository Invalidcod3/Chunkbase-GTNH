// Enumerate source cells whose warped lava center could reach the rectangle.
// The original landmark provider still checks land eligibility, volcanoes and subtype.
const ax=341873128712n,az=132897987541n,as=42317861n,m1=-49064778989728563n,m2=-4265267296055464877n;
function unit(seed,x,z,salt) {
  const u=v=>BigInt.asUintN(64,v);
  let v=u(seed^(BigInt(x)*ax)^(BigInt(z)*az)^(BigInt(salt)*as));
  v=u((v^(v>>33n))*m1);v=u((v^(v>>33n))*m2);
  return Number((v^(v>>33n))>>11n)/2**53;
}
const f=Math.fround;
function perlin(noise,x,z) {
  const perm=noise.$p.data,grad=noise.$g2.data;
  x=Math.abs(f(f(x)+4096));z=Math.abs(f(f(z)+4096));
  const ix=Math.trunc(x),iz=Math.trunc(z),fx=f(x-ix),fz=f(z-iz);
  const curve=t=>f(f(t*t)*f(3-f(2*t)));
  const lerp=(t,a,b)=>f(a+f(t*f(b-a)));
  function dot(dx,dz) {
    const i=2*perm[perm[(ix+dx)&255]+((iz+dz)&255)];
    return f(f(f(fx-dx)*grad[i])+f(f(fz-dz)*grad[i+1]));
  }
  const t=curve(fx);
  return lerp(curve(fz),lerp(t,dot(0,0),dot(1,0)),lerp(t,dot(0,1),dot(1,1)));
}
// For t in [0,1], cubic interpolation assigns the two lattice corners
// weights (1-s,s), s=t²(3-2t). Their weighted squared displacement is
// t²+s(1-2t)=4t²(1-t)² <= 1/4. In two dimensions Cauchy-Schwarz and
// unit gradients give |noise| <= sqrt(1/2). 0.75 includes f32 rounding.
const octaveBound=0.75;
function outside(value,error,low,high) {
  return value+error<low || value-error>=high;
}
function lavaModel(continent) {
  if (continent.dungeonGeometry) {
    const [offsetX,offsetZ,scale,strength,size,rounds,chance]=continent.dungeonGeometry();
    const [pointSeed,selectionSeed]=continent.dungeonSeeds().map(seed=>BigInt(seed));
    return {offsetX,offsetZ,scale,strength,size,rounds,chance,pointSeed,selectionSeed,
      warpX:(x,z)=>continent.dungeonWarpX(x,z), warpZ:(x,z)=>continent.dungeonWarpZ(x,z)};
  }
  // Previously compiled packs expose the continent's older object layout.
  const lava=continent.$continentLavaCaves,points=continent.$points;
  return {offsetX:continent.$offsetX,offsetZ:continent.$offsetY,scale:continent.$warpScale,
    strength:continent.$warpStrength,size:points.$cellSize,rounds:points.$rounds,
    chance:lava.$selectionChance,pointSeed:points.$seed4,selectionSeed:lava.$selectionSeed,
    warpX:(x,z)=>perlin(continent.$warpX,x,z),warpZ:(x,z)=>perlin(continent.$warpY,x,z)};
}
function center(c,sx,sz,bounds) {
  let x=sx-c.offsetX,z=sz-c.offsetZ;
  const originX=x,originZ=z,amplitude=Math.abs(c.strength)*octaveBound;
  if(outside(x,2*amplitude+2,bounds.minX,bounds.maxX)
      || outside(z,2*amplitude+2,bounds.minZ,bounds.maxZ))return null;
  let retained=1/2048;
  for(let i=0;i<12;i++){
    const a=x/c.scale,b=z/c.scale;
    const lowX=x+c.warpX(a,b)*c.strength;
    const lowZ=z+c.warpZ(a,b)*c.strength;
    // Each remaining inverse step retains half of the current displacement
    // and adds half of a two-octave warp. Bound the missing high octave of
    // this step and every subsequent warp before spending time on detail.
    const error=amplitude*(2-1.5*retained)+2;
    const coarseX=x-(lowX+c.offsetX-sx)*0.5,coarseZ=z-(lowZ+c.offsetZ-sz)*0.5;
    if(outside(originX+(coarseX-originX)*retained,error,bounds.minX,bounds.maxX)
        || outside(originZ+(coarseZ-originZ)*retained,error,bounds.minZ,bounds.maxZ))return null;
    x-=(lowX+c.warpX(2*a,2*b)*c.strength+c.offsetX-sx)*0.5;
    z-=(lowZ+c.warpZ(2*a,2*b)*c.strength+c.offsetZ-sz)*0.5;
    retained*=2;
  }
  // Match the calibrated TeaVM jl_Math_round0, including negative half-integers.
  const round=v=>Math.trunc(v+Math.sign(v)*0.5);
  return [round(x),round(z)];
}
export function lavaChunks(continent,b) {
  if(!continent)return [];
  const c=lavaModel(continent);
  const {size,rounds}=c;
  // Each inverse step averages the old position and a point within pad
  // of the source, so all twelve iterates stay within this same bound.
  const pad=2*octaveBound*Math.abs(c.strength)+2;
  const x0=Math.floor((b.minX+c.offsetX-pad)/size),z0=Math.floor((b.minZ+c.offsetZ-pad)/size);
  const nx=Math.floor((b.maxX+c.offsetX+pad)/size)-x0+1;
  const nz=Math.floor((b.maxZ+c.offsetZ+pad)/size)-z0+1;
  const count=nx*nz*rounds;
  if(count>262144)return null;
  const chunks=new Map();
  for(let i=0;i<count;i++){
    const cell=Math.floor(i/rounds),cx=x0+cell%nx,cz=z0+Math.floor(cell/nx),salt=3*(i%rounds);
    if(unit(c.selectionSeed,cx,cz,2*(i%rounds)+1)>=c.chance)continue;
    const sx=(cx+unit(c.pointSeed,cx,cz,salt))*size,sz=(cz+unit(c.pointSeed,cx,cz,salt+1))*size;
    const point=center(c,sx,sz,b);
    if(!point)continue;
    const [x,z]=point;
    if(x>=b.minX && x<b.maxX && z>=b.minZ && z<b.maxZ){
      const candidate=[Math.floor(x/16),Math.floor(z/16)];
      chunks.set(candidate.join(','),candidate);
    }
  }
  return [...chunks.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
