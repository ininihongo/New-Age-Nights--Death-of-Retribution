// Modeless sheets keep live DOM and a per-window navigation/model state. The
// existing renderer and handlers continue to own just the foreground shell.
export function createRealmWindows({sheet,body,current,visible,canFocus,activate,refresh,refreshParked=()=>false}) {
 const parked=new Map();
 let serial=0, activeRect=null, refreshTimer=0, repaintFrame=0, raisedHud=null, pointerPeer=null, pointerTimer=0;
 const header=sheet.querySelector('header');
 const win=sheet.ownerDocument.defaultView;
 const owned='[data-realm-window]';
 const title=header.querySelector('#title');
 const section=header.querySelector('#sheetSection');
 const autofocus='[autofocus]';
 const switcher=sheet.ownerDocument.createElement('nav');
 switcher.className='realm-window-switcher';switcher.hidden=true;
 switcher.setAttribute('aria-label','Open game windows');sheet.after(switcher);
 function syncSwitcher(){
  switcher.hidden=!parked.size;
  switcher.replaceChildren(...[...parked.values()].map(record=>{
   const b=sheet.ownerDocument.createElement('button');
   b.type='button';b.textContent=record.title||record.state.which;
   b.setAttribute('aria-label','Bring '+b.textContent+' to front');
   b.onclick=()=>{if(!canFocus())return;if(activate(record))sheet.querySelector('header button:not([hidden])')?.focus({preventScroll:true});};
   return b;
  }));
 }
 function place(node,rect){
  const vw=win.innerWidth,vh=win.innerHeight;
  const reserve=vh>=420?(vw<820?108:72):24;
  const width=Math.min(vw-8,rect.width);
  const top=Math.max(4,Math.min(vh-reserve-100,rect.top)),left=Math.max(4,Math.min(vw-width-4,rect.left));
  for(const [key,value] of Object.entries({left,top,width,'max-height':vh-top-reserve}))
   node.style.setProperty('--realm-window-'+key,Math.round(value)+'px');
  node.setAttribute('data-realm-window-position','');
 }
 function unplace(node){
  node.removeAttribute('data-realm-window-position');
  for(const key of ['top','left','width','max-height'])node.style.removeProperty('--realm-window-'+key);
 }
 function defaultPosition(node,slot){
  const {width,height,left,top}=node.getBoundingClientRect(),vw=win.innerWidth,vh=win.innerHeight;
  if(vw>=820){
   const w=Math.min(width,Math.floor((vw-32)/2));
   place(node,{left:slot%2?(vw-w-8):8,top:Math.max(58,top)+(slot>1?16*(slot>>1):0),width:w,height});
  } else {
   const w=Math.min(width,vw-12-(slot%5)*8);
   place(node,{left:Math.min(vw-w-4,6+(slot%5)*8),top:Math.min(vh-118,(vh>=520?96:52)+(slot%5)*64),width:w,height:Math.min(height,vh-118)});
  }
 }
 function namespace(record,park){
  // Idle windows do not claim the active document IDs. Restore the same nodes
  // and their accessibility references before invoking a sheet controller.
  if(park){
   record.ids=[];
   const ids=new Map();
   for(const node of record.body.querySelectorAll('[id]')){
    const old=node.id, next='realm-window-'+record.id+'-'+old;
    record.ids.push([node,'id',old]);ids.set(old,next);node.id=next;
   }
   for(const name of ['for','aria-controls','aria-labelledby','aria-describedby']){
    for(const node of record.body.querySelectorAll('['+name+']')){
     const old=node.getAttribute(name),next=old.split(/\s+/).map(id=>ids.get(id)??id).join(' ');
     if(next!==old){record.ids.push([node,name,old]);node.setAttribute(name,next);}
    }
   }
  }else for(const [node,key,value] of record.ids)node.setAttribute(key,value);
 }
 function store(key,state,pages,frame){
  if(!key||!visible())return false;
  const shell=sheet.cloneNode(false);
  shell.removeAttribute('id');shell.removeAttribute('open');
  shell.removeAttribute('data-sheet-minimized');shell.removeAttribute('aria-hidden');
  shell.removeAttribute('data-layout-custom');shell.removeAttribute('data-layout-width');
  shell.removeAttribute('style');shell.dataset.realmWindow=String(++serial);
  const cap=header.cloneNode(true),contents=body.cloneNode(false);
  for(const node of cap.querySelectorAll('[id]')){
   node.dataset.realmWindowId=node.id;
   node.removeAttribute('id');
  }
  cap.querySelector(autofocus)?.removeAttribute('autofocus');
  const label=cap.querySelector('[data-realm-window-id="title"]');
  if(label){label.id='realm-window-title-'+serial;shell.setAttribute('aria-labelledby',label.id);}
  for(const node of cap.querySelectorAll('[aria-controls]'))
   node.setAttribute('aria-controls','realm-window-content-'+serial);
  contents.id='realm-window-content-'+serial;
  contents.dataset.realmWindowBody='';
  const rect=sheet.getBoundingClientRect();
  const top=sheet.scrollTop,bodyTop=body.scrollTop,bodyLeft=body.scrollLeft;
  contents.replaceChildren(...body.childNodes);
  shell.append(cap,contents);
  sheet.before(shell);
  const record={id:serial,key,state,frame,pages:pages.slice(),shell,body:contents,header:cap,
   title:title.textContent,section:section.textContent,scroll:[top,bodyTop,bodyLeft],
   classes:sheet.className,attrs:{...sheet.dataset},dirty:false};
  namespace(record,true);
  shell.open=true; // open attribute is non-modal and leaves document focus alone.
  if(activeRect||sheet.hasAttribute('data-layout-custom'))place(shell,rect);else defaultPosition(shell,parked.size);
  shell.scrollTop=top;contents.scrollTop=bodyTop;contents.scrollLeft=bodyLeft;
  if(parked.has(key))parked.get(key).shell.remove();
  parked.delete(key);parked.set(key,record);syncSwitcher();
  delete body.dataset.rendered;
  return true;
 }
 function take(key){
  const record=parked.get(key);
  if(!record)return null;
  record.rect=record.shell.getBoundingClientRect();
  parked.delete(key);record.shell.remove();syncSwitcher();
  return record;
 }
 function restore(record){
  namespace(record,false);
  body.replaceChildren(...record.body.childNodes);
  if('rendered' in record.body.dataset)body.dataset.rendered=record.body.dataset.rendered;
  else delete body.dataset.rendered;
  title.textContent=record.title;section.textContent=record.section;
  sheet.className=record.classes;
  for(const key of ['sheet','characterWindow','modeless']){
   if(key in record.attrs)sheet.dataset[key]=record.attrs[key];else delete sheet.dataset[key];
  }
  if(!sheet.open)sheet.show();
  activeRect=record.rect;place(sheet,activeRect);
  sheet.scrollTop=record.scroll[0];body.scrollTop=record.scroll[1];body.scrollLeft=record.scroll[2];
  if(record.dirty)scheduleRefresh(record.state);
 }
 function clearPosition(){activeRect=null;unplace(sheet);}
 function positionNew(){
  clearPosition();
  if(parked.size&&visible()){defaultPosition(sheet,parked.size);activeRect=sheet.getBoundingClientRect();}
 }
 function scheduleRefresh(state){
  win.clearTimeout(refreshTimer);
  // Let the click which activates a background pane finish before replacing
  // markup. Current-state equality prevents updating a subsequently raised pane.
  refreshTimer=win.setTimeout(()=>{
   if(current()===state&&visible())refresh(state);
  },80);
 }
 function contextAt(node){
  if(!node?.closest)return null;
  if(visible()&&body.contains(node))return current();
  const shell=node.closest(owned);
  for(const record of parked.values())if(record.shell===shell)return record.state;
  return null;
 }
 function repaintParked(){
  repaintFrame=0;
  for(const record of parked.values()){
   if(!record.dirty)continue;
   const scroll=[record.shell.scrollTop,record.body.scrollTop,record.body.scrollLeft];
   namespace(record,false);
   try{record.dirty=!refreshParked(record.state,record.body);}
   finally{
    namespace(record,true);
    record.shell.scrollTop=scroll[0];record.body.scrollTop=scroll[1];record.body.scrollLeft=scroll[2];
    record.scroll=scroll;
   }
  }
 }
 function raiseHud(next){
  if(raisedHud===next)return;
  raisedHud?.removeAttribute('data-realm-hud-front');
  raisedHud=next;raisedHud?.setAttribute('data-realm-hud-front','');
 }
 function raiseEvent(e){
  if(e.type!=='click'&&canFocus()){
   if(e.target?.closest?.(owned)||sheet.contains(e.target))raiseHud(null);
   else{
    const hud=e.target?.closest?.('.skill-hotbar-window,.action-wrap,[data-hud-part]');
    if(hud)raiseHud(hud);
   }
  }
  const peer=e.target?.closest?.(owned);
  if(!peer||!canFocus())return;
  const record=[...parked.values()].find(p=>p.shell===peer);
  if(!record)return;
  const control=e.target.closest('[data-realm-window-id],[data-character-tab]');
  if(record.header.contains(e.target)){
   if(e.type==='click'){
    if(!activate(record))return;
    const match=control?.dataset.realmWindowId?sheet.ownerDocument.getElementById(control.dataset.realmWindowId):
     control?.dataset.characterTab?header.querySelector('[data-character-tab="'+control.dataset.characterTab+'"]'):null;
    match?.click();
    e.preventDefault(); e.stopPropagation();
   }
   return;
  }
  // Reparenting at pointerdown loses the native click on Chromium (its
  // nearest common ancestor moved). Keep the drag source mounted and
  // let document-level inventory drag resolve the pane explicitly.
  if(e.type==='pointerdown'){pointerPeer=peer;return;}
  const target=e.target;
  if(e.type==='focusin'){
   if(pointerPeer!==peer&&activate(record)&&target.isConnected)target.focus({preventScroll:true});
   return;
  }
  if(e.type==='click'&&e.detail&&e.shiftKey&&target.closest('[data-inventory-grid-row],[data-quick-stock],[data-section="storage"][data-id]'))return;
  if((e.type==='click'||e.type==='contextmenu')&&activate(record)&&target.isConnected){
   e.preventDefault();e.stopPropagation();
   const opt={bubbles:e.bubbles,cancelable:e.cancelable,composed:e.composed,view:win,
    clientX:e.clientX,clientY:e.clientY,screenX:e.screenX,screenY:e.screenY,button:e.button,buttons:e.buttons,
    ctrlKey:e.ctrlKey,altKey:e.altKey,shiftKey:e.shiftKey,metaKey:e.metaKey,detail:e.detail};
   target.dispatchEvent(new win.MouseEvent(e.type,opt));
  }
 }
 win.addEventListener('pointerdown',raiseEvent,true);
 win.addEventListener('focusin',raiseEvent,true);
 win.addEventListener('click',raiseEvent,true);
 win.addEventListener('contextmenu',raiseEvent,true);
 function releasePointer(e){
  win.clearTimeout(pointerTimer);
  pointerTimer=win.setTimeout(()=>{pointerPeer=null;},e.pointerType==='touch'?320:0);
 }
 win.addEventListener('pointerup',releasePointer,true);
 win.addEventListener('pointercancel',releasePointer,true);
 win.addEventListener('resize',()=>{
  if(activeRect){place(sheet,activeRect);activeRect=sheet.getBoundingClientRect();}
  for(const record of parked.values())place(record.shell,record.shell.getBoundingClientRect());
 });
 return {
  store,take,restore,clearPosition,positionNew,contextAt,
  activeRect:()=>activeRect,has:key=>parked.has(key),
  contexts:()=>[...(visible()&&current()?[current()]:[]),...[...parked.values()].reverse().map(p=>p.state)],
  elementFor(state){
   if(visible()&&current()===state)return body;
   for(const record of parked.values())if(record.state===state)return record.body;
   return null;
  },
  refresh(state){this.invalidate(state);},
  invalidate(state){
   if(visible()&&current()===state){scheduleRefresh(state);return;}
   for(const record of parked.values())if(record.state===state){
    record.dirty=true;
    if(!repaintFrame)repaintFrame=win.requestAnimationFrame(repaintParked);
   }
  },
  prune(keep){
   let changed=false;for(const [key,record] of parked)if(!keep(record.state)){record.shell.remove();parked.delete(key);changed=true;}
   if(changed)syncSwitcher();
  },
  clear(){for(const record of parked.values())record.shell.remove();parked.clear();win.cancelAnimationFrame(repaintFrame);repaintFrame=0;raiseHud(null);clearPosition();syncSwitcher();}
 };
}
