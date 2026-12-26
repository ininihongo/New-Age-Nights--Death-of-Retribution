// Local visibility and minimized menu state; never part of a realm save.
const HUD_KEY='nan-hud-visibility-v1';
const directKinds='textarea,select,[contenteditable]:not([contenteditable="false"]),input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=hidden])';
export function directHudInput(node){
 return !!node?.closest?.(directKinds);
}
const paths={
 hands:'M5 13V4a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v2-1a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v4c0 4-3 7-7 7h-3l-7-7a2.5 2.5 0 0 1 3-4l2 2',
 hero:'M12 21S2 15.4 2 8.7C2 3.9 8.3 2.4 12 7c3.7-4.6 10-3.1 10 1.7C22 15.4 12 21 12 21Z',
 world:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM2 12h20M12 2c-4 4-4 16 0 20m0-20c4 4 4 16 0 20',
 abilities:'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z',
 zoom:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 5 6 6M7 10h6m-3-3v6',
 actions:'m4 2 15 15-2 2L2 4V2Zm16 0L6 16m14-14h2v2L8 18m7 2 5-5m-2 5 2 2 2-2-2-2M4 16l4 4m-3-1-3 2 1 1 3-2',
 chat:'M21 15a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2ZM7 8h10M7 12h10',
 tutorial:'M12 6C8 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-6-1-10 2Zm0 0v15',
 field:'M4 6h16M4 12h16M4 18h16',
 invites:'M3 5h18v14H3Zm0 1 9 7 9-7',
 notices:'M5 16H3l2-3v-3a7 7 0 0 1 14 0v3l2 3H5m4 3a3 3 0 0 0 6 0',
 patch:'M19 10a7 7 0 1 0 0 4m0-4V4m0 6h-6',
 pack:'M8 7V5a4 4 0 0 1 8 0v2M5 7h14l2 14H3ZM8 14h8m-7 3h6',
 settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
 save:'M4 3h13l4 4v14H3V3Zm3 0v6h10V3m0 18v-8H7v8',
 build:'m4 22 9-12m-4-6 5-3 7 6-3 4-5-4-2 2Z',
 social:'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-2 7H8c-4 0-6 3-6 6h16c0-3-2-6-6-6Zm4-11a4 4 0 0 1 0 8m3 3c2 1 3 3 3 6',
 paper:'M5 2h9l5 5v15H5Zm9 0v5h5M8 13h8m-8 4h8',
};
const sheetIcons={inGame:'field',settings:'settings',save:'save',load:'save',connections:'save',spellbook:'abilities',special:'abilities',build:'build',crafting:'build',pack:'pack',resident:'chat',talk:'chat',social:'social',familyTree:'social',quests:'tutorial',chronicle:'tutorial',ledger:'tutorial',recentChanges:'patch',terrain:'world'};
export function installHudDock({viewport,sheet,canvas,targets,live,canMinimizeSheet,describeSheet,restoreOtherSheet,canRestoreSheet=()=>true,onMinimizeSheet=()=>{},onBeforeHide=()=>{},onChange=()=>{},mobileParts=[],mobileRequired=()=>false,mobileAvailable=()=>true,mobileShortcut=null}){
 const doc=viewport.ownerDocument,enabled=new Set(targets.map(([id])=>id));
 const mobileIds=new Set(mobileParts),compact=globalThis.matchMedia?.('(pointer: coarse) and (hover: none)');
 let mobileOpen=null,mobileActive=false,mobileSignature='';
 const mobileMode=()=>!!(compact?.matches&&live()&&!doc.body.classList.contains('layout-editing')&&doc.body.dataset.spectating!=='true');
 const required=id=>mobileRequired(id);
 const available=(id,node)=>!node.hidden&&mobileAvailable(id,node);
 const mobileHidden=id=>mobileIds.has(id)&&mobileActive&&!required(id)&&mobileOpen!==id;
 const effectiveHidden=id=>mobileIds.has(id)&&mobileActive?mobileHidden(id):hidden.has(id);

 let hidden;
 try{const p=JSON.parse(localStorage.getItem(HUD_KEY));hidden=new Set(Array.isArray(p)?p.filter(x=>enabled.has(x)):[]);}
 catch{hidden=new Set();}
 const save=()=>{try{localStorage.setItem(HUD_KEY,JSON.stringify([...hidden]));}catch{}};
 const button=(id,text)=>{const el=doc.createElement('button');el.type='button';if(id)el.id=id;el.textContent=text;return el;};
 function icon(node,name){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');
  svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
  path.setAttribute('d',paths[name]??paths.paper);svg.append(path);
  node.replaceChildren(svg);
 }
 function label(el,what){
  el.setAttribute('aria-label',what);el.title=what;
 }
 const rows=new Map();
 const mobileDock=doc.createElement('nav');
 mobileDock.id='mobileHudDock';mobileDock.className='mobile-hud-dock';mobileDock.dataset.inPlay='';
 mobileDock.setAttribute('aria-label','Optional HUD panels');mobileDock.hidden=true;
 viewport.append(mobileDock);
 const dockNames={chat:'Chat',world:'World',hands:'Hands',notices:'Notices',tutorial:'Guide',invites:'Invites',patch:'News',pack:'Pack'};
 function mobileButton(id,name,onclick){
  const el=button('mobile-hud-'+id,'');el.className='mobile-hud-button';icon(el,id);
  const text=doc.createElement('span');text.textContent=dockNames[id]??name;el.append(text);label(el,name);
  el.onclick=onclick;mobileDock.append(el);return el;
 }
 const notice=doc.getElementById('notice'),noticePanel=doc.getElementById('noticePanel');
 let lastNotice='',unreadNotice=false;
 const noticeLast=doc.createElement('div');noticeLast.className='mobile-notice-last';noticeLast.hidden=true;noticePanel?.append(noticeLast);
 const noticeToast=doc.createElement('div');noticeToast.className='mobile-notice-toast';noticeToast.dataset.inPlay='';
 noticeToast.setAttribute('role','status');noticeToast.hidden=true;viewport.append(noticeToast);

 for(const [id,name,node,slot] of targets){
  if(!node)continue;
  if(!node.id)node.id='hud-panel-'+id;
  node.dataset.hudPart=id;
  const el=button('hud-fold-'+id,'−');el.className='hud-fold';
  el.setAttribute('aria-controls',node.id);
  el.onclick=()=>setPart(id,!effectiveHidden(id));
  const dock=mobileIds.has(id)?mobileButton(id,name,()=>setPart(id,mobileOpen===id)):null;
  dock?.setAttribute('aria-controls',node.id);
  rows.set(id,{el,dock,node,hide:null});

  // Panels with a dedicated header keep their controls together.
  (slot??node).prepend(el);
 }
 const shortcut=mobileShortcut?mobileButton('pack','Open inventory',()=>{collapseMobile();mobileShortcut();}):null;
 const minimize=button('hudMinimizeSheet','−');
 label(minimize,'Minimize this menu');
 sheet.querySelector('.layout-sheet-tools').prepend(minimize);
 const tray=doc.getElementById('minimizedSheets');
 const savedSheets=new Map();
 let activeKey=null;
 function sheetVisible(){return sheet.open&&!sheet.hasAttribute('data-sheet-minimized');}
 function changeSheet(hide){
  if(hide&&(!sheetVisible()||!canMinimizeSheet()))return false;
  if(!hide&&!sheet.hasAttribute('data-sheet-minimized'))return false;
  if(hide){
   const record=describeSheet();
   if(!record)return false;
   activeKey=record.key;
   if(savedSheets.size>=32&&!savedSheets.has(activeKey)){
    const first=savedSheets.keys().next().value,old=savedSheets.get(first);
    old.button.remove();savedSheets.delete(first);
   }
   const current=savedSheets.get(activeKey),el=current?.button??button(null,'');
   el.className='hud-sheet-icon';el.setAttribute('aria-controls',sheet.id);
   label(el,'Restore '+record.label);icon(el,sheetIcons[record.which]);
   el.onclick=()=>{
    const menu=savedSheets.get(record.key);if(!menu)return;
    if(!canRestoreSheet(menu.state)){
     if(record.key===activeKey&&sheet.open)sheet.close();
     else {forget(record.key);sync();}
     return;
    }
    if(record.key===activeKey&&changeSheet(false)){minimize.focus({preventScroll:true});return;}
    menu.button.remove();savedSheets.delete(record.key);restoreOtherSheet(menu);
   };
   if(!current)tray.append(el);
   savedSheets.set(activeKey,{...record,button:el});
   onMinimizeSheet();
  }else{
   forget(activeKey);activeKey=null;
  }
  sheet.toggleAttribute('data-sheet-minimized',hide);
  sheet.setAttribute('aria-hidden',String(hide));
  sync();
  return true;
 }
 function forget(key){
  const menu=savedSheets.get(key);
  if(menu){menu.button.remove();savedSheets.delete(key);}
 }
 function minimizeSheet(){if(changeSheet(true))canvas.focus({preventScroll:true});}
 function collapseMobile(id=mobileOpen){
  if(!mobileActive||!mobileOpen||mobileOpen!==id)return false;
  const previous=mobileOpen;mobileOpen=null;onBeforeHide(previous);sync();return true;
 }
 function setPart(id,hide){
  if(!enabled.has(id))return;
  if(mobileActive&&mobileIds.has(id)){
   if(required(id))return;
   if(hide){collapseMobile(id);return;}
   if(!available(id,rows.get(id).node))return;
   if(mobileOpen===id)return;
   if(mobileOpen){const previous=mobileOpen;mobileOpen=null;onBeforeHide(previous);}
   mobileOpen=id;if(id==='notices')unreadNotice=false;
   sync();return;
  }
  if(hidden.has(id)===hide)return;
  if(hide)onBeforeHide(id);
  if(hide)hidden.add(id);else hidden.delete(id);
  save();sync();
 }
 function signature(){return [...mobileIds].map(id=>{const row=rows.get(id);return row?Number(available(id,row.node))+':'+Number(required(id)):''}).join('|');}
 function sync(){
  const next=mobileMode();
  if(next!==mobileActive){const previous=mobileOpen;mobileOpen=null;mobileActive=next;if(previous)onBeforeHide(previous);}
  if(mobileOpen&&!available(mobileOpen,rows.get(mobileOpen).node)){const previous=mobileOpen;mobileOpen=null;onBeforeHide(previous);}
  doc.body.toggleAttribute('data-mobile-hud',mobileActive);
  mobileDock.hidden=!mobileActive;
  mobileSignature=signature();
  for(const [id,name,node] of targets){
   if(!node)continue;
   const inDock=mobileActive&&mobileIds.has(id),hide=live()&&effectiveHidden(id),row=rows.get(id);
   node.toggleAttribute('data-hud-minimized',hide);
   node.toggleAttribute('data-mobile-hud-collapsed',inDock&&hide);
   node.toggleAttribute('data-mobile-hud-active',inDock&&!hide&&!required(id));
   node.toggleAttribute('data-mobile-hud-required',inDock&&required(id));
   if(row.dock){
    row.dock.hidden=!inDock||!available(id,node)||required(id);
    row.dock.setAttribute('aria-expanded',String(inDock&&!hide));
    row.dock.setAttribute('aria-label',(hide?'Open ':'Close ')+name);
    row.dock.toggleAttribute('data-new',id==='notices'&&unreadNotice);
   }

   if(hide!==row.hide){
    row.hide=hide;
    row.el.setAttribute('aria-expanded',String(!hide));
    label(row.el,(hide?'Restore ':'Minimize ')+name);
    if(hide)icon(row.el,id);else row.el.textContent='−';
   }
  }
  if(shortcut)shortcut.hidden=!mobileActive||!available('hands',rows.get('hands').node);
  noticeLast.hidden=!(mobileActive&&mobileOpen==='notices'&&!notice?.textContent);
  if(!noticeLast.hidden)noticeLast.textContent=lastNotice||'No notifications yet.';
  noticeToast.hidden=!(mobileActive&&mobileOpen!=='notices'&&notice?.textContent);
  if(sheetVisible())forget(describeSheet()?.key);
  tray.hidden=!live()||!savedSheets.size;
  minimize.hidden=!live()||!canMinimizeSheet();
  onChange();
 }
 // Mode switches and dynamic availability (e.g. an invitation or air tank)
 // do not rewrite the user's desktop minimization preferences.
 compact?.addEventListener?.('change',sync);
 const refreshIfChanged=()=>{if(mobileMode()!==mobileActive||signature()!==mobileSignature)sync();};
 if(typeof MutationObserver==='function'){
  const availabilityObserver=new MutationObserver(refreshIfChanged);
  availabilityObserver.observe(doc.body,{attributes:true,attributeFilter:['class','data-spectating','data-playing']});
  for(const id of mobileIds){
   const row=rows.get(id);if(row)availabilityObserver.observe(row.node,{attributes:true,attributeFilter:['hidden'],subtree:id==='hands'||id==='patch'});
  }
  if(notice){
   new MutationObserver(()=>{
    const text=notice.textContent.trim();
    if(text){lastNotice=text;unreadNotice=mobileOpen!=='notices';}
    noticeToast.textContent=text;sync();
   }).observe(notice,{childList:true,characterData:true,subtree:true});
  }
 }
 doc.addEventListener('pointerdown',event=>{
  if(!mobileActive||!mobileOpen)return;
  const row=rows.get(mobileOpen);
  if(row?.node.contains(event.target)||mobileDock.contains(event.target))return;
  collapseMobile();
 },true);
 minimize.onclick=minimizeSheet;
 sheet.addEventListener('close',()=>{if(!sheet.open){forget(activeKey);activeKey=null;sheet.removeAttribute('data-sheet-minimized');sheet.removeAttribute('aria-hidden');sync();}});
 return {
  sheetVisible,minimizeSheet,sync,showSheet(){return changeSheet(false);},
  pruneSheets(keep){
   let changed=false;
   for(const [key,row] of savedSheets){
    if(keep(row.state))continue;
    forget(key);if(activeKey===key)activeKey=null;
    changed=true;
   }
   if(changed)sync();
  },
  minimized:id=>effectiveHidden(id),
  reveal(id){setPart(id,false);},
  collapseMobile,
  mobileActive:()=>mobileActive,
  resetMobile(){if(mobileOpen)collapseMobile();},
  resetSheet(clear=false){
   activeKey=null;
   if(clear)for(const key of savedSheets.keys())forget(key);
   sheet.removeAttribute('data-sheet-minimized');sheet.removeAttribute('aria-hidden');sync();
  }
 };
}
