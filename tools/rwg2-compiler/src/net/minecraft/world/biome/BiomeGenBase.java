package net.minecraft.world.biome;
import net.minecraft.block.Block;
import net.minecraft.init.Blocks;
public class BiomeGenBase {
    private static final BiomeGenBase[] registry = new BiomeGenBase[65536];
    public final int biomeID;
    public final String biomeName;
    public final float temperature;
    public Block topBlock, fillerBlock;
    public static final BiomeGenBase ocean=new BiomeGenBase(0,"Ocean"), plains=new BiomeGenBase(1,"Plains"),
        desert=new BiomeGenBase(2,"Desert"), forest=new BiomeGenBase(4,"Forest"), taiga=new BiomeGenBase(5,"Taiga"),
        swampland=new BiomeGenBase(6,"Swampland"), river=new BiomeGenBase(7,"River"),
        icePlains=new BiomeGenBase(12,"Ice Plains"), mushroomIsland=new BiomeGenBase(14,"MushroomIsland"),
        mushroomIslandShore=new BiomeGenBase(15,"MushroomIslandShore"), beach=new BiomeGenBase(16,"Beach"),
        deepOcean=new BiomeGenBase(24,"Deep Ocean"),
        sunflower=new BiomeGenBase(129,"Sunflower Plains"), spikes=new BiomeGenBase(140,"Ice Plains Spikes"),
        eerie=new BiomeGenBase(190,"Eerie"), eldritch=new BiomeGenBase(191,"Eldritch Lands"),
        magical=new BiomeGenBase(192,"Magical Forest"), tainted=new BiomeGenBase(193,"Tainted Land");
    public BiomeGenBase(int id,String name){biomeID=id;biomeName=name;temperature=amidst.web.BiomeTemperatures.get(id);registry[id]=this;topBlock=amidst.web.BiomeSurfaces.top(id);fillerBlock=amidst.web.BiomeSurfaces.filler(id);}
    public static BiomeGenBase getBiome(int id){return registry[id];}
    public static BiomeGenBase[] getBiomeGenArray(){return registry;}
}
