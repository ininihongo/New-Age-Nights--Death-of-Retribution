import {cleanInventoryGridPins} from './inventory-grid.mjs';
// Pockets are intentionally just large enough to craft the first sack.
export const PACK_POCKET_CAPACITY=8;
export const CARRY_PACK_LIMIT=24;
// Portable data's safety bound is separate from playable carry weight.
export const CARRY_PACK_COPY_LIMIT=100000;
export const CARRY_PACKS=Object.freeze({
 sack:Object.freeze({name:'Sack',capacity:60,slots:Object.freeze(['hand']),cost:Object.freeze({cloth:4,fiber:2})}),
 bag:Object.freeze({name:'Bag',capacity:100,slots:Object.freeze(['body','hand']),cost:Object.freeze({cloth:8,fiber:4})}),
 backpack:Object.freeze({name:'Backpack',capacity:200,slots:Object.freeze(['back','hand']),cost:Object.freeze({cloth:16,fiber:8})})
});
const packKinds=Object.keys(CARRY_PACKS);
export const physicalPackId=id=>typeof id==='string'&&/^(?:annex-[1-8]:)?pck[1-9][0-9]{0,14}$/.test(id);
export const physicalPackKind=kind=>packKinds.includes(kind)?CARRY_PACKS[kind]:null;
export function freshCarryPacks(){return {active:null,items:{},pockets:{pack:{}}};}
export function carryPackLayout(p){
 const slots={hand:null,body:null,back:null};
 for(const item of Object.values(p?.carryPacks?.items??{}))if(physicalPackKind(item.kind)?.slots.includes(item.slot))slots[item.slot]=item.id;
 return slots;
}
export function visibleCarryPackPose(p){
 const slots=carryPackLayout(p),items=p?.carryPacks?.items??{};
 return {hand:items[slots.hand]?.kind??null,body:items[slots.body]?.kind??null,back:items[slots.back]?.kind??null};
}
export function cleanPhysicalPack(record,max,allowed){
 let count=0;
 const pack={},quality={};
 for(const [key,qty] of Object.entries(record?.pack??{})){
  if(!allowed(key)||key==='gold'||!Number.isSafeInteger(qty)||qty<=0)continue;
  const take=Math.min(qty,max-count);if(take<=0)break;
  pack[key]=take;count+=take;
  const q=record.quality?.[key];if(Number.isInteger(q)&&q>0&&q<=5)quality[key]=q;
 }
 const gridPins=cleanInventoryGridPins(record?.gridPins);
 return {pack,...(Object.keys(quality).length?{quality}:{}),...(gridPins.length?{gridPins}:{} )};
}
// Use only for portable player-provided living copies, never for authentic realm
// state. Active contents are the hero's ordinary pack field in the same record.
export function safeCarryPackCopy(raw,allowed){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const layout=freshCarryPacks(),taken=new Set();
 for(const [id,row] of Object.entries(raw.items??{}).slice(0,CARRY_PACK_LIMIT)){
  const kind=physicalPackKind(row?.kind);if(!physicalPackId(id)||!kind)continue;
  const slot=kind.slots.includes(row.slot)&&!taken.has(row.slot)?row.slot:null;
  if(slot)taken.add(slot);
  const active=raw.active===id&&slot;
  const contents=cleanPhysicalPack(row,CARRY_PACK_COPY_LIMIT,allowed);
  layout.items[id]={id,kind:row.kind,slot,...(active?{pack:{},...(contents.gridPins?{gridPins:contents.gridPins}:null)}:contents)};
  if(active)layout.active=id;
 }
 // Old saves may deliberately remain over their new capacity until unloaded.
 const pockets=cleanPhysicalPack(raw.pockets,100000,allowed);
 layout.pockets=layout.active?pockets:{pack:{},...(pockets.gridPins?{gridPins:pockets.gridPins}:null)};
 const haul=cleanPhysicalPack(raw.haul,CARRY_PACK_COPY_LIMIT,allowed);if(Object.keys(haul.pack).length){
  if(['main','off','both'].includes(raw.haul?.hand))haul.hand=raw.haul.hand;
  layout.haul=haul;
 }
 return layout;
}
// A worn pack exposes its stored cargo through actor.pack. Before merging
// estates, return that cargo to its own item; never pour it into the heir's pack.
function mergePackContents(target,source){
 target.pack??={};
 for(const [k,n] of Object.entries(source.pack??{})){
  if(!Number.isFinite(n)||n<=0)continue;
  target.pack[k]=(target.pack[k]??0)+n;
  if(source.quality?.[k]){target.quality??={};target.quality[k]=Math.max(target.quality[k]??0,source.quality[k]);}
  if(Array.isArray(source.marketOrigins?.[k])){
   target.marketOrigins??={};
   (target.marketOrigins[k]??=[]).push(...source.marketOrigins[k].map(r=>({...r})));
  }
 }
}
export function graftInheritedPacks(s,target,estate,retainSlots=false){
 const e=estate?.carryPacks;
 if(!e)return;
 const t=target.carryPacks??=freshCarryPacks();
 if(retainSlots&&!t.active&&!Object.keys(t.items).length){
  // A soul retaining its own outfit can keep the worn pack equipped. Only
  // the recipient's previously unused item space is moved back to pockets.
  const worn=e.active&&e.items?.[e.active];
  if(worn&&!Object.keys(target.pack??{}).some(k=>k!=='gold'&&target.pack[k]>0)){
   target.carryPacks=e;return;
  }
 }
 const active=e.active&&e.items?.[e.active],pockets=e.pockets??{pack:{}};
 if(active&&estate.pack){
  const contents={pack:{},quality:{},marketOrigins:{}};
  for(const [k,n] of Object.entries(estate.pack)){
   if(!Number.isFinite(n)||n<=0||k==='gold')continue;
   // Equipped loose items remain part of the outfit, not stored cargo.
   const light=estate.portableLight?.kind;
   const worn=[estate.weapon,estate.armor,estate.offhand].includes(k)||light&&k==='furn_'+light;
   const kept=worn?1:0,take=Math.max(0,n-kept);
   if(!take)continue;
   contents.pack[k]=take;
   if(estate.quality?.[k])contents.quality[k]=estate.quality[k];
   let remaining=take;
   if(Array.isArray(estate.marketOrigins?.[k])){
    const moved=[],left=[];
    for(const row of estate.marketOrigins[k]){
     if(!Number.isFinite(row?.amount)||row.amount<=0)continue;
     const qty=Math.min(remaining,row.amount);remaining-=qty;
     if(qty)moved.push({...row,amount:qty});
     if(row.amount>qty)left.push({...row,amount:row.amount-qty});
    }
    if(moved.length)contents.marketOrigins[k]=moved;
    estate.marketOrigins[k]=left;
   }
   if(kept)estate.pack[k]=kept;
   else{delete estate.pack[k];if(estate.quality)delete estate.quality[k];}
  }
  mergePackContents(active,contents);
 }
 for(const [id,pack] of Object.entries(e.items??{})){
  let key=id;while(Object.hasOwn(t.items,key)||Object.hasOwn(s.drops??{},key))key='pck'+(++s.serial);
  t.items[key]={...pack,id:key,slot:null};
 }
 if(t.active)mergePackContents(t.pockets??={pack:{}},pockets);
 else mergePackContents(estate,pockets);
 if(e.haul)mergePackContents(t.haul??={pack:{}},e.haul);
}
