import {buildingWorkRate} from './building-levels.mjs';
import {GEAR,display} from './rules.mjs';
import {armoryStockItem} from './armory.mjs';
import {GEAR_BLUEPRINTS,GEAR_PARTS,gearCommissionCost,gearFinePartInputs} from './gear.mjs';
import {INDUSTRY_RECIPES,industryRecipes,industryRecipe} from './industry.mjs';
import {bindMarketBag,stampMarketBag,withdrawMarketOrigin} from './shop.mjs';
import {DAY,realmCalendarTime,realmDayLength,realmCost,realmOption,distance} from './world.mjs';

export const REQUISITION_ITEM_LIMIT=30;
export const REQUISITION_TOTAL_LIMIT=80;
const armRecipes={
 ...Object.fromEntries(Object.entries(GEAR_BLUEPRINTS).map(([item,v])=>[item,{item,name:v.name,category:GEAR[item].slot==='weapon'?({melee:'Melee',ranged:'Ranged',magic:'Magic'})[GEAR[item].line]:GEAR[item].slot==='tool'?'Tools':'Armor',gear:true}])),
 arrows:{item:'arrows',name:'Arrows',category:'Ammunition',inputs:{wood:1,fiber:1},ammo:true,seconds:3},
 bolts:{item:'bolts',name:'Bolts',category:'Ammunition',inputs:{ore:1,wood:1},ammo:true,seconds:4},
 ...Object.fromEntries(Object.values(INDUSTRY_RECIPES).filter(v=>v.station==='smith').map(v=>[v.item,{...v,category:'Smithwork'}]))
};
export const REQUISITION_CATALOG=Object.values(armRecipes);
export function realmRequisitionCatalog(s){
 if(s.stationCraftingVersion!==1)return REQUISITION_CATALOG;
 return REQUISITION_CATALOG.concat(industryRecipes('smith',s)
  .filter(r=>!Object.hasOwn(armRecipes,r.item))
  .map(r=>({...r,category:r.item.startsWith('furn_')?'Furniture & equipment':'Smithwork'})));
}
const armEntries=pack=>Object.entries(pack??{}).filter(([,n])=>n>0);
const armTotal=pack=>armEntries(pack).reduce((n,[,v])=>n+v,0);
const armSet=(pack,k,n)=>{if(n>0)pack[k]=n;else delete pack[k];};
const armShift=(from,to,k,n)=>{const moved=Math.min(from[k]??0,n);if(!moved)return 0;withdrawMarketOrigin(from,k,moved);armSet(from,k,from[k]-moved);to[k]=(to[k]??0)+moved;return moved;};
const armOk=message=>({ok:true,message}),armFail=(message)=>({ok:false,message});
const armLive=n=>!!n&&n.hp>0&&!n.dead;
const armClosed=o=>o.status==='done'||o.status==='cancelled';
const armTown=(s,f)=>s.director?.towns?.[f.id]??Object.values(s.director?.towns??{}).find(t=>t.flag===f.id);
const armDay=s=>Math.floor(realmCalendarTime(s)/DAY);
export const describeRequisitionBag=pack=>armEntries(pack).map(([k,v])=>v+' '+display(k)).join(', ')||'None';
export function describeRequisitionTime(s,seconds){
 const hours=Math.max(1,Math.ceil(seconds/realmDayLength(s)*24));
 return [hours>=24?Math.floor(hours/24)+'d':'',hours%24?hours%24+'h':''].filter(Boolean).join(' ');
}
export function realmRequisitionRecipe(s,item){
 if(typeof item!=='string')return null;
 const base=Object.hasOwn(armRecipes,item)?armRecipes[item]:null;
 const plan=industryRecipe(item,s);
 const r=(s.stationCraftingVersion===1&&plan?.station==='smith')?
  {...plan,category:base?.category??(item.startsWith('furn_')?'Furniture & equipment':'Smithwork')}:base;
 if(!r)return null;
 if(r.gear){
  const parts=new Map();
  for(const kind of GEAR_BLUEPRINTS[item].slots){
   const part=parts.get(kind);
   if(part)part.count++;
   else{
    const def=GEAR_PARTS[kind];
    parts.set(kind,{kind,name:def.name,count:1,inputs:realmCost(s,gearFinePartInputs(s,kind),'gearCost')});
   }
  }
  return {...r,inputs:gearCommissionCost(s,item),parts:[...parts.values()],count:1,seconds:DAY*1.35/realmOption(s,'commissionSpeed')};
 }
 if(r.ammo)return {...r,inputs:realmCost(s,r.inputs,'gearCost'),count:realmOption(s,'ammoYield'),seconds:r.seconds/realmOption(s,'workSpeed')};
 return {...r,seconds:r.seconds/realmOption(s,'workSpeed')};
}
export function quoteRealmRequisition(s,quantities,forge=null,{free=s.freePlay===true}={}){
 if(!quantities||typeof quantities!=='object'||Array.isArray(quantities))return armFail('Choose a valid quantity for each item.');
 const order={},requirements={},goods={},parts={};let seconds=0,total=0;
 for(const [key,n] of Object.entries(quantities)){
  const recipe=realmRequisitionRecipe(s,key);
  if(!recipe||!Number.isSafeInteger(n)||n<0||n>REQUISITION_ITEM_LIMIT)return armFail('Each quantity must be a whole number from 0 to '+REQUISITION_ITEM_LIMIT+'.');
  if(!n)continue;
  total+=n;if(total>REQUISITION_TOTAL_LIMIT)return armFail('Choose no more than '+REQUISITION_TOTAL_LIMIT+' batches in a requisition.');
  order[key]=n;goods[key]=n*recipe.count;seconds+=n*recipe.seconds;
  if(recipe.parts?.length)parts[key]=recipe.parts.map(part=>{
   const count=n*part.count;
   return {...part,count,inputs:free?{}:Object.fromEntries(armEntries(part.inputs).map(([k,v])=>[k,v*count]))};
  });
  if(!free)for(const [k,v] of armEntries(recipe.inputs))requirements[k]=(requirements[k]??0)+n*v;
 }
 return {ok:true,order,requirements,goods,parts,seconds,effectiveSeconds:seconds/buildingWorkRate(forge),total};
}
export function commissionSummary(s,flag){
 const orders=Array.isArray(flag?.requisitions)?flag.requisitions:[];
 return {active:orders.find(o=>!armClosed(o))??null,latest:orders.at(-1)??null};
}
const armSmith=(s,f,n)=>{
 const b=Object.hasOwn(s.buildings,n?.job)?s.buildings[n.job]:null;
 return armLive(n)&&n.settled&&!n.party&&!n.unit&&!n.event&&n.flag===f.id&&b?.type==='smith'&&armLive(b)&&b.flag===f.id;
};
const armAdvisor=(f,n)=>armLive(n)&&!!n.advisor&&f.advisor===n.id&&n.flag===f.id&&!n.party&&!n.unit&&!n.event;
const armStores=(s,f,api)=>api.buildingsOf(s,'store',f.id);
function armUpdateMissing(s,f,o,api){
 const stores=armStores(s,f,api),missing={};
 for(const [key,v] of armEntries(o.requirements)){
  const deficit=v-(o.loaded[key]??0)-(o.cargo[key]??0)-stores.reduce((n,b)=>n+api.freeAt(s,b,key),0);
  if(deficit>0)missing[key]=deficit;
 }
 o.missing=missing;
 return stores;
}
const armQuoteText=(s,o)=>'Required: '+describeRequisitionBag(o.requirements)+'. Forge time: about '+describeRequisitionTime(s,o.seconds/buildingWorkRate(s.buildings[o.forge]))+' of work, plus walking, rest and other orders.'+
 (armTotal(o.missing)?' Short in the storehouse: '+describeRequisitionBag(o.missing)+'.':' The listed materials are available.');
function armPlaceOrder(s,f,n,role,order,api){
 if(commissionSummary(s,f).active)return armFail('Only one requisition can be active in this town at a time.');
 const quote=quoteRealmRequisition(s,order,null,{free:role!=null&&s.freePlay===true});
 if(!quote.ok)return quote;
 if(!quote.total)return armFail('Select at least one item before finalizing.');
 if(!armStores(s,f,api).length)return armFail('Build a storehouse here before commissioning supplies.');
 const advisor=armAdvisor(f,n)?n:null,smith=advisor||!n?
  Object.values(s.people).filter(a=>armSmith(s,f,a)).sort((a,b)=>distance(a,advisor??f)-distance(b,advisor??f)||a.id.localeCompare(b.id))[0]:n;
 if(!armSmith(s,f,smith))return armFail('This town needs an assigned blacksmith and a working forge.');
 const {order:lines,requirements,goods,parts,seconds}=quote;
 const town=armTown(s,f);
 const o={id:'arms'+(++s.serial),role,owner:f.owner??2,generated:!!f.generated,town:town?.id??null,faction:town?.faction??null,smith:smith.id,forge:smith.job,advisor:advisor?.id??null,order:lines,
  requirements,goods,parts,seconds,progress:0,loaded:{},cargo:{},output:{},status:advisor?'delivering':'waiting',createdAt:s.time};
 armUpdateMissing(s,f,o,api);
 (f.requisitions??=[]).push(o);if(f.requisitions.length>12)f.requisitions.splice(0,f.requisitions.length-12);
 api.noteWorld(s,'arms.ordered',{id:o.id,flag:f.id,role,smith:o.smith,advisor:o.advisor});
 if(advisor)return armOk('I’ll take the request to '+smith.name+' and bring back the quote. You can check its progress here.');
 return armOk(armQuoteText(s,o));
}
export function createRealmNpcRequisition(s,f,order,api,advisor=null){
 if(!f?.generated||f.type!=='flag'||!armLive(f))return armFail('An established town banner is required.');
 return armPlaceOrder(s,f,armAdvisor(f,advisor)?advisor:null,null,order,api);
}
export function canOpenRequisition(s,p,n){
 if(!n||p?.ghost||!p||p.hp<=0||p.offline)return false;
 const f=s.buildings[n.flag];
 return armLive(f)&&f.type==='flag'&&!f.generated&&(f.owner??2)===p.role&&(armAdvisor(f,n)||armSmith(s,f,n));
}
export function applyRealmRequisition(s,p,n,order,api){
 if(!canOpenRequisition(s,p,n)||!api.canSpeakToCitizen(s,p,n))return armFail('The town’s ruler must speak face to face with its advisor or blacksmith.');
 if(!armAdvisor(s.buildings[n.flag],n)&&s.directed&&(p.inside!==n.job||n.inside!==n.job))return armFail('Meet the blacksmith inside their forge, or send your advisor.');
 return armPlaceOrder(s,s.buildings[n.flag],n,p.role,order,api);
}
function armNotice(s,f,o,line,api,actor){
 if(o.role!=null)api.pushReport(s,actor?.name??'Armory',line,'report',{person:actor?.id,town:f.id,privateTo:o.role});
}
function armChange(s,o,status){o.status=status;o.changedAt=s.time;}
function armCancel(s,f,o,api,reason){
 const cargo=o.outputBegun?o.output:o.loaded;
 if(!o.outputBegun)for(const [k,n] of armEntries(o.cargo))armShift(o.cargo,cargo,k,n);
 if(armTotal(cargo)){
  const anchor=s.buildings[o.forge]??f;
  // Put cancelled ingredients/finished goods in ordinary town-owned drops.
  const refund=api.depositDrop(s,api.atBuilding(anchor),cargo,f.id);
  if(!refund){o.status='refunding';o.reason=reason;return false;}
  if(o.outputBegun){refund.qualities=Object.fromEntries(armEntries(cargo).filter(([k])=>GEAR[k]).map(([k])=>[k,5]));for(const [k,n] of armEntries(cargo))stampMarketBag(refund,k,f.id,n);}
 }
 o.loaded={};o.cargo={};o.output={};armChange(s,o,'cancelled');o.reason=reason;
 armNotice(s,f,o,reason,api);
 return true;
}
export function tickRequisitionTown(s,f,api){
 const o=commissionSummary(s,f).active;
 if(!o||(o.nextCheck??0)>s.time)return;
 o.nextCheck=s.time+3;
 if(o.status==='refunding'){armCancel(s,f,o,api,o.reason);return;}
 const lost=!armLive(f)||o.owner!==(f.owner??2)||o.generated!==!!f.generated||o.town!=null&&o.faction!==(s.director?.towns?.[o.town]?.faction??null);
 const forge=s.buildings[o.forge];
 if(lost||!armLive(forge)||forge.flag!==f.id){
  armCancel(s,f,o,api,lost?'Requisition cancelled: the settlement changed hands.':'Requisition cancelled: the forge was lost.');return;
 }
 if(!armSmith(s,f,s.people[o.smith])||s.people[o.smith].job!==o.forge){
  const smith=Object.values(s.people).find(n=>n.job===o.forge&&armSmith(s,f,n));
  o.smith=smith?.id??null;
 }
 if(['delivering','returning'].includes(o.status)&&!armAdvisor(f,s.people[o.advisor])){
  if(o.status==='delivering')armCancel(s,f,o,api,'The requisition never reached the forge. The advisor is no longer available.');
  else{armChange(s,o,'waiting');armNotice(s,f,o,armQuoteText(s,o),api,s.people[o.smith]);}
 }
 if(o.status==='waiting')armUpdateMissing(s,f,o,api);
}
// Run after combat and conversation checks. The advisor and smith must walk
// every leg; cargo in transit remains linked to this order across saves.
export function tickRequisitionWorker(s,n,f,dt,api){
 const o=commissionSummary(s,f).active;if(!o||o.status==='refunding')return false;
 if(n.id===o.advisor&&armAdvisor(f,n)){
  if(o.status==='delivering'){
   const smith=s.people[o.smith],b=s.buildings[o.forge];
   if(!armSmith(s,f,smith))return false;
   if(s.directed&&(smith.inside!==b.id||n.inside!==b.id)){
    api.walkToWork(s,n,b,dt);return true;
   }
   if(distance(n,smith)>1.6){api.walk(s,n,smith,dt);return true;}
   armUpdateMissing(s,f,o,api);api.talk(s,n,smith,1.2,{ask:'Can your forge take on an armory order?',reply:armTotal(o.missing)?'I can do it, but first I need the rest of the materials.':'Yes, give me time at the forge and I’ll get it done.'});armChange(s,o,'returning');return true;
  }
  if(o.status==='returning'){
   if(s.settlementAudiences&&o.role!=null){
    armUpdateMissing(s,f,o,api);
    const delivery=api.royalQuote(s,n,f,dt,armQuoteText(s,o));
    if(delivery==='delivered'){armChange(s,o,'waiting');return true;}
    // While the ruler is away the advisor can do their normal jobs; the
    // pending quote stays on the order rather than expiring.
    return delivery==='approaching';
   }
   const p=s.players[o.role];
   const nearby=s.time-(o.changedAt??s.time)<60&&armLive(p)&&!p.offline&&!p.ghost&&distance(p,f)<=25;
   if(nearby){
    if(!api.canSpeakToCitizen(s,p,n)){api.walk(s,n,p,dt);return true;}
   }else if(!api.walk(s,n,api.atBuilding(f),dt))return true;
   if(nearby)api.talk(s,n,p,1);
   armUpdateMissing(s,f,o,api);armChange(s,o,'waiting');armNotice(s,f,o,armQuoteText(s,o),api,n);return true;
  }
  return false;
 }
 if(n.id!==o.smith||!armSmith(s,f,n)||n.job!==o.forge||['delivering','returning'].includes(o.status))return false;
 const forge=s.buildings[n.job];
 if(forge.queue?.length)return false;
 if(o.status==='waiting'){
  if((o.nextSupply??0)>s.time)return false;
  o.nextSupply=s.time+2/buildingWorkRate(forge);
  armUpdateMissing(s,f,o,api);
  if(armTotal(o.missing))return false;
  armChange(s,o,'collecting');
 }
 if(o.status==='collecting'){
  if(armTotal(o.cargo)){
   if(api.walkToWork(s,n,forge,dt))for(const [k,v] of armEntries(o.cargo))armShift(o.cargo,o.loaded,k,v);
   return true;
  }
  const lacking=armEntries(o.requirements).filter(([k,v])=>(o.loaded[k]??0)<v);
  if(lacking.length){
   const stores=armStores(s,f,api).filter(b=>lacking.some(([k])=>api.freeAt(s,b,k)>0));
   const store=stores.find(b=>b.id===o.supply)??stores.sort((a,b)=>distance(a,n)-distance(b,n)||a.id.localeCompare(b.id))[0];
   if(!store){armUpdateMissing(s,f,o,api);armChange(s,o,'waiting');return false;}
   o.supply=store.id;
   if(api.walk(s,n,api.atBuilding(store),dt)){
    bindMarketBag(store);let carry=24;for(const [k,v] of lacking)carry-=armShift(store.stock,o.cargo,k,Math.min(carry,api.freeAt(s,store,k),v-(o.loaded[k]??0)));
    delete o.supply;
   }
   return true;
  }
  armChange(s,o,'working');
 }
 if(o.status==='working'){
  if(!api.walkToWork(s,n,forge,dt))return true;
  o.progress=Math.min(o.seconds,o.progress+dt*buildingWorkRate(forge));
  if(o.progress>=o.seconds){o.loaded={};o.output={...o.goods};o.outputBegun=true;armChange(s,o,'depositing');}
  return true;
 }
 if(o.status==='depositing'){
  if((o.nextDeposit??0)>s.time)return false;
  // Crafted gear belongs in the armory, while non-equipment outputs and
  // raw inputs continue to use ordinary settlement storage. A full armory
  // does not strand a completed order if a communal storehouse has space.
  const stores=[...(api.armories?.(s,f)??[]),...armStores(s,f,api)].filter(b=>b.claimedBy==null&&armEntries(o.output).some(([k])=>
    (b.type!=='armory'||armoryStockItem(k))&&api.storeRoom(s,b,k)>0));
  const store=stores.find(b=>b.id===o.destination)??stores.sort((a,b)=>Number(b.type==='armory')-Number(a.type==='armory')||distance(a,n)-distance(b,n)||a.id.localeCompare(b.id))[0];
  if(!store){o.nextDeposit=s.time+2/buildingWorkRate(forge);return false;}
  o.destination=store.id;
  if(api.walk(s,n,api.atBuilding(store),dt)){
   let carry=24;
   for(const [k,v] of armEntries(o.output)){
    if(store.type==='armory'&&!armoryStockItem(k))continue;
    const moved=armShift(o.output,store.stock,k,Math.min(carry,v,api.storeRoom(s,store,k)));
    if(moved){stampMarketBag(store,k,f.id,moved);carry-=moved;if(GEAR[k]){store.qualities??={};store.qualities[k]=Math.max(5,store.qualities[k]??0);}}
   }
   delete o.destination;
   if(!armTotal(o.output)){
    armChange(s,o,'done');o.completedAt=s.time;o.completedDay=armDay(s);
    api.noteWorld(s,'arms.completed',{id:o.id,flag:f.id,role:o.role,goods:o.goods});
    if(!armAdvisor(f,s.people[f.advisor]))armNotice(s,f,o,'Requisition completed and delivered: '+describeRequisitionBag(o.goods)+'.',api,n);
   }
  }
  return true;
 }
 return false;
}
