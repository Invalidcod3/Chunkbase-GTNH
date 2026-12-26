import {validateBounds} from './native.js';

// RWG2 rolls centres 8..23 blocks from a source chunk's origin. Convert
// half-open block bounds to inclusive source coordinates, including negatives.
export function dungeonSourceBounds(b) {
  return {
    minX:Math.floor((b.minX-8)/16), maxX:Math.floor((b.maxX-9)/16),
    minZ:Math.floor((b.minZ-8)/16), maxZ:Math.floor((b.maxZ-9)/16),
  };
}

export function queryRegions(bounds, size, centreFirst) {
  validateBounds(bounds, 3600000000000000);
  if (!Number.isSafeInteger(size) || size<1) throw Error('Invalid query region size');
  const columns = Math.ceil(bounds.maxX/size) - Math.floor(bounds.minX/size);
  const rows = Math.ceil(bounds.maxZ/size) - Math.floor(bounds.minZ/size);
  return {count:columns*rows, batches:centreFirst ? fromCentre(bounds,size) : byRow(bounds,size)};
}

// Exports always use the original, stable Z/X order.
function* byRow(b,size) {
  for (let z=Math.floor(b.minZ/size)*size; z<b.maxZ; z+=size)
    for (let x=Math.floor(b.minX/size)*size; x<b.maxX; x+=size)
      yield {minX:Math.max(x,b.minX),minZ:Math.max(z,b.minZ),maxX:Math.min(x+size,b.maxX),maxZ:Math.min(z+size,b.maxZ)};
}

// Merge the two sides using the centres of the clipped cells. On ties the
// lower coordinate comes first, as in a stable sort of the row-major grid.
function* axis(min,max,size) {
  const centre=(min+max)/2;
  function cell(i) {
    const start=Math.max(min,i*size), end=Math.min(max,(i+1)*size);
    if (start<end) return {start,end,offset:(start+end)/2-centre};
  }
  let i=Math.floor(centre/size-0.5), j=i+1, left=cell(i), right=cell(j);
  while (left || right) {
    if (!right || (left && Math.abs(left.offset)<=Math.abs(right.offset))) {
      yield left;
      left=cell(--i);
    } else {
      yield right;
      right=cell(++j);
    }
  }
}

function before(a,b) {
  return a.distance<b.distance || (a.distance===b.distance &&
    (a.z.start<b.z.start || (a.z.start===b.z.start && a.x.start<b.x.start)));
}

// One candidate per active row in a min-heap. The first column is the
// same for every row, so the next row need only enter when its predecessor
// starts. Even a world-sized query can be cancelled after its first batch.
function* fromCentre(b,size) {
  const rows=axis(b.minZ,b.maxZ,size), heap=[];
  function advance(row) {
    row.x=row.columns.next().value;
    if (!row.x) return false;
    row.distance=Math.hypot(row.x.offset,row.z.offset);
    return true;
  }
  function addRow() {
    const z=rows.next().value;
    if (!z) return;
    const row={z,columns:axis(b.minX,b.maxX,size),first:true};
    advance(row);
    let i=heap.length;
    while (i>0) {
      const parent=(i-1)>>1;
      if (!before(row,heap[parent])) break;
      heap[i]=heap[parent];
      i=parent;
    }
    heap[i]=row;
  }
  addRow();
  while (heap.length) {
    const row=heap[0], {x,z}=row;
    yield {minX:x.start,minZ:z.start,maxX:x.end,maxZ:z.end};
    if (row.first) {
      row.first=false;
      addRow();
    }
    if (!advance(row)) {
      const last=heap.pop();
      if (!heap.length) break;
      heap[0]=last;
    }
    for (let i=0; 2*i+1<heap.length;) {
      let child=2*i+1;
      if (child+1<heap.length && before(heap[child+1],heap[child])) child++;
      if (!before(heap[child],heap[i])) break;
      [heap[i],heap[child]]=[heap[child],heap[i]];
      i=child;
    }
  }
}
