import {portablePerspectiveProgress} from './perspective-bending.mjs';
import {restoreSpellMediaGear,isSpellMediaKind} from './spell-media.mjs';
import {migrateLegacyFoodBag} from './food-items.mjs';
import {cleanWrittenGrimoire} from './elemental-channel.mjs';
import {skillHotbars} from './reinforced-skills.mjs';
import {isProceduralPick} from './procedural-special.mjs';
import {safeCarryPackCopy} from './carry-packs.mjs';
import {validateHumanAppearance} from './appearance.mjs';
import {FURNITURE_ITEMS} from './architecture.mjs';
import {REALM_WEAPON_MOUNTS,realmWeaponMountOptions,realmTwoHanded} from './gear.mjs';
import {COMMODITIES,GEAR,STATS,canonicalPossessionSpell,mergePossessionScrollStack} from './rules.mjs';
export const livingId=value=>typeof value==='string'&&/^[0-9a-f]{32}$/.test(value);
export const livingTicket=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
export const newLivingId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
export const livingEnded=p=>!!p&&(!!p.runEnded||p.hp<=0&&!p.rescue);
export const isLiving=p=>!!p&&!p.soulForm&&!p.soulChannel&&!p.runEnded&&!p.rescue&&Number.isFinite(p.hp)&&p.hp>0;
export const heroName=value=>typeof value==='string'?value.replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,30):'';
const dict=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
const num=(v,min,max,def)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:def;
const fields=(obj,keys,fn)=>Object.fromEntries(keys.flatMap(k=>{const v=fn(Object.hasOwn(obj,k)?obj[k]:undefined,k);return v===undefined?[]:[[k,v]];}));
const array=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
const strings=(v,max)=>array(v,max).filter(x=>typeof x==='string'&&/^[\w-]{1,48}$/.test(x));
const partId=k=>/^gear-(?:\d{1,10}-)?\d{1,16}$/.test(k);
const part=(v,id)=>({id,kind:strings([v?.kind],1)[0],rarity:num(v?.rarity,0,4,0),potency:num(v?.potency,0,10000),durability:num(v?.durability,0,20000)});
const gearRows=(o,max,fn)=>Object.fromEntries(Object.entries(dict(o)).slice(0,max).filter(([k])=>partId(k)).map(([k,v])=>[k,fn(v,k)]));
export const livingPackItemAllowed=item=>COMMODITIES.includes(item)||Object.hasOwn(FURNITURE_ITEMS,item);
export function livingProfile(p){
 const appearance=validateHumanAppearance(p?.appearance);
 if(!isLiving(p)||!appearance)return null;
 const inventory={...dict(p.pack)};
 mergePossessionScrollStack(inventory);
 migrateLegacyFoodBag(inventory);
 const pack=fields(inventory,[...COMMODITIES,...Object.keys(FURNITURE_ITEMS)],(v,k)=>Number.isInteger(v)?num(v,1,k==='scrollPossessBody'?199998:99999):undefined);
 const carrySource=p.carryPacks?structuredClone(p.carryPacks):null;
 for(const row of Object.values(carrySource?.items??{}))migrateLegacyFoodBag(row?.pack);
 const packLayout=safeCarryPackCopy(carrySource,livingPackItemAllowed);
 return {appearance,...(packLayout?{carryPacks:packLayout}:{}),name:heroName(p.name),hp:num(p.hp,.00001,100000,1),mana:num(p.mana,0,100000,0),stamina:num(p.stamina,0,100000,0),
  food:num(p.food,0,100000,0),water:num(p.water,0,100000,0),pack,
  quality:fields(dict(p.quality),Object.keys(GEAR),v=>num(v,1,5)),
  weapon:Object.hasOwn(GEAR,p.weapon)&&GEAR[p.weapon].slot==='weapon'&&pack[p.weapon]?p.weapon:null,
  ...(p.weaponHand==='off'&&!realmTwoHanded(p.weapon)?{weaponHand:'off'}:{}),
  ...(Object.hasOwn(GEAR,p.auxWeapon)&&GEAR[p.auxWeapon].slot==='weapon'&&!realmTwoHanded(p.auxWeapon)&&
   pack[p.auxWeapon]>(p.auxWeapon===p.weapon&&!p.gearEquipped?.weapon?1:0)?{auxWeapon:p.auxWeapon}:{}),
  armor:Object.hasOwn(GEAR,p.armor)&&GEAR[p.armor].slot==='armor'&&pack[p.armor]?p.armor:null,
  ...Object.fromEntries(Object.entries(REALM_WEAPON_MOUNTS).flatMap(([slot,key])=>
   realmWeaponMountOptions(p[key]).includes(slot)?[[key,p[key]],[key+'Quality',num(p[key+'Quality'],1,5)]]:[])),
  ...(p.offhand==='woodShield'&&pack.woodShield?{offhand:'woodShield'}:{}),
  stats:fields(dict(p.stats),Object.keys(STATS),v=>Number.isSafeInteger(v)?num(v,1,Number.MAX_SAFE_INTEGER,1):1),
  points:Math.floor(num(p.points,0,Number.MAX_SAFE_INTEGER,0)),xp:Math.floor(num(p.xp,0,Number.MAX_SAFE_INTEGER,0)),
  title:heroName(p.title),talentSeed:num(p.talentSeed,0,0xffffffff),age:num(p.age,0,150),
  ...(portablePerspectiveProgress(p)?{perspectiveProgress:portablePerspectiveProgress(p)}:{}),
  learnedSpells:[...new Set(strings(p.learnedSpells,32).map(canonicalPossessionSpell))],readySpell:canonicalPossessionSpell(strings([p.readySpell],1)[0]),
  ...(p.bandageInstant===true?{bandageInstant:true}:{}),...(p.skillBars?{skillBars:skillHotbars(p)}:{}),specialPicks:[...new Set((Array.isArray(p.specialPicks)?p.specialPicks:[]).filter(x=>typeof x==='string'&&(/^[\w-]{1,48}$/.test(x)||isProceduralPick(x))))],specialSlots:array(p.specialSlots,3).map(x=>strings([x],1)[0]??null),
  gearItems:gearRows(p.gearItems,100,(v,id)=>isSpellMediaKind(v?.kind)?restoreSpellMediaGear(id,v):({kind:strings([v?.kind],1)[0],parts:array(v?.parts,5).filter(q=>typeof q?.id==='string'&&partId(q.id)).map(q=>part(q,q.id)),sockets:array(v?.sockets,5).map(q=>strings([q],1)[0]??null),durability:num(v?.durability,0,20000),...(v?.kind==='book'&&v.elementalBook?{elementalBook:cleanWrittenGrimoire(v.elementalBook),elementalPage:num(v.elementalPage,0,999999999,0)}:{})})),
  gearParts:gearRows(p.gearParts,200,part),
  gearEquipped:fields(dict(p.gearEquipped),['weapon','auxWeapon','armor','hatchet','pick','shovel','backWeapon','hipWeapon'],v=>typeof v==='string'&&partId(v)?v:undefined),
  gearSkills:fields(dict(p.gearSkills),Object.keys(dict(p.gearSkills)).filter(k=>/^[a-zA-Z][\w-]{0,45}$/.test(k)).slice(0,100),v=>num(v,0,60)),
  gearRunes:fields(dict(p.gearRunes),Object.keys(dict(p.gearRunes)).filter(k=>/^[a-zA-Z][\w-]{0,45}$/.test(k)).slice(0,30),v=>num(v,0,40))};
}
const roomId=v=>typeof v==='string'&&/^r[0-9a-f]{32}$/.test(v);
export function livingCopy(raw){
 if(raw?.schema!==1||!livingId(raw.id)||!Number.isInteger(raw.life)||raw.life<0||raw.life>100000)return null;
 const profile=livingProfile(raw.profile);if(!profile)return null;
 const tickets=Object.fromEntries(Object.entries(dict(raw.tickets)).slice(0,32).filter(([k,v])=>roomId(k)&&livingTicket(v)));
 const visited=Array.from(new Set([...array(raw.visited,64).filter(roomId),...Object.keys(tickets)]));
 return {schema:1,id:raw.id,life:raw.life,profile,tickets,visited,label:heroName(raw.label)||profile.name||'Wayfarer',at:num(raw.at,0,9e15,0)};
}
export const copyKey=c=>c.id+':'+c.life;
export function createLivingRoster({read,write}){
 function state(){
  const data=read()??{};
  return {entries:array(data.entries,60).map(livingCopy).filter(Boolean),dead:array(data.dead,250).filter(k=>typeof k==='string'&&/^[0-9a-f]{32}:\d{1,6}$/.test(k))};
 }
 function list(){const st=state();return st.entries.filter(c=>!st.dead.includes(copyKey(c))).sort((a,b)=>b.at-a.at);}
 function find(id,life){return list().find(c=>c.id===id&&c.life===life);}
 function remember(raw){
  const c=livingCopy(raw);if(!c)return false;const st=state(),key=copyKey(c);if(st.dead.includes(key))return false;
  const old=st.entries.find(x=>x.id===c.id);
  if(old?.life>c.life)return false;
  if(old&&old.life===c.life){c.tickets={...old.tickets,...c.tickets};c.visited=Array.from(new Set([...old.visited,...c.visited]));}
  st.entries=[c,...st.entries.filter(x=>x.id!==c.id)].slice(0,60);return !!write(st);
 }
 function bury(id,life){
  if(!livingId(id))return;const st=state(),key=id+':'+life;if(st.dead.includes(key))return;
  st.dead=[key,...st.dead].slice(0,250);st.entries=st.entries.filter(c=>copyKey(c)!==key);write(st);
 }
 return {list,find,remember,bury};
}
