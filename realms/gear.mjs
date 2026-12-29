import {restoreSpellMediaGear,isSpellMediaKind} from './spell-media.mjs';
import {cleanWrittenGrimoire} from './elemental-channel.mjs';
import {cargoUsesMass,itemMassTicks} from './item-mass.mjs';
import {GEAR} from './rules.mjs';

const TWO_HANDED_REALM_GEAR=new Set(['quarterstaff','bow','crossbow','ballista','spellstaff','pick','shovel','shepherdCrook','classOar','bucket','dirtBucket']);
export const realmTwoHanded=kind=>TWO_HANDED_REALM_GEAR.has(kind);
const twoHandedRawFreight=new Set(['wood','plank','stone','ore','granite','basalt','gabbro','peridotite','water','dirt','wetDirt','sand','clay','ice','ironBloom']);
export const realmBulkyHandCargo=pack=>Object.entries(pack??{}).some(([item,n])=>n>0&&(twoHandedRawFreight.has(item)||n>=5));
export const REALM_WEAPON_MOUNTS=Object.freeze({back:'backWeapon',hip:'hipWeapon'});
const fitHipWeapons=new Set(['axe','sword','gauntlet','wand','book','spellScroll','spellCard','spellDeck','parchmentRoll']);
const weaponBackSlots=Object.freeze(['back']);
const weaponBothSlots=Object.freeze(['back','hip']);
const noWeaponMounts=Object.freeze([]);
export function realmWeaponMountOptions(kind){
 if(typeof kind!=='string'||!Object.hasOwn(GEAR,kind)||GEAR[kind].slot!=='weapon'||kind==='ballista')return noWeaponMounts;
 return fitHipWeapons.has(kind)?weaponBothSlots:weaponBackSlots;
}
import {hash,realmCost} from './world.mjs';

export const GEAR_RARITIES=['Common','Fine','Rare','Epic','Master'];
export const GEAR_PARTS=Object.fromEntries(Object.entries({
 stave:['Staff shaft',{wood:2},'agility'],
 wrap:['Bound grip',{wood:1,fiber:1},'agility'],
 haft:['Hardwood haft',{wood:2},'strength'],
 axeHead:['Axe head',{ore:2},'strength'],
 blade:['Forged blade',{ore:2},'strength'],
 guard:['Guard and pommel',{ore:1},'endurance'],
 knuckles:['Knuckle plates',{ore:2},'endurance'],
 limb:['Bow limbs',{wood:3},'agility'],
 string:['Bowstring',{fiber:2},'agility'],
 stock:['Crossbow stock',{wood:2},'perception'],
 latch:['Trigger assembly',{ore:2},'perception'],
 frame:['Ballista frame',{wood:6,ore:2},'strength'],
 windlass:['Winding mechanism',{wood:2,ore:3,fiber:1},'perception'],
 focus:['Crystal focus',{crystal:1},'intelligence'],
 greaterFocus:['Runed crystal cluster',{crystal:2},'intelligence'],
 binding:['Book binding',{fiber:3,ore:1},'intelligence'],
 leaves:['Inscribed leaves',{fiber:3,crystal:1},'intelligence'],
 mail:['Riveted mail panels',{ore:4},'endurance'],
 buckles:['Fitted buckles',{ore:1,fiber:1},'endurance'],
 lining:['Padded lining',{fiber:2},'endurance'],
 hide:['Supple hide panels',{fiber:4,wood:1},'agility'],
 cloth:['Runespun cloth',{fiber:4},'intelligence'],
 thread:['Enchanted embroidery',{fiber:2,crystal:2},'intelligence'],
 pickHead:['Miner’s pick head',{ore:2},'strength'],
 shovelHead:['Shovel blade',{ore:1},'endurance']
}).map(([kind,[name,cost,stat]])=>[kind,{name,cost,stat}]));

export const GEAR_BLUEPRINTS=Object.fromEntries(Object.entries({
 quarterstaff:['stave','wrap'], axe:['axeHead','haft','wrap'], sword:['blade','guard','wrap'],gauntlet:['knuckles','wrap'],
 bow:['limb','string','wrap'],crossbow:['stock','limb','latch','string'],ballista:['frame','limb','windlass','string'],
 wand:['stave','focus'],spellstaff:['stave','greaterFocus','wrap'],book:['binding','leaves','focus'],
 armor:['mail','lining','buckles'],leathers:['hide','lining','wrap'],robes:['cloth','thread','lining'],
 hatchet:['axeHead','haft'],pick:['pickHead','haft'],shovel:['shovelHead','haft']
}).map(([kind,slots])=>[kind,{name:GEAR[kind].name,slot:GEAR[kind].slot,slots}]));

export const GEAR_RUNES={
 ember:{name:'Ember rune',cost:{crystal:1,ore:1},slot:'weapon',description:'+3 damage'},
 reach:{name:'Horizon rune',cost:{crystal:1,fiber:2},slot:'weapon',description:'Extends the weapon’s reach'},
 ward:{name:'Ward rune',cost:{crystal:1,ore:1},slot:'armor',description:'+2 defense'},
 temper:{name:'Temper rune',cost:{ore:2,crystal:1},slot:'any',description:'+18 maximum durability'},
 harvest:{name:'Prospector rune',cost:{crystal:1,stone:3},slot:'tool',description:'+1 resource yield; further reduces digging stamina for shovels'}
};

const gearOwn=(o,k)=>typeof k==='string'&&o!=null&&Object.hasOwn(o,k)?o[k]:null;
const gearClamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const gearRound=v=>Math.round(v*10)/10;
const gearRoll=(s,serial,kind,salt)=>hash(s.seed,serial,[...kind].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0),salt);
const gearThings=o=>Object.entries(o??{}).filter(([,n])=>typeof n==='number'&&n>0);
const GEAR_PACK_LIMIT=100;
const GEAR_PART_LIMIT=200;

export function generateGearPart(kind,rarity,roll=.5,id=''){
 if(!gearOwn(GEAR_PARTS,kind)||!Number.isInteger(rarity)||rarity<0||rarity>=GEAR_RARITIES.length||!Number.isFinite(roll))return null;
 const v=gearClamp(roll,0,1);
 return {id,kind,rarity,potency:gearRound(1+rarity*1.75+v*.9),durability:12+rarity*7+Math.floor(v*6)};
}
export function gearCraftRank(p,part){
 const def=gearOwn(GEAR_PARTS,part);if(!def)return 0;
 const practice=p.gearSkills?.[part]??0,stat=Math.min(10,p.stats?.[def.stat]??1);
 return Math.min(10,Math.floor((stat-1)*.68)+Math.floor(practice/3));
}
function partRarity(rank,roll){
 if(rank>=7&&roll<.10+(rank-7)*.14)return 4;
 if(rank>=5&&roll<.25+(rank-5)*.078)return 3;
 if(rank>=3&&roll<.42+(rank-3)*.067)return 2;
 return roll<.20+rank*.11?1:0;
}
const GEAR_REFINED_PARTS={
 blade:{ironBar:1},axeHead:{ironBar:1},guard:{ironFittings:1},knuckles:{ironBar:1},
 latch:{ironFittings:1},pickHead:{ironBar:1},shovelHead:{ironBar:1},mail:{ironBar:2},
 lining:{cloth:1},hide:{leather:2},cloth:{dyedCloth:2},string:{yarn:1},wrap:{strap:1},
 buckles:{ironFittings:1,strap:1},haft:{plank:2},stave:{plank:2},stock:{plank:2}
};
export function gearRefinedPartCost(part){return gearOwn(GEAR_REFINED_PARTS,part);}
export function gearPartInputs(s,part,raw=false){
 return !raw&&s?.stationCraftingVersion===1?gearRefinedPartCost(part)??gearOwn(GEAR_PARTS,part)?.cost:gearOwn(GEAR_PARTS,part)?.cost;
}
// A common component may benefit from available refined base shape, but
// only paid yarn and cloth make a new item eligible for a higher grade.
export function gearCommonPartInputs(s,part){
 const raw=gearOwn(GEAR_PARTS,part)?.cost;
 return raw?.fiber?raw:gearPartInputs(s,part);
}
export function gearFinePartInputs(s,part){
 const base=gearPartInputs(s,part);if(!base)return null;
 const materials={...base,yarn:(base.yarn??0)+1,cloth:(base.cloth??0)+1};
 if(materials.fiber){materials.yarn+=Math.ceil(materials.fiber/2);delete materials.fiber;}
 return materials;
}
// Components can come from different crafts; complete modular gear is still assembled at a forge.
const componentCraftStation=Object.freeze({
 wrap:'hand',string:'hand',lining:'hand',cloth:'hand',thread:'hand',leaves:'hand',
 stave:'workshop',haft:'workshop',limb:'workshop',stock:'workshop',hide:'tannery'
});
export function gearPartStation(s,kind){
 if(!gearOwn(GEAR_PARTS,kind))return null;
 return s?.stationCraftingVersion===1?gearOwn(componentCraftStation,kind)??'smith':'smith';
}
export const gearPartInBuilding=(s,kind,type)=>{
 const station=gearPartStation(s,kind);
 return !!station&&(type==='smith'||station!=='hand'&&(station==='workshop'?type==='joinery':type===station));
};
export const gearPartAtFixture=(s,kind,fixture)=>{
 const station=gearPartStation(s,kind);
 return !!station&&(['forge','anvil'].includes(fixture)||station==='workshop'&&fixture==='bench'||station==='tannery'&&fixture==='vat');
};
export const gearPartStationName=(s,kind)=>({
 hand:'By hand',workshop:'Workshop Table or Joinery',tannery:'Tannery or tanning vat',smith:'Blacksmith forge'
})[gearPartStation(s,kind)]??'';
export function gearCommissionCost(s,kind,raw=false){
 const d=gearOwn(GEAR_BLUEPRINTS,kind);if(!d)return null;
 const out={};for(const part of d.slots)
  for(const [k,n] of Object.entries(realmCost(s,raw?gearPartInputs(s,part,true):gearFinePartInputs(s,part),'gearCost')))out[k]=(out[k]??0)+n;
 return out;
}
function baseDurability(parts){
 return 16+parts.reduce((n,p)=>n+p.durability,0);
}
export const MAX_RUNE_CHARGE=3;
export function gearRuneCharge(item,index){
 const rune=item?.sockets?.[index];if(!gearOwn(GEAR_RUNES,rune)||rune==='temper')return 0;
 const q=item.runeCharge?.[index];return Number.isInteger(q)?gearClamp(q,0,MAX_RUNE_CHARGE):MAX_RUNE_CHARGE;
}
export function setGearRuneCharge(item,index,value){
 if(!gearOwn(GEAR_RUNES,item?.sockets?.[index])||item.sockets[index]==='temper'||!Number.isInteger(value))return false;
 if(!item.runeCharge)item.runeCharge=item.sockets.map((r,i)=>gearRuneCharge(item,i));
 item.runeCharge[index]=gearClamp(value,0,MAX_RUNE_CHARGE);return true;
}
function validRunes(item){
 return Array.isArray(item?.sockets)?item.sockets.filter((r,i)=>gearOwn(GEAR_RUNES,r)&&(r==='temper'||gearRuneCharge(item,i)>0)): [];
}
export const gearCursed=item=>item?.curse==='wightBrand';
export function gearStats(item){
 if(item?.spellMedia)return {damage:0,defense:0,reach:0,yield:0,condition:100,maxDurability:1,durability:1};
 const g=gearOwn(GEAR,item?.kind);
 if(!g||!item.parts?.length)return null;
 const mean=item.parts.reduce((n,p)=>n+p.potency,0)/item.parts.length;
 const runes=validRunes(item);
 const wear=gearClamp(item.durability/item.maxDurability,0,1),working=wear>0;
 const penalty=(wear<.25?.76:wear<.55?.90:1)*(gearCursed(item)?.8:1);
 const extra=k=>runes.filter(v=>v===k).length;
 return {
  damage:g.damage&&working?gearRound((g.damage+Math.max(0,mean-1)*1.25+extra('ember')*3)*penalty):0,
  defense:g.defense&&working?Math.max(0,gearRound((g.defense+Math.max(0,mean-1)*.52+extra('ward')*2)*penalty)-(item.kind==='armor'?Math.max(0,Math.min(24,Math.floor(item.meltedMail??0))):0)):0,
  reach:g.range&&working?gearRound(g.range+Math.max(0,mean-1)*.045+
   extra('reach')*(g.line==='melee'?.18:1.3)):0,
  yield:g.slot==='tool'&&working?1+Math.floor(mean/2.5*penalty)+extra('harvest'):0,
  condition:Math.round(wear*100),maxDurability:item.maxDurability,durability:item.durability
 };
}
export function gearBuild(kind,parts,id){
 const def=gearOwn(GEAR_BLUEPRINTS,kind);
 if(!def||!Array.isArray(parts)||parts.length!==def.slots.length||new Set(parts.map(p=>p?.id)).size!==parts.length||
    parts.some((p,i)=>p?.kind!==def.slots[i]))return null;
 const rarity=Math.floor(parts.reduce((a,p)=>a+p.rarity,0)/parts.length+1e-6);
 const sockets=Array(1+Number(rarity>=2)+Number(rarity>=3)).fill(null),maxDurability=baseDurability(parts);
 return {id,kind,rarity,parts:parts.map(p=>({...p})),durability:maxDurability,maxDurability,sockets};
}
export function gearEquippedItem(p,slot){
 const entry=gearOwn(p.gearItems,p.gearEquipped?.[slot]);
 const slotted=slot==='weapon'||slot==='auxWeapon'||slot==='armor'||slot==='backWeapon'||slot==='hipWeapon';
 return entry&&(slotted?p[slot]===entry.kind:slot===entry.kind)?entry:null;
}
export function gearWear(item,n=1){
 if(!item||!(item.durability>0))return false;
 item.durability=Math.max(0,item.durability-n);
 return item.durability===0;
}
function gearPay(p,cost){
 const list=gearThings(cost);
 if(list.some(([k,n])=>!(p.pack[k]>=n)))return false;
 for(const [k,n] of list){p.pack[k]-=n;if(p.pack[k]===0)delete p.pack[k];}
 return true;
}
function gearId(s){
 let id;
 do{id='gear-'+s.seed+'-'+(++s.serial);}
 while(Object.values(s.players??{}).some(p=>gearOwn(p.gearItems,id)||gearOwn(p.gearParts,id))||
  Object.values(s.ballistae??{}).some(b=>b.gearItem?.id===id));
 return id;
}
const gearBad=error=>({ok:false,message:error});
const gearGood=(message,xp=0)=>({ok:true,message,xp});
export function gearForgeAction(s,p,b,a,canFit=()=>true,spend=null){
 const materialsFor=(materials,label,product)=>{
  if(spend){
   const paid=spend(materials,cargoUsesMass(s)?{[product]:1}:1);
   return paid.missingCraftInputs?gearBad('Your pack lacks the materials for this '+label+', and there are not enough nearby.'):paid;
  }
  if(!canFit(1-Object.entries(materials).reduce((n,[k,q])=>n+(k==='gold'?0:q),0)))return gearBad('Make room in your pack first.');
  return gearPay(p,materials)?{ok:true}:gearBad('Your pack lacks the materials for this '+label+'.');
 };
 if(a.action==='gearPart'){
  const part=gearOwn(GEAR_PARTS,a.part);if(!part)return gearBad('Choose a valid component.');
  if(Object.keys(p.gearParts??{}).length>=GEAR_PART_LIMIT)return gearBad('Assemble some components before making more.');
  const fine=a.material==='fine';
  const cost=fine?gearFinePartInputs(s,a.part):s.stationCraftingVersion===1?gearCommonPartInputs(s,a.part):a.material==='refined'?gearRefinedPartCost(a.part):part.cost;
  if(!cost)return gearBad('That component has no refined-material recipe.');
  const materials=realmCost(s,cost,'gearCost');
  const paid=materialsFor(materials,'component','part:'+a.part);if(!paid.ok)return paid;
  const rank=gearCraftRank(p,a.part),id=gearId(s);
  const rarity=fine?partRarity(rank,gearRoll(s,s.serial,a.part,612)):0;
  const entry=generateGearPart(a.part,rarity,gearRoll(s,s.serial,a.part,621),id);
  if(s.freePlay===true)entry.freePlay=true;
  (p.gearParts??={})[id]=entry;
  const skills=p.gearSkills??={};skills[a.part]=Math.min(60,(skills[a.part]??0)+1);
  return gearGood(GEAR_RARITIES[rarity]+' '+part.name+' crafted.',3);
 }
 if(a.action==='gearAssemble'){
  const def=gearOwn(GEAR_BLUEPRINTS,a.kind);
  const free=s.freePlay===true&&Array.isArray(a.parts)&&a.parts.length===0;
  if(!def||!Array.isArray(a.parts)||!free&&a.parts.length!==def.slots.length)return gearBad('Choose a blueprint and a component for every slot.');
  if(Object.keys(p.gearItems??{}).length>=GEAR_PACK_LIMIT)return gearBad('Your modular gear pack is full.');
  const ids=a.parts,parts=free?def.slots.map((slot,i)=>({...generateGearPart(slot,0,.5,'part-'+i),freePlay:true})):ids.map(v=>gearOwn(p.gearParts,v));
  if(parts.some(part=>part?.broken))return gearBad('Replace each broken component before reassembling the weapon. Melt broken metal components down at the forge.');
  const entry=gearBuild(a.kind,parts,'');
  if(!entry)return gearBad('Each slot needs a distinct, matching component from your pack.');
  if((cargoUsesMass(s)||free)&&typeof canFit==='function'&&!canFit(cargoUsesMass(s)?(itemMassTicks(a.kind)-(free?0:parts.reduce((n,part)=>n+itemMassTicks('part:'+part.kind),0)))/100:1))return gearBad('Make room in your pack first.');
  entry.id=gearId(s);if(free)for(const part of entry.parts)part.id=gearId(s);
  for(const id of ids)delete p.gearParts[id];
  (p.gearItems??={})[entry.id]=entry;
  return gearGood(GEAR_RARITIES[entry.rarity]+' '+def.name+' assembled.',10);
 }
 if(a.action==='gearRune'){
  const rune=gearOwn(GEAR_RUNES,a.rune);if(!rune)return gearBad('Choose a rune to inscribe.');
  if((p.gearRunes?.[a.rune]??0)>=40)return gearBad('You already have forty of this rune.');
  const materials=realmCost(s,rune.cost,'gearCost');
  const paid=materialsFor(materials,'rune','rune');if(!paid.ok)return paid;
  const runes=p.gearRunes??={};runes[a.rune]=(runes[a.rune]??0)+1;
  return gearGood(rune.name+' inscribed.',4);
 }
 if(a.action==='gearScrapPart'){
  const part=gearOwn(p.gearParts,a.part);
  if(!part)return gearBad('Choose a component to dismantle.');
  const smelt=part.broken===true&&!!GEAR_PARTS[part.kind].cost.ore;
  if(smelt&&cargoUsesMass(s)&&!canFit((itemMassTicks('ironBar')-itemMassTicks('part:'+part.kind))/100))return gearBad('Make room for the reclaimed iron bar first.');
  delete p.gearParts[part.id];
  if(part.freePlay===true)return gearGood('Component dismantled. No ingredients were paid for it.');
  const material=smelt?'ironBar':Object.keys(GEAR_PARTS[part.kind].cost)[0];p.pack[material]=(p.pack[material]??0)+1;
  return gearGood(smelt?'Melted down the broken component and recovered one Iron Bar.':'Component dismantled. Recovered one '+material+'.');
 }
 const entry=gearOwn(p.gearItems,a.gear);
 if(!entry)return gearBad('Choose modular gear from your pack.');
 if(isSpellMediaKind(entry.kind))return gearBad('Writing media cannot be dismantled, repaired or fitted with forge runes.');
 if(a.action==='gearSalvage'){
  if(Object.values(p.gearEquipped??{}).includes(entry.id))return gearBad('Unequip this gear before dismantling it.');
  if(entry.parts.some(part=>part.broken)){
   const box=p.gearParts??={};
   if(Object.keys(box).length+entry.parts.length>GEAR_PART_LIMIT||entry.parts.some(part=>gearOwn(box,part.id)))return gearBad('Make room for the dismantled components first.');
   if(cargoUsesMass(s)&&!canFit((entry.parts.reduce((weight,part)=>weight+itemMassTicks('part:'+part.kind),0)-itemMassTicks(entry.kind))/100))return gearBad('Make room for the dismantled components first.');
   for(const part of entry.parts)box[part.id]=part;
   delete p.gearItems[entry.id];delete p.equipmentStorage?.['gear:'+entry.id];
   return gearGood('Weapon dismantled. Replace the marked broken part, then reassemble. Fitted runes cannot be reused.');
  }
  delete p.gearItems[entry.id];
  if(entry.parts[0].freePlay===true)return gearGood('Gear dismantled. No ingredients were paid for its salvageable component.');
  const material=Object.keys(GEAR_PARTS[entry.parts[0].kind].cost)[0];p.pack[material]=(p.pack[material]??0)+1;
  return gearGood('Gear dismantled. Recovered one '+material+'. Fitted runes cannot be reused.');
 }
 if(a.action==='gearSocket'){
  const r=gearOwn(GEAR_RUNES,a.rune),idx=a.socket;
  if(!r||r.slot!=='any'&&r.slot!==GEAR[entry.kind].slot)return gearBad('This rune does not fit that kind of gear.');
  if(!Number.isInteger(idx)||idx<0||idx>=entry.sockets.length||entry.sockets[idx])return gearBad('Choose an open rune slot.');
  if(!(p.gearRunes?.[a.rune]>0))return gearBad('Inscribe this rune first.');
  p.gearRunes[a.rune]--;if(!p.gearRunes[a.rune])delete p.gearRunes[a.rune];
  entry.sockets[idx]=a.rune;if(a.rune!=='temper')setGearRuneCharge(entry,idx,MAX_RUNE_CHARGE);
  if(a.rune==='temper'){entry.durability+=18;entry.maxDurability+=18;}
  return gearGood(r.name+' fitted.',3);
 }
 if(a.action==='gearCharge'){
  const idx=a.socket;if(!Number.isInteger(idx)||!gearOwn(GEAR_RUNES,entry.sockets[idx])||entry.sockets[idx]==='temper'||gearRuneCharge(entry,idx)>=MAX_RUNE_CHARGE)return gearBad('Choose a depleted magical rune.');
  const cost=realmCost(s,{crystal:1},'gearCost'),paid=spend?spend(cost,0):gearPay(p,cost)?{ok:true}:gearBad('Bring one crystal.');
  if(!paid.ok)return paid;
  setGearRuneCharge(entry,idx,MAX_RUNE_CHARGE);return gearGood('Rune reservoir recharged.');
 }
 if(a.action==='gearRepair'){
  if(entry.parts.some(part=>part.broken))return gearBad('Dismantle this weapon and replace its broken component before reassembling it.');
  if(entry.durability===entry.maxDurability&&!entry.meltedMail)return gearBad('This gear does not need repairs.');
  const cost=gearRepairCost(s,entry);
  const paid=spend?spend(cost,0):gearPay(p,cost)?{ok:true}:gearBad('Bring the required repair material.');
  if(!paid.ok)return paid;
  entry.durability=entry.maxDurability;delete entry.meltedMail;
  return gearGood(GEAR[entry.kind].name+' repaired.');
 }
 return gearBad('Choose a forge action.');
}
export function gearRepairCost(s,item){
 const d=gearOwn(GEAR_BLUEPRINTS,item?.kind);if(!d)return {};
 const cost=GEAR_PARTS[d.slots[0]].cost,material=Object.keys(cost)[0];
 return realmCost(s,{[material]:Math.max(1,Math.ceil((item.maxDurability-item.durability)/18),item.kind==='armor'?Math.max(0,Math.min(24,Math.floor(item.meltedMail??0))):0)},'gearCost');
}
export function gearEquipAction(p,a){
 const slots=['weapon','armor','hatchet','pick','shovel'];
 if(a.action==='gearUnequip'){
  const base=a.slot==='weapon'||a.slot==='armor';
  if(!slots.includes(a.slot)||!p.gearEquipped?.[a.slot]&&!(base&&p[a.slot]))return gearBad('Choose an equipped item.');
  if(p.gearEquipped)delete p.gearEquipped[a.slot];
  if(base)p[a.slot]=null;
  return gearGood('Gear unequipped.');
 }
 const item=gearOwn(p.gearItems,a.gear);
 if(!item||!GEAR[item.kind])return gearBad('Choose modular gear from your pack.');
 if(p.gearEquipped?.backWeapon===item.id||p.gearEquipped?.hipWeapon===item.id)return gearBad('Draw that weapon from its body slot.');
 if(item.kind==='ballista')return gearBad('Deploy the mini-ballista on the ground to use it.');
 if(!item.durability)return gearBad('Repair this item before equipping it.');
 const g=GEAR[item.kind],slot=g.slot==='tool'?item.kind:g.slot;
 (p.gearEquipped??={})[slot]=item.id;if(slot==='weapon'||slot==='armor')p[slot]=item.kind;
 return gearGood(g.name+' equipped.');
}
export function gearClaimOrder(p,b,a){
 const order=gearOwn(b.gearOrders,a.order);
 if(!order||order.role!==p.role)return gearBad('This commission is not ready for you.');
 if(Object.keys(p.gearItems??{}).length>=GEAR_PACK_LIMIT)return gearBad('Your modular gear pack is full.');
 (p.gearItems??={})[order.item.id]=order.item;delete b.gearOrders[a.order];
 return gearGood(GEAR[order.item.kind].name+' collected.');
}
export function gearForgeCommission(s,p,b,kind,spend=null){
 const free=s.freePlay===true,d=gearOwn(GEAR_BLUEPRINTS,kind),req=free?{}:gearCommissionCost(s,kind);
 if(!d)return gearBad('Choose gear to commission.');
 if(b.queue.length+Object.keys(b.gearOrders??{}).length>=12)return gearBad('Collect completed orders once the forge queue is full.');
 const paid=spend?spend(req):gearPay(p,req)?{ok:true}:gearBad('Your pack lacks the full commission materials.');
 if(!paid.ok)return paid;
 b.queue.push({id:gearId(s),modular:true,item:kind,req,loaded:{...req},progress:0,role:p.role,parts:[],...(free?{freePlay:true}:{})});
 return gearGood('Commission queued. The smith will make each component before assembling it.');
}
export function gearFinishCommission(s,b,o,duration){
 const def=gearOwn(GEAR_BLUEPRINTS,o.item);if(!def)return false;
 const parts=o.parts??=[],limit=Math.min(def.slots.length,Math.floor(o.progress/duration*(def.slots.length+1)));
 for(let i=parts.length;i<limit;i++){
  const kind=def.slots[i],id=gearId(s);
  const part=generateGearPart(kind,4,gearRoll(s,s.serial,kind,639),id);
  if(o.freePlay===true)part.freePlay=true;parts.push(part);
 }
 if(o.progress<duration||parts.length!==def.slots.length)return false;
 const item=gearBuild(o.item,parts,gearId(s));if(!item)return false;
 (b.gearOrders??={})[o.id]={id:o.id,role:o.role,item};return true;
}

// A signed transfer grants permission to import a player's record, not to
// trust arbitrary shapes or derived stats from another installation.
const gearTransferId=id=>typeof id==='string'&&/^gear-(?:\d{1,10}-)?\d{1,16}$/.test(id);
function restorePart(id,part){
 const low=generateGearPart(part?.kind,part?.rarity,0,id),high=generateGearPart(part?.kind,part?.rarity,1,id);
 if(!gearTransferId(id)||!low||!Number.isFinite(part.potency)||part.potency<low.potency||part.potency>high.potency||
    !Number.isInteger(part.durability)||part.durability<low.durability||part.durability>high.durability)return null;
 return {...low,potency:gearRound(part.potency),durability:part.durability,...(part.freePlay===true?{freePlay:true}:{}),...(part.broken===true?{broken:true}:{})};
}
export function restoreModularGear(p,source){
 const parts={},items={},runes={},skills={},equipped={},consumed=new Set();
 for(const [id,row] of Object.entries(source.gearItems??{}).slice(0,GEAR_PACK_LIMIT)){
  if(!gearTransferId(id)||!row||!Array.isArray(row.parts)||row.parts.length>5)continue;
  if(isSpellMediaKind(row.kind)){const media=restoreSpellMediaGear(id,row);if(media)items[id]=media;continue;}
  const payload=row.parts.map(q=>restorePart(q?.id,q));
  if(payload.some(q=>!q||consumed.has(q.id)))continue;
  const item=gearBuild(row.kind,payload,id);if(!item)continue;
  if(Array.isArray(row.sockets))for(let i=0;i<item.sockets.length;i++){
   const r=gearOwn(GEAR_RUNES,row.sockets[i]);
   if(r&&(r.slot==='any'||r.slot===GEAR[item.kind].slot)){
    item.sockets[i]=row.sockets[i];if(item.sockets[i]==='temper')item.maxDurability+=18;
   }
  }
  if(gearCursed(row)){item.curse='wightBrand';if(row.curseKnown===true)item.curseKnown=true;}
  if(Array.isArray(row.runeCharge))for(let i=0;i<item.sockets.length;i++)if(Number.isInteger(row.runeCharge[i]))setGearRuneCharge(item,i,row.runeCharge[i]);
  item.durability=Number.isInteger(row.durability)?gearClamp(row.durability,0,item.maxDurability):item.maxDurability;
  if(item.parts.some(part=>part.broken))item.durability=0;
  if(item.kind==='armor'&&Number.isInteger(row.meltedMail)&&row.meltedMail>0&&row.meltedMail<=24)item.meltedMail=row.meltedMail;
  if(Number.isInteger(row.excavationWear)&&row.excavationWear>0&&row.excavationWear<10)item.excavationWear=row.excavationWear;
  if(item.kind==='book'&&row.elementalBook){
   item.elementalBook=cleanWrittenGrimoire(row.elementalBook);
   const n=row.elementalPage;if(Number.isInteger(n)&&n>=0&&n<=999999999)item.elementalPage=n;
  }
  items[id]=item;for(const {id} of payload)consumed.add(id);
 }
 for(const [id,row] of Object.entries(source.gearParts??{}).slice(0,GEAR_PART_LIMIT)){
  const part=restorePart(id,row);if(part&&!consumed.has(id))parts[id]=part;
 }
 for(const k of Object.keys(GEAR_RUNES))if(Number.isInteger(source.gearRunes?.[k])&&source.gearRunes[k]>0)runes[k]=Math.min(40,source.gearRunes[k]);
 for(const k of Object.keys(GEAR_PARTS))if(Number.isInteger(source.gearSkills?.[k])&&source.gearSkills[k]>0)skills[k]=Math.min(60,source.gearSkills[k]);
 const assigned=new Set();
 for(const slot of ['weapon','auxWeapon','armor','hatchet','pick','shovel','backWeapon','hipWeapon']){
  const id=source.gearEquipped?.[slot],item=gearOwn(items,id),g=item&&GEAR[item.kind];
  const mount=slot==='backWeapon'?'back':slot==='hipWeapon'?'hip':null;
  if(!g||assigned.has(id)||item.kind==='ballista'||(mount?
   source[slot]!==item.kind||!realmWeaponMountOptions(item.kind).includes(mount):
   (g.slot==='tool'?item.kind:g.slot)!==(slot==='auxWeapon'?'weapon':slot)||slot==='auxWeapon'&&realmTwoHanded(item.kind)))continue;
  assigned.add(id);equipped[slot]=id;if(slot==='weapon'||slot==='auxWeapon'||slot==='armor'||mount)p[slot]=item.kind;
 }
 for(const slot of ['weapon','armor'])if(!equipped[slot]&&source.gearEquipped?.[slot]&&!p.pack?.[p[slot]])p[slot]=null;
 if(Object.keys(items).length)p.gearItems=items;
 if(Object.keys(parts).length)p.gearParts=parts;
 if(Object.keys(runes).length)p.gearRunes=runes;
 if(Object.keys(skills).length)p.gearSkills=skills;
 if(Object.keys(equipped).length)p.gearEquipped=equipped;
}
