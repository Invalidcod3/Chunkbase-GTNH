function dungeonSpans(radius, height) {
    const key = radius * 256 + height;
    if (dungeonSpanTables.has(key)) return dungeonSpanTables.get(key);
    const side = 2 * radius + 1;
    const spans = new Float64Array(side * side).fill(-1);
    for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
            // The center may be anywhere in its block. Use the smallest possible
            // horizontal distance to the target block center and round both radii up.
            const gx = Math.max(0, Math.abs(dx) - 0.5), gz = Math.max(0, Math.abs(dz) - 0.5);
            const remaining = 1 - (gx * gx + gz * gz) / (radius * radius);
            if (remaining >= 0) spans[(dx + radius) * side + dz + radius] = height * Math.sqrt(remaining);
        }
    }
    dungeonSpanTables.set(key, spans);
    return spans;
}

function recordDungeonReach(x, y, z, horizontalRadius, verticalRadius) {
    const {originX, originZ, bits} = dungeonReach;
    const radius = Math.ceil(horizontalRadius), side = 2 * radius + 1;
    const bx = Math.floor(x) - originX, bz = Math.floor(z) - originZ;
    if (bx + radius < 0 || bx - radius >= 16 || bz + radius < 0 || bz - radius >= 16) return;
    const spans = dungeonSpans(radius, Math.ceil(verticalRadius));
    for (let px = Math.max(0, bx - radius); px <= Math.min(15, bx + radius); px++) {
        for (let pz = Math.max(0, bz - radius); pz <= Math.min(15, bz + radius); pz++) {
            const span = spans[(px - bx + radius) * side + pz - bz + radius];
            if (span < 0) continue;
            // The native walker tests a block center, writes one level higher,
            // and can replace the filler immediately below that write.
            const low = Math.max(0, Math.ceil(y - span - 0.500001));
            const high = Math.min(255, Math.floor(y + span + 0.500001));
            if (low > high) continue;
            const offset = (px * 16 + pz) * 8;
            for (let word = low >> 5; word <= high >> 5; word++) {
                const lower = word === (low >> 5) ? -1 << (low & 31) : -1;
                const upper = word === (high >> 5) ? 0xffffffff >>> (31 - (high & 31)) : -1;
                bits[offset + word] |= lower & upper;
            }
        }
    }
}

