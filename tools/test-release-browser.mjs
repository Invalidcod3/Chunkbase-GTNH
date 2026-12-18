// Exercise three unpacked, versioned deployments at one origin without
// modifying their HTML, JavaScript, Worker or function pack responses.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createLocalServer} from '../dist/start-local.mjs';
import {runChromeFixture} from './run-chrome-fixture.mjs';

const directories = process.argv.slice(2);
if (directories.length !== 3)
  throw Error('Usage: node tools/test-release-browser.mjs <original> <upgrade> <rollback>');
const layouts = await Promise.all(directories.map(async dir =>
  JSON.parse(await readFile(path.join(dir,'release-layout.json'),'utf8'))));
const [old, next, rolled] = layouts;
for (const {current} of layouts) assert.match(current,/^[a-f0-9]{64}$/);
assert.notEqual(old.current,next.current,'Expected two distinct releases');
assert.deepEqual(next.previous,{hash:old.current,flat:false},'Upgrade must retain the outgoing release');
assert.equal(rolled.current,old.current,'Rollback did not restore the original release');
assert.deepEqual(rolled.previous,{hash:next.current,flat:false},'Rollback must retain the newer release');

const script = await readFile(new URL('../tests/browser/release-switch.mjs',import.meta.url));
const servers = await Promise.all(directories.map(dir=>createLocalServer(dir)));
const [server] = servers;
const handlers = servers.map(s=>s.listeners('request')[0]);
const result = Promise.withResolvers();
let phase = 0;
// Start on the old site, then alternate upgrade and rollback. Keep separate
// request logs for each phase so lazy imports prove when they first loaded.
const deployment=()=>phase===0?0:phase%2?1:2;
const loaded = new Set();
server.removeListener('request',handlers[0]);
server.on('request',(req,res)=>{
  if (req.url==='/release-check') {
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end('<!doctype html><body><script type="module" src="/release-switch.mjs"></script>');
  } else if (req.url==='/release-switch.mjs') {
    res.writeHead(200,{'Content-Type':'text/javascript'}).end(script);
  } else if (req.url==='/release-phase' && req.method==='GET') {
    res.end(layouts[deployment()].current);
  } else if (req.url==='/release-phase' && req.method==='POST') {
    phase++;
    res.end();
  } else if (req.url==='/release-result' && req.method==='POST') {
    let body='';
    req.setEncoding('utf8').on('data',part=>{body+=part;});
    req.on('end',()=>{
      res.end();
      if (body==='ok') result.resolve();
      else result.reject(new Error(body));
    });
  } else {
    const stage=phase;
    res.once('finish',()=>{
      if (res.statusCode===200) loaded.add(stage+':'+req.url);
      else if (res.statusCode>=400 && req.url!=='/favicon.ico')
        result.reject(Error('Release stage '+stage+' returned '+res.statusCode+' for '+req.url));
    });
    handlers[deployment()](req,res);
  }
});
await runChromeFixture(server,'/release-check',result.promise);
for (const [stage,hash,file] of [[1,old.current,'engine/nether-ore-caves.js'],[2,next.current,'data/vegetation-catalog.js']]) {
  const url='/r/'+hash+'/'+file;
  assert.ok(!loaded.has((stage-1)+':'+url),'Already loaded before switch: '+file);
  assert.ok(loaded.has(stage+':'+url),'Missing retained module: '+file);
}
console.log('Chrome verified upgrade and rollback, retained modules, saved seeds, ore versions and End counts.');
