import {XstrRandom} from './random.js';

// GTNH 2.8.4 and 2.9.0–2.9.2 use the same End ore mixes. Registration slots
// are primary, secondary, between and sporadic. Repeated IDs share one colour.
const mixes={
  naquadah:[324,324,324,326], gold:[870,870,923,86], cassiterite:[57,57,824,57],
  tetrahedrite:[840,840,35,945], copper:[855,32,834,35], nickel:[906,34,827,909],
  platinum:[828,52,85,84], molybdenum:[882,942,48,883], tungstate:[910,910,841,6],
  manganese:[831,838,943,921], olivine:[927,908,505,933], lapis:[524,525,526,823],
  beryllium:[8,8,501,96],
};
const names={
  6:'Lithium',8:'Beryllium',32:'Iron',34:'Nickel',35:'Copper',48:'Molybdenum',52:'Palladium',
  57:'Tin',84:'Iridium',85:'Platinum',86:'Gold',96:'Thorium',324:'Naquadah',326:'Enriched Naquadah',
  501:'Emerald',505:'Olivine',524:'Lazurite',525:'Sodalite',526:'Lapis',823:'Calcite',
  824:'Cassiterite',827:'Cobaltite',828:'Sheldonite',831:'Grossular',834:'Pyrite',838:'Spessartine',
  840:'Tetrahedrite',841:'Tungstate',855:'Chalcopyrite',870:'Magnetite',882:'Wulfenite',
  883:'Powellite',906:'Garnierite',908:'Magnesite',909:'Pentlandite',910:'Scheelite',921:'Tantalite',
  923:'Vanadium Magnetite',927:'Bentonite',933:'Glauconite',942:'Molybdenite',943:'Pyrolusite',945:'Stibnite',
};

// Sample only the MathHelper table entries we need. Rounding the endpoints
// as Java floats matters even when the subsequent interpolation is double.
const f=Math.fround, pi=f(Math.PI), scale=f(10430.378);
const sin=(angle,offset=0)=>f(Math.sin((Math.trunc(f(f(angle*scale)+offset))&65535)*Math.PI*2/65536));

export async function replayLegacyAsteroid({x,y,z,size,id},random,{signal,yieldTask,now}) {
  if (signal?.aborted) throw Error('CANCELLED');
  const slots=mixes[id.slice('ore.mix.'.length)];
  const ids=[...new Set(slots)];
  const codes=slots.map(m=>ids.indexOf(m)+2);
  random.nextInt(1); // Configured min and max are both 200. This still advances XSTR.
  const angle=f(random.nextFloat()*pi);
  const dx=f(sin(angle)*size)/8, dz=f(sin(angle,16384)*size)/8;
  const x0=f(x+8+dx), x1=f(x+8-dx), z0=f(z+8+dz), z1=f(z+8-dz);
  const y0=y+random.nextInt(3)-2, y1=y+random.nextInt(3)-2;

  // At most 25 blocks along the axis, radius 13, plus float rounding.
  // Blocks in Y/Z/X order: air 0, End stone 1, ore 2 + palette index.
  const side=80, left=x+8-side/2, north=z+8-side/2, bottom=y-15;
  const at=(bx,by,bz)=>((by-bottom)*side+(bz-north))*side+bx-left;
  const cells=new Uint8Array(side*side*29), origin=at(x,y,z);
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  let deadline=now()+12;
  steps: for (let i=0;i<=size;i++) {
    if (now()>=deadline) {
      await yieldTask();
      if (signal?.aborted) throw Error('CANCELLED');
      deadline=now()+12;
    }
    const cx=x0+(x1-x0)*i/size, cy=y0+(y1-y0)*i/size, cz=z0+(z1-z0)*i/size;
    const distance=random.nextDouble()*size/16;
    const radius=(f(sin(f(f(i*pi)/size))+1)*distance+1)/2;
    for (let bx=Math.floor(cx-radius);bx<=Math.floor(cx+radius);bx++) {
      const u=(bx+.5-cx)/radius;
      if (u*u>=1) continue;
      for (let by=Math.floor(cy-radius);by<=Math.floor(cy+radius);by++) {
        const v=(by+.5-cy)/radius, uv=u*u+v*v;
        if (uv>=1) continue;
        for (let bz=Math.floor(cz-radius);bz<=Math.floor(cz+radius);bz++) {
          const w=(bz+.5-cz)/radius;
          if (uv+w*w>=1) continue;
          const k=at(bx,by,bz), roll=random.nextInt(50);
          // A new stone can overwrite an ore. Ore requires existing stone.
          if (roll<10) {
            if (cells[k]===1) cells[k]=codes[roll<3?0:roll<6?1:roll<8?2:3];
          } else {
            if (!cells[k]) {
              minX=Math.min(minX,bx); maxX=Math.max(maxX,bx);
              minY=Math.min(minY,by); maxY=Math.max(maxY,by);
              minZ=Math.min(minZ,bz); maxZ=Math.max(maxZ,bz);
            }
            cells[k]=1;
            // GT tests the original start block for air before every write.
            if (k===origin) break steps;
          }
        }
      }
    }
  }

  // The all-zero XSTR stream (e.g. seed 0 at 0,0) never places stone.
  if (minX===Infinity) return null;
  return summarize(ids,cells,at,{minX,maxX,minY,maxY,minZ,maxZ});
}

// 0 = air, 1 = non-ore. The two consecutive palettes hold large and small ores.
function summarize(ids,cells,at,bounds,withSmall=false) {
  const {minX,maxX,minY,maxY,minZ,maxZ}=bounds;
  const width=maxX-minX+1,depth=maxZ-minZ+1;
  const blocks=new Uint8Array(width*depth*(maxY-minY+1));
  for (let y=minY;y<=maxY;y++) for (let z=minZ;z<=maxZ;z++) {
    const start=at(minX,y,z);
    blocks.set(cells.subarray(start,start+width),((y-minY)*depth+z-minZ)*width);
  }
  function distribution(first) {
    const materials=ids.map(id=>({id,name:names[id],count:0}));
    let peak=0,peakY=minY,ores=null,i=0;
    for (let y=minY;y<=maxY;y++) {
      let count=0;
      for (let z=minZ;z<=maxZ;z++) for (let x=minX;x<=maxX;x++) {
        const slot=blocks[i++]-first;
        if (slot<0 || slot>=ids.length) continue;
        materials[slot].count++;count++;
        ores??={minX:x,maxX:x,minY:y,maxY:y,minZ:z,maxZ:z};
        ores.minX=Math.min(ores.minX,x);ores.maxX=Math.max(ores.maxX,x);
        ores.minZ=Math.min(ores.minZ,z);ores.maxZ=Math.max(ores.maxZ,z);
        ores.maxY=y;
      }
      if (count>peak) { peak=count; peakY=y; }
    }
    return {ores,peakY,materials};
  }
  const result={...bounds,blocks,...distribution(2)};
  if (withSmall) result.small=distribution(2+ids.length);
  return result;
}

// GalacticGreg in GT5U 5.09.54.265 / .275 / .277. Density is the reciprocal
// of the mix's configured value, scaled by 0.5 in the End.
const density={naquadah:4,gold:2,cassiterite:4,tetrahedrite:3,copper:3,nickel:2,platinum:2,
  molybdenum:2,tungstate:2,manganese:2,olivine:2,lapis:4,beryllium:2};

// GT's MurmurHash feeds low then high words and uses signed right shifts.
function feed(hash,value) {
  const m=1540483477,k=Math.imul(value,m);
  return Math.imul(hash,m)^Math.imul(k^(k>>24),m);
}
function blockSeed(hash,x,y,z) {
  const h=feed(feed(feed(hash,x),y),z);
  const v=Math.imul(h^(h>>13),1540483477);
  return v^(v>>15);
}
function sphere(x,y,z,r) {
  const inv=f(1/r);
  return (bx,by,bz)=>{
    const u=f(f(bx-x)*inv),v=f(f(by-y)*inv),w=f(f(bz-z)*inv);
    return f(f(f(u*u)+f(v*v))+f(w*w));
  };
}
function oreSlot(d) {
  return d<1/7 ? 3 : d<3/7 ? 2 : d<5/7 ? 1 : 0;
}

export async function replayEndAsteroid(seed,{x,y,z,size},id,random,{signal,yieldTask,now}) {
  if (signal?.aborted) throw Error('CANCELLED');
  const name=id.slice('ore.mix.'.length), slots=mixes[name];
  const ids=[...new Set(slots)], codes=slots.map(m=>ids.indexOf(m)+2);
  const chance=f(.5/density[name]),radius=size/2;
  // Selection consumed branch, X, Y, Z and radius. The other draws use clones.
  for(let i=0;i<5;i++)random.advance();
  const offset=()=>f(radius*(random.nextFloat()*2-1));
  const core=sphere(0,0,0,radius);
  const lobe=random.nextInt(2) ? sphere(offset(),offset(),offset(),f(radius*f(random.nextFloat()*.25+f(.6)))) : null;
  const hash=feed(feed(feed(-2128831035,Number(BigInt.asIntN(32,seed))),Number(seed>>32n)),1);
  const side=2*size, cells=new Uint8Array(side**3);
  const at=(bx,by,bz)=>((by-y+size)*side+bz-z+size)*side+bx-x+size;
  const edge=d=>d>.8 && d<=1 ? f(d+random.nextFloat()*.4) : d;
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  let deadline=now()+12;
  for(let j=-size;j<size;j++) {
    if(now()>=deadline) {
      await yieldTask();
      if(signal?.aborted)throw Error('CANCELLED');
      deadline=now()+12;
    }
    for(let k=-size;k<size;k++)for(let i=-size;i<size;i++) {
      const d0=core(i+.5,j+.5,k+.5),d1=lobe?lobe(i+.5,j+.5,k+.5):2;
      if(d0>=1 && d1>=1)continue;
      const bx=x+i,by=y+j,bz=z+k;
      random.setSeed(BigInt(blockSeed(hash,bx,by,bz)));
      const d=Math.min(edge(d0),edge(d1));
      if(d>=1)continue;
      minX=Math.min(minX,bx);maxX=Math.max(maxX,bx);
      minY=Math.min(minY,by);maxY=Math.max(maxY,by);
      minZ=Math.min(minZ,bz);maxZ=Math.max(maxZ,bz);
      let code=1;
      if(random.nextFloat()<=chance)code=codes[oreSlot(d)];
      else {
        // SpaceDimRegisterer: the two special blocks are allowed in the
        // core + shell and in the core only. Neither can fill the inner core.
        const special=random.nextInt(100)<5 && (random.nextInt(2)===0
          ? d>=f(1/3) : d>=f(1/3) && d<f(2/3));
        if(!special) {
          const ore=random.nextFloat();
          if(random.nextInt(100)<10)code=codes[oreSlot(ore)]+ids.length;
        }
      }
      cells[at(bx,by,bz)]=code;
    }
  }
  return summarize(ids,cells,at,{minX,maxX,minY,maxY,minZ,maxZ},true);
}
