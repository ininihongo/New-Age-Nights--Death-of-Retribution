// UI preferences only. Never add layout state to a realm or network frame.
export const LAYOUT_KEY='nan-interface-layout-v1';
const within=(n,min,max)=>Math.min(max,Math.max(min,n));
const clamp=n=>within(n,0,1);
const limit=128, gap=3, maxSize=16384;
const validSize=n=>n===null||(Number.isFinite(n)&&n>0);
const compactSheetMedia='(pointer:coarse) and (max-width:1000px),(max-width:760px),(max-height:420px)';
export const isCompactHudSheet=el=>el.matches('[data-character-window]:not([data-sheet=skills]),[data-sheet=physicalPack]')&&matchMedia(compactSheetMedia).matches;
const minimumSizes={
 hero:[156,128],world:[115,44],abilities:[100,82],zoom:[88,76],actions:[146,78],
 chat:[214,104],tutorial:[182,100],field:[225,110],notices:[140,38],patch:[150,46],
 dialog:[260,140],minimizedMenus:[56,43],hands:[224,54],invites:[210,110],marketStall:[220,96],
};
export function readLayoutPositions(value){
 const clean=Object.create(null);
 if(value&&typeof value==='object'&&!Array.isArray(value))
  for(const [key,pos] of Object.entries(value).slice(0,limit)){
   if(!/^[a-z][a-zA-Z0-9-]{0,47}$/.test(key)||!Array.isArray(pos)||
      ![2,4].includes(pos.length)||!Number.isFinite(pos[0])||!Number.isFinite(pos[1]))continue;
   const row=[clamp(pos[0]),clamp(pos[1])],w=pos[2],h=pos[3];
   if(pos.length===4&&validSize(w)&&validSize(h)&&(w!==null||h!==null))
    row.push(w===null?null:Math.min(maxSize,w),h===null?null:Math.min(maxSize,h));
   clean[key]=row;
  }
 return clean;
}
export function layoutArea(view,rect,[t,r,b,l]){
 const x=view.left+l+gap,y=view.top+t+gap;
 return {x,y,w:Math.max(0,view.right-r-gap-x-rect.width),h:Math.max(0,view.bottom-b-gap-y-rect.height)};
}
// Take an inside-edge hit; leave the interior draggable even on narrow strips.
export function resizeEdge(rect,x,y,touch=false,scale=1){
 if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return '';
 const grip=(touch?24:10)/scale,w=Math.min(grip,rect.width*.26),h=Math.min(grip,rect.height*.26);
 const v=y-rect.top<=h?'n':rect.bottom-y<=h?'s':'';
 const u=x-rect.left<=w?'w':rect.right-x<=w?'e':'';
 return v+u;
}
export function resizedLayoutRect(rect,edge,dx,dy,box,[minW,minH]){
 const adjust=(start,end,delta,lo,hi,min,negative,positive)=>{
  if(!negative&&!positive)return [start,end];
  min=Math.min(min,Math.max(0,hi-lo));
  if(negative){
   end=within(end,lo+min,hi);
   return [within(start+delta,lo,end-min),end];
  }
  start=within(start,lo,hi-min);
  return [start,within(end+delta,start+min,hi)];
 };
 const [left,right]=adjust(rect.left,rect.right,dx,box.left,box.right,minW,edge.includes('w'),edge.includes('e'));
 const [top,bottom]=adjust(rect.top,rect.bottom,dy,box.top,box.bottom,minH,edge.includes('n'),edge.includes('s'));
 return {left,top,width:right-left,height:bottom-top};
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
 let active=false,selected=null,drag=null,frame=0,padArmed=false,padDirty=false,cursorPanel=null;
 const keyFor=p=>p.el===dialog?dialog.hasAttribute('data-character-window')?'sheet-pack':'sheet-'+(/^[a-z][a-zA-Z0-9-]{0,39}$/.test(dialog.dataset.sheet??'')?dialog.dataset.sheet:'default'):p.id;
 const visible=p=>p.el.getClientRects().length>0&&(!dialog.open||dialog.hasAttribute('data-sheet-minimized')||dialog.hasAttribute('data-modeless')||p.el===dialog);
 const panels=()=>keys().filter(visible);
 const zoomedViewport=()=>document.documentElement.dataset.playVisualZoom==='true'?window.visualViewport:null;
 const fillsCompactSheet=p=>p.el===dialog&&isCompactHudSheet(dialog);
 const folded=p=>p.el.hasAttribute('data-hud-minimized')||p.el.hasAttribute('data-sheet-minimized')||(p.el.tagName==='DETAILS'&&!p.el.open);
 const sizeScale=()=>zoomedViewport()?.scale||1;
 const canResize=p=>!folded(p)&&(p.el!==dialog||dialog.hasAttribute('data-modeless'));
 function boundary(p){
  const visual=zoomedViewport()||(fillsCompactSheet(p)&&window.visualViewport)||null;
  const border=p.el!==dialog?viewport.getBoundingClientRect():visual?{
   left:visual.offsetLeft,top:visual.offsetTop,right:visual.offsetLeft+visual.width,bottom:visual.offsetTop+visual.height,
  }:{left:0,top:0,right:document.documentElement.clientWidth,bottom:document.documentElement.clientHeight};
  const st=getComputedStyle(probe);
  const scale=visual?.scale||1;
  const safe=[st.paddingTop,st.paddingRight,st.paddingBottom,st.paddingLeft].map(v=>(parseFloat(v)||0)/scale);
  return {border,safe,scale,visual};
 }
 function safeBox({border,safe,scale}){
  const [t,r,b,l]=safe.map(v=>v+gap/scale);
  const left=border.left+l,top=border.top+t;
  return {left,top,right:Math.max(left+1,border.right-r),bottom:Math.max(top+1,border.bottom-b)};
 }
 function area(rect,{border,safe,scale,visual}){
  if(!visual)return layoutArea(border,rect,safe);
  // Retain as much of the safe inset as will actually fit. A broad/tall sheet
  // must not clip its close button just because it has a saved edge position.
  const availableX=Math.max(0,border.right-border.left-rect.width),availableY=Math.max(0,border.bottom-border.top-rect.height);
  const insetX=Math.min(availableX/2,safe[3]+gap/scale),insetY=Math.min(availableY/2,safe[0]+gap/scale);
  return {x:border.left+insetX,y:border.top+insetY,
   w:Math.max(0,availableX-insetX-Math.min(availableX/2,safe[1]+gap/scale)),
   h:Math.max(0,availableY-insetY-Math.min(availableY/2,safe[2]+gap/scale))};
 }
 // Clamp the applied size without overwriting the player's original size
 // simply because the screen is now narrower or shorter.
 function sizeAxis(el,axis,wanted,min,max){
  const sized=Number.isFinite(wanted),attr='data-layout-'+axis,property='--layout-'+axis;
  el.toggleAttribute(attr,sized);
  if(!sized){el.style.removeProperty(property);return;}
  const value=within(wanted,Math.min(min,max),max)+'px';
  if(el.style.getPropertyValue(property)!==value)el.style.setProperty(property,value);
 }
 function apply(p,limits=null){
  if(!p.el.getClientRects().length)return;
  const pos=positions[keyFor(p)],sized=canResize(p)&&pos?.length===4;
  p.el.toggleAttribute('data-layout-custom',!!pos);
  if(sized){
   limits??=boundary(p);const box=safeBox(limits);
   sizeAxis(p.el,'width',pos[2],p.min[0],(box.right-box.left)*limits.scale);
   sizeAxis(p.el,'height',pos[3],fillsCompactSheet(p)?Math.max(p.min[1],188):p.min[1],(box.bottom-box.top)*limits.scale);
  }else{
   if(p.el.hasAttribute('data-layout-width'))sizeAxis(p.el,'width',null);
   if(p.el.hasAttribute('data-layout-height'))sizeAxis(p.el,'height',null);
  }
  if(!pos){p.el.style.removeProperty('translate');p.dx=p.dy=0;return;}
  limits??=boundary(p);
  const rect=p.el.getBoundingClientRect(),v=area(rect,limits);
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
 function move(p,x,y,limits=null){
  limits??=boundary(p);
  const k=keyFor(p),previous=positions[k],v=area(p.el.getBoundingClientRect(),limits);
  const a=v.w?clamp((x-v.x)/v.w):previous?.[0]??.5;
  const b=v.h?clamp((y-v.y)/v.h):previous?.[1]??.5;
  changed.add(k);positions[k]=[a,b,...(previous?.slice(2)??[])];apply(p,limits);
 }
 function resize(p,rect,edge,dx,dy){
  if(!canResize(p))return;
  const k=keyFor(p),limits=boundary(p),box=safeBox(limits),scale=limits.scale;
  const min=fillsCompactSheet(p)?[p.min[0],Math.max(p.min[1],188)]:p.min;
  const next=resizedLayoutRect(rect,edge,dx,dy,box,min.map(n=>n/scale));
  const old=positions[k]??[.5,.5],w=/[ew]/.test(edge)?next.width*scale:old[2]??null;
  const h=/[ns]/.test(edge)?next.height*scale:old[3]??null;
  const v=area(next,limits);
  positions[k]=[v.w?clamp((next.left-v.x)/v.w):old[0],v.h?clamp((next.top-v.y)/v.h):old[1],w,h];
  changed.add(k);apply(p,limits);
 }
 function resizeSelected(dx,dy){
  if(selected&&(dx||dy))resize(selected,selected.el.getBoundingClientRect(),(dy?'s':'')+(dx?'e':''),dx,dy);
 }
 function cursor(p,edge){
  if(cursorPanel&&cursorPanel!==p)delete cursorPanel.el.dataset.layoutEdge;
  if(p){
   if(edge){if(p.el.dataset.layoutEdge!==edge)p.el.dataset.layoutEdge=edge;}
   else if(p.el.dataset.layoutEdge)delete p.el.dataset.layoutEdge;
  }
  cursorPanel=p;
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
 const watch=new MutationObserver(invalidate);
 function register(el,id){
  if(!el||list.some(p=>p.el===el||p.id===id))return;
  const p={el,id,min:minimumSizes[id]??[120,44],dx:0,dy:0};list.push(p);obs.observe(el);el.dataset.layoutPanel=id;
  if(el.tagName==='DETAILS')watch.observe(el,{attributes:true,attributeFilter:['open']});
  invalidate();
 }
 for(const [el,id] of targets)register(el,id);
 const panelFor=target=>list.find(p=>target?.closest?.('[data-layout-panel]')===p.el);
 const layoutControl=target=>[...toggles,reset].some(b=>b?.contains(target));
 const suppress=e=>{e.preventDefault();e.stopImmediatePropagation();};
 // Take the gesture before any input, button, dropdown or summary can act.
 // Capture throughout the panel; the inside moves it and the edge resizes it.
 document.addEventListener('pointerdown',e=>{
  if(!active||layoutControl(e.target))return;
  const p=panelFor(e.target);suppress(e);
  if(!p||!visible(p)||e.button!==0||drag)return;
  choose(p);
  const rect=p.el.getBoundingClientRect();
  const edge=canResize(p)?resizeEdge(rect,e.clientX,e.clientY,e.pointerType==='touch',sizeScale()):'';
  cursor(p,edge);drag={button:p.el,ident:e.pointerId,p,rect,edge,x:e.clientX,y:e.clientY,moved:false};
  try{p.el.setPointerCapture(e.pointerId);}catch{}
 },true);
 document.addEventListener('pointermove',e=>{
  if(!active)return;
  if(!drag){
   if(e.pointerType!=='touch'){
    const p=layoutControl(e.target)?null:panelFor(e.target);
    cursor(p,p&&canResize(p)?resizeEdge(p.el.getBoundingClientRect(),e.clientX,e.clientY,false,sizeScale()):'');
   }
   return;
  }
  if(drag.ident!==e.pointerId)return;
  suppress(e);const {p,rect,edge,x,y}=drag,dx=e.clientX-x,dy=e.clientY-y;
  if(!drag.moved&&Math.hypot(dx,dy)<2)return;
  drag.moved=true;
  if(edge)resize(p,rect,edge,dx,dy);else move(p,rect.left+dx,rect.top+dy);
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(active&&drag?.ident===e.pointerId){suppress(e);release();}
 },true);
 for(const type of ['click','auxclick','dblclick','contextmenu','submit','change','beforeinput','wheel'])
  document.addEventListener(type,e=>{if(active&&!layoutControl(e.target))suppress(e);},{capture:true,passive:false});
 document.addEventListener('focusin',e=>{if(active){const p=panelFor(e.target);if(p)choose(p);}});
 watch.observe(dialog,{attributes:true,attributeFilter:['open','data-sheet','data-character-window','data-modeless','data-sheet-minimized']});
 window.addEventListener('resize',invalidate);
 watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-play-visual-zoom']});
 window.visualViewport?.addEventListener('resize',invalidate);
 window.visualViewport?.addEventListener('scroll',()=>{if(zoomedViewport()||dialog.open&&isCompactHudSheet(dialog))invalidate();});
 document.addEventListener('fullscreenchange',invalidate);
 function set(on,source=null){
  if((on&&!canEdit())||active===on)return;
  release();active=on;padArmed=false;padDirty=false;cursor(null,'');
  document.body.classList.toggle('layout-editing',active);
  for(const b of toggles){b.setAttribute('aria-pressed',String(active));b.title=active?'Lock interface layout':'Move and resize interface panels';}
  if(reset)reset.hidden=!active;
  const preferred=panels().find(p=>source&&p.el.contains(source));
  choose(active?(preferred??panels()[0]??null):null);
  if(!active)save();
  onToggle(active);
  invalidate();
 }
 for(const b of toggles){
  // A touch can finish a captured move without producing a compatibility
  // click. Toggle on a real touch release, and ignore its later native click.
  let press=null,lastTouch=-Infinity;
  b.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||press!==null||e.button!==0)return;
   press={id:e.pointerId,x:e.clientX,y:e.clientY};lastTouch=performance.now();
   try{b.setPointerCapture(e.pointerId);}catch{}
  });
  b.addEventListener('pointermove',e=>{
   if(e.pointerId===press?.id&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)press=null;
  });
  b.addEventListener('pointerup',e=>{
   if(e.pointerId!==press?.id)return;
   const withinSlop=Math.hypot(e.clientX-press.x,e.clientY-press.y)<=10;
   press=null;
   if(!withinSlop)return;
   const r=b.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   lastTouch=performance.now();e.preventDefault();set(!active,b);
  });
  for(const name of ['pointercancel','lostpointercapture'])
   b.addEventListener(name,e=>{if(e.pointerId===press?.id)press=null;});
  b.addEventListener('click',e=>{
   if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.detail>0&&performance.now()-lastTouch<450)return;
   set(!active,b);
  });
 }
 reset?.addEventListener('click',()=>{release();positions=readLayoutPositions(null);changed.clear();clearAll=true;save();refresh();});
 window.addEventListener('pagehide',save);
 const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 return {register,active:()=>active,lock:()=>set(false),sync(){for(const p of list)apply(p);},syncDialog(){const p=list.find(p=>p.el===dialog);if(p)apply(p);invalidate();},
  key(e){
   if(!e.synthetic&&e.key==='F8'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&canEdit()){
    e.preventDefault();if(!e.repeat)set(!active,e.target);return true;
   }
   if(!active)return false;
   if(e.key==='Escape'){e.preventDefault();set(false);return true;}
   if(arrows[e.key]){
    e.preventDefault();
    const step=arrows[e.key].map(x=>x*(e.shiftKey?28:9));
    if(e.altKey)resizeSelected(...step);else nudge(selected,...step);
    save();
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
   const [rx,ry]=state.look??[0,0];
   if(!x&&!y&&!dx&&!dy&&!rx&&!ry){
    padArmed=true;
    if(padDirty){save();padDirty=false;}
   }
   if(padArmed){
    nudge(selected,(dx||x)*320*dt,(dy||y)*320*dt);
    resizeSelected(rx*320*dt,ry*320*dt);
    if(x||y||dx||dy||rx||ry)padDirty=true;
   }
   return true;
  }
 };
}
