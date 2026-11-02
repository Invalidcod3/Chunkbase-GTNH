package amidst.web;

/** Dependencies of the native interpolation stencil, without changing float order. */
public final class MapBlendPlan {
    public final boolean[] huge = new boolean[81], small = new boolean[625];
    private static final MapBlendPlan[][] PLANS = new MapBlendPlan[17][];
    static {
        for (int stride=1;stride<=16;stride*=2) {
            PLANS[stride]=new MapBlendPlan[stride*stride];
            for(int x=0;x<stride;x++)for(int z=0;z<stride;z++)
                PLANS[stride][x*stride+z]=new MapBlendPlan(stride,x,z);
        }
    }
    public static MapBlendPlan get(int stride,int x,int z){return PLANS[stride][x*stride+z];}
    private MapBlendPlan(int stride,int ox,int oz) {
        huge(4,4); // Native >95% dominant-biome decision always uses the centre.
        for(int x=ox;x<16;x+=stride)for(int z=oz;z<16;z+=stride)small(x+4,z+4);
    }
    private void huge(int x,int z) {
        int i=x*9+z;if(huge[i])return;huge[i]=true;
        if((x&1)!=0){huge(x-1,z-1);huge(x+1,z-1);huge(x-1,z+1);huge(x+1,z+1);}
    }
    private void small(int x,int z) {
        int i=x*25+z;if(small[i])return;small[i]=true;
        if(x%4==0&&z%4==0){
            int a=x/4,b=z/4;
            if((a&1)==(b&1))huge(a+1,b+1);
            else{huge(a,b+1);huge(a+1,b);huge(a+1,b+2);huge(a+2,b+1);}
        }else if((x&1)==0&&(z&1)==0){
            if(x%4==2&&z%4==2){small(x-2,z-2);small(x+2,z-2);small(x-2,z+2);small(x+2,z+2);}
            else{small(x-2,z);small(x,z-2);small(x,z+2);small(x+2,z);}
        }else if((x&1)!=0&&(z&1)!=0){
            small(x-1,z-1);small(x+1,z-1);small(x-1,z+1);small(x+1,z+1);
        }else{small(x-1,z);small(x,z-1);small(x,z+1);small(x+1,z);}
    }
}
