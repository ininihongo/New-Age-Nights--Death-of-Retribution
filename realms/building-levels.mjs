import {realmHousingTier} from './rules.mjs';
// Permanent housing levels come from the footprint. Other buildings keep their saved operating level.
export const MAX_BUILDING_LEVEL=3;
export const savedBuildingLevel=b=>b?.buildingLevel===2||b?.buildingLevel===3?b.buildingLevel:1;
export const buildingLevel=b=>{const tier=realmHousingTier(b?.type);return tier>=0?Math.max(1,tier):savedBuildingLevel(b);};
export const buildingWorkRate=b=>1+(buildingLevel(b)-1)*.25;
export const buildingWorkerLimit=b=>buildingLevel(b)*2;
export const buildingHealthLimit=b=>Math.round((b?.type==='tower'?160:100)*buildingWorkRate(b));
export const buildingStaffCount=(s,b,except=null)=>!b?.id?0:Object.values(s.people??{}).filter(n=>n!==except&&n.hp>0&&!n.dead&&!n.party&&
 (n.job===b?.id||n.unit?.base===b?.id||n.watch?.post===b?.id)).length;
export const townWorkerBody=p=>JSON.stringify([p.life??0,p.familyIdentity??p.possessedBody??p.id]);
export const townRulerKey=(s,f)=>JSON.stringify([f.owner??null,f.ownerPerson??null,f.faction??null,f.generated??false,f.estateUnclaimed??false]);
export function ownsWorkplaceSeat(s,p,b){
 const q=p?.townEmployment,f=b&&s.buildings?.[b.flag];
 return !!(s.townShiftsVersion&&q&&p&&!p.dead&&(p.hp>0||p.rescue)&&!p.soulForm&&b?.hp>0&&
  q.workplace===b.id&&q.flag===b.flag&&(q.job==='planter'?'store':q.job)===b.type&&
  q.body===townWorkerBody(p)&&f?.type==='flag'&&f.hp>0&&q.ruler===townRulerKey(s,f)&&
  (q.businessHire||q.proprietor===(b.claimedBy??null)));
}
export const buildingPlayerStaffCount=(s,b,except=null)=>!b?.id?0:Object.values(s.players??{}).filter(p=>p!==except&&ownsWorkplaceSeat(s,p,b)).length;
// Numeric staffing only: offline/remote player seats still count.
export function workplaceStaffing(s,b){
 if(!b?.id||!(b.hp>0))return null;
 if(s.sneakServerView)return b.workplaceStaffing??null;
 const staff=buildingStaffCount(s,b)+buildingPlayerStaffCount(s,b),limit=buildingWorkerLimit(b);
 return {staff,limit,vacancies:Math.max(0,limit-staff)};
}
export function buildingStaffIndex(s){
 const counts=new Map(),add=id=>{if(id)counts.set(id,(counts.get(id)??0)+1);};
 for(const n of Object.values(s.people??{}))if(n.hp>0&&!n.dead&&!n.party){
  const job=n.job,base=n.unit?.base,post=n.watch?.post;
  add(job);if(base!==job)add(base);if(post!==job&&post!==base)add(post);
 }
 for(const p of Object.values(s.players??{}))if(ownsWorkplaceSeat(s,p,s.buildings?.[p?.townEmployment?.workplace]))add(p.townEmployment.workplace);
 return counts;
}
export function buildingHasVacancy(s,b,n=null){
 if(!b||b.hp<=0)return false;
 if(n?.job===b.id||n?.unit?.base===b.id||n?.watch?.post===b.id)return true;
 return !s.buildingLevels||buildingStaffCount(s,b)+buildingPlayerStaffCount(s,b,n)<buildingWorkerLimit(b);
}
export const enableBuildingLevels=s=>{if(s.buildingLevels===1)return false;s.buildingLevels=1;return true;};

export const realmStorageScale=s=>s?.expandedStorage===1?2:1;
export const realmStoreLimit=(s,b)=>1000*buildingLevel(b)*realmStorageScale(s);
export function enableExpandedStorage(s){
 if(s.expandedStorage===1)return false;
 s.expandedStorage=1;
 return true;
}
