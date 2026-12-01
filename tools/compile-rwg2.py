"""Build the pinned RWG2 terrain slice with the existing offline TeaVM toolchain.

The input source archive is kept outside Git. Native noise/selection/terrain/surface
method bodies are retained; the adapter replaces Minecraft registration and excludes
population, world I/O and Forge events. JVM fixtures run before float lowering.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.test-work/rwg2-compiler'
SRC = WORK / 'src/main/java'
ADAPTER = ROOT / 'tools/rwg2-compiler'


def run(args, **kw):
    return subprocess.run([str(a) for a in args], check=True, **kw)


def clean(text):
    # Preserve quoted tokens while removing comments, so brace scanning is unambiguous.
    return re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|//[^\n]*|/\*[\s\S]*?\*/',
                  lambda m: m[0] if m[0][0] in '\"\'' else ' ', text)


def methods(text, keep=None, drop=()):
    pattern = r'^    (?:public|private|protected)\s+(?:[\w<>\[\],.? ]+\s+)?(\w+)\([^;{]*\)\s*(?:throws [\w,. ]+)?\s*\{'
    for m in reversed(list(re.finditer(pattern, text, re.M))):
        name = m[1]
        if name not in drop and (keep is None or name in keep):
            continue
        end = m.end()
        depth = 1
        while depth:
            depth += (text[end] == '{') - (text[end] == '}')
            end += 1
        text = text[:m.start()] + text[end:]
    return text


def imports(text):
    text = text.replace('@Override', '')
    body = re.sub(r'^import .*?;\s*', '', text, flags=re.M)
    def retain(m):
        name = m[1].split('.')[-1]
        return m[0] if name != '*' and re.search(r'\b'+name+r'\b', body) else ''
    return re.sub(r'^import ([\w.]+);\s*', retain, text, flags=re.M)


def write(name, text):
    p = SRC / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, 'utf-8')


def block_body(text, marker):
    start = text.index('{', text.index(marker)) + 1
    end, depth = start, 1
    while depth:
        depth += (text[end] == '{') - (text[end] == '}')
        end += 1
    return text[start:end-1]


def map_column_methods(text):
    # Preserve the pinned native arithmetic and carving bodies. Dune surfaces
    # read only their own column and do not consume randomness; no interpolation
    # across cave openings or approximate height is introduced here.
    terrain = block_body(text, 'RealisticBiomeBase biomes[], int stride)')
    column = block_body(terrain, 'for (j = 0; j < 16; j += stride)')
    column, count = re.subn(r'\s*if \(l == 312\) \{[^{}]*}', '', column)
    assert count == 2  # Only map-generator bookkeeping, not height/biome maths.
    carve = block_body(block_body(text, 'public void carveMountainChainRivers('),
                       'for (int localX = 0; localX < 16; localX++)')
    carve = carve.replace('continue;', 'return;')
    carve = carve.replace('carver.carve(', 'setRiverCaveBlock(blocks, metadata, ')
    return text[:text.rfind('}')] + '''
    private void mapColumnNoise(ChunkManagerRealistic cmr, int x, int y, int i, int j, int activeBiomeCount) {
        int k, l; float continent, river, ocean, bCount=0f, bRand=0f;
        boolean randBiome=false;
        RealisticBiomeBase[] biomes=biomesForGeneration;
''' + column + '''
    }
    private void carveMapColumn(int chunkX, int chunkZ, int localX, int localZ) {
        Block[] blocks=chunkBlocks; byte[] metadata=chunkMetadata;
''' + carve + '\n    }\n' + (ADAPTER/'map-dune-column.java.inc').read_text('utf-8') + '\n}\n'


def biome_sampler(text):
    # Keep the pinned generator's arithmetic and order, but evaluate only the
    # interpolation dependencies of requested columns (plus its centre test).
    # NativeOracle continues to exercise getNewNoise + full block replay.
    start = text.index('        int i, j, k, l, m, n, p;', text.index('RealisticBiomeBase biomes[], int stride)'))
    end = text.index('        float continent, river, ocean;', start)
    prefix = text[start:end]
    prefix = re.sub(r'        if \(b != null\) \{[\s\S]*?\n        }',
                    '        if (b != null) randBiome = false;', prefix)
    prefix = prefix.replace('        int i, j, k, l, m, n, p;',
        '        amidst.web.MapBlendPlan plan = amidst.web.MapBlendPlan.get(stride, offsetX, offsetZ);\n        int i, j, k, l, m, n, p;')
    weight = '                float[] weights = hugeRender[(i * 2 + 2) * 9 + (j * 2 + 2)];'
    assert prefix.count(weight) == 1
    prefix = prefix.replace(weight, '                if (!plan.huge[(i * 2 + 2) * 9 + (j * 2 + 2)]) continue;\n'+weight)
    # Guard destination writes; dependency planning retains every source they read.
    prefix, mixes = re.subn(r'(mix4\(mix4Src, (hugeRender|smallRender)\[(.*?)\], activeBiomeIds, activeBiomeCount\);)',
        lambda m: 'if (plan.'+('huge' if m[2]=='hugeRender' else 'small')+'['+m[3]+']) '+m[1], prefix)
    assert mixes == 6
    prefix, copies = re.subn(r'(copyActiveBiomes\(\s*hugeRender\[.*?\],\s*smallRender\[(.*?)\],\s*activeBiomeIds,\s*activeBiomeCount\);)',
        lambda m: 'if (plan.small['+m[2]+']) '+m[1], prefix, flags=re.S)
    assert copies == 1
    # Alpha's centre-first rule and global convolution cache. Other weight
    # nodes are independent; their original X/Z float accumulation is retained.
    weights_start = prefix.index('        for (i = -1; i < 4; i++)')
    centre_start = prefix.index('        RealisticBiomeBase b = null;', weights_start)
    interpolation_start = prefix.index('        for (i = 0; i < 4; i++)', centre_start)
    random_start = prefix.index('        boolean randBiome = true;', interpolation_start)
    centre = prefix[centre_start:interpolation_start]
    prefix = prefix[:weights_start] + '''
        amidst.web.BlendWeights.fill(x, y, 1, 1, biomeData, parabolicField,
                hugeRender[40], activeBiomeIds, activeBiomeCount);
''' + centre + '''
        if (b == null || !amidst.web.MapBiomeSafety.canSkipSurface(b)) {
            for (i = -1; i < 4; i++) for (j = -1; j < 4; j++) {
                int node = (i * 2 + 2) * 9 + j * 2 + 2;
                if (node == 40 || !plan.huge[node]) continue;
                amidst.web.BlendWeights.fill(x, y, i, j, biomeData, parabolicField,
                        hugeRender[node], activeBiomeIds, activeBiomeCount);
            }
''' + prefix[interpolation_start:random_start] + '\n        }\n' + prefix[random_start:]
    assert 'biomes[' not in prefix
    suffix = (ADAPTER/'map-biomes.java.inc').read_text('utf-8')
    return text[:text.rfind('}')] + '''
    public boolean mapBiomeIds(ChunkManagerRealistic cmr, int x, int y,
            int[] result, int stride, int offsetX, int offsetZ) {
''' + prefix + suffix + '\n}\n'


def package_profile(profile, ids, blocks, output):
    biomes=[]
    keys={}
    for b in profile['biomes']:
        if b['id'] not in ids:
            continue
        slug=re.sub('[^a-z0-9]+', '_', b['name'].lower()).strip('_')
        # Separate namespaces keep Alpha's palette and compatibility IDs intact.
        key=f'rwg2:{slug}_{b["id"]}'
        keys[str(b['id'])]=key
        biomes.append({'key':key, 'zh':b['name'], 'en':b['name'], 'color':b['color'],
                       'legacy':[{'environment':'gtnh-2.9.0-rwg2-2.0.6','dimension':'overworld','id':b['id']}]})
    assert len(keys)==len(ids)
    villages=json.loads((ROOT/'dist/data/village-profile.json').read_text('utf-8'))
    villages['biomeNamesById']={str(b['id']):b['name'] for b in profile['biomes']}
    structures=json.loads((ADAPTER/'structures-profile.json').read_text('utf-8'))
    if profile['version']=='2.0.9':
        structures['junctionVersion']=209
    surface=json.loads((ADAPTER/'surface-profile.json').read_text('utf-8'))
    spawn={'schemaVersion':2,'provider':structures['spawnProvider'],'blocks':blocks,
           'spawnBiomes':structures['spawnBiomes'],'generateCaves':structures['generateCaves'],
           'caveClass':'net.minecraft.world.gen.MapGenCaves'}
    (output/'profile.json').write_text(json.dumps({'keys':keys,'villages':villages,'surface':surface,'structures':structures,'spawn':spawn},ensure_ascii=False,indent=2)+'\n','utf-8')
    descriptor={'id':'rwg2-smooth-2.0.6','apiVersion':1,'browserExecutable':True,'entry':'./rwg2/provider.js',
        'parallelInputs':{'factory':'./rwg2/factory.js','engine':'./rwg2/selection.js','profile':'./rwg2/profile.json'},
        'environmentId':profile['sourceSha256'], 'overworldGenerators':['rwg2-smooth'],
        'dimensions':[{'key':'overworld','capabilities':['biomes','structures','spawn'],'biomePreview':'progressive',
            'structureKinds':['WORLD_SPAWN','STRONGHOLD','MINESHAFT','VILLAGE','OCEAN_MONUMENT',
                'RWG2_NETHER_PORTAL','RWG2_TWILIGHT_PORTAL','LOOTGAMES_DUNGEON_NORMAL','RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME',
                'TINKERS_SLIME_ISLAND','AE2_METEORITE','ROGUELIKE_DUNGEON','THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR','VANILLA_SPAWNER_DUNGEON'],
            'note':'RWG2 Smooth · GTNH 2.9.0 默认地形。出生点按种子估算；结构标记为候选位置。',
            'noteEn':'RWG2 Smooth · GTNH 2.9.0 default terrain. Seed-estimated spawn and candidate structure locations.'}],
        'biomes':biomes}
    if profile['version']=='2.0.9':
        descriptor.update(id='rwg2-smooth-2.0.9', entry='./rwg2-209/provider.js', overworldGenerators=['rwg2-smooth-291'])
        descriptor['parallelInputs']={k:v.replace('./rwg2/','./rwg2-209/') for k,v in descriptor['parallelInputs'].items()}
        entry=descriptor['dimensions'][0]
        entry.update(note='RWG2 Smooth · GTNH 2.9.1 默认地形。出生点按种子估算；结构标记为候选位置。',
                     noteEn='RWG2 Smooth · GTNH 2.9.1 default terrain. Seed-estimated spawn and candidate structure locations.')
        entry['structureKinds'].append('RWG2_UNLIT_TWILIGHT_PORTAL')
        entry['biomeKeys']=[b['key'] for b in descriptor.pop('biomes')]
    registry_path=ROOT/'dist/packs/registry.json'
    registry=json.loads(registry_path.read_text('utf-8'))
    registry['packs']=[p for p in registry['packs'] if p['id']!=descriptor['id']]+[descriptor]
    registry_path.write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n','utf-8')


def prepare(archive, profile):
    SRC.mkdir(parents=True, exist_ok=True)
    source = {}
    with zipfile.ZipFile(archive) as z:
        for name in z.namelist():
            if name.endswith('.java'):
                source[name] = clean(z.read(name).decode('utf-8'))
    modern = profile['version'] == '2.0.9'
    if modern:
        for cls in ['BiomeIdConfig','ClimateBandConfig','ContinentalConfig','LandmarkDecorationsConfig','MigrationConfig','SettingsConfig']:
            name = 'rwg2/config/'+cls+'.java'
            fields = re.findall(r'@Config.Default(?:Boolean|Float|Int)\(([^)]+)\)(?:(?!public static).)*?public static (boolean|float|int) (\w+);', source[name], re.S)
            if not fields or len(fields) != len(re.findall(r'public static (?:boolean|float|int) \w+;', source[name])):
                raise ValueError('Unrecognized RWG2 settings in '+name)
            write(name, 'package rwg2.config; public class '+cls+' {\n'+''.join(
                'public static '+kind+' '+field+'='+value+';\n' for value,kind,field in fields)+'}')
    selected = {}
    util = {'NoiseGenerator', 'PerlinNoise', 'OpenSimplexNoise', 'CellNoise', 'ContinentalNoise',
            'PoissonPointNoise', 'IslandPointNoise', 'ContinentLandmarkNoise', 'CanyonColor', 'CliffCalculator', 'SnowheightCalculator', 'TerrainMath'}
    if modern: util.add('ClimateBands')
    for name, text in source.items():
        stem = Path(name).stem
        if (name.startswith(('rwg2/terrain/', 'rwg2/surface/', 'rwg2/biomes/realistic/', 'rwg2/support/edit/'))
                or name in ['rwg2/support/Support.java', 'rwg2/support/SupportBOP.java', 'rwg2/support/SupportTC.java',
                            'rwg2/support/RealisticBiomeSupport.java', 'rwg2/map/MapVolcano.java', 'rwg2/map/LavaCaveLandmark.java',
                            'rwg2/world/ChunkManagerRealistic.java', 'rwg2/world/ChunkGeneratorRealistic.java', 'rwg2/api/RWGBiomes.java', ('rwg2/support/RiverJunctionLandmark.java' if modern else 'rwg2/support/LandmarkDecorations.java')]
                or name.startswith('rwg2/util/') and stem in util):
            text = methods(text, drop={'rDecorate', 'decorate'})
            if stem == 'LandmarkDecorations':
                text = text.replace('extends WorldGenerator', '')
                text = methods(text, keep={'findJunctionCenter','hasMountainChainNearby','mix'})
                text = re.sub(r'\bprivate final [^;]+;', '', text)
                text = text.replace('private static int[] findJunctionCenter','public static int[] findJunctionCenter')
                marker = '        int bestX = chunkX + 8;'
                assert text.count(marker) == 1
                text = text.replace(marker, '        if ((manager.mapRiverCandidates(chunkX, chunkZ) & 2) == 0) return null;\n'+marker)
            if stem == 'RiverJunctionLandmark':
                marker = '        int bestX = chunkX + 8;'
                assert text.count(marker) == 1
                text = text.replace(marker, '        if ((manager.mapRiverCandidates(chunkX, chunkZ) & 2) == 0) return null;\n'+marker)
            if stem == 'CellNoise':
                # Reuse native distance arithmetic for a conservative bound on
                # the first/second/third nearest sites over a warped rectangle.
                body = block_body(text, 'public float junction(')
                start = body.index('        int xInt')
                end = body.index('        double difference = third - first;')
                text = text[:text.rfind('}')] + (ADAPTER/'river-candidate-cell.java.inc').read_text('utf-8').replace('/* NATIVE_DISTANCES */', body[start:end]) + '\n}'
            if stem == 'RealisticBiomeHighRainforest':
                text = methods(text, keep={stem, 'rNoise', 'rReplace'})
            if stem == 'RealisticBiomeBOPOcean':
                text = methods(text, keep={stem})
            if stem == 'RealisticBiomeFungiCanyonIsland':
                text = methods(text, keep={stem, 'rNoise', 'rReplace', 'paintShallowPools'})
            if stem == 'RealisticBiomeOcean':
                text = methods(text, drop={'rDecorateAfterIce'})
            if stem == 'ContinentalNoise':
                # The native one-point memo is repeatedly evicted by neighbour
                # queries. Cache the complete immutable-between-queries result,
                # not a coarser/interpolated continent value. Per seed/instance.
                text = text.replace('    private final long seed;', '''    private LandformSample mapLast;
    private final LandformSample[] mapLattice = new LandformSample[8192];
    private final LandformSample[] mapColumns = new LandformSample[4096];
    private final long seed;''')
                old = '''        LandformSample result = landformSamples.get();
        if (result.valid && result.x == x && result.y == y) return result;'''
                assert text.count(old) == 1
                text = text.replace(old, '''        if (mapLast != null && mapLast.valid && mapLast.x == x && mapLast.y == y) return mapLast;
        boolean lattice = ((x | y) & 7) == 0;
        LandformSample[] cache = lattice ? mapLattice : mapColumns;
        int index = lattice ? ((x >> 3) & 127) | (((y >> 3) & 63) << 7)
                : (x & 63) | ((y & 63) << 6);
        LandformSample result = cache[index];
        if (result != null && result.valid && result.x == x && result.y == y) return mapLast = result;
        if (result == null) cache[index] = result = new LandformSample();
        mapLast = result;''')
            if stem == 'ChunkManagerRealistic':
                text = methods(text, drop={'getRainfall', 'getTemperatureAtHeight', 'getBiomesForGeneration',
                    'loadBlockGeneratorData', 'cleanupCache', 'getBiomesToSpawnIn', 'findBiomePosition'})
                text = text.replace('extends WorldChunkManager', '')
                text = re.sub(r'^\s*(?:private BiomeCache biomeCache;|this.biomeCache = new BiomeCache\(this\);)', '', text, flags=re.M)
                # The biome-cache entry is not used by detached replay.
                text = re.sub(r'biomeCache\.getBiomeGenAt\(par1, par2\)', 'getBiomeDataAt(par1, par2).baseBiome', text)
                text = text[:text.rfind('}')] + (ADAPTER/'river-candidate-manager.java.inc').read_text('utf-8') + '\n}'
            if stem == 'ChunkGeneratorRealistic':
                text = methods(text, keep={'ChunkGeneratorRealistic', 'getNewNoise', 'mix4', 'generateTerrain',
                    'carveMountainChainRivers', 'carveRiverColumn', 'setRiverCaveBlock', 'replaceBlocksForBiome',
                    'markLavaCaveOpeningBiome', 'nearbyMountainChainInfluence', 'smoothstep', 'clearActiveBiomes', 'copyActiveBiomes'})
                text = text.replace(' implements IChunkProvider', '')
                text = re.sub(r'^import static .*?;\s*', '', text, flags=re.M)
                text = re.sub(r'^    private final (?:MapGen\w+|WorldGen\w+|DecoClay|EtFuturumCaveVines|LandmarkDecorations) [^;]+;', '', text, flags=re.M)
                start = text.index('        caves = mapFeatures')
                end = text.index('        CanyonColor.init(l);', start)
                text = text[:start] + '''        worldObj = new World(l); cmr = manager; this.continental = continental;
        rand = new Random(l); mapRand = new Random(l); worldSeed = l;
        perlin = NoiseSelector.createNoiseGenerator(l); cell = new CellNoise(l, (short)0); cell.setUseDistance(true);
''' + text[end:]
                start = text.index('        ChunkProviderEvent.ReplaceBiomeBlocks event =')
                end = text.index('        int i, j, depth;', start)
                text = text[:start] + text[end:]
                # Expose only adapter access; preserve arithmetic and assignment order.
                text = text.replace('private final ', 'public final ').replace('private void markLavaCaveOpeningBiome', 'public void markLavaCaveOpeningBiome').replace('private void carveMountainChainRivers', 'public void carveMountainChainRivers')
                original = 'cmr.getBiomeDataAt(sampleX, sampleZ)'
                assert text.count(original) == 1
                text = text.replace(original, 'amidst.web.BlendCache.sample(cmr, sampleX, sampleZ)')
                text = biome_sampler(text)
                # Full terrain replay uses the same independent convolution
                # points. Keep all terrain weights, even for a dominant biome.
                convolution = '''                clearActiveBiomes(weights, activeBiomeIds, activeBiomeCount);
                for (k = -parabolicSize; k <= parabolicSize; k++) {
                    for (l = -parabolicSize; l <= parabolicSize; l++) {
                        weights[biomeData[(i + k + sampleSize + 1) * sampleArraySize
                                + (j + l + sampleSize + 1)]] += parabolicField[k + parabolicSize
                                        + (l + parabolicSize) * parabolicArraySize];
                    }
                }'''
                assert text.count(convolution) == 1
                text = text.replace(convolution, '''                amidst.web.BlendWeights.fill(x, y, i, j, biomeData, parabolicField,
                        weights, activeBiomeIds, activeBiomeCount);''')
                # Full replay is still required near volcanoes/dunes. Its native
                # mountain influence scans the same biome lattice 256 times.
                # Index eligible entries once, preserving traversal/float order.
                text = text.replace('    public final int[] activeBiomeIds;',
                    '    private final int[] mapMountainXs = new int[441], mapMountainZs = new int[441];\n    private int mapMountainCount;\n    public final int[] activeBiomeIds;')
                text = text.replace('        int activeBiomeCount = 0;',
                    '        mapMountainCount = 0;\n        boolean mapHasLegacyVolcano = false;\n        int activeBiomeCount = 0;')
                text = text.replace('                activeBiomeFlags[biomeID] = true;',
                    '''                activeBiomeFlags[biomeID] = true;
                if (sampledBiome instanceof rwg2.biomes.realistic.ocean.RealisticBiomeIslandTropical) mapHasLegacyVolcano = true;
                if (sampledBiome instanceof RealisticBiomeMountainChain) {
                    mapMountainXs[mapMountainCount] = sampleX - x;
                    mapMountainZs[mapMountainCount++] = sampleZ - y;
                }''')
                text = methods(text, drop={'nearbyMountainChainInfluence'})
                text = text[:text.rfind('}')] + (ADAPTER/'mountain-influence.java.inc').read_text('utf-8') + '\n}'
                text = map_column_methods(text)
                if modern:
                    text = text.replace('boolean hasOpenJunctionWater(', 'public boolean hasOpenJunctionWater(')
                    text = text[:text.rfind('}')] + '''
    public void carveMountainChainRivers(int cx, int cz, Block[] blocks, byte[] metadata) {
        carveMountainChainRivers(cx,cz,(x,z,y)->setRiverCaveBlock(blocks,metadata,x,z,y));
    }
}'''
            if stem == 'Support':
                for flag, mod in [('BIOMES_O_PLENTY','BiomesOPlenty'),('THAUMCRAFT','Thaumcraft'),
                                  ('EXTRABIOMES_XL','ExtrabiomesXL'),('CHROMATICRAFT','ChromatiCraft')]:
                    text = text.replace('Mods.'+flag, 'Loader.isModLoaded("'+mod+'")')
                if modern: text = text.replace('package rwg2.support;', 'package rwg2.support;\nimport cpw.mods.fml.common.Loader;')
                for mod, cls in [('ExtrabiomesXL', 'SupportEBXL'), ('ChromatiCraft', 'SupportCC')]:
                    text = re.sub(r'if \(loadModBiomes && Loader.isModLoaded\("'+mod+r'"\)\)\s*\{\s*'+cls+r'\.init\(\);\s*}', '', text)
            if stem == 'LavaCaveLandmark':
                text = methods(text, drop={'decorateSurface'})
            text = imports(text).replace('java.util.Random', 'amidst.web.JavaRandom')
            selected[name] = re.sub(r'\bRandom\b', 'JavaRandom', text)
    for name, text in selected.items():
        write(name, text)
    all_text = '\n'.join(selected.values())
    block_names = sorted(set(re.findall(r'\bBlocks\.(\w+)', all_text))|{'grass','dirt','stone','sand','air','water','flowing_water','lava','flowing_lava','bedrock','snow_layer'})
    write('net/minecraft/init/Blocks.java', 'package net.minecraft.init; import net.minecraft.block.Block; public class Blocks {\n'+
          '\n'.join(f'public static final Block {n}=Block.named("minecraft:{n}");' for n in block_names)+'\n}')
    bop_blocks = sorted(set(re.findall(r'BOPCBlocks\.(\w+)', all_text)))
    write('biomesoplenty/api/content/BOPCBlocks.java', 'package biomesoplenty.api.content; import net.minecraft.block.Block; public class BOPCBlocks {\n'+
          '\n'.join(f'public static final Block {n}=Block.named("BiomesOPlenty:{n}");' for n in bop_blocks)+'\n}')
    bop_names = sorted(set(re.findall(r'BOPCBiomes\.(\w+)', all_text)))
    byname = {re.sub('[^a-z]', '', b['name'].lower()): b for b in profile['biomes']}
    bops = []
    for name in bop_names:
        biome = byname[name.lower()]
        bops.append(f'public static final BiomeGenBase {name}=new BiomeGenBase({biome["id"]},'+json.dumps(biome['name'])+');')
    write('biomesoplenty/api/content/BOPCBiomes.java', 'package biomesoplenty.api.content; import net.minecraft.world.biome.BiomeGenBase; public class BOPCBiomes {\n'+'\n'.join(bops)+'\n}')
    # Base biome fields are used for identity, top/filler blocks, and names only.
    entries = re.findall(r'RWGBiomes\.(\w+) = new \w+\(ConfigRWG.biomeIDs\[(\d+)\], (?:\d+, )?"([^"]+)"\)', source['rwg2/biomes/base/BaseBiomes.java'])
    if modern:
        base = source['rwg2/biomes/base/BaseBiomes.java']
        id_source = (SRC/'rwg2/config/BiomeIdConfig.java').read_text('utf-8')
        ids = {key:int(value)-300 for key,value in re.findall(r'int (\w+)=(\d+);',id_source)}
        entries = [(field,ids[key],label) for field,key,label in re.findall(
            r'RWGBiomes\.(\w+) = new \w+\(BiomeIdConfig\.(\w+), (?:\d+, )?"([^"]+)"\)',base)]
    assert len(entries) == 30
    write('rwg2/biomes/base/BaseBiomes.java', 'package rwg2.biomes.base; import rwg2.api.RWGBiomes; import net.minecraft.world.biome.BiomeGenBase; public class BaseBiomes {public static void load(){'+
          ''.join(f'RWGBiomes.{name}=new BiomeGenBase({300+int(i)},'+json.dumps(label)+');' for name,i,label in entries)+'}}')
    config = source['rwg2/config/ConfigRWG.java']
    config = ('package rwg2.config; public class ConfigRWG extends SettingsConfig {}' if modern else config[:config.index('    public static void init(')]+'}')
    config = re.sub(r'^.*Configuration config;.*$', '', config, flags=re.M)
    write('rwg2/config/ConfigRWG.java', imports(config))
    for p in (ADAPTER/'src').rglob('*.java'):
        adapter = ADAPTER/'RiverLandmark209.java.inc' if modern and p.name=='RiverLandmark.java' else p
        write(p.relative_to(ADAPTER/'src'), adapter.read_text('utf-8'))
    write('amidst/web/BiomeTemperatures.java', 'package amidst.web; public class BiomeTemperatures { public static float get(int id){ switch(id){'+
          ''.join(f'case {b["id"]}: return {b["temperature"]}f;' for b in profile['biomes'])+'default: throw new IllegalArgumentException("Unknown biome "+id);}}}')
    write('amidst/web/FloatPrecision.java', (ROOT/'tools/worldgen-compiler/src/FloatPrecision.java').read_text('utf-8'))
    write('amidst/web/JavaRandom.java', (ROOT/'tools/worldgen-compiler/JavaRandom.java').read_text('utf-8'))
    surfaces=json.loads((ADAPTER/'biome-surfaces.json').read_text('utf-8'))
    methods_text=[]
    for field in ['top','filler']:
        methods_text.append('public static Block '+field+'(int id){switch(id){'+''.join(
            'case '+id+':return Block.named('+json.dumps(b[field])+');' for id,b in surfaces.items())+'default:throw new IllegalArgumentException("Missing biome surface "+id);}}')
    write('amidst/web/BiomeSurfaces.java','package amidst.web;import net.minecraft.block.Block;public class BiomeSurfaces{'+''.join(methods_text)+'}')
    write('net/minecraft/world/chunk/IChunkProvider.java','package net.minecraft.world.chunk;public interface IChunkProvider {}')
    write('com/llamalad7/mixinextras/injector/wrapoperation/Operation.java','package com.llamalad7.mixinextras.injector.wrapoperation;public interface Operation {}')


def main():
    global WORK, SRC
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--version', choices=['2.0.6','2.0.9'], default='2.0.6')
    parser.add_argument('--sources', required=True)
    parser.add_argument('--prepare-only', action='store_true')
    parser.add_argument('--native-jar')
    parser.add_argument('--mappings', help='MCP stable 12 CSV directory for the optional independent JAR oracle')
    parser.add_argument('--cave-input', default=str(ROOT/'private-packs/runtime-session/terrain-input.jar'))
    args = parser.parse_args()
    profile = json.loads((ADAPTER/'profile.json').read_text('utf-8'))
    modern = args.version == '2.0.9'
    pack_dir = 'rwg2-209' if modern else 'rwg2'
    if modern:
        profile.update(json.loads((ADAPTER/'version-2.0.9.json').read_text('utf-8')))
        WORK = ROOT/'.test-work/rwg2-compiler-209'
        SRC = WORK/'src/main/java'
    reference = ROOT/'tests/fixtures'/f'{pack_dir}-reference.json'
    structures_reference = ROOT/'tests/fixtures'/f'{pack_dir}-structures-reference.json'
    archive = Path(args.sources)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != profile['sourceSha256']:
        raise ValueError('RWG2 source archive differs from the reviewed input')
    prepare(archive, profile)
    cache = ROOT/'.test-work/noise-compiler'
    if not args.mappings:raise ValueError('MCP mappings are required for the pinned cave adapter')
    cave_pins=json.loads((ROOT/'tools/generation-adapters.json').read_text('utf-8'))['caves']
    with zipfile.ZipFile(args.cave_input) as cave_input:
        for name,digest in cave_pins.items():
            if hashlib.sha256(cave_input.read(name+'.class')).hexdigest()!=digest:raise ValueError('Changed cave bytecode '+name)
    cave_cp=os.pathsep.join(str(cache/f'repository/org/ow2/asm/{n}/9.8/{n}-9.8.jar') for n in ['asm','asm-tree','asm-commons'])
    run(['javac','-cp',cave_cp,'-d',WORK/'cave-tool',ROOT/'tools/worldgen-compiler/GenerationSlice.java',ADAPTER/'CaveAdapter.java'])
    cave_java=['java','-cp',str(WORK/'cave-tool')+os.pathsep+cave_cp]
    run(cave_java+['GenerationSlice',args.cave_input,WORK/'caves.jar','caves'],capture_output=True)
    run(cave_java+['CaveAdapter',WORK/'caves.jar',WORK/'input.jar',args.mappings])
    pom = (ROOT/'tools/noise-compiler/pom.xml').read_text('utf-8').replace('noise-input.jar', 'input.jar').replace('amidst.web.NoiseExports', 'amidst.web.Rwg2Exports').replace('noise.js', 'selection.js').replace('<maven.compiler.release>17', '<maven.compiler.release>8')
    (WORK/'pom.xml').write_text(pom, 'utf-8')
    distro = cache/'apache-maven-3.9.9'
    launcher = next((distro/'boot').glob('plexus-classworlds-*.jar'))
    maven = ['java', f'-Dmaven.home={distro}', f'-Dmaven.multiModuleProjectDirectory={WORK}', f'-Dclassworlds.conf={distro}/bin/m2.conf', '-cp', launcher, 'org.codehaus.plexus.classworlds.launcher.Launcher', '-o', '-B', '-ntp', f'-Dmaven.repo.local={cache}/repository', '-f', WORK/'pom.xml']
    run(maven+['compiler:compile'], cwd=WORK)
    if args.prepare_only:
        return
    output = ROOT/'dist/packs'/pack_dir
    output.mkdir(parents=True, exist_ok=True)
    runtime_cp = str(WORK/'target/classes')+os.pathsep+str(WORK/'input.jar')
    terrain_args = ['terrain',args.version]
    oracle = run(['java', '-cp', runtime_cp, 'amidst.web.Rwg2Exports', *terrain_args], capture_output=True, text=True)
    reference.write_text(oracle.stdout, 'utf-8')
    catalog = run(['java', '-cp', runtime_cp, 'amidst.web.Rwg2Exports', 'catalog'], capture_output=True, text=True)
    (WORK/'catalog.json').write_text(catalog.stdout, 'utf-8')
    blocks=run(['java','-cp',runtime_cp,'amidst.web.Rwg2Exports','blocks'],capture_output=True,text=True)
    package_profile(profile, json.loads(catalog.stdout), json.loads(blocks.stdout), output)
    structures=run(['java','-cp',runtime_cp,'amidst.web.Rwg2Exports','structures'],capture_output=True,text=True)
    structures_reference.write_text(structures.stdout,'utf-8')
    if args.native_jar:
        native=Path(args.native_jar)
        if not args.mappings or hashlib.sha256(native.read_bytes()).hexdigest()!=profile['jarSha256']:
            raise ValueError('The native oracle requires the pinned versions JAR and MCP mappings')
        oracle_cp=os.pathsep.join(str(cache/f'repository/org/ow2/asm/{n}/9.8/{n}-9.8.jar') for n in ['asm','asm-tree','asm-commons'])
        run(['javac','-cp',oracle_cp,'-d',WORK/'oracle-tool',ADAPTER/'NativeOracle.java'])
        native_output=Path(tempfile.mkdtemp(prefix='native-oracle-',dir=WORK))
        run(['java','-cp',str(WORK/'oracle-tool')+os.pathsep+oracle_cp,'NativeOracle',WORK/'target/classes',native,args.mappings,native_output])
        result=run(['java','-cp',str(native_output)+os.pathsep+runtime_cp,'amidst.web.Rwg2Exports',*terrain_args],capture_output=True,text=True)
        if json.loads(result.stdout)!=json.loads(oracle.stdout):
            (WORK/'native-mismatch.json').write_text(result.stdout,'utf-8')
            raise ValueError('RWG2 source slice differs from installed native methods')
        print('Installed RWG2 JAR agrees with all JVM terrain fixtures.')
        native_structures=run(['java','-cp',str(native_output)+os.pathsep+runtime_cp,'amidst.web.Rwg2Exports','structures'],capture_output=True,text=True)
        if json.loads(native_structures.stdout)!=json.loads(structures.stdout):
            (WORK/'native-structures-mismatch.json').write_text(native_structures.stdout,'utf-8')
            raise ValueError('RWG2 spawn/underground/landmark replay differs from installed native methods')
        print('Installed RWG2 JAR agrees with spawn, underground and landmark fixtures.')
    asm = os.pathsep.join(str(cache/f'repository/org/ow2/asm/{n}/9.8/{n}-9.8.jar') for n in ['asm', 'asm-tree'])
    run(['javac', '-cp', cave_cp, '-d', WORK/'slicer', ROOT/'tools/worldgen-compiler/Slice.java', ROOT/'tools/spawn-reference/SpawnSlice.java'])
    run(['java', '-cp', str(WORK/'slicer')+os.pathsep+cave_cp, 'SpawnSlice', WORK/'input.jar', WORK/'rounded.jar', 'round'])
    shutil.copyfile(WORK/'rounded.jar',WORK/'input.jar')
    run(['java', '-cp', str(WORK/'slicer')+os.pathsep+asm, 'Slice', 'round-directory', WORK/'target/classes'])
    run(maven+['org.teavm:teavm-maven-plugin:0.15.0:compile'], cwd=WORK)
    # Keep the unoptimized copy in build work, not in the served output.
    run(['node', ROOT/'tools/optimize-generated.mjs', WORK/'target/browser/selection.js', '--cell-noise'])
    shutil.copyfile(WORK/'target/browser/selection.js', output/'selection.js')
    provenance={k:profile[k] for k in ['version','generator','noise','sourceSha256','sourceUrl','jarSha256','environment']}
    provenance['engineSha256']=hashlib.sha256((output/'selection.js').read_bytes()).hexdigest()
    provenance['referenceSha256']=hashlib.sha256(reference.read_bytes()).hexdigest()
    provenance['structuresReferenceSha256']=hashlib.sha256(structures_reference.read_bytes()).hexdigest()
    provenance['caveClasses']=cave_pins
    provenance['scope']='Final biome, surface, cave and landmark replay before Forge events and world population; fixed GTNH configuration. Spawn is a seed estimate, structures are candidates.'
    (output/'provenance.json').write_text(json.dumps(provenance,indent=2)+'\n','utf-8')
    print('RWG2 compiled. Run the reference and provider tests before packaging.')


if __name__ == '__main__':
    main()
