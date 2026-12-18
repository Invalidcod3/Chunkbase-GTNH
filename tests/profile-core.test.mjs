import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
      let calls=0,previous,repeat=0;
      const backing=new Uint16Array([19,42,42,91]),records=[{x:10},{x:42}];
      return {sampleBiomes(q){
        if(++calls===2 && process.argv.includes('--fail'))throw Error('sample failed');
        if(q.x===previous)++repeat;
        previous=q.x;
        backing[0]=calls;
        if(repeat && process.argv.includes('--short'))return backing.subarray(1,2);
        if(repeat===20 && process.argv.includes('--changed'))backing[2]=77;
        return backing.subarray(1,3);
      },predictStructures(q){
        if(q.bounds.minX===previous)records[1].x=77;
        previous=q.bounds.minX;
        return records;
      }};
    }
  `);
  const profile=(...args)=>spawnSync(process.execPath,['tools/profile-core.mjs',
    ...(args.some(arg=>arg.startsWith('--case='))?[]:['--case=overworld-4']),...args],
    {cwd:root,encoding:'utf8',timeout:30000});
  const report=path.join(root,'.test-work/cpu-profile-2026-09-15/overworld-4.json');
  const failed=profile('--fail');
  assert.notEqual(failed.status,0);
  assert.match(failed.stderr,/Error: sample failed/);
  await assert.rejects(readFile(report),{code:'ENOENT'});
  for(const [option,pattern] of [
    ['--changed',/overworld-4.*repeat 20.*"x":.*index 1.*42.*77/],
    ['--short',/overworld-4.*repeat 1.*length 2.*1.*index 1/],
    ['--case=dungeons',/dungeons.*repeat 1.*"bounds":.*index 1.*42.*77/],
  ]){
    const mismatch=profile(option);
    assert.notEqual(mismatch.status,0,option);
    assert.match(mismatch.stderr,pattern);
    const target=option==='--case=dungeons'?report.replace('overworld-4.json','dungeons.json'):report;
    for(const file of [target,target.replace('.json','.cpuprofile')])
      await assert.rejects(readFile(file),{code:'ENOENT'});
  }
  const valid=profile();
  assert.equal(valid.status,0,valid.stderr);
  const data=JSON.parse(await readFile(report));
  const expected=createHash('sha256').update(new Uint16Array([42,42])).digest('hex');
  assert.ok(data.rows.length>=3 && data.rows.every(row=>row.count===2 && row.hash===expected));
  assert.equal(data.repeatMs.length,20);
});
