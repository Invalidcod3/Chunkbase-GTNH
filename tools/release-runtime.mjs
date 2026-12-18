// The hosted package owns two complete module graphs. Relative imports, including
// Worker and pack URLs, resolve inside the generation that created the page.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync} from 'node:fs';
import {mkdir,readFile,readdir,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import layout from './source-layout.json' with {type:'json'};
import viewInputs from './view-profile.json' with {type:'json'};

export const {directories:sourceDirectories,files:sourceFiles}=layout;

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

// The preview builder records the same digest. Use actual installed profiles
// and engines, never report timings, UI source hashes or a caller-supplied ID.
export async function viewProfileId(options,readPack){
  if(!['resources','surface','endAsteroids','twilight','dungeons','space'].every(key=>options?.[key]===true))
    return undefined;
  const hashes=[];
  for(const file of viewInputs){
    const data=await readPack(file);
    assert.ok(data?.length,'Missing view profile input: '+file);
    hashes.push(sha256(data.toString('utf8').replaceAll('\r\n','\n')));
  }
  return sha256(hashes.join(''));
}

export async function verifyViewProfile(info,readPack){
  const actual=await viewProfileId(info.options,readPack);
  // Older calibrated inputs predate this field. Never forward a stale claim.
  if(info.viewProfileId!==undefined)
    assert.equal(info.viewProfileId,actual,'Stale view profile. Rebuild the calibrated preview.');
  return actual;
}

// The calibrator and release checks must agree on the complete public input set.
export const alphaSourceInputs=[
  'dist/engine/navigation.js','dist/engine/spawn.js','dist/engine/rwg-provider.js','dist/saved-spawn.js',
  'dist/engine/dungeon/alpha.js','dist/engine/dungeon/population.js',
  'tools/compile-spawn.py','tools/calibrate-spawn.mjs','tools/spawn-reference/SpawnSlice.java',
  'tools/rwg2-compiler/CaveAdapter.java','tools/rwg2-compiler/src/amidst/web/DungeonReach.java',
  'tools/spawn-reference/SpawnMethods.java.fragment','tools/spawn-reference/RwgChunkBiomeReplay.java',
  'tools/spawn-reference/SpawnSearch.java','tools/spawn-reference/DesktopReplayOracle.java',
  'tools/spawn-reference/validation.json','tools/spawn-reference/alpha-2.8.4-terrain.json',
];
const alphaPackInputs={
  'private-packs/spawn-browser/selection.js':'packs/spawn/selection.js',
  'private-packs/spawn-browser/profile.json':'packs/rwg/spawn-profile.json',
  'private-packs/rwg-terrain-browser/selection.js':'packs/rwg/selection.js',
};

// In a hosted ZIP only dist scripts and the installed pack files are available.
export async function verifyAlphaCalibration(readPack,readSource){
  const bytes=await readPack('packs/rwg/spawn-provenance.json');
  const report=JSON.parse(bytes);
  assert.ok(report.mismatches===0 && Number.isSafeInteger(report.terrainBlockChecks) && report.terrainBlockChecks>0,
    'RWG-Alpha requires a successful terrain calibration');
  const stale=[];
  function check(input,data){
    if(!data||sha256(data)!==report.hashes?.[input])stale.push(input);
  }
  for(const file of alphaSourceInputs){
    if(readSource)check(file,await readSource(file));
    else if(file.startsWith('dist/'))check(file,await readPack(file.slice(5)));
  }
  for(const [input,file] of Object.entries(alphaPackInputs))check(input,await readPack(file));
  if(stale.length)throw Error('Stale RWG-Alpha calibration: '+stale.join(', ')+
    '. Run tools/calibrate-spawn.mjs and rebuild the runtime, or use a matching runtime.');
  return sha256(bytes);
}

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
  const active=await readRuntime(path.join(dir,'r',layout.current),layout.current);
  if(layout.current!==current)return {...active,flat:false};
  // Repackaging the same generation preserves its existing predecessor.
  const ref=layout.previous;
  if(ref===null)return null;
  return {...await readRuntime(path.join(dir,runtimePrefix(ref)),ref.hash),flat:ref.flat};
}

export async function versionRelease({web,payload,runtime,previousDeploy,root}){
  const {hash:current,entries}=await readRuntime(web);
  const embedded=previousDeploy?null:await optionalJson(path.join(runtime,'retained.json'));
  let previous=null,retentionSource=null;
  if(previousDeploy){
    retentionSource='--previous-deploy';
    previous=await fromDeployment(previousDeploy,current);
  }else if(embedded?.current===current){
    retentionSource='runtime/retained.json';
    const ref=embedded.previous;
    if(ref!==null){
      runtimePrefix(ref);
      previous={...await readRuntime(path.join(runtime,'retained'),ref.hash),flat:ref.flat};
    }
  }else{
    // Only a confirmed deployment can supply old URLs. Local builds never advance it.
    const deployed=path.join(root,'artifacts','deployed');
    const snapshot=lstatSync(deployed,{throwIfNoEntry:false});
    if(snapshot){
      assert.ok(snapshot.isDirectory(),'Expected the unpacked deployment in artifacts/deployed');
      retentionSource='artifacts/deployed';
      previous=await fromDeployment(deployed,current);
    }else if(embedded)throw Error('Source runtime changed. Supply --previous-deploy with the outgoing deployment directory.');
  }
  assert.ok(!previous||previous.flat||previous.hash!==current,'A release cannot retain its own versioned URL');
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
  return {layout,retentionSource};
}
