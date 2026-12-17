// Presentation-only preferences. Never serialize a dialog/action object:
// it may also contain credentials, chat, orders, or privileged controls.
const TEXT_KEYS=['packTab','packFilter','buildTab','craftCategory','craftRecipe','questTab','specialTab','gearTab','gearPartFilter','gearKind','gearFocus','bandageItem','otherPack','page'];
const FOCUS_KEYS=['inventory','build','quests','spellbook','storage','forgeParts'];
const SHAPES=['details','[data-panel-scroll]','.rpg-list','.rpg-detail','.object-studio-content','.shop-grid','.cart-cargo','.carry-breakdown ul',
 '.lobby-history-list','#heardNearby','[data-tutorial-list]','.war-sheet','.war-roster','.war-row-orders','.player-stall-supplies'].join(',');
const ATTR=['id','data-memory-key','data-panel-scroll','data-version','data-pack-recipes','data-craft-bandages','data-craft-furniture','data-body-kit',
 'data-carry-breakdown','data-furniture-panel','data-cart-section','data-faction-member','data-family-group','data-arms-group','data-option-group',
 'data-tutorial-category','data-tip-kind','data-tip-id','aria-label'];
const CHOICE=['id','name','data-act','data-section','data-kind','data-id','data-item','data-mode','data-stat','data-slot','data-quantity','data-op','data-quantity-key','data-war-ui','data-war-value','data-war-x','data-war-y','aria-label'];
const PAGES=new Set(['','jobs','quests','give','gift','heirCareer','babysitting','settlementManagement','townWorker']);
const N=64,MAX_CHILDREN=220,MAX_SCROLL=1000000;
const safeString=(v)=>typeof v==='string'&&v.length<=100&&/^[A-Za-z0-9:_-]*$/.test(v);
const safeIndex=v=>Number.isSafeInteger(v)&&v>=0&&v<100000;
const scalar=(v,f=0)=>Number.isFinite(v)?Math.max(-MAX_SCROLL,Math.min(MAX_SCROLL,Math.round(v))):f;
const dict=()=>Object.create(null);
const own=(v,k)=>Object.hasOwn(v??{},k)?v[k]:undefined;
function hash(v){
 let h=2166136261;
 for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);
 return (h>>>0).toString(36);
}
export function panelMemoryKey(which,context,world){
 const id=typeof context==='object'&&context?context.camp?.id??context.id??context.kind??'':context??'';
 return String(which)+':'+(id===''?'shared':hash(String(world??'')+'\n'+String(id).slice(0,256)));
}
function preferences(value){
 const out={};
 for(const k of TEXT_KEYS){
  const v=own(value,k);
  if(safeString(v)&&(k!=='page'||PAGES.has(v)))out[k]=v;
 }
 if(typeof own(value,'craftOnly')==='boolean')out.craftOnly=value.craftOnly;
 const plan=own(value,'craftPlan');
 if(plan&&typeof plan==='object'&&!Array.isArray(plan)){
  out.craftPlan=Object.fromEntries(Object.entries(plan).filter(([k,n])=>safeString(k)&&k.includes(':')&&Number.isSafeInteger(n)&&n>=1&&n<=99).slice(0,20));
 }
 if(typeof own(value,'fixtureForge')==='boolean')out.fixtureForge=value.fixtureForge;
 if(safeIndex(own(value,'hubPage')))out.hubPage=value.hubPage;
 if(['1','5','stack'].includes(own(value,'shopStep')))out.shopStep=value.shopStep;
 if(safeString(own(value,'previewToken'))){out.previewToken=value.previewToken;out.objectPreviewTurn=Number.isFinite(value.objectPreviewTurn)?value.objectPreviewTurn%(Math.PI*2):-.72;}

 if(own(value,'rpgFocus')){
  const focus={};
  for(const k of FOCUS_KEYS){const v=own(value.rpgFocus,k);if(safeString(v))focus[k]=v;}
  out.rpgFocus=focus;
 }
 return out;
}
function fromContext(ctx){
 if(!ctx)return {};
 const p=preferences({...ctx,shopStep:ctx.shop?.step??ctx.shopStep,previewToken:ctx.objectPreviewSelection?.token});
 // The rotation is an angle, not a pixel position.
 if(p.previewToken)p.objectPreviewTurn=Number.isFinite(ctx.objectPreviewTurn)?ctx.objectPreviewTurn% (Math.PI*2):-.72;
 return p;
}
function intoContext(ctx,p){
 if(!ctx||!p)return;
 for(const [k,v] of Object.entries(p)){
  if(k==='previewToken'||k==='objectPreviewTurn')continue;
  if(!Object.hasOwn(ctx,k))ctx[k]=k==='rpgFocus'||k==='craftPlan'?{...v}:v;
 }
 if(p.previewToken&&!ctx.objectPreviewSelection){
  ctx.objectPreviewSelection={token:p.previewToken};ctx.objectPreviewTurn=p.objectPreviewTurn;
 }
}
function onlyPose(value){
 const out=dict();let n=0;
 for(const [k,v] of Object.entries(value??{})){
  if(n>=MAX_CHILDREN)break;
  if(!/^[@a-z0-9:_-]{1,45}$/.test(k))continue;
  if(typeof v==='boolean'){out[k]=v;n++;}
  else if(Array.isArray(v)&&v.length===2){out[k]=[scalar(v[0]),scalar(v[1])];n++;}
 }
 return out;
}
function elementIdentity(el,variant){
 const tagged=ATTR.flatMap(k=>el.hasAttribute(k)?[k+'='+el.getAttribute(k)]:[]).join('|');
 const title=el.tagName==='DETAILS'&&!tagged?
  (el.querySelector(':scope > summary')?.textContent??'').trim().replace(/\s*[·:](?:\s*\d.*)?$/,'').slice(0,120):'';
 const group=el.closest('.rpg-dossier');
 const role=group?.querySelector('.rpg-entry')?.dataset.section??'';
 return hash([el.tagName,tagged||el.classList[0]||'',title,role,role?variant:''].join('\n'));
}
function mapElements(root,scroller){
 const subjects=[...root.querySelectorAll(SHAPES)],out=new Map(),keys=new Map(),seen=new Map();
 if(root.matches(SHAPES))subjects.unshift(root);
 const variant=[...root.querySelectorAll('.rpg-tabs [aria-pressed=true]')].map(el=>el.dataset.act+'='+el.dataset.kind).join(',');
 if(scroller)out.set('@',scroller);
 for(const el of subjects.slice(0,MAX_CHILDREN-1)){
  if(el===scroller&&el.tagName!=='DETAILS')continue;
  // Nest identity under the containing disclosure, e.g. the two storage
  // transfer lists, and distinguish repeated anonymous rows by occurrence.
  const parent=el.parentElement?.closest('details'),scope=keys.get(parent)??'';
  const prefix=hash(scope+'|'+elementIdentity(el,variant)),i=seen.get(prefix)??0;
  seen.set(prefix,i+1);const k=prefix+':'+i;
  keys.set(el,k);out.set(k,el);
  if(el===scroller)out.set(k+':open',el);
 }
 return out;
}
function focusIdentity(el){
 if(!el?.matches?.('button,input,select,textarea,summary,a,[tabindex]'))return null;
 const parent=el.tagName==='SUMMARY'?el.parentElement:null;
 const raw=CHOICE.flatMap(k=>el.hasAttribute(k)?[k+'='+el.getAttribute(k)]:[]).join('|');
 return el.tagName+'|'+(raw||elementIdentity(parent??el,'')+'|'+el.textContent.trim().slice(0,90));
}
// Scroll and disclosure state survive markup replacement and full reload;
// active focus is restored only within the same live redraw, not on reopen.
export function createPanelMemory({load=()=>null,save=()=>{},win=globalThis}={}){
 let timer=0;
 const initial=load();
 const rows=new Map((Array.isArray(initial)?initial:[]).slice(-N).filter(row=>Array.isArray(row)&&row.length===2&&
  typeof row[0]==='string'&&row[0].length<=80).map(([key,row])=>[key,{pose:onlyPose(row?.pose),prefs:preferences(row?.prefs)}]));
 function flush(){if(timer)win.clearTimeout(timer);timer=0;save([...rows]);}
 function touch(k,row){
  rows.delete(k);rows.set(k,row);
  if(rows.size>N)rows.delete(rows.keys().next().value);
  if(!timer)timer=win.setTimeout(flush,180);
 }
 const rowFor=key=>rows.get(key)??{pose:dict(),prefs:{}};
 function capture(key,context,root,scroller,open=true,focus=false){
  if(!key)return null;
  const old=rows.get(key),row=rowFor(key),pose={...row.pose};
  let snapshot=focus?root.ownerDocument.activeElement:null;
  if(!root.contains(snapshot))snapshot=null;
  for(const [k,el] of mapElements(root,scroller)){
   if(el.tagName==='DETAILS'&&el!==scroller||k.endsWith(':open'))pose[k]=el.open;
   else if(open&&el.getClientRects().length&&((el.scrollHeight>el.clientHeight)||(el.scrollWidth>el.clientWidth)))pose[k]=[scalar(el.scrollLeft),scalar(el.scrollTop)];
  }
  const prefs=context?fromContext(context):row.prefs;
  const next={pose:onlyPose(pose),prefs};
  if(!old||JSON.stringify(old)!==JSON.stringify(next))touch(key,next);
  return snapshot?{node:snapshot,id:focusIdentity(snapshot)}:null;
 }
 function restore(key,root,scroller,{visible=true,liveFocus=null}={}){
  const row=rows.get(key);if(!row)return;
  const elements=mapElements(root,scroller),pose=row.pose;
  for(const [k,el] of elements)if(typeof pose[k]==='boolean'&&el.tagName==='DETAILS'&&el.open!==pose[k])el.open=pose[k];
  if(visible)for(const [k,el] of elements){
   const at=pose[k];
   if(Array.isArray(at)){el.scrollLeft=at[0];el.scrollTop=at[1];}
  }
  if(liveFocus?.id&&!liveFocus.node.isConnected){
   const active=root.ownerDocument.activeElement;
   if(!active||active===root.ownerDocument.body||active===scroller)
    [...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a,[tabindex]')]
     .find(el=>el.getClientRects().length&&focusIdentity(el)===liveFocus.id)?.focus({preventScroll:true});
  }
 }
 return {capture,restore,flush,hydrate:(key,ctx)=>intoContext(ctx,rows.get(key)?.prefs),
  observe(root,scroller,getKey,getContext=()=>null,isVisible=()=>true,scrollElement=()=>scroller){
   const remember=()=>{
    const key=getKey();if(!key)return;
    capture(key,getContext(),root,scrollElement(),isVisible());
   };
   let queued=false;
   const later=()=>{
    if(queued)return;queued=true;
    win.queueMicrotask(()=>{queued=false;remember();});
   };
   root.addEventListener('toggle',later,true);
   scroller.addEventListener('scroll',later,true);
   win.addEventListener?.('pagehide',()=>{remember();flush();});
   return remember;
  }};
}
