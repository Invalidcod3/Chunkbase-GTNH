package net.minecraft.block.material;
public class Material {
    public static final Material water=new Material(), lava=new Material(), air=new Material(), rock=new Material(), snowLayer=new Material();
    public boolean isLiquid(){ return this==water || this==lava; }
    public boolean isSolid(){ return this==rock; }
}
