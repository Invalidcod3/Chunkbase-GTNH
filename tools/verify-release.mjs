import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {runtimeHash,runtimePrefix,isRuntimeFile,sourceDirectories,sourceFiles,verifyAlphaCalibration,verifyGitSource,verifyViewProfile} from './release-runtime.mjs';
import {crc32} from '../dist/export.js';
import {dimensions} from '../dist/engine/catalog.js';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'artifacts');
const {values}=parseArgs({options:{'check-git':{type:'boolean'}}});
const report=JSON.parse(await readFile(path.join(out,'release-report.json'),'utf8'));
for(const name of ['chunkbase-gtnh-source.zip','chunkbase-gtnh-cloudflare.zip'])
  assert.ok(report.archives[name],'Missing archive in build report: '+name);
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
assert.equal(report.version,pkg.version,'Build report version must match package metadata');
const hashes=await readFile(path.join(out,'RELEASE-SHA256SUMS.txt'),'utf8');
function entries(zip){
  const result=new Map();let offset=0;
  while(zip.readUInt32LE(offset)===0x04034b50){
    assert.equal(zip.readUInt16LE(offset+8),0,'Expected store-only ZIP');
    const size=zip.readUInt32LE(offset+18),nameSize=zip.readUInt16LE(offset+26),extra=zip.readUInt16LE(offset+28);
    const name=zip.subarray(offset+30,offset+30+nameSize).toString('utf8');
    assert.ok(!name.startsWith('/')&&!name.includes('\\')&&!name.split('/').includes('..'),'Unsafe archive path');
    assert.ok(!result.has(name),'Duplicate archive path');
    const start=offset+30+nameSize+extra,data=zip.subarray(start,start+size);
    assert.equal(data.length,size);assert.equal(crc32(data),zip.readUInt32LE(offset+14),name);
    result.set(name,data);offset=start+size;
  }
  assert.equal(zip.readUInt32LE(offset),0x02014b50);
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
  assert.equal(zip.readUInt16LE(zip.length-12),result.size);
  return result;
}
function runtimeEntries(archive,prefix){
  return new Map([...archive].filter(([name])=>name.startsWith(prefix)&&isRuntimeFile(name.slice(prefix.length)))
    .map(([name,data])=>[name.slice(prefix.length),data]));
}
const sensitiveName=/(?:^|\/)(?:\.git|\.env(?:\.[^/]*)?|node_modules|\.wrangler|runtime-session|diagnostics|logs|saves)(?:\/|$)|\.(?:jar|class|dat|mca|log|pyc)$/i;
const credentials=/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{60,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
let deployedAlpha,sourceAlpha,deployedProfile,sourceProfile;
for(const [name,summary] of Object.entries(report.archives)){
  const bytes=await readFile(path.join(out,name)),files=entries(bytes);
  assert.ok(hashes.includes(`${createHash('sha256').update(bytes).digest('hex')}  ${name}`));
  assert.equal(bytes.length,summary.bytes);assert.equal(files.size,summary.files);
  for(const [file,data] of files){
    assert.ok(!/^(?:\.openai|\.github|deploy)\//.test(file),'Local configuration in release: '+file);
    assert.ok(!sensitiveName.test(file),'Unexpected release material: '+file);
    if(/\.(?:m?js|json|md|html|txt|py|java|ps1|yml)$/.test(file))assert.ok(!credentials.test(data.toString('utf8')),'Credential pattern in '+file);
  }
  if(name.includes('cloudflare')){
    const layout=JSON.parse(files.get('release-layout.json'));
    assert.deepEqual(layout,report.layout);
    const prefix=runtimePrefix({hash:layout.current,flat:false});
    const runtime=runtimeEntries(files,prefix);
    assert.equal(runtimeHash(runtime),layout.current,'Active runtime SHA-256');
    deployedAlpha=await verifyAlphaCalibration(file=>runtime.get(file));
    const allowed=[prefix];
    if(layout.previous){
      const old=runtimePrefix(layout.previous);
      assert.notEqual(old,prefix);
      assert.equal(runtimeHash(runtimeEntries(files,old)),layout.previous.hash,'Retained runtime SHA-256');
      allowed.push(old);
    }
    for(const name of files.keys()){
      if(name.startsWith('r/'))assert.ok(allowed.some(p=>p&&name.startsWith(p)&&isRuntimeFile(name.slice(p.length))),'Unexpected versioned file: '+name);
      else if(isRuntimeFile(name))assert.ok(layout.previous?.flat,'Unexpected flat runtime file: '+name);
    }
    for(const file of ['index.html','404.html','_headers','LICENSE.txt','NOTICE.md'])assert.ok(files.has(file),file);
    const info=JSON.parse(runtime.get('build-info.json'));
    assert.equal(info.version,report.version,'Deployment version must match the release');
    assert.equal(info.environmentId,report.environmentId,'Deployment calibration must match the release');
    deployedProfile=await verifyViewProfile(info,file=>runtime.get(file));
    assert.equal(info.viewProfileId,deployedProfile,'Missing deployment view profile');
    assert.ok(files.size<=1000,'Pages dashboard upload supports up to 1,000 files');
    for(const [file,data] of files)assert.ok(data.length<=25*1024*1024,'Pages asset too large: '+file);
    for(const file of ['app.js','packs/registry.json'])assert.ok(runtime.has(file),file);
    assert.equal(info.villagePrediction.revision,'vn-2026-10-10');
    assert.equal(JSON.parse(runtime.get('data/village-profile.json')).algorithm,'village-names-4');
    assert.match(runtime.get('packs/rwg/provider.js').toString(),/villageProfile/);
    assert.match(runtime.get('engine/rwg-provider.js').toString(),/options.villageProfile/);
    const registry=JSON.parse(runtime.get('packs/registry.json'));
    assert.deepEqual(info.overworldGenerators,['rwg2-smooth-291','rwg2-smooth','rwg-alpha']);
    assert.ok(registry.packs.some(p=>p.overworldGenerators?.includes('rwg2-smooth')));
    const smooth=registry.packs.find(p=>p.overworldGenerators?.includes('rwg2-smooth')).dimensions[0];
    const modern=registry.packs.find(p=>p.overworldGenerators?.includes('rwg2-smooth-291'));
    assert.deepEqual(modern.overworldGenerators,['rwg2-smooth-291']);
    assert.ok(modern.dimensions[0].structureKinds.includes('RWG2_UNLIT_TWILIGHT_PORTAL'));
    for(const name of ['provider.js','factory.js','selection.js','profile.json','provenance.json'])
      assert.ok(runtime.has('packs/rwg2-209/'+name));
    assert.ok(files.has('assets/rwg2_twilight_dandelion.png'));
    assert.ok(smooth.capabilities.includes('spawn'));
    for(const kind of ['OCEAN_MONUMENT','RWG2_TWILIGHT_PORTAL','RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME','VANILLA_SPAWNER_DUNGEON'])assert.ok(smooth.structureKinds.includes(kind));
    for(const name of ['lootgames_lava_cave','lootgames_river_chamber'])assert.ok(files.has(`assets/${name}.png`));
    for(const pack of registry.packs)for(const biome of pack.biomes||[]){
      if(biome.en==='Phantasmagoric Inferno')assert.equal(biome.color.toLowerCase(),'#9d2038');
      if(biome.en==='Tainted Land')assert.equal(biome.color.toLowerCase(),'#30203f');
    }
    assert.ok(registry.packs.some(p=>p.id==='local-rwg-calibrated'));
    for(const id of ['local-twilight-calibrated','local-resources-calibrated'])assert.ok(registry.packs.some(p=>p.id===id),'Missing complete runtime pack: '+id);
    for(const file of ['engine/overworld.js','packs/rwg2/provider.js','packs/rwg2/selection.js','packs/rwg2/provenance.json'])assert.ok(runtime.has(file),file);
    const html=files.get('index.html').toString();
    assert.ok(html.includes('src="./'+prefix+'app.js"'));
    for(const [,file] of html.matchAll(/(?:src|href)="\.\/([^"]+\.js)"/g))assert.ok(file.startsWith(prefix)&&files.has(file),file);
    const [defaults,...scriptRules]=files.get('_headers').toString().trim().split(/\r?\n\s*\r?\n/);
    const defaultLines=defaults.split(/\r?\n/).map(line=>line.trim());
    assert.equal(defaultLines[0],'/*');
    assert.ok(defaultLines.includes('Cache-Control: public, max-age=0, must-revalidate'));
    assert.deepEqual(scriptRules.map(rule=>rule.split(/\r?\n/).map(line=>line.trim())),
      allowed.filter(Boolean).map(dir=>['/'+dir+'*.js','! Cache-Control','Cache-Control: public, max-age=31536000, immutable']));

    for(const id of ['overworld-generator','notice-overworld-generator','update-overworld-generator']){
      const options=html.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`))?.[1];
      assert.ok(options,`Missing generator selector: ${id}`);
      assert.match(options,/<option value="rwg2-smooth-291"[^>]*>RWG2 Smooth（2\.9\.1\+ 修正版）<\/option>/);
      assert.match(options,/<option value="rwg2-smooth"[^>]*>RWG2 Smooth（2\.9\.0）<\/option>/);
      assert.match(options,/<option value="rwg-alpha"[^>]*>RWG-Alpha（经典地形）<\/option>/);
    }
    const ores=html.match(/<select id="ore-generator"[^>]*>([\s\S]*?)<\/select>/)?.[1];
    assert.ok(ores,'Missing ore generator selector');
    assert.deepEqual([...ores.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['gt-2.9','gt-2.8.4']);
    assert.equal(new Set([...dimensions.filter(d=>d.map).map(d=>d.key),...registry.packs.flatMap(p=>p.dimensions.filter(d=>d.capabilities.includes('biomes')).map(d=>d.key))]).size,42);
    assert.ok(files.get('index.html').toString().includes('https://github.com/Invalidcod3/Chunkbase-GTNH'));
    for(const file of files.keys())assert.ok(!/^tools\/|^tests\/|^docs\/|^Start\.cmd$|^start-local\.mjs$/.test(file),file);
    const staged=path.resolve(root,report.deploymentDirectory);
    assert.ok(staged.startsWith(out+path.sep));
    for(const [file,data] of files)assert.deepEqual(await readFile(path.join(staged,file)),data,'Staging differs from archive: '+file);
  }else{
    assert.equal(JSON.parse(files.get('package.json')).version,report.version,'Source version must match the release');
    for(const file of ['package.json','README.md','LICENSE','tools/build-release.mjs','tools/release-assets.mjs','runtime/packs/registry.json'])assert.ok(files.has(file),file);
    assert.ok(!files.has('.openai/hosting.json'));
    const layout=JSON.parse(files.get('runtime/retained.json'));
    assert.deepEqual(layout,report.layout);
    const retained=runtimeEntries(files,'runtime/retained/');
    if(layout.previous)assert.equal(runtimeHash(retained),layout.previous.hash,'Archived predecessor SHA-256');
    else assert.equal(retained.size,0);

    for (const engine of ['rwg2','rwg2-209']) {
      const provenance=JSON.parse(files.get(`dist/packs/${engine}/provenance.json`));
      for(const [file,hash] of [
        [`dist/packs/${engine}/selection.js`,provenance.engineSha256],
        [`tests/fixtures/${engine}-reference.json`,provenance.referenceSha256],
        [`tests/fixtures/${engine}-structures-reference.json`,provenance.structuresReferenceSha256],
      ])assert.equal(createHash('sha256').update(files.get(file)).digest('hex'),hash,'Archived calibration changed: '+file);
    }
    const display=JSON.parse(files.get('tools/desktop-display/manifest.json'));
    for(const [file,record] of Object.entries(display.files))
      assert.equal(createHash('sha256').update(files.get('tools/desktop-display/'+file)).digest('hex'),record.sha256,'Archived display snapshot changed: '+file);
    sourceAlpha=await verifyAlphaCalibration(file=>files.get('runtime/'+file),file=>files.get(file));
    const info=JSON.parse(files.get('runtime/build-info.json'));
    assert.equal(info.environmentId,report.environmentId,'Source calibration must match the release');
    sourceProfile=await verifyViewProfile(info,file=>files.get('runtime/'+file));
    if(values['check-git']){
      const tree=execFileSync('git',['ls-tree','-r','-z','HEAD','--',...sourceDirectories,...sourceFiles],{cwd:root,encoding:'utf8'});
      console.log(`Source ZIP matches Git HEAD: ${verifyGitSource(files,tree)} files (runtime/ excluded).`);
    }
  }
  console.log(`${name}: ${files.size} files, hashes/CRC/path and content checks passed.`);
}
assert.equal(deployedAlpha,sourceAlpha,'RWG-Alpha calibration differs between the active deployment and source ZIP');
assert.equal(deployedProfile,sourceProfile,'View profile differs between the active deployment and source ZIP');
