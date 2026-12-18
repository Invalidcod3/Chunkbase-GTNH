import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const checker=fileURLToPath(new URL('../tools/check.mjs',import.meta.url));
async function check(t,files) {
  const root=await mkdtemp(path.join(tmpdir(),'gtnh-static-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const [name,content] of Object.entries({'index.html':'<script type="module" src="./app.js"></script>',...files})){
    const file=path.join(root,name);
    await mkdir(path.dirname(file),{recursive:true});
    await writeFile(file,content);
  }
  return spawnSync(process.execPath,[checker,root],{encoding:'utf8'});
}

test('the static check links modules without running application or provider code',async t=>{
  const valid=await check(t,{
    'app.js':"import {x} from './entry.js'; throw Error('must not run');",
    'entry.js':"export {x} from './data.js';",
    'data.js':"export const x=1;",
  });
  assert.equal(valid.status,0,valid.stderr);
  const broken=await check(t,{'app.js':"import {missing} from './data.js';",'data.js':'export const x=1;'});
  assert.notEqual(broken.status,0);
  assert.match(broken.stderr,/missing/);
});

test('the static check rejects missing optional catalogs, worker URLs and dynamic imports, including case errors',async t=>{
  const result=await check(t,{
    'app.js':"import('./lazy.js'); new URL('./icons.js', import.meta.url); new URL('./worker.js',import.meta.url);",
    'Icons.js':'export {};',
  });
  assert.notEqual(result.status,0);
  for(const file of ['icons.js','lazy.js','worker.js'])assert.ok(result.stderr.includes(file),result.stderr);
});

test('static cycles and accidental startup imports of optional data are reported separately',async t=>{
  const result=await check(t,{
    'app.js':"import './entry.js';",
    'entry.js':"import './app.js'; import './data/vegetation-catalog.js';",
    'data/vegetation-catalog.js':'export {};',
    'ui-catalog.js':'export {};',
  });
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/cycle.*app\.js.*entry\.js/i);
  assert.match(result.stderr,/startup.*vegetation-catalog\.js/i);
});

test('examples, strings, regular expressions and computed paths are not module references',async t=>{
  const valid=await check(t,{
    'app.js':[
      "// import('./comment.js');",
      "/* new URL('./also-commented.js', import.meta.url) */",
      "const text=\"import('./quoted.js')\";",
      "const template=`new URL('./template.js',import.meta.url)`;",
      "const pattern=/import('regex.js')/;",
      "const object={import(){}}; object.import('./method.js');",
      "const folder=new URL('./',import.meta.url);",
      "new URL('https://example.invalid/app.js',import.meta.url);",
      "new URL('data:text/plain,hello',import.meta.url);",
      "new URL('computed.js',folder); import(`./${text}.js`);",
      "import('./lazy.js?chunk=1#start'); new URL('icons/data.json',import.meta.url);",
    ].join('\n'),
    'lazy.js':'export {};','icons/data.json':'{}',
  });
  assert.equal(valid.status,0,valid.stderr);
});

test('literal templates, escaped paths, nested expressions and URL filenames are checked as syntax',async t=>{
  const result=await check(t,{'app.js':[
    "import(`./lazy.js`);",
    "import /* lazy */ (/* chunk */ './esc\\u0061ped.js', {});",
    "const text=`text ${import('./nested.js')}`;",
    "new URL('worker.js',import.meta.url);",
    "new /* lazy */ URL(`../catalog.json`, /* base */ import.meta.url);",
  ].join('\n')});
  assert.notEqual(result.status,0);
  for(const file of ['lazy.js','escaped.js','nested.js','worker.js','catalog.json'])
    assert.ok(result.stderr.includes(file),result.stderr);
});

test('release modules cannot silently depend on a different retained generation or a flat legacy script',async t=>{
  const site={
    'index.html':'<script src="./r/current/app.js"></script>',
    'r/current/app.js':"import './lib/main.js';",
    'r/current/lib/main.js':"new URL('../../../assets/image.png',import.meta.url);",
    'assets/image.png':'image',
    'r/old/entry.js':'export {};','legacy.js':'export {};',
  };
  const valid=await check(t,site);
  assert.equal(valid.status,0,valid.stderr);
  for(const source of [
    "import '../../../r/old/entry.js';","import('../../old/entry.js?old');",
    "new URL('../../../legacy.js',import.meta.url);",
  ]){
    const result=await check(t,{...site,'r/current/lib/main.js':source});
    assert.notEqual(result.status,0,source);
    assert.match(result.stderr,/generation.*(entry|legacy)\.js/i);
  }
});

test('a retained flat runtime may have a legal ESM cycle but still needs working links',async t=>{
  const site={
    'index.html':'<script src="./r/current/app.js"></script>',
    'r/current/app.js':'export {};',
    'app.js':"import './legacy.js';",
    'legacy.js':"import './app.js';",
  };
  const valid=await check(t,site);
  assert.equal(valid.status,0,valid.stderr);
  const broken=await check(t,{...site,'legacy.js':"import './missing.js';"});
  assert.notEqual(broken.status,0);
  assert.match(broken.stderr,/missing\.js/);
});
