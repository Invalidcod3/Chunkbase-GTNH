import test from 'node:test';
import assert from 'node:assert/strict';
import {cp,copyFile,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

test('preview UI sync links the current page and worker while retaining private pack and calibration files',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'amidst-ui-sync-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const source=fileURLToPath(new URL('../dist/',import.meta.url));
  await cp(source,path.join(root,'dist'),{recursive:true,filter:file=>
    path.basename(file)!=='packs'&&!/\.(?:png|svg|ttf|otf)$/i.test(file)});
  const script=path.join(root,'tools','sync-preview-ui.mjs');
  await mkdir(path.dirname(script));
  await copyFile(new URL('../tools/sync-preview-ui.mjs',import.meta.url),script);
  const target=path.join(root,'private-packs','rwg-local-preview');
  const preserved=['build-info.json','environment.json','NOTICE.md','packs/registry.json',
    'packs/rwg/provider.js','engine/rwg-provider.js','diagnostics/calibration.json'];
  for(const file of preserved){
    await mkdir(path.dirname(path.join(target,file)),{recursive:true});
    await writeFile(path.join(target,file),'existing '+file);
  }
  await writeFile(path.join(root,'package.json'),'{"type":"module"}');
  const sync=()=>promisify(execFile)(process.execPath,[script]);
  await sync();
  for(const [entry,browserGlobal] of [['app.js','document'],['engine/worker.js','self']]){
    // A missing module or incompatible named export fails during linking, before browser globals are read.
    await assert.rejects(import(pathToFileURL(path.join(target,entry)).href),{name:'ReferenceError',message:browserGlobal+' is not defined'});
  }
  for(const file of preserved)assert.equal(await readFile(path.join(target,file),'utf8'),'existing '+file);
  const profile='data/village-profile.json';
  assert.deepEqual(await readFile(path.join(target,profile)),await readFile(path.join(source,profile)));
  await writeFile(path.join(target,profile),'calibrated village profile');
  await sync();
  assert.equal(await readFile(path.join(target,profile),'utf8'),'calibrated village profile');
});
