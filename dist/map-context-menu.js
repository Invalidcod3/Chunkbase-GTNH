import {markerTypeKey} from './engine/catalog.js';

const heightKinds = new Set(['ASTEROID_SMALL','ASTEROID_VEIN','VANILLA_SPAWNER_DUNGEON',
  'RWG2_NETHER_PORTAL','RWG2_TWILIGHT_PORTAL','RWG2_UNLIT_TWILIGHT_PORTAL',
  'RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME','WORLD_SPAWN','THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR','LOOTGAMES_DUNGEON','LOOTGAMES_DUNGEON_NORMAL','AE2_METEORITE']);

export function mapCoordinateText(point, teleport = false) {
  const x = Math.floor(point.x), z = Math.floor(point.z);
  const key = markerTypeKey(point);
  let y;
  if (Number.isInteger(point.y) && (heightKinds.has(key) || (key?.startsWith('END_') && key.endsWith('_ASTEROID')))) y = point.y;
  else if (key === 'VANILLA_SPAWNER_DUNGEON' && /^\d{1,3}$/.test(point.subtype) && Number(point.subtype) <= 255) y = Number(point.subtype);
  if (teleport) return `/tp ${x} ${y ?? '~'} ${z}`;
  return y === undefined ? `${x}, ${z}` : `${x}, ${y}, ${z}`;
}

export function createMapContextMenu(menu, view, {copy, reload, verify, getLanguage}) {
  const title = menu.querySelector('strong');
  const image = menu.querySelector('img');
  const symbol = menu.querySelector('.ui-icon');
  const verification = menu.querySelector('[data-verification]');
  const freeze = menu.querySelector('[data-action="freeze"]');
  let current;

  function setHeading(name, src, color) {
    title.textContent = name;
    symbol.hidden = !!src;
    symbol.style.color = color || '';
    image.hidden = !src;
    if (src) image.src = src;
  }
  function close(restoreFocus = false) {
    if (!current) return;
    current.controller.abort();
    current = null;
    menu.hidden = true;
    if (restoreFocus) view.canvas.focus({preventScroll:true});
  }
  function position(clientX, clientY) {
    const {width,height} = menu.getBoundingClientRect();
    const edge = 8, right = document.documentElement.clientWidth - edge, bottom = window.innerHeight - edge;
    menu.style.left = Math.max(edge, clientX + width <= right ? clientX : clientX - width) + 'px';
    menu.style.top = Math.max(edge, clientY + height <= bottom ? clientY : clientY - height) + 'px';
  }
  function open({clientX, clientY, point, marker, name, src, color}) {
    close();
    const controller = new AbortController();
    current = {point, target:marker ?? point, controller, clientX, clientY};
    const zh = getLanguage() === 'zh';
    verification.hidden = !marker || marker.kind==='VANILLA_SPAWNER_DUNGEON';
    freeze.querySelector('span').textContent = zh ? (view.frozen ? '恢复渲染' : '冻结渲染') : (view.frozen ? 'Resume rendering' : 'Freeze rendering');
    freeze.querySelector('use').setAttribute('href','./assets/ui/map-actions.svg#'+(view.frozen ? 'resume' : 'pause'));
    setHeading(name, src, color);
    menu.hidden = false;
    position(clientX, clientY);
    menu.querySelector('button').focus({preventScroll:true});
    return controller.signal;
  }
  menu.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!current || !button || button.disabled) return;
    const {target,point} = current;
    close(true);
    switch (button.dataset.action) {
      case 'verify': if (!verification.hidden) verify(target); break;
      case 'copy': copy(mapCoordinateText(target)); break;
      case 'tp': copy(mapCoordinateText(target, true)); break;
      case 'in':
      case 'out': {
        const anchor = view.screen(point.x, point.z);
        view.zoom(button.dataset.action === 'in' ? -1 : 1, anchor.x, anchor.y);
        break;
      }
      case 'origin': view.goto(0, 0); break;
      case 'reload': reload(); break;
      case 'freeze': view.setFrozen(!view.frozen); break;
    }
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab') { close(true); return; }
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    const rows = [...menu.querySelectorAll('button:enabled')].filter(row=>!row.closest('[hidden]'));
    const i = rows.indexOf(document.activeElement);
    const index = {ArrowDown:(i+1)%rows.length, ArrowUp:(i+rows.length-1)%rows.length, Home:0, End:rows.length-1}[event.key];
    if (index !== undefined) { event.preventDefault(); rows[index].focus(); }
  });
  menu.addEventListener('contextmenu', event => event.preventDefault());
  const dismissOutside = event => { if (current && !menu.contains(event.target)) close(); };
  document.addEventListener('pointerdown', dismissOutside, true);
  document.addEventListener('focusin', dismissOutside);
  window.addEventListener('resize', () => close());
  window.addEventListener('blur', () => close());
  return {open,close,refreshMarkerIcon(icon) {
    if (!current?.target.kind) return;
    const src = icon(current.target);
    if (!src) return;
    setHeading(title.textContent,src);
    position(current.clientX,current.clientY);
  },updateBiome(name,color) {
    if (!current) return;
    setHeading(name, null, color);
    position(current.clientX,current.clientY);
  }};
}
