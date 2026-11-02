package amidst.web;

import java.util.*;
import rwg2.biomes.realistic.RealisticBiomeBase;
import rwg2.biomes.realistic.ocean.RealisticBiomeIslandVolcano;
import rwg2.world.ChunkManagerRealistic;
import rwg2.world.ChunkGeneratorRealistic;

/** Bounded optional GPU convolution jobs. Native CPU still owns all selection,
 * terrain, rivers and seed state. A new seed discards any unaccepted packet.
 */
public final class GpuBlendBatch {
    private static final class Job {
        int x,z;
        int[] ids,samples;
    }
    private static final List<Job> pending=new ArrayList<>();
    private static int values;
    private static float[] field;
    public static void clear(){pending.clear();values=0;field=null;}
    public static int[] prepare(ChunkManagerRealistic manager,ChunkGeneratorRealistic generator,
            int x,int z,int width,int height,int step){
        clear();
        if(width<1||height<1||(long)width*height>256||step<8||step>32||step%8!=0)return new int[0];
        field=generator.parabolicField;
        int stride=16;while(step%stride!=0)stride/=2;
        MapBlendPlan plan=MapBlendPlan.get(stride,Math.floorMod(x,stride),Math.floorMod(z,stride));
        Set<Long> chunks=new HashSet<>(),points=new HashSet<>();
        int[] data=new int[441],active=new int[256];boolean[] flags=new boolean[256];float[] center=new float[256];
        for(int row=0;row<height;row++)for(int col=0;col<width;col++){
            int cx=Math.floorDiv(x+col*step,16),cz=Math.floorDiv(z+row*step,16);
            if(!chunks.add(((long)cx<<32)^(cz&0xffffffffL))||OceanCache.uniform(manager,cx,cz)!=null)continue;
            Arrays.fill(flags,false);int count=0;
            for(int dx=-8;dx<13;dx++)for(int dz=-8;dz<13;dz++){
                int wx=cx*16+dx*8-8,wz=cz*16+dz*8-8;
                RealisticBiomeBase b=BlendCache.sample(manager,wx,wz);
                if(b instanceof RealisticBiomeIslandVolcano){RealisticBiomeBase underlying=manager.getVolcanoUnderlyingBiome(wx,wz);if(underlying!=null)b=underlying;}
                data[(dx+8)*21+dz+8]=b.biomeID;flags[b.biomeID]=true;
            }
            for(int id=0;id<256;id++)if(flags[id])active[count++]=id;
            BlendWeights.fill(cx*16,cz*16,1,1,data,generator.parabolicField,center,active,count);
            boolean dominant=false;
            for(int i=0;i<count;i++)if(center[active[i]]>.95f&&MapBiomeSafety.canSkipSurface(RealisticBiomeBase.getBiome(active[i])))dominant=true;
            if(dominant)continue;
            for(int gx=-1;gx<4;gx++)for(int gz=-1;gz<4;gz++){
                if(!plan.huge[(gx*2+2)*9+gz*2+2])continue;
                int wx=cx*16+gx*8,wz=cz*16+gz*8;
                if(BlendWeights.contains(wx,wz)||!points.add(((long)wx<<32)^(wz&0xffffffffL)))continue;
                Job job=new Job();job.x=wx;job.z=wz;job.samples=new int[289];Arrays.fill(flags,false);int n=0;
                for(int dx=-8;dx<=8;dx++)for(int dz=-8;dz<=8;dz++){
                    int id=data[(gx+dx+9)*21+gz+dz+9];job.samples[n++]=id;flags[id]=true;
                }
                n=0;for(boolean flag:flags)if(flag)n++;
                job.ids=new int[n];n=0;for(int id=0;id<256;id++)if(flags[id])job.ids[n++]=id;
                pending.add(job);values+=job.ids.length;
            }
        }
        if(pending.isEmpty())return new int[0];
        // Header, exact field bits in native X/Z accumulation order, then jobs.
        int[] packet=new int[291+pending.size()*292+values];int at=0;
        packet[at++]=pending.size();packet[at++]=values;
        for(int dx=-8;dx<=8;dx++)for(int dz=-8;dz<=8;dz++)packet[at++]=Float.floatToRawIntBits(generator.parabolicField[dx+8+(dz+8)*17]);
        for(Job job:pending){
            packet[at++]=job.x;packet[at++]=job.z;packet[at++]=job.ids.length;
            for(int id:job.ids)packet[at++]=id;
            for(int id:job.samples)packet[at++]=id;
        }
        return packet;
    }
    public static int[] reference(){
        int[] bits=new int[values];int at=0;
        for(Job job:pending){
            float[] dense=new float[256];
            for(int i=0;i<289;i++)dense[job.samples[i]]+=field[i/17+(i%17)*17];
            for(int id:job.ids)bits[at++]=Float.floatToRawIntBits(dense[id]);
        }
        return bits;
    }
    public static boolean accept(int[] bits){
        if(bits.length!=values||pending.isEmpty()){clear();return false;}
        for(int value:bits){float f=Float.intBitsToFloat(value);if(!(f>0f&&f<1.01f)){clear();return false;}}
        int at=0;
        for(Job job:pending){
            float[] weights=new float[job.ids.length];
            for(int i=0;i<weights.length;i++)weights[i]=Float.intBitsToFloat(bits[at++]);
            BlendWeights.put(job.x,job.z,job.ids,weights);
        }
        clear();return true;
    }
}
