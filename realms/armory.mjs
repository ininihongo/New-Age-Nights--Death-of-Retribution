import {GEAR,WEAPONS} from './rules.mjs';
import {bindMarketBag,withdrawMarketOrigin} from './shop.mjs';

export const ARMORY_ROLES={
 melee:{weapons:['quarterstaff','axe','sword','gauntlet'],armor:'armor'},
 ranged:{weapons:['bow','crossbow'],armor:'leathers'},
 magic:{weapons:['wand','spellstaff','book'],armor:'robes'}
};
export const ARMORY_TOOLS=['hatchet','pick','shovel'];
export const ARMORY_AMMO=['arrows','bolts'];
const armsKinds=[...new Set(Object.values(ARMORY_ROLES).flatMap(t=>[...t.weapons,t.armor])),'ballista',...ARMORY_AMMO,...ARMORY_TOOLS];
const armsLive=o=>!!o&&o.hp>0&&!o.dead&&!o.buried;
const armsAmount=n=>Number.isFinite(n)&&n>0?Math.floor(n):0;

// Pick a complete loadout before removing anything. Each item may come from
// a different warehouse in the same settlement, but never from stock promised
// to a caravan. The caller supplies its authoritative spendable quantity.
export function selectRealmKit(kind,stores,free){
 const spec=Object.hasOwn(ARMORY_ROLES,kind)?ARMORY_ROLES[kind]:null;
 if(!spec)return null;
 const find=keys=>{
  for(const depot of stores)if(armsLive(depot)&&depot.type==='store'){
   const item=keys.find(k=>free(depot,k)>=1);
   if(item)return {depot,item};
  }
  return null;
 };
 const weapon=find(spec.weapons),armor=find([spec.armor]);
 return weapon&&armor?{weapon,armor}:null;
}

export function issueRealmKit(kit,n,free){
 if(!kit||Object.values(kit).some(({depot,item})=>!armsLive(depot)||free(depot,item)<1))return false;
 for(const [slot,{depot,item}] of Object.entries(kit)){
  const quality=depot.qualities?.[item];
  bindMarketBag(depot);withdrawMarketOrigin(depot.stock,item,1);
  if(--depot.stock[item]===0){delete depot.stock[item];if(depot.qualities)delete depot.qualities[item];}
  n.pack??={};n.quality??={};n.pack[item]=(n.pack[item]??0)+1;
  n[slot]=item;n.quality[item]=quality??1;
 }
 return true;
}

export function realmArmoryOverview(stores,residents,free,flag=null){
 const stock=Object.fromEntries(armsKinds.map(k=>[k,0])),tools={},holders={},ready={},deployed={};
 for(const depot of stores)if(armsLive(depot)&&depot.type==='store')for(const k of armsKinds)if(depot.stock?.[k]>0)stock[k]+=armsAmount(free(depot,k));
 for(const [kind,spec] of Object.entries(ARMORY_ROLES)){
  ready[kind]=Math.min(stock[spec.armor],spec.weapons.reduce((sum,k)=>sum+stock[k],0));
  deployed[kind]=0;
 }
 for(const k of ARMORY_TOOLS){tools[k]=stock[k];holders[k]=0;}
 const rangedUsers=Object.fromEntries(ARMORY_AMMO.map(k=>[k,0]));
 let defense=0;
 for(const n of residents)if(armsLive(n)&&n.settled&&!n.child&&!n.party){
  for(const k of ARMORY_TOOLS)if(n.pack?.[k]>0||n.gearItems?.[n.gearEquipped?.[k]]?.durability>0)holders[k]++;
  const role=n.unit?.kind??n.watch?.kind,weapon=n.weapon??n.watch?.issued;
  if(!Object.hasOwn(deployed,role)||!Object.hasOwn(WEAPONS,weapon)||!n.watch&&!n.armor)continue;
  deployed[role]++;
  const ammo=WEAPONS[weapon].ammo;
  if(role==='ranged'&&Object.hasOwn(rangedUsers,ammo))rangedUsers[ammo]++;
  const def=Object.hasOwn(GEAR,n.armor)?GEAR[n.armor].defense??0:0;
  if(!flag||Math.hypot(n.x-flag.x,n.y-flag.y)<=36)defense+=Math.max(1,1+Math.floor((WEAPONS[weapon].damage+def)/7));
 }
 const rating=defense===0?'Unprotected':defense<8?'Light watch':defense<19?'Defended':'Fortified';
 return {stock,tools,holders,ready,deployed,rangedUsers,defense,rating};
}
