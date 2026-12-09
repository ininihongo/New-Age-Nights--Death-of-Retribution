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
const bpKinds=['melee','ranged','magic','siege'];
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
  map.set(r.id,{id:r.id,kind,name,flag:r.flag,captain:cap.id,lieutenant:r.lieutenant??r.captain,members:members.map(n=>n.id),busy:!!r.busy,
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
 return q?{phase:q.phase,gate:q.gate,selected:bpRowIndex(q),front:q.slots?.[0]??0,revision:q.revision,ready:q.ready??0,pending:!!q.radio,executing:q.rowRun?.row??null,completed:(q.completedRows??[]).length,siegeStarted:q.firstAdvanceAt!=null,defense:q.defense?{phase:q.defense.phase,name:q.defense.target.name}:null,rows:q.rows.length,delivered:Object.values(q.units).filter(v=>v.delivered===q.revision).length}:null;
}
export function battlePlanStatus(s,p){
 const q=bpFind(s,p);return q&&q.king===p?.id?{camp:q.camp,...bpPlanHead(q)}:null;
}
export function battlePlanView(s,p,h={}){
 if(!bpHero(s,p))return null;
 const c=bpAt(s,p,h,'table');if(!bpCampReady(c)||!bpAuthorized(s,p,c,h))return null;
 const q=bpFind(s,p);
 if(s.warCommandContexts===1&&!bpCanEditNow(q))return null;
 const army=bpArmy(s,p,h);
 const camp=h.campView?.(s,p)??{id:c.id,gates:c.gates};
 const plan=q?.camp===c.id&&q.king===p.id?{...bpPlanHead(q),rows:q.rows.map(r=>({orders:r.orders.map(o=>({...o}))}))}:null;
 const available=[...army.values()].filter(r=>!r.busy||s.battlePlans?.claimed?.[r.id]===q?.id);
 return {camp,plan,maxRows:bpCaps.rows,maxCommanders:bpCaps.commanders,readOnly:false,captains:available.map(r=>({...r})),equipment:[...bpSiege(s,p,c,h).values()]};
}
function bpStoredRows(q){
 return q.rows.map(r=>({orders:r.orders.map(o=>{
  const unit=q.units[o.id],label=unit?.label??o.id;
  return {...o,name:label,kind:unit?.kind??'siege'};
 })}));
}
function bpCreatePaper(s,q,broken=false){
 const b=bpState(s),id='battle-paper:'+(++b.serial);
 b.papers[id]={id,title:broken?'Break War Party':'Battle plan',camp:q.camp,broken,revision:q.revision,gate:q.gate,at:s.time,rows:bpStoredRows(q)};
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
 return paper?{camp:{id:paper.camp},readOnly:true,paper:paper.id,broken:paper.broken,title:paper.title,plan:{broken:paper.broken,phase:paper.broken?'broken':'read-only',rows:paper.rows.map(r=>({orders:r.orders.map(o=>({...o}))})),gate:paper.gate,revision:paper.revision},captains:[],equipment:[]}:null;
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
 const b=bpState(s);
 const q=valid??{id:'battle-plan:'+(++b.serial),camp:c.id,king:p.id,role:p.role,phase:'draft',units:{},commands:{},march:0};
 for(const color of rows)for(const o of color.orders){
  const r=army.get(o.id);
  if(r&&r.members.some(id=>{const m=bpActor(s,id)?.warPlan;return m&&m.id!==q.id;}))return bpFail('A unit is already serving another war party.');
 }
 for(const [id,r] of Object.entries(q.units))if(!newIds.has(id)&&!r.goingHome)bpRelease(s,q,r,h);
 b.plans[p.role]=q;
 Object.assign(q,{gate:a.gate,rows,revision:(q.revision??0)+1,slots:rows.map((_,i)=>i),selected:0});
 for(const row of rows)for(const o of row.orders){
  const r=army.get(o.id);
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
  bpAttach(s,q,q.units[r.id]);
 }
 bpSend(q,s);
 h.noteWorld?.(s,'war_plan.saved',{camp:c.id,king:p.id,revision:q.revision,count:rows.length});
 return bpAnswer('Battle plan confirmed. Runners are collecting the new orders.',battlePlanView(s,p,h));
}
function bpGate(c,q){
 const g=c.gates?.[q.gate],out=bpGates[q.gate];
 if(!bpIsPoint(g)||!out||g.built===false)return null;
 const dir=bpDir(g.dx,g.dy,out);
 return {gate:g,dir,inner:bpOffset(g,dir,-2.4),outer:bpOffset(g,dir,2.2)};
}
function bpCommandReady(s,p,q){
 const nearby=Object.values(q.units).some(r=>!r.goingHome&&bpDistance(p,bpCaptain(s,r))<=30);
 return nearby||bpDistance(p,q.anchor)<=30;
}
function bpQueue(s,q,type,label,h,row=null){
 if(q.radio)return bpFail('Wait for the captains and troops to finish repeating the last order.');
 q.radio={type,label,at:s.time,captains:false,row};
 return bpAnswer(type==='engage'?'Orders are being called down the battle row.':'The captains are relaying the order.');
}
function bpRowOrders(q,i){return q.rows[i]?.orders??[];}
function bpStanding(r){return r&&!r.goingHome;}
const bpRowKey=orders=>orders.map(o=>o.id).slice().sort().join('|');
export function battlePlanAction(s,p,a,h={}){
 if(!bpHero(s,p)||!a||typeof a.action!=='string')return bpFail('Only a living player can use the battle plan.');
 if(a.action==='warPlanRead'){
  const at=bpAt(s,p,h,'table');
  if(s.warCommandContexts===1&&bpCampReady(at)&&bpAuthorized(s,p,at,h)&&!bpCanEditNow(bpFind(s,p)))
   return bpFail('Shout Return to camp and wait for the war party to return before opening the battle plan.');
  const v=battlePlanView(s,p,h);return v?bpAnswer('Battle plan opened.',v):bpFail('Use the command table inside the siege camp.');
 }
 if(a.action==='warPlanPaper'){
  const v=battlePlanPaper(s,p,a.id);return v?bpAnswer('You unfold the orders.',v):bpFail('That battle plan is not in your pack.');
 }
 if(a.action==='warPlanSave'){
  const camp=bpAt(s,p,h,'table');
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
  if(!Object.values(q.units).some(bpStanding))return bpFail('There are no regiments available to muster.');
  Object.assign(q,{phase:'assembling',heading:gate.dir,anchor:gate.outer,march:0,ready:0,commands:{},radio:null,seen:false,capAsked:false});
  q.slots=q.rows.map((_,i)=>i);q.selected=0;
  q.anchor=bpChooseMusterAnchor(s,q,gate,h);
  q.completedRows=[];q.siegeStarted={};q.firstAdvanceAt=null;q.rowRun=null;q.defenseSearchAt=0;
  if(q.defense?.released)delete q.defense;
  delete q.siegeVictory;
  for(const r of Object.values(q.units)){r.atGate=false;r.crossed=false;r.gathered=false;r.pendingJoin=false;}
  h.musterBell?.(s,p,c);
  return bpAnswer('The bell calls each regiment to assemble, then take position beyond the chosen gate.');
 }
 if(a.action==='warPlanBreak'){
  if(a.confirm!==true&&a.confirm!==1||bpAt(s,p,h,'table')?.id!==q.camp)return bpFail('Confirm Break War Party at the command table.');
  const expected=a.planRevision??(!a.room&&!a.key?a.revision:undefined);
  if(expected!=null&&expected!==q.revision)return bpFail('The battle plan was changed. Open it again before breaking the party.');
  if(!['draft','resting'].includes(q.phase))return bpFail('Bring the war party back to camp before breaking it.');
  q.phase='disbanding';q.march=0;q.revision++;bpSend(q,s,true);
  return bpAnswer('Runners are collecting the Break War Party orders.');
 }
 if(a.action==='warPlanHome'||a.action==='warPlanFormUp'){
  const r=bpOwn(q.units,a.id),primary=r&&bpCaptain(s,r),deputy=r&&bpActor(s,r.lieutenant);
  const cap=[primary,deputy].filter(bpLive).sort((a,b)=>bpDistance(p,a)-bpDistance(p,b))[0];
  if(!r||!bpLive(cap)||bpDistance(p,cap)>3||h.sameRoom&&!h.sameRoom(s,p,cap))return bpFail('Speak to the captain to give this order.');
  if(a.action==='warPlanHome'){
   r.dispatch=null;r.goingHome=true;r.follow=false;r.homeTogether=false;delete q.commands[r.id];
   return bpAnswer('The captain will muster the regiment and march back to its assigned settlement.');
  }
  if(!['draft','resting'].includes(q.phase)||r.goingHome)return bpFail('This regiment already has active field orders.');
  r.follow=true;return bpAnswer('The captain and regiment will form up behind you.');
 }
 if(!['mustered','preparing','battle'].includes(q.phase)||!bpCommandReady(s,p,q))return bpFail('Stand with your mustered army to give field orders.');
 if(a.action==='warPlanSelect'){
  if(a.delta!==1&&a.delta!==-1)return bpFail('Choose the previous or next battle row.');
  q.selected=(q.selected+a.delta+q.slots.length)%q.slots.length;
  return bpAnswer('Battle row '+(bpRowIndex(q)+1)+' selected.');
 }
 if(q.phase!=='preparing'&&q.phase!=='battle')return bpFail('Shout “Prepare for battle” before deploying a row.');
 if(a.action==='warPlanSwap'){
  if(q.radio||q.movingRows)return bpFail('Wait for the last command to finish.');
  if(q.selected===0)return bpAnswer('The selected row is already at the front.');
  const ids=[...bpRowOrders(q,q.slots[0]),...bpRowOrders(q,bpRowIndex(q))].map(o=>o.id);
  if(ids.some(id=>q.commands[id]))return bpFail('Only rows that are still in muster formation can swap places.');
  [q.slots[0],q.slots[q.selected]]=[q.slots[q.selected],q.slots[0]];
  q.selected=0;q.movingRows=true;return bpAnswer('The selected row and the front row are exchanging positions.');
 }
 if(a.action==='warPlanAdvance'){
  if(q.movingRows)return bpFail('Wait for the rows to finish exchanging positions.');
  if(q.radio)return bpFail('Wait for the captains and troops to finish repeating the last order.');
  if(q.rowRun)return bpFail('Wait for the current battle row to complete its orders.');
  const current=bpRowIndex(q),spent=q.completedRows??=[];
  const contents=i=>bpRowOrders(q,i),key=i=>bpRowKey(contents(i));
  let row=current;
  if(spent.includes(key(row)))row=[...q.slots.slice(q.selected+1),...q.slots.slice(0,q.selected)].find(i=>!spent.includes(key(i))&&contents(i).some(o=>bpStanding(q.units[o.id])));
  if(row==null)return bpFail('Every available battle row has completed its orders.');
  const orders=contents(row);
  if(orders.some(o=>bpStanding(q.units[o.id])&&(q.units[o.id].delivered!==q.revision||q.units[o.id].pendingJoin)))return bpFail('That row is still assembling or waiting for its latest briefing.');
  if(!orders.some(o=>bpStanding(q.units[o.id])||q.firstAdvanceAt==null&&bpOwn(s.warSiege,o.id)))return bpFail('This row has no remaining forces.');
  const result=bpQueue(s,q,'engage','Commence battle row '+(row+1),h,row);
  if(result.ok){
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
export function battlePlanSpeechOrder(text,voice){
 if(voice!=='shout'||typeof text!=='string')return null;
 const line=text.toLowerCase().trim().replace(/[!?.]+$/u,'').replace(/\s+/gu,' ');
 return bpOwn(bpPhrases,line);
}
export function battlePlanShout(s,p,text,voice,h={}){
 if(!bpHero(s,p))return null;
 const type=battlePlanSpeechOrder(text,voice);
 if(!type)return null;
 const q=bpFind(s,p);
 if(!q||q.king!==p.id||!bpAuthorized(s,p,bpCamp(s,p,h),h)||!['assembling','mustered','preparing','battle','falling'].includes(q.phase)||!bpCommandReady(s,p,q))return null;
 if(['assembling','falling'].includes(q.phase)&&type!=='return')return bpFail('The army must finish assembling first.');
 // An emergency retreat can interrupt a pending offensive order.
 if(type==='return')q.radio=null;
 return bpQueue(s,q,type,text,h);
}

const bpClose=(a,b,cutoff=.7)=>bpDistance(a,b)<=cutoff;
function bpMove(s,n,point,dt,h,pace=2.8,tol=.66){
 if(!bpIsPoint(point)||!bpLive(n)||n.role)return false;
 if(bpClose(n,point,tol))return true;
 n.bed=false;h.walk?.(s,n,point,dt,pace);
 return bpClose(n,point,tol);
}
function bpFace(h,n,d){
 if(!n.role){
  h.face?.(n,d.x,d.y);
  n.marchFacing=true;
 }
}
function bpBlocking(s,n,h,dt){
 if(n.role)return;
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
  const candidates=members.filter(n=>n.id!==cap.id);
  const next=candidates.sort((a,b)=>bpDistance(a,c.table)-bpDistance(b,c.table)||a.id.localeCompare(b.id))[0]??members.find(n=>n.id===cap.id);
  if(!next)return null;
  d.courier=next.id;d.leg='table';
 }
 const n=bpActor(s,d.courier);
 if(d.leg==='table'){
  if(bpMove(s,n,c.table,dt,h,3.55,.9)){
   if(!h.courierAtTable||h.courierAtTable(s,n,c)){
    d.leg='deliver';
    h.noteWorld?.(s,'war_plan.collected',{camp:c.id,regiment:r.id,courier:n.id,revision:d.revision,broken:d.broken});
   }
  }
 }else if(bpMove(s,n,cap,dt,h,3.65,1.35)&&(!h.sameRoom||h.sameRoom(s,n,cap))){
  cap.warPlanCamp=q.camp;bpItemCap(s,cap);
  // NPC and player captains retain papers as real items; a full pack
  // cannot cancel a heard order and receives a drop when supported.
  if(!bpGivePaper(s,cap,d.paper))h.dropPaper?.(s,cap,d.paper);
  r.delivered=d.revision;r.dispatch=null;
  h.noteWorld?.(s,'war_plan.delivered',{camp:c.id,regiment:r.id,courier:n.id,revision:d.revision,broken:d.broken});
  if(d.broken){r.goingHome=true;r.homeTogether=false;r.follow=false;}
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
function bpGroupWalk(s,r,members,center,heading,order,dt,h,pace,courier,block,stopAt=null){
 const slots=battleFormationSlots(members.length,order.formation,order.spread);
 let ready=0,total=0,gap=0;
 for(const [i,n] of members.entries()){
  if(n.id===courier)continue;
  total++;
  const {front,right}=slots[i],dest=bpFindClear(s,h,bpOffset(center,heading,front,right),heading,n);
  if(bpMove(s,n,dest,dt,h,pace))ready++;
  gap=Math.max(gap,bpDistance(n,dest));
  bpFace(h,n,heading);
  if(block)bpBlocking(s,n,h,dt);
  if(stopAt&&bpClose(n,stopAt,2.1))n.bed=false;
 }
 return {ready,total,gap};
}
function bpMusterSlots(s,q){
 const map=new Map(),dir=q.heading;
 let depth=0;
 for(const i of q.slots){
  const row=q.rows[i];
  for(const kind of bpKinds){
   const group=row.orders.filter(o=>{
    const r=q.units[o.id];
    return r?bpStanding(r)&&r.kind===kind:kind==='siege'&&!!bpOwn(s.warSiege,o.id);
   });
   if(!group.length)continue;
   const widths=group.map(o=>Math.max(3.6,Math.min(6,bpMembers(s,q.units[o.id]??{members:[]}).length)*.94+1.55));
   const width=widths.reduce((n,w)=>n+w,0);
   let side=-width*.5;
   for(const [j,o] of group.entries()){
    map.set(o.id,bpOffset(q.anchor,dir,-depth,side+widths[j]*.5));side+=widths[j];
   }
   depth+=4.35;
  }
  depth+=1;
 }
 return {map,depth};
}
// Put the rear rank just past the gate, sizing the field from the lanes
// that actually exist. Prefer a nearby patch of dry traversable ground;
// the NPCs still have to walk there and may take different legal routes.
function bpChooseMusterAnchor(s,q,g,h){
 const {depth}=bpMusterSlots(s,q),base=bpOffset(g.outer,g.dir,depth+1);
 if(!h.clear)return base;
 let best=base,score=-Infinity;
 for(const lead of [0,2.8,5.6])for(const side of [0,2.5,-2.5,5,-5]){
  const point=bpOffset(base,g.dir,lead,side),test={...q,anchor:point};
  const slots=bpMusterSlots(s,test).map;
  let good=0;
  for(const slot of slots.values())for(const [u,v] of [[0,0],[-1,0],[0,1.5],[0,-1.5]]){
   const p=bpOffset(slot,g.dir,u,v);
   if(h.clear(s,p.x,p.y))good++;
  }
  const rating=good-(Math.abs(side)+lead)*.03;
  if(rating>score){score=rating;best=point;}
 }
 return best;
}
function bpEnemyAt(s,n,h,range){
 const pool=h.nearCombat?.(s,n.x,n.y,range)??Object.values(s.foes??{});
 return pool.filter(o=>o!==n&&bpLive(o)&&bpDistance(n,o)<=range&&
  (h.isEnemyOf?h.isEnemyOf(s,n,o):s.foes?.[o.id]===o)&&
  (!h.battleVisible||h.battleVisible(s,n,o,range))).sort((a,b)=>bpDistance(n,a)-bpDistance(n,b)||a.id.localeCompare(b.id));
}
function bpCommanderCalls(s,r,line,h,shout){
 const cap=bpCaptain(s,r);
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
function bpRadioTick(s,q,p,h){
 const d=q.radio;if(!d)return;
 const orders=d.type==='engage'?bpRowOrders(q,d.row):[];
 const active=d.type==='engage'?orders.map(o=>q.units[o.id]).filter(bpStanding):Object.values(q.units).filter(bpStanding);
 const line=r=>d.type==='engage'?bpOrderText(orders.find(o=>o.id===r.id)):d.label;
 const half=h.halfBeat??.15;
 if(!d.captains&&s.time+1e-7>=d.at+half){
  for(const r of active)bpCommanderCalls(s,r,line(r),h,true);
  d.captains=true;
 }
 if(s.time+1e-7<d.at+2*half)return;
 for(const r of active)bpCommanderCalls(s,r,line(r),h,false);
 q.radio=null;
 switch(d.type){
  case 'forward':
  case 'reverse':
   q.march=d.type==='forward'?1:-1;q.phase='mustered';q.commands={};q.rowRun=null;break;
  case 'hold':q.march=0;break;
  case 'prepare':
   q.march=0;q.phase=Object.keys(q.commands).length?'battle':'preparing';break;
  case 'rest':
  case 'return':
   q.phase='falling';q.march=0;q.movingRows=false;q.commands={};q.rowRun=null;
   for(const r of active){r.crossed=false;r.gathered=false;}
   h.stopFieldSiege?.(s,p,q,d.type);
   for(const id of new Set([...Object.keys(q.siegeStarted??{}),...q.rows.flatMap(row=>row.orders.map(o=>o.id))]))if(bpOwn(s.warSiege,id))
    h.orderSiege?.(s,p,id,{maneuver:d.type==='return'?'retreat':'hold',heading:bpOwn(s.warSiege,id).order?.heading??q.heading});
   break;
  case 'engage':{
   q.phase='battle';q.march=0;q.battleAt=s.time;q.lastContact=s.time;
   q.rowRun={row:d.row,key:bpRowKey(orders),members:[],at:s.time};
   for(const o of orders){
    const r=q.units[o.id],cap=r&&bpCaptain(s,r),engine=bpOwn(s.warSiege,o.id);
    if(!bpStanding(r)&&!engine)continue;
    const start=bpPoint(cap??engine),heading={...q.heading};
    if(engine){bpActivateSiege(s,q,p,o,engine,h);continue;}
    const distanceToField=bpDistance(start,q.defense?.formationBase);
    const range=Number.isFinite(distanceToField)?Math.min(340,distanceToField+12):0;
    q.commands[r.id]={...o,origin:start,center:start,heading,at:s.time,seen:false,
     limit:o.maneuver==='charge'?Math.max(58,range):o.maneuver==='march'?Math.max(32,range):o.maneuver==='retreat'?32:14};
    q.rowRun.members.push(r.id);
   }
   break;
  }
 }
 h.noteWorld?.(s,'war_plan.command',{camp:q.camp,king:q.king,command:d.type,row:d.row,revision:q.revision});
}
function bpFormationTick(s,q,r,c,members,slot,courier,dt,h,p){
 const g=bpGate(c,q);if(!g||!slot)return {ready:0,total:members.length,gap:Infinity};
 if(q.phase!=='assembling'&&!r.pendingJoin)
  return bpGroupWalk(s,r,members,slot,q.heading,{formation:'line',spread:'normal'},dt,h,3.45,courier,q.march!==0);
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
 const seen=members.map(n=>n.id===courier?[]:bpEnemyAt(s,n,h,r.kind==='melee'?9:13)
  .filter(o=>cmd.tactic!=='stand'||bpDistance(p,o)<8.5));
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
 else if(cmd.maneuver==='march'&&advancing&&!cmd.blockBroken)cmd.center=bpOffset(cmd.center,rotation,pace*dt);
 else if(cmd.maneuver==='fallback'&&advancing)cmd.center=bpOffset(cmd.center,rotation,-pace*dt);
 else if(cmd.maneuver==='charge'&&advancing&&!observed&&!cmd.seen)
  cmd.center=bpOffset(cmd.center,rotation,pace*dt);
 else if(cmd.maneuver==='retreat'){
  const away=observed?bpDir(cmd.center.x-observed.x,cmd.center.y-observed.y,{x:-rotation.x,y:-rotation.y}):{x:-rotation.x,y:-rotation.y};
  if(advancing)cmd.center=bpOffset(cmd.center,away,pace*dt);
 }
 for(const [i,n] of members.entries()){
  if(n.id===courier)continue;
  const fore=lanes[i].front,side=lanes[i].right,who=seen[i],foe=who.length?who[(i%Math.min(3,who.length))]:null;
  cmd.health[n.id]=n.hp;
  let slot=bpOffset(cmd.center,rotation,fore,side),speed=pace;
  if(cmd.maneuver==='charge'&&!cmd.seen)slot=bpOffset(cmd.center,rotation,2+Math.trunc(i/4)*.54,side*1.23);
  if(cmd.maneuver==='retreat')slot=bpOffset(cmd.center,rotation,-i%4,side*2.18);
  if(cmd.tactic==='spread'||cmd.tactic==='stand'){
   const pair=Math.floor(i/2),angle=pair*2.39996+(cmd.tactic==='stand'?stamp*.54:stamp*.84),vec=bpDir(Math.cos(angle),Math.sin(angle));
   const center=cmd.tactic==='stand'?p:cmd.center,ring=cmd.tactic==='stand'?4+pair%3:5+pair%4;
   if(cmd.maneuver!=='retreat')slot=bpOffset(center,vec,ring,i%2?.58:-.58);
  }
  slot=bpFindClear(s,h,slot,rotation,n);
  const blocking=hold&&(cmd.maneuver!=='march'||!cmd.blockBroken);
  if(blocking)bpBlocking(s,n,h,dt);
  if(foe&&cmd.maneuver!=='retreat'&&!tacticalBack){
   if(cmd.maneuver==='fallback'||blocking){
    if(bpDistance(n,foe)<(r.kind==='melee'?2:10)&&h.strike?.(s,n,foe,dt))continue;
   }else if(h.fight?.(s,n,foe,dt))continue;
  }
  if(cmd.maneuver!=='fallback'&&cmd.maneuver!=='retreat'){
   if(cmd.tactic==='raze'&&h.raze?.(s,n,dt,cmd.center))continue;
   if(cmd.tactic==='plunder'&&h.plunder?.(s,n,dt,cmd.center))continue;
  }
  if(cmd.maneuver==='charge'&&cmd.seen)speed=3.3;
  if(bpMove(s,n,slot,dt,h,speed,.53))atLeast++;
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
 const source=h.defenseForces?.(s,p,q)??[p,...Object.values(q.units).filter(bpStanding).flatMap(r=>bpMembers(s,r))];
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
 if(!h.defensiveTarget||!['assembling','mustered','preparing','battle'].includes(q.phase)||!bpLive(p))return;
 if(!force&&(q.defenseSearchAt??0)>s.time)return;
 q.defenseSearchAt=s.time+bpDefendScan;
 if(q.defense?.released&&q.defense.finishedAt<s.time-.1&&q.firstAdvanceAt==null)delete q.defense;
 const d=q.defense;
 if(d){
  if(!d.outcome&&['assembling','holding'].includes(d.phase)&&bpDefenseRoster(s,q,d,h)&&d.phase==='holding')d.phase='assembling';
  return;
 }
 const t=h.defensiveTarget(s,p,q,c);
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
function bpDefenseTick(s,q,p,dt,h){
 const d=q.defense;if(!d||d.released)return;
 const defenders=Object.values(d.regiments),army=bpDefenseArmy(s,p,q,h);
 if(!d.outcome&&h.defenseStillHostile?.(s,p,d.target)===false){
  bpDefenseDone(s,q,d,h,'hostilities-ended');
  q.phase='falling';q.march=0;q.rowRun=null;q.commands={};q.radio=null;q.movingRows=false;
  for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
  for(const id of Object.keys(q.siegeStarted??{}))if(bpOwn(s.warSiege,id))
   h.orderSiege?.(s,p,id,{maneuver:'hold',heading:q.heading});
 }
 if(!d.outcome&&(['falling','resting','disbanding'].includes(q.phase)||!army.length||s.buildings?.[d.target.flag]?.hp===0))
  bpDefenseDone(s,q,d,h,'attackers-withdrew');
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
 const wounded=defenders.some(r=>r.members.some(id=>{
  const n=bpActor(s,id);
  return n&&(n.hp<(d.hp?.[n.id]??n.hp)||(h.lastHostileHit?.(s,n)??-1)>=d.raisedAt);
 }));
 if(wounded){d.engagedAt??=s.time;d.lastContact=s.time;}
 const canEngage=q.firstAdvanceAt!=null||wounded;
 if(canEngage&&!d.attackAuthorized){d.attackAuthorized=true;d.authorizedAt=s.time;}
 d.hp??={};
 const slots=bpDefenseSlots(s,d);
 let ready=0,total=0,live=0;
 let contacts=0;
 for(const r of defenders){
  const members=bpMembers(s,r),slot=slots.get(r.id);
  live+=members.length;
  for(const n of members){d.hp[n.id]=n.hp;h.upkeep?.(s,n,dt);}
  if(!members.length)continue;
  total+=members.length;
  if(!r.crossed&&d.gate){
   h.openDefenseGate?.(s,d.target,d.gate);
   let crossed=0;
   for(const n of members){
    const outside=(n.x-d.gate.x)*d.heading.x+(n.y-d.gate.y)*d.heading.y>.85;
    if(outside)crossed++;
    else bpMove(s,n,d.outer,dt,h,3.45,.48);
   }
   r.crossed=crossed===members.length;
   if(!r.crossed)continue;
  }
  if(d.attackAuthorized&&r.gathered){
   const foes=army.filter(o=>members.some(n=>bpDistance(n,o)<=22&&
    (!h.isEnemyOf||h.isEnemyOf(s,n,o))&&(!h.battleVisible||h.battleVisible(s,n,o,22))));
   if(foes.length){
    contacts+=foes.length;d.engagedAt??=s.time;d.lastContact=s.time;d.phase='engaged';
    if(h.engage)h.engage(s,members,foes,slot,dt);
    else for(const n of members){
     const ranked=foes.slice().sort((a,b)=>bpDistance(n,a)-bpDistance(n,b));
     if(!h.fight?.(s,n,ranked[0],dt))bpMove(s,n,slot,dt,h,3);
    }
    continue;
   }
  }
  const moved=bpGroupWalk(s,r,members,slot,d.heading,{formation:'line',spread:'normal'},dt,h,3.25,null,r.gathered);
  ready+=moved.ready;
  if(moved.ready===moved.total)r.gathered=true;
 }
 d.ready=ready;d.live=live;
 if(total&&ready===total&&d.musteredCount!==defenders.length){
  d.everMustered=true;d.musteredCount=defenders.length;if(d.phase!=='engaged')d.phase='holding';
  h.noteWorld?.(s,'war_plan.defenders_mustered',{camp:q.camp,town:d.target.id,flag:d.target.flag,regiments:defenders.length,soldiers:live});
 }
 if(!contacts&&d.phase==='engaged'&&s.time-(d.lastContact??s.time)>3.6)d.phase='holding';
 const realClash=d.engagedAt!=null;
 const unfinished=q.rows.some(row=>!(q.completedRows??[]).includes(bpRowKey(row.orders))&&row.orders.some(o=>bpStanding(q.units[o.id])));
 if(live&&q.phase==='battle'&&!q.rowRun&&!q.radio&&!unfinished&&!contacts&&s.time-(d.lastContact??q.battleAt??s.time)>8){
  bpDefenseDone(s,q,d,h,'attackers-withdrew');q.phase='falling';q.march=0;
  for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
 }
 if(!live&&realClash){
  d.zeroAt??=s.time;
  if(s.time-d.zeroAt>=1.2&&army.some(n=>bpDistance(n,d.formationBase)<35))bpDefenseDone(s,q,d,h,'defenders-broken');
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
 const b=s.battlePlans;if(!b||!(dt>0))return;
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
  const {map}=q.anchor?bpMusterSlots(s,q):{map:new Map()};
  let ready=0,total=0,maxGap=0,atRest=true,detected=0;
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
    h.upkeep?.(s,n,dt);
   }
   if(r.goingHome){bpHomeTick(s,q,r,cap,dt,h);continue;}
   const courier=bpDispatchTick(s,q,r,c,dt,h);
   if(r.goingHome)continue;
   if(q.phase==='disbanding')continue;
   if(q.phase==='falling'){
    if(!bpCampRest(s,q,r,c,members,courier,dt,h,true))atRest=false;
    continue;
   }
   if(q.phase==='resting'||q.phase==='draft'){
    if(r.follow&&bpLive(p))bpFollowTick(s,q,r,members,p,dt,h,courier);
    else bpCampRest(s,q,r,c,members,courier,dt,h,false);
    continue;
   }
   const cmd=q.commands[r.id];
   if(q.phase==='battle'&&cmd){detected+=bpCombatTick(s,q,r,cmd,members,p,dt,h,courier).contacts;continue;}
   const move=bpFormationTick(s,q,r,c,members,map.get(r.id),courier,dt,h,p);
   total+=move.total+(courier?1:0);ready+=move.ready;maxGap=Math.max(maxGap,move.gap);
  }
  q.ready=ready;q.lastGap=maxGap;
  if(q.rowRun&&q.rowRun.members.every(id=>!bpStanding(q.units[id])||q.commands[id]?.resolvedAt)){
   const complete=q.rowRun;
   if(!(q.completedRows??=[]).includes(complete.key))q.completedRows.push(complete.key);
   q.rowRun=null;h.noteWorld?.(s,'war_plan.row_completed',{camp:q.camp,king:q.king,row:complete.row});
  }
  if(q.phase==='disbanding'&&!Object.keys(q.units).length&&(!q.defense||q.defense.released)){
   delete b.plans[role];continue;
  }
  if(q.phase==='assembling'&&ready===total&&total>0&&Object.values(q.units).filter(bpStanding).every(r=>r.delivered===q.revision)){
   q.phase='mustered';q.ready=ready;q.lastGap=0;
   h.noteWorld?.(s,'war_plan.mustered',{camp:q.camp,king:q.king,regiments:Object.keys(q.units).length});
  }
  if(q.phase==='falling'&&atRest)q.phase='resting';
  if(q.movingRows&&ready===total)q.movingRows=false;
  if(q.phase==='battle'&&q.seen&&!detected&&s.time-(q.lastContact??s.time)>3.6&&!q.radio&&!q.rowRun&&
    (!q.defense||!!q.defense.outcome)&&q.rows.every(r=>(q.completedRows??[]).includes(bpRowKey(r.orders))||!r.orders.some(o=>bpStanding(q.units[o.id]))||q.defense?.outcome==='defenders-broken')){
   q.phase='falling';q.march=0;q.commands={};
   for(const id of Object.keys(q.siegeStarted??{}))if(bpOwn(s.warSiege,id))
    h.orderSiege?.(s,p,id,{maneuver:'hold',heading:q.heading});
   for(const r of Object.values(q.units)){r.crossed=false;r.gathered=false;}
  }
 }
 bpPaperSweep(s,b);
}
