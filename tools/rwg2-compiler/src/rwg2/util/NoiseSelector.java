package rwg2.util;
/** Fixed Perlin is the reviewed GTNH 2.9.0 default; never accesses saved data. */
public class NoiseSelector { public static NoiseGenerator createNoiseGenerator(long seed){return new PerlinNoise(seed);} }
