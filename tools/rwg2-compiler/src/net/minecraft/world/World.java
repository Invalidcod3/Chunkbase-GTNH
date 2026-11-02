package net.minecraft.world;
public class World {
    private final long seed;
    public World(long seed){this.seed=seed;}
    public long getSeed(){return seed;}
    public net.minecraft.world.biome.BiomeGenBase getBiomeGenForCoords(int x,int z){return amidst.web.Rwg2Exports.rawBiome(x,z);}
    public rwg2.world.ChunkManagerRealistic getWorldChunkManager(){throw new UnsupportedOperationException();}
}
