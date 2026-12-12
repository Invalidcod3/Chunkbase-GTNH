// The hosted package owns two complete module graphs. Relative imports, including
// Worker and pack URLs, resolve inside the generation that created the page.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,readdir,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';

export const sourceDirectories=['dist','docs','tests','tools'];
export const sourceFiles=['README.md','LICENSE','.gitignore','.gitattributes','package.json','reference-lock.json'];

// Compare the archive itself with committed blobs. Git status can hide EOL conversions.
export function verifyGitSource(files,tree){
  const committed=new Map(),errors=[];
  for(const record of tree.split('\0')){
    if(!record)continue;
    const tab=record.indexOf('\t'),name=record.slice(tab+1);
    const [mode,type,id]=record.slice(0,tab).split(' ');
    assert.ok(type==='blob'&&/^100(644|755)$/.test(mode),'Not a regular file in HEAD: '+name);
    committed.set(name,id);
  }
  const count=committed.size;
  for(const [name,bytes] of files){
    if(name.startsWith('runtime/'))continue;
    const id=committed.get(name);
    if(!id){errors.push('Missing from HEAD: '+name);continue;}
    committed.delete(name);
    // A Git blob ID includes the object type and byte length before the file data.
    const hash=createHash(id.length===64?'sha256':'sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(hash!==id)errors.push('Differs from HEAD: '+name);
  }
  for(const name of committed.keys())errors.push('Missing from source ZIP: '+name);
  if(errors.length)throw new Error(errors.join('\n'));
  return count;
}

export async function releaseFiles(dir,prefix=''){
  const result=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(entry.isSymbolicLink())throw new Error('Symlinks are not release inputs: '+prefix+entry.name);
    if(['__pycache__','node_modules','.git','.wrangler'].includes(entry.name)||/\.(pyc|log)$/.test(entry.name))continue;
    if(entry.isDirectory())result.push(...await releaseFiles(path.join(dir,entry.name),prefix+entry.name+'/'));
    else result.push(prefix+entry.name);
  }
  return result.sort();
}

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export function runtimeHash(entries){
  const names=[...entries.keys()].sort();
  return sha256(JSON.stringify(names.map(name=>[name,sha256(entries.get(name))])));
}
function checkedHash(hash){
  assert.match(hash,/^[a-f0-9]{64}$/,'Invalid runtime SHA-256');
}
export function runtimePrefix({hash,flat}){
  checkedHash(hash);
  assert.equal(typeof flat,'boolean');
  return flat?'':'r/'+hash+'/';
}
export function isRuntimeFile(name){
  return /\.(js|json)$/.test(name)&&name!=='release-layout.json'&&!name.startsWith('r/');
}
async function optionalJson(name){
  try{return JSON.parse(await readFile(name,'utf8'));}
  catch(error){if(error.code!=='ENOENT')throw error;return null;}
}
async function readRuntime(dir,expected){
  const entries=new Map();
  for(const name of (await releaseFiles(dir)).filter(isRuntimeFile))
    entries.set(name,await readFile(path.join(dir,name)));
  for(const name of ['app.js','engine/worker.js','packs/registry.json','environment.json','build-info.json'])
    assert.ok(entries.has(name),'Incomplete runtime at '+dir+': '+name);
  const hash=runtimeHash(entries);
  if(expected)assert.equal(hash,expected,'Previous runtime contents changed: '+dir);
  return {hash,entries};
}
async function writeRuntime(dir,entries){
  for(const [name,bytes] of entries){
    const target=path.join(dir,name);
    await mkdir(path.dirname(target),{recursive:true});
    await writeFile(target,bytes);
  }
}
async function fromDeployment(dir,current){
  const layout=await optionalJson(path.join(dir,'release-layout.json'));
  const html=await readFile(path.join(dir,'index.html'),'utf8');
  if(!layout){
    assert.ok(html.includes('src="./app.js"'),'Expected a flat release with its original app.js');
    return {...await readRuntime(dir),flat:true};
  }
  checkedHash(layout.current);
  assert.ok(html.includes('src="./r/'+layout.current+'/app.js"'),'Previous release entry disagrees with its layout');
  // Repackaging the same generation preserves its existing predecessor.
  const ref=layout.current===current?layout.previous:{hash:layout.current,flat:false};
  if(ref===null)return null;
  return {...await readRuntime(path.join(dir,runtimePrefix(ref)),ref.hash),flat:ref.flat};
}

export async function versionRelease({web,payload,runtime,previousDeploy,root}){
  const {hash:current,entries}=await readRuntime(web);
  const embedded=previousDeploy?null:await optionalJson(path.join(runtime,'retained.json'));
  let previous=null;
  if(previousDeploy){
    previous=await fromDeployment(previousDeploy,current);
  }else if(embedded?.current===current){
    const ref=embedded.previous;
    if(ref!==null){
      runtimePrefix(ref);
      previous={...await readRuntime(path.join(runtime,'retained'),ref.hash),flat:ref.flat};
    }
  }else{
    const lastReport=await optionalJson(path.join(root,'artifacts','release-report.json'));
    if(lastReport)previous=await fromDeployment(path.resolve(root,lastReport.deploymentDirectory),current);
    else if(embedded)throw Error('Source runtime changed. Supply --previous-deploy with the outgoing deployment directory.');
  }
  const layout={current,previous:previous?{hash:previous.hash,flat:previous.flat}:null};
  const serialized=JSON.stringify(layout,null,2)+'\n';
  await writeRuntime(path.join(web,'r',current),entries);
  for(const name of entries.keys())await unlink(path.join(web,name)); // Private staging tree.
  if(previous){
    await writeRuntime(path.join(web,runtimePrefix(layout.previous)),previous.entries);
    await writeRuntime(path.join(payload,'retained'),previous.entries);
  }
  await writeFile(path.join(payload,'retained.json'),serialized);
  await writeFile(path.join(web,'release-layout.json'),serialized);
  const index=path.join(web,'index.html'),html=await readFile(index,'utf8');
  assert.ok(html.includes('src="./app.js"'),'Missing map entry');
  await writeFile(index,html.replace(/\b(src|href)="\.\/([^"#?]+\.js)"/g,(_,attribute,file)=>{
    assert.ok(entries.has(file),'Missing module in release: '+file);
    return attribute+'="./r/'+current+'/'+file+'"';
  }));
  return layout;
}
