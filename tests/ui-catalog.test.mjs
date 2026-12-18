import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogLoader} from '../dist/ui-catalog.js';

const url=new URL('https://example.invalid/r/version-a/data/catalog.js');

test('optional catalogs share the active import and keep retries in the original runtime',async()=>{
  const requests=[];
  const catalog=catalogLoader(url,module=>module.values,{async load(source){
    requests.push(source.href);
    if(requests.length===1)throw Error('unavailable');
    return {values:['a','b']};
  }});
  assert.deepEqual(requests,[]);
  const first=catalog();
  assert.equal(catalog(),first);
  await assert.rejects(first,/unavailable/);
  const recovered=catalog();
  assert.deepEqual(await recovered,['a','b']);
  assert.equal(catalog(),recovered);
  assert.deepEqual(requests,[url.href,url.href+'?retry=1']);
});

test('a slow import releases the UI and cannot install stale data after retry',async()=>{
  const old=Promise.withResolvers(),reads=[];
  const catalog=catalogLoader(url,data=>{reads.push(data);return data;},{
    timeoutMs:10,load:source=>source.search ? Promise.resolve('new') : old.promise,
  });
  await assert.rejects(catalog(),/timed out/);
  assert.equal(await catalog(),'new');
  old.resolve('old');
  await old.promise;
  assert.equal(await catalog(),'new');
  assert.deepEqual(reads,['new']);
});
