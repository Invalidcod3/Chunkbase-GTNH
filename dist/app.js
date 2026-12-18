import {createVerificationPanel} from './verification-panel.js';
import {createMapContextMenu, mapCoordinateText} from './map-context-menu.js';
import {renderMapProgress} from './map-progress.js';
import {renderDimensionSummary} from './dimension-summary.js';
import { MapView } from "./map.js";
import {MAP_CENTER_LIMIT} from './map-viewport.js';
import {createThemeUI} from './theme-ui.js';
import {initialLanguage,translatePage} from './page-language.js';
import {diskCachePreference,startupGenerator,refreshNoticeLanguage} from './startup-notices.js';
import {BiomeSelection} from './biome-selection.js';
import {depositIcon} from './resource-icons.js';
import {resourceName,localizeResourceText,oreTerrainWarning} from './resource-names.js';
import {isScannedStructureFilter,restoreStructureFilters,structureFilterCounts} from './structure-filters.js';
import {createStructureRegionCache, createResourceRegionCache} from './structure-region-cache.js';
import {observePageLifecycle} from './page-lifecycle.js';
import {
  dimensions as builtInDimensions,
  biomes,
  biomeRegistry,
  kinds,
  certainty,
  twilightFeatures,
  roguelikeTypes,
  markerTypeKey,
} from "./engine/catalog.js";
import {download} from './export.js';
import {createViewportScan} from './viewport-scan.js';
import {createWorldControls} from './world-controls.js';
import { defaults, validateConfig } from "./engine/config.js";
import { readRegistry, registerPackBiomes } from "./engine/packs.js";
import {oreGenerator, supportsOreTerrain, usesBoundedBiomeRefinement} from './engine/overworld.js';
import {withPackDimensions, withOverworldGenerator} from './page-dimensions.js';
import { ComputePool } from "./engine/compute-pool.js";
import {bindComputeControls} from './compute-controls.js';
import {readSavedSpawn,matchingSavedSpawn} from './saved-spawn.js';
import {requestMapData} from './map-request.js';
import {bindMapExports} from './map-exports.js';
import {readInstallationSettings,recoverRegistryView,viewPreferenceStore,writePreferences} from './preferences.js';
import {recentViews,rememberView} from './view-history.js';
import {tileStorageForInstallation} from './biome-tile-store.js';
const $ = (id) => document.getElementById(id);
const startupLoading = $("map-loading");
let themeUI;
let dimensions = builtInDimensions;
const installedPacks = [];
let registryFailed=false;
function validateWorldConfig(value) {
  if (!registryFailed || !value?.dimensionIds) return validateConfig(value,dimensions);
  // Validate IDs supplied before the catalog arrives without registering any
  // dimensions. Recovery revalidates against only the actual installed keys.
  const pending=Object.keys(value.dimensionIds).filter(key=>/^[a-z][a-z0-9_]{0,63}$/.test(key));
  return validateConfig(value,dimensions.concat(pending.map(key=>({key}))));
}
let config = structuredClone(defaults),
  language = initialLanguage,
  seed = $("seed").value,
  dimension = "overworld",
  selectedPoint = null,
  worldRevision = 0,
  regionWorldRevision = 0,
  resourcesTruncated = false,
  structuresTruncated = false;
let preferencesReady=false,preferencesKey='',importedConfig=false;
let tileStorage, historyOptions = [];
function syncTileStore() {
  view.tileStore = diskCachePreference.enabled ? tileStorage?.(seed,dimension,config) : null;
}
function savePreferences(){
  if(!preferencesReady)return;
  clearTimeout(savePreferences.timer);savePreferences.timer=setTimeout(persistPreferences,300);
}
function persistPreferences(){
  if(!preferencesReady||!preferencesKey)return;
  try {
    const current = currentPreferences();
    writePreferences(localStorage,preferencesKey,current);
    rememberView(localStorage,preferencesKey,current);
  } catch {}
}
function currentPreferences(){
  return {seed,dimension,markerMode:view.markerMode,x:view.x,z:view.z,level:view.level,
    ...(importedConfig && {importedConfig:true}),
    filtered:[...view.filtered],biomeSelection:view.biomeSelection.toJSON(),
    resourceFilter:{id:'',minY:0,maxY:255,...view.resourceFilter},
    flags:Object.fromEntries(['showBiomes','showStructures','grid','inertia','smooth'].map(k=>[k,view[k]])),config};
}
function toast(message, english) {
  $("toast").textContent = language === 'en' && english ? english : message;
  $("toast").hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($("toast").hidden = true), 5000);
}
let registryRequest=readRegistry();
const settingsRequest=readInstallationSettings();
const registryResult=registryRequest.then(packs=>({packs}),error=>({error}));
const workerClient = new ComputePool(undefined,{getRegistry:()=>registryRequest});
const structureRegions=createStructureRegionCache();
const resourceRegions=createResourceRegionCache();
let nextFilterUpdate = 0;
const viewportScan = createViewportScan({
  request, holdRefinement:signal => workerClient.holdRefinement(signal),
  dungeonConcurrency:()=>workerClient.dungeonConcurrency,
  onBusy(busy) {
    $('progress').hidden = !busy;
    if (busy) {
      nextFilterUpdate = 0;
      $('progress').textContent = language === 'zh' ? '计算中…' : 'Computing…';
    }
  },
  onBatch:showViewportBatch, onComplete:finishViewportScan, onError:showViewportError,
});
let savedSpawn=null,spawnImportRevision=0;
function request(action, query, options) {
  if(!preferencesReady && action!=='retryPacks')return Promise.reject(Error('CANCELLED'));
  return requestMapData(action, query, options, {
    config, view, savedSpawn, workerClient, regionWorldRevision, structureRegions, resourceRegions,
  });
}
const view = new MapView($("map-canvas"), {
  request,
  previewPolicy:key=>dimensions.find(d=>d.key===key)?.biomePreview!=='direct',
  refinementPolicy:(dimension, step) => usesBoundedBiomeRefinement(dimension, config.overworldGenerator, step),
  onScale:(blocks,width)=>{
    $('scale').style.width=width+'px';
    $('scale-label').textContent=blocks.toLocaleString(language)+' '+(language==='zh'?'格':'blocks');
  },
  onMove: (point, biome) => {
    $("coordinates").textContent =
      `X: ${Math.floor(point.x).toLocaleString()} · Z: ${Math.floor(point.z).toLocaleString()}`;
    const d=dimensions.find(d=>d.key===dimension);
    const b=view.displayBiomes.at(biome) || view.displayBiomes.get(d.uniformBiome || d.biome);
    $("biome-name").textContent = b ? `${d[language]} · ${b[language]}` : "";
  },
  onSelect: showDetail,
  onContextMenu: openMapMenu,
  onViewport: refreshStructures,
  onViewportChange:()=>{
    mapMenu.close();
    view.verification.position();
    if(!view.frozen)viewportScan.invalidate();
    savePreferences();themeUI?.updateCoordinates();
  },
  onFreezeChange:()=>{
    viewportScan.invalidate();clearTimeout(resourceFilterChanged.timer);
    themeUI?.syncFreeze();
  },
  onMapProgress: progress => {
    workerClient.setMapLoading(progress.remaining > (progress.failed ?? 0));
    renderMapProgress(progress, {startupLoading, preferencesReady, registryFailed, view, language, $});
  },
  onError: (error) => {
    if (error.message !== "CANCELLED") toast(error.message);
  },
});
// Keep the worker and UI loading, but never sample the constructor's placeholder world.
view.setSuspended(true);
const pendingControls=['seed-form','dimension-menu','layer-menu','map-canvas','goto-form','filter-panel','ore-generator','ore-terrain-setting','config-file','config-download'];
for(const id of pendingControls)$(id).inert=true;
view.verification=createVerificationPanel($('verification-panel'),view,{
  request,copy:copyMapText,getWorld:()=>({seed,dimension,config}),getLanguage:()=>language,markerName,markerIcon,
});
const mapMenu = createMapContextMenu($('map-context-menu'), view, {
  copy:copyMapText, reload:()=>loadWorld({reload:true}), getLanguage:()=>language,
  verify:marker=>{$('detail').hidden=true;view.selected=null;view.verification.open(marker);},
});
const computeControls = bindComputeControls({$, view, pool:workerClient, getLanguage:()=>language});
const assetNames = {
  WORLD_SPAWN:'spawn',
  HOLLOW_ASTEROID:'minecraft_grass_side',ASTEROID_BASE_HUMAN:'galacticraft_decorative_tin',ASTEROID_BASE_MECHANICAL:'minecraft_iron_block',ASTEROID_BASE_BIRD:'galacticraft_moon_rock',
  MEHEN_DARK_MATTER_ASTEROID:"avaritia_stellar_fuel",
  ROSS_128B_RUIN:"minecraft_bricks",
  DEEP_DARK_DUNGEON:"minecraft_stonebrick_mossy",
  ANUBIS_ROBOT_VILLAGE:"galacticraft_solar_module_full",
  HORUS_OBSIDIAN_PYRAMID:"amunra_obsidian_brick",
  DRACONIC_CHAOS_ISLAND: "draconic_chaotic_core",
  END_NAQUADAH_ASTEROID: "gregtech_naquadah_dust_highlighted",
  END_SCHEELITE_ASTEROID: "gregtech_scheelite_dust",
  END_PLATINUM_ASTEROID: "gregtech_platinum_dust",
  MARS_CAVERN: "galacticraft_mars_cavern_vine",
  HEE_DUNGEON_TOWER: "ender_eye",
  INFESTED_FOREST: "hee_infested_endstone_side",
  BURNING_MOUNTAINS: "hee_burned_endstone_side",
  ENCHANTED_ISLAND: "hee_enchanted_endstone_side",
  STRONGHOLD: "ender_eye",
  MINESHAFT: "mineshaft",
  MOON_DUNGEON: "galacticraft_moon_dungeon_brick",
  MOON_VILLAGE: "galacticraft_alien_villager",
  VILLAGE: "village",
  VANILLA_SPAWNER_DUNGEON: "vanilla_spawner_dungeon",
  NETHER_FORTRESS: "nether_fortress",
  LOOTGAMES_DUNGEON: "lootgames_dungeon",
  LOOTGAMES_DUNGEON_NORMAL: "lootgames_dungeon",
  RWG2_LAVA_CAVE_GAME: "lootgames_lava_cave",
  RWG2_RIVER_CHAMBER_GAME: "lootgames_river_chamber",
  OCEAN_MONUMENT: "ocean_monument",
  RWG2_NETHER_PORTAL: "rwg2_nether_portal",
  RWG2_UNLIT_TWILIGHT_PORTAL: "rwg2_twilight_dandelion",
  RWG2_TWILIGHT_PORTAL: "rwg2_twilight_poppy",
  TINKERS_SLIME_ISLAND: "tinkers_blue_slime_ball",
  TINKERS_NETHER_SLIME_ISLAND: "tinkers_blue_slime_ball",
  AUTOMAGY_NETHER_SPIRE: "thaumcraft_eldritch_altar",
  AE2_METEORITE: "ae2_certus_quartz",
  ROGUELIKE_DUNGEON: "village",
  THAUMCRAFT_AURA_NODE: "thaumcraft_aura_node",
  THAUMCRAFT_ELDRITCH_ALTAR: "thaumcraft_eldritch_altar",
  MARS_DUNGEON: "galacticraft_mars_dungeon_brick",
  CERES_DUNGEON: "galaxyspace_ceres_dungeon_brick",
  IO_DUNGEON: "galaxyspace_io_dungeon_brick",
  ENCELADUS_DUNGEON: "galaxyspace_enceladus_dungeon_brick",
  PROTEUS_DUNGEON: "galaxyspace_proteus_dungeon_brick",
  PLUTO_DUNGEON: "galaxyspace_pluto_dungeon_brick",
};
assetNames['LOOTGAMES_DUNGEON:RWG2_LAVA_CAVE']='lootgames_lava_cave';
assetNames['LOOTGAMES_DUNGEON:RWG2_RIVER_CHAMBER']='lootgames_river_chamber';
for(const [key,,,id] of twilightFeatures){
  const asset=`twilight_feature_${String(id).padStart(2,'0')}`;
  assetNames[`TWILIGHT_FEATURE:${key}`]=asset;
  assetNames[`TWILIGHT_${key}`]=asset;
}
for(const type of roguelikeTypes){
  assetNames[`ROGUELIKE_DUNGEON:${type.subtype}`]=type.icon;
  assetNames[type.key]=type.icon;
}
for (const [kind, name] of Object.entries(assetNames)) {
  const image = new Image();
  image.onload = () => (view.dirty = true);
  image.src = `./assets/${name}.png`;
  view.images.set(kind, image);
}
function applyLanguage() {
  view.language=language;view.dirty=true;
  translatePage(language);
  refreshNoticeLanguage();
  view.verification?.render();
  $("dimension").replaceChildren(
    ...dimensions.map((d) => {
      const o = new Option(d[language], d.key);
      o.selected = d.key === dimension;
      return o;
    }),
  );
  worldText();
  renderFilters();
  renderCapabilities();
  computeControls.render();
  themeUI?.sync();
  if(!$('detail').hidden && view.selected)showDetail(view.selected,selectedPoint);
}
function worldText() {
  const d = dimensions.find((d) => d.key === dimension);
  renderDimensionSummary(d, {language, view, $, biomeRegistry:view.displayBiomes});
  $("resource-controls").hidden=view.markerMode === "STRUCTURE";
  $("fluid-threshold").hidden=view.markerMode !== "FLUID";
  $("ore-height").hidden=view.markerMode !== "ORES";
  const options=d.resourceOptions?.[view.markerMode] || [];
  $("resource-type").replaceChildren(new Option(language==='zh'?'全部资源':'All resources',''),...options.map(o=>new Option(resourceName(o,language)+' · '+o.id,o.id)));
  if(!options.some(o=>o.id===view.resourceFilter.id))view.resourceFilter.id='';
  $("resource-type").value=view.resourceFilter.id||'';
  $("kind-filters").hidden=view.markerMode !== "STRUCTURE";
  $("show-structures").disabled=view.markerMode !== "STRUCTURE";
  resourceStatus();
  $('spawn').disabled=dimension!=='overworld'||!d.spawn&&!matchingSavedSpawn(savedSpawn,{seed,dimension});
  themeUI?.sync();
}
function resourceStatus(available) {
  const active=view.markerMode !== "STRUCTURE",d=dimensions.find(d=>d.key===dimension);
  if(active && d.resources && d.resourceModes && !d.resourceModes.includes(view.markerMode)) {
    $("resource-status").textContent=language==='zh'
      ? `当前环境未在此维度配置${view.markerMode==='FLUID'?'地下流体':'矿脉'}。`
      : 'This environment has no configuration for this resource layer in this dimension.';
    return;
  }
  if (view.markerMode === 'ORES' && available !== false && config.oreTerrainCheck !== false && view.terrainFallback) {
    $("resource-status").textContent = oreTerrainWarning(view.terrainFallback, language);
    return;
  }
  $("resource-status").textContent=language==='zh'
    ? !d.resources || available===false ? '矿脉／流体函数包待接入；当前没有资源预测数据。' : ''
    : !d.resources || available===false ? 'Resource function pack pending; no prediction data.' : '';
}
function getWorld() {
  return {seed, dimension, config, worldRevision, regionWorldRevision};
}
const {loadWorld, bindGeneratorSelectors, syncOverworldControls} = createWorldControls({
  $, view, getWorld, toast, savePreferences, validateWorldConfig,
  clearSavedSpawn() {
    spawnImportRevision++;
    savedSpawn = null;
  },
  commitWorld(world,next) {
    const leaveTerrain = world.dimension !== dimension || (dimension === 'overworld'
      && world.config.overworldGenerator !== config.overworldGenerator);
    if (preferencesReady && preferencesKey && (world.seed!==seed || world.dimension!==dimension ||
        world.config.overworldGenerator!==config.overworldGenerator || world.config.oreGenerator!==config.oreGenerator)) {
      try { rememberView(localStorage,preferencesKey,currentPreferences()); } catch {}
    }
    if (world.config.overworldGenerator !== config.overworldGenerator)
      dimensions = withOverworldGenerator(dimensions, installedPacks, world.config.overworldGenerator);
    if (world.config.biomeColors !== config.biomeColors) view.setBiomeColors(world.config.biomeColors);
    if (next.imported) importedConfig=true;
    ({seed, dimension, config, worldRevision, regionWorldRevision} = world);
    syncTileStore();
    if (next.reload) view.tileStore?.clear();
    viewportScan.invalidate();
    mapExportJob.cancel();
    resourcesTruncated = false;
    structuresTruncated = false;
    workerClient.reset({releaseTerrain:leaveTerrain});
  },
  renderWorld() {
    worldText();
    renderFilters();
    renderCapabilities();
  },
});
function refreshHistory() {
  const select = $('seed-history');
  if (preferencesReady && preferencesKey) {
    try { rememberView(localStorage,preferencesKey,currentPreferences()); } catch {}
  }
  try {
    historyOptions = preferencesKey ? recentViews(localStorage,preferencesKey).filter(item=>dimensions.some(d=>d.key===item.dimension)) : [];
  }
  catch { historyOptions = []; }
  select.replaceChildren(new Option(language==='zh'?'选择最近视图…':'Choose a recent view…',''),
    ...historyOptions.map((item,index)=>{
      const name = dimensions.find(d=>d.key===item.dimension)[language];
      const mode = [...$('overworld-generator').options].find(o=>o.value===item.generator)?.text || item.generator;
      const ores = item.oreGenerator ?? oreGenerator({overworldGenerator:item.generator});
      const version = [...$('ore-generator').options].find(o=>o.value===ores)?.text || ores;
      return new Option(item.seed+' · '+name+' · '+mode+' · '+version+' · ('+Math.round(item.x)+', '+Math.round(item.z)+')',String(index));
    }));
  select.disabled = !historyOptions.length;
}
$('settings-open').addEventListener('click',refreshHistory);
$('seed-history').onchange = () => {
  const select = $('seed-history'), item = select.value!=='' && historyOptions[Number(select.value)];
  if (!item) return;
  $('seed').value = item.seed;
  const ores = item.oreGenerator ?? oreGenerator({overworldGenerator:item.generator});
  if (loadWorld({dimension:item.dimension,config:{...config,overworldGenerator:item.generator,oreGenerator:ores},position:item})) {
    persistPreferences();
    $('settings-dialog').close();
  }
};
function refreshStructures(bounds) {
  if(!preferencesReady)return;
  return viewportScan.refresh({seed, dimension, bounds, mode:view.markerMode}, {
    frozen:view.frozen, suspended:view.suspended, showStructures:view.showStructures,
    overworldGenerator:config.overworldGenerator, step:view.step(), filtered:view.filtered,
    resourceFilter:view.resourceFilter,
  });
}

function showViewportItems(items, mode, truncated) {
  if (mode === 'STRUCTURE') {
    // A collector can append to its array after publishing this batch.
    view.markers = items.slice();
    view.resources = [];
    structuresTruncated = truncated;
  } else {
    view.resources = items;
    view.markers = [];
    resourcesTruncated = truncated;
  }
  view.dirty = true;
}

function showViewportBatch(items, progress, mode) {
  showViewportItems(items, mode, progress.truncated);
  if (mode !== 'STRUCTURE' && view.terrainFallback !== progress.terrainFallback) {
    view.terrainFallback = progress.terrainFallback;
    resourceStatus();
  }
  // Only the active scan publishes batches. Its resource filter already ran
  // before the limit. Editing a filter or freezing the map still recounts.
  updateCount(mode === 'STRUCTURE' ? undefined : items.length);
  if (mode === 'STRUCTURE' && progress.phase !== 'dungeons' &&
      (Date.now() >= nextFilterUpdate || progress.scanned === progress.total || progress.truncated)) {
    renderFilters();
    nextFilterUpdate = Date.now() + 250;
  }
  let label = language === 'zh' ? '计算中' : 'Computing';
  if (progress.phase === 'seed') label = language === 'zh' ? '结构位置推导' : 'Locating structures';
  if (progress.phase === 'dungeons') label = language === 'zh' ? '刷怪笼扫描' : 'Scanning spawner candidates';
  $('progress').textContent = `${label} ${progress.scanned}/${progress.total}`;
}

function finishViewportScan(result, mode) {
  showViewportItems(result.items, mode, result.truncated);
  if (mode !== 'STRUCTURE') {
    resourceStatus(result.available);
    if (result.truncated) toast(language === 'zh'
      ? '当前视野已显示 20,000 个资源位置；放大地图可查看局部完整结果。'
      : 'Showing 20,000 resource locations; zoom in for complete local results.');
  }
  view.markerError = null;
  renderFilters();
}

function showViewportError(error, partialStructures) {
  if (partialStructures) {
    showViewportItems(partialStructures, 'STRUCTURE', structuresTruncated);
  } else {
    resourcesTruncated = false;
    structuresTruncated = false;
    view.markers = [];
    view.resources = [];
  }
  view.markerError = error.message;
  view.dirty = true;
  renderFilters();
  toast(error.message);
}
function renderFilters() {
  $('thaumcraft-ore-warning').hidden=!view.thaumcraftOresEnabled;
  const optionalKinds=dimensions.find(d=>d.key===dimension)?.structureKinds||[];
  const counts=structureFilterCounts(view.markers,optionalKinds);
  const previous = new Map([...$("kind-filters").children].map(row=>[row.dataset.kind,row]));
  $("kind-filters").replaceChildren(
    ...[...counts].map(([kind, count]) => {
      const existing=previous.get(kind);
      if(existing){
        existing.querySelector('.filter-name').textContent=kinds[kind]?.[language] || kind;
        existing.querySelector('.filter-count').textContent=count.toLocaleString();
        existing.querySelector('input').checked=!view.filtered.has(kind);
        return existing;
      }
      const label = document.createElement("label");
      label.className = "kind-filter filter-row";
      label.dataset.kind = kind;
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !view.filtered.has(kind);
      input.onchange = () => {
        input.checked ? view.filtered.delete(kind) : view.filtered.add(kind);
        view.dirty = true;
        updateCount();
        const advertised=dimensions.find(d=>d.key===dimension)?.structureKinds || [];
        if(isScannedStructureFilter(kind,advertised)) {
          // Only the landmark query changed. Keep completed biome tiles visible.
          void refreshStructures(view.bounds());
        }
      };
      const swatch = document.createElement("span");
      swatch.className = "filter-symbol";
      const asset=assetNames[kind] || (kind==='HEE_BIOME_ISLAND'?'hee_infested_endstone_side':null);
      if(asset){const image=document.createElement('img');image.src=`./assets/${asset}.png`;image.alt='';swatch.append(image);}
      else {const color=document.createElement('span');color.className='swatch';color.style.background=kinds[kind]?.color || '#ddd';swatch.append(color);}
      const text = document.createElement("span");
      text.className='filter-name';
      text.textContent = kinds[kind]?.[language] || kind;
      const number=document.createElement('span');number.className='filter-count';number.textContent=count.toLocaleString();
      label.append(input, swatch, text,number);
      return label;
    }),
  );
  updateCount();
}
function updateCount(selectedResources) {
  $("count").textContent =
    view.markerMode === "STRUCTURE" ? `${view.visibleMarkers().length.toLocaleString()} ${language === "zh" ? "个结构" : "structures"}` : `${(selectedResources ?? view.visibleResources().length).toLocaleString()} ${language==='zh' ? (view.markerMode==='ORES'?'个矿脉候选':'个流体区') : (view.markerMode==='ORES'?'ore candidates':'fluid fields')}`;
  if(view.markerMode === 'STRUCTURE' ? structuresTruncated : resourcesTruncated)
    $("count").textContent += language==='zh'?'（部分结果，请放大）':' (partial; zoom in)';
}
function markerName(marker) {
  return marker.name ? resourceName(marker,language) : kinds[markerTypeKey(marker)]?.[language] || marker.kind;
}
function markerIcon(marker) {
  const asset = assetNames[markerTypeKey(marker)] || assetNames[marker.subtype] || assetNames[marker.kind];
  return depositIcon(dimension,marker) || (asset ? `./assets/${asset}.png` : null);
}
function openMapMenu(clientX, clientY) {
  const rect = view.canvas.getBoundingClientRect();
  const point = view.world(clientX-rect.left, clientY-rect.top);
  const marker = view.contextMarkerAt(point);
  const d = dimensions.find(entry => entry.key === dimension);
  const biome = !marker && (view.displayBiomes.at(view.biomeAt(point.x,point.z)) || view.displayBiomes.get(d.uniformBiome || d.biome));
  const name = marker ? markerName(marker) : biome?.[language] || (language === 'zh' ? '未知生物群系' : 'Unknown biome');
  const signal = mapMenu.open({
    clientX, clientY, point, marker, name, src:marker && markerIcon(marker), color:biome?.color,
  });
  if (!marker && !biome && d.map && !view.frozen) {
    const query = {seed,dimension,x:Math.floor(point.x),z:Math.floor(point.z),width:1,height:1,step:1};
    request('sampleBiomes',query,{priority:0,signal}).then(data => {
      const sampled = view.displayBiomes.at(data?.[0]);
      if (!signal.aborted && sampled) mapMenu.updateBiome(sampled[language],sampled.color);
    }).catch(() => {}); // Keep the unknown-biome label when the provider is unavailable.
  }
}
function showDetail(marker, point) {
  view.verification?.close();
  selectedPoint = marker || { x: Math.floor(point.x), z: Math.floor(point.z) };
  if(marker?.amounts)selectedPoint={x:Math.floor(point.x/16)*16+8,z:Math.floor(point.z/16)*16+8};
  $("detail").hidden = false;
  const detailImage = marker && markerIcon(marker);
  $('detail-icon').hidden=!detailImage;
  if(detailImage)$('detail-icon').src=detailImage;
  $("detail-title").textContent = marker
    ? markerName(marker)
    : language === "zh"
      ? "地图坐标"
      : "Map coordinates";
  $("detail-title").textContent += ` [${selectedPoint.x}, ${selectedPoint.z}]`;
  $('detail-extra').open=false;
  const lines = [];
  if(dimension==='nether')lines.push(language==='zh'
    ? `对应主世界 [${selectedPoint.x*8}, ${selectedPoint.z*8}]`
    : `In the Overworld [${selectedPoint.x*8}, ${selectedPoint.z*8}]`);
  if (marker) {
    if(marker.kind==='WORLD_SPAWN'&&Number.isInteger(marker.y))lines.push(`Y: ${marker.y}`);
    if(['RWG2_NETHER_PORTAL','RWG2_TWILIGHT_PORTAL','RWG2_UNLIT_TWILIGHT_PORTAL','RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME'].includes(markerTypeKey(marker))&&Number.isInteger(marker.y))lines.push(`Y: ${marker.y}`);
    const asteroidHeight = marker.legacyAsteroid
      ? (language==='zh'?`起始高度 Y ${marker.y} · 未核实空气方块`:`Start Y ${marker.y} · air block not verified`)
      : `${language==='zh'?'中心高度':'Centre Y'}: ${marker.y} · ${language==='zh'?'直径':'Diameter'}: ${marker.size}`;
    if(marker.kind?.startsWith('END_')&&marker.kind.endsWith('_ASTEROID')&&Number.isInteger(marker.y))lines.push(asteroidHeight);
    if(marker.kind==='ORE_VEIN'){
      const heightLabel=marker.configuredHeight ? (language==='zh'?'配置高度 Y':'Configured Y') : 'Y';
      lines.push(`${heightLabel}: ${marker.minY}–${marker.maxY}`,localizeResourceText(marker.materials,language));
      if (Number.isInteger(marker.candidateMinY) && Number.isInteger(marker.candidateMaxY)) {
        lines.push(language === 'zh' ? `候选矿层 Y ${marker.candidateMinY}–${marker.candidateMaxY}` : `Candidate vein Y ${marker.candidateMinY}–${marker.candidateMaxY}`);
      }
      if(marker.heightRerolls) {
        const method=dimension==='nether' ? (language==='zh'?'下界岩层估算':'Nether rock estimate')
          : (language==='zh'?'地形高度估算':'Terrain height estimate');
        lines.push(language==='zh'?`${method} · 第 ${marker.heightRerolls+1} 个候选`:`${method} · candidate ${marker.heightRerolls+1}`);
      }
      else lines.push(language==='zh'?'种子预测候选':'Seed candidate');
    }
    if(['ASTEROID_SMALL','ASTEROID_VEIN'].includes(marker.kind))lines.push(
      language==='zh'?(marker.kind==='ASTEROID_SMALL'?'小行星小型矿':'小行星混合矿'):(marker.kind==='ASTEROID_SMALL'?'Small asteroid ore':'Asteroid vein'),
      asteroidHeight,
      `${language==='zh'?'生成范围（保守估计）':'Generator envelope'}: Y ${marker.minY}–${marker.maxY}`,localizeResourceText(marker.materials,language));
    if(marker.amounts){const i=Math.floor((point.x-marker.x)/16)*8+Math.floor((point.z-marker.z)/16);lines.push(`${marker.amounts[i]} L/Op · ${language==='zh'?'初始产量':'initial production'}`);}
    const rwg2Subtype={RWG2_LAVA_CAVE:['熔岩洞室','Lava chamber'],RWG2_RIVER_CHAMBER:['河流交汇洞室','River junction chamber'],RWG2_STANDARD:['普通地牢','Normal dungeon']}[marker.subtype];
    if (marker.subtype) lines.push(rwg2Subtype?rwg2Subtype[language==='zh'?0:1]:marker.subtype==='LOGICAL_START'?(language==='zh'?'原项目兼容逻辑起点；当前整合包未生成这类基地。':'Desktop compatibility start; this modpack does not generate these bases.'):marker.kind==='VANILLA_SPAWNER_DUNGEON'?`Y: ${marker.subtype}`:marker.subtype);
    lines.push(
      language === "zh"
        ? certainty[marker.certainty] || marker.certainty
        : marker.certainty,
      marker.source,
    );
  } else {
    const b = view.displayBiomes.at(view.biomeAt(point.x, point.z));
    if (b) lines.push(b[language], b.key);
  }
  $("detail-content").replaceChildren(
    ...lines.map((text) => {
      const p = document.createElement("p");
      p.textContent = text || "";
      return p;
    }),
  );
}
function renderCapabilities() {
  const table = document.createElement("table");
  const header = table.insertRow();
  for (const value of language === "zh"
    ? ["维度", "底图", "结构", "资源"]
    : ["Dimension", "Biomes", "Structures", "Resources"]) {
    const th = document.createElement("th");
    th.textContent = value;
    header.append(th);
  }
  for (const d of dimensions) {
    const row = table.insertRow();
    for (const text of [
      d[language],
      d.map ? (language === "zh" ? "已接入" : "Available") : "—",
      d.structures ? (language === "zh" ? "部分已接入" : "Partial") : "—",
      d.resources ? (language==='zh'?'已安装函数包':'Pack installed') : '—',
    ])
      row.insertCell().textContent = text;
  }
  $("capability-table").replaceChildren(table);
}
$("seed-form").onsubmit = (e) => {
  e.preventDefault();
  loadWorld();
};
$("random").onclick = () => {
  const values = new BigUint64Array(1);
  crypto.getRandomValues(values);
  $("seed").value = BigInt.asIntN(64, values[0]).toString();
  loadWorld();
};
function resourceFilterChanged(){
  const minimum=Number($("minimum-fluid").value);
  if(!Number.isInteger(minimum)||minimum<0||minimum>429496)return toast('最低产量须为有效的非负整数', 'Minimum output must be an integer from 0 to 429,496.');
  const minY=Number($("ore-min-y").value),maxY=Number($("ore-max-y").value);
  if(!Number.isInteger(minY)||!Number.isInteger(maxY)||minY<0||maxY>255||minY>maxY)return toast('矿脉高度范围须在 0–255 之间，最小值不能大于最大值', 'Ore heights must be integers from 0 to 255, with the minimum at or below the maximum.');
  view.resourceFilter={...view.resourceFilter,text:$("resource-search").value,minimum,id:$("resource-type").value,minY,maxY};view.selected=null;$("detail").hidden=true;view.dirty=true;updateCount();
  viewportScan.invalidate();clearTimeout(resourceFilterChanged.timer);
  resourceFilterChanged.timer=setTimeout(()=>refreshStructures(view.bounds()),200);
}
for(const id of ['resource-search','minimum-fluid','resource-type','ore-min-y','ore-max-y'])$(id).oninput=resourceFilterChanged;
$("goto-form").onsubmit = (e) => {
  e.preventDefault();
  const x = Number($("goto-x").value),
    z = Number($("goto-z").value);
  if (
    !Number.isSafeInteger(x) ||
    !Number.isSafeInteger(z) ||
    Math.abs(x) > MAP_CENTER_LIMIT ||
    Math.abs(z) > MAP_CENTER_LIMIT
  )
    return toast("坐标须为 ±29,999,000 范围内的整数", "Coordinates must be integers within ±29,999,000.");
  view.goto(x, z);
};
const pendingFlags={};
for (const [id, key] of [
  ["show-biomes", "showBiomes"],
  ["show-structures", "showStructures"],
  ["show-grid", "grid"],
  ["inertia", "inertia"],
  ["smooth", "smooth"],
])
  $(id).onchange = () => {
    view[key] = $(id).checked;
    if(!preferencesReady)pendingFlags[key]=view[key];
    if(key==='showStructures')view.changed();
    else view.dirty=true;
  };
$("zoom-in").onclick = () => view.zoom(-1);
$("zoom-out").onclick = () => view.zoom(1);
$("home").onclick = () => view.goto(0, 0);
$('spawn').onclick=async()=>{
  const revision=worldRevision;$('spawn').disabled=true;
  try{const point=await request('predictSpawn',{seed,dimension},{priority:1});if(revision===worldRevision){
    if(!Number.isInteger(point?.x)||!Number.isInteger(point?.z))return toast(language==='zh'?'当前函数包缺少出生点地表重放；请在设置中读取 level.dat。':'Spawn surface replay is unavailable. Read level.dat in Settings.');
    view.goto(point.x,point.z);view.selected=point;showDetail(point);
  }}
  catch(error){if(error.message!=='CANCELLED')toast(error.message);}finally{$('spawn').disabled=dimension!=='overworld'||!dimensions.find(d=>d.key===dimension)?.spawn&&!matchingSavedSpawn(savedSpawn,{seed,dimension});}
};
$('load-saved-spawn').onclick=()=>$('saved-spawn-file').click();
$('saved-spawn-file').onchange=async()=>{
  const file=$('saved-spawn-file').files[0];if(!file)return;
  const token=++spawnImportRevision,revision=worldRevision;
  try{
    const record=await readSavedSpawn(file);if(token!==spawnImportRevision||revision!==worldRevision)return;
    view.verification?.reset();
    savedSpawn=record;$('seed').value=record.seed;loadWorld({dimension:'overworld'});renderCapabilities();
    $('clear-saved-spawn').hidden=false;view.goto(record.x,record.z);view.selected={...record};showDetail(view.selected);
    toast(language==='zh'?'已读取存档世界出生点（当前文件快照）':'Loaded recorded world spawn (file snapshot)');
  }catch(error){toast(error.message);}finally{$('saved-spawn-file').value='';}
};
$('clear-saved-spawn').onclick=()=>{
  view.verification?.reset();
  spawnImportRevision++;savedSpawn=null;$('clear-saved-spawn').hidden=true;
  // Invalidate in-flight markers and exports so no snapshot survives replacement.
  $('seed').value=seed.toString();loadWorld();renderCapabilities();
};
$("retry-map").onclick = async () => {
  if(!preferencesReady)return;
  $("retry-map").disabled=true;
  try {
    const {descriptors,errors}=await retryPacks();
    let restored;
    if(descriptors){
      restored=installWorld(descriptors,installedConfig(),viewBeforeRegistryRetry);
      clearTimeout(resourceFilterChanged.timer);
      if(restored){
        $('seed').value=seed;
        loadWorld({config,dimension});
      } else {
        // Native fallback samples and in-progress exports used the old providers.
        mapExportJob.cancel();
        viewportScan.invalidate();
        regionWorldRevision=++worldRevision;
        workerClient.reset();
      }
      syncOverworldControls();applyLanguage();
      persistPreferences();
    }
    if(errors.length)toast(errors.map(e=>e.id+': '+e.error).join('\n'));
    // loadWorld already reset the tile queue and scheduled the restored view.
    if(!restored) {
      view.retryFailedTiles({sourceChanged:!!descriptors});
      refreshStructures(view.bounds());
    }
  }catch(error){toast(error.message);}finally{$("retry-map").disabled=false;}
};
$("detail-close").onclick = () => {
  $("detail").hidden = true;
  view.selected = null;
  view.dirty = true;
};
async function copyMapText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("已复制", "Copied");
  } catch {
    window.prompt(language === 'zh' ? '复制以下内容' : 'Copy this text', text);
  }
}
$("copy-coordinates").onclick = () => {
  if (selectedPoint) copyMapText(mapCoordinateText(selectedPoint));
};
for (const name of ["settings", "export", "about"])
  $(name + "-open").onclick = () => $(name + "-dialog").showModal();
$("language").onclick = () => {
  language = language === "zh" ? "en" : "zh";
  try {
    localStorage.setItem("amidst-language", language);
  } catch {}
  applyLanguage();
};
$("config-download").onclick = () =>
  download("gtnh-environment.json", JSON.stringify(config, null, 2));
const mapExportJob = bindMapExports({$, view, viewportScan, getWorld, getLanguage:()=>language, request, toast});
async function retryPacks() {
  const descriptors=registryFailed?await readRegistry():null;
  // Keep recovery available if a world change interrupts the worker retry.
  const errors=await request('retryPacks',descriptors?{descriptors}:{}, {priority:0});
  if(descriptors){
    const failure=errors.find(e=>e.id==='registry');
    if(failure)throw Error(failure.error);
    registryRequest=Promise.resolve(descriptors);
    installPacks(descriptors);
    registryFailed=false;
  }
  return {descriptors,errors};
}
function installPacks(packs) {
  for (const pack of packs) {
    try {
      // Match the worker's palette indices even when a dimension descriptor fails.
      const registered = registerPackBiomes(pack);
      for (const b of registered) biomes[b.key] = b;
      dimensions = withPackDimensions(dimensions, pack);
      installedPacks.push(pack);
    }catch(error){toast(pack.id+': '+error.message);}
  }
}
// Apply device preferences before users can edit the controls while packs are loading.
diskCachePreference.onChange = syncTileStore;
computeControls.restore();
const registered=await registryResult;
let descriptors=registered.packs;
if(descriptors)installPacks(descriptors);
else {registryFailed=true;toast(registered.error.message);}
let settings=await settingsRequest;
function installedConfig() {
  return settings.environment===undefined ? defaults : validateWorldConfig(settings.environment);
}
function showSettingsError(error) {
  for(const el of startupLoading.querySelectorAll('[data-settings-error]'))el.hidden=el.dataset.settingsError!==error;
  startupLoading.toggleAttribute('data-failed',!!error);
  $('retry-map').hidden=!error;
}
for(;;) {
  if(!settings.error) {
    try {
      config=installedConfig();
      break;
    } catch { settings={error:'invalid'}; }
  }
  showSettingsError(settings.error);
  await new Promise(resolve=>$('retry-map').addEventListener('click',resolve,{once:true}));
  showSettingsError(null);
  const next=readInstallationSettings();
  if(registryFailed) {
    try { descriptors=(await retryPacks()).descriptors; }
    catch(error){ toast(error.message); }
  }
  settings=await next;
}
function readInstalledView(packs,installedConfig) {
  tileStorage = installedPacks.length===packs.length && tileStorageForInstallation({
    directory:new URL('./',import.meta.url).pathname,build:settings.build,packs,
    palette:biomeRegistry.indices.map(b=>b.key),
  }) || null;
  const store=viewPreferenceStore({directory:new URL('./',document.baseURI).pathname,build:settings.build,
    packs,config:installedConfig,previousGenerator:settings.environment?.overworldGenerator});
  preferencesKey=store.key;
  try{
    return store.read(localStorage,dimensions.map(d=>d.key),validateWorldConfig);
  }catch{return null;}
}
function applySavedView(p) {
  importedConfig=p.importedConfig===true;
  seed=p.seed;dimension=p.dimension;config=p.config;view.markerMode=p.markerMode;
  view.restorePosition(p);
  view.velocity={x:0,z:0};
  view.filtered=restoreStructureFilters(p.filtered);
  themeUI?.resetResourceScope();
  view.resourceFilter=p.resourceFilter;
  Object.assign(view,p.flags);
  view.biomeSelection=new BiomeSelection(p.biomeSelection);
  for(const [id,key] of [['show-biomes','showBiomes'],['show-structures','showStructures'],['show-grid','grid'],['inertia','inertia'],['smooth','smooth']])$(id).checked=view[key];
  for(const [id,key] of [['resource-search','text'],['minimum-fluid','minimum'],['ore-min-y','minY'],['ore-max-y','maxY']])$(id).value=p.resourceFilter[key];
}
function installWorld(packs,installed,beforeRetry) {
  // Legacy sites without environment.json use the original defaults for preference identity.
  const restored=packs && readInstalledView(packs,installed);
  if(beforeRetry && (!restored || importedConfig))
    config=validateWorldConfig({...config,dimensionIds:{...installed.dimensionIds,...config.dimensionIds}});
  if(restored) {
    const p=restored.value;
    Object.assign(p.flags,pendingFlags);
    if(startupGenerator)p.config.overworldGenerator=startupGenerator;
    applySavedView(beforeRetry ? recoverRegistryView(p,beforeRetry,currentPreferences()) : p);
  } else if(!beforeRetry) {
    config=installed===defaults ? validateWorldConfig(defaults) : installed;
    if(startupGenerator)config={...config,overworldGenerator:startupGenerator};
  }
  syncTileStore();
  dimensions=withOverworldGenerator(dimensions,installedPacks,config.overworldGenerator);
  view.setBiomeColors(config.biomeColors);
  return restored;
}
const restoredView=installWorld(descriptors,config);
$('ore-terrain-check').addEventListener('change', () => {
  view.verification?.reset();
  config = {...config, oreTerrainCheck: $('ore-terrain-check').checked};
  syncTileStore();
  if (supportsOreTerrain(dimension, config) && view.markerMode === 'ORES') {
    view.terrainFallback = null;
    resourceStatus();
    view.selected=null;
    $('detail').hidden=true;
    if (!view.frozen) void refreshStructures(view.bounds());
  }
  savePreferences();
});
bindGeneratorSelectors();
syncOverworldControls();
for(const id of pendingControls)$(id).inert=false;
$('seed').value=seed;$('marker-mode').value=view.markerMode;$('chaos').checked=config.chaosEnabled;$('chaos-separation').value=config.chaosSeparation;
themeUI=createThemeUI({view,getState:()=>({dimensions,dimension,language,overworldGenerator:config.overworldGenerator}),onResourceChange:resourceFilterChanged,onBiomeChange:savePreferences,toast});
applyLanguage();
view.setWorld(seed, dimension);
view.setSuspended(false);
preferencesReady=true;
const viewBeforeRegistryRetry=registryFailed ? currentPreferences() : null;
if (startupGenerator || restoredView?.migrated || Object.keys(pendingFlags).length) persistPreferences();
observePageLifecycle({
  suspend:()=>{workerClient.setPaused(true);view.setSuspended(true);persistPreferences();},
  resume:()=>{view.setSuspended(false);workerClient.setPaused(false);},
});
document.addEventListener('change',savePreferences);document.addEventListener('input',savePreferences);document.addEventListener('submit',savePreferences);window.addEventListener('pagehide',persistPreferences);
function renderColorEditor(){
  const current=$('color-biome').value;
  $('color-biome').replaceChildren(...view.displayBiomes.indices.map(b=>new Option(b[language]+' · '+b.key,b.key)));
  if(view.displayBiomes.get(current))$('color-biome').value=current;
  $('biome-color').value=view.displayBiomes.get($('color-biome').value)?.color||'#000000';
}
// The legacy editor is hidden and inert. Only populate it if it receives focus.
$('color-biome').onfocus=renderColorEditor;
$('color-biome').onchange=()=>{$('biome-color').value=view.displayBiomes.get($('color-biome').value).color;};
function applyEditorColors(biomeColors) {
  config={...config,biomeColors};
  view.setBiomeColors(biomeColors);
  worldText();
  savePreferences();
}
$('biome-color').onchange=()=>{
  const key=$('color-biome').value;
  if (key) applyEditorColors({...config.biomeColors,[key]:$('biome-color').value});
};
$('reset-color').onclick=()=>{
  const key=$('color-biome').value;
  if (!key) return;
  const colors={...config.biomeColors};
  delete colors[key];
  applyEditorColors(colors);
  renderColorEditor();
};
try{
  const info=settings.build;
  if(info){const label=info.type==='calibrated-static'?'完整校准包':info.type==='private-calibrated'?'本地校准包':'基础静态包';$('package-info').textContent=`${info.environment} · ${label}${info.environmentId?' · '+info.environmentId.slice(0,12):''}`;}
}catch{}
if (document.modelContext?.registerTool) {
  const lifecycle = new AbortController();
  window.addEventListener("pagehide", () => lifecycle.abort(), { once: true });
  const tools = [
    {
      name: "read_map_view",
      description: "Read the active seed, dimension and map bounds.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => ({
        seed,
        dimension,
        bounds: view.bounds(),
        structures: view.visibleMarkers().length,
      }),
    },
    {
      name: "navigate_map",
      description:
        "Move the current map to block coordinates without changing the seed.",
      inputSchema: {
        type: "object",
        properties: {
          x: { type: "integer", minimum: -MAP_CENTER_LIMIT, maximum: MAP_CENTER_LIMIT },
          z: { type: "integer", minimum: -MAP_CENTER_LIMIT, maximum: MAP_CENTER_LIMIT },
        },
        required: ["x", "z"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: async (input) => {
        if (
          !input ||
          !Number.isSafeInteger(input.x) ||
          !Number.isSafeInteger(input.z) ||
          Math.abs(input.x) > MAP_CENTER_LIMIT ||
          Math.abs(input.z) > MAP_CENTER_LIMIT
        )
          throw new Error("Invalid coordinates");
        view.goto(input.x, input.z);
        $("goto-x").value = input.x;
        $("goto-z").value = input.z;
        await refreshStructures(view.bounds());
        await new Promise(requestAnimationFrame);
        return { seed, dimension, x: view.x, z: view.z };
      },
    },
  ];
  for (const tool of tools) {
    try {
      Promise.resolve(
        document.modelContext.registerTool(tool, { signal: lifecycle.signal }),
      ).catch(() => {});
    } catch {}
  }
}
