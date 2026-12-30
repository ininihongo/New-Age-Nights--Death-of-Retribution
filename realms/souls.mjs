import {commitPerspectiveImport} from './perspective-bending.mjs';
import {graftInheritedPacks} from './carry-packs.mjs';
import {REALM_WEAPON_MOUNTS,realmWeaponMountOptions} from './gear.mjs';
// Authoritative soul/body state. Never put an archived character in a public view.
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o??{},k)?o[k]:undefined;
const fail=message=>({ok:false,message}), ok=message=>({ok:true,message});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hasBody=b=>b&&b.hp>0&&!b.dead;
const physicalOnly=['perspectiveLesson','perspectiveTemporary','perspectiveOffers','perspectiveNotice','perspectiveTeaching','perspectiveLessonRetry','perspectiveCastAt','soulForm','soulGender','soulTether','soulDue','soulPossession','soulExpired',
 'soulChannel','elementalGlow','bandageChannel','bandageRecovery','soulLinkKind','ghost','sneaking','previewSneak','goal','task','combat','combatCue','guardHeld','guardUntil','bed','rest','rescue',
 'bodyCart','bodyCarry','carryIce','iceCarryPose','carryingPlayerRole','nav','strideLease','sprinting','mouseFacing','offline','autoSprintActive','sprintExhausted',
 'deathHistory','lastRecordedDeath','deathIncident','soulExitReason','wardHP','standAfter','soulObservedDeath','soulFallen','soulLast','soulEstate','soulSuccession','soulTemplateSource','estateClaimsReleased','runEnded','soulVersion'];
const spatial=['x','y','inside','houseHeight','houseRamp','aimX','aimY','face'];
const identity=['role','id','vision','fogRevision','offline','clearanceMove','deathHistory'];
function pose(p){return Object.fromEntries(spatial.filter(k=>p[k]!=null).map(k=>[k,p[k]]));}
export const isSoul=p=>p?.soulForm==='ghost'||p?.soulForm==='orb';
export function soulState(s){return s.soulWorld??={vessels:{},spirits:{},saved:{},serial:0};}
function snapshot(p){
 commitPerspectiveImport(p);
 const b=structuredClone(p);
 for(const k of [...physicalOnly,'vision','fogRevision'])delete b[k];
 return b;
}
// Deeds and territory remain registered to the authenticated seat. While
// disembodied the seat cannot exercise their rights. Move portable property
// out of the physical body so another soul cannot claim the same items.
const estateKeys=['carriedSlots','pack','marketOrigins','quality','gearItems','gearParts','gearEquipped','gearRunes','weapon','weaponHand','auxWeapon','armor','offhand','backWeapon','backWeaponQuality','backWeaponOrigins','hipWeapon','hipWeaponQuality','hipWeaponOrigins','portableLight','carryPacks',
 'warPlanPapers','industryBatch','fixtureUses','home','estateWill','husbandryHand','husbandryOtherHand','earthHands','wetSoilBucket','equipmentStorage','livingId','life','quests','localQuests','residentFavor','learnedSpells','readySpell','gearSkills'];
function takeEstate(p){
 const estate={};
 for(const key of estateKeys)if(p[key]!==undefined){estate[key]=p[key];delete p[key];}
 return estate;
}
function holdEstate(s,p){
 if(s.soulVersion!==2||!(p.role>=2)||isSoul(p))return;
 if(!p.soulEstate){
  const prior=String(p.familyIdentity??p.id)+':'+(p.life??0);
  const fixtureOwner=p.familyIdentity??p.id+'@'+(p.life??0);
  p.soulEstate={...takeEstate(p),authorityLife:prior,fixtureOwner};
 }
}
function combineCounts(a,b){
 const out={...a};
 for(const [k,n] of Object.entries(b??{}))if(Number.isFinite(n)&&n>0)out[k]=(out[k]??0)+n;
 return out;
}
function combineMax(a,b){
 const out={...a};
 for(const [k,n] of Object.entries(b??{}))if(Number.isFinite(n))out[k]=Math.max(out[k]??0,n);
 return out;
}
function estateOrigins(q,e){
 if(!q.marketOrigins&&!e.marketOrigins)return;
 const merged={};
 // Trim against each original bag separately before addition so an
 // untracked stack never becomes locally made simply by being inherited.
 for(const source of [q,e])for(const [item,rows] of Object.entries(source.marketOrigins??{})){
  let available=source.pack?.[item]??0;
  if(!Number.isFinite(available)||!Array.isArray(rows))continue;
  for(const row of rows){
   if(available<=0)break;
   if(typeof row?.flag!=='string'||!Number.isFinite(row.amount)||row.amount<=0)continue;
   const amount=Math.min(available,row.amount);available-=amount;
   const bin=(Object.hasOwn(merged,item)?merged[item]:(merged[item]=[]));
   const prior=bin.find(p=>p.flag===row.flag);
   if(prior)prior.amount+=amount;
   else bin.push({flag:row.flag,amount});
  }
 }
 q.marketOrigins=merged;
}
function restoreEstate(s,q,p,inherit=false){
 const e=p.soulEstate;if(!e)return;
 const carried=e.carriedSlots??{};
 if(inherit){
  // Inheritance yields loose belongings, not automatic armor or held gear.
  for(const row of Object.values(carried))if(row.component)(e.gearParts??={})[row.component.id]=row.component;
  else if(row.rune){e.gearRunes??={};e.gearRunes[row.rune]=(e.gearRunes[row.rune]??0)+row.qty;}
  else if(row.item&&!row.gear&&!row.pack&&(row.qty??0)>0){
   e.pack??={};e.pack[row.item]=(e.pack[row.item]??0)+row.qty;
   if(row.quality){e.quality??={};e.quality[row.item]=Math.max(row.quality,e.quality[row.item]??0);}
   if(row.origins?.length){e.marketOrigins??={};(e.marketOrigins[row.item]??=[]).push(...row.origins);}
  }
 }
 // Current effective gear, owned belongings and learned spells come with
 // the soul. Keepsake items already present in an unowned vessel are merged.
 graftInheritedPacks(s,q,e,!inherit);
 estateOrigins(q,e);
 q.pack=combineCounts(q.pack,e.pack);
 q.quality=combineMax(q.quality,e.quality);
 q.gearRunes=combineCounts(q.gearRunes,e.gearRunes);
 q.gearSkills=combineMax(q.gearSkills,e.gearSkills);
 const taken=new Set([...Object.keys(q.gearItems??{}),...Object.keys(q.gearParts??{}),
  ...Object.values(q.gearItems??{}).flatMap(o=>(o.parts??[]).map(u=>u.id))]);
 const remap=new Map(),newId=id=>{
  if(!taken.has(id)){taken.add(id);return id;}
  let k;do{k='gear-'+s.seed+'-'+(++s.serial);}while(taken.has(k));
  taken.add(k);return k;
 };
 for(const [id,item] of Object.entries(e.gearItems??{})){
  const dest=newId(id);remap.set(id,dest);
  (q.gearItems??={})[dest]={...item,id:dest,parts:(item.parts??[]).map(u=>({...u,id:newId(u.id)}))};
 }
 for(const [id,part] of Object.entries(e.gearParts??{})){
  const dest=newId(id);(q.gearParts??={})[dest]={...part,id:dest};
 }
 for(const [slot,id] of Object.entries(e.gearEquipped??{}))if(!['backWeapon','hipWeapon'].includes(slot)&&remap.has(id))
  (q.gearEquipped??={})[slot]=remap.get(id);
 for(const slot of ['weapon','auxWeapon','armor']){
  if(!e[slot])continue;
  q[slot]=e[slot];
  if(q.gearEquipped?.[slot]&&!remap.has(e.gearEquipped?.[slot]))delete q.gearEquipped[slot];
 }
 if(e.weapon)q.weaponHand=e.weaponHand==='off'&&!q.auxWeapon?'off':undefined;
 if(e.offhand&&!q.offhand)q.offhand=e.offhand;
 for(const [slot,key] of Object.entries(REALM_WEAPON_MOUNTS)){
  const kind=e[key];
  if(!realmWeaponMountOptions(kind).includes(slot))continue;
  const modular=remap.get(e.gearEquipped?.[key]);
  if(e.gearEquipped?.[key]&&!modular)continue;
  if(!q[key]){
   q[key]=kind;
   if(modular)(q.gearEquipped??={})[key]=modular;
   else{
    if(e[key+'Quality'])q[key+'Quality']=e[key+'Quality'];
    if(e[key+'Origins'])q[key+'Origins']=e[key+'Origins'];
   }
  }else if(!modular){
   let id;do{id='estate-ground-'+(++s.serial);}while(Object.hasOwn(s.drops??{},id));
   (s.drops??={})[id]={id,x:q.x,y:q.y,inside:q.inside??null,houseHeight:q.houseHeight??0,ownerRole:q.role,
    pack:{[kind]:1},qualities:{[kind]:e[key+'Quality']??1},
    ...(e[key+'Origins']?.length?{marketOrigins:{[kind]:e[key+'Origins']}}:{}),label:'Inherited equipment'};
  }
 }
 if(!inherit&&Object.keys(carried).length){
  q.carriedSlots={};for(const [slot,row] of Object.entries(carried)){
   const kind=row.gear?remap.get(row.gear):null;
   if(row.gear&&!kind)continue;
   if(row.pack&&!q.carryPacks?.items?.[row.pack])continue;
   q.carriedSlots[slot]={...row,...(kind?{gear:kind}:{})};
  }
 }
 if(e.portableLight)q.portableLight=e.portableLight;
 if(e.industryBatch)q.industryBatch=e.industryBatch;
 if(e.fixtureUses)q.fixtureUses=combineMax(q.fixtureUses,e.fixtureUses);
 if(e.fixtureOwner){
  const claim=state=>{
   const batch=state?.batch;
   if(batch&&batch.ownerRole==null&&batch.owner===e.fixtureOwner){
    if(q.role!=null)batch.ownerRole=q.role;
    else if(inherit)batch.owner=q.familyIdentity??q.id;
   }
  };
  for(const b of Object.values(s.buildings??{})){
   claim(b.yardClutter?.state);
   for(const state of Object.values(b.fixtureState??{}))claim(state);
  }
  for(const row of Object.values(s.outdoorFurniture??{}))claim(row.state);
 }
 if(e.home!=null)q.home=e.home;else if(!inherit)delete q.home;
 if(!inherit){
  for(const k of ['estateWill','husbandryHand','husbandryOtherHand','earthHands','wetSoilBucket','equipmentStorage'])if(e[k]!==undefined)q[k]=e[k];
  delete q.livingId;delete q.life;
  if(e.livingId)q.livingId=e.livingId;
  if(e.life!=null||e.livingId)q.life=Math.max(e.life??0,p.soulFallen?.id===e.livingId?(p.soulFallen?.life??-1)+1:0);
 }
 q.quests={...q.quests,...e.quests};
 if(e.localQuests)q.localQuests={...q.localQuests,...e.localQuests};
 if(e.residentFavor)q.residentFavor={...q.residentFavor,...e.residentFavor};
 if(e.learnedSpells?.length)q.learnedSpells=[...new Set([...(q.learnedSpells??[]),...e.learnedSpells])];
 if(e.readySpell)q.readySpell=e.readySpell;
 const office=s.social?.warOffices?.[q.role];
 if(office&&office.life===e.authorityLife&&s.social.faction?.[q.role]===office.owner)
  office.life=String(q.familyIdentity??q.id)+':'+(q.life??0);
 if(e.warPlanPapers?.length)q.warPlanPapers=[...new Set([...(q.warPlanPapers??[]),...e.warPlanPapers])];
}
// An inheritance consumes the original assets once. Skill learned in a
// lifetime is not a possession: the heir uses their own perks and spells.
export function inheritSoulProperty(s,q,p){
 const keys=['carriedSlots','pack','marketOrigins','quality','gearItems','gearParts','gearEquipped','gearRunes','weapon','weaponHand','auxWeapon','armor','offhand','backWeapon','backWeaponQuality','backWeaponOrigins','hipWeapon','hipWeaponQuality','hipWeaponOrigins','portableLight','carryPacks',
  'warPlanPapers','industryBatch','fixtureUses','home'];
 const from=p.soulEstate??p,e={};
 for(const k of keys)if(from[k]!==undefined){e[k]=from[k];delete from[k];}
 e.fixtureOwner=from.fixtureOwner??p.familyIdentity??(p.role?p.id+'@'+(p.life??0):p.id);
 e.authorityLife=from.authorityLife;
 restoreEstate(s,q,{soulEstate:e},true);
 if(q.role==null&&from!==p)delete p.soulEstate;
}
function oldCorpseEstate(s,p,day){
 const last=p.soulLast;
 if(!last||!Number.isFinite(p.soulDue)||!Number.isFinite(last.x+last.y))return {};
 const marked=Object.values(s.drops??{}).filter(d=>d.corpse?.shape==='person'&&d.corpse.name===(last.name??'Fallen wayfarer')&&
  !d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&gap(last,d)<1e-6&&Math.abs(d.corpse.fadesAt-p.soulDue-day)<1e-6);
 if(marked.length!==1)return {};
 const d=marked[0],e=takeEstate({...last});
 // The previous version put conventional items on the corpse, but not
 // modular gear. Recover surviving stacks only, never re-credit looted goods.
 e.pack=d.pack??{};e.quality=d.qualities??{};
 d.pack={};d.qualities={};
 for(const slot of ['weapon','auxWeapon','armor'])if(e[slot]&&!e.pack[e[slot]]&&!e.gearItems?.[e.gearEquipped?.[slot]])delete e[slot];
 return e;
}
export function migrateSoulEstates(s,day){
 const w=soulState(s);
 for(const p of Object.values(s.players??{})){
  if(!(p.role>=2)||p.soulEstate)continue;
  const b=own(w.vessels,p.soulTether);
  if(!isSoul(p)){
   // A pre-update projection may already be driving a vessel. Their
   // inventory from before the cast still physically exists at the anchor.
   if(b?.soulTetherRole===p.role){
    const current=takeEstate(p),authorityLife=String(b.familyIdentity??p.id)+':'+(b.life??0);
    p.soulEstate={...takeEstate(b),authorityLife,fixtureOwner:b.familyIdentity};
    const body={...p,...current};restoreEstate(s,body,{soulEstate:p.soulEstate,soulFallen:p.soulFallen});
    delete body.soulEstate;Object.assign(p,body);delete p.soulEstate;
   }
   continue;
  }
  // Don't recreate previously looted contents from an archival snapshot.
  // Only transfer property from a still-present body once.
  const former=b?.soulTetherRole===p.role?b:Object.values(w.vessels).find(v=>v.soulRole===p.role&&v.soulOrigin&&
   v.soulOrigin===(p.soulLast?.familyIdentity??p.soulLast?.id+'@'+(p.soulLast?.life??0)));
  p.soulEstate=former?takeEstate(former):oldCorpseEstate(s,p,day);
  for(const k of ['home','livingId','life'])if(p.soulEstate[k]==null&&p.soulLast?.[k]!=null)p.soulEstate[k]=p.soulLast[k];
  if(p.soulLast){
   p.soulEstate.authorityLife=String(p.soulLast.familyIdentity??p.id)+':'+(p.soulLast.life??0);
   p.soulEstate.fixtureOwner=p.soulLast.familyIdentity??p.id+'@'+(p.soulLast.life??0);
  }
 }
}
const actualSaveId=b=>b?.livingId??(b?.role>=2?b.id:null);
const validSaveTime=at=>Number.isFinite(at)&&at>0&&at<=8.64e15;
export function recordSoulSave(s,b,at){
 const id=actualSaveId(b);
 if(typeof id!=='string'||!id||!hasBody(b)||isSoul(b)||b.rescue||b.soulChannel||!validSaveTime(at))return false;
 const w=soulState(s);
 (w.saved??={})[id]={...snapshot(b),soulSavedAt:at};
 return true;
}
function savedSoulRows(s){
 const w=s.soulWorld,rows=new Map();
 const players=Object.values(s.players??{}).filter(p=>p.role>=2);
 const living=players.map(p=>[p,isSoul(p)?p.soulLast:p]);
 for(const [key,b] of Object.entries(w?.saved??{})){
  const id=actualSaveId(b);
  // Legacy projections used their physical body's family ID as an archive key.
  // Keep only records keyed to a player's real character, never vessel aliases.
  if(key!==id||b.soulVessel||(!b.livingId&&living.some(([p,a])=>p.id===b.id&&a?.livingId)))continue;
  rows.set(id,b);
 }
 for(const [p,b] of living){
  const id=p.soulEstate?.livingId??actualSaveId(b);
  if(b&&id&&!rows.has(id))rows.set(id,b);
 }
 return rows;
}
function createBody(s,p,{tether=null}={}){
 const w=soulState(s),b=snapshot(p);
 b.soulOrigin=p.soulOrigin??p.familyIdentity??(p.role?p.id+'@'+(p.life??0):p.id);b.familyIdentity??=b.soulOrigin;b.soulRole=p.role??p.soulRole??null;
 b.id='vessel-'+(++w.serial); b.role=null;b.soulVessel=true;b.soulTetherRole=tether;
 b.soulPlacedAt=Date.now();
 w.vessels[b.id]=b;
 return b;
}
function convert(s,p,form,at,until,{tether=null,exitReason=null}={}){
 // The old row is pinned to its body before the seat leaves it.
 if(!isSoul(p)&&p.role>=2&&s.social?.faction?.[p.role]&&!s.social.factionBodies?.[p.role])
  (s.social.factionBodies??={})[p.role]={id:p.familyIdentity??p.soulOrigin??p.id+'@'+(p.life??0),name:p.name??'Wayfarer'};
 const q={};
 for(const k of identity)if(p[k]!==undefined)q[k]=p[k];
 const gender=p.soulGender??p.appearance?.gender??p.gender??'male';
 const name=p.name??'Wayfarer',fallback=p.soulLast??snapshot(p);
 if (!isSoul(p))q.soulLast=fallback;
 else q.soulLast=p.soulLast;
 if(p.soulFallen)q.soulFallen=p.soulFallen;
 if(p.lastRecordedDeath)q.lastRecordedDeath=p.lastRecordedDeath;
 if(exitReason??p.soulExitReason)q.soulExitReason=exitReason??p.soulExitReason;
 if(p.soulSuccession)q.soulSuccession=p.soulSuccession;
 if(p.estateClaimsReleased)q.estateClaimsReleased=true;
 if(p.soulEstate)q.soulEstate=p.soulEstate;
 Object.assign(q,pose(at),{hp:1,mana:0,stamina:100,food:100,water:100,pack:{},quality:{},stats:{},buffs:{},quests:{},
  name,soulForm:form,soulGender:gender,soulDue:until,soulTether:tether});
 if(tether)q.soulLinkKind=p.soulLinkKind??form;
 q.clearanceMove=(p.clearanceMove??0)+1;
 replace(p,q);
}
function replace(p,q){for(const k of Object.keys(p))delete p[k];Object.assign(p,q);}
function withBody(s,p,b,tether=null,api){
 api?.bindFaction?.(s,p);
 const q=snapshot(b);
 for(const k of identity)if(p[k]!==undefined)q[k]=p[k];
 // Body identity follows the vessel. Seat identity and explored map do not.
 q.familyIdentity=b.familyIdentity??b.soulOrigin??b.id;
 q.possessedBody=q.familyIdentity;
 if(p.soulFallen)q.soulFallen=p.soulFallen;
 q.clearanceMove=(p.clearanceMove??0)+1;
 q.stats??={};q.quests??={};q.buffs??={};q.pack??={};q.quality??={};
 q.xp??=0;q.points??=0;q.mana??=100;q.stamina??=100;q.food??=100;q.water??=100;
 delete q.soulVessel;delete q.soulTetherRole;delete q.soulRole;delete q.soulPlacedAt;delete q.soulSavedAt;
 if(tether){q.soulTether=tether;q.soulLinkKind=p.soulLinkKind;}
 restoreEstate(s,q,p);
 api?.foundations?.(s,q);
 api?.adoptVessel?.(s,p,b,q);
 replace(p,q);
}
function release(s,b,api,returning=null){
 if(!b)return false;
 delete s.soulWorld.vessels[b.id];
 const origin=b.soulTetherRole==null?null:s.players[b.soulTetherRole];
 if(origin&&origin!==returning&&origin.soulTether===b.id) sever(s,origin,api);
 return true;
}
function sever(s,p,api){
 const projected=p.soulLinkKind==='orb';
 if((projected||isSoul(p))&&!p.lastRecordedDeath)p.soulExitReason??={cause:'soulTetherLost'};
 delete p.soulTether;delete p.soulLinkKind;
 if(projected&&!isSoul(p)&&hasBody(p)){
  api.drop(s,p);holdEstate(s,p);
  const body=createBody(s,p);
  convert(s,p,'ghost',body,api.now(s)+api.life);
 }
 if(p.soulForm==='orb')p.soulForm='ghost';
 if(isSoul(p)&&p.soulDue==null)p.soulDue=api.now(s)+api.life;
}
function same(a,b,api){return api.same(a,b);}
export function soulView(s,p,known){
 const w=s.soulWorld;if(!w)return null;
 const copy=b=>({id:b.id,x:b.x,y:b.y,hp:b.hp,name:b.name,appearance:b.appearance,gender:b.gender,...(b.bodyScale==null?{}:{bodyScale:b.bodyScale}),
  aimX:b.aimX,aimY:b.aimY,face:b.face,inside:b.inside,houseHeight:b.houseHeight,soulVessel:true,soulChanneling:b.soulTetherRole!=null});
 const vessels=Object.fromEntries(Object.entries(w.vessels).filter(([,b])=>hasBody(b)&&known(b.x,b.y)).map(([k,b])=>[k,copy(b)]));
 const spirits=isSoul(p)?Object.fromEntries(Object.entries(w.spirits).filter(([,n])=>known(n.x,n.y))):{};
 return {vessels,spirits};
}
export function realmSoulRoster(s){
 const w=s.soulWorld,actor=(id,a)=>({id,name:a.name??a.creature??'Unnamed character'});
 const bodies=[...Object.values(s.players).filter(a=>a.role>=2&&hasBody(a)&&!isSoul(a)&&!a.rescue).map(a=>actor('seat:'+a.role,a)),
  ...Object.values(s.people).filter(a=>hasBody(a)&&!a.child).map(a=>actor(a.id,a))];
 const empty=Object.entries(w?.vessels??{}).filter(([,b])=>hasBody(b)).map(([id,b])=>({...actor(id,b),
  ...(validSaveTime(b.soulPlacedAt)?{placedAt:b.soulPlacedAt}:{}),
  ...(validSaveTime(b.soulSavedAt)?{savedAt:b.soulSavedAt}:{})}));
 const saved=[...savedSoulRows(s)].map(([id,b])=>({...actor(id,b),
  ...(b.livingId?{characterId:b.livingId}:{}),...(validSaveTime(b.soulSavedAt)?{savedAt:b.soulSavedAt}:{})}));
 return {bodies:bodies.concat(empty),empty,saved};
}
export function beginProjection(s,p,form,api){
 if(!hasBody(p)||p.ghost||p.rescue||p.rest||p.bed||isSoul(p)||p.soulTether||p.soulChannel)return fail('Finish your current action before leaving your body.');
 api.drop(s,p);holdEstate(s,p);
 const b=createBody(s,p,{tether:p.role});
 convert(s,p,form,b,null,{tether:b.id});
 return ok(form==='orb'?'Ghost Mode: guide your white ghost into an empty vessel. Your body is channeling.':'You left your body. It remains in the world while you are tethered.');
}
export function beginHomunculus(s,p,api){
 if(!hasBody(p)||p.ghost||p.rescue||p.rest||p.bed||p.soulChannel||isSoul(p))return fail('You cannot start channeling now.');
 p.soulChannel={kind:'homunculus',until:api.now(s)+api.day,hurt:p.lastHurt??null};
 p.goal=null;p.task=null;p.combat=null;p.guardHeld=false;
 return ok('Channel for 24 in-game hours. Moving or taking damage breaks the channel.');
}
// Origin selection is the only non-spell entrance to a resident body. It
// uses the identical body/identity transfer without spawning a second
// body, recording a death, or merging a provisional starter's inventory.
export function occupyStartingResident(s,p,n,api){
 if(!hasBody(p)||p.role<2||p.soulEstate||isSoul(p)||!hasBody(n)||s.people?.[n.id]!==n||n.role||n.child)return null;
 api.depart(s,n);
 withBody(s,p,n,null,api);
 api.enter(s,p);
 return p;
}
function occupy(s,p,v,api){
 const tether=p.soulTether===v.id||p.soulLinkKind!=='orb'?null:p.soulTether;
 if(!tether&&p.soulTether!==v.id){
  const anchor=own(s.soulWorld?.vessels,p.soulTether);
  if(anchor?.soulTetherRole===p.role)anchor.soulTetherRole=null;
 }
 release(s,v,api,p);
 withBody(s,p,v,tether,api);
 api.enter(s,p);
}
export function kickRealmSoul(s,target,api,source=null){
 if(!hasBody(target)||target.child||isSoul(target)||target.ghost||target.soulVessel||target.rescue)return false;
 if(!(target.role>=2) && !s.people[target.id]&&!s.foes[target.id])return false;
 api.drop(s,target);holdEstate(s,target);
 // Ejecting a resident does not kill them. Their empty body is a
 // physical template, not a second copy of the person’s property.
 const detached=!(target.role>=2)&&s.people[target.id]===target;
 const b=createBody(s,target);
 if(detached){
  const spirit=addSpirit(s,target,api),w=soulState(s);
  (w.npcEstates??=Object.create(null))[target.id]={spirit:spirit.id,due:spirit.due,character:snapshot(target)};
  takeEstate(b);delete b.civic;delete b.civicStall;delete b.householdGoods;
  api.depart(s,target);target.hp=0;target.combat=null;
  return true;
 }
 if(target.role>=2){
  const anchor=own(s.soulWorld.vessels,target.soulTether);
  if(anchor?.soulTetherRole===target.role)anchor.soulTetherRole=null;
  convert(s,target,'ghost',b,api.now(s)+api.life,{exitReason:{cause:'soulEjected',source}});
 }else{
  api.depart(s,target);
  addSpirit(s,target,api);target.hp=0;target.combat=null;
 }
 return true;
}
function addSpirit(s,p,api){
 const w=soulState(s),id='spirit-'+(++w.serial);
 return w.spirits[id]={id,...pose(p),hp:1,name:p.name??'Spirit',soulForm:'ghost',soulGender:p.appearance?.gender??p.gender??'male',due:api.now(s)+api.life,...(p.hp<=0&&p.corpseId?{sourceId:p.id,corpseId:p.corpseId,sourceLife:p.familyIdentity??p.id}:null)};
}
export function hurtSoulVessel(s,b,api){
 if(!b.soulVessel||!s.soulWorld)return;
 const p=s.players[b.soulTetherRole];
 if(!hasBody(b)){
  release(s,b,api);
  return;
 }
 // A hit to a living channeler pulls the soul back immediately.
 if(p?.soulTether===b.id){delete p.soulPossession;cancelSoul(s,p,api);}
}
// Recall only a real, living-in-the-spirit original life. Merely having a
// saved profile, a projected orb, or a body at the same coordinates is not enough.
export function canRecallFallenSoul(s,p,d,api){
 return !!(s.soulVersion===2&&p?.role>=2&&isSoul(p)&&p.soulForm==='ghost'&&!p.offline&&!p.soulExpired&&!p.soulTether&&!p.soulPossession&&
  p.soulSuccession&&!p.estateClaimsReleased&&p.soulLast?.hp<=0&&p.soulLast?.deathCause==='bled out'&&Number.isFinite(p.soulDue)&&api.now(s)<p.soulDue&&
  d&&s.drops?.[d.id]===d&&d.corpse?.person&&d.corpse.estatePending&&!d.corpse.purified&&!d.corpse.decapitated&&p.soulLast.corpseId===d.id&&
  !d.reserved&&!d.burial&&!d.cemeteryWorker&&!d.cemeteryInTransit&&!d.carriedByPerson&&!d.carriedByRole&&!d.cartId&&!d.bodyBench);
}
export function recallFallenSoul(s,p,d,api,health){
 if(!canRecallFallenSoul(s,p,d,api))return false;
 const body={...p.soulLast,...pose(d),inside:d.inside??null,houseHeight:d.houseHeight??0,hp:Math.max(1,health)};
 const possessed=p.soulLast.possessedBody;
 // Restore the original escrow once, not a new incarnation of the soul.
 delete p.soulFallen;delete p.soulSuccession;
 withBody(s,p,body,null,api);
 if(possessed!=null)p.possessedBody=possessed;else delete p.possessedBody;
 for(const k of ['corpseId','deathCause','deathIncident','dead','downed','lastRecordedDeath','soulObservedDeath','soulExpired','runEnded','fallDay','fallYear'])delete p[k];
 delete s.drops[d.id];
 api.enter(s,p);return true;
}

export function cancelSoul(s,p,api){
 if(p.soulChannel?.kind==='homunculus'){
  const ready=api.now(s)>=p.soulChannel.until;
  if(!ready){delete p.soulChannel;return ok('Homunculus channel interrupted.');}
  const source=api.homunculus(s,p);
  if(!source)return fail('There is no clear ground where you started channeling. End the channel by moving, or clear the ground first.');
  delete p.soulChannel;createBody(s,source);
  return ok('A homunculus takes shape.');
 }
 if(p.soulPossession){delete p.soulPossession;return ok('Possession channel interrupted.');}
 const b=own(s.soulWorld?.vessels,p.soulTether);
 if(!hasBody(b)||b.soulTetherRole!==p.role)return fail('You have no living body to return to.');
 if(!isSoul(p)){api.drop(s,p);holdEstate(s,p);createBody(s,p);}
 occupy(s,p,b,api);
 return ok('You returned to your original body.');
}
export function soulInteraction(s,p,id,api){
 if(!isSoul(p))return fail('Only a ghost can channel possession.');
 const v=own(s.soulWorld?.vessels,id);
 if(!hasBody(v)||gap(p,v)>1.6||!same(p,v,api))return fail('Move next to a living empty vessel.');
 p.soulPossession={id,remaining:10,x:p.x,y:p.y};
 return ok('Channeling possession. Stay still for 10 seconds.');
}
export function closestSoulVessel(s,p,api){
 return Object.values(s.soulWorld?.vessels??{}).filter(v=>hasBody(v)&&gap(v,p)<=1.6&&same(v,p,api))
  .sort((a,b)=>gap(a,p)-gap(b,p)||a.id.localeCompare(b.id))[0];
}
export function soulMovement(s,p,dx,dy,dt,api){
 if(p.soulChannel){if(Math.hypot(dx,dy)>.001)delete p.soulChannel;return true;}
 if(!isSoul(p))return false;
 const l=Math.hypot(dx,dy);if(l<.00001)return true;
 if(p.soulPossession){delete p.soulPossession;return true;}
 const speed=2*5.2*api.pace(s), ox=p.x,oy=p.y;
 const x=ox+dx/l*speed*dt,y=oy+dy/l*speed*dt;
 if(Number.isFinite(x+y)){p.x=x;p.y=y;api.space(s,p);}
 // This runs only on authority, not when a browser predicts a pose.
 if(p.soulForm==='orb'&&!s.sneakServerView&&s.players[p.role]===p){
  const sx=p.x-ox,sy=p.y-oy,len2=sx*sx+sy*sy;
  let best=null,when=Infinity;
  if(len2>0)for(const b of Object.values(s.soulWorld?.vessels??{})){
   if(!hasBody(b)||b.id===p.soulTether||!same(p,b,api))continue;
   const t=Math.min(1,Math.max(0,((b.x-ox)*sx+(b.y-oy)*sy)/len2));
   if(t<when&&Math.hypot(ox+t*sx-b.x,oy+t*sy-b.y)<.45){best=b;when=t;}
  }
  if(best)occupy(s,p,best,api);
 }
 return true;
}
export function advanceSouls(s,elapsed,active,api){
 for(const p of Object.values(s.players)){
  if(p.role<2)continue;
  if(p.soulChannel){
   if(!hasBody(p)||(p.lastHurt??null)!==p.soulChannel.hurt)delete p.soulChannel;
  }
  if(!isSoul(p)&&p.hp<=0&&!p.rescue&&!p.soulExpired&&(p.deathCause==='bled out'||p.soulTether)){
   const b=own(s.soulWorld?.vessels,p.soulTether);
   if(hasBody(b)||p.deathCause==='bled out'){
    const cast=hasBody(b)?b.id:null;
    const life=typeof p.livingId==='string'?{id:p.livingId,life:p.life??0}:null;
    if(!cast)p.soulSuccession={id:p.id,role:p.role,name:p.name,life:p.life??0,
     familyIdentity:p.familyIdentity??p.id+'@'+(p.life??0),lineageRoot:p.lineageRoot};
    if(!p.lastRecordedDeath&&p.deathCause==='bled out')api.death?.(s,p,'bled out');
    holdEstate(s,p);api.fall(s,p);
    convert(s,p,'ghost',p,cast?null:api.now(s)+api.life,{tether:cast});
    if(life)p.soulFallen=life;
   }
  }
  if(!isSoul(p))continue;
  const b=own(s.soulWorld?.vessels,p.soulTether);
  if(!hasBody(b)&&p.soulDue==null)sever(s,p,api);
  if(p.soulDue!=null&&api.now(s)>=p.soulDue){
   const last=p.soulLast,fallen=p.soulFallen,death=p.lastRecordedDeath,
    loss=p.soulExitReason??{cause:last?.deathCause==='bled out'?'bled out':p.soulLinkKind?'soulTetherLost':'soulFade'};
   const snapshot=last?{...p,ageOrigin:last.ageOrigin,life:last.life,food:last.food,water:last.water}:p;
   const result=death??api.death?.(s,snapshot,loss.cause,loss);
   if(result&&snapshot!==p&&!death)p.deathHistory=snapshot.deathHistory;
   // Restoration here is only for the immutable fallen archive, not a
   // successful possession. Keep the deceased life number and its tombstone.
   const released=p.estateClaimsReleased;
   if(last){delete p.soulFallen;withBody(s,p,last);}
   if(released){p.estateClaimsReleased=true;delete p.home;}
   if(fallen)p.soulFallen=fallen;
   p.hp=0;p.deathCause='bled out';if(result)p.lastRecordedDeath=result;p.soulExpired=true;continue;
  }
  if(p.soulPossession&&active.includes(p.role)){
   const order=p.soulPossession,v=own(s.soulWorld?.vessels,order.id);
   if(!hasBody(v)||gap(p,v)>1.6||!same(p,v,api)||gap(order,p)>.02)delete p.soulPossession;
   else {
    order.remaining-=elapsed;
    if(order.remaining<=1e-7)occupy(s,p,v,api);
   }
  }
 }
 if(!s.soulWorld)return;
 const w=s.soulWorld,now=api.now(s);
 for(const [id,b] of Object.entries(w.vessels))if(!hasBody(b))release(s,b,api);
 for(const [id,n] of Object.entries(w.spirits))if(n.due<=now)delete w.spirits[id];
 for(const [id,pending] of Object.entries(w.npcEstates??{}))if(pending.due<=now){
  // A destroyed, removed or already occupied vessel cannot probate
  // anything. Once the untethered spirit expires, settle exactly once
  // against the original NPC id, no matter what happened to the body.
  if(pending.character)api.npcSoulExpired?.(s,pending.character);
  delete w.npcEstates[id];
 }
 // NPCs can die away from players. Scan periodically, not every sub-step.
 if((w.audit??-Infinity)>s.time)return;
 w.audit=s.time+1;
 for(const n of Object.values(s.people))if(!n.creature&&n.hp===0&&!n.soulObservedDeath){
  n.soulObservedDeath=true;addSpirit(s,n,api);
 }
}
export function soulAdmin(s,role,a,api){
 const w=soulState(s);
 if(a.type==='soulCreateVessel'){
  const imported=api.importSave(s,a),saved=imported??savedSoulRows(s).get(a.id);
  if(!saved||typeof a.x!=='number'||typeof a.y!=='number'||!Number.isFinite(a.x+a.y)||!api.place(s,s.players[role],a.x,a.y))return fail('Select a saved character and a clear, nearby placement.');
  const incarnation='incarnation-'+(w.serial+1);
  // The save supplies a body template, never a second copy of its owner's assets.
  const template={...saved};
  takeEstate(template);
  const b=createBody(s,{...template,livingId:undefined,familyIdentity:incarnation,soulOrigin:incarnation,id:incarnation,role:null,children:[],parents:[],spouse:null,life:0,x:a.x,y:a.y,inside:null,houseHeight:0,houseRamp:null,hp:Math.max(1,saved.hp??100),dead:false});
  // Only the host can establish a transfer from an exact in-realm
  // character; an uploaded browser profile is a visual/stat template.
  api.foundations?.(s,b);
  if(role===2&&!imported){
   const source=Object.values(s.players).find(p=>p.role>=2&&
    (p.soulEstate?.livingId??p.livingId??p.id)===a.id&&
    api.bodyKey?.(isSoul(p)?p.soulLast:p)===api.bodyKey?.(saved));
   if(source)b.soulTemplateSource={role:source.role,id:a.id,body:api.bodyKey(saved)};
  }
  return ok((b.name??'Character')+' appeared as an empty vessel.');
 }
 if(a.type==='soulRemoveVessel'){
  const v=own(w.vessels,a.id);if(!hasBody(v))return fail('Select an existing empty vessel.');
  release(s,v,api);return ok('Empty vessel removed.');
 }
 if(a.type!=='soulSwap')return fail('Unknown soul operation.');
 const p=Object.hasOwn(s.players,a.role)?s.players[a.role]:null;
 if(!p||p.role<2||p.rescue||(!isSoul(p)&&!hasBody(p)))return fail('Select a living player or an active spirit.');
 const id=String(a.target??''),v=own(w.vessels,id);
 const m=/^seat:(\d{1,8})$/.exec(id),peer=m?s.players[m[1]]:null;
 const n=own(s.people,id),ghost=isSoul(p),old=ghost?own(w.vessels,p.soulTether):p;
 if(peer===p||(v&&old===v))return fail('That soul is already associated with this body.');
 if(hasBody(v)){
  const tenant=v.soulTetherRole!=null?s.players[v.soulTetherRole]:null;
  const swap=tenant&&tenant!==p&&tenant.soulTether===v.id?tenant:null;
  if(!ghost){api.drop(s,p);holdEstate(s,p);}
  if(swap){
   const giveBack=hasBody(old)?snapshot(old):null;
   if(ghost&&old)release(s,old,api,p);
   else if(!ghost){
    const otherAnchor=own(w.vessels,p.soulTether);
    if(otherAnchor?.soulTetherRole===p.role)otherAnchor.soulTetherRole=null;
   }
   if(!isSoul(swap)&&hasBody(swap)){api.drop(s,swap);holdEstate(s,swap);createBody(s,swap);}
   release(s,v,api,swap);
   if(giveBack){withBody(s,swap,giveBack,null,api);api.enter(s,swap);}
   else convert(s,swap,'ghost',v,api.now(s)+api.life);
   withBody(s,p,v,null,api);api.enter(s,p);
   return ok(giveBack?'The two souls swapped bodies.':'Soul transferred. The displaced soul is untethered.');
  }
  if(ghost){if(old)old.soulTetherRole=null;}
  else createBody(s,p);
  const anchor=own(w.vessels,p.soulTether);if(anchor?.soulTetherRole===p.role)anchor.soulTetherRole=null;
  delete p.soulTether;occupy(s,p,v,api);return ok('Soul moved into the selected vessel.');
 }
 if(!hasBody(peer??n)||isSoul(peer)||peer?.rescue||n?.child)return fail('Choose a living character or empty vessel.');
 if(!hasBody(old)){
  const target=peer??n;
  if(!kickRealmSoul(s,target,api))return fail('This soul cannot be transferred.');
  const empty=Object.values(w.vessels).at(-1);
  if(!hasBody(empty))return fail('This body is no longer available.');
  occupy(s,p,empty,api);
  return ok('Soul transferred. The displaced soul is untethered.');
 }
 const target=peer??n;
 api.drop(s,p);api.drop(s,target);holdEstate(s,p);holdEstate(s,target);
 api.bindFaction?.(s,target);api.bindFaction?.(s,p);
 const from=snapshot(old),to=snapshot(target);
 if(ghost)release(s,old,api,p);
 else{
  const anchor=own(w.vessels,p.soulTether);
  if(anchor?.soulTetherRole===p.role)anchor.soulTetherRole=null;
 }
 if(peer){
  const anchor=own(w.vessels,peer.soulTether);if(anchor)anchor.soulTetherRole=null;
  withBody(s,peer,from,null,api);api.enter(s,peer);
 }else{
  const npc={...from,id:n.id,role:null,goal:null,task:null};delete npc.soulVessel;delete npc.soulTetherRole;delete npc.soulRole;
  replace(n,npc);
 }
 withBody(s,p,to,null,api);api.enter(s,p);
 return ok('The two souls swapped bodies.');
}
