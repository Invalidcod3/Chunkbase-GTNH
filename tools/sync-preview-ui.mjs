// Refresh the UI of an already-built local preview without rebuilding its
// calibrated generators, environment identity or installed resource catalog.
import {constants} from 'node:fs';
import {cp,copyFile,mkdir,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=path.join(root,'dist'),target=path.join(root,'private-packs/rwg-local-preview');
await stat(path.join(target,'build-info.json'));
// The page and its worker share these engine modules. Private provider adapters
// in engine/ and the installed entries and profiles in packs/ stay paired.
const engineModules=[
  'biome-display-colors','biome-query','biome-registry','catalog','compute-pool','config',
  'dungeon-query','end','gpu-compute-plans','gpu-compute','mod-structures','native',
  'ore-display','overworld','packs','point-verification','query-regions','random','resource-query','resources','structure-query','worker-client','worker-queue','worker',
];
const files=['index.html','style.css','theme.css','start-local.mjs','data/vegetation-catalog.js',
  ...(await readdir(source)).filter(name=>name.endsWith('.js')),
  ...engineModules.map(name=>'engine/'+name+'.js')];
for(const file of files){
  await mkdir(path.dirname(path.join(target,file)),{recursive:true});
  await copyFile(path.join(source,file),path.join(target,file));
}
for(const dir of ['assets','i18n'])
  await cp(path.join(source,dir),path.join(target,dir),{recursive:true});
// Some older previews reference the shared village rules but do not include them.
try{
  const profile='data/village-profile.json';
  await copyFile(path.join(source,profile),path.join(target,profile),constants.COPYFILE_EXCL);
}catch(error){if(error.code!=='EEXIST')throw error;}
console.log('Updated the UI and worker runtime in the local calibrated preview.');
