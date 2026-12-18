import java.nio.file.*;
import java.util.*;
import java.util.jar.*;
import org.objectweb.asm.*;
import org.objectweb.asm.commons.*;
import org.objectweb.asm.tree.*;
import static org.objectweb.asm.Opcodes.*;

/** Adapt the pinned cave slice before TeaVM compiles it. */
public final class CaveAdapter {
    private static final String CAVES = "net/minecraft/world/gen/MapGenCaves";
    private static final String NODE_DESCRIPTOR = "(JII[Lnet/minecraft/block/Block;DDDFFFIID)V";

    private static boolean constant(AbstractInsnNode instruction, double value) {
        return instruction instanceof LdcInsnNode && Double.valueOf(value).equals(((LdcInsnNode) instruction).cst);
    }

    private static boolean load(AbstractInsnNode instruction, int slot) {
        return instruction.getOpcode() == DLOAD && ((VarInsnNode) instruction).var == slot;
    }

    // Each bound tests coordinate against center +/- 16 +/- radius * 2.
    private static boolean bound(List<AbstractInsnNode> code, int start, int coordinate, boolean lower) {
        return load(code.get(start), coordinate) && code.get(start + 1).getOpcode() == DLOAD
                && constant(code.get(start + 2), 16) && code.get(start + 3).getOpcode() == (lower ? DSUB : DADD)
                && code.get(start + 4).getOpcode() == DLOAD && constant(code.get(start + 5), 2)
                && code.get(start + 6).getOpcode() == DMUL && code.get(start + 7).getOpcode() == (lower ? DSUB : DADD)
                && code.get(start + 8).getOpcode() == (lower ? DCMPL : DCMPG)
                && code.get(start + 9).getOpcode() == (lower ? IFLT : IFGT);
    }

    private static void addReachObserver(ClassNode caves) {
        MethodNode node = null;
        for (MethodNode method : caves.methods) {
            if (method.name.equals("func_151541_a") && method.desc.equals(NODE_DESCRIPTOR)) node = method;
        }
        if (node == null) throw new IllegalStateException("Pinned cave walker method missing");

        List<AbstractInsnNode> code = new ArrayList<>();
        for (AbstractInsnNode instruction : node.instructions) if (instruction.getOpcode() >= 0) code.add(instruction);
        // JVM argument slots for x/y/z and the vertical scale in NODE_DESCRIPTOR.
        final int x = 6, y = 8, z = 10, verticalScale = 17;
        int anchor = -1;
        int radius = -1;
        LabelNode nextStep = null;
        for (int i = 0; i + 39 < code.size(); i++) {
            if (!bound(code, i, x, true) || !bound(code, i + 10, z, true)
                    || !bound(code, i + 20, x, false) || !bound(code, i + 30, z, false)) continue;
            int horizontal = ((VarInsnNode) code.get(i + 4)).var;
            LabelNode skip = ((JumpInsnNode) code.get(i + 9)).label;
            if (!load(code.get(i + 21), ((VarInsnNode) code.get(i + 1)).var)
                    || !load(code.get(i + 31), ((VarInsnNode) code.get(i + 11)).var)) continue;
            boolean shared = true;
            for (int offset = 10; offset < 40; offset += 10) {
                shared &= load(code.get(i + offset + 4), horizontal)
                        && ((JumpInsnNode) code.get(i + offset + 9)).label == skip;
            }
            if (!shared) continue;
            if (anchor >= 0) throw new IllegalStateException("Multiple cave walker bounds branches");
            anchor = i;
            radius = horizontal;
            nextStep = skip;
        }
        if (anchor < 0) throw new IllegalStateException("Pinned cave walker bounds branch missing");
        int height = -1;
        for (int i = 0; i + 3 < anchor; i++) {
            if (load(code.get(i), radius) && load(code.get(i + 1), verticalScale)
                    && code.get(i + 2).getOpcode() == DMUL && code.get(i + 3).getOpcode() == DSTORE) {
                if (height >= 0) throw new IllegalStateException("Multiple cave walker vertical radii");
                height = ((VarInsnNode) code.get(i + 3)).var;
            }
        }
        if (height < 0) throw new IllegalStateException("Pinned cave walker vertical radius missing");

        // In reach-only mode, record each walker step and continue at the same
        // loop edge as a rejected chunk. Recursive branches still consume their RNG.
        InsnList hook = new InsnList();
        for (int slot : new int[]{x, y, z, radius, height}) hook.add(new VarInsnNode(DLOAD, slot));
        hook.add(new MethodInsnNode(INVOKESTATIC, "amidst/web/DungeonReach", "recordIfActive", "(DDDDD)Z", false));
        hook.add(new JumpInsnNode(IFNE, nextStep));
        node.instructions.insertBefore(code.get(anchor), hook);
    }

    private static Remapper rwg2Mappings(String directory) throws Exception {
        Map<String,String> names=new HashMap<>();
        for(String file:new String[]{"fields.csv","methods.csv"})
            for(String line:Files.readAllLines(Paths.get(directory,file))){String[] p=line.split(",",3);if(p.length>1)names.put(p[0],p[1]);}
        return new Remapper(){
            public String mapMethodName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String mapFieldName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String map(String type){
                if(type.equals("net/minecraft/util/MathHelper"))return "amidst/web/CaveMath";
                if(type.startsWith("net/minecraft/block/")&&!type.startsWith("net/minecraft/block/material/"))return "net/minecraft/block/Block";
                return type;
            }
        };
    }

    public static void main(String[] args) throws Exception {
        // Alpha already has its own block types, math helpers and SRG names.
        Remapper mapper = args[2].equals("--reach-only") ? null : rwg2Mappings(args[2]);
        boolean observed = false;
        try(JarFile input=new JarFile(args[0]);JarOutputStream output=new JarOutputStream(Files.newOutputStream(Paths.get(args[1])))){
            for(JarEntry entry:Collections.list(input.entries()))if(entry.getName().endsWith(".class")){
                if (mapper == null && !entry.getName().equals(CAVES + ".class")) {
                    output.putNextEntry(new JarEntry(entry.getName()));
                    try (var bytes = input.getInputStream(entry)) { bytes.transferTo(output); }
                    output.closeEntry();
                    continue;
                }
                ClassReader reader=new ClassReader(input.getInputStream(entry));
                ClassWriter writer=new ClassWriter(ClassWriter.COMPUTE_MAXS);
                ClassVisitor target = mapper == null ? writer : new ClassRemapper(writer,mapper);
                if (reader.getClassName().equals(CAVES)) {
                    ClassNode cave=new ClassNode();
                    reader.accept(cave,0);
                    addReachObserver(cave);
                    observed = true;
                    cave.accept(target);
                } else reader.accept(target,0);
                String name = mapper == null ? entry.getName() : mapper.map(reader.getClassName()) + ".class";
                output.putNextEntry(new JarEntry(name));output.write(writer.toByteArray());output.closeEntry();
            }
            if (!observed) throw new IllegalStateException("Pinned cave walker class missing");
        }
    }
}
