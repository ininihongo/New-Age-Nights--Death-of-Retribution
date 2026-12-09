// Building condition and operating level are independent of footprint/type.
export const MAX_BUILDING_LEVEL=3;
export const buildingLevel=b=>b?.buildingLevel===2||b?.buildingLevel===3?b.buildingLevel:1;
export const buildingWorkRate=b=>1+(buildingLevel(b)-1)*.25;
export const buildingWorkerLimit=b=>buildingLevel(b)*2;
export const buildingHealthLimit=b=>Math.round((b?.type==='tower'?160:100)*buildingWorkRate(b));
export const buildingStaffCount=(s,b,except=null)=>!b?.id?0:Object.values(s.people??{}).filter(n=>n!==except&&n.hp>0&&!n.dead&&!n.party&&
 (n.job===b?.id||n.unit?.base===b?.id||n.watch?.post===b?.id)).length;
export function buildingHasVacancy(s,b,n=null){
 if(!b||b.hp<=0)return false;
 if(n?.job===b.id||n?.unit?.base===b.id||n?.watch?.post===b.id)return true;
 return !s.buildingLevels||buildingStaffCount(s,b)<buildingWorkerLimit(b);
}
export const enableBuildingLevels=s=>{if(s.buildingLevels===1)return false;s.buildingLevels=1;return true;};

export const realmStorageScale=s=>s?.expandedStorage===1?2:1;
export const realmStoreLimit=(s,b)=>1000*buildingLevel(b)*realmStorageScale(s);
export function enableExpandedStorage(s){
 if(s.expandedStorage===1)return false;
 s.expandedStorage=1;
 return true;
}
