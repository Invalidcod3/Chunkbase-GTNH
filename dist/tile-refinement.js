function* blocks(width,height,size) {
  for(let y=0;y<height;y+=size)for(let x=0;x<width;x+=size)
    yield {x,y,width:Math.min(size,width-x),height:Math.min(size,height-y)};
}

// Join edge-adjacent updates without repainting any samples between them.
export function addDirtyRegion(regions,{x,y,width,height}) {
  for(let i=regions.length-1;i>=0;i--){
    const r=regions[i];
    if(r.y===y && r.height===height && (r.x+r.width===x || x+width===r.x)){
      x=Math.min(r.x,x);width+=r.width;
    } else if(r.x===x && r.width===width && (r.y+r.height===y || y+height===r.y)){
      y=Math.min(r.y,y);height+=r.height;
    } else continue;
    regions.splice(i,1);
  }
  regions.push({x,y,width,height});
}

export function expandBiomePreview(tile,q) {
  const p=tile.query;
  if(p.step===q.step)return tile.data; // Continuing a partially refined tile.
  const data=new Uint16Array(q.width*q.height);
  for(let row=0;row<q.height;row++){
    const py=Math.max(0,Math.min(p.height-1,Math.floor((q.z+row*q.step-p.z)/p.step)));
    for(let col=0;col<q.width;col++){
      const px=Math.max(0,Math.min(p.width-1,Math.floor((q.x+col*q.step-p.x)/p.step)));
      data[row*q.width+col]=tile.data[py*p.width+px];
    }
  }
  return data;
}

// Return to the pool between blocks. Recheck viewport motion between large
// blocks so an in-flight tile can change granularity without resampling.
export async function refineBiomeTile(request,query,options,{initial,target,onProgress=()=>{},size=16,smallBlocks=()=>false}={}) {
  const data=target ?? initial?.slice() ?? new Uint16Array(query.width*query.height);
  const check=()=>{if(options.signal?.aborted)throw new Error('CANCELLED');};
  const compact=Math.min(16,size);
  let remainingLarge=Math.ceil(query.width/size)*Math.ceil(query.height/size);
  let remainingSmall=Math.ceil(query.width/compact)*Math.ceil(query.height/compact);
  for(const group of blocks(query.width,query.height,size)){
    const span=smallBlocks()?compact:size;
    for(const block of blocks(group.width,group.height,span)){
      check();
      const x=group.x+block.x,y=group.y+block.y,{width,height}=block;
      const part=await request('sampleBiomes',
        {...query,x:query.x+x*query.step,z:query.z+y*query.step,width,height},
        {...options,remainingBlocks:span===size?remainingLarge:remainingSmall});
      check();
      if(part==null)return null;
      if(part.length!==width*height)throw new Error('RWG 返回了不完整的采样');
      for(let row=0;row<height;row++)data.set(part.subarray(row*width,(row+1)*width),(y+row)*query.width+x);
      onProgress(data,{x,y,width,height});
      remainingSmall-=Math.ceil(width/compact)*Math.ceil(height/compact);
    }
    remainingLarge--;
  }
  return data;
}
