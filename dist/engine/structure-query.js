import {validateBounds} from './native.js';
import {queryRegions} from './query-regions.js';

const structureKey=m=>`${m.kind}:${m.subtype??''}:${m.x}:${m.z}:${m.y??''}`;

// Providers retain their own generation neighbourhoods; only the requested
// output bounds are split. In particular RWG keeps its dungeon exclusion halo.
export async function collectStructureView(request,query,{
  limit=20000,select=values=>values,onBatch=()=>{},isCancelled=()=>false,centreFirst=false,batchSize=1024,
  concurrency=1,signal,shouldPublish,keyOf=structureKey,
}={}) {
  if(![256,512,1024].includes(batchSize))throw new Error('Invalid structure batch size');
  const b=query.bounds,{count,batches}=queryRegions(b,batchSize,centreFirst);
  if(!Number.isInteger(limit)||limit<1)throw new Error('Invalid structure limit');
  const check=()=>{if(signal?.aborted||isCancelled())throw new Error('CANCELLED');};check();
  if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4)throw new Error('Invalid structure concurrency');
  // Keep a bounded look-ahead, but publish in scan order. Completion order must
  // not change the selected markers at the limit or the staged replacement area.
  const scan=new AbortController(),abort=()=>scan.abort();
  signal?.addEventListener('abort',abort,{once:true});
  const pending=[];
  const fill=()=>{
    while(pending.length<concurrency){
      check();const next=batches.next();if(next.done)break;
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
        const key=keyOf(m);
        if(seen.has(key))continue;
        if(items.length===limit){overflow=true;break;}
        seen.add(key);items.push(m);
      }
      scanned++;
      const truncated=overflow||(items.length===limit&&scanned<count);
      const progress={scanned,total:count,truncated,bounds};
      if(!shouldPublish || shouldPublish(progress))onBatch(items,progress);
      check();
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
export async function collectStagedStructureView(request,query,{
  onBatch,shouldPublish,onQuickComplete=()=>{},firstRegionOnly=false,...options
}={}) {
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
    quick=await collectStructureView(request,{...query,bounds,structureGroup:'seed'}, {...options,shouldPublish,
      onBatch:(items,progress)=>onBatch?.(items,{...progress,phase:'seed'})});
  } catch(error) {
    if(!firstRegionOnly||options.signal?.aborted||options.isCancelled?.()||error.message==='CANCELLED')throw error;
    // The centre preview is optional. Let the regular provider finish the view.
    quick={items:[]};
  } finally {onQuickComplete();}
  const batchSize=options.batchSize??256, limit=options.limit??20000;
  if(!onBatch)return collectStructureView(request,query,{...options,batchSize});
  // Index only cells with previews. Every completed region retires its previews,
  // even if the UI skips that frame. Preserve seed order when composing a frame.
  const b=query.bounds, columns=Math.ceil(b.maxX/batchSize)-Math.floor(b.minX/batchSize);
  const cell=(x,z)=>Math.floor(z/batchSize)*columns+Math.floor(x/batchSize);
  const cells=quick.items.map(m=>cell(m.x,m.z)), pending=new Set(cells);
  return collectStructureView(request,query,{...options,batchSize,onBatch:(items,progress)=>{
    pending.delete(cell(progress.bounds.minX,progress.bounds.minZ));
    if(shouldPublish && !shouldPublish(progress))return;
    const frame=items.slice();
    if(pending.size)for(let i=0;i<cells.length && frame.length<limit;i++) {
      if(pending.has(cells[i]))frame.push(quick.items[i]);
    }
    onBatch(frame,{...progress,phase:'terrain'});
  }});
}
