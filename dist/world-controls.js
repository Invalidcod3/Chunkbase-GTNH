import {validateConfig} from './engine/config.js';
import {oreGenerator,supportsOreTerrain} from './engine/overworld.js';
import {parseSeed} from './engine/random.js';
import {matchingSavedSpawn,readSavedSpawn} from './saved-spawn.js';

const generatorSelects = ['overworld-generator', 'notice-overworld-generator', 'update-overworld-generator'];

export function createWorldControls({$, view, getWorld, commitWorld, clearSavedSpawn, renderWorld, savePreferences, toast, validateWorldConfig = validateConfig}) {
  function syncOverworldControls({config, dimension} = getWorld()) {
    for (const id of generatorSelects) $(id).value = config.overworldGenerator;
    $('ore-generator').value = oreGenerator(config);
    $('ore-terrain-check').checked = config.oreTerrainCheck !== false;
    $('ore-terrain-setting').hidden = !supportsOreTerrain(dimension, config);
  }

  function syncControls(world) {
    $('dimension').value = world.dimension;
    $('marker-mode').value = view.markerMode;
    $('chaos').checked = world.config.chaosEnabled;
    $('chaos-separation').value = world.config.chaosSeparation;
    syncOverworldControls(world);
  }

  function loadWorld(next = {}) {
    const current = getWorld();
    let seed;
    try {
      seed = next.reload ? current.seed : parseSeed($('seed').value);
    } catch (error) {
      // Keep the draft seed editable while restoring controls to the active world.
      syncControls(current);
      toast(error.message);
      return false;
    }
    const dimension = next.dimension ?? current.dimension;
    const config = next.config ?? current.config;
    const preserveBiomes = !next.reload && seed === current.seed && dimension === current.dimension && (!next.config || next.oreOnly===true);
    const worldRevision = current.worldRevision + 1;
    const regionWorldRevision = preserveBiomes && next.markerMode !== undefined ? current.regionWorldRevision : worldRevision;
    const world = {seed, dimension, config, worldRevision, regionWorldRevision};

    if (next.reload || seed !== current.seed || next.config) view.verification?.reset();
    else view.verification?.close({cancel:true});
    if (config.overworldGenerator !== current.config.overworldGenerator) {
      clearSavedSpawn();
      $('clear-saved-spawn').hidden = true;
    }
    view.markerMode = next.markerMode ?? view.markerMode;
    view.terrainFallback = null;
    view.thaumcraftOresEnabled = false;
    view.markerError = null;
    $('seed').value = seed;
    syncControls(world);
    commitWorld(world,next);
    if (next.position) {
      view.restorePosition(next.position);
      view.velocity = {x:0,z:0};
    }
    view.setWorld(seed, dimension, {preserveBiomes});
    $('detail').hidden = true;
    $('biome-name').textContent = '';
    renderWorld();
    return true;
  }

  $('dimension').onchange = () => loadWorld({dimension:$('dimension').value});
  $('marker-mode').onchange = () => loadWorld({markerMode:$('marker-mode').value});
  function updateConfig() {
    const chaosSeparation = Number($('chaos-separation').value);
    if (!Number.isInteger(chaosSeparation) || chaosSeparation < 256 || chaosSeparation > 1000000) {
      toast('混沌岛间距须在 256–1,000,000 之间', 'Chaos island spacing must be an integer from 256 to 1,000,000.');
      return;
    }
    loadWorld({config:{...getWorld().config, chaosEnabled:$('chaos').checked, chaosSeparation}});
  }
  $('chaos').onchange = updateConfig;
  $('chaos-separation').onchange = updateConfig;
  $('config-file').onchange = async () => {
    const input = $('config-file'), file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 1048576) return toast('配置文件超过 1 MB', 'Configuration file exceeds 1 MB');
      const config = validateWorldConfig(JSON.parse(await file.text()));
      if (loadWorld({config,imported:true})) toast('已导入环境配置', 'Environment configuration imported.');
    } catch (error) {
      toast(error.message);
    } finally {
      input.value = '';
    }
  };

  // The startup notices own these selectors until the environment and preferences are ready.
  function bindGeneratorSelectors() {
    $('ore-generator').onchange = () => {
      const config = {...getWorld().config, oreGenerator:$('ore-generator').value};
      if (loadWorld({config,oreOnly:true})) savePreferences();
    };
    for (const id of generatorSelects) $(id).onchange = () => {
      const config = {...getWorld().config, overworldGenerator:$(id).value};
      if (loadWorld({config})) savePreferences();
    };
  }
  return {loadWorld, bindGeneratorSelectors, syncOverworldControls};
}

// A recorded spawn belongs to the selected save. Neither a late file read nor
// a delayed terrain prediction may navigate a newer world or replace its UI.
export function bindSpawnControls({$,view,getWorld,canPredict,loadWorld,request,showDetail,toast}) {
  let record=null, importRevision=0, predicting;
  const button=$('spawn'), input=$('saved-spawn-file'), clear=$('clear-saved-spawn');

  function sync() {
    const world=getWorld();
    button.disabled=world.dimension!=='overworld' || predicting===world.worldRevision ||
      (!canPredict() && !matchingSavedSpawn(record,world));
    clear.hidden=!record;
  }
  function forget() {
    importRevision++;
    record=null;
    clear.hidden=true;
  }
  function navigate(point) {
    view.goto(point.x,point.z);
    view.selected=point;
    showDetail(point);
  }
  button.onclick=async()=>{
    const {seed,dimension,worldRevision}=getWorld();
    if (button.disabled) return;
    predicting=worldRevision;
    sync();
    try {
      const point=await request('predictSpawn',{seed,dimension},{priority:1});
      if (worldRevision!==getWorld().worldRevision) return;
      if (!Number.isInteger(point?.x) || !Number.isInteger(point?.z)) {
        toast('当前函数包缺少出生点地表重放。','Spawn surface replay is unavailable.');
        return;
      }
      navigate(point);
    } catch (error) {
      if (worldRevision===getWorld().worldRevision && error.message!=='CANCELLED') toast(error.message);
    } finally {
      if (predicting===worldRevision) predicting=undefined;
      sync();
    }
  };
  $('load-saved-spawn').onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files[0];
    if (!file) return;
    input.value='';
    const token=++importRevision, revision=getWorld().worldRevision;
    const current=()=>token===importRevision && revision===getWorld().worldRevision;
    let point;
    try {
      point=await readSavedSpawn(file);
    } catch (error) {
      if (current()) toast(error.message);
      return;
    }
    if (!current()) return;
    view.verification?.reset();
    record=point;
    $('seed').value=point.seed;
    loadWorld({dimension:'overworld'});
    navigate({...point});
    toast('已读取存档世界出生点（当前文件快照）','Loaded recorded world spawn (file snapshot)');
  };
  clear.onclick=()=>{
    view.verification?.reset();
    forget();
    // Retire active scans and exports even if the seed was unchanged.
    $('seed').value=getWorld().seed;
    loadWorld();
  };
  sync();
  return {sync,forget,get record(){return record;}};
}
