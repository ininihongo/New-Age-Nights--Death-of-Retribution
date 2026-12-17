// A King's battle sheet is private. Participants receive recorded revisions
// physically; someone who loots the paper can see that revision, not edits.
export const WAR_PLAN_CHOICES=Object.freeze({
 formation:Object.freeze(['line','column','circle','box','wedge']),
 tactic:Object.freeze(['raze','plunder','spread','stand','captain']),
 spread:Object.freeze(['tight','close','normal','wide','far']),
 maneuver:Object.freeze(['march','charge','hold','fallback','retreat'])
});
const bpGates={north:{x:0,y:-1},south:{x:0,y:1},east:{x:1,y:0},west:{x:-1,y:0}};
const bpPhrases={'forward march':'forward','hold march':'hold','reverse march':'reverse','prepare for battle':'prepare','at ease':'rest','mass retreat':'return','return to camp':'return'};
const bpFieldWords={'attack':'advance','attack now':'advance','swap with front':'swap','commence selected rows':'advance','commence orders':'advance','ring muster bell':'bell','prepare to muster':'recall','form up':'formup','go home':'home','kill him':'kill','arrest him':'arrest','stand down':'standDown','form up for march':'column','hold':'hold'};
const bpKinds=['melee','ranged','magic','siege'];
const bpWatchRoles=['guard','patrol'];
const bpWatchLabels={guard:'Gate Guard',patrol:'Patrol'};
const bpWatchRole=(q,r)=>r&&!r.goingHome&&bpWatchRoles.find(k=>q.watch?.[k]===r.id);
const bpFieldCompany=(q,r)=>bpStanding(r)&&r.id!==q.advisor&&!bpWatchRole(q,r);
const bpWatchCompanies=q=>Object.values(q.units).filter(r=>bpWatchRole(q,r)&&r.delivered===q.revision&&!r.dispatch);
const bpWatchNames=q=>Object.fromEntries(bpWatchRoles.map(k=>[k,q.units[q.watch?.[k]]?.label??null]));
const bpSpacing={tight:.58,close:.76,normal:1,wide:1.32,far:1.78};
const bpOrderNames={raze:'Raze',plunder:'Plunder',spread:'Spread out',stand:'Stand ground',captain:"Follow captain’s orders",fallback:'Fall back'};
const bpCaps={rows:10,commanders:24,papers:8};
const bpDefendSize={melee:3,ranged:2},bpDefendScan=2.4,bpDefendRange=315;
const bpOwn=(o,k)=>typeof k==='string'&&o&&Object.hasOwn(o,k)?o[k]:null;
const bpIsPoint=v=>!!v&&Number.isFinite(v.x)&&Number.isFinite(v.y);
const bpPoint=v=>({x:v.x,y:v.y});
const bpDistance=(a,b)=>bpIsPoint(a)&&bpIsPoint(b)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const bpLive=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.downed;
const bpActor=(s,id)=>bpOwn(s.people,id)??Object.values(s.players??{}).find(n=>n.id===id);
const bpHero=(s,p)=>bpLive(p)&&Number.isSafeInteger(p.role)&&p.role>=2&&s.players?.[p.role]===p;
const bpState=s=>s.battlePlans??={plans:{},claimed:{},papers:{},serial:0};
const bpFind=(s,p)=>s.battlePlans?.plans?.[p?.role];
const bpCamp=(s,p,h)=>h.battleCamp?.(s,p)??s.warCamps?.[p.role]??null;
const bpAuthorized=(s,p,c,h)=>!h.canPlan?h.isKing?.(s,p)!==false:h.canPlan(s,p,c)===true;
const bpCanEditNow=q=>!q||['draft','resting'].includes(q.phase);
const bpCampReady=c=>!!c&&!['abandoned','lost','cancelled'].includes(c.status)&&bpIsPoint(c.table);
const bpAnswer=(message,warPlan)=>warPlan?{ok:true,message,warPlan}:{ok:true,message};
const bpFail=message=>({ok:false,message});
const bpDir=(x,y,fallback={x:1,y:0})=>{const l=Math.hypot(x,y);return l>.01?{x:x/l,y:y/l}:fallback;};
const bpOffset=(a,dir,front,right=0)=>({x:a.x+dir.x*front-dir.y*right,y:a.y+dir.y*front+dir.x*right});
const bpRowIndex=q=>q.slots?.[q.selected]??q.selected??0;
const bpAt=(s,p,h,which)=>{
 if(h.campStation)return h.campStation(s,p,which)??null;
 const c=bpCamp(s,p,h);
 return bpCampReady(c)&&c.owner===p.role&&bpDistance(p,c[which])<=2.15?c:null;
};
const bpCaptain=(s,r)=>{const n=bpActor(s,r.captain);return bpLive(n)?n:bpActor(s,r.lieutenant);};
const bpArmed=n=>n&&(n.unit||n.watch);
const bpCurrentAdvisor=q=>q&&Object.hasOwn(q,'advisorDraft')?q.advisorDraft:q?.advisor;
const bpAdvisorActor=(s,q)=>bpActor(s,q?.units?.[bpCurrentAdvisor(q)]?.captain);
const BP_ADVISOR_REACH=1.8;
function bpAdvisorAccess(s,p,q,c,h,id=null){
 const n=bpAdvisorActor(s,q);
 return !!(q&&q.king===p.id&&q.camp===c?.id&&bpCanEditNow(q)&&bpLive(n)&&!n.role&&
  (id==null||typeof id==='string'&&id===n.id)&&p.inside===c.command?.id&&n.inside===c.command.id&&
  bpDistance(n,p)<=BP_ADVISOR_REACH&&(!h.sameRoom||h.sameRoom(s,p,n)));
}
function bpPlanStation(s,p,h,id=null){
 const q=bpFind(s,p),c=bpCamp(s,p,h);
 if(id!=null)return bpAdvisorAccess(s,p,q,c,h,id)?c:null;
 return bpAt(s,p,h,'table')??(bpAdvisorAccess(s,p,q,c,h)?c:null);
}
function bpStandAside(s,q,id){
 const r=q.units[id],n=r&&bpCaptain(s,r);
 if(bpLive(n)&&!n.role)(q.advisorDepartures??={})[n.id]=id;
}
function bpChooseAdvisor(s,p,a,h){
 if(s.warSpokenMuster!==1)return bpFail('War advisor selection is unavailable.');
 const c=bpPlanStation(s,p,h),old=bpFind(s,p);
 if(!bpCampReady(c)||!bpAuthorized(s,p,c,h)||!bpCanEditNow(old)||old&&(old.king!==p.id||old.camp!==c.id))
  return bpFail('Assign the War advisor inside the command tent.');
 if(a.planRevision!=null&&a.planRevision!==(old?.revision??0))return bpFail('The plan has changed. Reopen it before assigning an advisor.');
 const army=bpArmy(s,p,h),chosen=a.id===null?null:army.get(a.id),prior=bpCurrentAdvisor(old);
 if(a.id!==null&&(!chosen?.advisorEligible||bpWatchRoles.some(k=>old?.watch?.[k]===chosen.id)||chosen.busy&&s.battlePlans?.claimed?.[chosen.id]!==old?.id||
  old?.units[chosen.id]?.goingHome||(s.battlePlans?.claimed?.[chosen.id]&&s.battlePlans.claimed[chosen.id]!==old?.id)))
  return bpFail('Choose an available NPC captain with an escort.');
 if(!old&&!chosen)return bpAnswer('No War advisor is selected.');
 const b=bpState(s),q=old??{id:'battle-plan:'+(++b.serial),camp:c.id,king:p.id,role:p.role,phase:'draft',
  units:{},commands:{},rows:[],slots:[],selected:0,revision:0,spoken:true,provisional:true};
 if(chosen&&!q.units[chosen.id]){
  const unit={id:chosen.id,captain:chosen.captain,lieutenant:chosen.lieutenant,flag:chosen.flag,
   kind:chosen.kind,members:chosen.members,label:chosen.name,advisorOnly:true};
  if(!bpAttach(s,q,unit))return bpFail('That captain’s regiment is serving another war party.');
  q.units[chosen.id]=unit;
 }
 if(prior&&prior!==a.id)bpStandAside(s,q,prior);
 const incoming=chosen&&bpCaptain(s,q.units[chosen.id]);
 if(incoming&&q.advisorDepartures)delete q.advisorDepartures[incoming.id];
 if(chosen)q.units[chosen.id].follow=false;
 q.advisorDraft=chosen?.id??null;b.plans[p.role]=q;
 return bpAnswer(chosen?chosen.name+' is on the way to the command tent.':'The War advisor has been dismissed from the tent.');
}
function bpArmy(s,p,h){
 const fallback=()=>Object.values(s.director?.royalRegiments??{}).filter(r=>s.buildings?.[r.flag]?.owner===p.role).map(r=>({...r,busy:!!r.mission}));
 const candidates=h.armyRegiments?.(s,p)??fallback();
 const map=new Map();
 for(const r of candidates){
  if(!r||typeof r.id!=='string'||!r.id||!Array.isArray(r.members)||r.members.length>24)continue;
  const cap=bpActor(s,r.captain),members=[...new Set(r.members.filter(id=>typeof id==='string'))].map(id=>bpActor(s,id)).filter(n=>bpLive(n)&&!n.role&&(r.allowUnarmed||bpArmed(n)));
  if(!bpLive(cap)||!members.length)continue;
  const kind=bpKinds.slice(0,3).includes(r.kind)?r.kind:cap.unit?.kind??cap.watch?.kind??'melee';
  const name=String(r.name??cap.name??'Captain').slice(0,72);
  map.set(r.id,{id:r.id,kind,name,flag:r.flag,captain:cap.id,lieutenant:r.lieutenant??r.captain,members:members.map(n=>n.id),busy:!!r.busy,advisorEligible:!cap.role&&members.some(n=>n.id!==cap.id),
   health:Math.round(members.reduce((n,a)=>n+a.hp,0)/Math.max(1,members.reduce((n,a)=>n+(a.maxHp??a.hp),0))*100),stats:r.stats??null});
 }
 return map;
}
function bpSiege(s,p,c,h){
 const listed=h.battleSiege?.(s,p,c)??Object.values(s.warSiege??{}).filter(v=>v.owner===p.role);
 return new Map(listed.filter(v=>bpDistance(v,c)<=Math.max(20,c.radius??0)+8&&v.hp!==0&&v.kind!=='musterBell'&&v.progress>=v.labor)
  .map(v=>[v.id,{id:v.id,kind:'siege',type:v.kind,name:String(v.name??v.kind??'Siege engine').slice(0,72),members:[...(v.crew??[])],health:Math.round(v.hp??100)}]));
}
function bpPlanHead(q){
 return q?{phase:q.phase,gate:q.gate,gateId:q.gateId,advisor:q.advisor,watch:{guard:q.watch?.guard??null,patrol:q.watch?.patrol??null},watchNames:bpWatchNames(q),...(Object.hasOwn(q,'advisorDraft')?{draftAdvisor:q.advisorDraft}:{}),advisorName:q.units[q.advisor]?.label,selectedRows:q.activeRows??[bpRowIndex(q)],bellReady:q.spoken?!!q.bellReady:null,staging:q.spoken?q.musterStage:null,selected:bpRowIndex(q),front:q.slots?.[0]??0,revision:q.revision,ready:q.ready??0,musterTotal:q.musterTotal??0,musterBlock:q.musterBlock??null,musterSelection:q.musterSelection??null,pending:!!q.radio,prepared:q.preparedLine?q.preparedLine.ready:null,fieldMarch:q.column?.held?'holding':q.column?'following':q.march?'marching':'stationary',executing:q.rowRun?.row??null,completed:(q.completedRows??[]).length,siegeStarted:q.firstAdvanceAt!=null,defense:q.defense?{phase:q.defense.phase,name:q.defense.target.name}:null,rows:q.rows.length,delivered:Object.values(q.units).filter(v=>v.delivered===q.revision).length}:null;
}
export function battlePlanStatus(s,p){
 const q=bpFind(s,p);return q&&q.king===p?.id?{camp:q.camp,...bpPlanHead(q)}:null;
}
export function battlePlanView(s,p,h={}){
 if(!bpHero(s,p))return null;
 const c=bpPlanStation(s,p,h);if(!bpCampReady(c)||!bpAuthorized(s,p,c,h))return null;
 const q=bpFind(s,p);
 if(s.warCommandContexts===1&&!bpCanEditNow(q))return null;
 const army=bpArmy(s,p,h);
 const camp={...(h.campView?.(s,p)??{id:c.id,gates:c.gates}),nearAdvisor:bpAdvisorAccess(s,p,q,c,h)};
 const plan=q?.camp===c.id&&q.king===p.id?{...bpPlanHead(q),rows:q.rows.map(r=>({orders:r.orders.map(o=>({...o}))}))}:null;
 const available=[...army.values()].filter(r=>!r.busy||s.battlePlans?.claimed?.[r.id]===q?.id);
 return {camp,plan,spoken:s.warSpokenMuster===1,maxRows:bpCaps.rows,maxCommanders:bpCaps.commanders,readOnly:false,captains:available.map(r=>({...r})),equipment:[...bpSiege(s,p,c,h).values()]};
}
function bpStoredRows(q){
 return q.rows.map(r=>({orders:r.orders.map(o=>{
  const unit=q.units[o.id],label=unit?.label??o.id;
  return {...o,name:label,kind:unit?.kind??'siege'};
 })}));
}
function bpCreatePaper(s,q,broken=false){
 const b=bpState(s),id='battle-paper:'+(++b.serial);
 b.papers[id]={id,title:broken?'Break War Party':'Battle plan',camp:q.camp,broken,revision:q.revision,gate:q.gate,gateId:q.gateId,advisor:q.units[q.advisor]?.label,watchNames:bpWatchNames(q),at:s.time,rows:bpStoredRows(q)};
 return id;
}
function bpGivePaper(s,n,id){
 if(!n||!bpOwn(s.battlePlans?.papers,id))return false;
 const items=n.warPlanPapers??=[];
 if(items.includes(id))return true;
 if(items.length>=bpCaps.papers)return false;
 items.push(id);return true;
}
export function battlePlanPaper(s,p,id){
 if(!Array.isArray(p?.warPlanPapers)||!p.warPlanPapers.includes(id))return null;
 const paper=bpOwn(s.battlePlans?.papers,id);
 return paper?{camp:{id:paper.camp},readOnly:true,paper:paper.id,broken:paper.broken,title:paper.title,plan:{broken:paper.broken,phase:paper.broken?'broken':'read-only',rows:paper.rows.map(r=>({orders:r.orders.map(o=>({...o}))})),gate:paper.gate,advisorName:paper.advisor,watchNames:paper.watchNames,revision:paper.revision},captains:[],equipment:[]}:null;
}
export function moveBattlePlanPapers(s,from,to,id=null){
 if(!Array.isArray(from?.warPlanPapers)||!to||from===to)return 0;
 let moved=0;
 for(const k of [...from.warPlanPapers])if((id===null||id===k)&&bpGivePaper(s,to,k)){
  from.warPlanPapers=from.warPlanPapers.filter(a=>a!==k);moved++;
 }
 if(!from.warPlanPapers.length)delete from.warPlanPapers;
 return moved;
}
function bpSanitize(s,q,a,army,engines,c){
 if(!Array.isArray(a.rows)||a.rows.length<1||a.rows.length>bpCaps.rows||!Object.hasOwn(bpGates,a.gate)||!bpIsPoint(c.gates?.[a.gate])||c.gates[a.gate].built===false)
  return 'Choose a finished muster gate and at least one battle row.';
 const ids=new Set(),people=new Set(),rows=[];
 for(const row of a.rows){
  if(!Array.isArray(row?.orders)||!row.orders.length||row.orders.length>bpCaps.commanders)return 'Add at least one regiment or engine to each battle row.';
  const orders=[];
  for(const raw of row.orders){
   const id=raw?.id,reg=army.get(id),engine=engines.get(id);
   if(!reg&&!engine||typeof id!=='string'||ids.has(id)||ids.size>=bpCaps.commanders||reg?.busy&&s.battlePlans?.claimed?.[id]!==q?.id||
    (s.battlePlans?.claimed?.[id]&&s.battlePlans.claimed[id]!==q?.id))return 'Each available regiment or engine can occupy only one muster row.';
   if(q?.units[id]?.goingHome)return 'A regiment must reach its home settlement before receiving new muster orders.';
   if(reg?.members.some(id=>people.has(id)))return 'A soldier cannot be mustered in two regiments.';
   for(const member of reg?.members??[])people.add(member);
   if(Object.keys(WAR_PLAN_CHOICES).some(k=>!WAR_PLAN_CHOICES[k].includes(raw[k])))return 'Choose a supported formation, tactic, spread, and movement order.';
   ids.add(id);orders.push({id,formation:raw.formation,tactic:raw.tactic,spread:raw.spread,maneuver:raw.maneuver});
  }
  rows.push({orders});
 }
 if(q&&['assembling','mustered','preparing','battle','falling'].includes(q.phase)&&
  Object.values(q.units).some(r=>!r.goingHome&&!ids.has(r.id)))return 'Recall deployed regiments to camp before removing them from the plan.';
 if(!rows.some(r=>r.orders.some(o=>army.has(o.id))))return 'At least one regiment must be in the war party.';
 return rows;
}
export function battleRegimentAttached(s,r){
 return !!s.battlePlans?.claimed?.[typeof r==='string'?r:r?.id];
}
export function battlePlanManages(s,n){
 if(n?.warDefense){
  const a=n.warDefense,q=s.battlePlans?.plans?.[a.role],d=q?.defense;
  if(q?.id===a.plan&&d?.id===a.defense&&d.regiments?.[a.regiment]?.members.includes(n.id))return true;
 }
 return !!n?.warPlan&&s.battlePlans?.plans?.[n.warPlan.role]?.id===n.warPlan.id&&
   s.battlePlans.plans[n.warPlan.role].units[n.warPlan.regiment]?.members.includes(n.id);
}
function bpMembers(s,r){return r.members.map(id=>bpActor(s,id)).filter(n=>bpLive(n)&&!n.role);}
function bpRelease(s,q,r,h,arrived=false){
 for(const id of r.members){const n=bpActor(s,id);if(n?.warPlan?.id===q.id){delete n.warPlan;delete n.marchFacing;if(n.warPlanGuard){n.guardHeld=false;delete n.warPlanGuard;}}}
 if(s.battlePlans?.claimed?.[r.id]===q.id)delete s.battlePlans.claimed[r.id];
 if(arrived)h.releaseRegiment?.(s,s.players[q.role],r);
 for(const k of bpWatchRoles)if(q.watch?.[k]===r.id)q.watch[k]=null;
 delete q.units[r.id];
}
function bpAttach(s,q,r){
 for(const n of bpMembers(s,r)){
  if(n.warPlan&&n.warPlan.id!==q.id)return false;
 }
 s.battlePlans.claimed[r.id]=q.id;
 for(const n of bpMembers(s,r))n.warPlan={id:q.id,role:q.role,regiment:r.id};
 return true;
}
function bpItemCap(s,n){
 if(!Array.isArray(n?.warPlanPapers)||n.warPlanPapers.length<bpCaps.papers)return;
 // A captain retains external intelligence; own superseded briefing can be archived.
 const i=n.warPlanPapers.findIndex(id=>s.battlePlans.papers[id]?.camp===n.warPlanCamp);
 if(i>=0)n.warPlanPapers.splice(i,1);
}
function bpSend(q,s,broken=false){
 q.paper=bpCreatePaper(s,q,broken);
 for(const r of Object.values(q.units)){
  if(r.goingHome)continue;
  r.dispatch={paper:q.paper,leg:'table',courier:null,revision:q.revision,broken};
 }
}
function bpNewPlan(s,p,a,h,c){
 const old=bpFind(s,p),valid=old?.king===p.id&&old.camp===c.id?old:null;
 if(old&&!valid&&Object.keys(old.units??{}).length)return bpFail('The previous war party is still returning home.');
 const expected=a.planRevision??(!a.room&&!a.key?a.revision:undefined);
 if(valid&&expected!=null&&expected!==valid.revision||!valid&&expected>0)return bpFail('The battle plan was changed. Open it again before saving.');
 if(valid?.phase==='disbanding')return bpFail('The break orders are already on their way.');
 if(valid&&valid.gate!==a.gate&&!['draft','resting'].includes(valid.phase))return bpFail('Recall the war party before changing the muster gate.');
 const army=bpArmy(s,p,h),engines=bpSiege(s,p,c,h),rows=bpSanitize(s,valid,a,army,engines,c);
 if(typeof rows==='string')return bpFail(rows);
 const newIds=new Set(rows.flatMap(row=>row.orders.map(o=>o.id)));
 const spoken=s.warSpokenMuster===1,advisor=spoken&&army.get(a.advisor);
 if(spoken&&(!advisor?.advisorEligible||Object.hasOwn(valid??{},'advisorDraft')&&valid.advisorDraft!==a.advisor||newIds.has(advisor.id)||advisor.busy&&s.battlePlans?.claimed?.[advisor.id]!==valid?.id||
    advisor.members.some(id=>rows.some(row=>row.orders.some(o=>army.get(o.id)?.members.includes(id))))||
    advisor.members.every(id=>id===advisor.captain)||bpActor(s,advisor.captain)?.role&&!bpLive(bpActor(s,advisor.lieutenant))))
  return bpFail('Assign one available War advisor with an escort. That regiment cannot be in a battle row.');
 const gate=c.gates[a.gate];
 if(spoken&&(!gate.id||gate.id!==a.gateId||!s.walls?.[gate.id]?.gate||s.walls[gate.id].hp<=0))
  return bpFail('Use Select muster gate and click a finished gate of this camp.');
 if(advisor)newIds.add(advisor.id);
 const watch={guard:null,patrol:null},people=new Set([...newIds].flatMap(id=>army.get(id)?.members??[]));
 if(spoken&&a.watch!=null&&(typeof a.watch!=='object'||Array.isArray(a.watch)||Object.keys(a.watch).some(k=>!bpWatchRoles.includes(k))))
  return bpFail('Assign a Gate Guard captain or a Patrol captain, or leave either post open.');
 if(spoken)for(const k of bpWatchRoles){
  const id=a.watch?.[k]??null;if(id===null)continue;
  const r=typeof id==='string'&&army.get(id);
  if(!r?.advisorEligible||newIds.has(id)||valid?.units[id]?.goingHome||r.busy&&s.battlePlans?.claimed?.[id]!==valid?.id||
    (s.battlePlans?.claimed?.[id]&&s.battlePlans.claimed[id]!==valid?.id)||r.members.some(member=>people.has(member)))
   return bpFail('Assign an available NPC captain and regiment to '+bpWatchLabels[k]+'. A regiment can only have one job.');
  watch[k]=id;newIds.add(id);for(const member of r.members)people.add(member);
 }
 if(newIds.size>bpCaps.commanders)return bpFail('This plan has too many regiments and siege engines.');
 const b=bpState(s);
 const q=valid??{id:'battle-plan:'+(++b.serial),camp:c.id,king:p.id,role:p.role,phase:'draft',units:{},commands:{},march:0};
 for(const id of newIds){
  const r=army.get(id);
  if(r&&r.members.some(id=>{const m=bpActor(s,id)?.warPlan;return m&&m.id!==q.id;}))return bpFail('A unit is already serving another war party.');
 }
 if(spoken&&bpCurrentAdvisor(q)&&bpCurrentAdvisor(q)!==advisor?.id)bpStandAside(s,q,bpCurrentAdvisor(q));
 for(const [id,r] of Object.entries(q.units))if(!newIds.has(id)&&!r.goingHome)bpRelease(s,q,r,h);
 b.plans[p.role]=q;
 Object.assign(q,{gate:a.gate,gateId:gate?.id,spoken,advisor:advisor?.id??null,watch,rows,revision:(q.revision??0)+1,slots:rows.map((_,i)=>i),selected:0,activeRows:[0],bellReady:false,bellGuard:null,musterStage:null,waves:[]});
 if(spoken){bpResetCampWatch(s,q);delete q.provisional;delete q.advisorDraft;delete q.bellCalled;delete c.councilDismissed;}
 for(const id of newIds){
  const r=army.get(id);
  if(!r)continue;
  const oldUnit=q.units[r.id];
  if(oldUnit){
   oldUnit.captain=r.captain;oldUnit.lieutenant=r.lieutenant;oldUnit.label=r.name;
   if(['draft','resting'].includes(q.phase)){
    for(const id of oldUnit.members)if(!r.members.includes(id)){
     const n=bpActor(s,id);if(n?.warPlan?.id===q.id)delete n.warPlan;
    }
    oldUnit.members=r.members;oldUnit.kind=r.kind;
   }
  }else q.units[r.id]={id:r.id,captain:r.captain,lieutenant:r.lieutenant,flag:r.flag,kind:r.kind,members:r.members,label:r.name,
   pendingJoin:['mustered','preparing','battle'].includes(q.phase)};
  const unit=q.units[r.id];
  if(spoken){delete unit.briefAt;delete unit.advisorOnly;unit.gathered=false;unit.holding=false;unit.recalled=false;unit.advisorStart=r.members.length;if(bpWatchRole(q,unit))unit.follow=false;}
  bpAttach(s,q,unit);
 }
 bpSend(q,s);
 h.noteWorld?.(s,'war_plan.saved',{camp:c.id,king:p.id,revision:q.revision,count:rows.length});
 return bpAnswer('Battle plan confirmed. Runners are collecting the new orders.',battlePlanView(s,p,h));
}
function bpGate(c,q){
 const g=c.gates?.[q.gate],out=bpGates[q.gate];
 if(!bpIsPoint(g)||!out||g.built===false||q.gateId&&q.gateId!==g.id)return null;
 const dir=bpDir(g.dx,g.dy,out);
 return {gate:g,dir,inner:bpOffset(g,dir,-2.4),outer:bpOffset(g,dir,2.2)};
}
function bpCommandReady(s,p,q){
 const nearby=Object.values(q.units).some(r=>!r.goingHome&&!bpWatchRole(q,r)&&bpDistance(p,bpCaptain(s,r))<=30);
 return nearby||bpDistance(p,q.anchor)<=30;
}
function bpQueue(s,q,type,label,h,row=null,only=null){
 if(q.radio)return bpFail('Wait for the captains and troops to finish repeating the last order.');
 q.radio={type,label,at:s.time,captains:false,row,only};
 return bpAnswer(type==='engage'?'Orders are being called down the battle row.':'The captains are relaying the order.');
}
function bpRowOrders(q,i){return q.rows[i]?.orders??[];}
function bpStanding(r){return r&&!r.goingHome;}
const bpRowKey=orders=>orders.map(o=>o.id).slice().sort().join('|');
export function battlePlanAction(s,p,a,h={},fromSpeech=false){
 if(!bpHero(s,p)||!a||typeof a.action!=='string')return bpFail('Only a living player can use the battle plan.');
 if(a.action==='warPlanAdvisor')return bpChooseAdvisor(s,p,a,h);
 if(a.action==='warPlanRead'){
  const at=bpPlanStation(s,p,h,a.advisor??null);
  if(a.advisor!=null&&!at)return bpFail('Speak directly to the selected War advisor inside the command tent.');
  if(s.warCommandContexts===1&&bpCampReady(at)&&bpAuthorized(s,p,at,h)&&!bpCanEditNow(bpFind(s,p)))
   return bpFail('Shout Return to camp and wait for the war party to return before opening the battle plan.');
  const v=battlePlanView(s,p,h);return v?bpAnswer('Battle plan opened.',v):bpFail('Use the command table inside the siege camp.');
 }
 if(a.action==='warPlanPaper'){
  const v=battlePlanPaper(s,p,a.id);return v?bpAnswer('You unfold the orders.',v):bpFail('That battle plan is not in your pack.');
 }
 if(a.action==='warPlanSave'){
  const camp=bpPlanStation(s,p,h);
  if(!bpCampReady(camp)||!bpAuthorized(s,p,camp,h)||a.confirm!==true&&a.confirm!==1)return bpFail('Confirm the plan at your command table.');
  if(s.warCommandContexts===1&&!bpCanEditNow(bpFind(s,p)))return bpFail('Wait until the war party has returned to camp before revising the plan.');
  return bpNewPlan(s,p,a,h,camp);
 }
 const q=bpFind(s,p),c=bpCamp(s,p,h);
 if(!q||q.king!==p.id||q.camp!==c?.id||!bpAuthorized(s,p,c,h))return bpFail('Finalize a battle plan at your command table first.');
 if(a.action==='warPlanMuster'){
  const bell=bpAt(s,p,h,'bell'),gate=bpGate(c,q);
  if(!bell||bell.id!==q.camp||!gate)return bpFail('Ring the camp’s Muster bell with a valid gate selected.');
  if(!['draft','resting'].includes(q.phase))return bpFail('This war party is already under orders.');
  if(!Object.values(q.units).some(r=>!q.spoken?bpStanding(r):bpFieldCompany(q,r)))return bpFail('There are no field regiments available to muster.');
  if(q.spoken&&Object.hasOwn(q,'advisorDraft')&&q.advisorDraft!==q.advisor)return bpFail('Finalize the new War advisor assignment before ringing the bell.');
  if(q.spoken&&!q.bellReady)return bpFail('Wait until your regiments are ready and the bell guard gives the signal.');
  if(q.spoken){q.musterStage='departing';q.waves=[];delete q.musterTerrain;delete q.musterSelection;delete q.musterBlock;delete q.musterProgress;delete q.returnGate;for(const r of Object.values(q.units)){delete r.musterWalk;delete r.returnRally;delete r.fieldDelegate;r.fieldReady=false;r.holdingCount=0;r.gateCount=0;}}
  Object.assign(q,{phase:'assembling',heading:gate.dir,anchor:gate.outer,march:0,ready:0,commands:{},radio:null,seen:false,capAsked:false});
  q.slots=q.rows.map((_,i)=>i);q.selected=0;q.activeRows=[0];
  q.anchor=bpChooseMusterAnchor(s,q,gate,h);
  delete q.preparedLine;
  q.completedRows=[];q.siegeStarted={};q.firstAdvanceAt=null;q.rowRun=null;q.defenseSearchAt=0;
  if(q.defense?.released)delete q.defense;
  delete q.siegeVictory;delete q.column;
  for(const r of Object.values(q.units)){r.atGate=false;r.crossed=false;r.gathered=false;r.holding=false;r.pendingJoin=false;}
  h.musterBell?.(s,p,c);
  if(q.spoken)bpScanDefense(s,q,p,c,h,true);
  return bpAnswer('The bell calls the battle rows to assemble beyond the chosen gate. Camp watch regiments stay on duty.');
 }
 if(a.action==='warPlanBreak'){
  if(a.confirm!==true&&a.confirm!==1||bpPlanStation(s,p,h)?.id!==q.camp)return bpFail('Confirm Break War Party at the command table.');
  const expected=a.planRevision??(!a.room&&!a.key?a.revision:undefined);
  if(expected!=null&&expected!==q.revision)return bpFail('The battle plan was changed. Open it again before breaking the party.');
  if(!['draft','resting'].includes(q.phase))return bpFail('Bring the war party back to camp before breaking it.');
  q.phase='disbanding';q.march=0;q.revision++;if(q.spoken)c.councilDismissed=true;bpSend(q,s,true);
  return bpAnswer('Runners are collecting the Break War Party orders.');
 }
 if(a.action==='warPlanHome'||a.action==='warPlanFormUp'){
  const r=bpOwn(q.units,a.id),primary=r&&bpCaptain(s,r),deputy=r&&bpActor(s,r.lieutenant);
  const cap=[primary,deputy].filter(bpLive).sort((a,b)=>bpDistance(p,a)-bpDistance(p,b))[0];
  if(q.spoken&&!fromSpeech)return bpFail('Give this order aloud while standing beside the captain.');
  if(!r||!bpLive(cap)||bpDistance(p,cap)>3||h.sameRoom&&!h.sameRoom(s,p,cap))return bpFail('Speak to the captain to give this order.');
  if(a.action==='warPlanHome'){
   const watchRole=bpWatchRole(q,r);if(watchRole)q.watch[watchRole]=null;
   r.dispatch=null;r.goingHome=true;r.follow=false;r.homeTogether=false;delete q.commands[r.id];
   return bpAnswer('The captain will muster the regiment and march back to its assigned settlement.');
  }
  if(bpWatchRole(q,r))return bpFail('Clear this captain’s camp assignment at the command table before ordering them to follow.');
  if(!['draft','resting'].includes(q.phase)||r.goingHome)return bpFail('This regiment already has active field orders.');
  r.follow=true;return bpAnswer('The captain and regiment will form up behind you.');
 }
 if(q.spoken&&!fromSpeech)return bpFail('Issue field orders through Talk or your War advisor.');
 if(!['mustered','preparing','battle'].includes(q.phase)||!bpCommandReady(s,p,q))return bpFail('Stand with your mustered army to give field orders.');
 if(a.action==='warPlanSelect'){
  if(a.delta!==1&&a.delta!==-1)return bpFail('Choose the previous or next battle row.');
  q.selected=(q.selected+a.delta+q.slots.length)%q.slots.length;q.activeRows=[bpRowIndex(q)];
  return bpAnswer('Battle row '+(bpRowIndex(q)+1)+' selected.');
 }
 if(q.phase!=='preparing'&&q.phase!=='battle')return bpFail('Shout “Prepare for battle” before deploying a row.');
 if(a.action==='warPlanSwap'){
  if(q.radio||q.movingRows)return bpFail('Wait for the last command to finish.');
  if(q.spoken&&(q.activeRows?.length??0)!==1)return bpFail('Select exactly one row to swap with the front.');
  if(q.selected===0)return bpAnswer('The selected row is already at the front.');
  const ids=[...bpRowOrders(q,q.slots[0]),...bpRowOrders(q,bpRowIndex(q))].map(o=>o.id);
  if(ids.some(id=>q.commands[id]))return bpFail('Only rows that are still in muster formation can swap places.');
  if(q.spoken&&!a.afterRelay)return bpQueue(s,q,'swap',a.wording??'Swap with front',h,bpRowIndex(q),[q.slots[0],bpRowIndex(q)]);
  delete q.column;if(q.musterTerrain)q.musterTerrain.keep=false;
  [q.slots[0],q.slots[q.selected]]=[q.slots[q.selected],q.slots[0]];
  q.selected=0;q.movingRows=true;return bpAnswer('The selected row and the front row are exchanging positions.');
 }
 if(a.action==='warPlanAdvance'){
  if(q.preparedLine&&q.phase==='preparing'&&!q.preparedLine.ready)return bpFail('Give your battle rows a moment to form in front of you.');
  if(q.movingRows)return bpFail('Wait for the rows to finish exchanging positions.');
  if(q.radio)return bpFail('Wait for the captains and troops to finish repeating the last order.');
  if(q.rowRun)return bpFail('Wait for the current battle row to complete its orders.');
  const current=bpRowIndex(q),spent=q.completedRows??=[];
  const contents=i=>bpRowOrders(q,i),key=i=>bpRowKey(contents(i));
  let row=q.spoken&&Number.isSafeInteger(a.row)?a.row:current,waves=null;
  if(q.spoken&&!a.wave){
   const ready=q.slots.filter(i=>(q.activeRows??[current]).includes(i)&&!spent.includes(key(i))&&contents(i).some(o=>bpStanding(q.units[o.id])));
   if(!ready.length)return bpFail('Select unspent battle rows before giving orders.');
   row=ready[0];waves=ready.slice(1);
  }
  if(!q.spoken&&spent.includes(key(row)))row=[...q.slots.slice(q.selected+1),...q.slots.slice(0,q.selected)].find(i=>!spent.includes(key(i))&&contents(i).some(o=>bpStanding(q.units[o.id])));
  if(row==null||spent.includes(key(row)))return bpFail('This battle row has completed its orders.');
  const orders=contents(row);
  if(orders.some(o=>bpStanding(q.units[o.id])&&(q.units[o.id].delivered!==q.revision||q.units[o.id].pendingJoin)))return bpFail('That row is still assembling or waiting for its latest briefing.');
  if(!orders.some(o=>bpStanding(q.units[o.id])||q.firstAdvanceAt==null&&bpOwn(s.warSiege,o.id)))return bpFail('This row has no remaining forces.');
  const result=bpQueue(s,q,'engage','Commence battle row '+(row+1),h,row,[row]);
  if(result.ok){
   if(waves)q.waves=waves;
   q.selected=Math.max(0,q.slots.indexOf(row));
   if(q.firstAdvanceAt==null){
    q.firstAdvanceAt=s.time;q.siegeStarted={};
    bpScanDefense(s,q,p,c,h,true);
    for(const o of q.rows.flatMap(r=>r.orders)){
     const engine=bpOwn(s.warSiege,o.id);
     if(engine)bpActivateSiege(s,q,p,o,engine,h);
    }
    for(const id of h.startFieldSiege?.(s,p,q)??[]){
     if(typeof id==='string')q.siegeStarted[id]=s.time||.00001;
    }
   }
  }
  return result;
 }
 return bpFail('Unknown battle command.');
}

const bpClean=v=>String(v??'').toLowerCase().replace(/[’]/gu,"'").trim().replace(/[!?.]+$/u,'').replace(/\s+/gu,' ');
export function battlePlanSpeechOrder(text,voice,spoken=false){
 if(typeof text!=='string'||(spoken?!['talk','shout'].includes(voice):voice!=='shout'))return null;
 const line=bpClean(text);
 if(spoken){
  const match=/^battle rows?\s+(\d+(?:\s*,\s*\d+)*)$/u.exec(line);
  if(match)return {type:'select',rows:[...new Set(match[1].split(',').map(x=>Number(x.trim())-1))]};
  const field=bpOwn(bpFieldWords,line);
  if(field)return {type:field};
 }
 const type=bpOwn(bpPhrases,line);
 return spoken?(type?{type}:null):type;
}
export function battlePlanShout(s,p,text,voice,h={}){
 if(!bpHero(s,p))return null;
 const q=bpFind(s,p),spoken=q?.spoken===true;
 let words=String(text??''),address=null;
 if(spoken){
  const explicit=/^([^,:\n]{1,72})[:,]\s+(.+)$/u.exec(words);
  if(explicit&&!/^battle rows?\s+\d+$/iu.test(explicit[1])){
   address=bpClean(explicit[1]);words=explicit[2];
  }
 }
 const modern=spoken||s.warSpokenMuster===1;
 const parsed=battlePlanSpeechOrder(words,voice,modern),type=modern?parsed?.type:parsed;
 if(!type)return null;
 const c=bpCamp(s,p,h);
 if(!q||q.king!==p.id||!bpAuthorized(s,p,c,h))return null;
 if(spoken){
  if(type==='recall'){
   if(q.phase!=='resting'||bpDistance(p,c)>c.radius+2)return bpFail('Return to camp and stand down first.');
   for(const r of Object.values(q.units).filter(r=>bpStanding(r)&&!bpWatchRole(q,r))){r.briefAt=s.time+(h.halfBeat??.15);r.gathered=false;r.recalled=true;}
   return bpAnswer('The captains will gather their regiments for the bell.');
  }
  if(type==='bell')return battlePlanAction(s,p,{action:'warPlanMuster'},h,true);
  if(['kill','arrest','standDown'].includes(type))return bpResolveCampVisitor(s,q,p,c,type,h);
  if(type==='home'||type==='formup'){
   const reg=Object.values(q.units).find(r=>{
    const cap=bpCaptain(s,r);
    return bpLive(cap)&&bpDistance(p,cap)<=3&&address&&[bpClean(cap.name),bpClean(r.label)].includes(address);
   });
   return reg?battlePlanAction(s,p,{action:type==='home'?'warPlanHome':'warPlanFormUp',id:reg.id},h,true):bpFail('Address the captain by name while standing beside them.');
  }
  if(type==='select'&&q.phase==='assembling'){
   if(parsed.rows.some(i=>!Number.isSafeInteger(i)||i<0||i>=q.rows.length))
    return bpFail('Choose battle rows numbered 1 through '+q.rows.length+'.');
   const officer=bpAdvisorActor(s,q),near=bpLive(officer)&&bpDistance(p,officer)<8||bpDistance(p,c)<=c.radius+14;
   if(!near)return bpFail('Stand with your war party to select a row.');
   if(address&&!['war advisor','advisor',bpClean(officer?.name),bpClean(q.units[q.advisor]?.label)].includes(address))
    return bpFail('Address the War advisor to relay field orders.');
   q.musterSelection=parsed.rows;q.activeRows=parsed.rows.slice();
   q.selected=Math.max(0,q.slots.indexOf(parsed.rows[0]));
   return bpAnswer('Battle '+(parsed.rows.length===1?'row ':'rows ')+parsed.rows.map(i=>i+1).join(', ')+' selected. '+(q.musterBlock??'The army is still forming up.'));
  }
  if(!['mustered','preparing','battle'].includes(q.phase)&&!(type==='return'&&q.phase==='assembling'))
   return bpFail(q.musterBlock??'The army must finish mustering first.');
  const ar=q.units[q.advisor],a=ar&&bpCaptain(s,ar);
  if(!bpLive(a)||bpDistance(p,a)>(voice==='shout'?22:8)||h.sameRoom&&!h.sameRoom(s,p,a)){
   if(type==='return'&&(!bpLive(a)&&bpCommandReady(s,p,q)||q.phase==='assembling'&&bpDistance(p,c)<=c.radius+18)){q.radio=null;q.waves=[];return bpQueue(s,q,type,words,h);}
   return bpFail('Stand within speaking distance of your War advisor.');
  }
  if(address&&!['war advisor','advisor',bpClean(a.name),bpClean(ar.label)].includes(address))
   return bpFail('Address the War advisor to relay field orders.');
  if(type==='select'){
   if(parsed.rows.length>q.rows.length||parsed.rows.some(i=>!Number.isSafeInteger(i)||i<0||i>=q.rows.length))
    return bpFail('Choose battle rows numbered 1 through '+q.rows.length+'.');
   return bpQueue(s,q,type,words,h,null,parsed.rows);
  }
  if(type==='column'){
   if(!['mustered','preparing'].includes(q.phase)||q.movingRows)return bpFail('Finish mustering or the current orders before forming up for march.');
   if(!bpCommandReady(s,p,q))return bpFail('Return within speaking distance of the battle rows before calling them to march.');
   if(p.inside)return bpFail('Stand outside to lead the march.');
   if(q.column&&!q.column.held)return bpAnswer('The battle rows are already following you.');
  }
  if(type==='advance'||type==='swap')
   return battlePlanAction(s,p,{action:type==='advance'?'warPlanAdvance':'warPlanSwap',wording:words},h,true);
 }else{
  if(!['assembling','mustered','preparing','battle','falling'].includes(q.phase)||!bpCommandReady(s,p,q))return null;
  if(['assembling','falling'].includes(q.phase)&&type!=='return')return bpFail('The army must finish assembling first.');
  if(modern&&type==='select'){
   if(parsed.rows.length!==1||!q.slots.includes(parsed.rows[0]))return bpFail('This older plan can select one row. Return to camp and refinalize to use several at once.');
   q.selected=q.slots.indexOf(parsed.rows[0]);q.activeRows=parsed.rows;return bpAnswer('Battle row '+(parsed.rows[0]+1)+' selected.');
  }
  if(modern&&(type==='advance'||type==='swap'))return battlePlanAction(s,p,{action:type==='advance'?'warPlanAdvance':'warPlanSwap'},h,true);
  if(modern&&type==='column')return bpFail('Return to camp and refinalize this older plan to use the marching column.');
  if(modern&&['bell','recall','home','formup','kill','arrest','standDown'].includes(type))return null;
 }
 if(type==='return'){q.radio=null;q.waves=[];}
 return bpQueue(s,q,type,words,h);
}

const bpClose=(a,b,cutoff=.7)=>bpDistance(a,b)<=cutoff;
// Response and navigation are independent: a legal defensive swing
// is not a new destination or a reason to stop following an order.
const bpReacts=new WeakMap();
function bpPersonalDefense(s,n,dt,h){
 if(!bpLive(n)||n.role)return false;
 const memo=bpReacts.get(n),hit=n.warLastHostileHit,source=n.warLastHostileActor;
 if(memo?.world===s&&memo.at===s.time&&memo.hit===hit&&memo.source===source)return memo.active;
 const state={world:s,at:s.time,hit,source,active:false};bpReacts.set(n,state);
 if(s.time-(n.warLastHostileHit??-Infinity)>2.65)return false;
 const foe=bpAlarmTarget(s,n.warLastHostileActor);
 if(!bpLive(foe)||foe===n||bpDistance(n,foe)>16||h.isEnemyOf&&!h.isEnemyOf(s,n,foe)||
    h.sameRoom&&!h.sameRoom(s,n,foe)||(h.reactionVisible?!h.reactionVisible(s,n,foe):h.musterContactVisible&&!h.musterContactVisible(s,n,foe,Math.max(1.4,bpDistance(n,foe)+.12))))return false;
 state.active=true;
 if(!h.musterAttackBusy?.(s,n))(h.musterStrike??h.strike)?.(s,n,foe,dt);
 return true;
}
function bpMovementAim(n){
 const d=n.combat?.dir;
 return d&&Number.isFinite(d.x+d.y)?d:null;
}
function bpMove(s,n,point,dt,h,pace=2.8,tol=.66){
 if(!bpIsPoint(point)||!bpLive(n)||n.role)return false;
 bpPersonalDefense(s,n,dt,h);
 if(bpClose(n,point,tol))return true;
 n.bed=false;h.walk?.(s,n,point,dt,pace,false,false,bpMovementAim(n));
 return bpClose(n,point,tol);
}
function bpFace(h,n,d){
 if(!n.role&&!n.combat){
  h.face?.(n,d.x,d.y);
  n.marchFacing=true;
 }
}
function bpBlocking(s,n,h,dt){
 const reaction=bpReacts.get(n);
 if(n.role||n.combat||reaction?.world===s&&reaction.at===s.time&&reaction.active)return;
 if(h.guard)h.guard(s,n,dt);
 else if((n.stamina??100)>0){
  (n.buffs??={}).guard=s.time+Math.max(.1,2*dt);
 }
}
function bpDispatchTick(s,q,r,c,dt,h){
 const d=r.dispatch,cap=bpCaptain(s,r);
 if(!d||!bpLive(cap)||!bpCampReady(c))return null;
 const members=bpMembers(s,r),current=bpActor(s,d.courier);
 if(!bpLive(current)){
  const candidates=members.filter(n=>n.id!==cap.id&&n.id!==q.bellGuard&&n.id!==q.policyGuard);
  if(!candidates.length)candidates.push(...members.filter(n=>n.id!==cap.id));
  const next=candidates.sort((a,b)=>bpDistance(a,c.table)-bpDistance(b,c.table)||a.id.localeCompare(b.id))[0]??members.find(n=>n.id===cap.id);
  if(!next)return null;
  d.courier=next.id;d.leg='table';
 }
 const n=bpActor(s,d.courier);
 if(d.leg==='table'){
  const table=q.spoken&&c.command?.id?{...c.table,inside:c.command.id}:c.table;
  if((q.spoken?bpPace:bpMove)(s,n,table,dt,h,3.55,.9)){
   if(!h.courierAtTable||h.courierAtTable(s,n,c)){
    d.leg='deliver';
    h.noteWorld?.(s,'war_plan.collected',{camp:c.id,regiment:r.id,courier:n.id,revision:d.revision,broken:d.broken});
   }
  }
 }else if((q.spoken?bpPace:bpMove)(s,n,cap,dt,h,3.65,1.35)&&(!h.sameRoom||h.sameRoom(s,n,cap))){
  cap.warPlanCamp=q.camp;bpItemCap(s,cap);
  // NPC and player captains retain papers as real items; a full pack
  // cannot cancel a heard order and receives a drop when supported.
  if(!bpGivePaper(s,cap,d.paper))h.dropPaper?.(s,cap,d.paper);
  r.delivered=d.revision;r.dispatch=null;
  h.noteWorld?.(s,'war_plan.delivered',{camp:c.id,regiment:r.id,courier:n.id,revision:d.revision,broken:d.broken});
  if(d.broken){r.goingHome=true;r.homeTogether=false;r.follow=false;}
  else if(q.spoken){
   const replies=['Hrm.','Thank you.',"What's this?"];
   h.speakNpc?.(s,cap,replies[bpCampHash(cap.id,q.revision)%replies.length],'talk');
   r.briefAt=s.time+1.45*(h.halfBeat??.15);r.gathered=false;
  }
 }
 return n.id;
}
function bpHomeTick(s,q,r,cap,dt,h){
 const home=s.buildings?.[r.flag];
 if(!bpIsPoint(home)||home.hp<=0){bpRelease(s,q,r,h);return;}
 const members=bpMembers(s,r);
 if(!members.length){bpRelease(s,q,r,h);return;}
 if(!r.homeTogether){
  r.homeAssembly??=bpPoint(cap);
  const result=bpGroupWalk(s,r,members,r.homeAssembly,bpDir(home.x-cap.x,home.y-cap.y),{formation:'column',spread:'normal'},dt,h,3.1,null,false);
  r.homeTogether=result.ready===result.total;
  return;
 }
 const pace=2.85,lead=cap.role?members[0]:cap;
 const d=bpDir(home.x-lead.x,home.y-lead.y),target=bpFindClear(s,h,bpOffset(home,d,-1.9),d,lead);
 const trail=r.homeTrail??=[],tail=trail.at(-1);
 if(!tail||bpDistance(lead,tail)>.45){trail.push(bpPoint(lead));if(trail.length>145)trail.shift();r.homeTrail=trail;}
 const followers=members.filter(n=>n!==lead);let lag=0;
 for(const [i,n] of followers.entries()){
  const back=1.2+Math.floor(i/2)*.85,slot=bpTrailSlot(trail,lead,back,d),side=(i%2?.46:-.46);
  const goal=bpOffset(slot.point,slot.dir,0,side),clear=bpFindClear(s,h,goal,slot.dir,n);
  const foe=bpEnemyAt(s,n,h,3.5)[0];
  if(!foe||!h.strike?.(s,n,foe,dt))bpMove(s,n,clear,dt,h,3.65,.59);
  lag=Math.max(lag,bpDistance(n,clear));
 }
 const foe=bpEnemyAt(s,lead,h,3.5)[0];
 if(lag<4.5&&(!foe||!h.strike?.(s,lead,foe,dt)))bpMove(s,lead,target,dt,h,pace);
 if(bpClose(lead,target,1.15)&&lag<2.15)bpRelease(s,q,r,h,true);
}
function bpTravelCenter(a,b,step){
 const d=bpDistance(a,b);
 if(!Number.isFinite(d)||d<=step)return bpPoint(b);
 return {x:a.x+(b.x-a.x)*step/d,y:a.y+(b.y-a.y)*step/d};
}
// Lead/side offsets, deliberately in world units, shared by muster and active
// formations. Every member gets a slot even in odd and partial ranks.
export function battleFormationSlots(count,shape='line',spread='normal'){
 const n=Math.min(24,Math.max(0,Math.floor(count)||0)),step=(bpSpacing[spread]??1)*.92,out=[];
 if(!n)return out;
 if(shape==='circle'){
  const r=Math.max(step,n*step/(Math.PI*2));
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;out.push({front:Math.cos(a)*r,right:Math.sin(a)*r});}
 }else if(shape==='wedge'){
  for(let i=0;i<n;i++){
   const row=Math.floor((i+1)/2),side=i%2?1:-1;
   out.push({front:-row*step*.66,right:row*step*.66*side});
  }
 }else if(shape==='box'){
  const side=Math.ceil(n/4),d=Math.max(step,(side-1)*step*.5);
  for(let i=0;i<n;i++){
   const j=i/n*4,k=Math.floor(j),u=(j-k)*2*d-d;
   out.push(k===0?{front:d,right:u}:k===1?{front:-u,right:d}:k===2?{front:-d,right:-u}:{front:u,right:-d});
  }
 }else{
  const cols=shape==='column'?Math.min(2,n):Math.min(6,n);
  for(let i=0;i<n;i++){
   const row=Math.floor(i/cols),first=row*cols,len=Math.min(cols,n-first);
   out.push({front:-row*step,right:(i-first-(len-1)*.5)*step});
  }
 }
 return out;
}
function bpFindClear(s,h,point,d,n){
 if(!h.clear||h.clear(s,point.x,point.y,n))return point;
 for(const r of [.48,.92,1.55,2.3])for(const [dx,dy] of [[0,1],[0,-1],[-1,0],[1,0],[-1,1],[1,1]]){
  const tryPoint=bpOffset(point,d,dx*r,dy*r);
  if(h.clear(s,tryPoint.x,tryPoint.y,n))return tryPoint;
 }
 return point;
}
function bpGroupWalk(s,r,members,center,heading,order,dt,h,pace,courier,block,stopAt=null,muster=false){
 const slots=battleFormationSlots(members.length,order.formation,order.spread);
 let ready=0,total=0,gap=0;
 for(const [i,n] of members.entries()){
  if(n.id===courier)continue;
  total++;
  const {front,right}=slots[i],dest=bpFindClear(s,h,bpOffset(center,heading,front,right),heading,n);
  const engaged=muster&&bpMusterContact(s,n,dest,dt,h);
  if(bpMove(s,n,dest,dt,h,pace))ready++;
  gap=Math.max(gap,bpDistance(n,dest));
  if(!engaged)bpFace(h,n,heading);
  if(block)bpBlocking(s,n,h,dt);
  if(stopAt&&bpClose(n,stopAt,2.1))n.bed=false;
 }
 return {ready,total,gap};
}
// The formation belongs to the battle row, not the captain who happens to
// stand closest to the gate. Empty roles take no room. Company blocks keep
// distinct footprints, with the whole weapon rank centered even for odd counts.
export function battleMusterLayout(s,q){
 const map=new Map(),feet=new Map(),dir=q.heading,anchor=q.anchor;
 let front=0,depth=0,halfWidth=0;
 for(const i of q.slots){
  let last=null;
  for(const kind of bpKinds){
   const group=(q.rows[i]?.orders??[]).flatMap(o=>{
    const r=bpOwn(q.units,o.id);
    if(!r)return kind==='siege'&&bpLive(bpOwn(s.warSiege,o.id))?[{id:o.id,ids:[],offsets:[],width:3.6,depth:1.8}]:[];
    if(r.kind!==kind||!bpFieldCompany(q,r)||!r.members.length)return [];
    const captain=r.members.includes(r.captain)?r.captain:r.members.includes(r.lieutenant)?r.lieutenant:null;
    const ids=captain?[captain,...r.members.filter(id=>id!==captain)]:r.members;
    const offsets=battleFormationSlots(ids.length,'line','normal');
    return [{id:r.id,ids,offsets,width:(Math.min(ids.length,6)-1)*.92+1.80,depth:-(offsets.at(-1)?.front??0)}];
   });
   if(!group.length)continue;
   const width=group.reduce((n,v)=>n+v.width,0);
   halfWidth=Math.max(halfWidth,width*.5);
   let side=-width*.5;
   for(const r of group){
    const middle=side+r.width*.5;
    map.set(r.id,bpOffset(anchor,dir,-front,middle));
    for(const [j,id] of r.ids.entries()){
     const off=r.offsets[j];
     if(off)feet.set(id,{...bpOffset(anchor,dir,-front+off.front,middle+off.right),row:i,kind,regiment:r.id});
    }
    side+=r.width;
   }
   last=front+Math.max(...group.map(r=>r.depth));
   front=last+1.9;
  }
  if(last!=null){depth=last;front=last+3.15;}
 }
 return {map,feet,depth,halfWidth};
}
function bpMusterRankWalk(s,q,r,members,feet,courier,dt,h,g=null){
 let ready=0,total=0,gap=0,outside=0;
 for(const n of members){
  if(n.id===courier)continue;
  total++;
  const at=feet.get(n.id);
  if(!at){gap=Infinity;continue;}
  const crossed=!g||!n.inside&&bpV(g.gate,n)>=.65;
  if(!crossed){
   bpMusterPace(s,n,g.outer,dt,h,3.4,.29);
   gap=Math.max(gap,bpDistance(n,at));continue;
  }
  outside++;
  const dest=g?at:bpFindClear(s,h,at,q.heading,n);
  const engaged=bpMusterCompany(q,r)&&bpMusterContact(s,n,dest,dt,h);
  if(bpMove(s,n,dest,dt,h,3.45,.33))ready++;
  gap=Math.max(gap,bpDistance(n,dest));
  if(!engaged)bpFace(h,n,q.heading);
  if(q.march)bpBlocking(s,n,h,dt);
 }
 return {ready,total,gap,outside};
}
// Rate every soldier's intended foot position, not just a sample near the
// captain. The same offsets are used in staging, deployment and fallback.
function bpBestRankAnchor(s,q,base,leads,sides,h){
 if(!h.clear)return base;
 const {feet}=battleMusterLayout(s,{...q,anchor:{x:0,y:0}});
 if(!feet.size)return base;
 let best=base,score=-Infinity;
 const spots=[...feet.values()];
 const usable=(x,y)=>h.clear(s,x,y);
 for(const forward of leads)for(const side of sides){
  const point=bpOffset(base,q.heading,forward,side);
  let good=0;
  for(const foot of spots)if(usable(point.x+foot.x,point.y+foot.y))good++;
  const rating=good-(Math.abs(side)+forward)*.025;
  if(rating>score){score=rating;best=point;}
  if(good===spots.length&&forward===0&&side===0)return base;
 }
 return best;
}
function bpChooseMusterAnchor(s,q,g,h){
 const {depth}=battleMusterLayout(s,q),base=bpOffset(g.outer,g.dir,depth+1.5);
 return bpBestRankAnchor(s,q,base,[0,2.8,5.6,8.4],[0,2.5,-2.5,5,-5,8,-8],h);
}
function bpEnemyAt(s,n,h,range){
 const pool=h.nearCombat?.(s,n.x,n.y,range)??Object.values(s.foes??{});
 return pool.filter(o=>o!==n&&bpLive(o)&&bpDistance(n,o)<=range&&
  (h.isEnemyOf?h.isEnemyOf(s,n,o):s.foes?.[o.id]===o)&&
  (!h.battleVisible||h.battleVisible(s,n,o,range))).sort((a,b)=>bpDistance(n,a)-bpDistance(n,b)||a.id.localeCompare(b.id));
}
function bpCommanderCalls(s,r,line,h,shout){
 const official=bpCaptain(s,r),delegate=bpActor(s,r.fieldDelegate),cap=bpLive(delegate)?delegate:official;
 if(shout){
  if(bpLive(cap))h.speakNpc?.(s,cap,line,'shout');
 }else{
  for(const n of bpMembers(s,r))if(n.id!==cap?.id)h.speakNpc?.(s,n,line,'talk');
 }
}
function bpOrderText(o){
 const cap=v=>v.charAt(0).toUpperCase()+v.slice(1);
 return (bpOrderNames[o.maneuver]??cap(o.maneuver))+'! '+cap(o.formation)+' formation. '+(bpOrderNames[o.tactic]??cap(o.tactic))+'! '+cap(o.spread)+' spread.';
}
function bpActivateSiege(s,q,p,o,engine,h){
 if(q.siegeStarted?.[o.id]||!bpLive(engine))return;
 const maneuver=o.maneuver==='fallback'?'fallBack':o.maneuver;
 const heading=bpIsPoint(q.defense?.target)?bpDir(q.defense.target.x-engine.x,q.defense.target.y-engine.y,q.heading):{...q.heading};
 const command={...o,maneuver,origin:bpPoint(engine),behavior:o.tactic,heading,...(bpIsPoint(q.defense?.target)?{target:bpPoint(q.defense.target)}:{})};
 const result=h.orderSiege?.(s,p,o.id,command);
 if(result===false||result?.ok===false)return;
 (q.siegeStarted??={})[o.id]=s.time||.00001;
 h.noteWorld?.(s,'war_plan.siege_activated',{camp:q.camp,king:q.king,engine:o.id,kind:engine.kind,command:maneuver,at:s.time});
 h.onSiegeActivation?.(s,p,q,engine,command);
}
// Field companies under muster keep their assignment even if an enemy
// happens to be visible nearby. The separate camp watch owns the alarm.
const bpMusterCompany=(q,r)=>q.spoken&&bpFieldCompany(q,r)&&!r.follow&&
 (q.phase==='assembling'||q.phase==='mustered'&&r.pendingJoin||
  ['draft','resting'].includes(q.phase)&&!q.provisional&&r.delivered===q.revision);
export function battleMusterWalking(s,n){
 const a=n?.warPlan,q=a&&s.battlePlans?.plans?.[a.role],r=q?.units?.[a.regiment];
 return !!(q?.id===a?.id&&r?.members.includes(n.id)&&bpMusterCompany(q,r));
}
function bpMusterContact(s,n,dest,dt,h){
 if(!bpLive(n)||n.role)return false;
 const strike=h.musterStrike??h.strike;
 if(!strike)return false;
 if(h.musterAttackBusy?.(s,n))return true;
 const hostile=o=>o!==n&&bpLive(o)&&
  (h.isEnemyOf?h.isEnemyOf(s,n,o):bpOwn(s.foes,o.id)===o)&&
  (!h.sameRoom||h.sameRoom(s,n,o))&&(!h.musterContactVisible||h.musterContactVisible(s,n,o,Math.max(1.4,bpDistance(n,o)+.12)));
 // Only the actor who actually hit this individual gets a response, and
 // only within this soldier's present weapon reach. No chasing.
 if(bpPersonalDefense(s,n,dt,h))return true;
 if(!bpIsPoint(dest))return false;
 dest=h.musterWaypoint?.(s,n,dest)??dest;
 const length=bpDistance(n,dest);
 if(length<.30)return false;
 const ux=(dest.x-n.x)/length,uy=(dest.y-n.y)/length,reach=Math.min(1.04,length+.22);
 const pool=h.nearCombat?.(s,n.x,n.y,1.16)??Object.values(s.foes??{});
 const blocker=pool.filter(o=>{
  if(!bpIsPoint(o)||bpDistance(n,o)>1.13)return false;
  const x=o.x-n.x,y=o.y-n.y,along=x*ux+y*uy,side=Math.abs(x*uy-y*ux);
  return along>=-.08&&along<=reach&&side<=.37&&hostile(o)&&(!h.musterStep||h.musterStep(s,n,o));
 }).sort((a,b)=>bpDistance(n,a)-bpDistance(n,b)||a.id.localeCompare(b.id))[0];
 return !!blocker&&!!strike(s,n,blocker,dt);
}
function bpMusterPace(s,n,t,dt,h,pace,tol){
 bpMusterContact(s,n,t,dt,h);
 return bpPace(s,n,t,dt,h,pace,tol);
}
function bpRadioTick(s,q,p,h){
 const d=q.radio;if(!d)return;
 const orders=d.type==='engage'?bpRowOrders(q,d.row):[];
 const ids=q.spoken&&d.only?new Set(d.only.flatMap(i=>bpRowOrders(q,i).map(o=>o.id))):null;
 const active=(d.type==='engage'?orders.map(o=>q.units[o.id]):Object.values(q.units)).filter(r=>(!q.spoken?bpStanding(r):bpFieldCompany(q,r))&&(!ids||ids.has(r.id)));
 const line=r=>d.type==='engage'?bpOrderText(orders.find(o=>o.id===r.id)):d.label;
 const half=h.halfBeat??.15,delay=q.spoken?half:0;
 if(q.spoken&&!d.advised&&s.time+1e-7>=d.at+half){
  const r=q.units[q.advisor],cap=r&&bpCaptain(s,r);
  if(bpLive(cap))h.speakNpc?.(s,cap,d.label,'shout');
  d.advised=true;
 }
 if(!d.captains&&s.time+1e-7>=d.at+half+delay){
  for(const r of active)bpCommanderCalls(s,r,q.spoken?'SIR!':line(r),h,true);
  d.captains=true;
 }
 if(s.time+1e-7<d.at+2*half+delay)return;
 if(q.spoken&&d.type==='engage')for(const r of active)bpCommanderCalls(s,r,line(r),h,true);
 if(d.type!=='select'&&d.type!=='swap')for(const r of active)bpCommanderCalls(s,r,line(r),h,false);
 q.radio=null;
 switch(d.type){
  case 'select':q.activeRows=d.only;q.selected=Math.max(0,q.slots.indexOf(d.only[0]));break;
  case 'swap':battlePlanAction(s,p,{action:'warPlanSwap',afterRelay:true},h,true);break;
  case 'column':bpStartColumn(s,q,p,h);q.phase='mustered';break;
  case 'forward':
  case 'reverse':
   delete q.column;
   if(q.musterTerrain)q.musterTerrain.keep=false;
   q.march=d.type==='forward'?1:-1;q.phase='mustered';q.commands={};q.rowRun=null;break;
  case 'hold':q.march=0;if(q.spoken&&!q.column&&q.phase==='mustered')bpStartColumn(s,q,p,h);if(q.column)bpHaltColumn(s,q);break;
  case 'prepare':
   q.march=0;
   if(q.spoken&&!Object.keys(q.commands).length)bpPrepareLine(s,q,p,h);
   else if(q.column)bpHaltColumn(s,q);
   q.phase=Object.keys(q.commands).length?'battle':'preparing';break;
  case 'rest':
  case 'return':
   delete q.preparedLine;delete q.column;delete q.musterTerrain;delete q.musterBlock;delete q.musterSelection;
   q.phase='falling';q.march=0;q.movingRows=false;q.commands={};q.rowRun=null;q.waves=[];q.bellReady=false;
   delete q.returnGate;delete q.returnStarted;
   for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;delete r.returnRally;delete r.fieldDelegate;}
   h.stopFieldSiege?.(s,p,q,d.type);
   for(const id of new Set([...Object.keys(q.siegeStarted??{}),...q.rows.flatMap(row=>row.orders.map(o=>o.id))]))if(bpOwn(s.warSiege,id))
    h.orderSiege?.(s,p,id,{maneuver:d.type==='return'?'retreat':'hold',heading:bpOwn(s.warSiege,id).order?.heading??q.heading});
   break;
  case 'engage':{
   q.phase='battle';q.march=0;q.battleAt=s.time;q.lastContact=s.time;delete q.preparedLine;
   q.rowRun={row:d.row,key:bpRowKey(orders),members:[],at:s.time};
   for(const o of orders){
    const r=q.units[o.id],cap=r&&bpCaptain(s,r),engine=bpOwn(s.warSiege,o.id);
    if(!bpStanding(r)&&!engine)continue;
    const actual=r?bpMembers(s,r):[],position=cap&&!cap.inside?cap:actual.find(n=>!n.inside)??cap;
    const start=bpPoint(position??engine),field=q.defense?.formationBase;
    const attack=['charge','march'].includes(o.maneuver)||o.maneuver==='hold'&&o.tactic==='raze';
    const heading=attack&&bpIsPoint(field)?bpDir(field.x-start.x,field.y-start.y,q.heading):{...q.heading};
    if(attack&&r&&q.defense)(q.defense.assault??={})[r.id]=true;
    if(engine){bpActivateSiege(s,q,p,o,engine,h);continue;}
    const distanceToField=bpDistance(start,q.defense?.formationBase);
    const range=Number.isFinite(distanceToField)?Math.min(340,distanceToField+12):0;
    q.commands[r.id]={...o,origin:start,center:start,heading,at:s.time,seen:false,siege:!!(attack&&bpIsPoint(field)),
     limit:attack&&Number.isFinite(distanceToField)?Math.max(2,Math.min(340,distanceToField-1.9)):o.maneuver==='charge'?Math.max(58,range):o.maneuver==='march'?Math.max(32,range):o.maneuver==='retreat'?32:14};
    q.rowRun.members.push(r.id);
   }
   break;
  }
 }
 h.noteWorld?.(s,'war_plan.command',{camp:q.camp,king:q.king,command:d.type,row:d.row,revision:q.revision});
}

function bpPrepareLine(s,q,p,h){
 delete q.column;delete q.musterTerrain;
 const target=q.defense?.formationBase,dir=bpIsPoint(target)?bpDir(target.x-p.x,target.y-p.y,q.heading):bpDir(p.marchX??0,p.marchY??0,q.heading);
 q.heading=dir;
 const {depth}=battleMusterLayout(s,{...q,anchor:bpPoint(p)});
 const base=bpOffset(p,dir,Math.max(6.25,depth+4.2));
 q.anchor=bpBestRankAnchor(s,q,base,[0,2.3,5.1],[0,2.5,-2.5,4.5,-4.5],h);
 for(const r of Object.values(q.units))if(bpFieldCompany(q,r))for(const n of bpMembers(s,r)){n.route=null;n.goal=null;}
 q.preparedLine={origin:bpPoint(p),at:s.time,ready:false};
}
const bpColumnFront=6,bpColumnStep=.45;
function bpColumnRanks(s,q){
 const ranks={};
 let back=bpColumnFront;
 for(const row of q.slots){
  for(const kind of bpKinds.slice(0,3)){
   const group=bpRowOrders(q,row).map(o=>q.units[o.id]).filter(r=>bpStanding(r)&&r.kind===kind&&r.id!==q.advisor);
   for(const r of group){
    const members=bpMembers(s,r),places=battleFormationSlots(members.length,'column','normal');
    for(const [i,n] of members.entries())ranks[n.id]={back:back-places[i].front,side:places[i].right};
    back+=Math.max(2.4,-(places.at(-1)?.front??0)+2.25);
   }
  }
  back+=1.7;
 }
 return {ranks,depth:back};
}
function bpAddColumnPoint(track,pt){
 const last=track.at(-1);
 if(!last){track.push({...bpPoint(pt),d:0});return;}
 const gap=bpDistance(last,pt);
 if(gap>1e-6)track.push({...bpPoint(pt),d:last.d+gap});
}
function bpStartColumn(s,q,p,h){
 const {ranks,depth}=bpColumnRanks(s,q),dir=bpDir(p.marchX??0,p.marchY??0,q.heading),track=[];
 const head=bpPoint(p),members=Object.entries(ranks).sort(([,a],[,b])=>a.back-b.back);
 if(q.column?.held&&members.length){
  const file=members.filter(([,a],i)=>i===0||a.back-members[i-1][1].back>.8).reverse();
  for(const [id] of file){const n=bpActor(s,id);if(bpIsPoint(n))bpAddColumnPoint(track,n);}
 }else{
  // Initial rally uses the current muster, independently of view direction.
  const gate=bpGate(bpCamp(s,p,h)??{},q)?.gate,seeds=[];
  for(let n=bpColumnStep;n<=depth;n+=bpColumnStep){
   const foot=bpOffset(head,dir,-n);
   if(gate&&bpDistance(gate,foot)<14&&bpV(gate,foot)<.9||h.musterStep&&!h.musterStep(s,seeds.at(-1)??p,foot))break;
   seeds.push(foot);
  }
  for(const foot of seeds.reverse())bpAddColumnPoint(track,foot);
 }
 bpAddColumnPoint(track,head);
 q.column={track,ranks,depth,dir,steps:{},held:false};q.march=0;q.heading=dir;
 if(q.musterTerrain)q.musterTerrain.keep=false;
}
function bpRecordColumn(s,q,p){
 const c=q.column,tail=c.track.at(-1),dist=bpDistance(tail,p);
 if(p.inside||!Number.isFinite(dist)||dist>7)return; // No trail through teleports or through a room.
 if(dist>=bpColumnStep)bpAddColumnPoint(c.track,p);
 c.dir=bpDir(p.marchX??0,p.marchY??0,c.dir);q.heading=c.dir;
 while(c.track.length>2&&(c.track.length>640||c.track[1].d<c.track.at(-1).d-c.depth-38))c.track.shift();
 q.anchor=bpColumnPoint(c,c.track.at(-1).d-bpColumnFront,0).point;
}
function bpColumnPoint(c,d,side){
 const points=c.track;
 if(points.length<2)return bpOffset(points[0],c.dir,0,side);
 let lo=0,hi=points.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(points[m].d<=d)lo=m;else hi=m;}
 const a=points[lo],b=points[hi],dir=bpDir(b.x-a.x,b.y-a.y,c.dir);
 return bpOffset(a,dir,Math.max(0,Math.min(b.d-a.d,d-a.d)),side);
}
function bpHaltColumn(s,q){
 const c=q.column;if(!c||c.held)return;
 c.held=true;c.steps={};
 for(const id of Object.keys(c.ranks)){const n=bpActor(s,id);if(n){n.goal=null;n.task=null;n.route=null;}}
}
function bpColumnTick(s,q,r,members,courier,dt,h){
 const c=q.column,end=c.track.at(-1).d,base=c.track[0].d;
 let ready=0,total=0,gap=0;
 for(const n of members){
  if(n.id===courier)continue;total++;
  const rank=c.ranks[n.id];
  if(c.held||!rank){bpFace(h,n,c.dir);ready++;continue;}
  if(end-base+.06<rank.back){bpFace(h,n,c.dir);continue;}
  const want=Math.max(base,end-rank.back);
  let mark=c.steps[n.id];
  if(!mark||mark.d<base||mark.d>want+.4){
   mark=c.steps[n.id]={d:want};
   // Start on a reachable earlier section of the route. Never skip bends
   // as the leader walks; each unit advances its own monotonically ordered marker.
   let best=Infinity;
   for(const k of [...c.track.filter(k=>k.d<=want&&k.d>Math.max(base,want-15)),{d:want}]){
    const v=bpColumnPoint(c,k.d,rank.side),dist=bpDistance(n,v)+(want-k.d)*.065;
    if(dist<best&&(!h.musterStep||h.musterStep(s,n,v))){best=dist;mark.d=k.d;}
   }
  }
  const aimAt=d=>{
   const wide=bpColumnPoint(c,d,rank.side);
   if(!h.clear||h.clear(s,wide.x,wide.y)&&(!h.musterStep||bpDistance(n,wide)>=2||h.musterStep(s,n,wide)))return wide;
   const tight=bpColumnPoint(c,d,rank.side*.37);
   return h.clear(s,tight.x,tight.y)&&(!h.musterStep||h.musterStep(s,n,tight))?tight:bpColumnPoint(c,d,0);
  };
  let step=Math.min(want,mark.d),target=aimAt(step);
  if(bpDistance(n,target)<.54){step=Math.min(want,step+.51);mark.d=step;target=aimAt(step);}
  const pace=Math.min(8.1,4.9+Math.max(0,want-step)*.34);
  if(bpDistance(n,target)>.26){
   if(!h.musterStep||h.musterStep(s,n,target)){bpPace(s,n,target,dt,h,pace,.19);delete mark.detour;}
   else bpReturnMove(s,n,target,mark.detour??={},dt,h,false,.29);
  }
  if(bpDistance(n,target)<.56&&want-step<.62)ready++;
  if(r.pendingJoin&&bpDistance(n,target)<1.1)mark.joined=true;
  gap=Math.max(gap,want-step,bpDistance(n,target));
  bpFace(h,n,c.dir);
 }
 if(r.pendingJoin&&total>0&&!courier&&members.filter(n=>c.steps[n.id]?.joined).length>=bpMusterQuorum(total))r.pendingJoin=false;
 return {ready,total,gap};
}
function bpFormationTick(s,q,r,c,members,slot,feet,courier,dt,h,p){
 const g=bpGate(c,q);if(!g||!slot)return {ready:0,total:members.length,gap:Infinity};
 if(q.spoken&&q.phase==='assembling')return bpDepartTick(s,q,r,c,members,feet,courier,dt,h,g);
 if(q.spoken&&q.phase!=='assembling'&&r.pendingJoin){
  const moving=q.musterTerrain?.active?bpAdaptiveMarch(s,q,r,members,courier,dt,h,g,false):bpMusterRankWalk(s,q,r,members,feet,courier,dt,h);
  if(bpFieldReady(s,q,r,moving,h,g,courier))r.pendingJoin=false;
  return moving;
 }
 if(q.spoken&&q.phase!=='assembling'&&!q.march&&!q.movingRows&&q.musterTerrain?.keep&&bpDistance(q.anchor,q.musterTerrain.anchor)<.35)
  return bpAdaptiveMarch(s,q,r,members,courier,dt,h,g,false);
 if(q.phase!=='assembling'&&!r.pendingJoin)
  return bpMusterRankWalk(s,q,r,members,feet,courier,dt,h);
 if(!r.gathered){
  const interior=bpOffset(c,g.dir,-1,((Object.keys(q.units).indexOf(r.id)%7)-3)*2.8);
  const collected=bpGroupWalk(s,r,members,interior,g.dir,{formation:'column',spread:'normal'},dt,h,3.35,courier,false);
  r.gathered=collected.ready===collected.total;
  return {...collected,ready:0};
 }
 if(!q.capAsked){
  const outside=(p.x-g.gate.x)*g.dir.x+(p.y-g.gate.y)*g.dir.y>0;
  if(outside&&bpDistance(p,g.outer)<=12)q.capAsked=true;
 }
 if(!q.capAsked)return {ready:0,total:members.length,gap:0};
 h.openMusterGate?.(s,c,g.gate);
 if(!r.crossed){
  let crossed=0,total=0;
  for(const n of members){
   if(n.id===courier)continue;
   const outside=(n.x-g.gate.x)*g.dir.x+(n.y-g.gate.y)*g.dir.y>.85;
   total++;
   if(outside)crossed++;
   else bpMove(s,n,g.outer,dt,h,3.45,.5);
  }
  r.crossed=crossed===total;
  return {ready:0,total,gap:0};
 }
 const result=bpGroupWalk(s,r,members,slot,q.heading,{formation:'line',spread:'normal'},dt,h,3.45,courier,false);
 if(r.pendingJoin&&!courier&&result.ready===result.total)r.pendingJoin=false;
 return result;
}
function bpCampRest(s,q,r,c,members,courier,dt,h,falling){
 const g=bpGate(c,q);
 if(falling&&g&&!r.crossed){
  h.openMusterGate?.(s,c,g.gate);
  r.crossed=true;
  for(const n of members){
   if(n.id===courier)continue;
   const inside=(n.x-g.gate.x)*g.dir.x+(n.y-g.gate.y)*g.dir.y<-.85;
   if(!inside){r.crossed=false;bpMove(s,n,g.inner,dt,h,5.15,.55);}
  }
  if(!r.crossed)return false;
 }
 const radius=Math.max(3,(c.radius??9)-2),stamp=Math.floor(s.time/14);
 const phase=(Object.keys(q.units).indexOf(r.id)+1)*1.883;
 let all=true;
 for(const [i,n] of members.entries()){
  if(n.id===courier)continue;
  const band=(i+stamp)%4, angle=phase+i*2.39996+(band===1?stamp*.53:band===2?stamp*.77:0);
  const factor=falling?.53:[.32,.79,.54,.88][band],d=bpDir(Math.cos(angle),Math.sin(angle));
  const dest=bpFindClear(s,h,bpOffset(c,d,radius*factor),d,n);
  if(!bpMove(s,n,dest,dt,h,falling?4.6:2.25,1.15))all=false;
  if(!falling&&band===3){
   bpFace(h,n,d);
   const foe=bpEnemyAt(s,n,h,7)[0];if(foe)h.fight?.(s,n,foe,dt);
  }
 }
 return all&&!courier;
}
function bpTrailSlot(track,actor,distanceBack,fallback=null){
 let back=distanceBack,dir=fallback??bpDir(actor.marchX,actor.marchY);
 for(let j=track.length-1;j>0;j--){
  const a=track[j-1],b=track[j],gap=bpDistance(a,b);
  if(gap>=back){dir=bpDir(b.x-a.x,b.y-a.y,dir);return {point:bpTravelCenter(b,a,back),dir};}
  back-=gap;
 }
 return {point:bpOffset(track[0]??actor,dir,-back),dir};
}
function bpFollowTick(s,q,r,soldiers,p,dt,h,courier){
 const track=q.trail??=[],tail=track.at(-1),point=bpPoint(p);
 if(!tail||bpDistance(tail,point)>=.5){track.push(point);if(track.length>235)track.splice(0,track.length-235);q.trail=track;}
 const i=Object.values(q.units).filter(o=>o.follow&&!o.goingHome).indexOf(r),distanceBack=4.8+i*6.6;
 const {point:center,dir}=bpTrailSlot(track,p,distanceBack);
 const cap=bpCaptain(s,r);
 for(const n of soldiers)if(n.id!==courier&&bpDistance(n,cap)<=9){
  const foe=bpEnemyAt(s,n,h,4.25)[0];if(foe)h.strike?.(s,n,foe,dt);
 }
 bpGroupWalk(s,r,soldiers,center,dir,{formation:'column',spread:'close'},dt,h,5.4,courier,false);
}
function bpCombatTick(s,q,r,cmd,members,p,dt,h,courier){
 const count=members.length,rotation=cmd.heading,pace=cmd.maneuver==='charge'?6.2:cmd.maneuver==='retreat'?6.6:1.7;
 const lanes=battleFormationSlots(count,cmd.formation,cmd.spread),stamp=Math.floor(s.time/7);
 let contacts=0,atLeast=0,observed=null;
 const hold=cmd.maneuver==='hold'||cmd.maneuver==='march'||cmd.maneuver==='fallback';
 const moved=bpDistance(cmd.center,cmd.origin),limit=cmd.limit??58;
 const advancing=!cmd.resolvedAt&&moved<limit;
 cmd.health??={};
 const opposingLine=cmd.siege?Object.values(q.defense?.regiments??{}).flatMap(k=>bpMembers(s,k)):[];
 const seen=members.map(n=>{
  if(n.id===courier)return [];
  const range=r.kind==='melee'?9:13,ordered=opposingLine.filter(o=>h.siegeVisible?.(s,n,o,range));
  return (ordered.length?ordered.sort((a,b)=>bpDistance(n,a)-bpDistance(n,b)):bpEnemyAt(s,n,h,range)).filter(o=>cmd.tactic!=='stand'||bpDistance(p,o)<8.5);
 });
 for(const [i,n] of members.entries())if(seen[i].length){
  observed??=seen[i][0];
  contacts+=seen[i].length;
  if(n.hp<(cmd.health[n.id]??n.hp)||(h.lastHostileHit?.(s,n)??-1)>=cmd.at)cmd.blockBroken=true;
  cmd.health[n.id]=n.hp;
 }
 if(observed){cmd.seen=true;cmd.lastContact=s.time;q.seen=true;q.lastContact=s.time;}
 const opposition=new Set(seen.flatMap(a=>a.map(o=>o.id))).size;
 const avgHealth=members.reduce((sum,n)=>sum+n.hp/Math.max(1,n.maxHp??n.hp),0)/Math.max(1,count);
 const prudent=cmd.tactic==='captain'&&opposition>count*1.4&&avgHealth<.55;
 const tacticalBack=prudent&&observed?bpDir(cmd.center.x-observed.x,cmd.center.y-observed.y,{x:-rotation.x,y:-rotation.y}):null;
 if(tacticalBack&&advancing)cmd.center=bpOffset(cmd.center,tacticalBack,pace*dt);
 else if(cmd.maneuver==='march'&&advancing&&!cmd.blockBroken)cmd.center=bpOffset(cmd.center,rotation,Math.min(pace*dt,limit-moved));
 else if(cmd.maneuver==='fallback'&&advancing)cmd.center=bpOffset(cmd.center,rotation,-pace*dt);
 else if(cmd.maneuver==='charge'&&advancing&&!observed&&!cmd.seen)
  cmd.center=bpOffset(cmd.center,rotation,Math.min(pace*dt,limit-moved));
 else if(cmd.maneuver==='retreat'){
  const away=observed?bpDir(cmd.center.x-observed.x,cmd.center.y-observed.y,{x:-rotation.x,y:-rotation.y}):{x:-rotation.x,y:-rotation.y};
  if(advancing)cmd.center=bpOffset(cmd.center,away,pace*dt);
 }
 for(const [i,n] of members.entries()){
  if(n.id===courier)continue;
  const fore=lanes[i].front,side=lanes[i].right,who=seen[i],foe=who.length?who[(i%Math.min(3,who.length))]:null;
  cmd.health[n.id]=n.hp;
  let slot=bpOffset(cmd.center,rotation,fore,side),speed=pace;
  if(cmd.maneuver==='charge'&&!cmd.seen)slot=bpOffset(cmd.center,rotation,(cmd.siege?1.0:2)+Math.trunc(i/4)*.54,side*1.23);
  if(cmd.maneuver==='retreat')slot=bpOffset(cmd.center,rotation,-i%4,side*2.18);
  if(cmd.tactic==='spread'||cmd.tactic==='stand'){
   const pair=Math.floor(i/2),angle=pair*2.39996+(cmd.tactic==='stand'?stamp*.54:stamp*.84),vec=bpDir(Math.cos(angle),Math.sin(angle));
   const center=cmd.tactic==='stand'?p:cmd.center,ring=cmd.tactic==='stand'?4+pair%3:5+pair%4;
   if(cmd.maneuver!=='retreat')slot=bpOffset(center,vec,ring,i%2?.58:-.58);
  }
  slot=bpFindClear(s,h,slot,rotation,n);
  const blocking=hold&&(cmd.maneuver!=='march'||!cmd.blockBroken);
  if(blocking)bpBlocking(s,n,h,dt);
  if(!bpPersonalDefense(s,n,dt,h)&&foe&&cmd.maneuver!=='retreat'&&!tacticalBack){
   if(cmd.maneuver==='fallback'||blocking){
    if(bpDistance(n,foe)<(r.kind==='melee'?2:10))h.strike?.(s,n,foe,dt);
   }else if((cmd.siege?h.siegeFight?.(s,n,foe,dt):false)||h.fight?.(s,n,foe,dt))continue;
  }
  if(cmd.maneuver!=='fallback'&&cmd.maneuver!=='retreat'){
   if(cmd.tactic==='raze'&&h.raze?.(s,n,dt,cmd.center))continue;
   if(cmd.tactic==='plunder'&&h.plunder?.(s,n,dt,cmd.center))continue;
  }
  if(cmd.maneuver==='charge'&&cmd.seen)speed=3.3;
  if((cmd.maneuver==='charge'?bpPace(s,n,slot,dt,h,speed,.53,true):bpMove(s,n,slot,dt,h,speed,.53)))atLeast++;
  bpFace(h,n,rotation);
 }
 if(!cmd.resolvedAt&&s.time-cmd.at>=.75){
  const quiet=s.time-(cmd.lastContact??cmd.at)>=2.1;
  const settled=atLeast>=members.length-Number(!!courier);
  const reached=bpDistance(cmd.center,cmd.origin)>=limit-.07;
  const done=cmd.maneuver==='hold'?settled:
   cmd.maneuver==='fallback'||cmd.maneuver==='retreat'?reached&&settled:
   quiet&&(cmd.seen&&(cmd.maneuver==='charge'||cmd.blockBroken)||reached&&settled);
  if(done)cmd.resolvedAt=s.time;
 }
 return {contacts,atLeast,total:members.length};
}
function bpDefenseArmy(s,p,q,h){
 const source=h.defenseForces?.(s,p,q)??[p,...Object.values(q.units).filter(r=>bpStanding(r)&&!bpWatchRole(q,r)).flatMap(r=>bpMembers(s,r))];
 return [...new Map(source.filter(bpLive).map(n=>[n.id,n])).values()];
}
function bpDefenseRoster(s,q,d,h){
 const source=h.defenderRegiments?.(s,d.target,q)??Object.values(s.director?.royalRegiments??{}).filter(r=>r.flag===d.target.flag);
 const used=new Set(Object.values(d.regiments).flatMap(r=>r.members));
 let added=0;
 for(const kind of ['melee','ranged']){
  let taken=Object.values(d.regiments).filter(r=>r.kind===kind).length;
  for(const r of source){
   if(taken>=bpDefendSize[kind])break;
   if(!r||!r.id||r.busy||r.mission||bpOwn(d.regiments,r.id)||battleRegimentAttached(s,r)||!Array.isArray(r.members))continue;
   const captain=bpActor(s,r.captain);
   if(!bpLive(captain)||captain.role||captain.warPlan||captain.warDefense||(r.kind??captain.unit?.kind??captain.watch?.kind)!==kind)continue;
   const ids=[...new Set([r.captain,...r.members])].slice(0,20);
   const members=ids.map(id=>bpActor(s,id)).filter(n=>bpLive(n)&&!n.role&&bpArmed(n)&&
    !n.warPlan&&!n.warDefense&&!n.royalDuty&&!n.royalDeployment&&!n.event&&!n.party&&!used.has(n.id));
   if(!members.includes(captain)||members.length<2)continue;
   d.regiments[r.id]={id:r.id,flag:r.flag??d.target.flag,captain:r.captain,kind,members:members.map(n=>n.id),crossed:false,gathered:false};
   s.battlePlans.claimed[r.id]=d.id;
   for(const n of members){
    n.warDefense={role:q.role,plan:q.id,defense:d.id,regiment:r.id};n.bed=false;used.add(n.id);
   }
   taken++;added++;
  }
 }
 if(added){
  const counts=Object.fromEntries(Object.keys(bpDefendSize).map(k=>[k,Object.values(d.regiments).filter(r=>r.kind===k).length]));
  h.noteWorld?.(s,'war_plan.defenders_called',{camp:q.camp,town:d.target.id,flag:d.target.flag,...counts});
  if(!d.bell){d.bell=true;h.onDefenseMuster?.(s,d.target,q,counts);}
 }
 return added;
}
function bpDefenseSlots(s,d){
 const slots=new Map();
 let depth=0;
 for(const kind of ['melee','ranged']){
  const lane=Object.values(d.regiments).filter(r=>r.kind===kind);
  const widths=lane.map(r=>Math.max(3.3,Math.min(6,bpMembers(s,r).length)*.92+1.6));
  let side=-widths.reduce((a,b)=>a+b,0)*.5;
  for(const [i,r] of lane.entries()){
   slots.set(r.id,bpOffset(d.formationBase,d.heading,-depth,side+widths[i]*.5));side+=widths[i];
  }
  if(lane.length)depth+=4.35;
 }
 return slots;
}
function bpDefenseGate(s,target,approach,h){
 const gate=h.defenseGate?.(s,target,approach),toward=bpDir(approach.x-target.x,approach.y-target.y);
 const facing=gate&&Number.isFinite(gate.dx+gate.dy)?bpDir(gate.dx,gate.dy,toward):toward;
 const outside=bpIsPoint(gate)?bpPoint(gate):bpOffset(target,facing,Math.max(4,Math.min(35,target.radius??8)));
 return {gate:bpIsPoint(gate)?gate:null,heading:facing,outer:bpOffset(outside,facing,2),inner:bpOffset(outside,facing,-2),formationBase:bpOffset(outside,facing,9.2)};
}
function bpScanDefense(s,q,p,c,h,force=false){
 if(!h.defensiveTarget||!['draft','assembling','mustered','preparing','battle'].includes(q.phase)||!bpLive(p))return;
 if(!force&&(q.defenseSearchAt??0)>s.time)return;
 q.defenseSearchAt=s.time+bpDefendScan;
 if(q.defense?.released&&q.defense.finishedAt<s.time-.1&&q.firstAdvanceAt==null)delete q.defense;
 const d=q.defense;
 if(d){
  if(!d.outcome&&['assembling','holding'].includes(d.phase)&&bpDefenseRoster(s,q,d,h)&&d.phase==='holding')d.phase='assembling';
  return;
 }
 const t=h.defensiveTarget(s,p,q,c);
 if(q.phase==='draft'&&!t?.confirmed)return;
 if(!bpIsPoint(t)||typeof t.flag!=='string'||typeof t.id!=='string')return;
 const army=bpDefenseArmy(s,p,q,h),approach=q.anchor??p;
 if(Math.min(bpDistance(t,approach),bpDistance(t,p),...army.map(n=>bpDistance(t,n)))>bpDefendRange)return;
 const target={id:t.id,flag:t.flag,name:String(t.name??'Settlement').slice(0,72),radius:t.radius,x:t.x,y:t.y};
 const route=bpDefenseGate(s,target,approach,h);
 const plan={id:q.id+':defense:'+target.id,target,...route,regiments:{},phase:'assembling',raisedAt:s.time};
 q.defense=plan;bpDefenseRoster(s,q,plan,h);
}
function bpClearDefender(s,d,r){
 for(const id of r.members){
  const n=bpActor(s,id);if(n?.warDefense?.defense===d.id){delete n.warDefense;delete n.marchFacing;}
 }
 if(s.battlePlans.claimed[r.id]===d.id)delete s.battlePlans.claimed[r.id];
}
function bpDefenseDone(s,q,d,h,result){
 if(d.outcome)return;
 d.outcome=result;d.finishedAt=s.time;d.phase=result==='defenders-broken'?'broken':'returning';
 if(result==='defenders-broken'&&d.everMustered&&d.engagedAt!=null)
  q.siegeVictory={flag:d.target.flag,at:s.time};
 h.noteWorld?.(s,'war_plan.defense_outcome',{camp:q.camp,king:q.king,town:d.target.id,flag:d.target.flag,outcome:result});
 h.onDefenseOutcome?.(s,d.target,q,result);
}
function bpBreachTroop(s,p,d,n,dt,h){
 const gate=d.gate,inside=d.inner;
 const outside=gate&&((n.x-gate.x)*d.heading.x+(n.y-gate.y)*d.heading.y>-.70||n.inside);
 if(outside&&!d.inside?.[n.id]){
  if(h.breachDefenseGate?.(s,p,d.target,gate,n,dt))return;
  if(bpPace(s,n,{...inside,inside:null},dt,h,4.35,.64)){
   (d.inside??={})[n.id]=true;
  }
  return;
 }
 (d.inside??={})[n.id]=true;
 const reserves=h.innerDefenders?.(s,d.target)??[];
 const foe=reserves.filter(o=>bpLive(o)&&(!h.isEnemyOf||h.isEnemyOf(s,n,o))).sort((a,b)=>bpDistance(n,a)-bpDistance(n,b))[0];
 if(foe){
  if(!(h.siegeFight?h.siegeFight(s,n,foe,dt):h.fight?.(s,n,foe,dt)))bpPace(s,n,{...bpPoint(foe),inside:foe.inside??null},dt,h,4.05);
 }else{
  const rally=bpOffset(inside,d.heading,-5.5);
  bpPace(s,n,{...rally,inside:null},dt,h,3.5,.95);
 }
}
function bpSiegeAttackers(s,q,d){
 return Object.values(q.units).filter(r=>bpStanding(r)&&d.assault?.[r.id]).flatMap(r=>bpMembers(s,r));
}
function bpRepel(s,q,d,defenders,dt,h,p){
 const foes=bpSiegeAttackers(s,q,d).filter(n=>bpDistance(n,d.formationBase)<40);
 for(const r of defenders){
  const crew=bpMembers(s,r);
  if(foes.length&&h.engage){h.engage(s,crew,foes,d.formationBase,dt);continue;}
  const push=bpOffset(d.formationBase,d.heading,Math.min(8,1.7+(s.time-d.repellingAt)*2.8));
  bpGroupWalk(s,r,crew,push,d.heading,{formation:'line',spread:'normal'},dt,h,3.4,null,false);
 }
 if(s.time-d.repellingAt<3.25)return;
 bpDefenseDone(s,q,d,h,'attackers-withdrew');q.phase='falling';q.march=0;
 for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
}
function bpDefenseTick(s,q,p,dt,h){
 const d=q.defense;if(!d||d.released)return;
 const defenders=Object.values(d.regiments),army=bpDefenseArmy(s,p,q,h);
 if(!d.outcome&&h.defenseStillHostile?.(s,p,d.target)===false){
  bpDefenseDone(s,q,d,h,'hostilities-ended');
  delete q.column;q.phase='falling';q.march=0;q.rowRun=null;q.commands={};q.radio=null;q.movingRows=false;
  for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
  for(const id of Object.keys(q.siegeStarted??{}))if(bpOwn(s.warSiege,id))
   h.orderSiege?.(s,p,id,{maneuver:'hold',heading:q.heading});
 }
 if(!d.outcome&&(['falling','resting','disbanding'].includes(q.phase)||!army.length||s.buildings?.[d.target.flag]?.hp===0))
  bpDefenseDone(s,q,d,h,'attackers-withdrew');
 if(!d.outcome&&d.phase==='repelling'){bpRepel(s,q,d,defenders,dt,h,p);return;}
 if(!d.outcome&&d.phase==='breach'){
  const assault=bpSiegeAttackers(s,q,d),reserves=(h.innerDefenders?.(s,d.target)??[]).filter(bpLive);
  if(!assault.length&&!q.rowRun&&q.rows.every(row=>!row.orders.some(o=>bpStanding(q.units[o.id])&&bpMembers(s,q.units[o.id]).length&&!d.assault?.[o.id]))){
   bpDefenseDone(s,q,d,h,'attackers-withdrew');q.phase='falling';return;
  }
  const inside=assault.some(n=>d.inside?.[n.id]||!d.gate&&bpDistance(n,d.target)<8);
  if(inside&&!reserves.length){
   d.safeAt??=s.time;if(s.time-d.safeAt>=.8)bpDefenseDone(s,q,d,h,'defenders-broken');
  }else delete d.safeAt;
  return;
 }
 if(d.outcome){
  let all=true;
  for(const r of defenders){
   const members=bpMembers(s,r);
   if(!members.length){bpClearDefender(s,d,r);continue;}
   if(d.phase==='returning'){
    if(d.gate)h.openDefenseGate?.(s,d.target,d.gate);
    const destination=d.inner;
    const moved=bpGroupWalk(s,r,members,destination,d.heading,{formation:'column',spread:'close'},dt,h,3.2,null,false);
    if(moved.ready<moved.total){all=false;continue;}
   }
   bpClearDefender(s,d,r);
  }
  if(all)d.released=true;
  return;
 }
 // Holding troops do not initiate a confrontation when spotted. The attacking
 // army's first accepted G or a real hit releases their defensive posture.
 const hp=d.hp??={},past=d.lastMeasuredStrike??d.raisedAt-.0001;
 let wounded=false,newest=past;
 for(const r of defenders)for(const id of r.members){
  const n=bpActor(s,id);if(!n)continue;
  const strike=h.lastHostileHit?.(s,n)??-1;
  if(n.hp<(hp[id]??n.hp)||strike>=d.raisedAt&&strike>past)wounded=true;
  hp[id]=n.hp;
  if(strike>newest)newest=strike;
 }
 d.lastMeasuredStrike=newest;
 if(wounded){d.engagedAt??=s.time;d.lastContact=s.time;}
 const canEngage=q.phase==='battle'&&q.firstAdvanceAt!=null||wounded;
 if(canEngage&&!d.attackAuthorized){d.attackAuthorized=true;d.authorizedAt=s.time;}
 const slots=bpDefenseSlots(s,d),committed=bpSiegeAttackers(s,q,d);
 for(const n of army)if(n.role&&bpDistance(n,d.formationBase)<7&&canEngage)committed.push(n);
 let ready=0,total=0,live=0;
 let contacts=0;
 for(const r of defenders){
  const members=bpMembers(s,r),slot=slots.get(r.id);
  live+=members.length;
  for(const n of members){h.upkeep?.(s,n,dt);bpPersonalDefense(s,n,dt,h);}
  if(!members.length)continue;
  total+=members.length;
  let crossings=members;
  if(d.gate){
   h.openDefenseGate?.(s,d.target,d.gate);
   crossings=members.filter(n=>!n.inside&&(n.x-d.gate.x)*d.heading.x+(n.y-d.gate.y)*d.heading.y>.65);
   if(crossings.length<members.length){
    for(const n of members)if(!crossings.includes(n))bpPace(s,n,{...d.outer,inside:null},dt,h,3.62,.42);
   }
   r.crossed=crossings.length>=bpMusterQuorum(members.length);
   if(!r.crossed)continue;
  }
  if(d.attackAuthorized&&r.gathered){
   const foes=committed.filter(o=>crossings.some(n=>bpDistance(n,o)<=22&&
    (!h.isEnemyOf||h.isEnemyOf(s,n,o))&&(h.siegeVisible?h.siegeVisible(s,n,o,22):!h.battleVisible||h.battleVisible(s,n,o,22))));
   if(foes.length){
    contacts+=foes.length;d.lastContact=s.time;d.phase='engaged';
    if(foes.some(o=>crossings.some(n=>bpDistance(n,o)<8)))d.engagedAt??=s.time;
    if(h.siegeFight)for(const n of crossings){
     const o=foes.filter(e=>h.siegeVisible(s,n,e,20)).sort((a,b)=>bpDistance(n,a)-bpDistance(n,b))[0];
     if(!o||!h.siegeFight(s,n,o,dt))bpPace(s,n,slot,dt,h,3.2,.7);
    }
    else if(h.engage)h.engage(s,crossings,foes,slot,dt);
    else for(const n of crossings){
     const ranked=foes.slice().sort((a,b)=>bpDistance(n,a)-bpDistance(n,b));
     if(!h.fight?.(s,n,ranked[0],dt))bpMove(s,n,slot,dt,h,3);
    }
    continue;
   }
  }
  const moved=bpGroupWalk(s,r,crossings,slot,d.heading,{formation:'line',spread:'normal'},dt,h,3.5,null,r.gathered);
  ready+=moved.ready;
  if(moved.ready===members.length||s.time-d.raisedAt>4&&moved.ready>=bpMusterQuorum(members.length))r.gathered=true;
 }
 d.ready=ready;d.live=live;
 if(total&&defenders.every(r=>r.gathered||!bpMembers(s,r).length)&&d.musteredCount!==defenders.length){
  d.everMustered=true;d.musteredCount=defenders.length;if(d.phase!=='engaged')d.phase='holding';
  h.noteWorld?.(s,'war_plan.defenders_mustered',{camp:q.camp,town:d.target.id,flag:d.target.flag,regiments:defenders.length,soldiers:live});
 }
 if(!contacts&&d.phase==='engaged'&&s.time-(d.lastContact??s.time)>3.6)d.phase='holding';
 const realClash=d.engagedAt!=null;
 const unfinished=q.rows.some(row=>!(q.completedRows??[]).includes(bpRowKey(row.orders))&&row.orders.some(o=>bpStanding(q.units[o.id])&&bpMembers(s,q.units[o.id]).length));
 if(live&&q.phase==='battle'&&!q.rowRun&&!q.radio&&!unfinished&&!contacts&&s.time-(d.lastContact??q.battleAt??s.time)>5){
  d.phase='repelling';d.repellingAt=s.time;
 }
 if(!live&&realClash){
  d.zeroAt??=s.time;
  if(s.time-d.zeroAt>=.75&&committed.some(n=>!n.role&&bpDistance(n,d.formationBase)<40)){
   d.phase='breach';d.breachAt=s.time;
   for(const r of defenders)bpClearDefender(s,d,r);
   h.onDefenseBreach?.(s,d.target,q);
  }
 }else delete d.zeroAt;
}
function bpPaperSweep(s,b){
 if((b.sweepAt??0)>s.time)return;
 b.sweepAt=s.time+30;
 const ids=Object.keys(b.papers);
 if(ids.length<90)return;
 const held=new Set();
 const visit=o=>{if(Array.isArray(o?.warPlanPapers))for(const id of o.warPlanPapers)held.add(id);};
 for(const o of [...Object.values(s.people??{}),...Object.values(s.players??{}),...Object.values(s.drops??{}),...Object.values(s.corpses??{}),...Object.values(s.remains??{})])visit(o);
 for(const q of Object.values(b.plans)){
  held.add(q.paper);for(const r of Object.values(q.units))held.add(r.dispatch?.paper);
 }
 for(const id of ids)if(!held.has(id))delete b.papers[id];
}
export function advanceBattlePlans(s,dt,h={}){
 if(!(dt>0))return;
 if(s.warSpokenMuster===1){h.townWatch?.(s,dt);bpWatchBeforePlan(s,h);}
 const b=s.battlePlans;if(!b)return;
 for(const [role,q] of Object.entries(b.plans)){
  const p=s.players?.[role],c=p&&bpCamp(s,p,h),valid=bpCampReady(c)&&c.id===q.camp;
  if(!valid||p?.id!==q.king||p?.dead||p&&!bpAuthorized(s,p,c,h)){
   q.phase='disbanding';q.radio=null;
   for(const r of Object.values(q.units)){r.dispatch=null;r.goingHome=true;}
  }
  if(valid&&p?.id===q.king)bpScanDefense(s,q,p,c,h);
  if(q.radio&&valid&&p?.id===q.king)bpRadioTick(s,q,p,h);
  bpDefenseTick(s,q,p,dt,h);
  if(q.anchor&&q.march&&q.phase==='mustered'&&(q.lastGap??0)<3.25)
   q.anchor=bpOffset(q.anchor,q.heading,dt*1.45*q.march);
  if(q.column&&q.phase==='mustered'&&!q.column.held&&valid&&bpLive(p))bpRecordColumn(s,q,p);
  const formation=q.anchor?battleMusterLayout(s,q):null;
  let ready=0,total=0,maxGap=0,atRest=true,detected=0;
  if(valid&&q.spoken){bpCampDutyScan(s,q,p,c,h);bpAdvisorDepartTick(s,q,c,dt,h);if(q.phase==='assembling')bpReviewMusterGround(s,q,c,h);}
  const recheck=(q.permissionsAt??0)<=s.time;
  if(recheck)q.permissionsAt=s.time+1.2;
  for(const r of Object.values(q.units)){
   const actual=bpCaptain(s,r),members=bpMembers(s,r),cap=bpLive(actual)?actual:members[0];
   if(!cap||!members.length){bpRelease(s,q,r,h);continue;}
   if((!bpLive(actual)&&!actual?.offline)|| recheck&&!r.goingHome&&h.canCommandRegiment?.(s,p,r)===false){
    r.dispatch=null;r.goingHome=true;r.follow=false;delete q.commands[r.id];
   }
   for(const n of members){
    if(n.warPlanGuard){n.guardHeld=false;delete n.warPlanGuard;}
    h.upkeep?.(s,n,dt);bpPersonalDefense(s,n,dt,h);
   }
   if(r.goingHome){bpHomeTick(s,q,r,cap,dt,h);continue;}
   const watch=q.spoken&&bpWatchRole(q,r),repelling=watch&&(q.campDuty?.alert?.raised||q.campDuty?.rally);
   const courier=repelling?null:bpDispatchTick(s,q,r,c,dt,h);
   if(r.goingHome)continue;
   if(q.phase==='disbanding')continue;
   if(watch){bpIndoorCampTick(s,q,r,c,members,cap,courier,dt,h,watch);continue;}
   if(q.spoken&&r.id===q.advisor&&!['draft','resting','falling','assembling'].includes(q.phase)){
    bpAdvisorTick(s,q,r,cap,members,p,dt,h,courier);continue;
   }
   if(q.phase==='falling'){
    if(r.escortClaims)delete r.escortClaims;
    if(!(q.spoken?bpReturnRegiment(s,q,r,c,members,courier,dt,h):bpCampRest(s,q,r,c,members,courier,dt,h,true)))atRest=false;
    continue;
   }
   if(q.phase==='resting'||q.phase==='draft'){
    if(r.follow&&bpLive(p))bpFollowTick(s,q,r,members,p,dt,h,courier);
    else if(q.spoken){
     bpTidyReturns(s,q,r,c,members,courier,dt,h);
     bpIndoorCampTick(s,q,r,c,repelling?members:members.filter(n=>!r.returnRally?.rear.includes(n.id)),cap,courier,dt,h);
    }
    else bpCampRest(s,q,r,c,members,courier,dt,h,false);
    continue;
   }
   if(q.spoken&&r.id===q.advisor){
    bpAdvisorTick(s,q,r,cap,members,p,dt,h,courier);
    continue;
   }
   const cmd=q.commands[r.id];
   if(q.phase==='battle'&&q.defense?.phase==='breach'&&q.defense.assault?.[r.id]){
    for(const n of members)if(n.id!==courier)bpBreachTroop(s,p,q.defense,n,dt,h);
    if(cmd&&!cmd.resolvedAt)cmd.resolvedAt=s.time;
    continue;
   }
   if(q.phase==='battle'&&cmd){detected+=bpCombatTick(s,q,r,cmd,members,p,dt,h,courier).contacts;continue;}
   const move=q.column&&['mustered','preparing','battle'].includes(q.phase)?bpColumnTick(s,q,r,members,courier,dt,h):bpFormationTick(s,q,r,c,members,formation?.map.get(r.id),formation?.feet,courier,dt,h,p);
   total+=move.total+(courier?1:0);ready+=move.ready;maxGap=Math.max(maxGap,move.gap);
   if(q.spoken&&q.phase==='assembling'&&q.musterStage==='formation')r.fieldReady=bpFieldReady(s,q,r,move,h,bpGate(c,q),courier);
  }
  if(valid&&q.spoken)bpMusterProgress(s,q,p,c,h);
  q.ready=ready;q.musterTotal=total;q.lastGap=maxGap;
  if(q.preparedLine&&q.phase==='preparing'&&total>0&&ready>=bpMusterQuorum(total))
   q.preparedLine.ready=true;
  if(q.rowRun&&q.rowRun.members.every(id=>!bpStanding(q.units[id])||q.commands[id]?.resolvedAt)){
   const complete=q.rowRun;
   if(!(q.completedRows??=[]).includes(complete.key))q.completedRows.push(complete.key);
   q.rowRun=null;h.noteWorld?.(s,'war_plan.row_completed',{camp:q.camp,king:q.king,row:complete.row});
  }
  if(q.spoken&&valid&&q.phase==='battle'&&!q.radio&&!q.rowRun&&q.waves?.length){
   const i=q.waves[0],res=battlePlanAction(s,p,{action:'warPlanAdvance',row:i,wave:true},h,true);
   if(res.ok||!bpRowOrders(q,i).some(o=>bpStanding(q.units[o.id])))q.waves.shift();
  }
  if(q.phase==='disbanding'&&!Object.keys(q.units).length&&(!q.defense||q.defense.released)){
   delete b.plans[role];continue;
  }
  const companies=Object.values(q.units).filter(r=>bpFieldCompany(q,r));
  const hasField=q.spoken&&q.musterStage==='formation'&&companies.some(r=>r.fieldReady);
  const formed=hasField&&(companies.every(r=>r.fieldReady)||s.time-(q.formingAt??s.time)>5.5);
  if(q.phase==='assembling'&&total>0&&(q.spoken?formed:ready===total)&&Object.values(q.units).filter(bpStanding).every(r=>r.delivered===q.revision)){
   if(q.spoken)for(const r of companies)r.pendingJoin=!r.fieldReady;
   q.phase='mustered';q.ready=ready;q.lastGap=0;delete q.musterBlock;
   if(q.musterTerrain)q.musterTerrain.keep=true;
   if(q.musterSelection?.length){bpQueue(s,q,'select','Battle row '+q.musterSelection.map(i=>i+1).join(', '),h,null,q.musterSelection);delete q.musterSelection;}
   h.noteWorld?.(s,'war_plan.mustered',{camp:q.camp,king:q.king,regiments:Object.keys(q.units).length});
  }
  if(q.phase==='falling'&&atRest){q.phase='resting';if(q.spoken){q.musterStage=null;q.bellReady=false;delete q.bellCalled;for(const r of Object.values(q.units)){r.gathered=false;r.recalled=false;delete r.briefAt;}}}
  if(q.movingRows&&ready===total)q.movingRows=false;
  if(q.phase==='battle'&&q.seen&&!q.siegeVictory&&!detected&&s.time-(q.lastContact??s.time)>3.6&&!q.radio&&!q.rowRun&&
    (!q.defense||!!q.defense.outcome)&&q.rows.every(r=>(q.completedRows??[]).includes(bpRowKey(r.orders))||!r.orders.some(o=>bpStanding(q.units[o.id]))||q.defense?.outcome==='defenders-broken')){
   delete q.column;q.phase='falling';q.march=0;q.commands={};
   for(const id of Object.keys(q.siegeStarted??{}))if(bpOwn(s.warSiege,id))
    h.orderSiege?.(s,p,id,{maneuver:'hold',heading:q.heading});
   for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
  }
 }
 bpPaperSweep(s,b);
}


// Pre-plan duties borrow only regiments which are already on camp ground.
// The table still requires an explicit advisor and world gate to finalize.
function bpWatchBeforePlan(s,h){
 if(!s.warCamps||s.time<(s.nextWarCouncilScan??0))return;
 s.nextWarCouncilScan=s.time+1.05;
 for(const c of Object.values(s.warCamps)){
  const p=s.players?.[c.owner],old=bpFind(s,p);
  if(!bpHero(s,p)||!bpCampReady(c)||!c.command?.id||c.councilDismissed||old&&!old.provisional||!bpAuthorized(s,p,c,h))continue;
  const seen=[...bpArmy(s,p,h).values()].filter(r=>!r.busy||s.battlePlans?.claimed?.[r.id]===old?.id)
   .filter(r=>bpDistance(bpActor(s,r.captain),c)<=c.radius+2&&r.members.some(id=>bpDistance(bpActor(s,id),c)<=c.radius+1));
  if(!seen.length)continue;
  const b=bpState(s),q=old??{id:'battle-plan:'+(++b.serial),camp:c.id,king:p.id,role:p.role,phase:'draft',units:{},commands:{},rows:[],slots:[],selected:0,revision:0,spoken:true,provisional:true};
  for(const r of seen)if(!q.units[r.id]&&!b.claimed[r.id]){
   const unit={id:r.id,captain:r.captain,lieutenant:r.lieutenant,flag:r.flag,kind:r.kind,members:r.members,label:r.name};
   if(bpAttach(s,q,unit))q.units[r.id]=unit;
  }
  if(Object.keys(q.units).length)b.plans[p.role]=q;
 }
}
const bpCampHash=(id,seed=0)=>{let h=(seed|0)+221;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const bpV=(gate,n)=>(n.x-gate.x)*gate.dx+(n.y-gate.y)*gate.dy;
export const WAR_CAMP_REASONS=Object.freeze({
 message:'I carry a message.', trade:'I’m here to trade.', supplies:'I brought supplies.',
 audience:'I seek an audience.', shelter:'I need shelter.'
});
const bpCampRules=c=>c.entryRules??{message:true,trade:false,supplies:true,audience:false,shelter:false};
const bpCampPeople=(s,q)=>Object.values(q.units).filter(bpStanding).flatMap(r=>bpMembers(s,r).filter(n=>n.id!==bpCaptain(s,r)?.id).map(n=>({n,r})));
const bpLiveGates=(s,c)=>Object.values(c.gates??{}).filter(g=>g.built&&bpIsPoint(g)&&s.walls?.[g.id]?.gate&&s.walls[g.id].hp!==0);
const bpDuty=(q)=>q.campDuty??={posts:{},cases:{},next:0,generation:-1};
function bpPace(s,n,t,dt,h,pace=2.8,tol=.59,run=false){
 if(!bpLive(n)||n.role||!bpIsPoint(t))return false;
 const room=Object.hasOwn(t,'inside'),correct=()=>!room||(t.inside??null)===(n.inside??null)&&(!Number.isFinite(t.houseHeight)||!h.sameRoom||h.sameRoom(s,n,t));
 bpPersonalDefense(s,n,dt,h);
 if(bpDistance(n,t)<=tol&&correct())return true;
 n.bed=false;h.walk?.(s,n,t,dt,pace,false,false,bpMovementAim(n),run?'run':null);
 return bpDistance(n,t)<=tol&&correct();
}
function bpMusterProgress(s,q,p,c,h){
 const all=Object.values(q.units).filter(bpStanding);
 if(!all.length)return;
 if(['draft','resting'].includes(q.phase)){
  if(q.provisional||all.some(r=>r.dispatch||r.delivered!==q.revision||!bpWatchRole(q,r)&&!r.gathered)||!c.bell?.built||!bpGate(c,q)){
   q.bellReady=false;return;
  }
   const guard=bpActor(s,q.bellGuard);
  if(!bpLive(guard)||guard.inside||bpDistance(guard,c.bell)>1.03){q.bellReady=false;return;}
  q.bellReady=true;
  if(!q.bellCalled&&bpLive(p)&&!p.inside&&bpDistance(guard,p)<=5.5&&(!h.bellVisible||h.bellVisible(s,guard,p))){
   bpFace(h,guard,{x:p.x-guard.x,y:p.y-guard.y});
   h.speakNpc?.(s,guard,'Muster bell ready, sir!','talk');q.bellCalled=true;
  }
  return;
 }
 if(q.phase!=='assembling')return;
 const gate=bpGate(c,q);if(!gate)return;
 const rows=all.filter(r=>bpFieldCompany(q,r));
 if(q.musterStage==='departing'&&rows.length&&(rows.every(r=>r.holding)||rows.some(r=>r.holding)&&s.time-(q.musterProgress?.at??s.time)>5.5))q.musterStage='waiting';
 if(q.musterStage==='waiting'&&bpV(gate.gate,p)>.65&&bpDistance(p,gate.outer)<=18&&!p.inside){q.musterStage='formation';q.formingAt=s.time;if(q.musterTerrain?.active)q.musterTerrain.stage='formation';}
}
function bpAdvisorDepartTick(s,q,c,dt,h){
 const active=bpAdvisorActor(s,q),exit=h.councilPost?.(s,c,'exit');
 for(const [id,rid] of Object.entries(q.advisorDepartures??{})){
  const n=bpActor(s,id);
  if(n===active){delete q.advisorDepartures[id];continue;}
  if(bpLive(n)&&n.inside===c.command?.id&&exit){bpPace(s,n,exit,dt,h,3,.5);continue;}
  delete q.advisorDepartures[id];
  const r=q.units[rid];if(r?.advisorOnly&&rid!==q.advisor&&!r.dispatch)bpRelease(s,q,r,h);
 }
}
function bpBriefGather(s,q,r,c,cap,members,courier,dt,h){
 if(r.delivered!==q.revision||q.phase==='resting'&&!r.recalled||r.briefAt!=null&&s.time<r.briefAt)return false;
 if(r.briefAt!=null){
  h.speakNpc?.(s,cap,'Battle plan received! Regiment, prepare to muster!','shout');
  delete r.briefAt;
 }
 if(r.follow)return false;
 const g=bpGate(c,q),d=g?.dir??{x:1,y:0},rs=Object.values(q.units).filter(bpStanding);
 const k=rs.indexOf(r),n=Math.max(1,rs.length),angle=k*2*Math.PI/n+.4;
 const center=bpFindClear(s,h,bpOffset(c,{x:Math.cos(angle),y:Math.sin(angle)},Math.min(c.radius*.58,4.5)),d,cap);
 if(cap.role&&bpDistance(cap,c)>c.radius+2){r.gathered=false;return false;}
 const advising=r.id===bpCurrentAdvisor(q)&&!cap.role&&!!c.command?.id;
 const muster=bpMusterCompany(q,r),pace=muster?bpMusterPace:bpPace;
 const capReady=advising?cap===bpAdvisorActor(s,q)&&cap.inside===c.command.id:!q.advisorDepartures?.[cap.id]&&(cap.role||pace(s,cap,center,dt,h,3.25,.61));
 const troops=members.filter(a=>![cap.id,q.bellGuard,q.policyGuard].includes(a.id));
 const form=bpGroupWalk(s,r,troops,capReady&&!advising?cap:center,d,{formation:'box',spread:'close'},dt,h,3.35,courier,false,null,muster);
 r.gathered=capReady&&form.ready===form.total&&!courier;
 return true;
}
function bpDepartTick(s,q,r,c,members,feet,courier,dt,h,g){
 if(!q.musterStage)return {ready:0,total:members.length,gap:0};
 h.openMusterGate?.(s,c,g.gate);
 const waiting=q.musterStage!=='formation';
 if(q.musterTerrain?.active&&h.musterStep)return bpAdaptiveMarch(s,q,r,members,courier,dt,h,g,waiting);
 const move=bpMusterRankWalk(s,q,r,members,feet,courier,dt,h,g);
 if(!waiting)return move;
 bpHoldRanks(s,q,r,move,courier);
 return move;
}
function bpHoldRanks(s,q,r,{ready,total,outside=ready},courier){
 r.holdingCount=ready;r.gateCount=outside;
 r.holding=!!total&&!courier&&(total===ready||ready>=bpMusterQuorum(total)&&s.time-(q.musterProgress?.at??s.time)>3.5);
}
// The flat parade layout remains preferred. If the real walkers cannot
// reach it, reserve individual posts on the connected dry ground beyond
// the chosen gate. Collision, slope and navigation still govern movement.
const BP_GROUND_STEP=.84;
function bpGroundLinks(s,h,g,jobs){
 const dry=(p)=>h.clear(s,p.x,p.y);
 const throat=[.76,1.02,.55].flatMap(front=>[0,-.25,.25,-.43,.43].map(side=>bpOffset(g.gate,g.dir,front,side)))
  .find(p=>dry(p)&&[-.92,-.54].some(back=>h.musterStep(s,bpOffset(g.gate,g.dir,back,0),p)));
 if(!throat)return null;
 const seed={...throat,i:0,j:0,parent:-1},key=(i,j)=>i+','+j,seen=new Set([key(0,0)]),closed=new Set(),front=[seed];
 const depth=Math.min(82,Math.max(29,...jobs.map(({target})=>Math.ceil(((target.x-throat.x)*g.dir.x+(target.y-throat.y)*g.dir.y)/BP_GROUND_STEP)+4)));
 const width=Math.min(54,Math.max(16,...jobs.map(({target})=>Math.ceil(Math.abs((target.x-throat.x)*g.dir.y-(target.y-throat.y)*g.dir.x)/BP_GROUND_STEP)+4)));
 const budget=Math.min(2800,Math.max(280,jobs.length*14,Math.min(1200,depth*width)));
 for(let k=0;k<front.length&&front.length<budget;k++){
  const a=front[k];
  for(const [di,dj] of [[1,0],[0,1],[0,-1],[-1,0]]){
   const i=a.i+di,j=a.j+dj,id=key(i,j);
   if(i<0||i>depth||Math.abs(j)>width||seen.has(id)||closed.has(id))continue;
   const p=bpOffset(throat,g.dir,i*BP_GROUND_STEP,j*BP_GROUND_STEP);
   if(!dry(p)){closed.add(id);continue;}
   if(!h.musterStep(s,a,p))continue;
   seen.add(id);front.push({...p,i,j,parent:k});
  }
 }
 return {throat,links:front,points:front.filter(p=>p.i>=1)};
}
function bpGroundJobs(s,q){
 return [...battleMusterLayout(s,q).feet].flatMap(([id,target])=>bpLive(bpActor(s,id))?[{id,target}]:[]);
}
function bpBatterSlots(jobs,ground,g){
 const pool=ground.points.slice(),out={},paths={};
 if(!pool.length)return {sites:out,paths};
 for(const j of jobs){
  let i=-1,best=Infinity;
  for(const [n,v] of pool.entries()){
   const lateral=(v.x-j.target.x)*-g.dir.y+(v.y-j.target.y)*g.dir.x,d=bpDistance(j.target,v)+Math.abs(lateral)*.29;
   if(d<best){best=d;i=n;}
  }
  if(i<0)break;
  const [t]=pool.splice(i,1);
  out[j.id]=bpPoint(t);
  const route=[];
  for(let u=t;u&&u.parent>=0;u=ground.links[u.parent])route.push(bpPoint(u));
  paths[j.id]=route.reverse();
 }
 return {sites:out,paths};
}
function bpCurrentMusterStep(s,q,k){
 const tick=q.musterProgress??={stage:null,ready:-1,at:s.time};
 if(tick.stage!==q.musterStage||tick.ready!==k){
  tick.stage=q.musterStage;tick.ready=k;tick.at=s.time;
 }
 return s.time-tick.at;
}
function bpReviewMusterGround(s,q,c,h){
 if(!h.musterStep)return;
 const g=bpGate(c,q);
 if(!g){q.musterBlock='The selected gate is no longer usable. Say Return to camp and choose another gate.';return;}
 h.openMusterGate?.(s,c,g.gate);
 if(q.musterStage==='waiting'){
  // After a detour while filing out, dress the ranks wherever the real
  // ground lets a soldier reach their intended place from the fallback.
  const data=q.musterTerrain;
  if(data?.active&&(data.dressAt??0)<=s.time){
   data.dressAt=s.time+1.2;
   const precise=data.precise??={};
   for(const {id,target} of bpGroundJobs(s,q)){
    const n=bpActor(s,id);
    if(precise[id]||n.inside||bpV(g.gate,n)<.65||s.time-(n.warLastHostileHit??-Infinity)<1.3)continue;
    if(h.clear(s,target.x,target.y)&&h.musterStep(s,n,target))precise[id]=bpPoint(target);
   }
  }
  return;
 }
 const standing=Object.values(q.units).filter(r=>bpFieldCompany(q,r));
 const size=standing.reduce((n,r)=>n+bpMembers(s,r).length,0),ready=q.musterStage==='departing'?standing.reduce((n,r)=>n+(r.holdingCount??0)*2+(r.gateCount??0),0):q.ready??0;
 const stuck=bpCurrentMusterStep(s,q,ready)>4.25;
 const data=q.musterTerrain;
 const invalid=!h.clear(s,g.outer.x,g.outer.y)||!h.musterStep(s,g.inner,g.outer);
 if(!stuck&&!invalid&&!data?.active)return;
 if(data?.active&&data.stage===q.musterStage&&data.map===s.mapRevision&&data.size===size&&(!stuck||s.time-data.at<5.5))return;
 if(data&&s.time-data.at<1.35&&data.stage===q.musterStage)return;
 const jobs=bpGroundJobs(s,q);
 const ground=bpGroundLinks(s,h,g,jobs);
 if(!ground||!ground.points.length){
  q.musterTerrain={active:true,stage:q.musterStage,map:s.mapRevision,size,at:s.time};
  q.musterBlock='The '+q.gate+' gate has no walkable exit. Clear the way or say Return to camp and choose another gate.';
  return;
 }
 const {sites,paths}=bpBatterSlots(jobs,ground,g);
 const hasSpace=Object.keys(sites).length===jobs.length&&jobs.length>0;
 q.musterTerrain={active:true,stage:q.musterStage,map:s.mapRevision,size,at:s.time,anchor:bpPoint(q.anchor??g.outer),out:ground.throat,sites,paths};
 q.musterBlock=hasSpace?'The regiments are finding footing beyond the '+q.gate+' gate.':'There is not enough walkable ground beyond the '+q.gate+' gate. Clear the area or return to camp.';
 for(const r of standing)delete r.musterWalk;
 if(!data?.active)h.noteWorld?.(s,'war_plan.muster_adjusted',{camp:c.id,gate:q.gate,stage:q.musterStage,places:Object.keys(sites).length});
}
function bpAdaptiveMarch(s,q,r,members,courier,dt,h,g,waiting){
 const data=q.musterTerrain;
 let total=0,ready=0,gap=0,outside=0;
 for(const n of members){
  if(n.id===courier)continue;
  total++;
  const precise=data?.precise?.[n.id],target=precise??data?.sites?.[n.id];
  if(!target||!data.out){gap=Infinity;continue;}
  const crossed=!n.inside&&bpV(g.gate,n)>=.53;
  if(!crossed){
   bpMusterPace(s,n,data.out,dt,h,3.43,.15);
   gap=Math.max(gap,bpDistance(n,target));continue;
  }
  outside++;
  if(precise?bpMusterPace(s,n,target,dt,h,3.47,.33):bpMusterWalkRoute(s,q,r,n,target,data,dt,h))ready++;
  gap=Math.max(gap,bpDistance(n,target));
  if(!h.musterAttackBusy?.(s,n))bpFace(h,n,q.heading??g.dir);
 }
 if(waiting)bpHoldRanks(s,q,r,{ready,total,outside},courier);
 return {total,ready,gap};
}
function bpMusterWalkRoute(s,q,r,n,target,data,dt,h){
 if(bpDistance(n,target)<=.53){bpMusterContact(s,n,null,dt,h);return true;}
 const trail=data.paths?.[n.id];
 if(!trail?.length)return bpMusterPace(s,n,target,dt,h,3.47,.55);
 const mem=r.musterWalk??={};
 let step=mem[n.id];
 if(!step||step.version!==data.at){
  step=mem[n.id]={i:0,version:data.at};
  // A soldier already near a valid later waypoint need not walk back to
  // the gate; test actual slope and cover before skipping any section.
  for(let i=trail.length-1;i>0;i--){
   if(bpDistance(n,trail[i])>3.2||!h.musterStep(s,n,trail[i]))continue;
   step.i=i;break;
  }
 }
 while(step.i<trail.length-1&&bpDistance(n,trail[step.i])<.31)step.i++;
 if(step.i<trail.length-1&&bpDistance(n,trail[step.i+1])<1.87&&h.musterStep(s,n,trail[step.i+1]))step.i++;
 const at=trail[step.i];
 bpMusterPace(s,n,at,dt,h,3.47,step.i===trail.length-1?.49:.25);
 return bpDistance(n,target)<=.53;
}
const bpMusterQuorum=n=>n===2?1:Math.max(1,Math.floor(n*.5)+1);
function bpFieldReady(s,q,r,move,h,g,courier){
 if(!g||courier||!move.total||r.delivered!==q.revision)return false;
 if(move.ready===move.total){delete r.fieldDelegate;return true;}
 if(move.ready<bpMusterQuorum(move.total)||s.time-(q.formingAt??s.time)<3.25)return false;
 const captain=bpCaptain(s,r),field=bpMembers(s,r).filter(n=>!n.inside&&bpV(g.gate,n)>.50);
 if(!field.length)return false;
 if(!bpLive(captain)||!field.includes(captain)){
  const center=q.musterTerrain?.sites??{};
  const delegate=field.sort((a,b)=>bpDistance(a,center[a.id])-bpDistance(b,center[b.id])||a.id.localeCompare(b.id))[0];
  r.fieldDelegate=delegate.id;
 }
 return true;
}
function bpReturnCorridor(s,q,c,h){
 const last=q.returnGate;
 if(last&&last.map===s.mapRevision&&s.time-last.at<6)return last;
 let next=null;
 const gates=bpLiveGates(s,c).sort((a,b)=>Number(b.id===c.gates?.[q.gate]?.id)-Number(a.id===c.gates?.[q.gate]?.id));
 for(const gate of gates){
  h.openMusterGate?.(s,c,gate);
  const dir=bpDir(gate.dx,gate.dy),inside=bpOffset(gate,dir,-1.38),outside=bpOffset(gate,dir,1.25);
  if(!h.musterStep||h.musterStep(s,outside,inside)){next={id:gate.id,inside,outside,dir,gate:bpPoint(gate)};break;}
  for(const side of [-.30,.30,-.46,.46]){
   const approach=bpOffset(gate,dir,.82,side);
   if(h.musterStep(s,approach,inside)){next={id:gate.id,inside,outside:approach,dir,gate:bpPoint(gate)};break;}
  }
  if(next)break;
 }
 if(!next)return null;
 q.returnGate={...next,map:s.mapRevision,at:s.time};
 if(next.id!==c.gates?.[q.gate]?.id&&last?.id!==next.id)h.noteWorld?.(s,'war_plan.return_detour',{camp:c.id,gate:next.id});
 return q.returnGate;
}
function bpRallyPlaces(s,q,r,c,members,gate,h,prior){
 if(prior?.gate===gate.id&&prior?.map===s.mapRevision)return prior;
 const companies=Object.values(q.units).filter(bpStanding),i=companies.indexOf(r),angle=i*2*Math.PI/Math.max(1,companies.length)+.37;
 const radial=bpDir(Math.cos(angle),Math.sin(angle)),ahead=gate.dir;
 const near=bpOffset(c,radial,Math.min(4.6,(c.radius??8)*.51));
 const leader=bpFindClear(s,h,near,ahead,bpCaptain(s,r));
 const offsets=battleFormationSlots(members.length,'box','close'),slots={};
 for(const [n,m] of members.entries()){
  const off=offsets[n],wanted=bpOffset(leader,ahead,off.front,off.right),at=bpFindClear(s,h,wanted,ahead,m);
  slots[m.id]=bpDistance(at,c)<(c.radius??8)-.70?at:leader;
 }
 return {gate:gate.id,map:s.mapRevision,slots,rear:prior?.rear??[],at:prior?.at??s.time,ready:prior?.ready??[],travel:prior?.travel??{}};
}
function bpSmallDetour(s,n,target,h){
 if(!h.musterStep)return [];
 const step=.73,queue=[{x:n.x,y:n.y,i:0,j:0,from:-1}],seen=new Set(['0,0']);
 let goal=0,best=bpDistance(n,target),first=best;
 for(let i=0;i<queue.length&&i<128;i++){
  const a=queue[i],remaining=bpDistance(a,target);
  if(remaining<best-.075){best=remaining;goal=i;}
  if(remaining<2.2&&h.musterStep(s,a,target)){goal=i;break;}
  for(const [di,dj] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const u=a.i+di,v=a.j+dj,key=u+','+v;
   if(seen.has(key)||Math.hypot(u,v)>6.3)continue;
   const b={x:n.x+u*step,y:n.y+v*step,i:u,j:v,from:i};
   if(!h.clear(s,b.x,b.y)||!h.musterStep(s,a,b))continue;
   seen.add(key);queue.push(b);
  }
 }
 const route=[];
 if(best<first-.28||goal)for(let p=queue[goal];p?.from>=0;p=queue[p.from])route.push(bpPoint(p));
 return route.reverse();
}
const bpMusterDetourBudget=new WeakMap();
function bpReturnMove(s,n,target,memo,dt,h,run,tol=run?.29:.76){
 const m=memo[n.id]??={start:bpPoint(n),at:s.time,dest:bpPoint(target),map:s.mapRevision,trail:[]};
 if(m.map!==s.mapRevision||bpDistance(m.dest,target)>.50){
  m.map=s.mapRevision;m.dest=bpPoint(target);m.trail=[];m.start=bpPoint(n);m.at=s.time-.5;
 }
 if(bpDistance(n,m.start)>.43&&!m.trail.length){m.start=bpPoint(n);m.at=s.time;}
 if(!m.trail.length&&s.time-m.at>1.20&&h.musterStep){
  const prior=bpMusterDetourBudget.get(s);
  if(prior==null||prior<s.time-.14){
   bpMusterDetourBudget.set(s,s.time);m.trail=bpSmallDetour(s,n,target,h);m.at=s.time;
  }
 }
 while(m.trail.length&&bpDistance(n,m.trail[0])<.28)m.trail.shift();
 if(m.trail.length){
  if(!h.musterStep(s,n,m.trail[0])){m.trail=[];m.at=s.time-.65;}
  else{bpPace(s,n,m.trail[0],dt,h,run?4.48:3.6,.20,run);return false;}
 }
 return bpPace(s,n,target,dt,h,run?4.48:3.55,tol,run);
}
function bpCampRegroupWalk(s,n,c,gate,target,dt,h,rally){
 const out=bpDistance(n,c)>(c.radius??8)-.52;
 const m=rally.travel??={};
 if(out&&!n.inside){
  const crossed=(n.x-gate.gate.x)*gate.dir.x+(n.y-gate.gate.y)*gate.dir.y<-.55;
  const near=bpDistance(n,gate.outside)<.66||m[n.id]?.through===gate.id||crossed&&bpDistance(n,gate.inside)<1.8;
  bpReturnMove(s,n,near?gate.inside:gate.outside,m,dt,h,true);
  if(near&&m[n.id])m[n.id].through=gate.id;
  return false;
 }
 return bpReturnMove(s,n,{...target,inside:null},m,dt,h,false);
}
function bpReturnRegiment(s,q,r,c,members,courier,dt,h){
 const gate=bpReturnCorridor(s,q,c,h);
 if(!gate){q.musterBlock='All camp gates are blocked. Clear an entrance so the regiments can return.';return false;}
 const plan=r.returnRally=bpRallyPlaces(s,q,r,c,members,gate,h,r.returnRally);
 const core=members.filter(n=>n.id!==courier),present=[];
 for(const n of core)if(bpCampRegroupWalk(s,n,c,gate,plan.slots[n.id]??c,dt,h,plan))present.push(n.id);
 if(present.length>plan.ready.length)plan.at=s.time;
 plan.ready=present;
 const full=present.length===core.length&&!courier;
 if(full||present.length>=bpMusterQuorum(core.length)&&s.time-plan.at>3.3){
  plan.rear=members.filter(n=>!present.includes(n.id)).map(n=>n.id);
  return true;
 }
 return false;
}
function bpTidyReturns(s,q,r,c,members,courier,dt,h){
 const rally=r.returnRally;if(!rally?.rear.length)return;
 const gate=bpReturnCorridor(s,q,c,h);if(!gate)return;
 const rear=new Set(rally.rear);
 for(const n of members)if(rear.has(n.id)&&n.id!==courier&&bpCampRegroupWalk(s,n,c,gate,rally.slots[n.id]??c,dt,h,rally))rear.delete(n.id);
 rally.rear=[...rear].filter(id=>members.some(n=>n.id===id));
}
function bpEscortFoot(s,p,d,n,h,front,side,officer){
 const choices=officer?[[front,side],[front,-side],[-.45,side*.83],[-.45,-side*.83],[.35,side],[.35,-side]]:
  [[front,side],[front,side*1.63],[front-.55,side],[front+.48,side],[front-.82,side*.54],[front-.40,-side]];
 for(const [f,horiz] of choices){
  const a=bpOffset(p,d,f,horiz);
  if((!h.clear||h.clear(s,a.x,a.y,n))&&(!h.musterStep||h.musterStep(s,p,a)))return a;
 }
 return null;
}
function bpEscortCanServe(n){
 return bpLive(n)&&!n.role&&!n.battleRetreat&&!n.civicFlight&&!n.familyEscape&&!n.fleeing;
}
export function bpAdvisorTick(s,q,r,cap,members,p,dt,h,courier){
 if(!bpLive(p)){delete r.escortClaims;return;}
 const deputy=bpActor(s,r.lieutenant),officer=cap.role&&bpLive(deputy)?deputy:cap;
 const soldiers=members.filter(n=>n.id!==officer?.id&&n.id!==courier);
 const direction=bpDir(p.marchX??0,p.marchY??0,q.heading??{x:1,y:0});
 const previous=r.escortClaims??[],known=new Set(previous.map(a=>a.foe)),threats=new Map();
 const protectedActors=q.protectOfficer&&bpLive(officer)&&officer.inside===p.inside?[p,officer]:[p];
 // Both protected characters can raise an interception, but a hostile still
 // gets at most one soldier regardless of how many people detect them.
 for(const eye of protectedActors){
  const radius=h.escortRadius?.(s,eye)??7.8;
  for(const o of radius>0?(h.nearCombat?.(s,eye.x,eye.y,radius)??Object.values(s.foes??{})):[]){
   if(!bpLive(o)||o===p||o===officer||q.otherInterceptions?.has(o.id)||bpDistance(eye,o)>radius)continue;
   if(!(h.isEnemyOf?h.isEnemyOf(s,eye,o):bpOwn(s.foes,o.id)===o)||h.sameRoom&&!h.sameRoom(s,eye,o))continue;
   if(known.has(o.id)||(h.escortPerceives?.(s,eye,o,radius)??true))threats.set(o.id,o);
  }
 }
 const all=[...new Map([officer,...soldiers].filter(Boolean).map(n=>[n.id,n])).values()];
 const byId=new Map(all.map(n=>[n.id,n])),sent=new Map(),claimed=new Set(),withdrawing=new Set();
 // Release a vacancy immediately if the interceptor is down, fleeing or
 // dead. Other assignments stay stable; they don't reshuffle every tick.
 for(const a of previous){
  const foe=threats.get(a.foe),n=byId.get(a.soldier);
  if(!foe||!bpLive(n)||claimed.has(n.id)||q.holdOutside&&n!==officer)continue;
  if(!n.role&&(n===officer?!bpEscortCanServe(n):h.escortWithdraw?.(s,n,foe,dt)||!bpEscortCanServe(n))){
   withdrawing.add(n.id);continue;
  }
  if(!n.role){sent.set(foe.id,n);claimed.add(n.id);}
 }
 const available=()=>q.holdOutside?[]:soldiers.filter(n=>bpEscortCanServe(n)&&!withdrawing.has(n.id)&&!claimed.has(n.id));
 const choose=(allowed,foe)=>allowed.sort((a,b)=>bpDistance(a,foe)-bpDistance(b,foe)||a.id.localeCompare(b.id))[0];
 const send=(id,n)=>{
  sent.set(id,n);claimed.add(n.id);
  if(!previous.some(a=>a.foe===id&&a.soldier===n.id))
   h.noteWorld?.(s,'war_plan.escort_intercept',{camp:q.camp,king:q.king,interceptor:n.id,threat:id,advisor:n===officer});
 };
 // A recovered soldier relieves the advisor so they can return to the
 // leader's side. The advisor is only the last available reserve.
 for(const [id,n] of sent)if(n===officer){
  const relief=choose(available(),threats.get(id));
  if(relief){claimed.delete(n.id);send(id,relief);}
 }
 for(const [id,foe] of [...threats].sort(([,a],[,b])=>bpDistance(p,a)-bpDistance(p,b)||a.id.localeCompare(b.id))){
  if(sent.has(id))continue;
  const next=choose(available(),foe)??(bpLive(officer)&&!officer.role&&!claimed.has(officer.id)&&!withdrawing.has(officer.id)?officer:null);
  if(next)send(id,next);
 }
 r.escortClaims=[...sent].map(([foe,n])=>({foe,soldier:n.id}));
 for(const [id,n] of sent){
  const foe=threats.get(id),reach=h.escortReach?.(s,n)??1.05;
  const reaction=bpPersonalDefense(s,n,dt,h);
  if(!reaction&&!h.musterAttackBusy?.(s,n))(h.musterStrike??h.strike)?.(s,n,foe,dt);
  if(bpDistance(n,foe)>reach||q.protectOfficer&&n.inside!==foe.inside){
   // Charged units alone get a chase destination. No command is ever
   // issued on the far side of the leader's current hearing boundary.
   n.bed=false;h.walk?.(s,n,foe,dt,5.6,false,false,bpMovementAim(n),'run');
  }
 }
 if(bpLive(officer)&&!officer.role&&!claimed.has(officer.id)){
  if(p.inside){
   const c=!q.followIndoors&&bpCamp(s,p,h),post=q.followIndoors?h.indoorEscort?.(s,p,officer,0)??p:c&&h.councilPost?.(s,c,'advisor');
   if(post&&p.inside===post.inside)bpPace(s,officer,post,dt,h,3.15,.43);
  }else{
   const at=bpEscortFoot(s,p,direction,officer,h,-.12,1.12,true);
   if(at||q.followIndoors)bpPace(s,officer,at??p,dt,h,4.95,.34,q.followIndoors&&bpDistance(officer,p)>3.1);bpFace(h,officer,direction);
  }
 }
 for(const [i,n] of soldiers.entries()){
  if(claimed.has(n.id)||withdrawing.has(n.id))continue;
  if(n.battleRetreat&&h.escortWithdraw?.(s,n,null,dt)){bpPersonalDefense(s,n,dt,h);continue;}
  if(p.inside){
   if(q.holdOutside){
    const at=h.outsideEscort?.(s,p,i);
    if(at)bpPace(s,n,at,dt,h,3.85,.45);else bpPersonalDefense(s,n,dt,h);
   }else if(q.followIndoors)bpPace(s,n,h.indoorEscort?.(s,p,n,i+1)??p,dt,h,3.25,.47);
   else bpPersonalDefense(s,n,dt,h);
   continue;
  }
  const side=(i%2?1:-1)*.59,at=bpEscortFoot(s,p,direction,n,h,-2.35-Math.floor(i/2)*.91,side,false);
  if(at||q.followIndoors)bpPace(s,n,at??p,dt,h,4.9,.48,q.followIndoors&&bpDistance(n,p)>5.5);bpFace(h,n,direction);
 }
 if(threats.size&&!r.warned&&soldiers.filter(bpEscortCanServe).length<=Math.max(1,Math.floor((r.advisorStart??members.length)*.28))){
  r.warned=true;h.speakNpc?.(s,officer,'Sir, my escort is nearly gone. We should fall back to the campsite.','talk');
 }
}
function bpResetCampWatch(s,q){
 for(const id of Object.keys(q.campDuty?.cases??{})){
  const n=bpActor(s,id);if(n?.campDetention?.plan===q.id)delete n.campDetention;
 }
 delete q.campDuty;delete q.policyGuard;
}
function bpPostRoster(s,q,c,st,companies,gates){
 const posts={},old=st.posts;
 function keep(n,o){
  const last=old[n.id];
  posts[n.id]=last?.type===o.type&&last?.gate===o.gate&&last?.i===o.i&&last?.pair===o.pair?{...last,...o}:o;
 }
 // Work outward from the selected muster gate. Short regiments staff as
 // many gates as they can before doubling a post; relieved units never
 // come from a field company or from the other watch assignment.
 const guard=companies.find(r=>bpWatchRole(q,r)==='guard');
 if(guard&&gates.length){
  const ranks=bpMembers(s,guard).filter(n=>n.id!==q.policyGuard).sort((a,b)=>a.id.localeCompare(b.id));
  for(const [i,n] of ranks.entries())keep(n,{type:'gate',i:Math.floor(i/gates.length),gate:gates[i%gates.length].id});
 }
 const patrol=companies.find(r=>bpWatchRole(q,r)==='patrol');
 if(patrol&&gates.length){
  const cap=bpCaptain(s,patrol),ranks=bpMembers(s,patrol).sort((a,b)=>Number(b===cap)-Number(a===cap)||a.id.localeCompare(b.id));
  const squads=Math.min(gates.length,Math.max(1,Math.floor(ranks.length/2)));
  for(const [i,n] of ranks.entries()){
   const pair=i%squads,count=Math.ceil((ranks.length-pair)/squads);
   const gate=gates[Math.floor(pair*gates.length/squads)];
   keep(n,{type:'patrol',i:Math.floor(i/squads),count,pair,gate:gate.id});
  }
 }
 const pool=bpCampPeople(s,q).filter(({n,r})=>!bpWatchRole(q,r)&&n.id!==q.bellGuard&&n.id!==r.dispatch?.courier&&bpDistance(n,c)<c.radius+8);
 const fires=(c.fires??[]).filter(f=>bpIsPoint(f)),tents=(c.projects??[]).filter(t=>t.kind==='warTent'&&t.progress==='built'&&bpLive(s.buildings?.[t.building]));
 for(const [i,{n}] of pool.entries()){
  const fire=fires.length?fires[i%fires.length]:null;
  const shelters=fire?tents.filter(t=>fire.group!=null?t.group===fire.group:bpDistance(t,fire)<5).sort((a,b)=>bpDistance(a,fire)-bpDistance(b,fire)):[];
  keep(n,{type:'rest',i,fire:fire?.id??null,tent:shelters.length?shelters[i%shelters.length].building:null});
 }
 st.posts=posts;
 const staffed=new Set(Object.values(posts).filter(o=>o.type==='gate').map(o=>o.gate));
 for(const [id,v] of Object.entries(st.cases))if(!staffed.has(v.gate)){
  const n=bpActor(s,id);if(n?.campDetention?.plan===q.id)delete n.campDetention;
  delete st.cases[id];
 }
}
function bpFriendlyCamp(s,q,p,n,h){
 return n===p||n.warPlan?.id===q.id||h.campFriendly?.(s,p,n)===true;
}
function bpGateGuard(s,state,g){
 return Object.entries(state.posts).filter(([id,o])=>o.type==='gate'&&o.gate===g.id).map(([id])=>bpActor(s,id))
  .filter(n=>bpLive(n)&&bpDistance(n,g)<3.25);
}
function bpVisitorReply(s,q,c,v,n,code,h,spoken=true){
 if(!Object.hasOwn(WAR_CAMP_REASONS,code)||v.phase!=='challenged')return bpFail('A guard must ask your business first.');
 const g=bpLiveGates(s,c).find(g=>g.id===v.gate),guards=g&&bpGateGuard(s,bpDuty(q),g);
 if(!g||!guards?.length||bpDistance(n,g)>3.8)return bpFail('Stand beside the guards to answer.');
 if(!n.role&&spoken)h.speakNpc?.(s,n,WAR_CAMP_REASONS[code],'talk');
 const allow=bpCampRules(c)[code]===true;
 v.phase=allow?'allowed':'denied';v.at=s.time;v.until=s.time+(allow?11:5);
 h.speakNpc?.(s,guards[0],allow?'Very well. You may pass.':'No entry. Step back from the gate.','talk');
 if(allow){delete v.shutAt;h.openMusterGate?.(s,c,g);}
 else v.shutAt=s.time+Math.max(.21,(h.halfBeat??.15)*2.8);
 return bpAnswer(allow?'The guards wave you through.':'The guards refuse entry.');
}
const bpCampThreatRadius=c=>c.radius+12;
const bpCampThreatActive=(s,c,n)=>bpLive(n)&&!n.downed&&!n.rescue&&!n.offline&&!n.ghost&&!n.bed&&!n.inside&&bpDistance(c,n)<=bpCampThreatRadius(c);
function bpAlarmTarget(s,id){return bpActor(s,id)??s.foes?.[id]??s.elementalGolems?.[id];}
function bpCampAlarm(s,q,c,st,scout,foe,gate,h){
 if(st.alert?.raised){
  const a=st.alert;
  (a.seen??={})[foe.id]=s.time;
  const reports=a.gateCalls??={[a.gate]:a.at};
  if(!Object.hasOwn(reports,gate.id)){
   reports[gate.id]=s.time;
   h.speakNpc?.(s,scout,'To arms! Hostiles outside the camp!','shout',0,true);
  }
  return;
 }
 st.alert={id:scout.id+':'+s.time,foe:foe.id,gate:gate.id,raised:true,at:s.time,seen:{[foe.id]:s.time},speaker:scout.id};
 delete st.rally;
 h.speakNpc?.(s,scout,'To arms! Hostiles outside the camp!','shout',0,true);
 h.noteWorld?.(s,'war.camp_alarm',{camp:c.id,foe:foe.id,reporter:scout.id,gate:gate.id});
}
function bpWatchContacts(s,q,c,p,st,gates,h,companies){
 if(!gates.length||(st.contactsAt??0)>s.time)return;
 st.contactsAt=s.time+(st.alert?.raised ? .30 : .49);
 const ready=Object.entries(st.posts).map(([id,post])=>({n:bpActor(s,id),post})).filter(({n,post})=>
  bpLive(n)&&!n.downed&&!n.inside&&(post.type==='patrol'&&(post.outside||bpDistance(n,c)>c.radius-.1)||
   post.type==='gate'&&gates.some(g=>g.id===post.gate&&bpDistance(n,g)<3.4)));
 const alarm=st.alert;
 // The designated captains can relay contact while their watch reaches its posts.
 const leaders=companies.map(r=>bpCaptain(s,r)).filter(n=>bpLive(n)&&!n.role&&!n.inside&&bpDistance(n,c)<c.radius+6);
 const witnesses=(ready.length&&!alarm?ready:[...ready,...leaders.map(n=>({n,post:{}}))]);
 if(alarm?.raised){
  // Contact can also be maintained by the men actually engaging outside.
  const front=companies.flatMap(r=>bpMembers(s,r)).filter(n=>!n.inside&&bpDistance(n,c)>c.radius-1).map(n=>({n}));
  const pivot=bpAlarmTarget(s,alarm.foe)??c;
  front.sort((a,b)=>bpDistance(a.n,pivot)-bpDistance(b.n,pivot));
  for(const {n} of front.slice(0,5))if(!witnesses.some(a=>a.n===n))witnesses.push({n,post:{}});
 }
 for(const {n} of witnesses){
  const pool=bpEnemyAt(s,n,h,12).filter(o=>bpCampThreatActive(s,c,o)&&!bpFriendlyCamp(s,q,p,o,h)).slice(0,6);
  for(const enemy of pool){
   const gate=gates.slice().sort((a,b)=>bpDistance(a,enemy)-bpDistance(b,enemy))[0];
   bpCampAlarm(s,q,c,st,n,enemy,gate,h);
  }
 }
 if(!st.alert?.raised)return;
 const a=st.alert;
 for(const [id,last] of Object.entries(a.seen??{}))if(s.time-last>2.8||!bpCampThreatActive(s,c,bpAlarmTarget(s,id)))delete a.seen[id];
 const seen=Object.keys(a.seen??{});
 if(seen.length){
  if(!seen.includes(a.foe))a.foe=seen.sort((x,y)=>bpDistance(c,bpAlarmTarget(s,x))-bpDistance(c,bpAlarmTarget(s,y)))[0];
  return;
 }
 const officer=leaders.sort((x,y)=>bpDistance(x,p)-bpDistance(y,p))[0]??bpActor(s,a.speaker);
 if(bpLive(officer))h.speakNpc?.(s,officer,'All clear! Back to your posts.','shout',0,true);
 st.rally={id:a.id,gate:a.gate,at:s.time};delete st.alert;
 h.noteWorld?.(s,'war.camp_all_clear',{camp:c.id});
}
function bpCampDutyScan(s,q,p,c,h){
 if(q.phase==='disbanding')return;
 const posted=bpWatchCompanies(q),resting=['draft','resting'].includes(q.phase);
 const stamp=posted.map(r=>bpWatchRole(q,r)+':'+r.id+'@'+q.revision).join('|');
 if(q.campDuty?.stamp!==stamp){bpResetCampWatch(s,q);bpDuty(q).stamp=stamp;}
 const st=bpDuty(q);if(st.next>s.time)return;st.next=s.time+.22;
 if(resting&&(!bpLive(bpActor(s,q.bellGuard))||bpWatchRole(q,q.units[bpActor(s,q.bellGuard)?.warPlan?.regiment]))){
  const field=bpCampPeople(s,q).filter(v=>!bpWatchRole(q,v.r)&&v.n.id!==v.r.dispatch?.courier);
  const advisor=field.find(v=>v.r.id===q.advisor&&bpMembers(s,v.r).length>2);
  q.bellGuard=(advisor??field.at(-1))?.n.id??null;q.bellReady=false;
 }
 const garrison=posted.find(r=>bpWatchRole(q,r)==='guard');
 q.policyGuard=garrison?bpCaptain(s,garrison)?.id??null:null;
 const gates=bpLiveGates(s,c).sort((a,b)=>Number(b.id===q.gateId)-Number(a.id===q.gateId));
 const roster=posted.flatMap(r=>bpMembers(s,r)).map(n=>n.id).join('|');
 const key=[roster,gates.map(g=>g.id).join('|'),resting,q.bellGuard].join('/');
 if(st.roster!==key){st.roster=key;bpPostRoster(s,q,c,st,posted,gates);}
 if(posted.length)bpWatchContacts(s,q,c,p,st,gates,h,posted);
 for(const [id,v] of Object.entries(st.cases)){
  const n=bpActor(s,id);
  if(!bpLive(n)||v.until<=s.time||bpDistance(n,c)>c.radius+8){
   if(n?.campDetention?.plan===q.id)delete n.campDetention;
   delete st.cases[id];
  }
 }
 for(const g of bpLiveGates(s,c)){
  const guards=bpGateGuard(s,st,g);
  if(!guards.length)continue;
  const near=h.campTravellers?.(s,g,5)??[...Object.values(s.players??{}),...Object.values(s.people??{})].filter(n=>bpDistance(n,g)<=5);
  const existing=Object.entries(st.cases).find(([,v])=>v.gate===g.id&&v.phase!=='cleared');
  if(existing){
   const [id,v]=existing,n=bpActor(s,id);
   if(!n)continue;
   if(['challenged','denied'].includes(v.phase)&&bpV(g,n)<-.64){
    v.phase='breach';v.at=s.time;v.until=s.time+30;
    h.speakNpc?.(s,guards[0],'Intruder! Surround them. Hold your blades!','shout');
   }
   if(v.phase==='challenged'&&!n.role&&s.time>=v.at+.50){
    const options=Object.keys(WAR_CAMP_REASONS);
    bpVisitorReply(s,q,c,v,n,options[bpCampHash(n.id)%options.length],h);
   }
   if(v.shutAt<=s.time&&h.closeCampGate?.(s,c,g)!==false)delete v.shutAt;
   if(v.phase==='allowed'&&bpV(g,n)<-1.7){v.phase='cleared';v.until=s.time+45;}
   continue;
  }
  const outside=near.filter(n=>bpLive(n)&&!n.inside&&bpV(g,n)>=-.30&&bpDistance(g,n)<3.4);
  if(outside.some(n=>bpFriendlyCamp(s,q,p,n,h)))h.openMusterGate?.(s,c,g);
  const n=outside.find(n=>!bpFriendlyCamp(s,q,p,n,h)&&!guards.some(w=>h.isEnemyOf?.(s,w,n))&&!st.cases[n.id]&&(n.role||!n.creature&&!n.animal&&!n.child));
  if(n&&Object.keys(st.cases).length<20){
   st.cases[n.id]={gate:g.id,phase:'challenged',at:s.time,until:s.time+16,shutAt:s.time+.36};
   h.speakNpc?.(s,guards[0],'Halt! State your business!','talk');
  }
 }
}
function bpCampResponse(s,q,r,c,cap,members,dt,h){
 const st=bpDuty(q),alert=st.alert?.raised&&st.alert,rally=st.rally;
 const watch=alert||rally;if(!watch)return false;
 if(!bpLive(cap)||r.goingHome||bpDistance(cap,c)>c.radius+20)return false;
 const g=bpLiveGates(s,c).find(g=>g.id===watch.gate)??bpLiveGates(s,c)[0];
 if(!g)return false;
 const d=bpDir(g.dx,g.dy),companies=bpWatchCompanies(q),i=companies.indexOf(r);
 if(i<0)return false;
 // Hold one sentry at each other gate while the captain answers the alarm.
 const sentries=bpWatchRole(q,r)==='guard'?members.filter(n=>st.posts[n.id]?.type==='gate'&&st.posts[n.id].i===0&&st.posts[n.id].gate!==g.id):[];
 const active=members.filter(n=>!sentries.includes(n));
 for(const n of sentries){
  if(bpCampLocalFight(s,n,dt,h))continue;
  bpGuardPost(s,q,c,n,st.posts[n.id],dt,h,false);
 }
 const fromGate=alert?-2.25-Math.floor(i/3)*2.15:-3.15-Math.floor(i/3)*2.20;
 const at=bpFindClear(s,h,bpOffset(g,d,fromGate,((i%3)-1)*3.15),d,cap);
 const targetOrigin={...at,inside:null};
 const troops=active.filter(n=>n!==cap),moveTargets=battleFormationSlots(troops.length,'box','close');
 if(alert&&r.warnAlert!==alert.id){
  r.warnAlert=alert.id;r.defendAt=s.time;
  h.speakNpc?.(s,cap,'Regiment, form on me! Cover the gate!','shout',0,true);
 }
 if(alert&&r.engageAlert===alert.id){
  const contacts=Object.keys(alert.seen??{}).map(id=>bpAlarmTarget(s,id)).filter(n=>bpCampThreatActive(s,c,n));
  if(!contacts.length)return true;
  const exits=bpLiveGates(s,c),groups=new Map();
  for(const e of contacts)groups.set(e.id,exits.reduce((best,g)=>bpDistance(g,e)<bpDistance(best,e)?g:best,g));
  for(const n of active)if(!n.role){
   const enemy=contacts.reduce((best,e)=>!best||bpDistance(n,e)<bpDistance(n,best)?e:best,null);
   const exit=groups.get(enemy.id),bearing=bpDir(exit.dx,exit.dy);
   const lane={...bpOffset(exit,bearing,bpV(exit,n)<0?1.6:2.8),inside:null};
   if(n.inside||bpV(exit,enemy)>1&&bpV(exit,n)<.62&&(!h.musterStep||!h.musterStep(s,n,enemy))){
    h.openMusterGate?.(s,c,exit);bpPace(s,n,lane,dt,h,4.1,.42,true);
   }else h.fight?.(s,n,enemy,dt);
  }
  return true;
 }
 if(rally&&r.campRallied===rally.id)return false;
 h.openMusterGate?.(s,c,g);
 let chief=cap.role||bpPace(s,cap,targetOrigin,dt,h,3.9,.82,true),ready=0;
 for(const [j,n] of troops.entries()){
  const slot=moveTargets[j],a=bpFindClear(s,h,bpOffset(at,d,slot.front-.75,slot.right),d,n);
  // Return through the actual gate rather than walking into the wall.
  if(!n.inside&&bpV(g,n)>.40&&(!h.musterStep||!h.musterStep(s,n,a)))
   bpPace(s,n,{...bpOffset(g,d,-1),inside:null},dt,h,3.9,.52,true);
  else if(bpPace(s,n,{...a,inside:null},dt,h,3.9,.87,true))ready++;
  bpFace(h,n,d);
 }
 const passed=(chief&&(!troops.length||ready>=bpMusterQuorum(troops.length)));
 if(alert&&(passed||s.time-(r.defendAt??s.time)>4.2)){
  r.engageAlert=alert.id;
  h.speakNpc?.(s,cap,'Forward! Drive them off!','shout',0,true);
 }else if(rally&&(passed||s.time-rally.at>9)){
  r.campRallied=rally.id;
  if(companies.every(o=>o.goingHome||o.campRallied===rally.id||bpDistance(bpCaptain(s,o),c)>c.radius+20))delete st.rally;
 }
 return true;
}
function bpGuardPost(s,q,c,n,o,dt,h,challenged){
 const g=bpLiveGates(s,c).find(g=>g.id===o.gate);if(!g)return;
 const d=bpDir(g.dx,g.dy),side=o.i%2?-1:1,depth=Math.floor(o.i/2);
 const t=bpOffset(g,d,1.2+depth*.57,side*((challenged?.36:1.02)+depth*.43));
 if(bpV(g,n)<.38&&!challenged)h.openMusterGate?.(s,c,g);
 bpPace(s,n,{...bpFindClear(s,h,t,d,n),inside:null},dt,h,2.7,.43);bpFace(h,n,d);
}
const bpLocalContacts=new WeakMap();
function bpCampLocalFight(s,n,dt,h){
 if(!bpLive(n)||n.role)return false;
 if(bpPersonalDefense(s,n,dt,h))return true;
 const range=2.2,old=bpLocalContacts.get(n);
 let target=old?.foe;
 if(!old||old.until<=s.time||target&&(!bpLive(target)||bpDistance(n,target)>range||n.inside!==target.inside)){
  target=bpEnemyAt(s,n,h,range)[0]??null;bpLocalContacts.set(n,{foe:target,until:s.time+.22});
 }
 if(!target)return false;
 bpFace(h,n,bpDir(target.x-n.x,target.y-n.y));h.strike?.(s,n,target,dt);
 return true;
}
function bpIndoorCampTick(s,q,r,c,members,cap,courier,dt,h,watch=null){
 const assigned=watch&&r.delivered===q.revision&&!r.dispatch;
 if(assigned&&bpCampResponse(s,q,r,c,cap,members,dt,h))return;
 const st=bpDuty(q),advising=cap===bpAdvisorActor(s,q)&&!cap.role,leaving=!!q.advisorDepartures?.[cap.id],bell=bpActor(s,q.bellGuard),minding=bpLive(bell)&&bell.warPlan?.regiment===r.id&&bell.id!==courier;
 if(minding&&bpIsPoint(c.bell)&&!bpCampLocalFight(s,bell,dt,h))bpPace(s,bell,h.councilPost?.(s,c,'bell')??{x:c.bell.x+.47,y:c.bell.y+.16,inside:null},dt,h,2.7,.49);
 if(advising&&!bpCampLocalFight(s,cap,dt,h)){const post=h.councilPost?.(s,c,'advisor');if(post)bpPace(s,cap,post,dt,h,3.3,.43);}
 const staff=members.find(n=>n.id===q.policyGuard&&n.id!==courier);
 if(staff&&c.command?.id&&!bpCampLocalFight(s,staff,dt,h)){const at=h.councilPost?.(s,c,'guard');if(at)bpPace(s,staff,at,dt,h,2.65,.44);}
 const ordered=members.filter(n=>n.id!==courier&&n.id!==bell?.id&&n!==staff&&(!(advising||leaving)||n.id!==cap.id));
 const intruder=assigned&&watch==='guard'&&Object.entries(st.cases).find(([,v])=>['breach','engage','arrest'].includes(v.phase));
 if(intruder){
  const [id,v]=intruder,target=bpActor(s,id);
  if(bpLive(target)){
   const group=ordered.map(n=>n.id);
   for(const n of ordered){
    if(v.phase==='engage'){h.fight?.(s,n,target,dt);continue;}
    const idx=group.indexOf(n.id);
    if(idx<0)continue;
    const d=bpDir(Math.cos(idx*2*Math.PI/group.length),Math.sin(idx*2*Math.PI/group.length)),t=bpOffset(target,d,1.5+Math.floor(idx/10)*.66);
    if(v.phase==='arrest'&&bpDistance(n,target)<1.8&&inCampArrest(s,q,c,target,h)){
     v.phase='detained';v.until=target.campDetention.until;
     h.speakNpc?.(s,n,'You’re under arrest. Stay where you are.','talk');return;
    }
    bpPace(s,n,bpFindClear(s,h,t,d,n),dt,h,3.5,.53);bpFace(h,n,{x:-d.x,y:-d.y});bpBlocking(s,n,h,dt);
   }
   return;
  }
 }

 const challenged=new Set(Object.values(st.cases).filter(v=>v.phase==='challenged').map(v=>v.gate));
 const pending=Object.values(st.cases).some(v=>['challenged','denied','allowed'].includes(v.phase));
 if(assigned&&r.briefAt!=null&&s.time>=r.briefAt){
  h.speakNpc?.(s,cap,watch==='guard'?'Gate Guard, take your posts!':'Patrol, split up and make your rounds!','shout',0,true);delete r.briefAt;
 }
 const muster=bpMusterCompany(q,r);
 const standing=watch||muster?[]:members.filter(n=>n.id!==courier&&bpCampLocalFight(s,n,dt,h));
 const present=members.filter(n=>!standing.includes(n));
 if(!watch&&!pending&&!r.gathered&&!standing.includes(cap)&&bpBriefGather(s,q,r,c,cap,present,courier,dt,h))return;
 if(r.delivered===q.revision&&!r.dispatch&&pending){
  const useful=ordered.some(n=>st.posts[n.id]?.type==='gate');
  if(!watch&&!useful&&!r.gathered&&!standing.includes(cap)&&bpBriefGather(s,q,r,c,cap,present,courier,dt,h))return;
 }
 const gates=bpLiveGates(s,c);
 for(const [i,n] of ordered.entries()){
  if(standing.includes(n)||watch&&bpCampLocalFight(s,n,dt,h))continue;
  const o=st.posts[n.id]??{type:'rest',i,fire:null};
  if(assigned&&o.type==='gate'){
   bpGuardPost(s,q,c,n,o,dt,h,challenged.has(o.gate));continue;
  }
  if(assigned&&o.type==='patrol'){
   const g=gates.find(g=>g.id===o.gate);
   if(!g)continue;

   if(o.outside&&bpDistance(n,c)<c.radius-.8)o.outside=false;
   const lateral=(o.i-(o.count-1)/2)*.58;
   if(bpV(g,n)<.52&&!o.outside){
    h.openMusterGate?.(s,c,g);
    if(!bpPace(s,n,{...bpOffset(g,bpDir(g.dx,g.dy),2.0,lateral),inside:null},dt,h,2.7,.53))continue;
   }
   o.outside=true;

   const walk=(st.patrolSteps??={})[o.pair]??={step:0};
   const a=Math.atan2(g.y-c.y,g.x-c.x)+(walk.step%18)*Math.PI/9;
   const d=bpDir(Math.cos(a),Math.sin(a)),t=bpOffset(c,d,c.radius+2.6,lateral);
   const arrived=bpPace(s,n,bpFindClear(s,h,t,d,n),dt,h,2.85,.66);
   o.atStep=arrived?walk.step:-1;
   if(arrived&&Object.entries(st.posts).filter(([id,k])=>k.type==='patrol'&&k.pair===o.pair&&bpLive(bpActor(s,id))).every(([,k])=>k.atStep===walk.step))walk.step++;
   continue;
  }
  const fire=(c.fires??[]).find(v=>v.id===o.fire),slot=Math.floor(s.time/12),local=o.i+(bpCampHash(n.id,slot)%3)*.38;
  const tent=s.buildings?.[o.tent],away=fire&&tent?bpDir(tent.x-fire.x,tent.y-fire.y):null;
  const d=away??bpDir(Math.cos(local*1.62),Math.sin(local*1.62));
  const back=bpOffset(c,d,c.radius*.61),focus=fire??back;
  const t=bpOffset(focus,d,tent?Math.max(.9,bpDistance(fire,tent)-1.28):fire?1.6+.34*(o.i%3):.45,(o.i%3-1)*.53);
  if(bpPace(s,n,bpFindClear(s,h,t,d,n),dt,h,2.15,.76)){
   if(fire)bpFace(h,n,{x:fire.x-n.x,y:fire.y-n.y});
   if(fire&&(o.next??0)<=s.time){
    o.next=s.time+12+(bpCampHash(n.id,slot)%14);
    const other=ordered.find(a=>a!==n&&bpDistance(a,fire)<3.4);
    const lines=['I hope there’s a warm bed waiting back home.','I promised I’d bring something back for my family.','Anybody else miss a quiet morning?','[coughs]','[hiccups]',''];
    const line=lines[bpCampHash(n.id,slot)%lines.length];
    if(line)h.speakNpc?.(s,n,line,'talk');
    if(other&&line&&!line.startsWith('['))st.reply={who:other.id,at:s.time+(h.halfBeat??.15)*3,line:'Aye. One more night by the fire.'};
   }
  }
 }
 if(st.reply?.at<=s.time){const n=bpActor(s,st.reply.who);if(bpLive(n))h.speakNpc?.(s,n,st.reply.line,'talk');delete st.reply;}
}
function inCampArrest(s,q,c,n,h){
 if(!bpLive(n)||bpDistance(c,n)>c.radius+2)return false;
 n.campDetention={plan:q.id,camp:c.id,until:s.time+20};h.detain?.(s,n);return true;
}
export function battleCampDetained(s,n){
 return !!n?.campDetention&&n.campDetention.until>s.time&&Object.values(s.battlePlans?.plans??{}).some(q=>q.id===n.campDetention.plan);
}
function bpResolveCampVisitor(s,q,p,c,type,h){
 const st=q.campDuty,near=Object.entries(st?.cases??{}).map(([id,v])=>({n:bpActor(s,id),v}))
  .filter(({n,v})=>bpLive(n)&&bpDistance(n,p)<=11&&['breach','engage','arrest','detained'].includes(v.phase)).sort((a,b)=>bpDistance(a.n,p)-bpDistance(b.n,p))[0];
 if(!near||!bpCampReady(c)||bpDistance(p,c)>c.radius+3)return bpFail('Stand near the surrounded visitor at camp.');
 const {n,v}=near;
 if(type==='standDown'){
  v.phase='cleared';v.until=s.time+40;delete n.campDetention;
  const g=bpLiveGates(s,c).find(g=>g.id===v.gate);if(g)h.openMusterGate?.(s,c,g);
 }else{v.phase=type==='arrest'?'arrest':'engage';v.until=s.time+30;}
 const speaker=bpActor(s,st.posts&&Object.keys(st.posts).find(id=>bpDistance(bpActor(s,id),n)<5));
 if(bpLive(speaker))h.speakNpc?.(s,speaker,type==='standDown'?'Stand down. Make a path.':type==='arrest'?'Take them alive.':'Regiment, engage!','shout');
 return bpAnswer(type==='standDown'?'The guards stand aside.':type==='arrest'?'The guards move in to arrest.':'The guards engage the intruder.');
}
export function battleCampAssault(s,victim,attacker,h={}){
 const q=s.battlePlans?.plans?.[victim?.warPlan?.role??victim?.role];
 if(!q?.spoken||q.phase==='disbanding')return;
 const posted=bpWatchCompanies(q);if(!posted.length)return;
 const c=s.warCamps?.[q.role];if(!c||bpDistance(victim,c)>c.radius+7||!bpCampThreatActive(s,c,attacker))return;
 const st=bpDuty(q),v=st.cases[attacker.id];
 // A challenged guest who actually strikes still follows the visitor
 // procedure. A hostile field unit triggers the military alert instead.
 if(v&&['challenged','denied','breach','arrest','detained'].includes(v.phase)&&bpDistance(attacker,c)<c.radius+3){
  v.phase='engage';v.until=s.time+30;delete attacker.campDetention;return;
 }
 const leader=s.players?.[q.role];
 if(!h.isEnemyOf?.(s,victim,attacker)||bpFriendlyCamp(s,q,leader,attacker,h))return;
 const g=bpLiveGates(s,c).sort((a,b)=>bpDistance(a,attacker)-bpDistance(b,attacker))[0];
 if(!g)return;
 const witnesses=posted.flatMap(r=>bpMembers(s,r)).filter(n=>!n.inside&&bpDistance(n,victim)<=9);
 const watcher=witnesses.sort((a,b)=>bpDistance(a,attacker)-bpDistance(b,attacker))[0];
 if(watcher)bpCampAlarm(s,q,c,st,watcher,attacker,g,h);
}
export function battleCampEnemies(s,a,b){
 const q=s.battlePlans?.plans?.[a?.warPlan?.role],v=q?.campDuty?.cases?.[b?.id];
 return !!v&&bpWatchRole(q,q.units[a.warPlan.regiment])==='guard'&&v.phase==='engage'&&v.until>s.time;
}
export function battleCampPolicy(s,p,act,h){
 const q=bpFind(s,p),c=bpCamp(s,p,h);
 if(!q?.spoken||q.king!==p.id||q.camp!==c?.id||!bpAuthorized(s,p,c,h))return bpFail('Talk to the policy guard beside the command tent entrance.');
 const guard=bpActor(s,q.policyGuard);
 if(!bpLive(guard)||bpDistance(p,guard)>2.2||h.sameRoom&&!h.sameRoom(s,p,guard))return bpFail('Speak with the guard beside the command tent entrance.');
 if(!Object.hasOwn(WAR_CAMP_REASONS,act.reason)||typeof act.enabled!=='boolean')return bpFail('Choose a valid visitor reason.');
 (c.entryRules??={...bpCampRules(c)})[act.reason]=act.enabled;
 h.speakNpc?.(s,p,(act.enabled?'Allow visitors who say: ':'Refuse visitors who say: ')+WAR_CAMP_REASONS[act.reason],'talk');
 h.speakNpc?.(s,guard,act.enabled?'Understood. The gate watch will let those visitors in.':'Understood. We’ll turn those visitors away.','talk',(h.halfBeat??.15)*1.4);
 return bpAnswer('Gate policy updated.');
}
export function battleCampVisitorSpeech(s,p,text,voice,h){
 if(!bpHero(s,p)||!['talk','shout'].includes(voice))return null;
 const reason=Object.keys(WAR_CAMP_REASONS).find(k=>bpClean(WAR_CAMP_REASONS[k])===bpClean(text));
 if(!reason)return null;
 for(const q of Object.values(s.battlePlans?.plans??{})){
  const v=q.campDuty?.cases?.[p.id],c=s.warCamps?.[q.role];
  if(v?.phase==='challenged'&&c)return bpVisitorReply(s,q,c,v,p,reason,h,false);
 }
 return null;
}
export function battleCampWatchView(s,p){
 const own=bpFind(s,p),war=s.warCamps?.[p.role];
 const local=own?.spoken&&own.king===p.id&&war?.id===own.camp;
 const challenged=Object.values(s.battlePlans?.plans??{}).find(q=>q.campDuty?.cases?.[p.id]?.phase==='challenged');
 const v=challenged?.campDuty.cases[p.id],c=v&&s.warCamps?.[challenged.role],g=c&&bpLiveGates(s,c).find(x=>x.id===v.gate);
 return {reasons:WAR_CAMP_REASONS,advisor:local?bpAdvisorActor(s,own)?.id??null:null,nearAdvisor:local&&bpAdvisorAccess(s,p,own,war,{}),
  policyGuard:local?own.policyGuard??null:null,policy:local?bpCampRules(war):null,
  coverage:local?{captains:bpWatchNames(own),guarded:new Set(Object.values(own.campDuty?.posts??{}).filter(o=>o.type==='gate').map(o=>o.gate)).size,patrols:new Set(Object.values(own.campDuty?.posts??{}).filter(o=>o.type==='patrol').map(o=>o.pair)).size}:null,
  encounter:g&&bpDistance(g,p)<4?{gate:g.id,at:v.at}:null};
}
