import {createProvider as createRwg2Provider} from '../rwg2/factory.js';
// Start the shared terrain module graph alongside the base factory on a cold Worker.
import '../../engine/rwg-provider.js';
import {createOreTerrain} from './ore-terrain.js';

const bundledEngine=new URL('./selection.js',import.meta.url);

export function createProvider(engine, profile, engineURL=bundledEngine) {
  const supportsPopulation=typeof engine.dungeonRawOcean==='function' && typeof engine.dungeonContinent==='function';
  const loadDungeonVerifier=supportsPopulation
    ? async()=>(await import('../../engine/dungeon/verify.js')).verifyDungeon : undefined;
  // The room replay uses the stock water and lava lake sequence for this pack.
  const loadRoomScan=supportsPopulation && profile.structures?.undergroundLakes && profile.structures.undergroundLavaLakes
    ? async options=>{
      const {createDungeonRoomScan}=await import('../../engine/dungeon/scan.js');
      if(engine.rawHeight && engine.finalChunk && (engine.dungeonPointChunk || engine.mask))
        return createDungeonRoomScan(engine,options);
      const terrain=await import(new URL('?dungeons',engineURL));
      return createDungeonRoomScan(terrain,{...options,configure:terrain.configure});
    } : undefined;
  const provider=createRwg2Provider(engine,profile,engineURL,loadDungeonVerifier,loadRoomScan);
  const source=new URL(engineURL);
  source.searchParams.delete('retry');
  const defaultOreMap=profile.defaultOreMap===true && source.href===bundledEngine.href
    && typeof engine.mask==='function' && typeof engine.configure==='function';
  return {...provider,...createOreTerrain(engine,engineURL),defaultOreMap};
}
