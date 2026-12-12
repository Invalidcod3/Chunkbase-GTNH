// The point replay fails its first load independently of the normal map engine.
const params = new URL(import.meta.url).searchParams;
if (params.has('ore-verification') && !params.has('ore-retry')) throw Error('Replay temporarily unavailable');

export let configuredSeed;
export function configure(seed) {
  configuredSeed = seed;
}
export function oreTerrainHeight() {
  return 200;
}
export function mask() {
  return new Uint8Array(16*16*256).fill(configuredSeed === '2' ? 1 : 0);
}
