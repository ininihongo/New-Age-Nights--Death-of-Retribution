// UI preferences only. Never add layout state to a realm or network frame.
export const LAYOUT_KEY='nan-interface-layout-v1';
const clamp=n=>Math.min(1,Math.max(0,n));
const finitePair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const limit=128, gap=3;
export function readLayoutPositions(value){
 const clean=Object.create(null);
 if(value&&typeof value==='object'&&!Array.isArray(value))
  for(const [key,pos] of Object.entries(value).slice(0,limit))if(/^[a-z][a-zA-Z0-9-]{0,47}$/.test(key)&&finitePair(pos))
   clean[key]=pos.map(clamp);
 return clean;
}
export function layoutArea(view,rect,[t,r,b,l]){
 const x=view.left+l+gap,y=view.top+t+gap;
 return {x,y,w:Math.max(0,view.right-r-gap-x-rect.width),h:Math.max(0,view.bottom-b-gap-y-rect.height)};
}
export function installLayoutEditor({viewport,dialog,targets,toggles,reset,canEdit,onToggle=()=>{}}){
 const load=()=>{try{return readLayoutPositions(JSON.parse(localStorage.getItem(LAYOUT_KEY)));}catch{return readLayoutPositions(null);}};
 let positions=load(),changed=new Set(),clearAll=false;
 function save(){
  if(!clearAll&&!changed.size)return;
  const merged=clearAll?readLayoutPositions(null):load();
  for(const k of changed){if(positions[k])merged[k]=positions[k];else delete merged[k];}
  for(const k of Object.keys(merged).slice(0,Math.max(0,Object.keys(merged).length-limit)))delete merged[k];
  try{localStorage.setItem(LAYOUT_KEY,JSON.stringify(merged));}catch{}
  changed.clear();clearAll=false;
 }
 window.addEventListener('storage',e=>{
  if(e.key!==LAYOUT_KEY&&e.key!==null)return;
  const newer=load();
  for(const k of changed){if(positions[k])newer[k]=positions[k];else delete newer[k];}
  positions=newer;invalidate();
 });
 const list=[];
 const probe=document.createElement('div');probe.className='layout-safe-probe';probe.setAttribute('aria-hidden','true');viewport.append(probe);
 const keys=()=>list;
 let active=false,selected=null,drag=null,frame=0,padArmed=false;
 const keyFor=p=>p.el===dialog?'sheet-'+(/^[a-z][a-zA-Z0-9-]{0,39}$/.test(dialog.dataset.sheet??'')?dialog.dataset.sheet:'default'):p.id;
 const visible=p=>p.el.getClientRects().length>0&&(!dialog.open||dialog.hasAttribute('data-sheet-minimized')||dialog.hasAttribute('data-modeless')||p.el===dialog);
 const panels=()=>keys().filter(visible);
 const zoomedViewport=()=>document.documentElement.dataset.playVisualZoom==='true'?window.visualViewport:null;
 function area(p,rect){
  const visual=zoomedViewport();
  const border=p.el!==dialog?viewport.getBoundingClientRect():visual?{
   left:visual.offsetLeft,top:visual.offsetTop,right:visual.offsetLeft+visual.width,bottom:visual.offsetTop+visual.height,
  }:{left:0,top:0,right:document.documentElement.clientWidth,bottom:document.documentElement.clientHeight};
  const st=getComputedStyle(probe);
  const scale=visual?.scale||1;
  const safe=[st.paddingTop,st.paddingRight,st.paddingBottom,st.paddingLeft].map(v=>(parseFloat(v)||0)/scale);
  if(!visual)return layoutArea(border,rect,safe);
  // Retain as much of the safe inset as will actually fit. A broad/tall sheet
  // must not clip its close button just because it has a saved edge position.
  const availableX=Math.max(0,border.right-border.left-rect.width),availableY=Math.max(0,border.bottom-border.top-rect.height);
  const insetX=Math.min(availableX/2,safe[3]+gap/scale),insetY=Math.min(availableY/2,safe[0]+gap/scale);
  return {x:border.left+insetX,y:border.top+insetY,
   w:Math.max(0,availableX-insetX-Math.min(availableX/2,safe[1]+gap/scale)),
   h:Math.max(0,availableY-insetY-Math.min(availableY/2,safe[2]+gap/scale))};
 }
 function apply(p){
  if(!p.el.getClientRects().length)return;
  const pos=positions[keyFor(p)];
  p.el.toggleAttribute('data-layout-custom',!!pos);
  if(!pos){p.el.style.removeProperty('translate');p.dx=p.dy=0;return;}
  const rect=p.el.getBoundingClientRect(),v=area(p,rect);
  // Non-dialog panels live inside the counter-scaled game shell. Their
  // saved percentage stays unchanged; only their CSS-pixel translate grows.
  // A top-layer dialog's own transform does not also scale its translate.
  const scale=p.el===dialog?1:zoomedViewport()?.scale||1;
  p.dx+=(v.x+pos[0]*v.w-rect.left)*scale;
  p.dy+=(v.y+pos[1]*v.h-rect.top)*scale;
  p.el.style.translate=p.dx+'px '+p.dy+'px';
 }
 function refresh(){
  frame=0;
  for(const p of keys())apply(p);
  if(active&&!panels().includes(selected))choose(panels()[0]??null);
 }
 function invalidate(){if(!frame)frame=requestAnimationFrame(refresh);}
 function choose(p){
  if(selected)delete selected.el.dataset.layoutSelected;
  selected=p;
  if(p&&active)p.el.dataset.layoutSelected='true';
 }
 function move(p,x,y){
  const rect=p.el.getBoundingClientRect(),v=area(p,rect),k=keyFor(p);
  const a=v.w?clamp((x-v.x)/v.w):positions[k]?.[0]??.5;
  const b=v.h?clamp((y-v.y)/v.h):positions[k]?.[1]??.5;
  changed.add(k);positions[k]=[a,b];apply(p);
 }
 function nudge(p,x,y){
  if(!p||(!x&&!y))return;
  const r=p.el.getBoundingClientRect();move(p,r.left+x,r.top+y);
 }
 function release(){
  if(!drag)return;
  const {button,ident}=drag;drag=null;
  if(button.hasPointerCapture?.(ident))button.releasePointerCapture(ident);
  save();
 }
 const obs=new ResizeObserver(invalidate);obs.observe(viewport);
 for(const [el,id] of targets){
  if(!el)continue;
  const p={el,id,dx:0,dy:0};list.push(p);obs.observe(el);el.dataset.layoutPanel=id;
 }
 const panelFor=target=>list.find(p=>target?.closest?.('[data-layout-panel]')===p.el);
 const layoutControl=target=>[...toggles,reset].some(b=>b?.contains(target));
 const suppress=e=>{e.preventDefault();e.stopImmediatePropagation();};
 // Take the gesture before any input, button, dropdown or summary can act.
 // Capture on the whole panel, not a narrow handle or a scrollable child.
 document.addEventListener('pointerdown',e=>{
  if(!active||layoutControl(e.target))return;
  const p=panelFor(e.target);suppress(e);
  if(!p||!visible(p)||e.button!==0||drag)return;
  choose(p);
  const r=p.el.getBoundingClientRect();drag={button:p.el,ident:e.pointerId,p,ox:e.clientX-r.left,oy:e.clientY-r.top};
  try{p.el.setPointerCapture(e.pointerId);}catch{}
 },true);
 document.addEventListener('pointermove',e=>{
  if(!active||drag?.ident!==e.pointerId)return;
  suppress(e);move(drag.p,e.clientX-drag.ox,e.clientY-drag.oy);
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(active&&drag?.ident===e.pointerId){suppress(e);release();}
 },true);
 for(const type of ['click','auxclick','dblclick','contextmenu','submit','change','beforeinput','wheel'])
  document.addEventListener(type,e=>{if(active&&!layoutControl(e.target))suppress(e);},{capture:true,passive:false});
 document.addEventListener('focusin',e=>{if(active){const p=panelFor(e.target);if(p)choose(p);}});
 const watch=new MutationObserver(invalidate);
 watch.observe(dialog,{attributes:true,attributeFilter:['open','data-sheet']});
 window.addEventListener('resize',invalidate);
 watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-play-visual-zoom']});
 window.visualViewport?.addEventListener('resize',invalidate);
 window.visualViewport?.addEventListener('scroll',()=>{if(zoomedViewport())invalidate();});
 document.addEventListener('fullscreenchange',invalidate);
 function set(on,source=null){
  if((on&&!canEdit())||active===on)return;
  release();active=on;padArmed=false;
  document.body.classList.toggle('layout-editing',active);
  for(const b of toggles){b.setAttribute('aria-pressed',String(active));b.title=active?'Lock interface layout':'Move interface panels';}
  if(reset)reset.hidden=!active;
  const preferred=panels().find(p=>source&&p.el.contains(source));
  choose(active?(preferred??panels()[0]??null):null);
  if(!active)save();
  onToggle(active);
  invalidate();
 }
 for(const b of toggles)b.addEventListener('click',()=>set(!active,b));
 reset?.addEventListener('click',()=>{positions=readLayoutPositions(null);changed.clear();clearAll=true;save();refresh();});
 window.addEventListener('pagehide',save);
 const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 return {active:()=>active,lock:()=>set(false),sync(){for(const p of list)apply(p);},syncDialog(){const p=list.find(p=>p.el===dialog);if(p)apply(p);invalidate();},
  key(e){
   if(!e.synthetic&&e.key==='F8'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&canEdit()){
    e.preventDefault();if(!e.repeat)set(!active,e.target);return true;
   }
   if(!active)return false;
   if(e.key==='Escape'){e.preventDefault();set(false);return true;}
   if(arrows[e.key]){
    e.preventDefault();nudge(selected,...arrows[e.key].map(x=>x*(e.shiftKey?28:9)));save();
   }
   if(e.key!=='Tab'&&!(layoutControl(e.target)&&[' ','Enter'].includes(e.key)))e.preventDefault();
   return true; // Tab can choose a panel, but not activate its contents.
  },
  pad(state,dt,pad){
   if(!active)return false;
   if(state.pushed(pad.back)||state.pushed(pad.menu)||state.pushed(pad.accept)){set(false);return true;}
   const available=panels();let i=available.indexOf(selected);
   if(i<0||state.pushed(pad.zoomOut)||state.pushed(pad.zoomIn)){
    if(i<0)i=0;else i=(i+(state.pushed(pad.zoomOut)?-1:1)+available.length)%available.length;
    choose(available[i]??null);
   }
   if(state.pushed(pad.inventory)&&selected){const k=keyFor(selected);changed.add(k);delete positions[k];apply(selected);save();}
   const [x,y]=state.move;
   const dx=Number(state.down(pad.right))-Number(state.down(pad.left)),dy=Number(state.down(pad.down))-Number(state.down(pad.up));
   if(!x&&!y&&!dx&&!dy)padArmed=true;
   if(padArmed)nudge(selected,(dx||x)*320*dt,(dy||y)*320*dt);
   return true;
  }
 };
}
