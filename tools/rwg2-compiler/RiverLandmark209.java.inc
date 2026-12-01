package amidst.web;

import rwg2.support.RiverJunctionLandmark;
import rwg2.world.ChunkManagerRealistic;
import rwg2.world.ChunkGeneratorRealistic;

final class RiverLandmark {
    static int[] find(ChunkManagerRealistic manager, int x, int z) {
        return RiverJunctionLandmark.findCenter(manager, x, z);
    }

    static int kind(ChunkManagerRealistic manager, ChunkGeneratorRealistic generator, long seed, int x, int z) {
        RiverJunctionLandmark.Centerpiece piece = RiverJunctionLandmark.pickCenterpiece(seed, x, z);
        if (piece == RiverJunctionLandmark.Centerpiece.NONE
                || !generator.hasOpenJunctionWater(x, z) || RiverJunctionLandmark.hasStrongerCenter(manager, seed, x, z)) return 0;
        return piece.ordinal(); // 1 puzzle, 2 lit portal, 3 unlit pool
    }
}
