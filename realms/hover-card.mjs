export const REALM_HOVER_DELAY=1000,WORLD_INSPECTION_IDLE_MS=5000;
const pointerSlop=5;
const interactive='button,summary,a[href],select,output,[data-meter],[data-tip-id],[data-stat-tip],[data-rule-search],.loot-card,.rpg-balance,.rpg-entry,.rpg-detail,#phase,#climate,#region,#heroTitle,#heroLevel';
export function hoverCardPosition(point,size,viewport){
 const gap=14,edge=8;
 const clamp=(x,low,high)=>Math.min(Math.max(low,high),Math.max(low,x));
 let x=point.x+gap,y=point.y+gap;
 if(x+size.width>viewport.right-edge&&point.x-gap-size.width>=viewport.left+edge)x=point.x-gap-size.width;
 if(y+size.height>viewport.bottom-edge&&point.y-gap-size.height>=viewport.top+edge)y=point.y-gap-size.height;
 return {left:clamp(x,viewport.left+edge,viewport.right-edge-size.width),top:clamp(y,viewport.top+edge,viewport.bottom-edge-size.height)};
}
const tipText=n=>String(n??'').trim().slice(0,420);
export function createRealmHover({canvas,dialog,control,map}){
 const d=canvas.ownerDocument,w=d.defaultView,tag=d.createElement('aside');
 tag.id='realmHoverCard';tag.className='realm-hover-card';tag.setAttribute('role','tooltip');tag.hidden=true;
 d.body.append(tag);
 let pending=null,armed=null,open=null,signature='',keyboard=false,generation=0;
 const appendDesc=(e,on)=>{
  if(!e||e===canvas)return;
  const tokens=(e.getAttribute('aria-describedby')??'').split(/\s+/).filter(k=>k&&k!==tag.id);
  if(on)tokens.push(tag.id);
  if(tokens.length)e.setAttribute('aria-describedby',tokens.join(' '));else e.removeAttribute('aria-describedby');
 };
 function stop(){
  generation++;
  if(pending!=null)w.clearTimeout(pending);pending=null;
  if(open){w.clearTimeout(open.timer);appendDesc(open.el,false);}
  open=null;armed=null;tag.hidden=true;signature='';
 }
 const match=(e)=>e===canvas?canvas:e?.closest?.(interactive)??null;
 const ident=e=>{
  if(e===canvas)return 'world';
  if(!e)return null;
  const a=e.dataset;
  // Rendered inventory lists and HUD rows may be replaced while the
  // pointer stands still. Use their action and stable data, not identity.
  const key=[e.id,a.act,a.section,a.id,a.tipId,a.tipKind,a.statTip,a.special,a.stat,a.rshopItem,a.rshopSide,a.meter,a.item,a.type,a.kind,a.rshopCommand,a.touchAction,a.skillBar,a.skillSlot,a.skillId,a.skillSource,e.name];
  return key.some(Boolean)?key.join('|'):(e.getAttribute('aria-label')??e.textContent)?.trim().slice(0,90);
 };
 const inside=e=>!!dialog?.open&&dialog.contains(e);
 function eligible(e){return !!e?.isConnected&&(!dialog?.open||inside(e)||e.dataset?.skillSlot!==undefined)&&!e.closest('[hidden]');}
 function render(card,el,x,y){
  const info=(card.stats??[]).filter(pair=>Array.isArray(pair)&&pair[1]!=null&&pair[1]!=='').slice(0,10).map(pair=>pair.map(tipText));
  const key=JSON.stringify([card.title,card.description,info]);
  const root=inside(el)?dialog:d.fullscreenElement??d.body;
  if(tag.parentNode!==root)root.append(tag);
  tag.toggleAttribute('data-world-tip',el===canvas);
  if(key!==signature){
   signature=key;
   const header=d.createElement('strong');header.textContent=tipText(card.title);
   tag.replaceChildren(header);
   if(card.description){const p=d.createElement('p');p.textContent=tipText(card.description);tag.append(p);}
   if(info.length){
    const dl=d.createElement('dl');
    for(const [label,value] of info){
     const row=d.createElement('div'),dt=d.createElement('dt'),dd=d.createElement('dd');
     dt.textContent=label;dd.textContent=value;row.append(dt,dd);dl.append(row);
    }
    tag.append(dl);
   }
  }
  tag.hidden=false;
  const vv=w.visualViewport,area={left:vv?.offsetLeft??0,top:vv?.offsetTop??0,right:(vv?.offsetLeft??0)+(vv?.width??w.innerWidth),
   bottom:(vv?.offsetTop??0)+(vv?.height??w.innerHeight)};
  const pos=hoverCardPosition({x,y},tag.getBoundingClientRect(),area);
  tag.style.left=pos.left+'px';tag.style.top=pos.top+'px';
 }
 function lookup(e){
  const native=e.getAttribute('title');
  if(native){e.dataset.tipNative=native;e.removeAttribute('title');}
  return e;
 }
 function pointTarget(q){
  if(q.focus)return match(d.activeElement);
  return match(d.elementFromPoint(q.x,q.y));
 }
 function show(q,serial,review=false){
  if(generation!==serial)return;
  const el=pointTarget(q);
  if(!eligible(el)||ident(el)!==q.key){stop();return;}
  let x=q.x,y=q.y;
  if(q.focus){const r=el.getBoundingClientRect();x=r.left+Math.min(r.width,100)*.6;y=r.bottom;}
  const card=el===canvas?map(x,y):control(lookup(el));
  if(!card?.title){stop();return;}
  // If a character walks out from under a stationary cursor, don't silently
  // substitute a different object that the player has not hovered yet.
  if(review&&el===canvas&&open?.key!==card.key){arm(el,q.x,q.y);return;}
  if(open?.el!==el){appendDesc(open?.el,false);appendDesc(el,true);}
  render(card,el,x,y);
  open={el,key:card.key,timer:w.setTimeout(()=>show(q,serial,true),680)};
 }
 function arm(el,x,y,focus=false){
  stop();
  if(!eligible(el))return;
  const key=ident(el);if(!key)return;
  lookup(el);
  armed={el,key,x,y,focus,baseX:x,baseY:y};
  const q=armed,serial=generation;
  pending=w.setTimeout(()=>{pending=null;show(q,serial);},REALM_HOVER_DELAY);
 }
 function point(e){
  if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
  keyboard=false;
  const el=match(e.target);
  if(!el||!eligible(el)||e.buttons){stop();return;}
  if(!armed||armed.focus||armed.key!==ident(el)||el===canvas&&Math.hypot(armed.baseX-e.clientX,armed.baseY-e.clientY)>pointerSlop)
   arm(el,e.clientX,e.clientY);
  else{armed.x=e.clientX;armed.y=e.clientY;}
 }
 function focus(e){
  if(!keyboard)return;
  const el=match(e.target);
  if(el&&el!==canvas)arm(el,0,0,true);
 }
 d.addEventListener('pointermove',point,{passive:true,capture:true});
 d.addEventListener('pointerover',point,{passive:true,capture:true});
 d.addEventListener('pointerout',e=>{
  const next=match(e.relatedTarget);if(armed&&(!next||ident(next)!==armed.key))stop();
 },true);
 for(const event of ['pointerdown','dragstart','wheel','scroll','pointercancel','visibilitychange'])d.addEventListener(event,stop,{passive:true,capture:true});
 d.addEventListener('focusin',focus,true);
 d.addEventListener('focusout',()=>{if(armed?.focus)stop();},true);
 d.addEventListener('keydown',e=>{keyboard=true;stop();if(e.key!=='Escape'&&e.key!=='Tab'&&e.key.startsWith('Arrow'))focus(e);},true);
 dialog?.addEventListener('close',stop);
 w.addEventListener('blur',stop);
 w.addEventListener('resize',stop,{passive:true});
 return {hide:stop};
}

/** A world-space selection card; projection and visibility belong to the game. */
export function createRealmInspection(canvas,{onClose=()=>{}}={}){
 const d=canvas.ownerDocument,w=d.defaultView,root=canvas.parentElement,tag=d.createElement('aside');
 tag.id='realmWorldInspection';tag.className='realm-hover-card realm-world-inspection';
 tag.setAttribute('role','region');tag.setAttribute('aria-label','Selected object information');tag.hidden=true;
 const title=d.createElement('strong'),description=d.createElement('p'),stats=d.createElement('dl'),close=d.createElement('button');
 close.type='button';close.className='inspection-close';close.textContent='×';close.setAttribute('aria-label','Close object information');
 close.addEventListener('click',()=>{onClose();canvas.focus({preventScroll:true});});
 const stamp=()=>w.performance.now()+WORLD_INSPECTION_IDLE_MS;
 tag.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!tag.hasAttribute('data-fading'))hover=true;});
 tag.addEventListener('pointerleave',()=>{if(hover){hover=false;deadline=stamp();}});
 tag.addEventListener('pointerdown',()=>{deadline=stamp();});
 tag.append(close,title,description,stats);root.append(tag);
 let sig=null,size=null,last=null,lastCard=null,deadline=-Infinity,hover=false,fadeTimer=null;
 function hide(){
  if(fadeTimer!==null){w.clearTimeout(fadeTimer);fadeTimer=null;}
  tag.hidden=true;tag.removeAttribute('data-fading');hover=false;
 }
 function dismiss(){
  if(tag.hidden||fadeTimer!==null)return;
  hover=false;tag.setAttribute('data-fading','');
  fadeTimer=w.setTimeout(hide,220);
 }
 return {hide,dismiss,expired:(now=w.performance.now())=>!hover&&now>=deadline,
  begin({touch=false}={}){
   tag.toggleAttribute('data-touch-pass',touch);
   if(fadeTimer!==null){w.clearTimeout(fadeTimer);fadeTimer=null;}
   tag.removeAttribute('data-fading');tag.scrollTop=0;deadline=stamp();hover=false;
  },paint(point,cam,card){
  if(!point||point.behind||!Number.isFinite(point.x+point.y)||!card?.title||!cam.w||!cam.h||
    point.x<0||point.y<0||point.x>cam.w||point.y>cam.h){hide();return;}
  if(card!==lastCard){
   lastCard=card;
   const data=(card.stats??[]).filter(pair=>Array.isArray(pair)&&pair[1]!=null&&pair[1]!=='').slice(0,7).map(pair=>pair.map(tipText));
   const key=JSON.stringify([card.title,card.description,data]),contentChanged=key!==sig;
   if(contentChanged){
    sig=key;title.textContent=tipText(card.title);
    description.textContent=tipText(card.description);description.hidden=!card.description;
    stats.replaceChildren(...data.map(([name,value])=>{
     const row=d.createElement('div'),dt=d.createElement('dt'),dd=d.createElement('dd');
     dt.textContent=name;dd.textContent=value;row.append(dt,dd);return row;
    }));
    stats.hidden=!data.length;
   }
  }
  tag.hidden=false;
  const w=root.clientWidth,h=root.clientHeight;
  if(!size||size.w!==w||size.h!==h)size={w,h,width:tag.offsetWidth,height:tag.offsetHeight};
  const x=canvas.offsetLeft+point.x*canvas.clientWidth/cam.w,y=canvas.offsetTop+point.y*canvas.clientHeight/cam.h;
  const pos=hoverCardPosition({x,y},size,{left:0,top:0,right:w,bottom:h});
  const transform='translate3d('+Math.round(pos.left)+'px,'+Math.round(pos.top)+'px,0)';
  if(last!==transform){tag.style.transform=transform;last=transform;}
 }};
}
