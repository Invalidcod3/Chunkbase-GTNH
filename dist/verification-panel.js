import {mapCoordinateText} from './map-context-menu.js';
import {verifyMapPoint} from './engine/point-verification.js';
import {localizeResourceText} from './resource-names.js';

const descriptions={
  seed:['按当前种子复算','Seed prediction'],
  legacyAsteroid:['按 2.8.4 虚空环境重放。起点被占用时不会生成，附近矿脉可能改变分布。','2.8.4 replay in empty space. A blocked start prevents generation. Nearby veins may change the result.'],
  legacyAsteroidEmpty:['按 2.8.4 重放后没有放置方块。','The 2.8.4 replay placed no blocks.'],
  endAsteroid:['按 2.9.0+ 末地虚空重放。已有方块和相邻星体可能占用部分位置。','2.9.0+ End void replay. Terrain or other asteroids may occupy some positions.'],
  legacyOreTerrain:['结合岩层和洞穴模拟 25 种生成顺序。首项假设西北角先生成，其余按出现次数排序。','Checked rock and caves for 25 possible starting chunks. The first result assumes a northwest start. Others follow in order of frequency.'],
  legacyOreHeights:['缺少方块数据，仅按高度模拟 25 种生成顺序。首项假设西北角先生成，其余按出现次数排序。','Block data unavailable. Estimated 25 starting chunks by height. The first result assumes a northwest start. Others follow in order of frequency.'],
  oreFirstDraw:['当前主世界地形无法核查，仅列出首次抽选。','Overworld terrain verification is unavailable. Showing the first ore draw only.'],
  saved:['存档记录的出生点','Spawn recorded in the save'],
  stairs:['预测的要塞起始楼梯中心','Predicted centre of the starting stairs'],
  logical:['此版本仅保留基地的逻辑起点','This version retains only a logical base start'],
  villageTerrain:['村庄起始区块 · 附近地表站立高度估算','Village start chunk · estimated standing height nearby'],
  rogueTerrain:['',''],
  nodeTerrain:['野生节点 · 高度估算','Wild node · estimated height'],
  meteorTerrain:['陨石中心 · 地形复算','Meteorite centre · terrain replay'],
  puzzleTerrain:['谜题核心 · 地形复算','Puzzle master · terrain replay'],
  slimeTerrain:['岛体基底高度范围','Range of island base heights'],
  templeNode:['遗迹关联节点','Structure-associated node'],
  altarGround:['祭坛地基核查','Altar foundation check'],
  altarMaze:['地基合格 · 按存档样本排序','Suitable ground · ranked by save observations'],
  dungeonWater:['已重放地牢房间并核对地下湖','Replayed the dungeon room and checked underground lakes'],
  dungeonUnresolved:['此区块的前序生成过程尚不能确定','Earlier generation in this chunk could not be resolved'],
  dungeonNoRoom:['已核对该区块的八次地牢生成尝试','Checked the eight dungeon placement attempts in this chunk'],
  landmark:['按地标生成条件复算','Landmark placement check'],
  villageSeed:['按种子和群系推算的村庄起始区块','Village start chunk from seed and biome'],
  rogueSeed:['按种子和群系推算，缺少入口地形核查数据','Seed and biome candidate. Entrance terrain data unavailable.'],
  terrain:['按 25 种首区块情形的出现次数排序（地形估算）','Ranked by estimated frequency across 25 possible first chunks'],
  observed:['按实机首处理区块对照排序','Ranked by in-game first-chunk replays'],
  observedPartial:['按已确认的实机结果排序，部分顺序待核实','Ranked by confirmed in-game replays. Some orders remain unresolved.'],
};

function asteroidSlice(rock,zh) {
  const {minX,maxX,minY,maxY,minZ,maxZ,blocks,materials}=rock;
  const width=maxX-minX+1, depth=maxZ-minZ+1;
  const item=document.createElement('li');
  item.className='asteroid-slice';
  const label=(text,tag='div')=>{
    const element=document.createElement(tag);
    element.textContent=text; item.append(element); return element;
  };
  const total=group=>group.materials.reduce((n,m)=>n+m.count,0);
  const range=r=>'X '+r.minX+'…'+r.maxX+'  Y '+r.minY+'…'+r.maxY+'  Z '+r.minZ+'…'+r.maxZ;
  label((zh?'星体范围':'Body')+' · '+range(rock));
  if (!rock.ores && !rock.small?.ores) { label(zh?'未放置矿石':'No ore placed'); return item; }
  let selected=rock.ores ? rock : rock.small;
  const choices=[];
  if (rock.small) {
    const buttons=label('');
    buttons.className='asteroid-types';
    for (const [group,name] of [[rock,zh?'大矿石':'Large ore'],[rock.small,zh?'小矿石':'Small ore']]) {
      const button=document.createElement('button');
      button.type='button';button.textContent=name+' · '+total(group);
      button.disabled=!group.ores;
      button.onclick=()=>{selected=group;slider.value=group.peakY;draw();};
      buttons.append(button);choices.push([button,group]);
    }
  }
  const extent=label('');
  const readout=label('','output');
  const slider=label('','input');
  slider.type='range';slider.min=minY;slider.max=maxY;slider.value=selected.peakY;
  slider.setAttribute('aria-label',zh?'小行星切片高度':'Asteroid slice height');
  const canvas=label('','canvas');
  canvas.width=width;canvas.height=depth;
  canvas.style.width=Math.min(100,100*width/depth)+'%';
  canvas.setAttribute('aria-label',zh?'俯视切片，上北右东':'Top view, north up and east right');
  const ctx=canvas.getContext('2d');
  const colours=['#101520','#495267','#ffcb65','#57dfcb','#ff819a','#b399ff'];
  const names=[zh?'空气':'Air',rock.small?(zh?'非矿石':'Non-ore'):(zh?'末地石':'End stone'),
    ...materials.map(m=>localizeResourceText(m.name,zh?'zh':'en'))];
  const legend=label('');
  legend.className='asteroid-legend';
  const counts=materials.map((m,i)=>{
    const row=document.createElement('div'),dot=document.createElement('i'),count=document.createElement('span');
    dot.style.background=colours[i+2];row.append(dot,names[i+2],count);legend.append(row);return count;
  });
  const cursor=label('','output');
  const hint=zh?'上北右东 · 指向方块查看坐标':'North up · Point to inspect a block';
  const index=(x,z)=>((Number(slider.value)-minY)*depth+z)*width+x;
  function draw() {
    for (const [button,group] of choices) button.setAttribute('aria-pressed',String(group===selected));
    extent.textContent=(zh?'含矿范围':'Ore')+' · '+range(selected.ores);
    const first=selected===rock?2:2+materials.length;
    const layer=materials.map(()=>0);
    for (let z=0;z<depth;z++) for (let x=0;x<width;x++) {
      const code=blocks[index(x,z)],slot=code-first;
      const visible=slot>=0 && slot<materials.length;
      ctx.fillStyle=colours[visible?slot+2:Math.min(code,1)];ctx.fillRect(x,z,1,1);
      if (visible) layer[slot]++;
    }
    counts.forEach((el,i)=>{el.textContent=layer[i]+' / '+selected.materials[i].count;});
    readout.textContent='Y '+slider.value+' · '+(zh?'本层 / 总矿石 ':'Layer / total ')+layer.reduce((n,v)=>n+v,0)+' / '+total(selected)
      +' · '+(zh?'最多 Y ':'Peak Y ')+selected.peakY;
    cursor.textContent=hint;
  }
  function inspect(e) {
    const r=canvas.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*width/r.width), z=Math.floor((e.clientY-r.top)*depth/r.height);
    if (x>=0 && z>=0 && x<width && z<depth) {
      const code=blocks[index(x,z)],small=code>=2+materials.length;
      const suffix=!rock.small || code<2?'':small?(zh?'（小）':' (small)'):(zh?'（大）':' (large)');
      cursor.textContent=names[small?code-materials.length:code]+suffix+' · '+[minX+x,slider.value,minZ+z].join(', ');
    }
  }
  canvas.onpointermove=canvas.onpointerdown=inspect;
  slider.oninput=draw;draw();
  return item;
}

export function createVerificationPanel(panel,view,{request,copy,getWorld,getLanguage,markerName,markerIcon}) {
  const closeButton=panel.querySelector('button.close'),list=panel.querySelector('ol');
  const status=panel.querySelector('.verification-status'),target=panel.querySelector('.verification-target');
  const copyActions=panel.querySelector('template');
  const cache=new Map();
  let active,pending;

  function position() {
    if(!active)return;
    const {x,y}=view.screen(active.anchor.x,active.anchor.z);
    panel.hidden=x<0 || x>view.width || y<0 || y>view.height;
    if(panel.hidden)return;

    // CSS pixels, relative to the canvas and panel's common map container.
    const edge=8, clearance=24; // Leave a gap around icons up to 32px wide.
    const width=panel.offsetWidth;
    let left=x+clearance, top, maxHeight=view.height-2*edge;
    if(left+width>view.width-edge)left=x-clearance-width;
    if(left>=edge) {
      panel.style.maxHeight=maxHeight+'px';
      top=y-panel.offsetHeight/2;
    } else {
      // On narrow maps neither side may fit. Keep the icon clear vertically.
      const above=y-clearance-edge, below=view.height-y-clearance-edge;
      maxHeight=Math.max(above,below,0);
      panel.style.maxHeight=maxHeight+'px';
      left=Math.min(view.width-edge-width,Math.max(edge,x-width/2));
      top=below>=above?y+clearance:y-clearance-panel.offsetHeight;
    }
    top=Math.max(edge,Math.min(top,view.height-edge-panel.offsetHeight));
    panel.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
  }
  new ResizeObserver(position).observe(panel);

  function overlay(points) {
    view.verificationMarkers=points;
    view.dirty=true;
  }
  function appendCopyActions(item,name,coordinates,command,zh,display=coordinates) {
    const actions=copyActions.content.cloneNode(true);
    for(const button of actions.querySelectorAll('button')) {
      const teleport=button.dataset.copy==='tp';
      const label=teleport?(zh?'复制 TP 指令':'Copy TP command'):(zh?'复制坐标':'Copy coordinates');
      button.title=label;
      button.setAttribute('aria-label',label+' · '+name+' · '+display);
      button.onclick=()=>copy(teleport?command:coordinates);
    }
    item.append(actions);
  }
  function render() {
    if(!active)return;
    const zh=getLanguage()==='zh', {marker,result,error}=active;
    closeButton.ariaLabel=zh?'关闭核查结果':'Close verification results';
    target.textContent=markerName(marker)+' · '+mapCoordinateText(marker);
    list.replaceChildren();
    const displaced=[];
    if(error)status.textContent=(zh?'核查失败：':'Verification failed: ')+error;
    else if(result===null)status.textContent=zh?'当前数据包缺少该点的核查数据':'Point verification data is unavailable for this pack.';
    else if(!result)status.textContent=zh?'正在核查…':'Checking…';
    else {
      status.textContent=(descriptions[result.basis]??descriptions.seed)[zh?0:1];
      if(result.supplementalCount) {
        const n=result.supplementalCount;
        const source={
          deadrock:['死岩分布','deadrock distribution'],
          soil:['表土厚度估算','estimated topsoil depth'],
          deadrockAndSoil:['死岩分布和表土厚度估算','deadrock distribution and estimated topsoil depth'],
        }[result.supplementalSource]??['逐格试放','block-by-block placement'];
        status.textContent=zh ? `按 25 种首区块情形估算，末尾 ${n} 项由${source[0]}补充`
          : `Estimated across 25 possible first chunks, with ${n} additional ${n===1?'outcome':'outcomes'} from ${source[1]}.`;
      }
      const hasCandidate=result.options.some(point=>point!==null);
      for(const [index,point] of result.options.entries()) {
        const count=result.orderCounts?.[index];
        const item=document.createElement('li');
        const row=document.createElement(point?'button':'span');
        item.append(row);
        if(point) {
          row.type='button';
          row.className='verification-locate';
          const src=markerIcon(point);
          if(src){const icon=document.createElement('img');icon.src=src;icon.alt='';row.append(icon);}
          const name=document.createElement('span'),coords=document.createElement('span');
          name.textContent=markerName(point);coords.textContent=mapCoordinateText(point);
          if(result.asteroid)name.textContent=zh?'生成起点':'Start';
          if(count)coords.textContent='Y '+point.candidateMinY+'–'+point.candidateMaxY+' · '+count+'/25';
          if(point.yRange)coords.textContent+=' · Y '+point.yRange.join('–');
          if(Number.isInteger(point.groundY))coords.textContent+=(zh?' · 约 Y ':' · approx. Y ')+point.groundY;
          coords.className='verification-coordinates';row.append(name,coords);
          row.title=zh?'在地图上定位':'Locate on map';
          row.onclick=()=>{active.anchor=point;view.goto(point.x,point.z);};
          appendCopyActions(item,name.textContent,mapCoordinateText(point),mapCoordinateText(point,true),zh,count?mapCoordinateText(point):coords.textContent);
          if(active.mode==='STRUCTURE' && (point.x!==marker.x || point.z!==marker.z))displaced.push(point);
        } else if(result.basis==='dungeonWater')row.textContent=zh?'加载顺序未知，刷怪笼可能被地下湖覆盖':'Unknown load order · underground lake may overwrite spawner';
        else if(result.basis==='dungeonNoRoom')row.textContent=zh?'本次重放未找到房间':'No room found in this replay';
        else if(hasCandidate)row.textContent=zh?(result.supplementalSource?'可能未生成':'概率不刷新'):'May not generate';
        else row.textContent=zh?'不刷新':'Does not generate';
        if(!point && count)row.textContent=(zh?'未生成':'No vein')+' · '+count+'/25';
        list.append(item);
      }
      if(result.asteroid)list.append(asteroidSlice(result.asteroid,zh));
      if(result.basis==='dungeonWater' && Array.isArray(result.chests))for(const chest of result.chests) {
        const item=document.createElement('li'),info=document.createElement('span');
        const state=chest.retained ? (zh?'地下湖未覆盖':'outside checked lakes') : (zh?'存留未定':'retention uncertain');
        const name=zh?'箱子':'Chest',coordinates=[chest.x,chest.y,chest.z];
        info.textContent=name+' · '+coordinates.join(', ')+' · '+state;
        item.append(info);
        appendCopyActions(item,name,coordinates.join(', '),'/tp '+coordinates.join(' '),zh);
        list.append(item);
      }
    }
    status.hidden=!status.textContent;
    overlay(displaced);
    position();
  }
  function close({cancel=false,focus=false}={}) {
    if(cancel && pending){pending.controller.abort();pending=null;}
    if(!active)return;
    active=null;panel.hidden=true;list.replaceChildren();overlay([]);
    if(focus)view.canvas.focus({preventScroll:true});
  }
  function reset() {close({cancel:true});cache.clear();}
  async function open(marker) {
    const world=getWorld(),mode=view.markerMode;
    const key=JSON.stringify([String(world.seed),world.dimension,mode,marker.kind,marker.subtype,marker.id,marker.x,marker.y,marker.z,marker.source]);
    if(pending && pending.key!==key){pending.controller.abort();pending=null;}
    active={key,marker,anchor:marker,mode,result:cache.get(key)};
    render();closeButton.focus({preventScroll:true});
    if(active.result || pending?.key===key)return;
    const controller=new AbortController();
    pending={key,controller};
    try {
      const result=await verifyMapPoint(request,world,marker,mode,controller.signal);
      if(controller.signal.aborted)return;
      if(result && result.basis!=='oreFirstDraw' && result.basis!=='legacyOreHeights'){
        // A slice includes the entire cropped block volume.
        if(cache.size>=64)cache.delete(cache.keys().next().value);
        cache.set(key,result);
      }
      if(active?.key===key){active.result=result;render();}
    } catch(error) {
      if(!controller.signal.aborted && active?.key===key){active.error=error.message;render();}
    } finally {
      if(pending?.controller===controller)pending=null;
    }
  }
  closeButton.onclick=()=>close({focus:true});
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close({focus:true});}
  });
  return {open,close,reset,render,position};
}
