import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';

test('CPU profiling preserves a failed first sample and writes only complete runs',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'gtnh-profile-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const preview=path.join(root,'private-packs/rwg-local-preview');
  await mkdir(path.join(preview,'engine'),{recursive:true});
  await mkdir(path.join(root,'tools'));
  await copyFile(new URL('../tools/profile-core.mjs',import.meta.url),path.join(root,'tools/profile-core.mjs'));
  await writeFile(path.join(root,'package.json'),'{"type":"module"}');
  await writeFile(path.join(preview,'environment.json'),'{}');
  await writeFile(path.join(preview,'engine/packs.js'),`
    export async function loadProviders(){
      const r=await fetch(new URL('../missing.json',import.meta.url));
      if(r.ok || r.status!==404)throw Error('missing data returned success');
      return [];
    }
    export function findProvider(){
      let calls=0;
      return {sampleBiomes(){
        if(++calls===2 && process.argv.includes('--fail'))throw Error('sample failed');
        return new Uint16Array([42]);
      }};
    }
  `);
  const profile=(...args)=>spawnSync(process.execPath,['tools/profile-core.mjs','--case=overworld-4',...args],
    {cwd:root,encoding:'utf8',timeout:30000});
  const report=path.join(root,'.test-work/cpu-profile-2026-09-15/overworld-4.json');
  const failed=profile('--fail');
  assert.notEqual(failed.status,0);
  assert.match(failed.stderr,/Error: sample failed/);
  await assert.rejects(readFile(report),{code:'ENOENT'});
  const valid=profile();
  assert.equal(valid.status,0,valid.stderr);
  const data=JSON.parse(await readFile(report));
  assert.ok(data.rows.length>=3 && data.rows.every(row=>row.count===1));
  assert.equal(data.repeatMs.length,20);
});
