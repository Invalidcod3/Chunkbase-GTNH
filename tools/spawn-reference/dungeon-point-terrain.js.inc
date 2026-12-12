// Alpha includes its native landmarks and surface replacements in the base replay.
// Each reader owns its base so interleaved reads of another chunk are safe.
const dungeonSpanTables = new Map();
let dungeonReach;
/* DUNGEON_REACH */

export function dungeonPointChunk(cx, cz, palette) {
    const bits = new Uint32Array(256 * 8);
    const carve = blocks => nmwg_MapGenBase_func_151539_a(aw_SpawnExports_caves, null, aw_SpawnExports_world, cx, cz, blocks);
    dungeonReach = {originX: cx * 16, originZ: cz * 16, bits};
    try {
        carve(aw_SpawnExports_blocks);
    } finally {
        dungeonReach = undefined;
    }
    let base;
    function baseBlocks() {
        if (!base) {
            aw_SpawnExports_replay(cx, cz, 0);
            base = $rt_wrapArray(nmb_Block, aw_SpawnExports_blocks.data.slice());
        }
        return base;
    }
    return {
        sample(x, y, z) {
            const column = (x & 15) * 16 + (z & 15);
            if (bits[column * 8 + (y >> 5)] & (1 << (y & 31))) return undefined;
            const block = baseBlocks().data[column * 256 + y];
            return block === null ? 1 : palette[block.$id];
        },
        complete() {
            let blocks;
            if (base) {
                carve(base);
                blocks = base.data;
            } else {
                aw_SpawnExports_replay(cx, cz, 1);
                blocks = aw_SpawnExports_blocks.data;
            }
            const mask = new Uint8Array(blocks.length);
            for (let i = 0; i < blocks.length; i++) {
                const block = blocks[i];
                mask[i] = block === null ? 1 : palette[block.$id];
            }
            base = undefined;
            return mask;
        },
    };
}
