// Return to the pool between compact blocks, so a costly tile cannot monopolize
// a worker. The assembled buffer stays on the page and survives background pause.
export async function refineBiomeTile(request,query,options,{initial,onProgress=()=>{},size=16}={}) {
  const data=initial?.slice()||new Uint16Array(query.width*query.height);
  const check=()=>{if(options.signal?.aborted)throw new Error('CANCELLED');};
  let remainingBlocks=Math.ceil(query.width/size)*Math.ceil(query.height/size);
  for(let row=0;row<query.height;row+=size)for(let col=0;col<query.width;col+=size){
    check();
    const width=Math.min(size,query.width-col),height=Math.min(size,query.height-row);
    const part=await request('sampleBiomes',{...query,x:query.x+col*query.step,z:query.z+row*query.step,width,height},{...options,remainingBlocks:remainingBlocks--});
    check();
    if(part==null)return null;
    if(part.length!==width*height)throw new Error('RWG 返回了不完整的采样');
    for(let y=0;y<height;y++)data.set(part.subarray(y*width,(y+1)*width),(row+y)*query.width+col);
    onProgress(data);
  }
  return data;
}
