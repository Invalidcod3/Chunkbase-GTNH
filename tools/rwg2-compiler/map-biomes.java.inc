        // The preceding blend weights/selection order come verbatim from the
        // SHA-pinned native getNewNoise method. No terrain height is needed for
        // final biome IDs outside the explicitly excluded surface writers.
        for (i = offsetX; i < 16; i += stride) {
            for (j = offsetZ; j < 16; j += stride) {
                int worldX = x + i, worldZ = y + j;
                if (cmr.getVolcanoVicinityCoordinates(worldX, worldZ) != Long.MIN_VALUE) return false;
                RealisticBiomeBase selected = b;
                if (randBiome) {
                    bCount = 0f;
                    bRand = 0.5f + perlin.noise2((float) (x + i) / 15f, (float) (y + j) / 15f);
                    bRand = bRand < 0f ? 0f : bRand > 0.99999f ? 0.99999f : bRand;
                    l = (i + 4) * 25 + (j + 4);
                    for (int activeBiomeIndex = 0; activeBiomeIndex < activeBiomeCount; activeBiomeIndex++) {
                        k = activeBiomeIds[activeBiomeIndex];
                        if (smallRender[l][k] > 0f && bCount <= 1f) {
                            bCount += smallRender[l][k];
                            if (bCount > bRand) {
                                selected = RealisticBiomeBase.getBiome(k);
                                bCount = 2f;
                            }
                        }
                    }
                }
                boolean dune = !amidst.web.MapBiomeSafety.canSkipSurface(selected);
                if (dune && (mapHasLegacyVolcano || !amidst.web.MapBiomeSafety.canSampleDunes(selected))) return false;
                BiomeGenBase base = selected.baseBiome;
                // Mountain-chain replacement unconditionally restores its
                // backing biome, overriding the preceding river assignment.
                if (!(selected instanceof RealisticBiomeMountainChain)) {
                    float continent = cmr.getContinentValue(worldX, worldZ);
                    if (continent >= 24f) {
                        float river = -cmr.getRiverStrength(worldX, worldZ, riverSample);
                        if (river > 0.05f && river + perlin.noise2(worldX / 10f, worldZ / 10f) * 0.15f > 0.8f)
                            base = selected.riverBiome;
                    }
                }
                if (dune) base = mapDuneColumn(cmr, x, y, i, j, activeBiomeCount, selected, base);
                if (Support.lavaCaveMarkerBiome != null) {
                    long cave = cmr.getLavaCaveCoordinates(worldX, worldZ);
                    if (cave != Long.MIN_VALUE && LavaCaveLandmark.isMarkerBiome(perlin,
                            ContinentalNoise.unpackVolcanoX(cave), ContinentalNoise.unpackVolcanoY(cave)))
                        base = Support.lavaCaveMarkerBiome;
                }
                result[j * 16 + i] = base.biomeID;
            }
        }
        return true;
    }
