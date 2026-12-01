import java.nio.file.*;
import java.util.*;
import java.util.jar.*;
import org.objectweb.asm.*;
import org.objectweb.asm.commons.*;
import org.objectweb.asm.tree.*;

/** Independent JVM check: run the installed 2.0.6 method bytecode in the same
 * bounded registry adapter. Only SRG member names and Minecraft block field
 * descriptor types are mapped. No arithmetic or selection opcodes are changed.
 */
public class NativeOracle {
    public static void main(String[] args) throws Exception {
        Path classes=Path.of(args[0]), mappings=Path.of(args[2]), output=Path.of(args[3]);
        Map<String,String> names=new HashMap<>();
        for(String csv:new String[]{"fields.csv","methods.csv"})
            for(String line:Files.readAllLines(mappings.resolve(csv))){String[] cells=line.split(",",3);if(cells.length>1)names.put(cells[0],cells[1]);}
        Remapper mapper=new Remapper(){
            public String mapMethodName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String mapFieldName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String map(String type){
                if(type.equals("java/util/Random"))return "amidst/web/JavaRandom";
                if(type.startsWith("net/minecraft/block/")&&!type.startsWith("net/minecraft/block/material/")&&!type.equals("net/minecraft/block/BlockFalling"))return "net/minecraft/block/Block";
                return type;
            }
        };
        int count=0;
        try(JarFile jar=new JarFile(args[1]);var paths=Files.walk(classes)){
            for(Path p:(Iterable<Path>)paths.filter(f->f.toString().endsWith(".class"))::iterator){
                String name=classes.relativize(p).toString().replace('\\','/');
                if(!name.startsWith("rwg2/")||name.startsWith("rwg2/config/")||name.startsWith("rwg2/biomes/base/")||name.startsWith("rwg2/support/Support")||name.equals("rwg2/util/NoiseSelector.class"))continue;
                JarEntry entry=jar.getJarEntry(name);if(entry==null)continue;
                ClassNode target=new ClassNode(),nativeNode=new ClassNode();
                new ClassReader(Files.readAllBytes(p)).accept(target,0);
                new ClassReader(jar.getInputStream(entry)).accept(new ClassRemapper(nativeNode,mapper),0);
                for(int i=0;i<target.methods.size();i++){
                    MethodNode method=target.methods.get(i);
                    if(method.name.startsWith("<")||method.name.equals("replaceBlocksForBiome")||method.name.equals("init"))continue;
                    for(MethodNode original:nativeNode.methods)if(original.name.equals(method.name)&&original.desc.equals(method.desc)){
                        original.access=method.access;
                        target.methods.set(i,original);count++;break;
                    }
                }
                // javac numbers the river carver lambda differently after unrelated population methods are sliced out.
                for(MethodNode original:nativeNode.methods)if(original.name.startsWith("lambda$hasOpenJunctionWater$")
                        &&target.methods.stream().noneMatch(m->m.name.equals(original.name)&&m.desc.equals(original.desc)))
                    target.methods.add(original);
                ClassWriter writer=new ClassWriter(ClassWriter.COMPUTE_MAXS);target.accept(writer);
                Path out=output.resolve(name);Files.createDirectories(out.getParent());Files.write(out,writer.toByteArray());
            }
        }
        System.out.println("Native methods installed for independent comparison: "+count);
    }
}
