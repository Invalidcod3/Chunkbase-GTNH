package amidst.web;

import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

/** Conservative coverage of the native cave walker's reachable blocks. */
public final class DungeonReach {
    private static final Map<Long,double[]> spans = new HashMap<>();
    private static DungeonReach active;
    private final int originX, originZ;
    private final int[] bits = new int[256 * 8];

    DungeonReach(int cx, int cz) {
        originX = cx * 16;
        originZ = cz * 16;
    }

    void activate() { active = this; }
    static void clear() { active = null; }

    boolean contains(int column, int y) {
        return (bits[column * 8 + (y >> 5)] & (1 << (y & 31))) != 0;
    }

    public static boolean recordIfActive(double x, double y, double z, double horizontal, double vertical) {
        if (active == null) return false;
        active.record(x,y,z,horizontal,vertical);
        return true;
    }

    private static double[] spanTable(int radius, int height) {
        long key = ((long)radius << 32) | (height & 0xffffffffL);
        double[] table = spans.get(key);
        if (table != null) return table;
        int side = 2 * radius + 1;
        table = new double[side * side];
        Arrays.fill(table,-1);
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                // The cave centre can lie anywhere within the origin block.
                double gx = Math.max(0,Math.abs(dx)-0.5), gz = Math.max(0,Math.abs(dz)-0.5);
                double remaining = 1 - (gx*gx + gz*gz)/(radius*radius);
                if (remaining >= 0) table[(dx+radius)*side + dz+radius] = height*Math.sqrt(remaining);
            }
        }
        spans.put(key,table);
        return table;
    }

    private void record(double x, double y, double z, double horizontal, double vertical) {
        int radius = (int)Math.ceil(horizontal), side = 2*radius+1;
        int bx = (int)Math.floor(x)-originX, bz = (int)Math.floor(z)-originZ;
        if (bx+radius<0 || bx-radius>=16 || bz+radius<0 || bz-radius>=16) return;
        double[] table = spanTable(radius,(int)Math.ceil(vertical));
        for (int px = Math.max(0,bx-radius); px <= Math.min(15,bx+radius); px++) {
            for (int pz = Math.max(0,bz-radius); pz <= Math.min(15,bz+radius); pz++) {
                double span = table[(px-bx+radius)*side + pz-bz+radius];
                if (span < 0) continue;
                // The native walker tests a block centre, can write one level
                // higher, and can replace the filler directly below that write.
                int low = Math.max(0,(int)Math.ceil(y-span-0.500001));
                int high = Math.min(255,(int)Math.floor(y+span+0.500001));
                if (low > high) continue;
                int offset = (px*16+pz)*8;
                for (int word = low >> 5; word <= high >> 5; word++) {
                    int lower = word == (low>>5) ? -1 << (low&31) : -1;
                    int upper = word == (high>>5) ? -1 >>> (31-(high&31)) : -1;
                    bits[offset+word] |= lower & upper;
                }
            }
        }
    }
}
