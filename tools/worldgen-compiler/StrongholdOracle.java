import java.nio.file.*;
import java.util.*;
import java.lang.reflect.Method;
import java.security.MessageDigest;
import org.objectweb.asm.*;
import org.objectweb.asm.commons.*;
import org.objectweb.asm.tree.*;

/** Runs original Forge 1.7.10 selector bytecode, without generating/loading a world.
 * Inputs: compiled MCP MapGenStronghold.class, output JSON, optional random seed count.
 * Requires ASM 9 (asm, asm-tree, asm-commons) on the classpath.
 */
public class StrongholdOracle {
    public static class World {
        final long seed;
        final Manager manager = new Manager();
        World(long seed) { this.seed = seed; }
        public long getSeed() { return seed; }
        public Manager getWorldChunkManager() { return manager; }
    }
    public static class Manager {
        int calls;
        public Position findBiomePosition(int x, int z, int radius, List<?> biomes, Random random) {
            if (radius != 112) throw new AssertionError("Unexpected search radius");
            calls++;
            // Verified in the captured, transformed RWG ChunkManagerRealistic bytecode.
            return null;
        }
    }
    public static class Biome {
        public float rootHeight;
        public static Biome[] getBiomeGenArray() { return new Biome[0]; }
    }
    public static class BiomeManager {
        public static final ArrayList<Biome> strongHoldBiomesBlackList = new ArrayList<>();
        public static final ArrayList<Biome> strongHoldBiomes = new ArrayList<>();
    }
    public static class Position {
        public final int chunkPosX, chunkPosY, chunkPosZ;
        Position(int x, int y, int z) { chunkPosX=x; chunkPosY=y; chunkPosZ=z; }
    }
    public static class Pair {
        public final int chunkXPos, chunkZPos;
        public Pair(int x, int z) { chunkXPos=x; chunkZPos=z; }
        public Position func_151349_a(int y) { return new Position(chunkXPos*16+8, y, chunkZPos*16+8); }
    }
    static class Loader extends ClassLoader {
        Class<?> define(byte[] bytes) { return defineClass(null, bytes, 0, bytes.length); }
    }
    public static class TargetStairs {
        public Position func_151553_a() { return new Position(4,50,4); }
    }
    public static class TargetPortal {
        public Position func_151553_a() { return new Position(90,30,-30); }
    }
    static void verifyTargetDispatch(Path directory) throws Exception {
        ClassNode node=new ClassNode();
        new ClassReader(Files.readAllBytes(directory.resolve("StructureStrongholdPieces$Stairs2.class"))).accept(node,0);
        String original=node.name;
        node.methods.removeIf(m -> !m.name.equals("func_151553_a"));
        node.fields.removeIf(f -> !f.name.equals("strongholdPortalRoom"));
        MethodNode ctor=new MethodNode(Opcodes.ACC_PUBLIC,"<init>","()V",null,null);
        ctor.instructions.add(new VarInsnNode(Opcodes.ALOAD,0));
        ctor.instructions.add(new MethodInsnNode(Opcodes.INVOKESPECIAL,node.superName,"<init>","()V",false));
        ctor.instructions.add(new InsnNode(Opcodes.RETURN));node.methods.add(ctor);
        Map<String,String> aliases=Map.of(original,"StrongholdTargetUnderTest",
            node.superName,"StrongholdOracle$TargetStairs",
            "net/minecraft/world/gen/structure/StructureStrongholdPieces$PortalRoom","StrongholdOracle$TargetPortal",
            "net/minecraft/world/ChunkPosition","StrongholdOracle$Position");
        ClassWriter writer=new ClassWriter(ClassWriter.COMPUTE_MAXS);
        node.accept(new ClassRemapper(writer,new SimpleRemapper(aliases)));
        Class<?> type=new Loader().define(writer.toByteArray());Object target=type.getConstructor().newInstance();
        Method location=type.getMethod("func_151553_a");
        Position stairs=(Position)location.invoke(target);
        type.getField("strongholdPortalRoom").set(target,new TargetPortal());
        Position portal=(Position)location.invoke(target);
        if(stairs.chunkPosX!=4||stairs.chunkPosZ!=4||portal.chunkPosX!=90||portal.chunkPosZ!=-30)
            throw new AssertionError("Native target dispatch mismatch");
        System.out.println("Original Stairs2 location method: no portal reference -> stairs; portal reference -> portal centre");
    }
    public static void main(String[] args) throws Exception {
        byte[] originalBytes=Files.readAllBytes(Path.of(args[0]));
        verifyTargetDispatch(Path.of(args[0]).getParent());
        ClassNode node=new ClassNode();new ClassReader(originalBytes).accept(node,0);
        String original=node.name;
        node.superName="java/lang/Object";
        node.methods.removeIf(m -> !(m.name.equals("<init>") && m.desc.equals("()V"))
                && !m.name.equals("canSpawnStructureAtCoords") && !m.name.equals("getCoordList"));
        node.fields.add(new FieldNode(Opcodes.ACC_PUBLIC,"worldObj","Lnet/minecraft/world/World;",null,null));
        Map<String,String> names=new HashMap<>();
        names.put(original,"StrongholdSelectorUnderTest");
        names.put("net/minecraft/world/gen/structure/MapGenStructure","java/lang/Object");
        names.put("net/minecraft/world/World","StrongholdOracle$World");
        names.put("net/minecraft/world/biome/WorldChunkManager","StrongholdOracle$Manager");
        names.put("net/minecraft/world/biome/BiomeGenBase","StrongholdOracle$Biome");
        names.put("net/minecraftforge/common/BiomeManager","StrongholdOracle$BiomeManager");
        names.put("net/minecraft/world/ChunkCoordIntPair","StrongholdOracle$Pair");
        names.put("net/minecraft/world/ChunkPosition","StrongholdOracle$Position");
        ClassWriter writer=new ClassWriter(ClassWriter.COMPUTE_MAXS);
        node.accept(new ClassRemapper(writer,new SimpleRemapper(names)));
        Class<?> generator=new Loader().define(writer.toByteArray());
        Method select=generator.getDeclaredMethod("canSpawnStructureAtCoords",int.class,int.class);
        Method list=generator.getDeclaredMethod("getCoordList");
        select.setAccessible(true);list.setAccessible(true);
        List<Long> seeds=new ArrayList<>(List.of(0L,1L,-1L,Long.MIN_VALUE,Long.MAX_VALUE,5942749603128060499L,9007199254740993L));
        Random seedRandom=new Random(20261013L);
        int count=args.length>2?Integer.parseInt(args[2]):256;
        for(int i=0;i<count;i++)seeds.add(seedRandom.nextLong());
        StringJoiner cases=new StringJoiner(",");
        for(long seed:seeds) {
            World world=new World(seed);Object instance=generator.getConstructor().newInstance();
            generator.getField("worldObj").set(instance,world);
            select.invoke(instance,0,0);
            StringJoiner points=new StringJoiner(",");
            for(Object value:(List<?>)list.invoke(instance)) {
                Position p=(Position)value;
                points.add("["+p.chunkPosX+","+p.chunkPosZ+"]");
                if(!(boolean)select.invoke(instance,p.chunkPosX>>4,p.chunkPosZ>>4))throw new AssertionError("Start rejected");
            }
            if(world.manager.calls!=3)throw new AssertionError("Selector cache/search count");
            cases.add("{\"seed\":\""+seed+"\",\"centres\":["+points+"]}");
        }
        String hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(originalBytes));
        Files.writeString(Path.of(args[1]),"{\"referenceClassSha256\":\""+hash+"\",\"scope\":\"Forge 1.7.10 source-compiled native selector with RWG null biome search; no world or structure generation\",\"cases\":["+cases+"]}\n");
        System.out.println("Native stronghold selector: "+seeds.size()+" seeds, "+seeds.size()*3+" candidate centres");
    }
}
