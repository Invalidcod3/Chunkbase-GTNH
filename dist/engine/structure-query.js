import {validateBounds} from './native.js';

// Providers retain their own generation neighbourhoods; only the requested
// output bounds are split. In particular RWG keeps its dungeon exclusion halo.
export async function collectStructureView(request,query,{
  limit=20000,select=values=>values,onBatch=()=>{},isCancelled=()=>false,centreFirst=false,batchSize=1024,
  concurrency=1,signal,
}={}) {
  validateBounds(query.bounds,3600000000000000);
  if(!Number.isInteger(limit)||limit<1)throw new Error('Invalid structure limit');
  const check=()=>{if(signal?.aborted||isCancelled())throw new Error('CANCELLED');};check();
  if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4)throw new Error('Invalid structure concurrency');
  if(![256,512,1024].includes(batchSize))throw new Error('Invalid structure batch size');
  const b=query.bounds,size=batchSize;
  const count=(Math.ceil(b.maxX/size)-Math.floor(b.minX/size))*(Math.ceil(b.maxZ/size)-Math.floor(b.minZ/size));
  function* regions(){
    for(let z=Math.floor(b.minZ/size)*size;z<b.maxZ;z+=size)
      for(let x=Math.floor(b.minX/size)*size;x<b.maxX;x+=size)
        yield {minX:Math.max(x,b.minX),minZ:Math.max(z,b.minZ),maxX:Math.min(x+size,b.maxX),maxZ:Math.min(z+size,b.maxZ)};
  }
  let batches=regions();
  if(centreFirst&&count<=16384){
    const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
    batches=[...batches].sort((a,c)=>Math.hypot((a.minX+a.maxX)/2-cx,(a.minZ+a.maxZ)/2-cz)-Math.hypot((c.minX+c.maxX)/2-cx,(c.minZ+c.maxZ)/2-cz));
  }
  // Keep a bounded look-ahead, but publish in scan order. Completion order must
  // not change the selected markers at the limit or the staged replacement area.
  const scan=new AbortController(),abort=()=>scan.abort();
  signal?.addEventListener('abort',abort,{once:true});
  const iterator=batches[Symbol.iterator](),pending=[];
  const fill=()=>{
    while(pending.length<concurrency){
      check();const next=iterator.next();if(next.done)break;
      const bounds=next.value;
      const done=(async()=>{check();if(scan.signal.aborted)throw Error('CANCELLED');
        return request('predictStructures',{...query,bounds},{signal:scan.signal});
      })().then(values=>({values}),error=>({error}));
      pending.push({bounds,done});
    }
  };
  const items=[],seen=new Set();let scanned=0;
  try {
    fill();
    while(pending.length){
      const {bounds,done}=pending.shift(),outcome=await done;check();
      if(outcome.error)throw outcome.error;
      const values=outcome.values;
      if(!Array.isArray(values))throw new Error('结构函数返回了无效结果');
      let overflow=false;
      for(const m of select(values)){
        if(m.x< b.minX||m.x>=b.maxX||m.z<b.minZ||m.z>=b.maxZ)continue;
        const key=`${m.kind}:${m.subtype??''}:${m.x}:${m.z}:${m.y??''}`;
        if(seen.has(key))continue;
        if(items.length===limit){overflow=true;break;}
        seen.add(key);items.push(m);
      }
      scanned++;
      const truncated=overflow||(items.length===limit&&scanned<count);
      onBatch(items,{scanned,total:count,truncated,bounds});check();
      if(truncated)return {items,truncated:true};
      fill();
    }
    return {items,truncated:false};
  } finally {
    // Cancel speculative requests on limits, errors and obsolete viewports.
    scan.abort();signal?.removeEventListener('abort',abort);
  }
}

// Seed-only candidates appear first. The complete scan replaces each covered
// region, so preview density never consumes the final terrain markers' limit.
export async function collectStagedStructureView(request,query,{onBatch=()=>{},onQuickComplete=()=>{},firstRegionOnly=false,...options}={}) {
  let quick;
  try {
    let bounds=query.bounds;
    if(firstRegionOnly){
      validateBounds(bounds,3600000000000000);
      // Preview one aligned region at the view centre, using a single worker.
      const size=options.batchSize??1024;
      const x=Math.floor((bounds.minX+bounds.maxX-1)/(2*size))*size;
      const z=Math.floor((bounds.minZ+bounds.maxZ-1)/(2*size))*size;
      bounds={minX:Math.max(x,bounds.minX),minZ:Math.max(z,bounds.minZ),
        maxX:Math.min(x+size,bounds.maxX),maxZ:Math.min(z+size,bounds.maxZ)};
    }
    quick=await collectStructureView(request,{...query,bounds,structureGroup:'seed'}, {...options,
      onBatch:(items,progress)=>onBatch(items,{...progress,phase:'seed'})});
  } catch(error) {
    if(!firstRegionOnly||options.signal?.aborted||options.isCancelled?.()||error.message==='CANCELLED')throw error;
    // The centre preview is optional. Let the regular provider finish the view.
    quick={items:[]};
  } finally {onQuickComplete();}
  let remaining=quick.items;
  return collectStructureView(request,query,{batchSize:256,...options,onBatch:(items,progress)=>{
    const b=progress.bounds;
    remaining=remaining.filter(m=>m.x<b.minX||m.x>=b.maxX||m.z<b.minZ||m.z>=b.maxZ);
    onBatch([...items,...remaining].slice(0,options.limit??20000),{...progress,phase:'terrain'});
  }});
}
