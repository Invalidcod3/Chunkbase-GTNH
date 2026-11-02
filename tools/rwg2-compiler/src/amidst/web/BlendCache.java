package amidst.web;
import rwg2.biomes.realistic.RealisticBiomeBase;
import rwg2.world.ChunkManagerRealistic;
import java.util.LinkedHashMap;
import java.util.Map;
/** Exact bounded coordinate memoization; belongs to a single browser worker and seed. */
public class BlendCache {
    private static final int SIZE=32768;
    private static final int[] xs=new int[SIZE], zs=new int[SIZE];
    private static final RealisticBiomeBase[] values=new RealisticBiomeBase[SIZE];
    // Alpha's 16x16-cell LRU pages retain samples displaced from the fast window.
    private static final Map<Long,RealisticBiomeBase[]> pages=new LinkedHashMap<Long,RealisticBiomeBase[]>(256,.75f,true){
        protected boolean removeEldestEntry(Map.Entry<Long,RealisticBiomeBase[]> e){return size()>256;}
    };
    private static RealisticBiomeBase[] current;
    private static boolean paged;
    private static int currentX,currentZ;
    public static void clear(){java.util.Arrays.fill(values,null);pages.clear();current=null;paged=false;}
    public static void setPaged(boolean enabled){paged=enabled;}
    public static RealisticBiomeBase sample(ChunkManagerRealistic manager,int x,int z){
        // All native blend samples lie on the eight-block lattice. A spatial
        // window avoids random-hash collisions between overlapping stencils.
        // Exact coordinate tags still reject wrapped or off-lattice aliases.
        int i=((x>>3)&255)|(((z>>3)&127)<<8);
        if(values[i]!=null&&xs[i]==x&&zs[i]==z)return values[i];
        RealisticBiomeBase b;
        if(paged&&((x|z)&7)==0){
            int px=x>>7,pz=z>>7;
            if(current==null||px!=currentX||pz!=currentZ){
                long key=((long)px<<32)^(pz&0xffffffffL);current=pages.get(key);
                if(current==null){current=new RealisticBiomeBase[256];pages.put(key,current);}
                currentX=px;currentZ=pz;
            }
            int index=((x>>3)&15)*16+((z>>3)&15);
            b=current[index];if(b==null)current[index]=b=manager.getBiomeDataAt(x,z);
        }else b=manager.getBiomeDataAt(x,z);
        xs[i]=x;zs[i]=z;values[i]=b;return b;
    }
}
