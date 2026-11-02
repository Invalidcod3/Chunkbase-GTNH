package amidst.web;

import java.util.Arrays;

/** Seed-local reuse of exact native 17x17 convolutions, as in Alpha's FastKernel.
 * Entries contain only nonzero ids. Full coordinate tags reject window aliases.
 */
public final class BlendWeights {
    private static final int SIZE=8192;
    private static final int[] xs=new int[SIZE], zs=new int[SIZE];
    private static final Entry[] entries=new Entry[SIZE];
    private static final class Entry {
        final int[] ids;
        final float[] weights;
        Entry(int[] ids,float[] weights){this.ids=ids;this.weights=weights;}
    }
    public static void clear(){Arrays.fill(entries,null);}
    public static boolean contains(int x,int z){
        int i=((x>>3)&127)|(((z>>3)&63)<<7);
        return entries[i]!=null&&xs[i]==x&&zs[i]==z;
    }
    public static void put(int x,int z,int[] ids,float[] values){
        int i=((x>>3)&127)|(((z>>3)&63)<<7);
        entries[i]=new Entry(ids,values);xs[i]=x;zs[i]=z;
    }
    public static void fill(int x,int z,int gx,int gz,int[] samples,float[] field,
            float[] target,int[] active,int count){
        int wx=x+gx*8,wz=z+gz*8,index=((wx>>3)&127)|(((wz>>3)&63)<<7);
        Entry entry=entries[index];
        if(entry==null||xs[index]!=wx||zs[index]!=wz){
            float[] dense=new float[256];
            // X then Z, with Java float rounding after EVERY addition.
            for(int dx=-8;dx<=8;dx++)for(int dz=-8;dz<=8;dz++)
                dense[samples[(gx+dx+9)*21+gz+dz+9]]+=field[dx+8+(dz+8)*17];
            int n=0;
            for(int i=0;i<count;i++)if(dense[active[i]]>0f)n++;
            int[] ids=new int[n];float[] values=new float[n];n=0;
            for(int i=0;i<count;i++){int id=active[i];if(dense[id]>0f){ids[n]=id;values[n++]=dense[id];}}
            entry=new Entry(ids,values);entries[index]=entry;xs[index]=wx;zs[index]=wz;
        }
        for(int i=0;i<count;i++)target[active[i]]=0f;
        for(int i=0;i<entry.ids.length;i++)target[entry.ids[i]]=entry.weights[i];
    }
}
