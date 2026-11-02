    // The native method visits all 441 entries for each terrain column. Retain
    // only mountain entries, in the exact original sample order, once per chunk.
    private float nearbyMountainChainInfluence(int localX, int localZ) {
        float maximum = 0f;
        float radiusSquared = MOUNTAIN_CHAIN_INFLUENCE_RADIUS * MOUNTAIN_CHAIN_INFLUENCE_RADIUS;
        for (int i = 0; i < mapMountainCount; i++) {
            float distanceX = mapMountainXs[i] - localX;
            float distanceZ = mapMountainZs[i] - localZ;
            float distanceSquared = distanceX * distanceX + distanceZ * distanceZ;
            if (distanceSquared >= radiusSquared) continue;
            maximum = Math.max(maximum, 1f - (float) Math.sqrt(distanceSquared) / MOUNTAIN_CHAIN_INFLUENCE_RADIUS);
        }
        return maximum;
    }
