import {JavaRandom} from '../random.js';

// Based on the seed tool's MineshaftLayout. Component creation order also
// determines population RNG order. Boxes are inclusive in all three axes.
const south = 0, west = 1, north = 2, east = 3;
const alongX = direction => direction === west || direction === east;

function along(x, y, z, direction, width, length, top) {
  const dx = (alongX(direction) ? length : width) - 1;
  const dz = (alongX(direction) ? width : length) - 1;
  if (direction === west) x -= dx;
  if (direction === north) z -= dz;
  return {x, y, z, right:x+dx, top, end:z+dz};
}

function layout(random, cx, cz) {
  const x = cx*16+2, z = cz*16+2;
  const room = {x, y:50, z, right:x+7+random.nextInt(6), top:54+random.nextInt(6), end:z+7+random.nextInt(6)};
  const pieces = [room];
  function claim(box) {
    if (pieces.some(p=>p.x<=box.right && p.right>=box.x && p.y<=box.top && p.top>=box.y
        && p.z<=box.end && p.end>=box.z)) return false;
    pieces.push(box);
    return true;
  }
  function extend(box, dir, offset, y, depth) {
    switch (dir) {
      case south: return connect(box.x+offset, y, box.end+1, dir, depth);
      case west:  return connect(box.x-1, y, box.z+offset, dir, depth);
      case north: return connect(box.x+offset, y, box.z-1, dir, depth);
      case east:  return connect(box.right+1, y, box.z+offset, dir, depth);
    }
  }
  function connect(x, y, z, dir, parentDepth) {
    if (parentDepth>8 || Math.abs(x-room.x)>80 || Math.abs(z-room.z)>80) return;
    const type = random.nextInt(100), depth = parentDepth+1;
    if (type<70) {
      for (let sections=random.nextInt(3)+2; sections>0; sections--) {
        const box = along(x,y,z,dir,3,5*sections,y+2);
        if (!claim(box)) continue;
        const rails = random.nextInt(3)===0;
        box.path = {x:box.x+(alongX(dir)?0:1), y, z:box.z+(alongX(dir)?1:0),
          alongX:alongX(dir), reversed:dir===west || dir===north, sections, rails,
          spiders:!rails && random.nextInt(23)===0};
        branchCorridor(box,dir,depth);
        break;
      }
    } else if (type<80) {
      const box = along(x,y-5,z,dir,3,9,y+2);
      if (!claim(box)) return;
      box.path = {stairs:true, x:box.x, y:box.y, z:box.z, alongX:alongX(dir), reversed:dir===west || dir===north};
      extend(box,dir,0,box.y,depth);
    } else {
      const top = y+(random.nextInt(4)===0 ? 6 : 2);
      const box = along(x-(alongX(dir)?0:1),y,z-(alongX(dir)?1:0),dir,5,5,top);
      if (!claim(box)) return;
      box.path = {x:box.x,y,z:box.z,topY:top};
      if (dir!==south) extend(box,north,1,y,depth);
      if (dir!==north) extend(box,south,1,y,depth);
      if (dir!==east) extend(box,west,1,y,depth);
      if (dir!==west) extend(box,east,1,y,depth);
      if (top>y+2) {
        for (const side of [north,west,east,south]) {
          if (random.next(1)) extend(box,side,1,y+4,depth);
        }
      }
    }
  }
  function branchCorridor(box, dir, depth) {
    const turn = random.nextInt(4), y = box.y-1+random.nextInt(3);
    if (turn<2) extend(box,dir,0,y,depth);
    else if (alongX(dir)) extend(box,turn===2?north:south,dir===east?box.right-box.x-3:0,y,depth);
    else extend(box,turn===2?west:east,dir===south?box.end-box.z-3:0,y,depth);
    if (depth>=8) return;
    const span = alongX(dir) ? box.right-box.x : box.end-box.z;
    for (let i=3; i+3<=span; i+=5) {
      const branch = random.nextInt(5);
      if (branch<2) {
        const side = alongX(dir) ? [north,south] : [west,east];
        extend(box,side[branch],i,box.y,depth+1);
      }
    }
  }
  for (const dir of [north,south,west,east]) {
    const span = alongX(dir) ? room.end-room.z+1 : room.right-room.x+1;
    for (let i=0; i<span; i+=4) {
      i += random.nextInt(span);
      if (i+3>span) break;
      extend(room,dir,i,room.y+1+random.nextInt(room.top-room.y-3),0);
    }
  }
  const top = Math.max(...pieces.map(p=>p.top));
  let height = top-Math.min(...pieces.map(p=>p.y))+2;
  if (height<53) height += random.nextInt(53-height);
  for (const {path} of pieces) {
    if (!path) continue;
    path.y += height-top;
    if (path.topY!==undefined) path.topY += height-top;
  }
  return pieces;
}

// A room and its surrounding lake sources need at most the 3x3 population
// windows around the clicked source. Group pieces by mine and keep their order.
export function mineshaftsForPoint(seed, cx, cz) {
  return mineshaftsForArea(seed,cx-1,cz-1,cx+1,cz+1);
}

// Inclusive source chunk bounds. Clip component writes to their population windows.
export function mineshaftsForArea(seed, firstX, firstZ, lastX, lastZ) {
  const grid = new Map();
  const minX = firstX*16+8, minZ = firstZ*16+8, maxX = lastX*16+24, maxZ = lastZ*16+24;
  const random = new JavaRandom(0), world = BigInt(seed);
  // Hodgepodge's MapGenBase StdLCG takes the seed bits directly.
  random.state = BigInt.asUintN(48,world);
  const xSalt = random.nextLong(), zSalt = random.nextLong();
  // A component can extend 80+19 blocks from its root, offset from the marker by 6.
  const reach = 106;
  for (let x=Math.ceil((minX-reach-8)/16); x<=Math.floor((maxX+reach-9)/16); x++) {
    for (let z=Math.ceil((minZ-reach-8)/16); z<=Math.floor((maxZ+reach-9)/16); z++) {
      random.state = BigInt.asUintN(48, BigInt(x)*xSalt ^ BigInt(z)*zSalt ^ world);
      random.nextInt();
      if (random.nextDouble()>=0.004 || random.nextInt(80)>=Math.max(Math.abs(x),Math.abs(z))) continue;
      const origin = x+','+z;
      for (const box of layout(random,x,z)) {
        const x0 = Math.floor((Math.max(minX,box.x)-8)/16), x1 = Math.floor((Math.min(maxX-1,box.right)-8)/16);
        const z0 = Math.floor((Math.max(minZ,box.z)-8)/16), z1 = Math.floor((Math.min(maxZ-1,box.end)-8)/16);
        for (let sx=x0; sx<=x1; sx++) for (let sz=z0; sz<=z1; sz++) {
          const key = sx+','+sz, entry = grid.get(key);
          if (entry === null) continue;
          // Main chambers and the order between different mines aren't modeled.
          if (!box.path || (entry && entry.origin!==origin)) grid.set(key,null);
          else if (entry) entry.paths.push(box.path);
          else grid.set(key,{origin,paths:[box.path]});
        }
      }
    }
  }
  return grid;
}
