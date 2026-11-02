package amidst.web;

import rwg2.biomes.realistic.RealisticBiomeBase;
import rwg2.biomes.realistic.ocean.RealisticBiomeIslandVolcano;
import rwg2.biomes.realistic.savanna.RealisticBiomeDuneValleyForest;
import rwg2.biomes.realistic.savanna.RealisticBiomeSavannaDunes;
import rwg2.support.RealisticBiomeSupport;
import rwg2.surface.SurfaceBase;
import rwg2.surface.SurfaceDuneValley;

/** Audited against the SHA-pinned 2.0.6 sources: only volcanoes, mountain
 * chains and SurfaceDuneValley can overwrite base biome IDs during replacement.
 * Mountain chains restore baseBiome directly; dunes require exact column replay.
 * The compiler refuses other source archives before this optimization is used.
 */
public final class MapBiomeSafety {
    public static boolean canSampleDunes(RealisticBiomeBase biome){
        if(biome instanceof RealisticBiomeDuneValleyForest||biome instanceof RealisticBiomeSavannaDunes)return true;
        if(!(biome instanceof RealisticBiomeSupport))return false;
        SurfaceBase[] surfaces=((RealisticBiomeSupport)biome).surfaces;
        if(surfaces.length==0||!(surfaces[0] instanceof SurfaceDuneValley))return false;
        for(int i=1;i<surfaces.length;i++)if(!(surfaces[i] instanceof rwg2.surface.river.SurfaceRiverOasis))return false;
        return true;
    }
    public static boolean canSkipSurface(RealisticBiomeBase biome) {
        if (biome == null || biome instanceof RealisticBiomeIslandVolcano
                || biome instanceof RealisticBiomeDuneValleyForest
                || biome instanceof RealisticBiomeSavannaDunes) return false;
        if (biome instanceof RealisticBiomeSupport) {
            for (SurfaceBase surface : ((RealisticBiomeSupport) biome).surfaces)
                if (surface instanceof SurfaceDuneValley) return false;
        }
        return true;
    }
}
