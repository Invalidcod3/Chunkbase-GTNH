
    // Only audited, deterministic DuneValley(+RiverOasis) surfaces reach here.
    // Native river/chamber carving remains exact at every requested column.
    // Legacy tropical map volcanoes and current volcano vicinity fall back.
    private BiomeGenBase mapDuneColumn(ChunkManagerRealistic cmr,int x,int z,int lx,int lz,
            int activeCount,RealisticBiomeBase selected,BiomeGenBase base){
        mapColumnNoise(cmr,x,z,lx,lz,activeCount);
        int column=(lx*16+lz)*256,height=(int)testHeight[lx*16+lz];
        for(int y=0;y<256;y++){
            chunkBlocks[column+y]=y<=height?Blocks.stone:y<63?Blocks.water:Blocks.air;
            chunkMetadata[column+y]=0;
        }
        carveMapColumn(Math.floorDiv(x,16),Math.floorDiv(z,16),lx,lz);
        baseBiomesList[lz*16+lx]=base;
        selected.rReplace(chunkBlocks,chunkMetadata,x+lx,z+lz,lz,lx,-1,worldObj,rand,
                perlin,cell,testHeight,-riverStrength[lx*16+lz],baseBiomesList);
        return baseBiomesList[lz*16+lx];
    }
