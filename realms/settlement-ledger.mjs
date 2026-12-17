// Town registers contain observations, never inferred deaths or live GPS.
const own=(o,k)=>o&&typeof k==='string'&&Object.hasOwn(o,k)?o[k]:undefined;
const key=k=>typeof k==='string'&&k.length>0&&k.length<180&&!['__proto__','constructor','prototype'].includes(k);
const living=n=>n?.hp>0&&!n.dead&&!n.ghost&&!n.rescue&&!n.offline;
const towns=s=>Object.values(s.director?.towns??{});
const state=s=>{const l=s.settlementLedger??={};l.records??={};l.reports??={};l.briefs??={};return l;};
const briefDuty=new WeakMap();
export const settlementReportDuty=(s,n)=>briefDuty.get(s)?.has(n.id)??false;
const nameOf=(s,id)=>{const t=towns(s).find(t=>t.flag===id);return t?.name??own(s.buildings,id)?.factionName??(s.settlementMuster?.flag===id?s.settlementMuster.town:null);};
const homeOf=(s,n)=>{const b=own(s.buildings,n?.home);return b?.flag??own(s.director?.towns,n?.town)?.flag??n?.flag??null;};
const pointGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const banner=(s,id)=>{const f=own(s.buildings,id);return f?.type==='flag'&&f.hp>0?f:null;};
function presentTown(s,n,api,list){
 if(!Number.isFinite(n.x)||!Number.isFinite(n.y))return null;
 const room=own(s.buildings,n.inside);
 if(room?.flag&&banner(s,room.flag))return room.flag;
 if(api.sector){const f=banner(s,api.sector(s,n.x,n.y));return f?.id??null;}
 return list.filter(f=>pointGap(n,f)<=Math.max(4,f.claimRadius??f.radius??0)).sort((a,b)=>pointGap(n,a)-pointGap(n,b))[0]?.id??null;
}
function entry(l,n,home){
 if(!key(n.id))return null;
 return own(l.records,n.id)??(l.records[n.id]={id:n.id,name:String(n.name??'Unknown').slice(0,90),home,last:null,confirmed:false,known:{}});
}
export function reportCorpseDiscovery(s,p,d){
 const corpse=d?.corpse,id=corpse?.actorId,actor=own(s.people,id),m=s.settlementMuster;
 if(!key(id)||!living(p)||!key(p.id)||(!actor&&!corpse.captain)||living(actor)||actor?.rescue||!Number.isFinite(d?.x)||!Number.isFinite(d?.y)||pointGap(p,d)>3.25)return false;
 const cap=corpse.captain||actor?.militaryRank==='captain'||m?.captains?.some(c=>c.id===id)||Object.values(s.director?.royalRegiments??{}).some(c=>c.captain===id);
 if(!cap)return false;
 const l=state(s),e=entry(l,actor??{id,name:corpse.name},homeOf(s,actor)??(banner(s,corpse.home)?corpse.home:null));
 if(!e||e.deadAt!==undefined)return false;
 const pending=own(l.reports,p.id)??(l.reports[p.id]={});
 if(own(pending,id))return false;
 pending[id]={date:s.time,where:d.inside??d.corpse.inside??null,x:d.x,y:d.y};
 return true;
}
export function settlementLedgerView(s,flagId){
 if(!banner(s,flagId))return [];
 return Object.values(s.settlementLedger?.records??{}).filter(e=>e.home===flagId||own(e.known,flagId)===true||e.reportedAtTown===flagId)
  .map(e=>({id:e.id,name:e.name,status:e.deadAt!==undefined?'Dead':e.confirmed?'Alive':'Unconfirmed',
   lastSettlement:nameOf(s,e.last)??e.lastName??'Not recorded',homeSettlement:nameOf(s,e.home)??e.homeName??'Not recorded'}))
  .sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export const captainDeathReported=(s,id)=>own(s.settlementLedger?.records,id)?.deadAt!==undefined;
function noteLiving(s,l,n,home,flag){
 const e=entry(l,n,home);if(!e||e.deadAt!==undefined)return;
 if(key(home)){e.home=home;e.homeName=nameOf(s,home)??e.homeName;}
 if(key(flag)){e.known[flag]=true;e.last=flag;e.lastName=nameOf(s,flag)??e.lastName;e.confirmed=true;}
}
function briefCrown(s,l,dt,api,list,duty){
 const people=s.people??{},players=Object.values(s.players??{});
 for(const fId of Object.keys(l.briefs)){
  const pending=l.briefs[fId],f=banner(s,fId),town=towns(s).find(t=>t.flag===fId);
  if(!f||!pending?.length)continue;
  const advisor=own(people,f.advisor??town?.advisor);
  const rulerId=own(s.crowns,town?.faction)?.king??town?.regent??town?.leader??town?.king;
  const ruler=own(people,rulerId)??players.find(p=>p.id===rulerId||p.role===f.owner||f.claimedBy===p.id);
  if(!living(advisor)||!living(ruler)||advisor===ruler||presentTown(s,ruler,api,list)!==fId)continue;
  const same=(advisor.inside??null)===(ruler.inside??null);
  if(!same||pointGap(advisor,ruler)>2.1){
   if(!advisor.combat?.target&&!advisor.royalDuty&&!advisor.musterDuty&&!advisor.familyEscape&&!advisor.civicFight&&api.walk){
    duty.add(advisor.id);api.walk(s,advisor,ruler,dt,3.2);
   }
   continue;
  }
  const e=own(l.records,pending[0]);if(api.speech&&e)api.speech(s,advisor,'Your Majesty, '+e.name+' was found dead. I have entered the report in the settlement register.','talk');
  pending.shift();if(!pending.length)delete l.briefs[fId];
 }
}
export function advanceSettlementLedger(s,dt=0,api={}){
 const previous=briefDuty.get(s);if(previous?.size)previous.clear();
 const existing=s.settlementLedger;
 if((existing?.next??0)>s.time&&!Object.keys(existing?.briefs??{}).length)return;
 const l=state(s),list=Object.values(s.buildings??{}).filter(f=>f.type==='flag'&&f.hp>0);
 if(!list.length)return;
 const seen=new Map(),at=n=>{if(!seen.has(n))seen.set(n,presentTown(s,n,api,list));return seen.get(n);};
 if((l.next??0)<=s.time){
  l.next=s.time+1.6;
  // Local residents and visitors are recorded only when actually in settled territory.
  for(const n of [...Object.values(s.people??{}),...Object.values(s.players??{})]){
   if(!living(n))continue;
   const home=homeOf(s,n),flag=at(n);
   if(banner(s,flag))noteLiving(s,l,n,banner(s,home)?home:null,flag);
  }
  const muster=s.settlementMuster;
  for(const c of muster?.captains??[]){
   const n=own(s.people,c.id),e=n&&entry(l,n,homeOf(s,n));
   if(!e||!key(muster.flag))continue;
   e.known[muster.flag]=true;e.homeName=nameOf(s,e.home)??c.town??e.homeName;
   if(living(n)&&muster.requests?.[c.id]?.reported&&at(n)===muster.flag)noteLiving(s,l,n,e.home,muster.flag);
  }
  for(const p of Object.values(s.players??{})){
   const pending=own(l.reports,p.id),flag=living(p)&&at(p);
   if(!pending||!banner(s,flag))continue;
   for(const id of Object.keys(pending)){
    const e=own(l.records,id);
    if(!e||e.deadAt!==undefined)continue;
    e.deadAt=s.time;e.reportedAtTown=flag;e.known[flag]=true;
    (l.briefs[flag]??=[]).push(id);
   }
   delete l.reports[p.id];
  }
 }
 if(Object.keys(l.briefs).length){const duty=previous??new Set();briefDuty.set(s,duty);briefCrown(s,l,dt,api,list,duty);}
}
