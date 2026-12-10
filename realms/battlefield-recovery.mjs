// Battlefield freight is distinct from ordinary work cargo. These records
// persist through save/load, and no player corpse or estate is marked here.
const WEAK=new WeakMap();
const present=(n)=>!!n&&!n.dead&&n.hp>0&&!n.ghost&&!n.soulForm&&!n.offline;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stocked=o=>Object.entries(o??{}).some(([,n])=>n>0);
const ground=d=>d?.corpse&&!d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&!d.bodyBench&&
 !d.reserved&&d.unclaimed===true&&d.ownerRole==null&&d.ownerPerson==null;
const retry=(row,t)=>{if(row){row.tryAfter=t;delete row.worker;}};
const available=(d)=>d?.corpse?.meat>0||stocked(d?.pack);
export const battlefieldActing=(s,n)=>WEAK.get(s)?.time===s.time&&WEAK.get(s).used.has(n.id);
export function recordBattlefieldRecovery(s,body,slayer,company){
 if(!body||!slayer||!company||!available(body))return;
 const state=s.battlefieldRecovery??={bodies:{},jobs:{},cursor:0};
 state.bodies[body.id]={company,slayer:slayer.id,tryAfter:s.time+1.4};
}
function finish(state,id,s,delay=0){
 const j=state.jobs[id];
 if(!j)return;
 const row=state.bodies[j.body];
 if(row?.worker===id)retry(row,s.time+delay);
 delete state.jobs[id];
}
export function releaseBattlefieldLoad(s,n,api){
 const state=s.battlefieldRecovery,j=state?.jobs[n.id];
 if(!j)return;
 if(stocked(j.goods)){
  // Dead carriers don't remove acquired items from the world. Deposit only
  // the separate battlefield load; estates and personal bags are untouched.
  if(!api.spill(s,n,j))return;
 }
 api.clearPose(s,n);
 finish(state,n.id,s,1);
}
function readyCargo(s,n,d,job,api){
 const input=Object.entries(d.pack??{}).map(([item,qty])=>({item,qty,meat:false}));
 if(d.corpse.meat>0)input.push({item:'meat',qty:d.corpse.meat,meat:true});
 return input.filter(q=>q.qty>0&&api.priority(s,n,q.item,job.company)>0)
  .sort((a,b)=>api.priority(s,n,b.item,job.company)-api.priority(s,n,a.item,job.company)||a.item.localeCompare(b.item));
}
function jobStock(job,input,api,s,n,d,target){
 for(const q of input){
  const want=Math.min(q.qty,api.carry(s,n,q.item,job.goods,job.company),api.room(s,n,target,q.item)-(job.goods[q.item]??0));
  const units=Math.floor(want);
  if(!(units>0))continue;
  if(q.meat){
   d.corpse.meat-=units;job.goods.meat=(job.goods.meat??0)+units;
  }else{
   if(!api.moveFrom(d,job,q.item,units))continue;
   if(d.qualities?.[q.item]!=null)job.quality[q.item]=Math.max(job.quality[q.item]??0,d.qualities[q.item]);
  }
 }
 return stocked(job.goods);
}
function doJob(s,state,n,j,dt,api,used){
 const d=s.drops[j.body];
 if(!api.canWork(s,n)||api.danger(s,n,n)||
    j.phase!=='return'&&d&&api.danger(s,n,d)){
  if(j.phase!=='return'){
   if(j.phase==='gather')j.phase='walk';
   if(s.time>=j.until)finish(state,n.id,s,2);
  }
  // Let their real combat/recovery code take over, not a forced retreat
  // posture. Any freight already taken remains attached to the worker.
  return;
 }
 if(j.phase==='return'){
  const target=api.destination(s,n,j.company,j.goods,true);
  if(!target){
   if(j.noSpaceAt==null)j.noSpaceAt=s.time;
   const travelCart=j.company.startsWith('caravan:')&&s.bodyCarts?.[s.nomadJourneys?.[j.company.slice(8)]?.cart];
   if(s.time-j.noSpaceAt>8&&!travelCart&&api.spill(s,n,j)){
    api.clearPose(s,n);finish(state,n.id,s,4);
   }
   return;
  }
  delete j.noSpaceAt;
  if(api.danger(s,n,target.point))return;
  api.visualCargo(s,n,j.goods);
  const arrived=api.arrive(s,n,target,dt);used.add(n.id);
  if(!arrived){
   if(s.time>j.until&&(!j.company.startsWith('caravan:')||!s.bodyCarts[target.id])&&api.spill(s,n,j)){
    api.clearPose(s,n);finish(state,n.id,s,4);
   }else if(s.time>j.until&&j.company.startsWith('caravan:')){
    // Return to the regular caravan path briefly rather than trapping
    // the rest of the company beside an inaccessible handcart.
    j.until=s.time+14;used.delete(n.id);
   }
   return;
  }
  let moved=0;
  for(const [item,qty] of Object.entries(j.goods)){
   const take=Math.min(qty,api.room(s,n,target,item));
   if(take>0)moved+=api.put(s,n,target,j,item,take);
  }
  if(moved)api.stowed(s,n,target);
  if(!stocked(j.goods)){api.clearPose(s,n);finish(state,n.id,s,.15);}
  else if(!moved)used.delete(n.id);
  return;
 }
 if(s.time>=j.until||!ground(d)||!available(d)||!api.sameLand(s,n,d)){
  finish(state,n.id,s,3);return;
 }
 const input=readyCargo(s,n,d,j,api),target=input.length&&api.destination(s,n,j.company,Object.fromEntries(input.map(o=>[o.item,o.qty])),false);
 if(!target){finish(state,n.id,s,4);return;}
 if(!api.reach(s,n,d)){
  j.phase='walk';api.approach(s,n,d,dt);used.add(n.id);return;
 }
 used.add(n.id);
 if(j.phase!=='gather'){
  j.phase='gather';j.ready=s.time+1;
  api.collectPose(s,n,d,input[0]);return;
 }
 if(s.time<j.ready)return;
 if(!jobStock(j,input,api,s,n,d,target)){
  finish(state,n.id,s,4);return;
 }
 api.cleanup(s,d);
 j.phase='return';j.until=s.time+18;api.visualCargo(s,n,j.goods);
}
// Per battle, several workers can collect distinct bodies. Claims are never
// placed on the physical corpse, so a player can still loot or move it.
export function advanceBattlefieldRecovery(s,dt,api){
 const state=s.battlefieldRecovery;
 if(!state)return;
 const used=new Set();WEAK.set(s,{time:s.time,used});
 const {jobs,bodies}=state;
 for(const [id,j] of Object.entries(jobs)){
  const n=api.actor(s,id);
  if(!present(n)){
   if(n)releaseBattlefieldLoad(s,n,api);
   else if(!stocked(j.goods)||api.spillMissing(s,j))finish(state,id,s,1);
   continue;
  }
  if(api.company(s,n)!==j.company&&j.phase!=='return'){
   finish(state,id,s,1);continue;
  }
  if(j.phase==='return'&&s.time<(j.started??0)+.001)continue;
  j.last={x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0};
  doJob(s,state,n,j,dt,api,used);
 }
 if((state.surveyAt??0)>s.time)return;
 state.surveyAt=s.time+.6;
 const ids=Object.keys(bodies),n=ids.length,slots=12-Object.keys(jobs).length;
 let assigned=0;
 for(let i=0;i<Math.min(30,n);i++){
  const id=ids[(state.cursor+i)%n],row=bodies[id],d=s.drops[id];
  if(!available(d)){delete bodies[id];continue;}
  if(!ground(d)||row.tryAfter>s.time||row.worker&&jobs[row.worker]||assigned>=slots)continue;
  const eligible=api.near(s,d,11).filter(a=>present(a)&&!a.role&&api.company(s,a)===row.company&&
   !jobs[a.id]&&!used.has(a.id)&&api.canWork(s,a)&&api.sameLand(s,a,d))
   .sort((a,b)=>api.workerScore(s,b,row,d)-api.workerScore(s,a,row,d)||a.id.localeCompare(b.id));
  const sample=eligible[0];
  if(!sample)continue;
  if(api.danger(s,sample,d)){retry(row,s.time+1.2);continue;}
  const job={body:id,company:row.company,phase:'walk',until:s.time+10,started:s.time,
   last:{x:sample.x,y:sample.y},goods:{},quality:{}};
  if(!readyCargo(s,sample,d,job,api).length){retry(row,s.time+5);continue;}
  row.worker=sample.id;jobs[sample.id]=job;assigned++;
 }
 if(n)state.cursor=(state.cursor+Math.min(30,n))%n;
 if(!Object.keys(bodies).length&&!Object.keys(jobs).length)delete s.battlefieldRecovery;
}
