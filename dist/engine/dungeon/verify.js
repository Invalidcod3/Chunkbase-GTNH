import {createDungeonPopulation} from './population.js';
import {firstDungeonRoom} from './room.js';
import {rollRoomChests} from './chests.js';
import {WATER, LAVA, replayLakes, replayUndergroundWater, undergroundWaterReach, waterLakeSources} from './lakes.js';
import {pool, legacyPool, rolls} from './profile.js';
import {mineshaftsForPoint} from './mineshaft-layout.js';

// The provider selects the seed before entering this synchronous replay.
export function verifyDungeon(engine, q, {loot = pool, source = 'Minecraft / RWG2', replayMines = true} = {}) {
  const seed = q.seed, {minX,minZ,maxX,maxZ} = q.bounds;
  if (![minX,minZ,maxX,maxZ].every(n=>Number.isSafeInteger(n) && Math.abs(n)<=30000000)
      || maxX-minX!==16 || maxZ-minZ!==16 || (minX&15)!==8 || (minZ&15)!==8) return null;
  const cx = (minX-8)/16, cz = (minZ-8)/16;
  let mines;
  const mineAt = replayMines && q.config?.mineshaftsEnabled!==false ? (x,z)=>{
    mines ??= mineshaftsForPoint(seed,cx,cz,q.config?.mineshaftFastRandom);
    return mines.get(x+','+z);
  } : undefined;
  const population = createDungeonPopulation(engine,seed,mineAt);
  const attempt = population(cx,cz,replayLakes);
  if (!attempt) return {basis:'dungeonUnresolved',options:[]};
  const room = firstDungeonRoom(attempt.random,attempt.cell,engine.rawHeight,cx,cz);
  if (!room) return {basis:'dungeonNoRoom',options:[null]};
  const chests = rollRoomChests(attempt.random,attempt.cell,room.center,room.rx,room.rz,loot,rolls);
  const positions = [room.center,...chests];
  if (positions.some(([x,,z])=>Math.abs(x)>=30000000 || Math.abs(z)>=30000000)) return null;
  const retained = positions.map(()=>true);
  for (const source of waterLakeSources(positions,undergroundWaterReach)) {
    // The source's own lake precedes the room. Neighbouring population order is unknown on the map.
    if (source.cx===cx && source.cz===cz) continue;
    const lakes = [];
    const resolved = population(source.cx,source.cz,replayUndergroundWater,lake=>lakes.push(lake));
    for (const index of source.points) {
      if (!resolved || lakes.some(lake=>lake.materialAt(...positions[index])!==null)) retained[index]=null;
    }
  }
  const [x,y,z] = room.center;
  const marker = {kind:'VANILLA_SPAWNER_DUNGEON',subtype:String(y),x,y,z,source,certainty:'TERRAIN_CANDIDATE'};
  return {
    basis:'dungeonWater', options:retained[0] ? [marker] : [marker,null],
    chests:chests.map(([x,y,z],i)=>({x,y,z,retained:retained[i+1]})),
  };
}

export function verifyRwg206Dungeon(engine, q) {
  const dungeonLakeFluid = (x,z)=>engine.dungeonLakeIsLava(x,z) ? LAVA : WATER;
  return verifyDungeon({...engine,dungeonLakeFluid}, q, {loot:legacyPool});
}
