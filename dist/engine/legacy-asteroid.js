// GT5U 5.09.51.482, GTWorldgenerator.generateAsteroid. Registration slots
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

export async function replayAsteroid({x,y,z,size,id},random,{signal,yieldTask,now}) {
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
  const materials=ids.map(id=>({id,name:names[id],count:0}));
  const width=maxX-minX+1, depth=maxZ-minZ+1;
  const blocks=new Uint8Array(width*depth*(maxY-minY+1));
  let peakY=minY,peak=0,oreMinY,oreMaxY;
  let oreMinX=maxX,oreMaxX=minX,oreMinZ=maxZ,oreMaxZ=minZ;
  for (let by=minY;by<=maxY;by++) {
    let count=0;
    for (let bz=minZ;bz<=maxZ;bz++) {
      const start=at(minX,by,bz);
      const row=cells.subarray(start,start+width);
      blocks.set(row,((by-minY)*depth+bz-minZ)*width);
      for (let i=0;i<width;i++) if (row[i]>=2) {
        materials[row[i]-2].count++; count++;
        oreMinX=Math.min(oreMinX,minX+i); oreMaxX=Math.max(oreMaxX,minX+i);
        oreMinZ=Math.min(oreMinZ,bz); oreMaxZ=Math.max(oreMaxZ,bz);
      }
    }
    if (count) { oreMinY??=by; oreMaxY=by; }
    if (count>peak) { peak=count; peakY=by; }
  }
  const ores=peak ? {minX:oreMinX,maxX:oreMaxX,minY:oreMinY,maxY:oreMaxY,minZ:oreMinZ,maxZ:oreMaxZ} : null;
  return {minX,maxX,minY,maxY,minZ,maxZ,ores,peakY,blocks,materials};
}
