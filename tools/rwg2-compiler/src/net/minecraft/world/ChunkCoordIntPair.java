package net.minecraft.world;
public class ChunkCoordIntPair {
    public static long chunkXZ2Int(int x,int z){return (x&0xffffffffL) | ((z&0xffffffffL)<<32);}
}
