package amidst.web;

import rwg2.support.LandmarkDecorations;
import rwg2.world.ChunkManagerRealistic;
import rwg2.world.ChunkGeneratorRealistic;

final class RiverLandmark {
    static int[] find(ChunkManagerRealistic manager, int x, int z) {
        return LandmarkDecorations.findJunctionCenter(manager, x, z);
    }

    static int kind(ChunkManagerRealistic manager, ChunkGeneratorRealistic generator, long seed, int x, int z) {
        return 1; // The legacy provider rolls its centerpiece in JavaScript.
    }
}
