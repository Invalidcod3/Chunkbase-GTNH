package net.minecraft.block;
import net.minecraft.block.material.Material;
public class Block {
    private static final java.util.Map<String,Block> registry=new java.util.LinkedHashMap<>();
    public final int id;
    public final String name;
    public Block(String name) { this.name = name; this.id=registry.size();registry.put(name,this); }
    public static Block named(String name){Block b=registry.get(name);return b==null?new Block(name):b;}
    public static String[] names(){return registry.keySet().toArray(new String[0]);}
    public Material getMaterial() { return name.contains("water") ? Material.water : name.contains("lava") ? Material.lava : name.equals("minecraft:air") ? Material.air : name.equals("minecraft:snow_layer") ? Material.snowLayer : Material.rock; }
}
