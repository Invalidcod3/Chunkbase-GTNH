import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {verifyGitSource,versionRelease} from '../tools/release-runtime.mjs';

// git ls-tree -rz HEAD for the bytes "hello\n" in SHA-1 and SHA-256 repositories.
const hello='ce013625030ba8dba906f756967f9e9ca394464a';
const blob=(name,id=hello)=>`100644 blob ${id}\t${name}\0`;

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
    const layout=await versionRelease({web,payload,runtime,previousDeploy,root});
    return {web,payload,...layout};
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
  await writeFile(path.join(root,'artifacts/release-report.json'),JSON.stringify({deploymentDirectory:path.relative(root,b.web)}));
  assert.deepEqual((await build('auto','third')).previous,c.previous);
  await writeFile(path.join(b.web,'r',b.current,'environment.json'),'{"changed":true}');
  await assert.rejects(build('damaged','third',b.web),/runtime contents changed/);
});
