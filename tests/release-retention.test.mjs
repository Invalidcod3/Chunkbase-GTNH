import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {cp,mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {alphaSourceInputs,verifyAlphaCalibration,verifyGitSource,versionRelease,viewProfileId,verifyViewProfile} from '../tools/release-runtime.mjs';

// git ls-tree -rz HEAD for the bytes "hello\n" in SHA-1 and SHA-256 repositories.
const hello='ce013625030ba8dba906f756967f9e9ca394464a';
const blob=(name,id=hello)=>`100644 blob ${id}\t${name}\0`;

test('only complete calibrated inputs can identify a shared view profile',async()=>{
  const options={resources:true,surface:true,endAsteroids:true,twilight:true,dungeons:true,space:true};
  const read=file=>Buffer.from(file+'\n');
  const profile=await viewProfileId(options,read);
  assert.match(profile,/^[a-f0-9]{64}$/);
  assert.equal(await verifyViewProfile({options},read),profile);
  assert.equal(await verifyViewProfile({options,viewProfileId:profile},read),profile);
  await assert.rejects(verifyViewProfile({options,viewProfileId:'stale'},read),/Stale view profile/);
  await assert.rejects(verifyViewProfile({options:{...options,space:false},viewProfileId:profile},read),/Stale view profile/);
  assert.equal(await viewProfileId(options,file=>Buffer.from(file+'\r\n')),profile);
  for(const name of ['environment.json','packs/rwg/provider.js','packs/extra/runtime-profile.json',
    'packs/spawn/selection.js','packs/resources/profile.json']){
    assert.notEqual(await viewProfileId(options,file=>file===name?Buffer.from('changed'):read(file)),profile);
    await assert.rejects(viewProfileId(options,file=>file===name?null:read(file)),/Missing view profile input/);
  }
  for(const key of Object.keys(options))
    assert.equal(await viewProfileId({...options,[key]:false},()=>assert.fail('partial packs must stay isolated')),undefined);
});

test('source verification compares Git blobs by path and excludes the runtime attachment',()=>{
  const name='docs/样本 1.md';
  const files=new Map([[name,Buffer.from('hello\n')],['runtime/retained/app.js',Buffer.from('old')]]);
  for(const id of [hello,'2cf8d83d9ee29543b34a87727421fdecb7e3f3a183d337639025de576db9ebb4'])
    assert.equal(verifyGitSource(files,blob(name,id)),1);
  assert.throws(()=>verifyGitSource(files,`120000 blob ${hello}\t${name}\0`),/Not a regular file/);
});

test('source verification reports uncommitted, omitted and line-ending changes together',()=>{
  const files=new Map([['dist/new.js',Buffer.from('hello\n')],['README.md',Buffer.from('hello\r\n')]]);
  const tree=blob('tests/old.mjs')+blob('README.md');
  assert.throws(()=>verifyGitSource(files,tree),{message:[
    'Missing from HEAD: dist/new.js','Differs from HEAD: README.md','Missing from source ZIP: tests/old.mjs',
  ].join('\n')});
});

test('Alpha checks cover public sources, deployed scripts and the installed replay engines',async()=>{
  const pack=new Map(),sources=new Map(),hashes={};
  const digest=data=>createHash('sha256').update(data).digest('hex');
  for(const file of alphaSourceInputs){
    const data=await readFile(new URL('../'+file,import.meta.url));
    sources.set(file,data);
    if(file.startsWith('dist/'))pack.set(file.slice(5),data);
    hashes[file]=digest(data);
  }
  for(const [input,name] of [
    ['spawn-browser/selection.js','packs/spawn/selection.js'],
    ['spawn-browser/profile.json','packs/rwg/spawn-profile.json'],
    ['rwg-terrain-browser/selection.js','packs/rwg/selection.js'],
  ]){
    const data=Buffer.from(name);
    hashes['private-packs/'+input]=digest(data);
    pack.set(name,data);
  }
  const manifest={hashes,terrainBlockChecks:4718592,mismatches:0};
  const readPack=file=>file==='packs/rwg/spawn-provenance.json'?Buffer.from(JSON.stringify(manifest)):pack.get(file);
  const verifySource=()=>verifyAlphaCalibration(readPack,file=>sources.get(file));
  const verifySite=()=>verifyAlphaCalibration(readPack);
  assert.equal(await verifySource(),await verifySite());
  for(const key of ['dist/engine/spawn.js','dist/engine/rwg-provider.js',
    'dist/engine/dungeon/alpha.js','dist/engine/dungeon/population.js']){
    const expected=hashes[key];
    hashes[key]=digest('outdated');
    await assert.rejects(verifySource(),/Stale RWG-Alpha calibration/);
    delete hashes[key];
    await assert.rejects(verifySite(),/Stale RWG-Alpha calibration/);
    hashes[key]=expected;
  }
  for(const file of ['tools/spawn-reference/alpha-2.8.4-terrain.json','tools/rwg2-compiler/CaveAdapter.java',
    'tools/rwg2-compiler/src/amidst/web/DungeonReach.java','tools/spawn-reference/SpawnMethods.java.fragment']){
    const saved=sources.get(file);
    sources.set(file,Buffer.from('reformatted'));
    await assert.rejects(verifySource(),error=>error.message.includes(file));
    sources.set(file,saved);
  }
  for(const file of ['engine/spawn.js','engine/rwg-provider.js','engine/dungeon/alpha.js','engine/dungeon/population.js',
    'packs/spawn/selection.js','packs/rwg/selection.js','packs/rwg/spawn-profile.json']){
    const saved=pack.get(file);
    pack.set(file,Buffer.from('changed'));
    await assert.rejects(verifySite(),/Stale RWG-Alpha calibration/);
    pack.set(file,saved);
  }
  manifest.mismatches=1;
  await assert.rejects(verifySite(),/successful terrain calibration/);
});

test('rebuild, rotation and rollback preserve the outgoing runtime at its original URLs',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'release-retention-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  async function site(name,revision){
    const dir=path.join(root,name);
    for(const sub of ['engine','packs'])await mkdir(path.join(dir,sub),{recursive:true});
    for(const [file,bytes] of Object.entries({'index.html':'<link rel="modulepreload" href="./app.js"><script type="module" src="./app.js"></script>',
      'app.js':'export const load = () => import("./engine/lazy.js");','engine/worker.js':'export {};',
      'engine/lazy.js':revision,'packs/registry.json':'{}','build-info.json':'{}','environment.json':'{}'}))
      await writeFile(path.join(dir,file),bytes);
    return dir;
  }
  const flat=await site('flat','legacy');
  async function build(name,revision,previousDeploy,runtime=root){
    const web=await site(name,revision),payload=path.join(root,name+'-source');
    await mkdir(payload);
    const {layout,retentionSource}=await versionRelease({web,payload,runtime,previousDeploy,root});
    return {web,payload,retentionSource,...layout};
  }
  const a=await build('A','first',flat);
  const b=await build('B','second',a.web);
  const oldUrl=path.join('r',a.current,'engine','lazy.js');
  assert.ok(a.previous.flat);
  assert.equal(await readFile(path.join(a.web,'engine/lazy.js'),'utf8'),'legacy');
  assert.deepEqual(b.previous,{hash:a.current,flat:false});
  assert.equal(await readFile(path.join(b.web,oldUrl),'utf8'),'first');
  await assert.rejects(readFile(path.join(b.web,'app.js')),{code:'ENOENT'});
  const html=await readFile(path.join(b.web,'index.html'),'utf8');
  assert.equal(html.match(new RegExp('r/'+b.current+'/app.js','g')).length,2);
  const again=await build('same','second',b.web);
  const archived=await build('archived','second',undefined,b.payload);
  for(const copy of [again,archived]){
    assert.equal(copy.current,b.current);
    assert.deepEqual(copy.previous,b.previous);
  }
  const rollback=await build('rollback','first',b.web);
  assert.equal(rollback.current,a.current);
  assert.deepEqual(rollback.previous,{hash:b.current,flat:false});
  const c=await build('C','third',b.web);
  await assert.rejects(readFile(path.join(c.web,oldUrl)),{code:'ENOENT'});
  assert.equal((await build('new-site','third')).previous,null);
  await mkdir(path.join(root,'artifacts'));
  const report=path.join(root,'artifacts/release-report.json'),deployed=path.join(root,'artifacts/deployed');
  await writeFile(report,JSON.stringify({deploymentDirectory:path.relative(root,flat)}));
  assert.equal((await build('stale-report','third')).previous,null);
  await assert.rejects(build('changed-archive','third',undefined,b.payload),/--previous-deploy/);
  await cp(b.web,deployed,{recursive:true});
  const auto=await build('auto','third');
  assert.equal(auto.retentionSource,'artifacts/deployed');
  assert.deepEqual(auto.previous,c.previous);
  await writeFile(report,JSON.stringify({deploymentDirectory:path.relative(root,auto.web)}));
  assert.deepEqual((await build('another-preview','fourth')).previous,c.previous);
  assert.deepEqual((await build('deployed-rebuild','second')).previous,b.previous);
  assert.deepEqual((await build('explicit','fourth',a.web)).previous,b.previous);
  const standalone=await build('standalone','first',undefined,a.payload);
  assert.equal(standalone.retentionSource,'runtime/retained.json');
  assert.deepEqual(standalone.previous,a.previous);
  assert.deepEqual((await build('changed-archive-pinned','third',undefined,b.payload)).previous,c.previous);
  await writeFile(path.join(deployed,'r',b.current,'app.js'),'modified');
  await assert.rejects(build('bad-deployment','third'),/runtime contents changed/);
  await assert.rejects(build('bad-same-deployment','second'),/runtime contents changed/);
  assert.deepEqual((await build('manual-recovery','fourth',a.web)).previous,b.previous);
  await writeFile(path.join(b.web,'r',b.current,'environment.json'),'{"changed":true}');
  await assert.rejects(build('damaged','third',b.web),/runtime contents changed/);
});
