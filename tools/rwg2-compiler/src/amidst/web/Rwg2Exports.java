package amidst.web;
import java.util.*;
import net.minecraft.world.biome.BiomeGenBase;
import org.teavm.jso.JSBody;
import org.teavm.jso.JSByRef;
import org.teavm.jso.JSExport;
import org.teavm.jso.JSObject;
import rwg2.biomes.base.BaseBiomes;
import rwg2.biomes.realistic.RealisticBiomeBase;
import rwg2.support.Support;
import rwg2.world.*;
import net.minecraft.block.Block;
import net.minecraft.init.Blocks;
import net.minecraft.world.gen.MapGenCaves;
import rwg2.config.ConfigRWG;
import rwg2.map.LavaCaveLandmark;
import rwg2.biomes.realistic.ocean.RealisticBiomeIslandVolcano;
import rwg2.biomes.realistic.ocean.RealisticBiomeOcean;
import rwg2.util.ContinentalNoise;

public class Rwg2Exports {
    private static ChunkManagerRealistic manager;
    private static ChunkManagerRealistic oreManager;
    private static long oreSeed;
    private static ChunkGeneratorRealistic generator;
    private static boolean initialized;
    private static long seed;
    private static boolean optimized=true;
    private static MapGenCaves caves;
    // Grids are seed-local and bounded. Sampling all rows of the same grid
    // once avoids preparing chunk blends again for each provider strip.
    private static final Map<String,int[]> biomeCache=new LinkedHashMap<String,int[]>(1024,.75f,true){
        protected boolean removeEldestEntry(Map.Entry<String,int[]> entry){return size()>1024;}
    };
    // Both samplers write native 16x16 coordinates. A successful sparse pass
    // overwrites every requested cell before it is copied into the cache.
    private static final int[] sparseScratch=new int[256];
    private static final Map<Long,float[]> heightCache=new LinkedHashMap<Long,float[]>(128,.75f,true){
        protected boolean removeEldestEntry(Map.Entry<Long,float[]> entry){return size()>128;}
    };
    @JSExport public static void configure(String value) {
        if(!initialized){BaseBiomes.load();Support.init();initialized=true;}
        seed=Long.parseLong(value);
        BlendCache.clear();
        BlendWeights.clear();
        GpuBlendBatch.clear();
        OceanCache.clear();
        heightCache.clear();
        biomeCache.clear();
        manager=new ChunkManagerRealistic(seed,true);
        generator=new ChunkGeneratorRealistic(manager,seed,true);
        caves=new MapGenCaves();
    }
    @JSExport public static int[] finalChunk(int cx,int cz) {
        BlendCache.setPaged(false);
        if(optimized)return mapChunk(cx,cz,1,0,0).clone();
        replay(cx,cz,false);return ids();
    }
    private static int[] mapChunk(int cx,int cz,int stride,int offsetX,int offsetZ){
        String dense=cx+":"+cz+":1:0:0";
        int[] cached=biomeCache.get(dense);
        if(cached!=null)return cached;
        String key=cx+":"+cz+":"+stride+":"+offsetX+":"+offsetZ;
        cached=biomeCache.get(key);
        if(cached!=null)return cached;
        int[] result=stride==1?new int[256]:sparseScratch;
        if(!oceanIds(cx,cz,result,stride,offsetX,offsetZ)
                &&!generator.mapBiomeIds(manager,cx*16,cz*16,result,stride,offsetX,offsetZ)){
            replay(cx,cz,false);result=ids();key=dense;
        }else if(stride!=1){
            int side=16/stride;
            result=new int[side*side];
            int index=0;
            for(int z=offsetZ;z<16;z+=stride)for(int x=offsetX;x<16;x+=stride){
                result[index++]=sparseScratch[z*16+x];
            }
        }
        biomeCache.put(key,result);return result;
    }
    private static boolean oceanIds(int cx,int cz,int[] result,int stride,int offsetX,int offsetZ){
        BiomeGenBase ocean=OceanCache.uniform(manager,cx,cz);
        if(ocean==null)return false;
        for(int x=offsetX;x<16;x+=stride)for(int z=offsetZ;z<16;z+=stride){
            int wx=cx*16+x,wz=cz*16+z;
            // A narrow land feature between lattice points may enable a river,
            // and volcanic ash can replace any blended biome. Check actual
            // requested columns rather than enlarging or approximating them.
            if(manager.getContinentValue(wx,wz)>=24f||manager.getVolcanoVicinityCoordinates(wx,wz)!=Long.MIN_VALUE)return false;
            int id=ocean.biomeID;
            if(Support.lavaCaveMarkerBiome!=null){
                long cave=manager.getLavaCaveCoordinates(wx,wz);
                if(cave!=Long.MIN_VALUE&&LavaCaveLandmark.isMarkerBiome(generator.perlin,
                        rwg2.util.ContinentalNoise.unpackVolcanoX(cave),rwg2.util.ContinentalNoise.unpackVolcanoY(cave)))
                    id=Support.lavaCaveMarkerBiome.biomeID;
            }
            result[z*16+x]=id;
        }
        return true;
    }
    @JSExport public static int[] finalSamples(int x,int z,int width,int height,int step){
        if(step<1||width<1||height<1)throw new IllegalArgumentException("Invalid biome sample grid");
        BlendCache.setPaged(step>=32);
        int stride=16;
        while(step%stride!=0)stride/=2;
        int offsetX=Math.floorMod(x,stride),offsetZ=Math.floorMod(z,stride);
        int[] result=new int[width*height];
        // Compact neighbourhoods keep the overlapping 21x21 native blend
        // samples hot; long scanlines evict them before the next row arrives.
        for(int bz=0;bz<height;bz+=8)for(int bx=0;bx<width;bx+=8)
        for(int row=bz;row<Math.min(height,bz+8);row++)for(int col=bx;col<Math.min(width,bx+8);col++){
            int wx=x+col*step,wz=z+row*step;
            int[] chunk=mapChunk(Math.floorDiv(wx,16),Math.floorDiv(wz,16),stride,offsetX,offsetZ);
            int localX=wx&15,localZ=wz&15;
            int index=chunk.length==256?localZ*16+localX:(localZ/stride)*(16/stride)+localX/stride;
            result[row*width+col]=chunk[index];
        }
        return result;
    }
    @JSExport public static int[] prepareGpuBlend(int x,int z,int width,int height,int step){
        return GpuBlendBatch.prepare(manager,generator,x,z,width,height,step);
    }
    @JSExport public static boolean acceptGpuBlend(int[] weights){return GpuBlendBatch.accept(weights);}
    @JSExport public static int[] referenceGpuBlend(){return GpuBlendBatch.reference();}
    @JSExport public static void cancelGpuBlend(){GpuBlendBatch.clear();}
    private static void replay(int cx,int cz,boolean requireBlocks) {
        ChunkGeneratorRealistic g=generator;
        g.rand.setSeed((long)cx*0x4f9939f508L+(long)cz*0x1ef1565bd5L);
        Arrays.fill(g.chunkMetadata,(byte)0);
        Arrays.fill(g.biomesForGeneration,null);
        if(optimized && !requireBlocks && homogeneousOcean(cx,cz)){
            if(Support.lavaCaveMarkerBiome!=null)g.markLavaCaveOpeningBiome(cx,cz,manager);
            return;
        }
        g.generateTerrain(manager,cx,cz,g.chunkBlocks,g.chunkMetadata,g.biomesForGeneration);
        g.carveMountainChainRivers(cx,cz,g.chunkBlocks,g.chunkMetadata);
        for(int k=0;k<256;k++){
            if(g.mapGenBiomes[k]>0){
                RealisticBiomeBase.getBiome(k).generateMapGen(g.chunkBlocks,g.chunkMetadata,seed,g.worldObj,manager,g.mapRand,cx,cz,g.perlin,g.cell,g.testHeight);
                g.mapGenBiomes[k]=0;
            }
            g.baseBiomesList[k]=g.biomesForGeneration[k].baseBiome;
        }
        g.replaceBlocksForBiome(cx,cz,g.chunkBlocks,g.chunkMetadata,g.biomesForGeneration,g.baseBiomesList,g.testHeight);
        if(Support.lavaCaveMarkerBiome!=null)g.markLavaCaveOpeningBiome(cx,cz,manager);
        heightCache.put(((long)cx<<32)^(cz&0xffffffffL),g.testHeight.clone());
    }
    public static BiomeGenBase rawBiome(int x,int z){return manager.getBiomeGenAt(x,z);}
    private static void underground(int cx,int cz){
        replay(cx,cz,true);
        carveUnderground(cx,cz);
    }
    private static void carveUnderground(int cx,int cz){
        if(ConfigRWG.generateCaves)caves.generate(null,generator.worldObj,cx,cz,generator.chunkBlocks);
        if(Support.volcanoIsland instanceof RealisticBiomeIslandVolcano)
            ((RealisticBiomeIslandVolcano)Support.volcanoIsland).generateMagmaChamber(generator.chunkBlocks,generator.chunkMetadata,cx,cz,manager);
        LavaCaveLandmark.generate(generator.chunkBlocks,generator.chunkMetadata,cx,cz,manager,generator.perlin,generator.cell);
    }
    // Before population: retain block identities for structure-specific material checks.
    @JSExport public static short[] structureBlocks(int cx,int cz){
        underground(cx,cz);
        short[] result=new short[65536];
        for(int i=0;i<result.length;i++){
            Block block=generator.chunkBlocks[i];
            result[i]=(short)(block==null?Blocks.air.id:block.id);
        }
        return result;
    }
    // Thaumcraft's five ring probes, centre first so a water surface can exit early.
    private static final int[][] altarProbes={{0,0},{-3,-3},{3,0},{3,3},{0,3}};
    private static Block surfaceBlock(int x,int y,int z){
        if(y<0 || y>255)return Blocks.air;
        Block block=generator.chunkBlocks[(((x&15)*16+(z&15))*256)+y];
        return block==null?Blocks.air:block;
    }
    // 0 leaves the candidate visible, 1 indicates water, 2 indicates missing support.
    // Steep solid ground and other materials are left to the point verifier.
    @JSExport public static int altarSurface(int x,int z){
        boolean[] checked=new boolean[altarProbes.length];
        int base=255;
        for(int i=0;i<altarProbes.length;i++){
            if(checked[i])continue;
            int cx=(x+altarProbes[i][0])>>4,cz=(z+altarProbes[i][1])>>4;
            replay(cx,cz,true); // Surface replacement only; no underground or population pass.
            if(i==0){
                while(base>=0){
                    Block top=surfaceBlock(x,base,z);
                    if(top!=Blocks.air && top!=Blocks.snow_layer)break;
                    base--;
                }
                if(base<0)return 2;
            }
            for(int j=i;j<altarProbes.length;j++){
                int xx=x+altarProbes[j][0],zz=z+altarProbes[j][1];
                if((xx>>4)!=cx || (zz>>4)!=cz)continue;
                checked[j]=true;
                int y=base;
                while(y<=base+2 && surfaceBlock(xx,y,zz)!=Blocks.air)y++;
                if(y>base+2)continue;
                Block support=surfaceBlock(xx,y-1,zz);
                if(support==Blocks.snow_layer)support=surfaceBlock(xx,y-2,zz);
                if(support==Blocks.water || support==Blocks.flowing_water)return 1;
                if(support==Blocks.air)return 2;
            }
        }
        return 0;
    }
    @JSExport public static byte[] mask(int cx,int cz){
        underground(cx,cz);
        return currentDungeonMask();
    }
    private static byte dungeonMaterial(Block block) {
        return (byte)(block==null || block==Blocks.air ? 1 : block.getMaterial().isSolid() ? 0 : 2);
    }
    private static byte[] currentDungeonMask() {
        Block[] blocks = generator.chunkBlocks;
        byte[] result = new byte[blocks.length];
        Block previous = null;
        byte value = 1;
        for (int i = 0; i < blocks.length; i++) {
            if (blocks[i] != previous) {
                previous = blocks[i];
                value = dungeonMaterial(previous);
            }
            result[i] = value;
        }
        return result;
    }

    @JSExport public static DungeonPoint dungeonPointChunk(int cx,int cz) {
        return new DungeonPoint(cx,cz);
    }
    @JSExport public static boolean dungeonRawOcean(int x,int z) {
        return BlendCache.sample(manager,x,z) instanceof RealisticBiomeOcean;
    }
    @JSExport public static ContinentalNoise dungeonContinent() {
        return manager.dungeonContinent();
    }
    @JSExport public static boolean dungeonLakeIsLava(int x,int z) {
        return manager.dungeonContinent()!=null && manager.getLavaCaveCoordinates(x,z)!=Long.MIN_VALUE;
    }

    public static final class DungeonPoint {
        private final int cx, cz;
        private final DungeonReach reach;
        private final byte[] landmarks = new byte[256];
        private Block[] blocks;
        private byte[] metadata;

        private DungeonPoint(int cx,int cz) {
            this.cx = cx;
            this.cz = cz;
            reach = new DungeonReach(cx,cz);
            Arrays.fill(landmarks,(byte)-1);
            if (ConfigRWG.generateCaves) {
                reach.activate();
                try {
                    caves.generate(null,generator.worldObj,cx,cz,generator.chunkBlocks);
                } finally {
                    DungeonReach.clear();
                }
            }
        }

        @JSBody(params="value",script="return value < 0 ? undefined : value;")
        private static native JSObject materialOrUnknown(int value);

        @JSExport public JSObject sample(int x,int y,int z) {
            return materialOrUnknown(sampleMaterial(x,y,z));
        }
        private int sampleMaterial(int x,int y,int z) {
            int column = (x&15)*16 + (z&15);
            if (reach.contains(column,y)) return -1;
            if (landmarks[column]<0) {
                landmarks[column] = (byte)(manager.getVolcanoCoordinates(x,z)!=Long.MIN_VALUE
                    || manager.getLavaCaveCoordinates(x,z)!=Long.MIN_VALUE ? 1 : 0);
            }
            if (landmarks[column]!=0) return -1;
            if (blocks==null) {
                replay(cx,cz,true);
                blocks = generator.chunkBlocks.clone();
                metadata = generator.chunkMetadata.clone();
            }
            return dungeonMaterial(blocks[column*256+y]);
        }

        @JSByRef @JSExport public byte[] complete() {
            if (blocks==null) return mask(cx,cz);
            Block[] scratchBlocks = generator.chunkBlocks;
            byte[] scratchMetadata = generator.chunkMetadata;
            generator.chunkBlocks = blocks;
            generator.chunkMetadata = metadata;
            try {
                carveUnderground(cx,cz);
                return currentDungeonMask();
            } finally {
                generator.chunkBlocks = scratchBlocks;
                generator.chunkMetadata = scratchMetadata;
                blocks = null;
                metadata = null;
            }
        }
    }

    @JSExport public static float rawHeight(int x,int z){
        int cx=Math.floorDiv(x,16),cz=Math.floorDiv(z,16);long key=((long)cx<<32)^(cz&0xffffffffL);
        if(!heightCache.containsKey(key))replay(cx,cz,true);
        return heightCache.get(key)[(x&15)*16+(z&15)];
    }
    // Single-column, unblended RWG2 noise. Do not generate or replace any blocks.
    @JSExport public static float oreTerrainHeight(String worldSeed,int x,int z){
        long requested=Long.parseLong(worldSeed);
        ChunkManagerRealistic terrain=manager;
        if(terrain==null || requested!=seed){
            if(oreManager==null || requested!=oreSeed){
                if(!initialized){BaseBiomes.load();Support.init();initialized=true;}
                oreManager=new ChunkManagerRealistic(requested,true);
                oreSeed=requested;
            }
            terrain=oreManager;
        }
        // A volcano can rise above its underlying biome's noise surface.
        if(terrain.getVolcanoVicinityCoordinates(x,z)!=Long.MIN_VALUE)return 255;
        return terrain.getNoiseAt(x,z);
    }
    @JSExport public static int[] surfaces(int cx,int cz){
        underground(cx,cz);int[] result=new int[1024];
        for(int z=0;z<16;z++)for(int x=0;x<16;x++){
            int offset=(x*16+z)*256,y=63,i=(z*16+x)*4;
            while(y<255&&generator.chunkBlocks[offset+y+1]!=null&&generator.chunkBlocks[offset+y+1]!=Blocks.air)y++;
            Block b=generator.chunkBlocks[offset+y];result[i]=(b==null?Blocks.air:b).id;
            result[i+1]=generator.baseBiomesList[z*16+x].biomeID;result[i+2]=y;
            result[i+3]=0; // RWG2's native getBiomesToSpawnIn() list is empty.
        }
        return result;
    }
    @JSExport public static int[] landmarkChunk(int cx,int cz){
        return landmarkChunkParts(cx,cz,3);
    }
    // Independent POI groups; map terrain and the native structure choices are unchanged.
    @JSExport public static int[] landmarkChunkParts(int cx,int cz,int parts){
        int[] result={0,0,0,0,0,0};
        long center=(parts&1)!=0?manager.getLavaCaveCenterCoordinates(cx*16+8,cz*16+8):Long.MIN_VALUE;
        if(center!=Long.MIN_VALUE){
            int x=(int)(center>>32),z=(int)center;
            if(Math.floorDiv(x,16)==cx&&Math.floorDiv(z,16)==cz&&manager.getVolcanoVicinityCoordinates(x,z)==Long.MIN_VALUE){
                result[0]=1;result[1]=x;result[2]=z;
            }
        }
        int[] river=(parts&2)!=0?RiverLandmark.find(manager,cx*16,cz*16):null;
        if(river!=null&&Math.floorDiv(river[0],16)==cx&&Math.floorDiv(river[1],16)==cz){result[3]=RiverLandmark.kind(manager,generator,seed,river[0],river[1]);result[4]=river[0];result[5]=river[1];}
        return result;
    }
    @JSExport public static int riverCandidateMask(int cx,int cz){return manager.mapRiverCandidates(cx*16,cz*16);}
    // Diagnostic oracle: native first-stage maximum before any coarse rejection.
    @JSExport public static float riverJunctionMaximum(int cx,int cz){
        float best=-1f;
        for(int x=0;x<16;x+=2)for(int z=0;z<16;z+=2)best=Math.max(best,manager.getRiverJunctionStrength(cx*16+x,cz*16+z));
        return best;
    }
    private static int[] ids(){
        int[] result=new int[256];
        for(int k=0;k<256;k++)result[k]=generator.baseBiomesList[k].biomeID;
        return result;
    }
    private static boolean homogeneousOcean(int cx,int cz){
        int x=cx*16,z=cz*16;
        RealisticBiomeBase center=BlendCache.sample(manager,x+8,z+8);
        if(center.getClass()!=rwg2.biomes.realistic.ocean.RealisticBiomeOcean.class)return false;
        for(int dx=-72;dx<=88;dx+=8)for(int dz=-72;dz<=88;dz+=8){
            RealisticBiomeBase b=BlendCache.sample(manager,x+dx,z+dz);
            if(b.getClass()!=rwg2.biomes.realistic.ocean.RealisticBiomeOcean.class||b.baseBiome!=center.baseBiome)return false;
        }
        for(int dx=0;dx<16;dx++)for(int dz=0;dz<16;dz++)
            if(manager.getContinentValue(x+dx,z+dz)>=24f||manager.getVolcanoVicinityCoordinates(x+dx,z+dz)!=Long.MIN_VALUE)return false;
        Arrays.fill(generator.baseBiomesList,center.baseBiome);return true;
    }
    @JSExport public static boolean villageViable(int x,int z){return manager.areBiomesViable(x,z,0,Collections.emptyList());}
    // The first display pass uses the native manager's biome selection. Surface
    // blending and rivers are resolved by finalChunk during exact refinement.
    @JSExport public static int[] previewSamples(int x,int z,int width,int height,int step){
        int[] result=new int[width*height];
        for(int row=0;row<height;row++)for(int col=0;col<width;col++)
            result[row*width+col]=manager.getBiomeGenAt(x+col*step,z+row*step).biomeID;
        return result;
    }
    public static void main(String[] args) {
        optimized=false; // Oracle uses the complete terrain/surface path, including oceans.
        if(args.length>0 && args[0].equals("blocks")){
            configure("0");System.out.println("[\""+String.join("\",\"",Block.names())+"\"]");return;
        }
        if(args.length>0 && args[0].equals("catalog")){
            configure("0"); Set<Integer> ids=new TreeSet<>();
            for(int i=0;i<256;i++){RealisticBiomeBase b=RealisticBiomeBase.getBiome(i);if(b!=null){ids.add(b.baseBiome.biomeID);ids.add(b.riverBiome.biomeID);}}
            if(Support.lavaCaveMarkerBiome!=null)ids.add(Support.lavaCaveMarkerBiome.biomeID);
            System.out.println(ids);return;
        }
        boolean details=args.length>0&&args[0].equals("structures");
        System.out.print(details?"{\"chunks\":[":"["); boolean first=true;
        for(String s:new String[]{"0","-47","9007199254740993","-9223372036854775808","-863592958400900545"}){
            configure(s);
            List<int[]> points=new ArrayList<>(Arrays.asList(new int[][]{{0,0},{-1,2},{87,-143},{-192,75},{250,250},{-311,-223},{1001,-2049}}));
            // Per-continent Tainted Land in 2.0.9, Jungle Canyon in 2.0.6.
            if (seed==0 && args.length>1 && "2.0.9".equals(args[1])) points.add(new int[]{448,-904});
            rwg2.util.ContinentalNoise continents=new rwg2.util.ContinentalNoise(seed^0x6A09E667F3BCC909L);
            for(int type=0;type<2;type++){
                long center=Long.MIN_VALUE;
                for(int x=-12000;x<=12000&&center==Long.MIN_VALUE;x+=192)for(int z=-12000;z<=12000&&center==Long.MIN_VALUE;z+=192)
                    center=type==0?continents.getVolcanoCenterCoordinates(x,z):manager.getLavaCaveCenterCoordinates(x,z);
                if(center==Long.MIN_VALUE)throw new IllegalStateException("No landmark fixture");
                int cx=Math.floorDiv((int)(center>>32),16),cz=Math.floorDiv((int)center,16);
                for(int dx:new int[]{-3,0,3})for(int dz:new int[]{-3,0,3})points.add(new int[]{cx+dx,cz+dz});
            }
            if(details){
                int[] river=null;
                for(int x=-12000;x<=12000&&river==null;x+=32)for(int z=-12000;z<=12000&&river==null;z+=32)
                    if(manager.getRiverJunctionStrength(x,z)>.35f)river=RiverLandmark.find(manager,x,z);
                if(river==null)throw new IllegalStateException("No river junction fixture");
                for(int dx=-1;dx<=1;dx++)for(int dz=-1;dz<=1;dz++)points.add(new int[]{Math.floorDiv(river[0],16)+dx,Math.floorDiv(river[1],16)+dz});
            }
            for(int[] p:points){
                if(!first)System.out.print(",");first=false;
                System.out.print("{\"seed\":\""+s+"\",\"chunk\":"+Arrays.toString(p));
                if(details){
                    System.out.print(",\"surfaces\":"+Arrays.toString(surfaces(p[0],p[1])));
                    System.out.print(",\"maskHash\":"+Arrays.hashCode(mask(p[0],p[1])));
                    System.out.print(",\"heightBits\":"+Float.floatToIntBits(rawHeight(p[0]*16+8,p[1]*16+8)));
                    System.out.print(",\"landmarks\":"+Arrays.toString(landmarkChunk(p[0],p[1])));
                }else System.out.print(",\"ids\":"+Arrays.toString(finalChunk(p[0],p[1])));
                System.out.print("}");
            }
        }
        System.out.print("]");
        if(details){
            System.out.print(",\"spawn\":[");first=true;
            for(String s:new String[]{"0","-47","9007199254740993","-9223372036854775808","-863592958400900545"}){
                configure(s);java.util.Random random=new java.util.Random(Long.parseLong(s));
                Map<Long,int[]> cached=new LinkedHashMap<Long,int[]>(64,.75f,true){protected boolean removeEldestEntry(Map.Entry<Long,int[]> e){return size()>64;}};
                int x=0,z=0,moves=0;boolean viable=false;
                // WorldServer/SpawnSearch BOP walk. Native RWG2 findBiomePosition returns null.
                while(moves<1000){
                    int cx=Math.floorDiv(x,16),cz=Math.floorDiv(z,16);long key=((long)cx<<32)^(cz&0xffffffffL);
                    if(!cached.containsKey(key))cached.put(key,surfaces(cx,cz));
                    int id=cached.get(key)[((z&15)*16+(x&15))*4];
                    if(id==Blocks.sand.id||id==Blocks.stone.id){viable=true;break;}
                    x+=random.nextInt(64)-random.nextInt(64);z+=random.nextInt(64)-random.nextInt(64);moves++;
                }
                if(!first)System.out.print(",");first=false;
                System.out.print("{\"seed\":\""+s+"\",\"x\":"+x+",\"z\":"+z+",\"attempts\":"+moves+",\"viable\":"+viable+"}");
            }
            System.out.print("]}");
        }
        System.out.println();
    }
}
