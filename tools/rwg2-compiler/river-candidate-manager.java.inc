
    // Bound every one of the native 8x8 search samples after its separable warp.
    // This is a broad phase only: retained chunks use the unchanged peak search.
    public int mapRiverCandidates(int chunkX,int chunkZ){
        float minX=Float.POSITIVE_INFINITY,minZ=Float.POSITIVE_INFINITY;
        float maxX=Float.NEGATIVE_INFINITY,maxZ=Float.NEGATIVE_INFINITY;
        for(int d=0;d<16;d+=2){
            float shiftX=perlin.noise1((chunkZ+d)/240f)*220f;
            float shiftZ=perlin.noise1((chunkX+d)/240f)*220f;
            minX=Math.min(minX,chunkX+shiftX);maxX=Math.max(maxX,chunkX+14+shiftX);
            minZ=Math.min(minZ,chunkZ+shiftZ);maxZ=Math.max(maxZ,chunkZ+14+shiftZ);
        }
        return cell.mapRiverCandidates(minX/1250D,minZ/1250D,maxX/1250D,maxZ/1250D);
    }
