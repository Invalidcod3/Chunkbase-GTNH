import java.nio.file.*;
import java.util.*;
import java.util.jar.*;
import org.objectweb.asm.*;
import org.objectweb.asm.commons.*;

/** Map only game names/types in the pinned, previously captured cave slice. */
public final class CaveAdapter {
    public static void main(String[] args) throws Exception {
        Map<String,String> names=new HashMap<>();
        for(String file:new String[]{"fields.csv","methods.csv"})
            for(String line:Files.readAllLines(Paths.get(args[2],file))){String[] p=line.split(",",3);if(p.length>1)names.put(p[0],p[1]);}
        Remapper mapper=new Remapper(){
            public String mapMethodName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String mapFieldName(String owner,String name,String desc){return names.getOrDefault(name,name);}
            public String map(String type){
                if(type.equals("net/minecraft/util/MathHelper"))return "amidst/web/CaveMath";
                if(type.startsWith("net/minecraft/block/")&&!type.startsWith("net/minecraft/block/material/"))return "net/minecraft/block/Block";
                return type;
            }
        };
        try(JarFile input=new JarFile(args[0]);JarOutputStream output=new JarOutputStream(Files.newOutputStream(Paths.get(args[1])))){
            for(JarEntry entry:Collections.list(input.entries()))if(entry.getName().endsWith(".class")){
                ClassReader reader=new ClassReader(input.getInputStream(entry));ClassWriter writer=new ClassWriter(0);
                reader.accept(new ClassRemapper(writer,mapper),0);
                output.putNextEntry(new JarEntry(mapper.map(reader.getClassName())+".class"));output.write(writer.toByteArray());output.closeEntry();
            }
        }
    }
}
