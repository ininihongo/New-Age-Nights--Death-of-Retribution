// Local visibility and minimized menu state; never part of a realm save.
const HUD_KEY='nan-hud-visibility-v1';
const directKinds='textarea,select,[contenteditable]:not([contenteditable="false"]),input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=hidden])';
export function directHudInput(node){
 return !!node?.closest?.(directKinds);
}
const paths={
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
export function installHudDock({viewport,sheet,canvas,targets,live,canMinimizeSheet,describeSheet,restoreOtherSheet,canRestoreSheet=()=>true,onMinimizeSheet=()=>{},onBeforeHide=()=>{},onChange=()=>{}}){
 const doc=viewport.ownerDocument,enabled=new Set(targets.map(([id])=>id));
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
 for(const [id,name,node,slot] of targets){
  if(!node)continue;
  if(!node.id)node.id='hud-panel-'+id;
  node.dataset.hudPart=id;
  const el=button('hud-fold-'+id,'−');el.className='hud-fold';
  el.setAttribute('aria-controls',node.id);
  el.onclick=()=>setPart(id,!hidden.has(id));
  rows.set(id,{el,hide:null});
  // Panels with a dedicated header keep their controls together.
  (slot??node).prepend(el);
 }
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
 function setPart(id,hide){
  if(!enabled.has(id)||hidden.has(id)===hide)return;
  if(hide)onBeforeHide(id);
  if(hide)hidden.add(id);else hidden.delete(id);
  save();sync();
 }
 function sync(){
  for(const [id,name,node] of targets){
   if(!node)continue;
   const hide=live()&&hidden.has(id),row=rows.get(id);
   node.toggleAttribute('data-hud-minimized',hide);
   if(hide!==row.hide){
    row.hide=hide;
    row.el.setAttribute('aria-expanded',String(!hide));
    label(row.el,(hide?'Restore ':'Minimize ')+name);
    if(hide)icon(row.el,id);else row.el.textContent='−';
   }
  }
  if(sheetVisible())forget(describeSheet()?.key);
  tray.hidden=!live()||!savedSheets.size;
  minimize.hidden=!live()||!canMinimizeSheet();
  onChange();
 }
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
  minimized:id=>hidden.has(id),
  reveal(id){setPart(id,false);},
  resetSheet(clear=false){
   activeKey=null;
   if(clear)for(const key of savedSheets.keys())forget(key);
   sheet.removeAttribute('data-sheet-minimized');sheet.removeAttribute('aria-hidden');sync();
  }
 };
}
