"""Derive fixed RWG2 metadata from reviewed registry/capture inputs, without opening a world."""
import hashlib, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'tools/rwg2-compiler'
def read(p):return json.loads((ROOT/p).read_text('utf-8'))
def save(name,value):(OUT/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n','utf-8')
def main():
    terrain=read('tools/rwg2-compiler/profile.json')
    surface=read('private-packs/runtime-session/surface-structure-profile.json')
    spawn=read('private-packs/runtime-session/spawn-runtime-profile.json')
    base={str(b['id']):{k:b[k] for k in ['top','filler']} for b in spawn['biomes'] if b['id']<300}
    # RWG2 base constructors do not override BiomeGenBase's grass/dirt defaults.
    for b in terrain['biomes']:
        if b['id']>=300:base[str(b['id'])]={'top':'minecraft:grass','filler':'minecraft:dirt'}
    save('biome-surfaces.json',base)
    old=surface['biomes'];biomes={}
    for b in terrain['biomes']:
        key=str(b['id'])
        if b['id']<300 and key in old:
            biomes[key]={**old[key],'name':b['name'],'tags':b['tags']}
        else:
            # Thaumcraft 4.2.3.5 Config.initBiomes registers FOREST/PLAINS/SWAMP
            # at .2; all other tags in RWG2's new base biomes reject greatwood.
            assert not any(t in b['tags'] for t in ['LUSH','MAGICAL'])
            biomes[key]={'name':b['name'],'tags':b['tags'],'blacklist':-1,
                'greatwood':.2 if any(t in b['tags'] for t in ['FOREST','PLAINS','SWAMP']) else 0,
                'silverwood':False,'hotSand':False,'temple':None}
    # Older captures omit the two values in the pinned GTNH roguelike.cfg.
    surface['roguelike'].setdefault('lowerLimit',60)
    surface['roguelike'].setdefault('upperLimit',100)
    surface['biomes']=biomes
    surface['provenance']={'environment':'GTNH 2.9.0 / RWG2 2.0.6',
        'sharedConfig':'Reviewed calibrated Roguelike and Thaumcraft rules; new RWG2 base biome metadata derived from native constructors and Thaumcraft 4.2.3.5 Config.initBiomes/BiomeHandler.',
        'inputs':{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in [
            'private-packs/runtime-session/surface-structure-profile.json',
            'private-packs/runtime-session/spawn-runtime-profile.json','tools/rwg2-compiler/profile.json']}}
    save('surface-profile.json',surface)
    save('structures-profile.json',{'schemaVersion':1,'decorations':True,'loot':True,'twilight':True,'monuments':True,
        'undergroundLakes':True,'undergroundLavaLakes':True,'generateCaves':True,
        'spawnProvider':spawn['provider'],'spawnBiomes':[],
        'scope':'RWG2 2.0.6 defaults, Et Futurum, Twilight Forest, LootGames 2.2.14 and VillageNames 4.5.21-GTNH; detached candidates only.'})
if __name__=='__main__':main()
