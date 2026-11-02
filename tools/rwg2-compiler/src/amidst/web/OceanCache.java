package amidst.web;

import java.util.Arrays;
import net.minecraft.world.biome.BiomeGenBase;
import rwg2.biomes.realistic.RealisticBiomeBase;
import rwg2.biomes.realistic.ocean.RealisticBiomeOcean;
import rwg2.world.ChunkManagerRealistic;

/** Conservative summaries of the native 8-block biome lattice. A 64x64 region
 * is uniform only after all 64 native lattice samples agree on an ocean base
 * biome. Reusing these summaries reduces a chunk's 441 blend lookups to at
 * most 16 region lookups, without inferring interiors from corners.
 */
public final class OceanCache {
    private static final int SIZE=2048;
    private static final int[] xs=new int[SIZE],zs=new int[SIZE];
    private static final boolean[] valid=new boolean[SIZE];
    private static final BiomeGenBase[] biomes=new BiomeGenBase[SIZE];
    public static void clear(){Arrays.fill(valid,false);Arrays.fill(biomes,null);}
    private static BiomeGenBase ocean(ChunkManagerRealistic manager,int x,int z){
        RealisticBiomeBase b=BlendCache.sample(manager,x,z);
        return b.getClass()==RealisticBiomeOcean.class?b.baseBiome:null;
    }
    private static BiomeGenBase region(ChunkManagerRealistic manager,int rx,int rz){
        int hash=(rx*0x9e3779b9)^(rz*0x85ebca6b),i=(hash^(hash>>>16))&(SIZE-1);
        if(valid[i]&&xs[i]==rx&&zs[i]==rz)return biomes[i];
        BiomeGenBase result=ocean(manager,rx*64,rz*64);
        if(result!=null)search:for(int dx=0;dx<64;dx+=8)for(int dz=0;dz<64;dz+=8){
            if(ocean(manager,rx*64+dx,rz*64+dz)!=result){result=null;break search;}
        }
        xs[i]=rx;zs[i]=rz;biomes[i]=result;valid[i]=true;return result;
    }
    public static BiomeGenBase uniform(ChunkManagerRealistic manager,int cx,int cz){
        int x=cx*16,z=cz*16;
        BiomeGenBase result=ocean(manager,x+8,z+8);
        if(result==null)return null;
        // This superset covers every point of getNewNoise's 21x21 footprint.
        for(int rx=Math.floorDiv(x-72,64);rx<=Math.floorDiv(x+88,64);rx++)
            for(int rz=Math.floorDiv(z-72,64);rz<=Math.floorDiv(z+88,64);rz++)
                if(region(manager,rx,rz)!=result)return null;
        return result;
    }
}
