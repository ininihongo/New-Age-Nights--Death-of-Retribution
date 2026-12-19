// Realm-authoritative field commands. Only actors already enlisted in this
// faction's war party can be controlled. Camera and selection stay client-side.
import {musterView,musterStart,musterTick,musterRequest,setMusterAdvisor,marchLeg} from './settlement-muster.mjs';
import {fieldCampStaffView,assignFieldCampStaff,tickFieldCampWatch} from './field-camp-watch.mjs';
export const RTS_FORMATIONS=Object.freeze(['circle','square','line','row','wedge','chevron','diamond']);
export const RTS_ENGAGEMENTS=Object.freeze(['wait','hold','guard','chase']);
export const RTS_ORDERS=Object.freeze(['retreat','fallback','hold','march','charge']);
export const RTS_SPOKEN_MENU=[
 ['Movement',[['March','Form a column behind the leader and follow their path.'],['Advance in formation','Move the addressed troops forward together without following the leader.'],['Hold','Stand your ground and lock the direction your troops are facing.'],['On me','Form around the leader facing the direction they last moved, and intercept threats.'],['Prepare for battle','Form around the leader and hold here, fighting enemies in range without chasing.'],['Charge','Charge in your ordered facing and breach hostile buildings in your path.'],['Fall back','Return to the war campsite.'],['Retreat','Return to your settlement.'],['Stop','Clear current and queued orders.']]],
 ['Campaign',[['Break war party','Send the captains and their regiments home. Your War Advisor and escort stay in your service.']]],
 ['Engagement',[['Wait','At a post, respond only if attacked.'],['Engage in place','Fight within reach without leaving your post.'],['Guard','Respond to nearby threats, then return.'],['Chase','Pursue enemies, then return.']]],
 ['Field camp',[['Start a field camp here','Break nearby regiments off to gather and build. Two of the advisor’s guards stay with you.'],['Sappers, follow me','Call the separate siege crews to you.'],['Sappers, stand down','Release the sapper escort.'],['Sappers, man the engines','Assemble and crew nearby placed siege kits.'],['Sappers, advance','Roll assembled engines forward and engage in range.'],['Sappers, hold','Keep siege engines here and fire at valid targets in range.'],['Sappers, attack the siege target','Order assembled engines to engage the nearby hostile settlement.']]],
 ['Facing',[['Face this way','Face the direction I aim.'],['Hold facing','Keep the current ordered heading even while moving or forming On me.'],['Free facing','Return to the usual facing for each order.']]],
 ['Formation',RTS_FORMATIONS.map(x=>['Form '+x,'Form up where the troops are standing.'])],
 ['Map orders',[['Move','Mark a point. Troops fight enemies in reach, then resume.'],['Patrol','Mark the other end of a patrol.'],['Follow','Mark an ally to escort.'],['Focus attack','Mark a visible enemy or hostile fortification.'],['Volley','Mark a visible hostile. Ranged troops hold position and fire one coordinated shot if they have a clear line and ammunition.']]],
];
const own=(o,k)=>typeof k==='string'&&o&&Object.hasOwn(o,k)?o[k]:null;
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.rescue&&!n.offline&&!n.buried&&!n.child;
const npc=n=>live(n)&&!n.role&&!n.creature&&!n.animal&&!n.warGovernor;
const point=n=>!!n&&Number.isFinite(n.x)&&Number.isFinite(n.y);
const copy=n=>({x:n.x,y:n.y});
const dist=(a,b)=>point(a)&&point(b)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const answer=(ok,message,more={})=>({ok,message,...more});
const unit=(s,id)=>own(s.people,id);
const wing=(d,j,k)=>({x:d.x*j-d.y*k,y:d.y*j+d.x*k});
const basis=(x,y,f={x:1,y:0})=>{const n=Math.hypot(x,y);return Number.isFinite(n)&&n>.005?{x:x/n,y:y/n}:f;};
const aim=n=>basis(n.aimX??n.face??1,n.aimY??0);
const facingFor=(u,p,fallback)=>u.facingMode==='held'&&point(u.heldFacing)?u.heldFacing:
 u.facingMode==='aim'?(p?aim(p):u.orderedFacing??fallback):fallback;
function storeFacing(u,face){
 if(u.face?.x!==face.x||u.face?.y!==face.y)u.face={...face};
 if(u.orderedFacing?.x!==face.x||u.orderedFacing?.y!==face.y)u.orderedFacing={...face};
}
// Travel bearings are accepted world strides, not mouse/camera aim.
const stride=(p,f={x:1,y:0})=>basis(p.marchX??0,p.marchY??0,f);
const offset=(p,d,j,k)=>{const q=wing(d,j,k);return {x:p.x+q.x,y:p.y+q.y};};
const center=rows=>({x:rows.reduce((x,n)=>x+n.x,0)/rows.length,y:rows.reduce((y,n)=>y+n.y,0)/rows.length});
const t=(s,h,n)=>s.time+n*h.beat;
const rear=(p,d,q)=>{const x=q.x-p.x,y=q.y-p.y;return {j:x*d.x+y*d.y,k:-x*d.y+y*d.x};};
const idOf=p=>String(p.familyIdentity??p.id)+'@'+(p.life??0);
const companyCap=26,fieldCap=256,worldRange=245;
const permittedPoint=(a,p)=>point(a)&&Math.max(Math.abs(a.x),Math.abs(a.y))<1000000&&dist(a,p)<=worldRange;
const actor=(s,id)=>unit(s,id)??own(s.foes,id)??own(s.elementalGolems,id)??Object.values(s.players??{}).find(p=>p.id===id);
const flagAt=(s,id)=>{const b=own(s.buildings,id);return live(b)&&b.type==='flag'?b:null;};
export const rtsEnabled=s=>s?.warPlanning===1&&s.rtsVersion!==0;
export const rtsPlayerLocked=p=>p?.rtsCommandMode===true&&Number.isFinite(p.rtsCommandUntil)&&p.rtsCommandUntil>Date.now();
const note=(s,h,event,data)=>h.noteWorld?.(s,'rts.'+event,data);
const rosterFor=(s,n)=>Object.values(s.director?.royalRegiments??{}).find(r=>r.captain===n?.id);
export const rtsCaptain=(s,n)=>npc(n)&&!!(n.militaryRank==='captain'||rosterFor(s,n)||own(s.rts?.factions,n.rtsField)?.units?.[n.id]?.captain);
function faction(s,p,h){
 const key=h.faction(s,p);return typeof key==='string'&&key!=='__proto__'&&key!=='constructor'&&key!=='prototype'?key:null;
}
function party(s,p,h,create=false){
 const f=faction(s,p,h);if(!f)return null;
 const d=own(s.rts?.factions,f);
 if(d||!create)return d;
 return s.rts.factions[f]={id:f,leader:p.id,life:idOf(p),units:{},groups:{},serial:0,advisor:null};
}
const controls=(s,d,p,h)=>!!d&&live(p)&&h.canLead(s,p)&&(d.leader===p.id&&d.life===idOf(p)||h.isRuler(s,p,d.id));
const follows=(s,d)=>Object.values(s.players??{}).find(p=>p.id===d.leader&&idOf(p)===d.life&&live(p))??null;
const direct=(s,p,n,h)=>live(p)&&npc(n)&&dist(p,n)<=2.55&&h.sameRoom(s,p,n)&&h.canSpeak(s,p,n);
const candidates=(s,p,d,h)=>!h.canLead(s,p)?[]:h.nearCombat(s,p.x,p.y,2.65).filter(n=>rtsCaptain(s,n)&&h.sameFaction(s,p,n)&&
 (!n.rtsField||n.rtsField===faction(s,p,h))&&n.id!==d?.advisor&&direct(s,p,n,h)).map(n=>n.id);
const engagementText={wait:'Wait. Defend yourselves only if attacked.',hold:'Hold your positions. Engage only within reach.',guard:'Guard your posts. Return to your marks.',chase:'Pursue the enemy, then return to your marks.'};
const orderText={retreat:'Retreat to your settlement!',fallback:'Fall back to camp!',hold:'Hold your ground!',march:'Raise your guard. March!',charge:'Charge!'};
const fieldKind=n=>n?.unit?.kind??n?.watch?.kind??'melee';
const sameTroopType=(s,c,m)=>kindOf(unit(s,c))===kindOf(unit(s,m));
function captainNumbers(d){
 let top=Math.max(0,Number.isSafeInteger(d.captainSerial)?d.captainSerial:0);
 const all=Object.values(d.units);
 for(const u of all)if(Number.isSafeInteger(u.number)&&u.number>top)top=u.number;
 for(const u of all)if(u.captain&&!u.number)u.number=++top;
 d.captainSerial=top;
}
const slots=(d,ids)=>ids.map(id=>d.units[id]).filter(Boolean);
const kindGroup=(d,ids)=>slots(d,ids).sort((a,b)=>Number(a.captain)-Number(b.captain)||a.id.localeCompare(b.id));
function enlist(s,d,n,who,source=null){
 if((!npc(n)&&!(live(n)&&n.warGovernor&&d.breakup?.ids[n.id]))||n.rtsField&&n.rtsField!==d.id)return null;
 const old=own(d.units,n.id);
 if(!old&&Object.keys(d.units).length>=fieldCap)return null;
 const u=old??(d.units[n.id]={id:n.id,captain:false,commander:who,formation:'square',engagement:'wait',face:aim(n),point:copy(n),order:'hold',source});
 n.rtsField=d.id;
 return u;
}
function release(s,d,id){
 const u=own(d.units,id),n=unit(s,id);if(!u)return;
 if(n?.rtsField===d.id){delete n.rtsField;delete n.marchFacing;}
 delete d.units[id];if(d.followOffsets)delete d.followOffsets[id];
}
function resetUnit(s,d,u,clearFollow=true,keepQueue=false){
 const n=unit(s,u.id);
 u.order='hold';u.point=point(n)?copy(n):u.point;
 if(point(n)){u.face=u.orderedFacing??aim(n);delete n.marchFacing;}
 delete u.volley;
 delete u.target;delete u.route;delete u.group;delete u.charge;delete u.relayAt;delete u.command;delete u.stopPassive;delete u.holdPosition;delete u.interception;
 if(!keepQueue)delete u.queue;
 if(clearFollow&&d.followOffsets){delete d.followOffsets[u.id];if(!Object.keys(d.followOffsets).length)d.follow=false;}
}
// A tactical Hold is not the idle state used for camp rest, work and errands.
function standGround(s,d,u,ready,bearing){
 const n=unit(s,u.id);
 if(u.facingMode==='aim'){
  const dir=bearing??u.orderedFacing??u.face??aim(n);
  u.facingMode='held';u.heldFacing={...dir};storeFacing(u,dir);
 }
 resetUnit(s,d,u);
 u.holdPosition=true;u.engagement='hold';u.relayAt=ready;
 delete u.pendingEngagement;
 if(n.inside)Object.assign(u.point,{inside:n.inside,houseHeight:n.houseHeight});
 n.bed=false;delete n.fieldAsleep;n.nav=null;n.goal=null;n.route=null;
}
// Camp work never pre-empts orders. A staffed gate or patrol is handled
// separately by its appointed captain, not by these background routines.
const campDowntime=(d,u)=>!u.volley&&u.order==='hold'&&!u.holdPosition&&!u.stopPassive&&
 !u.command&&!u.campDuty&&!d.followOffsets?.[u.id];
export function rtsManages(s,n){return rtsEnabled(s)&&!!own(own(s.rts?.factions,n?.rtsField)?.units,n?.id);}
export function rtsRegimentReserved(s,r){
 return rtsEnabled(s)&&!!r&&Object.values(s.rts?.factions??{}).some(d=>Object.values(d.units).some(u=>u.source===r.id));
}
export function rtsHasFieldParty(s,p,h){
 if(!rtsEnabled(s))return false;
 const d=party(s,p,h);return controls(s,d,p,h)&&Object.values(d.units).some(u=>!u.guard&&npc(unit(s,u.id)));
}
function company(s,d,n,r){
 const chief=enlist(s,d,n,null,r?.id??null);if(!chief)return null;
 chief.captain=true;
 for(const id of r?.members?.slice(0,companyCap)??[]){
  const m=unit(s,id);
  if(id!==n.id&&npc(m)&&!m.rtsField){enlist(s,d,m,sameTroopType(s,n.id,id)?n.id:null,r?.id);}
 }
 return chief;
}
function cleanOldFields(n){
 if(!n)return;
 delete n.warPlan;delete n.warDefense;delete n.marchFacing;delete n.campDetention;
 if(n.warPlanGuard){delete n.warPlanGuard;n.guardHeld=false;}
}
function migrate(s,h){
 if(s.rts?.v===1)return;
 s.rtsVersion=1;
 s.rts={v:1,factions:{},postalSeen:{}};
 if(s.settlementMuster){
  const q=s.settlementMuster,p=Object.values(s.players).find(p=>p.id===q.leader),n=unit(s,q.advisor);
  const d=p&&party(s,p,h,true);
  if(d&&npc(n))takeAdvisor(s,d,n,h,false);
 }
 // An in-flight save keeps its real army and appointed officer, not a
 // battle-row lock, old timetable, or pending tactical command.
 for(const q of Object.values(s.battlePlans?.plans??{})){
  const p=own(s.players,String(q.role));
  if(!p||q.king!==p.id||q.phase==='disbanding'||!h.canLead(s,p))continue;
  const d=party(s,p,h,true);if(!d||d.leader!==p.id)continue;
  for(const r of Object.values(q.units??{})){
   if(r.goingHome||r.id!==q.advisor&&r.delivered!==q.revision&&/^(draft|resting)$/.test(q.phase))continue;
   const chief=unit(s,r.captain)??unit(s,r.lieutenant);
   if(!npc(chief))continue;
   const u=company(s,d,chief,{id:r.id,members:r.members});
   if(u&&r.id===q.advisor&&!d.advisor)takeAdvisor(s,d,chief,h,false);
  }
 }
 for(const p of Object.values(s.players??{}))if(live(p)&&p.role>=2&&h.canLead(s,p)){
  const arrived=h.legacyArmy?.(s,p)??[];
  if(!arrived.length)continue;
  const d=party(s,p,h,true);if(!controls(s,d,p,h))continue;
  for(const r of arrived)if(npc(unit(s,r.captain)))company(s,d,unit(s,r.captain),r);
 }
 h.retireLegacyPost?.(s);
 for(const n of [...Object.values(s.people??{}),...Object.values(s.players??{}),...Object.values(s.foes??{})]){
  cleanOldFields(n);
  if(n.role)delete n.rtsCommandMode;
 }
 if(s.battlePlans){s.battlePlans.plans={};s.battlePlans.claimed={};}
}
function takeAdvisor(s,d,n,h,speak=true){
 const old=d.advisor;
 const roster=rosterFor(s,n),record=company(s,d,n,roster);
 if(!record)return false;
 for(const u of Object.values(d.units))if(u.guard){
  delete u.guard;resetUnit(s,d,u);
 }
 record.captain=true;record.commander=null;d.advisor=n.id;delete d.shoutOnly;clearVoice(d);
 const retinue=new Set(roster?.members??[]);
 const members=Object.values(d.units).filter(u=>u.id===n.id||u.commander===n.id&&sameTroopType(s,n.id,u.id)||retinue.has(u.id)&&!u.commander);
 for(const u of members){const m=unit(s,u.id);if(m?.musterDuty===n.id)delete m.musterDuty;resetUnit(s,d,u);u.guard=true;}
 delete d.guardPick;delete d.guardPosts;clearGuardOrder(s,follows(s,d),d,h);
 d.escort={id:'rts-escort:'+n.id,captain:n.id,members:members.map(u=>u.id),advisorStart:members.length};
 setMusterAdvisor(s,d,n);
 if(speak)h.speech(s,n,'I will serve as your War Advisor. My regiment will guard you.','talk',h.beat*.46);
 return old??true;
}
// Accepted calls come from a messenger that actually reached the recipient
// and a meeting at the agreed place, never from a client assigning a roster.
function enlistMail(s,h){
 for(const [key,m] of Object.entries(s.postal?.warPartyAccepted??{})){
  if(!m||typeof m.actorId!=='string'||typeof m.captainId!=='string'||key!==m.actorId+':'+m.captainId)continue;
  const ack=Number.isFinite(m.acceptedAt)?m.acceptedAt:0;
  if(s.rts.postalSeen[key]===ack)continue;
  const p=Object.values(s.players??{}).find(a=>a.id===m.actorId&&live(a)),n=unit(s,m.captainId);
  if(!p)continue;
  if(!h.canLead(s,p)||!rtsCaptain(s,n)||!h.canRecruit(s,p,n)||(m.fromKey&&h.postKey&&h.postKey(p)!==m.fromKey)){s.rts.postalSeen[key]=ack;continue;}
  const d=party(s,p,h,true);
  if(d&&!d.breakup&&controls(s,d,p,h)&&(!n.rtsField||n.rtsField===d.id)){
   const prior=own(d.units,n.id),r=rosterFor(s,n), enlisted=company(s,d,n,r);
   if(enlisted&&!prior&&!enlisted.guard){
    const rows=actorRows(s,d,Object.values(d.units).filter(u=>u.id===n.id||u.commander===n.id).map(u=>u.id));
    const f=m.musterFacing??aim(n),at=m.musterFront??offset(n,f,Math.max(1.4,Math.sqrt(rows.length)*.77),0);
    if(rows.length)allocate(s,d,rows,at,f,'square','move',h,t(s,h,1),true);
   }
   if(enlisted){
    if(h.onEnlist)h.onEnlist(s,p,n);
    h.speech(s,n,'Our company has gathered. We await your orders.','talk');
    note(s,h,'party_assembled',{faction:d.id,leader:p.id,captain:n.id,units:r?.members?.length??1});
   }
  }
  s.rts.postalSeen[key]=ack;
 }
 const accepted=s.postal?.warPartyAccepted??{};
 for(const k of Object.keys(s.rts.postalSeen))if(!Object.hasOwn(accepted,k))delete s.rts.postalSeen[k];
}
export function rtsView(s,p,h,{summary=false}={}){
 if(!rtsEnabled(s)||!p)return null;
 const d=party(s,p,h),mayLead=h.canLead(s,p),can=controls(s,d,p,h);
 // Buttons and camp panels only need office/phase/status. Never spend a
 // second round of sight checks on a list that those callers won't read.
 const active=!!can&&!d.breakup&&rtsPlayerLocked(p),targets=active&&!summary?targetRows(s,p,h):[],targetsById=new Map(targets.map(o=>[o.id,o]));
 if(can&&!summary)captainNumbers(d);
 const units=can&&!summary?Object.values(d.units).filter(u=>npc(unit(s,u.id))&&h.known(s,p,unit(s,u.id))).map(u=>{
  const n=unit(s,u.id);return {id:u.id,name:n.name,kind:fieldKind(n),captain:!!u.captain,captainNumber:u.captain?u.number:null,commander:u.commander??null,
   selectable:!d.breakup&&!u.guard&&!u.campDuty,campDuty:!!u.campDuty,engagement:u.engagement,formation:u.formation,order:u.order,
   facing:u.orderedFacing??u.face,facingMode:u.facingMode??null,formationAnchor:u.formationPost?copy(u.formationPost):null,
   activeOrder:activeOrder(u,targetsById),queue:(u.queue??[]).slice(0,queueLimit).map(o=>publicOrder(o,targetsById))};
 }):[];
 const muster=can?musterView(s,p):null,ending=can&&d.breakup;
 const fieldActive=!!can&&(muster?.phase==='active'||Object.values(d.units).some(u=>!u.guard&&!u.campDuty&&npc(unit(s,u.id))));
 const dismissal=ending?{awaiting:Object.values(ending.companies).filter(q=>q.stage==='awaiting').length,
  returning:Object.values(ending.companies).filter(q=>q.stage!=='awaiting').length,runners:Object.keys(ending.couriers).length}:null;
 return {active,targets,muster,dismissal,fieldActive,fieldCampStaff:can?fieldCampStaffView(s,p,d,h):null,advisor:d?.advisor??null,guardPick:!!(can&&guardKing(s,p,d,h)&&guardArmed(s,p,d)),guardUnits:can&&!summary&&guardKing(s,p,d,h)&&guardArmed(s,p,d)?units.filter(u=>d.units[u.id]?.guard).map(u=>u.id):[],shoutOnly:!!(can&&d.shoutOnly),canCommand:!!can&&!d.breakup&&npc(unit(s,d.advisor))&&(!muster||muster.phase==='active'),
  canAppoint:(summary||d&&!can||!mayLead)?[]:candidates(s,p,d,h),following:!!(can&&d.follow),speech:can?{
   busy:d.voiceWave?.by===idOf(p),
   addressee:d.voiceAddress?.by===idOf(p)?d.voiceAddress.label:null,
   mapOrder:d.voiceMap?.by===idOf(p)&&d.voiceMap.until>s.time?d.voiceMap.op:null,
   feedback:d.voiceFeedback?.by===idOf(p)&&s.time<d.voiceFeedback.until?d.voiceFeedback.message:null
  }:null,units};
}
export function rtsLayout(shape,count,spacing=.91){
 if(!Number.isSafeInteger(count)||count<1||count>fieldCap)return [];
 let rows=[];
 for(let i=0;i<count;i++){
  let j=0,k=0;
  if(shape==='circle'&&count>1){
   const a=i*2*Math.PI/count,r=Math.max(.55,spacing*count/(2*Math.PI));
   j=r*Math.cos(a);k=r*Math.sin(a);
  }else if(shape==='line')k=(i-(count-1)/2)*spacing;
  else if(shape==='row')j=-(i-(count-1)/2)*spacing;
  else if(shape==='wedge'||shape==='chevron'){
   if(shape==='chevron'){
    const rank=Math.ceil(i/2);j=-rank*.72*spacing;k=(i%2?1:-1)*rank*.79*spacing;
   }else{
    const rank=Math.floor((Math.sqrt(8*i+1)-1)/2),column=i-rank*(rank+1)/2;
    j=-rank*.89*spacing;k=(column-rank/2)*spacing;
   }
  }else if(shape==='diamond'){
   const edge=Math.ceil(Math.sqrt(count));let index=i,rank=0;
   while(index>=Math.min(rank+1,edge*2-1-rank)){index-=Math.min(rank+1,edge*2-1-rank);rank++;}
   const width=Math.min(rank+1,edge*2-1-rank);
   j=-rank*.87*spacing;k=(index-(width-1)/2)*spacing;
  }else{
   const width=Math.ceil(Math.sqrt(count)),rank=Math.floor(i/width),across=i%width,n=Math.min(width,count-rank*width);
   j=-rank*spacing;k=(across-(n-1)/2)*spacing;
  }
  rows.push({j,k});
 }
 const middle={j:rows.reduce((x,p)=>x+p.j,0)/count,k:rows.reduce((x,p)=>x+p.k,0)/count};
 return rows.map(p=>({j:p.j-middle.j,k:p.k-middle.k}));
}
// Lay out each commanded regiment inside a bounded block. Independents are
// still free agents, and a selection can address only part of a company.
const companyId=u=>u.captain?u.id:u.commander??null;
function companyRanks(s,list){
 const ranks=[new Map(),new Map(),new Map()];
 list.forEach((u,i)=>{
  const n=unit(s,u.id),kind=kindOf(n),rank=ranks[kind==='ranged'?1:kind==='magic'?2:0],id=companyId(u);
  let block=rank.get(id);if(!block)rank.set(id,block={id,captain:null,entries:[]});
  const entry={u,n,i};if(u.captain)block.captain=entry;else block.entries.push(entry);
 });
 return ranks.map(rank=>[...rank.values()].sort((a,b)=>
  (a.captain?.u.number??(a.id?9999998:9999999))-(b.captain?.u.number??(b.id?9999998:9999999))||
  (a.id??'').localeCompare(b.id??'')));
}
function companyBand(blocks,shape,spacing=.91,captainBehind=false){
 const slots=[];let depth=0,side=0;
 for(const {captain,entries} of blocks){
  const members=captain?[...entries,captain]:entries;
  const behind=captain&&captainBehind&&entries.length>0;
  const local=rtsLayout(shape,members.length-Number(!!behind),spacing);
  if(behind)local.push({j:Math.min(...local.map(p=>p.j))-spacing,k:0});
  else if(captain){
   // A captain occupies a central front slot of their own block, not a
   // spare slot in another regiment. A line still has one rank.
   let first=0;
   for(let i=1;i<local.length;i++)if(local[i].j>local[first].j+1e-8||
     Math.abs(local[i].j-local[first].j)<1e-8&&Math.abs(local[i].k)<Math.abs(local[first].k))first=i;
   [local[first],local[local.length-1]]=[local[local.length-1],local[first]];
  }
  const l=Math.min(...local.map(o=>o.k)),r=Math.max(...local.map(o=>o.k)),top=Math.max(...local.map(o=>o.j));
  depth=Math.max(depth,top-Math.min(...local.map(o=>o.j)));
  local.forEach((o,i)=>slots.push({...members[i],j:o.j-top,k:o.k-l+side}));
  side+=r-l+spacing*1.65;
 }
 const mid=blocks.length?(side-spacing*1.65)/2:0;
 return {depth,slots:slots.map(o=>({...o,k:o.k-mid}))};
}
// The marked point is the front of the formation, not its centroid.
function facingSlots(s,list,shape,captainBehind=false){
 const result=[];let front=0;
 for(const rank of companyRanks(s,list)){
  if(!rank.length)continue;
  const band=companyBand(rank,shape,.91,captainBehind);
  for(const o of band.slots)result[o.i]={j:front+o.j,k:o.k};
  front-=band.depth+1.12;
 }
 return result;
}
function rememberFormation(u,face,post){
 storeFacing(u,facingFor(u,null,face));u.formationPost={...post};u.formation=post.shape;
}
function inPlacePost(s,d,rows,face){
 const old=rows[0].formationPost;
 if(old&&rows.every(u=>u.formationPost?.id===old.id)&&Object.values(d.units).every(u=>
    u.formationPost?.id!==old.id||!npc(unit(s,u.id))||rows.includes(u)))return copy(old);
 const actors=rows.map(u=>unit(s,u.id)),mid=center(actors);
 return offset(mid,face,Math.max(...actors.map(n=>rear(mid,face,n).j)),0);
}
function clearTarget(s,h,p,d,used,current){
 // Prefer the literal slot. Avoid assigning two people the same fallback.
 const check=q=>h.clear(s,q.x,q.y)&&used.every(o=>dist(o,q)>.46);
 if(check(p))return p;
 for(const r of [.48,.88,1.34,1.86,2.35])for(let i=0;i<8;i++){
  const a=basis(d.x,d.y),q=offset(p,a,Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r);
  if(check(q))return q;
 }
 return current;
}
function actorRows(s,d,ids){return kindGroup(d,ids).filter(u=>npc(unit(s,u.id))&&!u.guard&&!u.campDuty);}
function selected(s,p,d,ids,h,expand=true){
 if(!Array.isArray(ids)||ids.length>fieldCap)return [];
 const set=new Set();
 for(const id of ids){
  const u=own(d.units,id),n=unit(s,id);
  if(!u||u.guard||u.campDuty||!npc(n)||!h.known(s,p,n)||dist(n,p)>worldRange+20)return [];
  set.add(id);
  if(expand&&u.captain)for(const m of Object.values(d.units))if(m.commander===id&&npc(unit(s,m.id))&&!m.guard&&sameTroopType(s,id,m.id))set.add(m.id);
 }
 return actorRows(s,d,[...set]);
}
function relay(s,d,list,h,phrase){
 const caps=new Set(list.flatMap(u=>u.captain?[u.id]:u.commander?[u.commander]:[]));
 for(const id of caps){const n=unit(s,id);if(npc(n))h.speech(s,n,phrase,'talk');}
 return caps.size?t(s,h,1):s.time;
}
function allocate(s,d,list,site,face,shape,order,h,delay,putCaptainBehind=false){
 const positions=facingSlots(s,list,shape,putCaptainBehind);
 const used=[],g={id:String(++d.serial),center:copy(site),face,shape,order,
  ready:delay,members:list.map(u=>u.id),formedAt:null,previous:copy(site)};
 if(order==='march')d.groups[g.id]=g;
 list.forEach((u,i)=>{
  const n=unit(s,u.id),slot=positions[i],goal=offset(site,face,slot.j,slot.k);
  // Keep the current destination until the captain has spoken and the new
  // order actually begins; a queued order must not move characters early.
  resetUnit(s,d,u);
  u.point=clearTarget(s,h,goal,face,used,copy(n));used.push(u.point);
  rememberFormation(u,face,{...site,id:g.id,shape});u.slot=slot;u.order=order;u.relayAt=delay;
  if(order==='march')u.group=g.id;
 });
 return g;
}
function appoint(s,p,d,a,h){
 const n=unit(s,a.id);
 if(!h.canLead(s,p)||!rtsCaptain(s,n)||!h.sameFaction(s,p,n)||!direct(s,p,n,h)||n.rtsField&&n.rtsField!==faction(s,p,h))
  return answer(false,'Speak directly with a living Captain in your faction.');
 d??=party(s,p,h,true);
 if(!controls(s,d,p,h))return answer(false,'Only the war party leader can appoint the faction’s War Advisor.');
 if(d.advisor===n.id)return answer(true,n.name+' is already your War Advisor.');
 if(!takeAdvisor(s,d,n,h))return answer(false,'The war party must free a place for this officer.');
 h.speech(s,p,n.name+', you will be the War Advisor for our faction.','talk');
 note(s,h,'advisor_appointed',{faction:d.id,person:n.id,leader:p.id});
 return answer(true,n.name+' is your faction’s War Advisor.');
}
export function rtsAction(s,p,a,h){
 if(!rtsEnabled(s))return answer(false,'Troop command is unavailable.');
 migrate(s,h);enlistMail(s,h);
 const d=party(s,p,h),op=a.op;
 const finish=result=>({...result,rts:rtsView(s,p,h)});
 if(op==='exit'){delete p.rtsCommandMode;delete p.rtsCommandUntil;if(d?.voiceMap?.by===idOf(p))delete d.voiceMap;return finish(answer(true,''));}
 if(!live(p)||!h.canLead(s,p))return finish(answer(false,'Only an active faction leader or commissioned field commander can command troops.'));
 if(op==='appoint')return finish(appoint(s,p,d,a,h));
 if(!controls(s,d,p,h))return finish(answer(false,'There is no war party under your command.'));
 syncAdvisorLoss(s,d,h);
 setMusterAdvisor(s,d,unit(s,d.advisor));
 if(op==='guardTarget'||op==='guardCancel'||op==='guardMove')return finish(guardClick(s,p,d,a,h));
 if(d.breakup)return finish(answer(false,'Your War Advisor is still breaking the war party.'));
 if(['advisorCampaign','advisorReadiness','advisorPost','advisorRecall'].includes(op)){
  const n=unit(s,d.advisor);
  if(a.id!==d.advisor||!direct(s,p,n,h))return finish(answer(false,'Speak to your War Advisor in person.'));
  if(op==='advisorReadiness'){
   const readiness=h.advisorReadiness?.(s,p,n,d);
   return finish(readiness?answer(true,'Here is our current readiness.',{readiness}):answer(false,'No friendly settlement Armory report is available.'));
  }
  if(op==='advisorCampaign'){
   const current=s.settlementMuster;
   if(current?.leader===p.id&&current.phase!=='active')return finish(answer(true,'Choose which captains to invite.'));
   if(current||Object.values(d.units).some(u=>!u.guard&&!u.campDuty&&npc(unit(s,u.id))))return finish(answer(false,'Finish the active war party before starting another muster.'));
   const result=h.prepareAdvisorMuster?.(s,p,n,d);
   return finish(result??answer(false,'This settlement cannot organize a war party.'));
  }
  if(!guardKing(s,p,d,h)||!d.escort)return finish(answer(false,'Only the king may station the royal escort.'));
  if(d.guardOrder?.mode==='jail')return finish(answer(false,'The escort is delivering a prisoner.'));
  if(op==='advisorRecall'){
   delete d.guardPosts;delete d.guardPick;clearGuardOrder(s,p,d,h);delete d.escort.escortClaims;
   h.speech(s,n,'Escort, back to the king.','shout');
   return finish(answer(true,'Your War Advisor and guards are returning to your side.'));
  }
  const at=h.advisorPostPoint?.(s,p,n,d);
  if(!at)return finish(answer(false,'Stand near a friendly settlement flag with clear, explored ground beside it.'));
  const previous=d.guardPick;
  d.guardPick={by:idOf(p),until:t(s,h,1)};
  const order=guardClick(s,p,d,{op:'guardMove',allGuards:true,x:at.x,y:at.y},h);
  if(previous)d.guardPick=previous;else delete d.guardPick;
  return finish(order.ok?answer(true,'The War Advisor and escort are moving to defend the flag.'):order);
 }
 if(op==='musterInvite')return finish(musterRequest(s,p,a,h));
 if(op==='musterStart')return finish(musterStart(s,p,h));
 if(op==='campAssign')return finish(assignFieldCampStaff(s,p,d,a,h));
 if(op==='enter'){
  if(s.settlementMuster?.leader===p.id&&s.settlementMuster.phase!=='active')return finish(answer(false,'Form up at least one regiment before entering command mode.'));
  const n=unit(s,d.advisor);
  if(a.id!==d.advisor||!direct(s,p,n,h)||!h.canEnter(s,p))return finish(answer(false,'Speak with your War Advisor in person before entering command mode.'));
  h.stopPlayer(s,p);p.rtsCommandMode=true;p.rtsCommandUntil=Date.now()+25000;
  return finish(answer(true,'Command mode.'));
 }
 if(!rtsPlayerLocked(p)||!d.shoutOnly&&!npc(unit(s,d.advisor)))return finish(answer(false,'Enter command mode with your War Advisor first.'));
 p.rtsCommandUntil=Date.now()+25000;
 if(op==='heartbeat')return finish(answer(true,''));
 if(op==='mark')return finish(spokenMapMark(s,p,d,a,h));
 if(d.shoutOnly)return finish(answer(false,'Your War Advisor has fallen. Use Shout to give orders directly.'));
 const result=applyOrder(s,p,d,a,h);
 return finish(result);
}
function applyOrder(s,p,d,a,h,heard=null){
 const op=a.op,u=own(d.units,a.id),n=unit(s,a.id);
 const validCaptain=!!u&&npc(n)&&!u.guard&&dist(p,n)<=worldRange&&h.known(s,p,n);
 if(op==='promote'||op==='disband'){
  if(!validCaptain)return answer(false,'Select a soldier from your own war party.');
  if(op==='promote'){
   if(u.captain)return answer(false,'This soldier is already a captain.');
   u.captain=true;u.commander=null;resetUnit(s,d,u);
   h.speech(s,n,'I will take command.','talk');
   return answer(true,n.name+' is now a captain.');
  }
  if(!u.captain)return answer(false,'Choose a captain to disband their regiment.');
  h.speech(s,n,'Regiment disbanded. Resume independent orders.','talk');
  for(const m of Object.values(d.units))if(m.commander===u.id){m.commander=null;resetUnit(s,d,m);}
  u.captain=false;resetUnit(s,d,u);
  return answer(true,n.name+' and their soldiers remain available as independent units.');
 }
 const rows=heard??selected(s,p,d,a.ids,h,op!=='assign');
 if(!rows.length)return answer(false,'Select available units in your war party first.');
 if(op==='assign'){
  if(!validCaptain||!u.captain||rows.some(m=>m.captain))return answer(false,'Select ordinary soldiers, then order them to an available captain.');
  if(rows.some(m=>!sameTroopType(s,u.id,m.id)))return answer(false,n.name+' commands '+kindOf(n)+' troops only. Select matching soldiers.');
  const others=Object.values(d.units).filter(m=>m.commander===u.id&&!rows.includes(m)&&npc(unit(s,m.id))&&!m.guard&&sameTroopType(s,u.id,m.id));
  if(others.length+rows.length>companyCap)return answer(false,'That regiment cannot take more soldiers.');
  for(const m of rows)m.commander=u.id;
  const f=u.face??aim(n),list=actorRows(s,d,[...others,...rows,u].map(m=>m.id));
  const ready=relay(s,d,list,h,'Join my regiment. Form up in front of me!');
  allocate(s,d,list,offset(n,f,Math.max(1.35,Math.sqrt(list.length)*.65),0),f,u.formation??'square','move',h,ready,true);
  return answer(true,'Soldiers assigned to '+n.name+'.');
 }
 if(op==='engagement'&&RTS_ENGAGEMENTS.includes(a.value)){
  const ready=heard?s.time:relay(s,d,rows,h,engagementText[a.value]);
  for(const m of rows){delete m.stopPassive;m.pendingEngagement={value:a.value,at:ready};if(ready<=s.time){m.engagement=a.value;delete m.pendingEngagement;}}
  return answer(true,'Engagement: '+a.value+'.');
 }
 if(op==='facing'&&['aim','held','free'].includes(a.value)){
  const pointer=a.value==='held'&&point(a.bearing)?a.bearing:aim(p);
  for(const u of rows){
   const n=unit(s,u.id);
   if(a.value==='free'){delete u.facingMode;delete u.heldFacing;continue;}
   const dir=a.value==='aim'||u.facingMode==='aim'?pointer:
    facingFor(u,p,u.orderedFacing??u.face??aim(n));
   u.facingMode=a.value;
   if(a.value==='held')u.heldFacing={...dir};else delete u.heldFacing;
   storeFacing(u,dir);
   if(!h.musterAttackBusy?.(s,n))h.face(n,dir.x,dir.y);
  }
  return answer(true,a.value==='aim'?'Troops are following your aim.':a.value==='held'?'Troops will keep this heading.':'Troops are using normal facing.');
 }
 if(standardOps.has(op))return applyStandard(s,p,d,a,rows,h,!!heard);
 if(op==='prepareBattle'){
  if(p.inside)return answer(false,'Step outside before setting your battle line.');
  const face=aim(p),used=[copy(p)];
  leaderRanks(s,p,face,rows,(u,n,slot)=>{
   resetUnit(s,d,u);delete u.formationPost;
   u.order='prepareBattle';
   const dir=facingFor(u,p,face),local=rear(p,face,slot);
   storeFacing(u,dir);
   u.point=clearTarget(s,h,dir===face?slot:offset(p,dir,local.j,local.k),dir,used,copy(n));used.push(u.point);
  });
  return answer(true,'Forming up to hold here and fight in range.');
 }
 if(op==='onMe'){
  const face=stride(p);
  for(const m of rows){resetUnit(s,d,m);delete m.formationPost;m.order='onMe';m.relayAt=s.time;storeFacing(m,facingFor(m,p,face));}
  return answer(true,'Forming around the war party leader.');
 }
 const now=center(rows.map(m=>unit(s,m.id))),f=rows[0].orderedFacing??rows[0].face??aim(unit(s,rows[0].id));
 if(op==='formation'&&RTS_FORMATIONS.includes(a.value)){
  const ready=heard?s.time:relay(s,d,rows,h,'Form '+(a.value==='line'?'a line':'a '+a.value)+' on this position!');
  allocate(s,d,rows,inPlacePost(s,d,rows,f),f,a.value,'move',h,ready);
  return answer(true,'Formation: '+a.value+'.');
 }
 if(op!=='order'||!RTS_ORDERS.includes(a.value))return answer(false,'Choose a valid tactical order.');
 const order=a.value,camp=order==='fallback'?h.camp(s,p):null;
 if(order==='fallback'&&!point(camp))return answer(false,'There is no active war campsite to fall back to.');
 if(order==='retreat'&&rows.some(m=>!flagAt(s,unit(s,m.id).flag)))return answer(false,'Each selected soldier needs a settlement to retreat to.');
 const ready=heard?s.time:relay(s,d,rows,h,orderText[order]);
 if(order==='retreat'){
  const homes=new Map();
  for(const m of rows){const key=unit(s,m.id).flag;if(!homes.has(key))homes.set(key,[]);homes.get(key).push(m);}
  for(const [key,list] of homes){const b=flagAt(s,key),spot=h.atBuilding(b);allocate(s,d,list,spot,f,list[0].formation,order,h,ready);}
 }else if(order==='fallback'){
  const base=[camp,camp.center,camp.table,camp.command].find(point);
  if(!base)return answer(false,'The campsite does not have a usable rally point.');
  allocate(s,d,rows,base,f,rows[0].formation,order,h,ready);
 }else if(order==='hold'){
  for(const m of rows)standGround(s,d,m,ready,a.bearing??aim(p));
 }else if(order==='march'){
  const g={id:String(++d.serial),center:now,previous:now,face:f,shape:rows[0].formation,order,ready,members:rows.map(m=>m.id)};
  d.groups[g.id]=g;
  for(const m of rows){const n=unit(s,m.id);resetUnit(s,d,m);m.slot=rear(now,f,n);m.group=g.id;m.order=order;m.face=f;m.relayAt=ready;}
 }else{
  for(const m of rows){const n=unit(s,m.id);const bearing=facingFor(m,p,m.orderedFacing??m.face??aim(n));resetUnit(s,d,m);m.face=bearing;m.charge={heading:m.face,point:offset(n,m.face,6,0),origin:copy(n)};m.order='charge';m.relayAt=ready;}
 }
 return answer(true,'Order: '+order+'.');
}

const standardOps=new Set(['move','attack','attackMove','patrol','follow','stop','chargeAt','volley']);
const groundOps=new Set(['move','attackMove','patrol']);
const queueLimit=8,targetRange=44,maxCommandTargets=96;
const standardText={
 move:'Company, move to the marked position!',
 attack:'Company, focus on the marked enemy!',
 attackMove:'Company, advance and fight along the route!',
 patrol:'Company, patrol between the marked points!',
 follow:'Company, escort the marked ally!',
 chargeAt:'Charge in the marked direction!',
 stop:'Company, stop. Await orders.'
};
const standardDone={move:'Movement ordered.',attack:'Focus attack ordered.',attackMove:'Attack-move ordered.',patrol:'Patrol ordered. They will walk the route repeatedly.',follow:'Escort ordered.',chargeAt:'Charge ordered.'};
function commandTarget(s,p,id,h,visible=true){
 if(typeof id!=='string'||!id||id.length>180)return null;
 const n=actor(s,id)??h.structure?.(s,id);
 if(!point(n)||visible&&dist(p,n)>targetRange)return null;
 const kind=h.targetKind?.(s,p,n,visible);
 return ['hostile','ally','structure'].includes(kind)?{n,kind}:null;
}
function targetRows(s,p,h){
 const all=h.targetCandidates?.(s,p,targetRange)??[],seen=new Set(),rows=[];
 for(const n of all){
  if(rows.length>=maxCommandTargets)break;
  if(!n?.id||seen.has(n.id)||!point(n)||dist(p,n)>targetRange)continue;
  seen.add(n.id);
  const kind=h.targetKind?.(s,p,n,true);
  if(kind)rows.push({id:n.id,kind,x:n.x,y:n.y});
 }
 return rows;
}
function publicOrder(o,targets){
 if(!o)return null;
 if(groundOps.has(o.op)||o.op==='chargeAt')return {op:o.op,x:o.x,y:o.y};
 const visible=o.target&&targets.get(o.target);
 return visible?{op:o.op,target:o.target,x:visible.x,y:visible.y}:{op:o.op};
}
function activeOrder(u,targets){
 if(u.command)return publicOrder(u.command,targets);
 if(u.order==='hold'||!u.order)return null;
 return point(u.point)?{op:u.order,x:u.point.x,y:u.point.y}:{op:u.order};
}
function hasEscortCycle(d,ids,first){
 const seen=new Set();
 const stack=[first];
 while(stack.length){
  const id=stack.pop();
  if(ids.has(id))return true;
  if(seen.has(id))continue;
  seen.add(id);
  const u=own(d.units,id);
  if(u?.command?.op==='follow')stack.push(u.command.target);
  for(const q of u?.queue??[])if(q.op==='follow')stack.push(q.target);
 }
 return false;
}
function beginStandard(s,d,list,h){
 if(!list.length)return;
 const cue=list[0].q,ready=cue.spoken?s.time:relay(s,d,list.map(row=>row.u),h,standardText[cue.op]),used=[];
 for(const {u,q} of list){
  const n=unit(s,u.id);if(!npc(n))continue;
  resetUnit(s,d,u,true,true);
  if(q.op==='chargeAt'){
   u.face=q.face;u.order='charge';u.relayAt=ready;
   u.charge={heading:q.face,point:offset(n,q.face,6,0),origin:copy(n)};continue;
  }
  u.command={...q,started:s.time,origin:copy(n),progress:s.time,watchAt:0};
  u.order=q.op;u.relayAt=ready;u.face=q.face;
  if(groundOps.has(q.op)){
   // An explicit map facing supersedes an older lock, but a plain move
   // or queued formation change never does.
   if(q.explicitFacing&&u.facingMode){u.facingMode='held';u.heldFacing={...q.face};}
   rememberFormation(u,q.face,{x:q.x,y:q.y,id:q.batch,shape:q.shape??u.formation??'square'});
   const goal=offset(q,q.face,q.slot.j,q.slot.k);
   u.point=clearTarget(s,h,goal,q.face,used,copy(n));used.push(u.point);
   u.command.finish=copy(u.point);
   u.command.patrolLeg=0;
  }else{
   u.point=q.lastSeen??copy(n);
   u.command.seenAt=s.time;
  }
 }
}
function queuedReady(s,d,u){
 if(u.volley||u.command||u.relayAt>s.time)return false;
 if(u.order==='hold')return true;
 if(u.order==='march'||u.order==='charge'){
  const n=unit(s,u.id),q=u.order==='march'?u.point:u.charge?.point;
  return !q||dist(q,n)<.34;
 }
 return false;
}
function pumpStandardOrders(s,d,h){
 const ready=new Map(),wait=new Set();
 for(const u of Object.values(d.units)){
  if(u.guard||u.campDuty||!npc(unit(s,u.id))||!u.queue?.length)continue;
  for(const [index,q] of u.queue.entries()){
   if(index||!queuedReady(s,d,u)){wait.add(q.batch);continue;}
   if(!ready.has(q.batch))ready.set(q.batch,[]);
   ready.get(q.batch).push({u,q});
  }
 }
 for(const [batch,list] of ready)if(!wait.has(batch)){
  for(const {u} of list){u.queue.shift();if(!u.queue.length)delete u.queue;}
  beginStandard(s,d,list,h);
 }
}
function applyStandard(s,p,d,a,rows,h,spoken=false){
 const op=a.op;
 if(op==='volley')return orderRtsVolley(s,p,d,a,rows,h,spoken);
 if(op==='stop'){
  if(!spoken)relay(s,d,rows,h,standardText.stop);
  for(const u of rows){
   resetUnit(s,d,u);
   delete u.pendingEngagement;u.stopPassive=true;
  }
  return answer(true,'Troops stopped. Previous and queued orders cleared.');
 }
 const lead=rows[0],queued=a.queue===true;
 const prior=(queued?(lead.queue??[]).findLast(o=>groundOps.has(o.op))?.face:null)??lead.orderedFacing??lead.face??aim(unit(s,lead.id));
 let f=a.faceX==null?prior:basis(a.faceX,a.faceY,prior);
 let payload;
 if(groundOps.has(op)){
  if(!permittedPoint(a,p)||!h.clear(s,a.x,a.y)||h.destinationKnown&&!h.destinationKnown(s,p,a))
   return answer(false,'Choose reachable, explored ground within command range.');
  if((a.faceX!=null||a.faceY!=null)&&(!Number.isFinite(a.faceX)||!Number.isFinite(a.faceY)))return answer(false,'Choose a valid direction.');
  payload={x:a.x,y:a.y,explicitFacing:a.faceX!=null&&a.faceY!=null&&Math.hypot(a.faceX,a.faceY)>.005};
 }else{
  const target=commandTarget(s,p,a.target,h);
  if(!target||op==='chargeAt'&&target.kind!=='hostile'||op==='attack'&&target.kind==='ally'||op==='follow'&&target.kind!=='ally')
   return answer(false,op==='chargeAt'?'Choose a visible hostile unit.':op==='attack'?'Choose a visible hostile unit or structure.':'Choose a visible allied character.');
  if(op==='follow'&&hasEscortCycle(d,new Set(rows.map(u=>u.id)),target.n.id))
   return answer(false,'A unit cannot escort itself or a group already following it.');
  if(op==='chargeAt'){
   const at=center(rows.map(u=>unit(s,u.id)));
   f=basis(target.n.x-at.x,target.n.y-at.y,stride(p,f));payload=copy(target.n);
  }else payload={target:target.n.id,lastSeen:copy(target.n),targetKind:target.kind};
 }
 const queue=a.queue===true;
 if(queue&&rows.some(u=>(u.queue?.length??0)>=queueLimit))return answer(false,'A unit can queue up to '+queueLimit+' orders.');
 const shape=(queue?(lead.queue??[]).findLast(o=>groundOps.has(o.op))?.shape:null)??lead.formation??'square';
 const form=groundOps.has(op)||op==='follow'?facingSlots(s,rows,shape):rtsLayout(shape,rows.length),batch=String(++d.serial);
 const rearSpace=Math.max(1.2,...form.map(q=>q.j+1.2));
 const list=rows.map((u,i)=>({u,q:{op,batch,face:f,shape,spoken,slot:op==='follow'?{j:form[i].j-rearSpace,k:form[i].k}:form[i],...payload}}));
 if(queue&&(!rows.every(u=>queuedReady(s,d,u)&&!u.queue?.length))){
  for(const {u,q} of list)(u.queue??=[]).push(q);
  return answer(true,'Added '+(op==='attackMove'?'attack-move':op)+' to the order queue.');
 }
 if(!queue)for(const u of rows)delete u.queue;
 beginStandard(s,d,list,h);
 return answer(true,standardDone[op]);
}
function orderRtsVolley(s,p,d,a,rows,h,spoken){
 if(!h.volley)return answer(false,'Volley is unavailable in this realm.');
 if(a.queue===true)return answer(false,'Volley is an immediate call; give it without queueing.');
 const mark=commandTarget(s,p,a.target,h);
 if(mark?.kind!=='hostile')return answer(false,'Choose a visible hostile unit for the volley.');
 const ranged=rows.filter(u=>kindOf(unit(s,u.id))==='ranged');
 if(!ranged.length)return answer(false,'Only ranged troops can fire a volley.');
 const ready=(spoken?s.time:relay(s,d,ranged,h,'Ranged troops, ready for a volley!'))+h.beat*.75;
 for(const u of ranged)u.volley={target:mark.n.id,life:idOf(mark.n),ready,sender:p.id,by:idOf(p)};
 return answer(true,'Volley called for '+ranged.length+(ranged.length===1?' ranged troop.':' ranged troops.'));
}
function tickRtsVolley(s,d,u,h,n){
 const q=u.volley;if(!q)return false;
 const sender=Object.values(s.players??{}).find(p=>p.id===q.sender);
 const mark=sender&&idOf(sender)===q.by&&controls(s,d,sender,h)?commandTarget(s,sender,q.target,h,false):null;
 if(mark?.kind!=='hostile'||idOf(mark.n)!==q.life||kindOf(n)!=='ranged'){delete u.volley;return false;}
 // A single shared firing tick. Units hold their formation and do not
 // replace a volley with an attack on unseen targets or chase the mark.
 if(s.time+1e-7<q.ready)return true;
 delete u.volley;
 if(!h.musterAttackBusy(s,n)&&h.isEnemyOf(s,n,mark.n)&&h.sameRoom(s,n,mark.n))h.volley?.(s,n,mark.n);
 return true;
}
function completeStandard(s,d,u){
 resetUnit(s,d,u,true,true);
}
function oldestCombat(s,h,n,o,reach,radius){
 if(!live(o)||o===n||dist(n,o)>radius||!h.isEnemyOf(s,n,o)||!h.sameRoom(s,n,o))return false;
 return h.reactionVisible(s,n,o)||dist(n,o)<=reach&&h.escortPerceives?.(s,n,o,radius);
}
function roamTarget(s,p,h,n,u,q,reach){
 const leash=reach+.12;
 const former=actor(s,q.roamId);
 if(oldestCombat(s,h,n,former,reach,leash))return former;
 // Spread threat scans across simulation time rather than checking every frame.
 if(s.time<(q.watchAt??0))return null;
 q.watchAt=s.time+.18;
 const next=threat(s,p,h,n,u,leash);
 q.roamId=next?.id??null;
 return next;
}
function fightStandard(s,h,n,foe,dt,reach,chase){
 if(!foe)return false;
 const striking=h.musterAttackBusy(s,n)||h.musterStrike(s,n,foe);
 if(chase&&!striking&&dist(n,foe)>Math.max(.48,reach*.77)){
  const dir=basis(n.x-foe.x,n.y-foe.y,{x:-.8,y:.6});
  const near=offset(foe,dir,Math.max(.40,reach*.61),0);
  doWalk(s,h,n,h.clear(s,near.x,near.y)?near:foe,dt,null,true);
 }
 return !!(striking||chase);
}
// A formation intercept temporarily suspends movement, not the assigned
// slot, heading, command queue, or regiment. Limit pursuit to the local
// fight; troops then resume their original orders without another call.
function formationEncounter(s,p,h,n,u,slot,dt,reach,personal,face=null){
 if(!point(slot))return false;
 const leash=Math.min(16,Math.max(4.8,reach+2)),notice=Math.min(leash,Math.max(2.6,reach+.85));
 const q=u.interception??={},former=actor(s,q.target);
 const allowed=(o,base=n)=>dist(base,o)<=leash&&oldestCombat(s,h,n,o,reach,leash);
 let foe=personal&&allowed(personal)?personal:null;
 if(!foe&&(q.target!==q.skip||s.time>=q.skipUntil)&&allowed(former,q.anchor??n))foe=former;
 if(!foe&&s.time>=(q.scan??0)){
  q.scan=s.time+.18;
  foe=threat(s,p,h,n,u,notice,face,s.time<(q.skipUntil??0)?q.skip:null);
 }
 if(!foe){delete q.target;return false;}
 if(q.target!==foe.id){q.target=foe.id;q.progress=s.time;q.anchor=q.from=copy(n);}
 const striking=h.musterAttackBusy(s,n)||h.musterStrike(s,n,foe);
 if(striking){q.progress=s.time;return true;}
 if(dist(n,foe)<=Math.max(.34,reach*.77)){q.progress=s.time;return true;}
 if(dist(n,q.from)>.17){q.from=copy(n);q.progress=s.time;}
 if(s.time-q.progress>6){
  q.skip=foe.id;q.skipUntil=s.time+1.1;delete q.target;return false;
 }
 const outward=basis(n.x-foe.x,n.y-foe.y,{x:-1,y:0}),near=offset(foe,outward,Math.max(.28,reach*.62),0);
 doWalk(s,h,n,h.clear(s,near.x,near.y)?near:foe,dt,null,true);
 return true;
}
function waypointStalled(s,q,n,goal){
 const gap=dist(n,goal);
 // Compare progress by actual stride as paths may have to go around water
 // or friendly walls and temporarily increase the straight-line gap.
 if(!q.walkAt||dist(n,q.walkAt)>.22){q.walkAt=copy(n);q.progress=s.time;}
 return !point(goal)||s.time-q.progress>24&&gap>.24;
}
function approachRemembered(s,h,n,q,dt){
 return doWalk(s,h,n,q.lastSeen,dt)||waypointStalled(s,q,n,q.lastSeen)||s.time-q.seenAt>35;
}
function tickStandard(s,p,d,u,h,n,dt,personal){
 const q=u.command,op=q.op,reach=h.engagementReach(s,n);
 if(u.relayAt>s.time){if(personal)fightStandard(s,h,n,personal,dt,reach,false);return;}
 if(op==='attack'){
  const mark=commandTarget(s,p,q.target,h,false);
  if(!mark||mark.kind!==q.targetKind){completeStandard(s,d,u);return;}
  if(mark.kind==='structure'){
   if(personal)fightStandard(s,h,n,personal,dt,reach,false);
   const result=h.stepStructure?.(s,p,n,mark.n,dt);
   if(result==='done'||result!=='engaged'&&waypointStalled(s,q,n,q.lastSeen))completeStandard(s,d,u);
   return;
  }
  if(oldestCombat(s,h,n,mark.n,reach,Math.max(18,reach+.6))){
   q.lastSeen=copy(mark.n);q.seenAt=s.time;
   if(!personal||personal===mark.n)fightStandard(s,h,n,mark.n,dt,reach,true);
   else{
    fightStandard(s,h,n,personal,dt,reach,false);
    if(dist(n,mark.n)>reach*.83)doWalk(s,h,n,q.lastSeen,dt);
   }
   return;
  }
  if(personal)fightStandard(s,h,n,personal,dt,reach,false);
  if(approachRemembered(s,h,n,q,dt)&&s.time-q.seenAt>.9)completeStandard(s,d,u);
  return;
 }
 if(op==='follow'){
  const mark=commandTarget(s,p,q.target,h,false);
  if(!mark||mark.kind!=='ally'){completeStandard(s,d,u);return;}
  const a=mark.n,visible=h.unitCanFollow?.(s,n,a)??h.sameRoom(s,n,a);
  if(visible){
   const prior=q.lastSeen,last=q.followHeading??aim(a);
   q.followHeading=basis(a.x-prior.x,a.y-prior.y,last);q.lastSeen=copy(a);q.seenAt=s.time;
   const to=offset(a,q.followHeading,q.slot.j,q.slot.k);
   u.point=clearTarget(s,h,to,q.followHeading,[],q.lastSeen);
  }
  const foe=personal??roamTarget(s,p,h,n,u,q,reach);
  if(foe&&oldestCombat(s,h,n,foe,reach,reach+.12)){fightStandard(s,h,n,foe,dt,reach,false);return;}
  const arrived=doWalk(s,h,n,visible?u.point:q.lastSeen,dt,facingFor(u,p,q.followHeading),dist(n,u.point)>2.7);
  if(!visible&&(s.time-q.seenAt>8||arrived&&s.time-q.seenAt>1.25)||arrived&&u.queue?.length)completeStandard(s,d,u);
  return;
 }
 if(op==='move'||op==='attackMove'){
  if(formationEncounter(s,p,h,n,u,u.point,dt,reach,personal)){
   // Fighting time does not count as a failed waypoint approach.
   q.walkAt=copy(n);q.progress=s.time;return;
  }
 }else{
  const foe=personal??roamTarget(s,p,h,n,u,q,reach);
  if(foe&&oldestCombat(s,h,n,foe,reach,reach+.12)){fightStandard(s,h,n,foe,dt,reach,false);return;}
 }
 const arrived=doWalk(s,h,n,u.point,dt,u.face);
 if(!arrived&&!waypointStalled(s,q,n,u.point))return;
 if(op==='patrol'){
  // With later queued work, complete the current leg before handing off.
  // Otherwise patrol between the original post and the requested endpoint.
  if(u.queue?.length||!arrived){completeStandard(s,d,u);return;}
  if(dist(q.origin,q.finish)<.3){completeStandard(s,d,u);return;}
  q.patrolLeg=1-q.patrolLeg;
  u.point=copy(q.patrolLeg?q.origin:q.finish);
  q.progress=s.time;
 }else completeStandard(s,d,u);
}

const kindAliases={melee:'melee',infantry:'melee',swordsmen:'melee',range:'ranged',ranged:'ranged',archer:'ranged',archers:'ranged',bowmen:'ranged',crossbows:'ranged',magic:'magic',mage:'magic',mages:'magic',caster:'magic',casters:'magic'};
const sayToken=v=>String(v??'').trim().toLowerCase().replace(/[.!?]+$/u,'');
const kindOf=n=>kindAliases[sayToken(fieldKind(n))]??fieldKind(n);
function addressOf(phrase){
 const norm=sayToken(phrase);
 if(/^(all|all troops|whole war party|entire army|everyone)$/.test(norm))return {all:true,label:'All troops'};
 const pieces=norm.replace(/\band\b/g,',').split(/\s*[,;+&]\s*/u).filter(Boolean),numbers=[],types=[];
 if(!pieces.length||pieces.length>48)return null;
 let started=false;
 for(const bit of pieces){
  const m=/^(?:captains?\s*(?:#\s*)?)?(\d{1,7})$/u.exec(bit);
  if(m&&(/^captains?/.test(bit)||started)){
   if(+m[1]<1)return null;
   started=true;numbers.push(+m[1]);continue;
  }
  const type=kindAliases[bit.replace(/ (?:units|troops|regiments)$/u,'')];
  if(!type)return null;
  types.push(type);
 }
 const ns=[...new Set(numbers)],ks=[...new Set(types)];
 return {numbers:ns,types:ks,label:[ns.length?'Captain '+ns.join(', '):'',...ks.map(x=>x[0].toUpperCase()+x.slice(1))].filter(Boolean).join(' + ')};
}
function spokenOrder(phrase){
 const q=sayToken(phrase);
 if(q==='face this way')return {op:'facing',value:'aim',phrase:'Face this way'};
 if(q==='hold facing')return {op:'facing',value:'held',phrase:'Hold facing'};
 if(q==='free facing')return {op:'facing',value:'free',phrase:'Free facing'};
 if(q==='march'||q==='form up for march')return {op:'order',value:'march',phrase:'March'};
 if(q==='advance in formation'||q==='advance')return {op:'order',value:'march',phrase:'Advance in formation'};
 if(q==='hold'||q==='hold ground'||q==='hold position')return {op:'order',value:'hold',phrase:'Hold'};
 if(q==='prepare for battle'||q==='form up for battle')return {op:'prepareBattle',phrase:'Prepare for battle'};
 if(q==='on me'||q==='form on me'||q==='form up on me')return {op:'onMe',phrase:'On me'};
 if(q==='charge')return {op:'order',value:'charge',phrase:'Charge'};
 if(q==='fall back'||q==='fallback'||q==='back to camp')return {op:'order',value:'fallback',phrase:'Fall back'};
 if(q==='retreat'||q==='return to settlement')return {op:'order',value:'retreat',phrase:'Retreat'};
 if(q==='stop'||q==='halt')return {op:'stop',phrase:'Stop'};
 if(q==='move'||q==='attack-move'||q==='attack move')return {map:'move',phrase:'Move to the marked position'};
 if(q==='patrol')return {map:'patrol',phrase:'Patrol between the marked points'};
 if(q==='follow'||q==='escort')return {map:'follow',phrase:'Escort the marked ally'};
 if(q==='volley'||q==='fire a volley')return {map:'volley',phrase:'Fire a volley at the marked enemy'};
 if(q==='focus attack'||q==='focus fire')return {map:'attack',phrase:'Attack the marked target'};
 const shape=q.replace(/^form(?:ation)?\s+(?:a\s+)?/,'');
 if(RTS_FORMATIONS.includes(shape))return {op:'formation',value:shape,phrase:'Form '+shape};
 const value=q==='engage in place'?'hold':q.replace(/^engagement(?: rules?)?\s+/,'');
 if(RTS_ENGAGEMENTS.includes(value))return {op:'engagement',value,phrase:value==='hold'?'Engage in place':value[0].toUpperCase()+value.slice(1)};
 return null;
}
const hears=(s,l,n,voice,h)=>(npc(l)||live(l)&&l.warGovernor)&&point(n)&&(h.hearsOrder?.(s,l,n,voice)??(dist(l,n)<=(voice==='shout'?22:12)&&h.sameRoom(s,l,n)));
const voices=(s,d)=>Object.values(d.units).filter(u=>!u.guard&&!u.campDuty&&npc(unit(s,u.id)));
const guardArmed=(s,p,d)=>d.guardPick?.by===idOf(p)&&(d.guardPick.selected===true||d.guardPick.until>s.time);
const guardKing=(s,p,d,h)=>controls(s,d,p,h)&&p===follows(s,d)&&h.isRuler(s,p,d.id)&&npc(unit(s,d.advisor));
const guardTarget=(s,p,n,h)=>live(n)&&n!==p&&!n.child&&h.guardTargetVisible?.(s,p,n)===true;
function guardClick(s,p,d,a,h){
 if(!guardKing(s,p,d,h))return answer(false,'Only the faction king can give personal guard orders.');
 if(a.op==='guardCancel'){delete d.guardPick;return answer(true,'Guard target selection cancelled.');}
 if(!guardArmed(s,p,d))return answer(false,'Shout "Guards!" to choose a target first.');
 if(a.op==='guardMove'){
  if(d.guardOrder?.mode==='jail')return answer(false,'The escort is delivering a prisoner.');
  if(!permittedPoint(a,p)||dist(p,a)>26||!h.clear(s,a.x,a.y)||h.destinationKnown&&!h.destinationKnown(s,p,a))
   return answer(false,'Choose reachable, explored ground near the king.');
  const ids=new Set(Array.isArray(a.ids)?a.ids.slice(0,64):[]),members=(d.escort?.members??[]).map(id=>unit(s,id))
   .filter(n=>npc(n)&&d.units[n.id]?.guard&&(a.allGuards===true||ids.has(n.id)&&dist(p,n)<=26&&h.known(s,p,n)));
  if(!members.length)return answer(false,'Select your personal guards first.');
  clearGuardOrder(s,p,d,h);
  const posts=d.guardPosts??={},used=[];
  const explicit=Number.isFinite(a.faceX)&&Number.isFinite(a.faceY)&&Math.hypot(a.faceX,a.faceY)>.005;
  let i=0;
  for(const n of members){
   const face=explicit?basis(a.faceX,a.faceY):posts[n.id]?.face??aim(n), exact=offset(a,face,0,(i++-(members.length-1)/2)*.9);
   const at=clearTarget(s,h,exact,face,used,copy(n));used.push(at);posts[n.id]={at,face};
  }
  h.speech(s,unit(s,d.advisor),'Guards, take your posts!','shout');
  return answer(true,'Selected guards moving to their posts.');
 }
 const n=actor(s,a.target);
 if(!guardTarget(s,p,n,h)||d.units[n.id]?.guard)return answer(false,'Choose a visible person within reach of your escort.');
 if(!['arrest','attack'].includes(a.mode))return answer(false,'Choose arrest or attack.');
 if(a.mode==='attack'&&!h.guardAttackAllowed?.(s,p,n))return answer(false,'Your guards will not attack a party ally or someone under a truce.');
 const prior=d.guardOrder;
 if(prior?.mode==='jail')return answer(false,'Your guards are already delivering a prisoner.');
 if(a.mode==='arrest'&&prior?.mode==='arrest'&&prior.target===n.id&&prior.life===idOf(n)){
  if(!prior.held)return answer(false,'Wait for your guards to surround the target.');
  if(!d.guardPick.jailReady)return answer(false,'Shout "Guards!" again before ordering the escort to jail.');
  const result=h.startJailEscort?.(s,p,n);
  if(!result?.ok)return answer(false,result?.message??'No staffed jail can take this prisoner.');
  prior.mode='jail';prior.booking=result.booking;d.guardPick.jailReady=false;
  h.speech(s,unit(s,d.advisor),'Take the prisoner to jail!','shout');
  return answer(true,result.message??'The escort is taking the prisoner to jail.');
 }
 clearGuardOrder(s,p,d,h);delete d.guardPosts;d.guardPick.jailReady=false;
 d.guardOrder={king:p.id,target:n.id,life:idOf(n),mode:a.mode,until:t(s,h,a.mode==='attack'?35:90)};
 h.speech(s,unit(s,d.advisor),a.mode==='attack'?'Guards, engage that target!':'Surround them. Weapons ready, but wait for the king\'s word.','shout');
 return answer(true,a.mode==='attack'?'Your guard regiment is attacking.':'Your guard regiment will surround the target and await your command.');
}
function guardSpeech(s,p,d,phrase,voice,h){
 if(!d||!guardKing(s,p,d,h))return null;
 if(/^guards[, ]+regroup$/iu.test(phrase))return answer(false,'Shout "Guards" first, then say "Regroup" separately.');
  if(/^regroup$/iu.test(phrase)){
   if(!guardArmed(s,p,d)||!d.guardPick.selected)return answer(false,'Shout "Guards" to select your escort before saying "Regroup".');
  delete d.guardPick;delete d.guardPosts;clearGuardOrder(s,p,d,h);
  if(d.escort)delete d.escort.escortClaims;
  h.speech(s,unit(s,d.advisor),'Guards, regroup around the king!','shout');
  return answer(true,'All guards are returning to follow and protect you.');
 }
 if(/^guards[, ]+stand down$/iu.test(phrase)){
  delete d.guardPick;delete d.guardPosts;clearGuardOrder(s,p,d,h);h.speech(s,unit(s,d.advisor),'Guards, stand down. Back to the king!','shout');
  return answer(true,'Your guards are returning to you.');
 }
 if(!/^(?:guards[, ]+)?attack$/iu.test(phrase)||d.guardOrder?.mode!=='arrest')return null;
 const n=actor(s,d.guardOrder.target);
 if(!n||idOf(n)!==d.guardOrder.life||!guardTarget(s,p,n,h)||!h.guardAttackAllowed?.(s,p,n))
  return answer(false,'That person is no longer a valid target.');
 const selection=d.guardPick;
 if(!guardArmed(s,p,d))d.guardPick={by:idOf(p),until:t(s,h,1)};
 const result=guardClick(s,p,d,{op:'guardTarget',mode:'attack',target:n.id},h);
 if(d.guardPick!==selection)delete d.guardPick;
 return result;
}
function clearGuardOrder(s,p,d,h){
 const q=d.guardOrder,n=q&&actor(s,q.target);
 if(n&&idOf(n)===q.life){
  if(q.mode==='jail')h.cancelJailEscort?.(s,n,q.booking);
  const king=actor(s,q.king)??p;
  if(king)h.clearRoyalDetention?.(s,n,king);
 }
 delete d.guardOrder;
}
// The fixed watch boundary belongs to each guard's designated post, not
// the guard's moving chase position. Keep one target and a short last-seen
// record so sight gaps and weapon reach do not send them back and forth.
function tickRoyalGuardPost(s,p,n,post,dt,h){
 const at=post.at;
 const radius=h.escortRadius?.(s,n)??7.8;
 const within=o=>live(o)&&o!==p&&dist(at,o)<=radius&&
  h.sameRoom(s,at,o)&&h.isEnemyOf(s,n,o)&&h.guardAttackAllowed?.(s,p,o)!==false;
 const detects=o=>h.sameRoom(s,n,o)&&(h.escortPerceives?.(s,n,o,radius)??h.reactionVisible(s,n,o));
 const alarm=reaction(s,h,n);
 let chase=post.pursuit,foe=chase&&actor(s,chase.id);
 if(chase&&(!within(foe)||chase.life!==idOf(foe))){delete post.pursuit;chase=null;foe=null;}
 if(!chase&&radius>0&&(post.scanAt??0)<=s.time){
  post.scanAt=t(s,h,.42);
  foe=within(alarm)?alarm:h.nearCombat(s,at.x,at.y,radius).filter(o=>within(o)&&detects(o))
   .sort((a,b)=>dist(n,a)-dist(n,b)||a.id.localeCompare(b.id))[0];
  if(foe)post.pursuit=chase={id:foe.id,life:idOf(foe),last:copy(foe),until:t(s,h,1.6),approach:false};
 }
 const seen=chase&&detects(foe);
 if(seen){chase.last=copy(foe);chase.until=t(s,h,1.6);}
 if(chase&&(chase.until<=s.time||!seen&&dist(n,chase.last)<.32)){delete post.pursuit;chase=null;}
 const reach=Math.max(.55,h.escortReach?.(s,n)??h.engagementReach(s,n));
 if(h.musterAttackBusy(s,n))return;
 if(alarm&&dist(n,alarm)<=h.engagementReach(s,n)+.12&&h.guardAttackAllowed?.(s,p,alarm)!==false&&h.musterStrike(s,n,alarm))return;
 if(chase){
  const target=seen?foe:chase.last,gap=dist(n,target);
  if(seen&&h.musterStrike(s,n,foe))return;
  if(gap>(chase.approach?reach*.87:reach+.16)||!seen&&gap>.35){
   chase.approach=true;doWalk(s,h,n,target,dt,null,true,4.7);
  }else chase.approach=false;
  return;
 }
 doWalk(s,h,n,at,dt,post.face,null,3.6);
}
function tickGuardOrder(s,p,d,escort,members,dt,h){
 const q=d.guardOrder,n=q&&actor(s,q.target);
 if(!q)return false;
 if(q.mode==='jail'){
  if(!guardKing(s,p,d,h)||!live(n)||idOf(n)!==q.life){clearGuardOrder(s,p,d,h);return false;}
  const alarm=reaction(s,h,p);
  const escorting=members.filter(m=>{
   const foe=reaction(s,h,m)??alarm;
   if(!foe)return true;
   if(!h.musterAttackBusy(s,m))h.musterStrike(s,m,foe);
   if(dist(m,foe)>h.engagementReach(s,m))doWalk(s,h,m,foe,dt,null,true,4.4);
   return false;
  });
  if(!escorting.length&&members.length)return true;
  const status=h.tickJailEscort?.(s,p,n,q.booking,escorting,dt);
  if(status==='done'){delete d.guardOrder;return false;}
  if(status!=='continue'){clearGuardOrder(s,p,d,h);return false;}
  return true;
 }
 if(!guardKing(s,p,d,h)||!live(n)||idOf(n)!==q.life||q.until<=s.time||
    q.mode==='attack'&&(!guardTarget(s,p,n,h)||!h.guardAttackAllowed?.(s,p,n))){
  clearGuardOrder(s,p,d,h);return false;
 }
 const size=members.length;
 for(const [i,m] of members.entries()){
  const foe=reaction(s,h,m)??reaction(s,h,p);
  if(foe&&dist(m,foe)<=h.engagementReach(s,m)+.2){
   if(!h.musterAttackBusy(s,m))h.musterStrike(s,m,foe);
   continue;
  }
  if(foe){doWalk(s,h,m,foe,dt,null,true,4.4);continue;}
  if(h.musterAttackBusy(s,m))continue;
  if(q.mode==='attack'){
   if(!h.musterStrike(s,m,n)&&dist(m,n)>Math.max(.55,h.engagementReach(s,m)*.72))
    (h.musterWalk??h.walk)(s,m,n,dt,3.5);
   continue;
  }
  const angle=i/Math.max(1,size)*Math.PI*2,row=Math.max(1.3,size*.16);
  const dest=[0,.32,-.32,.66,-.66].map(d=>({x:n.x+Math.cos(angle+d)*row,y:n.y+Math.sin(angle+d)*row,inside:n.inside??null,houseHeight:n.houseHeight??0})).find(pos=>h.guardPost?.(s,n,pos)??h.clear(s,pos.x,pos.y));
  if(dest&&(dist(m,dest)>.28||!h.sameRoom(s,m,dest)))(h.musterWalk??h.walk)(s,m,dest,dt,3.4);
  h.face(m,n.x-m.x,n.y-m.y);
  h.guardReady?.(s,m);
 }
 if(q.mode==='arrest'&&members.filter(m=>h.sameRoom(s,n,m)&&dist(n,m)<=2.1).length>=Math.min(2,size)&&size){
  q.held=true;h.setRoyalDetention?.(s,n,p,q.until);
 }
 return true;
}
const clearVoice=d=>{delete d.voiceAddress;delete d.voiceWave;delete d.voiceMap;delete d.voiceFeedback;};
function syncAdvisorLoss(s,d,h){
 if(!d.advisor)return;
 const id=d.advisor,n=unit(s,id);
 // Being downed and able to recover is not a death or a change of office.
 if(n&&!n.dead&&!n.buried&&(n.rescue||n.hp>0))return;
 const addressed=d.voiceAddress??(d.voiceWave?.selector?{by:d.voiceWave.by,label:d.voiceWave.selector.label,ack:[]}:null);
 delete d.guardPick;delete d.guardPosts;clearGuardOrder(s,follows(s,d),d,h);
 d.advisor=null;d.shoutOnly=true;delete d.escort;delete d.chain;clearVoice(d);
 if(addressed)d.voiceAddress=addressed;
 // Survivors of the personal escort rejoin the field party; other
 // regiments retain the orders and positions they already had.
 for(const u of Object.values(d.units))if(u.guard){
  delete u.guard;
  if(u.commander===id)u.commander=null;
  if(u.id!==id)resetUnit(s,d,u);
 }
 release(s,d,id);
}
const directHearers=(s,d,p,h)=>voices(s,d).filter(u=>hears(s,unit(s,u.id),p,'shout',h)).map(u=>u.id);
function feedback(s,d,p,h,message){d.voiceFeedback={by:idOf(p),message,until:t(s,h,6)};}
function scopeMatches(d,s,u,a){
 if(!a||a.all)return true;
 const cap=u.captain?u:own(d.units,u.commander);
 return (!!cap&&cap.captain&&sameTroopType(s,cap.id,u.id)&&a.numbers.includes(cap.number))||a.types.includes(kindOf(unit(s,u.id)));
}
function relayVoice(s,d,p,h,{selector=null,order=null,scope=null,heard=null}){
 delete d.voiceFeedback;
 const direct=!!d.shoutOnly;
 d.voiceWave={by:idOf(p),sender:p.id,advisor:d.advisor,direct,selector,order,scope,at:s.time,front:[],sent:[],heard:direct?(heard??directHearers(s,d,p,h)):[]};
}
function tickVoice(s,d,leader,h){
 const q=d.voiceWave;if(!q)return;
 const p=leader.id===q.sender?leader:Object.values(s.players??{}).find(n=>n.id===q.sender);
 if(!p||idOf(p)!==q.by||!controls(s,d,p,h)||(q.direct?!d.shoutOnly:q.advisor!==d.advisor||!npc(unit(s,q.advisor)))){
  delete d.voiceWave;return;
 }
 if(s.time+1e-7<q.at)return;
 const all=q.order?.op==='breakParty'?Object.values(d.breakup?.companies??{}).map(r=>({id:r.id,speaker:r.cap??r.members[0],captain:true})):voices(s,d),caps=all.filter(u=>u.captain),text=(q.selector?.label??q.order.phrase)+'!';
 if(!q.direct&&!q.sent.length){
  q.front=[q.advisor];q.at=t(s,h,.43);
  h.speech(s,unit(s,q.advisor),text,'shout');q.sent.push(q.advisor);return;
 }
 if(!q.direct&&q.front.length){
  const frontier=q.front.map(id=>unit(s,id)).filter(live),heard=new Set(q.heard),sent=new Set(q.sent);
  for(const u of all)if(!heard.has(u.id)&&frontier.some(n=>hears(s,unit(s,u.speaker??u.id),n,'shout',h)))heard.add(u.id);
  const next=[];
  for(const u of caps)if(heard.has(u.id)&&!sent.has(u.id)){
   h.speech(s,unit(s,u.speaker??u.id),text,'shout');next.push(u.speaker??u.id);sent.add(u.id);
  }
  q.front=next;q.sent=[...sent];q.heard=[...heard];q.at=t(s,h,next.length?.43:.12);return;
 }
 if(q.selector){
  const captainNumbersHeard=new Set(caps.filter(u=>q.heard.includes(u.id)).map(u=>u.number));
  const address={...q.selector,numbers:q.selector.numbers?.filter(num=>captainNumbersHeard.has(num))};
  const hit=all.filter(u=>q.heard.includes(u.id)&&scopeMatches(d,s,u,address));
  if(!hit.length){d.voiceAddress={by:q.by,label:q.selector.label,ack:[]};feedback(s,d,p,h,'Nobody matching '+q.selector.label+' heard the call. Call again or say “All troops”.');delete d.voiceWave;return;}
  const announced=new Set(hit.flatMap(u=>u.captain?[u.id]:u.commander?[u.commander]:[]));
  for(const u of caps)if(announced.has(u.id)&&q.heard.includes(u.id))h.speech(s,unit(s,u.id),'SIR!','shout');
  const ack=q.selector.all?null:{...q.selector,by:q.by,ack:hit.map(u=>u.id)};
  if(ack)d.voiceAddress=ack;else delete d.voiceAddress;
  feedback(s,d,p,h,q.selector.label+' answered. Give your order.');
 }else{
  if(q.order.op==='breakParty'){
   if(d.breakup){for(const id of q.heard)ackBreakup(s,d,id,h);d.breakup.relayDone=true;}
   delete d.voiceWave;return;
  }
  const reached=all.filter(u=>q.heard.includes(u.id)&&(!q.scope?.ack||q.scope.ack.includes(u.id)));
  if(!reached.length){feedback(s,d,p,h,'No addressed troops heard that order.');delete d.voiceWave;return;}
  const rows=actorRows(s,d,reached.map(u=>u.id)),order=q.order;
  const result=order.fieldFollow?followOrder(s,d,p,h,rows,order):applyOrder(s,p,d,order,h,rows);
  feedback(s,d,p,h,result.ok&&!['facing','volley'].includes(order.op)?'Order received by '+rows.length+(rows.length===1?' troop.':' troops.'):result.message);
 }
 delete d.voiceWave;
}
function followOrder(s,d,p,h,rows,{value,bearing}){
 const old=d.followOffsets??{};
 if(value==='march'&&!Object.keys(old).length){d.followHeading=stride(p,aim(p));rearMarch.delete(d);}
 for(const u of rows){
  if(value==='march'){resetUnit(s,d,u);delete u.formationPost;old[u.id]=true;}
  else standGround(s,d,u,s.time,bearing);
 }
 d.followOffsets=old;d.follow=Object.keys(old).length>0;
 return answer(true,'Order received.');
}
function advisorHears(s,p,d,voice,h){return hears(s,unit(s,d.advisor),p,voice,h);}
function spokenMapMark(s,p,d,a,h){
 const mark=d.voiceMap;
 if(!mark||mark.by!==idOf(p)||mark.until<=s.time)return answer(false,'Say a map order before marking its destination.');
 if(d.voiceWave)return answer(false,'Wait for the current shout relay to finish.');
 if(mark.op==='volley'&&a.queue===true)return answer(false,'Volley is an immediate call; mark it without queueing.');
 if(d.shoutOnly?mark.voice!=='shout':!advisorHears(s,p,d,mark.voice,h))return answer(false,d.shoutOnly?'Shout a new map order before marking its destination.':'Your War Advisor cannot hear you here.');
 const op=mark.op;
 if(groundOps.has(op)){
  if(!permittedPoint(a,p)||!h.clear(s,a.x,a.y)||h.destinationKnown&&!h.destinationKnown(s,p,a))
   return answer(false,'Choose reachable, explored ground within command range.');
 }else{
  const target=commandTarget(s,p,a.target,h);
  if(!target||op==='volley'&&target.kind!=='hostile'||op==='attack'&&target.kind==='ally'||op==='follow'&&target.kind!=='ally')
   return answer(false,op==='follow'?'Choose a visible ally.':op==='volley'?'Choose a visible hostile unit for the volley.':'Choose a visible enemy or hostile fortification.');
 }
 delete d.voiceMap;
 const face=Number.isFinite(a.faceX)&&Number.isFinite(a.faceY)?{faceX:a.faceX,faceY:a.faceY}:{};
 relayVoice(s,d,p,h,{scope:mark.scope,heard:mark.heard,order:{op,phrase:mark.phrase,x:a.x,y:a.y,target:a.target,queue:a.queue===true,...face}});
 return answer(true,d.shoutOnly?'Giving the marked order to the troops who heard your shout.':'Your War Advisor is relaying the marked order.');
}
// The shout is intentionally separate from the regimental order relay. The
// advisor's escort obeys only its own leader or its currently appointed captain.
export function rtsGuards(s,speaker,text,voice,h){
 if(!rtsEnabled(s)||voice!=='shout'||!live(speaker)||typeof text!=='string'||!/^guards!?$/iu.test(text.trim()))return null;
 const d=speaker.role?party(s,speaker,h):own(s.rts?.factions,speaker.rtsField);
 const p=d&&follows(s,d),cap=d&&unit(s,d.advisor);
 if(!p||!npc(cap)||!d.escort||(speaker.role?speaker!==p||!controls(s,d,p,h):speaker!==cap))return null;
 if(speaker===p&&guardKing(s,p,d,h)){
  if(p.inside)d.escort.indoorCall=p.inside;
  d.guardPick={by:idOf(p),selected:true,jailReady:d.guardOrder?.mode==='arrest'};
  return answer(true,'All personal guards selected. Right-click to move, right-drag to set facing, or say Regroup to return all guards to your escort. Escape closes guard controls.',{guardPick:true});
 }
 if(!p.inside||speaker!==p&&!h.sameRoom(s,p,speaker))return answer(false,'Your guards already protect you outside.');
 d.escort.indoorCall=p.inside;
 return answer(true,'Your guards are coming through the entrance.');
}
export function rtsTalk(s,p,text,voice,h){
 if(!rtsEnabled(s)||!['talk','shout'].includes(voice)||typeof text!=='string'||!live(p))return null;
 const guards=rtsGuards(s,p,text,voice,h);if(guards)return guards;
 const phrase=text.trim().replace(/[.!?]+$/u,'');
 const personalGuardOrder=guardSpeech(s,p,party(s,p,h),phrase,voice,h);if(personalGuardOrder)return personalGuardOrder;
 const appointMatch=/^([^,:]{1,80})[:,]\s*(?:you will be (?:our|my|the) war advisor(?: for (?:our|my|the) faction)?|become (?:our|my|the) war advisor)$/iu.exec(phrase);
 if(appointMatch){
  const n=h.nearCombat(s,p.x,p.y,2.65).find(n=>n.name?.toLowerCase()===appointMatch[1].trim().toLowerCase()&&direct(s,p,n,h));
  return n?rtsAction(s,p,{op:'appoint',id:n.id},h):answer(false,'Speak directly with the captain you want to appoint.');
 }
 const fieldCamp=/^start (?:a )?field camp here$/iu.test(phrase)&&h.startFieldCamp;
 const sapper=/^sappers?[, :]\s*(follow me|stand down|man the engines|advance|hold|attack the siege target)$/iu.exec(phrase);
 const nameOrder=/^([^,:]+)[:,]\s*break (?:the )?war party$/iu.exec(phrase);
 const breakPhrase=/^(?:break|dismiss|disband) (?:the )?war party$/iu.test(phrase)||
  nameOrder&&nameOrder[1].trim().toLowerCase()===unit(s,party(s,p,h)?.advisor)?.name?.toLowerCase();
 const musterPhrase=s.settlementMuster?.leader===p.id&&/^(?:form up|muster(?: the troops)?)$/iu.test(phrase);
 const selector=addressOf(phrase),order=spokenOrder(phrase);
 if(!selector&&!order&&!musterPhrase&&!fieldCamp&&!sapper&&!breakPhrase){
  if(/^captains?\s+[\d#]/i.test(phrase))return answer(false,'Name captain numbers like “Captain 1, 2”, or types like “Melee + ranged”.');
  return null;
 }
 migrate(s,h);enlistMail(s,h);
 const d=party(s,p,h);
 if(!controls(s,d,p,h))return null;
 syncAdvisorLoss(s,d,h);
 if(breakPhrase)return startBreakup(s,p,d,voice,h);
 if(d.breakup)return answer(false,'Your War Advisor is still breaking the war party.');
 if(musterPhrase)return musterStart(s,p,h,voice);
 if(s.settlementMuster?.leader===p.id&&s.settlementMuster.phase!=='active'){
  return answer(false,'Ask your War Advisor to form up the troops first.');
 }
 if(d.shoutOnly&&voice!=='shout')return answer(false,'Your War Advisor has fallen. Switch to Shout to give orders directly.');
 if(!d.shoutOnly&&!advisorHears(s,p,d,voice,h))return answer(false,'Your War Advisor is out of earshot.');
 if(d.voiceWave)return answer(false,'Wait for the captains to finish relaying the call.');
 if(sapper)return h.sapperOrder?.(s,p,sapper[1].toLowerCase())??null;
 const field=voices(s,d);
 if(fieldCamp){
  if(d.shoutOnly&&!directHearers(s,d,p,h).length)return answer(false,'No troops are close enough to hear your shout.');
  const advisor=unit(s,d.advisor),escort=(d.escort?.members??[]).filter(id=>id!==d.advisor).map(id=>unit(s,id)).filter(npc);
  const result=h.startFieldCamp(s,p,field.map(u=>unit(s,u.id)),escort);
  if(result?.ok){
   if(npc(advisor))h.speech(s,advisor,'Start a field camp here! My regiment will raise the command tent!','shout');
   for(const u of field.filter(u=>u.captain&&unit(s,u.id)?.fieldCampDuty))
    h.speech(s,unit(s,u.id),'Break off and gather materials. We are building a field camp!','shout',h.beat*.52);
   for(const u of field)if(unit(s,u.id)?.fieldCampDuty)resetUnit(s,d,u);
  }
  return result?.ok?answer(true,result.message):result;
 }
 if(!field.length)return answer(false,'Gather a war party through the Post Office first.');
 const heard=d.shoutOnly?directHearers(s,d,p,h):null;
 if(heard&&!heard.length){
  if(selector){delete d.voiceMap;d.voiceAddress={by:idOf(p),label:selector.label,ack:[]};}
  return answer(false,'No troops are close enough to hear your shout.');
 }
 captainNumbers(d);
 const by=idOf(p);
 if(selector){
  delete d.voiceMap;delete d.voiceAddress;
  relayVoice(s,d,p,h,{selector,heard});
  return answer(true,'Listen for the captains’ reply before giving the order.');
 }
 const scope=d.voiceAddress?.by===by?d.voiceAddress:null;
 if(scope?.ack?.length===0)return answer(false,'Nobody answered that call. Address troops again or say “All troops”.');
 if(order.map){
  if(!rtsPlayerLocked(p))return answer(false,'Enter Command mode to mark an order on the map.');
  d.voiceMap={by,op:order.map,phrase:order.phrase,scope,voice,heard,until:t(s,h,30)};
  return answer(true,order.map==='follow'?'Click an ally to escort.':order.map==='attack'?'Click the enemy or fortification to attack.':order.map==='volley'?'Click a visible hostile unit for the volley.':'Click the position to mark.',{mapOrder:order.map});
 }
 delete d.voiceMap;
 if(order.op==='order'&&(order.value==='hold'||order.value==='march'))
  order.fieldFollow=order.phrase==='March'||order.value==='hold'&&!rtsPlayerLocked(p);
 if(order.op==='facing'&&order.value==='held'||order.op==='order'&&order.value==='hold')order.bearing=aim(p);
 relayVoice(s,d,p,h,{scope,order,heard});
 return answer(true,d.shoutOnly?'Giving '+order.phrase+' to troops who heard your shout.':'Your War Advisor is relaying '+order.phrase+'.');
}

function startBreakup(s,p,d,voice,h){
 if(d.breakup)return answer(false,'The captains are already gathering their regiments or on their way home.');
 if(d.shoutOnly?voice!=='shout':!advisorHears(s,p,d,voice,h))return answer(false,d.shoutOnly?'Shout so the captains can hear you.':'Your War Advisor is out of earshot.');
 const muster=s.settlementMuster?.leader===p.id?s.settlementMuster:null;
 const regiments=Object.values(s.director?.royalRegiments??{}),caller=h.postKey?.(p);
 const meetings=Object.values(s.postal?.meetings??{}).filter(m=>caller&&m.war&&m.player===caller&&['travel','atOffice'].includes(m.phase));
 const companies=Object.create(null),ids=Object.create(null);
 const add=(id,cap,home,members,source)=>{
  if(!id||id===d.advisor)return;
  const row=companies[id]??={id,cap,home,source,members:[],stage:'awaiting'};
  for(const n of members)if(n?.id&&!d.units[n.id]?.guard&&!ids[n.id]&&(live(n)||n.rescue)){
   ids[n.id]=id;row.members.push(n.id);
  }
 };
 const field=Object.values(d.units).filter(u=>!u.guard);
 for(const u of field.filter(u=>u.captain||(u.commander&&d.units[u.commander]?.captain))){
  const id=u.captain?u.id:u.commander,n=unit(s,id),r=regiments.find(r=>r.captain===id);
  if(n)add(id,id,r?.flag??n.flag,[unit(s,u.id)],r?.id);
 }
 for(const [id,q] of Object.entries(d.governorCompanies??{})){
  const n=unit(s,id);if(!live(n)||!n.warGovernor)continue;
  add(id,id,q.home??n.flag,q.members.filter(key=>!d.units[key]?.commander||d.units[key].commander===id).map(key=>unit(s,key)),q.source);
 }
 for(const c of muster?.captains??[]){
  const r=muster.requests?.[c.id],cap=unit(s,c.id);
  if(!r||['sent','advisor'].includes(r.phase)||!cap)continue;
  const outfit=regiments.find(r=>r.captain===c.id);
  add(c.id,c.id,outfit?.flag??cap.flag,c.members.map(id=>unit(s,id)),outfit?.id);
 }
 for(const meeting of meetings){
  const n=meeting.captain?.startsWith('n:')&&unit(s,meeting.captain.slice(2));
  if(!live(n)||n.rtsField&&n.rtsField!==d.id)continue;
  const r=regiments.find(r=>r.captain===n.id);
  add(n.id,n.id,r?.flag??n.flag,(r?.members??[n.id]).map(id=>unit(s,id)),r?.id);
 }
 for(const u of field){
  const n=unit(s,u.id);if((!live(n)&&!n?.rescue)||ids[u.id])continue;
  const r=regiments.find(r=>r.id===u.source),captain=unit(s,r?.captain);
  const attached=r&&live(captain)&&companies[captain.id];
  add(attached?captain.id:u.id,attached?captain.id:null,r?.flag??n.flag,[n],r?.id);
 }
 for(const [id,q] of Object.entries(companies))if(!q.members.length)delete companies[id];
 if(!Object.keys(companies).length&&!(muster&&Object.keys(muster.requests??{}).length))
  return answer(false,'There are no field regiments to send home. Your escort remains with you.');
 const heard=d.shoutOnly?Object.values(companies).filter(q=>hears(s,unit(s,q.cap??q.members[0]),p,'shout',h)).map(q=>q.id):null;
 if(heard&&!heard.length)return answer(false,'No captains are close enough to hear your shout.');
 d.breakup={companies,ids,couriers:{},relayDone:false};delete p.rtsCommandMode;delete p.rtsCommandUntil;delete d.followOffsets;d.follow=false;d.groups={};clearVoice(d);
 const requests=new Set(Object.values(muster?.requests??{}).filter(r=>r.phase==='sent').map(r=>r.letter));
 for(const letter of Object.values(s.postal?.letters??{})){
  if(!(['queued','sorting','transit','delivering'].includes(letter.phase)||letter.phase==='delivered'&&!letter.answeredBy)||!(requests.has(letter.id)||caller&&letter.from===caller&&letter.kind==='request'&&letter.request?.includes('warParty')))continue;
  const worker=unit(s,letter.worker);
  if(worker?.postalDuty===letter.id)worker.postalDuty='return:'+letter.origin;
  delete letter.worker;letter.phase='cancelled';letter.resolution='The war party was dismissed.';
 }
 if(muster){muster.requests={};muster.phase='recruiting';delete muster.formedAt;}
 for(const meeting of meetings){
  const n=meeting.captain?.startsWith('n:')&&unit(s,meeting.captain.slice(2));
  if(n?.postalMeeting===meeting.id)delete n.postalMeeting;
  const letter=own(s.postal?.letters,meeting.id);if(letter)letter.resolution='The war party was dismissed.';
  delete s.postal.meetings[meeting.id];
 }
 for(const q of Object.values(companies))for(const id of q.members){
  const n=unit(s,id),u=own(d.units,id)??enlist(s,d,n,null,q.source);
  if(u){resetUnit(s,d,u);delete u.campDuty;}
  delete n.musterDuty;h.breakupStopCamp?.(s,n);delete n.fieldCampDuty;delete n.fieldAsleep;
  n.bed=false;n.goal=null;n.nav=null;n.route=null;
 }
 const camp=h.camp?.(s,p);if(camp?.security){
  for(const k of ['gateCaptain','patrolCaptain','posts','patrols','rosterStamp','nextRoster','alarm'])delete camp.security[k];
 }
 relayVoice(s,d,p,h,{order:{op:'breakParty',phrase:'Break war party'},heard});
 note(s,h,'war_party_break_started',{faction:d.id,leader:p.id,companies:Object.keys(companies).length});
 return answer(true,d.shoutOnly?'The captains within earshot will gather their regiments.':'Your War Advisor is relaying the dismissal and will send runners to any captain out of earshot.');
}
function ackBreakup(s,d,id,h){
 const q=own(d.breakup?.companies,id);if(q?.stage!=='awaiting')return;
 q.stage='gather';q.since=s.time;
 const n=unit(s,q.cap);
 if(live(n))h.speech(s,n,n.warGovernor?'Regiment, form on me. We stay with the new town.':'Regiment, form on me. We are going home!','shout');
}
function tickBreakup(s,d,p,dt,h){
 const b=d.breakup,escort=unit(s,d.advisor),work=new Set();
 const walker={...h,walk:h.musterWalk??h.walk};
 if(!b.relayDone&&!d.voiceWave)b.relayDone=true;
 const defend=n=>{
  h.upkeep(s,n,dt);work.add(n.id);
  const foe=reaction(s,h,n);
  if(foe&&dist(n,foe)<=h.engagementReach(s,n)+.35&&!h.musterAttackBusy(s,n))h.musterStrike(s,n,foe);
  return !!h.musterAttackBusy(s,n);
 };
 const pending=Object.values(b.companies).filter(q=>q.stage==='awaiting');
 if(b.relayDone){
  const guards=(d.guardOrder?[]:d.escort?.members??[]).filter(id=>id!==d.advisor&&npc(unit(s,id)));
  for(const id of Object.keys(b.couriers))if(!npc(unit(s,id)))delete b.couriers[id];
  const inFlight=new Set(Object.values(b.couriers).filter(r=>r.to).map(r=>r.to));
  // Keep the advisor and two soldiers with the king when the regiment allows it.
  const max=Math.min(3,Math.max(0,guards.length-2)||Number(guards.length>0));
  for(const q of pending){
   const cap=unit(s,q.cap??q.members[0]);
   if(!live(cap)&&!cap?.rescue){ackBreakup(s,d,q.id,h);continue;}
   if(!live(cap)||inFlight.has(q.id)||Object.keys(b.couriers).length>=max)continue;
   const n=guards.map(id=>unit(s,id)).filter(n=>!b.couriers[n.id]).sort((a,b)=>dist(a,cap)-dist(b,cap))[0];
   if(n){b.couriers[n.id]={to:q.id};inFlight.add(q.id);}
  }
  if(!max&&s.time>=(b.retryAt??0)){
   b.retryAt=t(s,h,3);
   const speaker=npc(escort)?escort:p;
   for(const q of pending){const cap=unit(s,q.cap??q.members[0]);if(speaker&&hears(s,cap,speaker,'shout',h))ackBreakup(s,d,q.id,h);}
  }
 }
 for(const [id,r] of Object.entries(b.couriers)){
  const n=unit(s,id),q=own(b.companies,r.to),cap=q&&unit(s,q.cap??q.members[0]),back=live(escort)?escort:p;
  if(!npc(n)){delete b.couriers[id];continue;}
  if(!live(cap)||q?.stage!=='awaiting')delete r.to;
  if(r.to&&dist(n,cap)<=2.05&&h.sameRoom(s,n,cap)){
   h.speech(s,n,'From the War Advisor: break war party. Return your regiment to its post.','talk');
   ackBreakup(s,d,q.id,h);delete r.to;
  }
  if(!r.to&&live(back)&&dist(n,back)<=2.5&&(h.sameRoom(s,n,back)||back.inside&&!n.inside)){delete b.couriers[id];continue;}
  const target=r.to?cap:back;
  if(!defend(n)&&target){h.breakupGate?.(s,d,n,target,p);doWalk(s,walker,n,target,dt,null,false,3.7);}
 }
 for(const [id,q] of Object.entries(b.companies)){
  const roster=q.members.map(id=>unit(s,id)).filter(live),chief=unit(s,q.cap),reg=q.source&&own(s.director?.royalRegiments,q.source);
  const governor=live(chief)&&chief.warGovernor&&own(s.director?.towns,chief.warGovernor);
  const staying=governor?.regent===chief?.id&&governor?.occupation?.by===d.id?governor:null;
  const leader=live(chief)?chief:roster[0];
  if(!leader){
   if(q.members.some(id=>unit(s,id)?.rescue))continue;
   for(const id of q.members)release(s,d,id);
   delete b.companies[id];continue;
  }
  const moving=roster.filter(n=>!defend(n));
  if(q.stage==='awaiting'||!moving.includes(leader))continue;
  const mark=flagAt(s,staying?.flag??q.home??leader.flag);
  if(!mark){
   for(const id of q.members)release(s,d,id);
   delete b.companies[id];continue;
  }
  const dest=h.atBuilding(mark);
  if(q.stage==='gather'){
   const close=n=>!n.inside&&!leader.inside&&dist(n,leader)<=2.7+Math.min(4,roster.length*.18);
   for(const n of moving)if(n!==leader&&!close(n)){h.breakupGate?.(s,d,n,leader,p);doWalk(s,walker,n,leader,dt,null,false,3.65);}
   if(leader.inside)doWalk(s,walker,leader,dest,dt,null,false,3.2);
   if(!close(leader)||(!roster.every(close)&&!(s.time-q.since>=14*h.beat&&roster.filter(close).length>=Math.ceil(roster.length*.70))))continue;
   q.stage='return';q.since=s.time;
  }
  const atHome=n=>!n.inside&&dist(n,dest)<=3.4;
  if(!atHome(leader)){
   h.breakupGate?.(s,d,leader,dest,p);
   if(h.musterMarch)marchLeg(s,q,[leader,...moving.filter(n=>n!==leader)],dest,dt,h,2.2);
   else doWalk(s,walker,leader,dest,dt);
   continue;
  }
  for(const n of moving)if(!atHome(n)){h.breakupGate?.(s,d,n,dest,p);doWalk(s,walker,n,dest,dt,null,false,3.6);}
  if(!roster.every(atHome)||q.members.some(id=>unit(s,id)?.rescue))continue;
  if(staying){
   if(reg?.captain===chief.id&&!reg.mission){reg.flag=mark.id;reg.town=staying.id;}
   for(const n of roster)if(n===chief||!n.royalRegiment||n.royalRegiment===reg?.id){
    n.flag=mark.id;n.town=staying.id;
    if(n.unit?.base&&s.buildings[n.unit.base]?.flag!==mark.id)n.unit.base=null;
    if(n.home&&s.buildings[n.home]?.flag!==mark.id)n.home=null;
   }
  }
  for(const id of q.members)release(s,d,id);
  delete b.companies[id];
  note(s,h,'regiment_returned',{faction:d.id,captain:q.cap,flag:mark.id,governing:!!staying});
 }
 if(!Object.keys(b.companies).length&&!Object.keys(b.couriers).length){
  delete d.breakup;delete d.governorCompanies;
  if(npc(escort))h.speech(s,escort,'The war party has stood down. My regiment remains on your guard.','talk');
  note(s,h,'war_party_broken',{faction:d.id,leader:d.leader});
 }
 return work;
}

function reaction(s,h,n){
 const q=actor(s,n.warLastHostileActor);
 return (n.warLastHostileHit??-Infinity)>s.time-h.beat*5&&live(q)&&h.isEnemyOf(s,n,q)&&h.sameRoom(s,n,q)&&
  h.reactionVisible(s,n,q)?q:null;
}
function threat(s,p,h,n,u,range,face=null,ignore=null){
 const ready=o=>live(o)&&o.id!==ignore&&h.isEnemyOf(s,n,o)&&h.sameRoom(s,n,o)&&h.reactionVisible(s,n,o)&&
  (!face||(o.x-n.x)*face.x+(o.y-n.y)*face.y>=-.10);
 return h.nearCombat(s,n.x,n.y,range).filter(o=>o!==p&&dist(n,o)<=range&&ready(o))
  .sort((a,b)=>dist(n,a)-dist(n,b)||a.id.localeCompare(b.id))[0]??null;
}
function doWalk(s,h,n,point,dt,face=null,run=false,pace=3.45){
 if(!point)return false;
 n.bed=false;
 if(n.talking)delete n.talking;
 const arrived=dist(n,point)<.19&&h.sameRoom(s,n,point);
 const result=arrived||h.walk(s,n,point,dt,pace,false,false,null,run===true?'run':run||null);
 if(face&&!h.musterAttackBusy(s,n)){h.face(n,face.x,face.y);n.marchFacing=true;}
 return result;
}
function tickMarch(s,d,h,dt){
 for(const [id,g] of Object.entries(d.groups)){
  const rows=slots(d,g.members).filter(u=>u.group===id&&!u.campDuty&&npc(unit(s,u.id)));
  if(!rows.length){delete d.groups[id];continue;}
  if(s.time<g.ready)continue;
  const next=offset(g.center,g.face,2.19*dt,0);
  // Moving anchor stops for lagging people and never goes through a wall.
  if(rows.every(u=>dist(unit(s,u.id),u.point)<.85)&&h.clear(s,next.x,next.y)){
   let clear=0;const used=[];
   const points=rows.map(u=>{const exact=offset(next,g.face,u.slot.j,u.slot.k);
    if(h.clear(s,exact.x,exact.y))clear++;
    const p=clearTarget(s,h,exact,g.face,used,u.point);used.push(p);return p;});
   if(clear>=Math.ceil(rows.length*.5)){g.previous=g.center;g.center=next;rows.forEach((u,i)=>{u.point=points[i];});}
  }
 }
}
// The leader is the anchor, not a flag actor or a frozen world-space
// offset. Trails are transient; old saves retain only the follower roster.
const rearMarch=new WeakMap(),marchGap=3.25,marchMinSpace=.43,marchTrailStep=.46,marchTrailMax=520;
function marchRank(d,u){
 const cap=u.captain?u:own(d.units,u.commander);
 return cap?.captain?cap.number??9999998:9999999;
}
function rearTrail(p,d,head){
 let guide=rearMarch.get(d);
 const inside=p.inside??null,here=copy(p);
 if(inside){
  if(!guide||guide.inside!==inside){
   guide={inside,crumbs:[here],points:guide?.points??new Map()};rearMarch.set(d,guide);
  }
  return guide;
 }
 const moved=dist(here,guide?.last),prior=guide?.heading;
 // On a true about-face, take up positions on the new rear instead of
 // leaving the columns strung out in front of the leader.
 const reverse=moved>.035&&prior&&prior.x*head.x+prior.y*head.y<-.60;
 if(!guide||guide.inside||moved>6||reverse){
  guide={inside:null,last:here,crumbs:[here],heading:head,points:new Map()};
  rearMarch.set(d,guide);return guide;
 }
 const crumbs=guide.crumbs,gap=dist(here,crumbs.at(-1));
 if(gap>=marchTrailStep){
  crumbs.push(here);
  if(crumbs.length>marchTrailMax)crumbs.splice(0,crumbs.length-marchTrailMax);
 }
 guide.last=here;
 if(moved>.035)guide.heading=head;
 return guide;
}
function trailSampler(p,head,crumbs){
 const edges=[];
 let at=copy(p),length=0,f=head;
 for(let i=crumbs.length-1;i>=0;i--){
  const to=crumbs[i],n=dist(at,to);if(n<.012)continue;
  f=basis(at.x-to.x,at.y-to.y,f);
  edges.push({at,begin:length,end:length+n,face:f});length+=n;at=to;
 }
 return j=>{
  if(j>=length)return {p:offset(at,f,length-j,0),face:f};
  let a=0,b=edges.length-1;
  while(a<b){const m=(a+b)>>1;if(edges[m].end<j)a=m+1;else b=m;}
  const e=edges[a];return {p:offset(e.at,e.face,e.begin-j,0),face:e.face};
 };
}
function marchBlocks(d,rows,guide){
 const key=JSON.stringify(rows.map(u=>[u.id,companyId(u),u.captain,u.formation,d.units[u.commander]?.formation]));
 if(guide.blockKey===key)return guide.blocks;
 const groups=new Map();
 for(const u of rows){
  const id=companyId(u);
  let group=groups.get(id);
  if(!group)groups.set(id,group={captain:null,entries:[],order:[]});
  const entry={u};
  if(u.captain)group.captain=entry;else group.entries.push(entry);
  group.order.push(u);
 }
 const shapeOf=u=>RTS_FORMATIONS.includes(u?.formation)?u.formation:null;
 const blocks=[...groups].map(([id,group])=>{
  const shape=shapeOf(d.units[id])??shapeOf(group.order[0])??'square',band=companyBand([group],shape);
  // On each rank test the two outer paths once, not one ray per soldier.
  const rows=new Map();
  for(const o of band.slots){
   const r=rows.get(o.j)??{j:o.j,lo:0,hi:0};
   r.lo=Math.min(r.lo,o.k);r.hi=Math.max(r.hi,o.k);rows.set(o.j,r);
  }
  return {...band,order:group.order,lanes:[...rows.values()]};
 });
 guide.blockKey=key;guide.blocks=blocks;
 return blocks;
}
function marchFrame(s,p,d,h){
 if(!p||!d.follow){rearMarch.delete(d);return null;}
 const rows=Object.keys(d.followOffsets??{}).map(id=>own(d.units,id)).filter(u=>u&&!u.guard&&!u.campDuty&&npc(unit(s,u.id)));
 if(!rows.length){d.follow=false;rearMarch.delete(d);return null;}
 captainNumbers(d);
 rows.sort((a,b)=>marchRank(d,a)-marchRank(d,b)||Number(b.captain)-Number(a.captain)||a.id.localeCompare(b.id));
 const head=stride(p,d.followHeading??aim(p)),guide=rearTrail(p,d,head);
 d.followHeading=head;delete d.followSlotHeading;
 if(guide.inside){
  for(const u of rows)if(!guide.points.has(u.id))guide.points.set(u.id,copy(unit(s,u.id)));
  return {head,points:guide.points};
 }
 const sample=trailSampler(p,head,guide.crumbs),used=[],points=new Map();
 const guards=(d.escort?.members??[]).filter(id=>id!==d.advisor&&npc(unit(s,id))).length;
 let depth=guards?Math.max(marchGap,3.40+Math.floor((guards-1)/2)*.91):marchGap;
 const usable=q=>dist(q,p)>=2.35&&h.clear(s,q.x,q.y)&&
  used.every(o=>(o.x-q.x)**2+(o.y-q.y)**2>=marchMinSpace**2);
 for(const block of marchBlocks(d,rows,guide)){
  // Place the entire regiment as a rigid block tangent to its portion
  // of the trail. Following each rank separately folds the block at bends.
  const middle=block.depth*.5,q=sample(depth+middle),world=(j,k)=>offset(q.p,q.face,j+middle,k);
  const exact=block.slots.map(o=>world(o.j,o.k));
  const lanes=()=>!h.musterStep||block.lanes.every(({j,lo,hi})=>{
   const center=world(j,0);
   return (lo===0||h.musterStep(s,center,world(j,lo)))&&(hi===0||h.musterStep(s,center,world(j,hi)));
  });
  if(exact.every(usable)&&lanes()){
   block.slots.forEach((o,i)=>{points.set(o.u.id,exact[i]);used.push(exact[i]);});
   depth+=block.depth+1.35;
   continue;
  }
  // Through a gate or a tight turn, keep each company together in
  // captain-first single file. Its full formation returns on open ground.
  for(const u of block.order){
   const n=unit(s,u.id),old=guide.points.get(u.id);
   let at=null;
   for(const slack of [0,.17,-.17,.37,-.37,.61,.93]){
    const candidate=sample(depth+slack).p;if(usable(candidate)){at=candidate;break;}
   }
   if(!at&&old&&usable(old))at=old;
   points.set(u.id,at??copy(n));if(at)used.push(at);
   depth+=.65;
  }
  depth+=.70;
 }
 guide.points=points;
 return {head,points};
}
function tickUnit(s,p,d,u,h,dt,march){
 const n=unit(s,u.id);
 if(!npc(n)||u.guard)return;
 h.upkeep(s,n,dt);
 if(tickRtsVolley(s,d,u,h,n))return;
 if(u.pendingEngagement&&u.pendingEngagement.at<=s.time){u.engagement=u.pendingEngagement.value;delete u.target;delete u.pendingEngagement;}
 const followPoint=march?.points.get(u.id),aiming=facingFor(u,p,followPoint?march.head:u.face),targetPoint=followPoint??u.point;
 const personal=reaction(s,h,n),queued=u.relayAt>s.time;
 if(p&&!personal&&campDowntime(d,u)){
  if(!h.regimentTorchOnWatch?.(s,n)&&h.restFieldCamp?.(s,p,n,dt))return;
  if(h.socialFieldCamp?.(s,p,n,u.point,dt))return;
 }
 if(n.fieldAsleep){n.bed=false;delete n.fieldAsleep;}
 if(u.command){tickStandard(s,p??Object.values(s.players??{}).find(x=>x.id===d.leader),d,u,h,n,dt,personal);return;}
 const activeMarch=u.order==='march'||!!followPoint;
 const charging=u.order==='charge'&&!!u.charge&&!queued;
 const reach=h.engagementReach(s,n),advancing=activeMarch||u.order==='move';
 if(!queued&&advancing&&formationEncounter(s,p,h,n,u,targetPoint,dt,reach,personal,activeMarch?(march?.head??u.face):null))return;
 let enemy=personal;
 const stance=u.order==='prepareBattle'||u.holdPosition&&u.engagement!=='wait'?'hold':(u.stopPassive||u.order==='hold'&&u.engagement==='wait'&&!followPoint)?'wait':activeMarch||u.order==='retreat'||u.order==='fallback'?'hold':u.engagement;
 if(!enemy&&!queued){
  if(charging){
   enemy=threat(s,p,h,n,u,Math.min(reach+.35,5),u.charge.heading);
   if(enemy&&dist(n,enemy)>1.5&&Math.abs(rear(n,u.charge.heading,enemy).k)>.9)enemy=null;
  }else if(['retreat','fallback'].includes(u.order))enemy=threat(s,p,h,n,u,reach+.12);
  else if(stance==='guard'||stance==='chase'){
   const previous=actor(s,u.target);
   const radius=h.escortRadius(s,n);
   if(live(previous)&&h.isEnemyOf(s,n,previous)&&h.sameRoom(s,n,previous)&&(stance==='chase'||dist(u.point,previous)<=radius*1.25))enemy=previous;
   if(!enemy&&stance==='guard'){
    enemy=h.nearCombat(s,n.x,n.y,radius).filter(o=>live(o)&&o!==p&&h.isEnemyOf(s,n,o)&&h.sameRoom(s,n,o)&&dist(u.point,o)<=radius&&h.escortPerceives(s,n,o,radius)).sort((a,b)=>dist(n,a)-dist(n,b))[0]??null;
   }else if(!enemy)enemy=threat(s,p,h,n,u,Math.max(reach,h.escortRadius(s,n)));
   if(enemy)u.target=enemy.id;else delete u.target;
  }else if(stance==='hold')enemy=threat(s,p,h,n,u,reach+.16);
 }
 if(enemy&&!h.musterAttackBusy(s,n))h.musterStrike(s,n,enemy);
 if(queued)return;
 if(!charging&&enemy&&oldestCombat(s,h,n,enemy,reach,reach+.12)&&
    (activeMarch||['move','retreat','fallback'].includes(u.order)))return;
 if(activeMarch){
  h.guard(s,n);
  const catchUp=followPoint&&dist(n,targetPoint)>1.6;
  const striking=h.musterAttackBusy(s,n),strikeAim=striking?aim(n):null;
  doWalk(s,h,n,targetPoint,dt,null,Boolean(catchUp),followPoint?3.48:2.15);
  // Pathing may place the next foot sideways around a rock or under a
  // nearby slot. That must not steer the march pose or committed strike.
  n.marchFacing=true;
  const view=strikeAim??aiming;if(view)h.face(n,view.x,view.y);
  return;
 }
 if(charging){
  const q=u.charge,nearEnemy=enemy&&enemy!==personal&&dist(n,enemy)<=Math.max(.8,reach*.8);
  if(p&&(q.breach||q.bypass||!nearEnemy)&&h.chargeBreach?.(s,p,n,q,dt)){
   if(q.standDown){resetUnit(s,d,u);u.engagement='wait';u.stopPassive=true;}
   return;
  }
  if(nearEnemy)return;
  if(dist(n,q.point)<.28||dist(q.origin,q.point)<.30){
   q.origin=copy(q.point);q.point=offset(q.point,q.heading,6,0);
  }
  const dest=clearTarget(s,h,q.point,q.heading,[],null);
  if(dest)doWalk(s,h,n,dest,dt,facingFor(u,p,q.heading),{kind:'charge',key:q});
  return;
 }
 if((stance==='guard'||stance==='chase')&&enemy&&enemy===actor(s,u.target)&&
    !['move','retreat','fallback'].includes(u.order)&&dist(n,enemy)>Math.max(.56,reach*.72)){
  doWalk(s,h,n,enemy,dt,null,true);return;
 }
 const arrived=doWalk(s,h,n,targetPoint,dt,aiming);
 if(arrived&&['move','retreat','fallback'].includes(u.order)){u.order='hold';delete u.relayAt;}
}
// On Me reserves one interceptor per hostile across all addressed regiments.
// The formation and its command membership survive a temporary interception.
const canScreen=n=>npc(n)&&!n.battleRetreat&&!n.civicFlight&&!n.familyEscape&&!n.fleeing;
function onMeScreen(s,p,d,h,dt){
 const rows=Object.values(d.units).filter(u=>u.order==='onMe'&&!u.guard&&!u.campDuty&&npc(unit(s,u.id)));
 if(!p||!rows.length){delete d.onMeClaims;return new Set();}
 // Default to travel heading. Only an explicitly addressed facing order
 // may override it, and a held bearing survives On Me and movement.
 const face=stride(p),byId=new Map(rows.map(u=>[u.id,u])),map=new Map(rows.map(u=>[u.id,unit(s,u.id)]));
 const captains=new Map(rows.filter(u=>u.captain).map(u=>[u.id,{n:map.get(u.id),members:[]}]));
 for(const u of rows)if(!u.captain&&captains.has(u.commander))captains.get(u.commander).members.push(map.get(u.id));
 const old=d.onMeClaims??[],reserved=new Set((d.escort?.escortClaims??[]).map(c=>c.foe));
 const oldByFoe=new Map(old.map(c=>[c.foe,c])),seen=new Map();
 const eligible=(company,foe)=>company.foes?.has(foe.id);
 if(!p.inside)for(const c of captains.values()){
  const range=h.escortRadius(s,c.n);
  if(!Number.isFinite(range)||range<=0||!h.sameRoom(s,c.n,p))continue;
  c.foes=new Set();
  for(const foe of h.nearCombat(s,p.x,p.y,range)){
   if(!live(foe)||foe===p||reserved.has(foe.id)||dist(p,foe)>range||!h.sameRoom(s,p,foe)||!h.isEnemyOf(s,p,foe))continue;
   if(oldByFoe.get(foe.id)?.captain!==c.n.id&&!h.escortPerceives?.(s,c.n,foe,range))continue;
   c.foes.add(foe.id);seen.set(foe.id,foe);
  }
 }
 const assignments=new Map(),claimed=new Set(),withdrawn=new Set();
 const assign=(c,n,foe)=>{
  assignments.set(foe.id,{captain:c.n.id,soldier:n.id,foe:foe.id});claimed.add(n.id);
  if(oldByFoe.get(foe.id)?.soldier!==n.id)note(s,h,'on_me_intercept',{captain:c.n.id,interceptor:n.id,threat:foe.id});
 };
 for(const a of old){
  const c=captains.get(a.captain),n=map.get(a.soldier),foe=seen.get(a.foe);
  if(!c||!foe||!n||!eligible(c,foe)||claimed.has(n.id)||n!==c.n&&byId.get(n.id)?.commander!==c.n.id)continue;
  if(!canScreen(n)||n!==c.n&&h.escortWithdraw?.(s,n,foe,dt)){withdrawn.add(n.id);continue;}
  assign(c,n,foe);
 }
 for(const foe of [...seen.values()].sort((a,b)=>dist(p,a)-dist(p,b)||a.id.localeCompare(b.id))){
  if(assignments.has(foe.id))continue;
  const pool=[...captains.values()].filter(c=>eligible(c,foe));
  const ready=n=>canScreen(n)&&!claimed.has(n.id)&&!withdrawn.has(n.id)&&h.sameRoom(s,n,foe);
  const choices=pool.flatMap(c=>c.members.filter(ready).map(n=>({c,n})));
  const next=(choices.length?choices:pool.filter(c=>ready(c.n)).map(c=>({c,n:c.n})))
   .sort((a,b)=>dist(a.n,foe)-dist(b.n,foe)||a.n.id.localeCompare(b.n.id))[0];
  if(next)assign(next.c,next.n,foe);
 }
 d.onMeClaims=[...assignments.values()];
 for(const a of assignments.values()){
  const n=map.get(a.soldier),foe=seen.get(a.foe),reach=h.escortReach?.(s,n)??h.engagementReach(s,n);
  if(!h.musterAttackBusy(s,n))h.musterStrike(s,n,reaction(s,h,n)??foe);
  if(dist(n,foe)>reach)doWalk(s,h,n,foe,dt,null,true,5.6);
 }
 const used=[copy(p)];
 leaderRanks(s,p,face,rows,(u,n,slot,i)=>{
   const dir=facingFor(u,p,face),local=rear(p,face,slot);
   storeFacing(u,dir);
   if(claimed.has(u.id)||withdrawn.has(u.id))return;
   const foe=reaction(s,h,n);
   if(foe&&!h.musterAttackBusy(s,n))h.musterStrike(s,n,foe);
   if(n.battleRetreat&&h.escortWithdraw?.(s,n,null,dt))return;
   if(p.inside){
    const indoor=h.indoorEscort?.(s,p,n,i,dir);
    if(indoor)doWalk(s,h,n,indoor,dt,dir,false,2.15);
    return;
   }
   const at=clearTarget(s,h,dir===face?slot:offset(p,dir,local.j,local.k),dir,used,copy(n));used.push(at);u.point=at;
   doWalk(s,h,n,at,dt,dir,dist(n,at)>2.5,4.1);
 });
 for(const u of rows)h.upkeep(s,map.get(u.id),dt);
 return new Set(rows.map(u=>u.id));
}
function leaderRanks(s,p,face,rows,place){
 // Keep the protective order (melee/ranged ahead, magic/melee behind),
 // but assign whole melee companies to an end, never half a company.
 const [melee,ranged,magic]=companyRanks(s,rows),front=[],rear=[];let nFront=0,nRear=0,index=0;
 for(const block of melee){
  if(!block.id){
   const frontCount=Math.max(0,Math.min(block.entries.length,Math.ceil((block.entries.length+nRear-nFront)/2)));
   if(frontCount)front.push({...block,entries:block.entries.slice(0,frontCount)});
   if(frontCount<block.entries.length)rear.push({...block,entries:block.entries.slice(frontCount)});
  }else if(nFront<=nRear){front.push(block);nFront+=block.entries.length+Number(!!block.captain);}
  else{rear.push(block);nRear+=block.entries.length+Number(!!block.captain);}
 }
 const group=(blocks,start,dir)=>{
  const band=companyBand(blocks,'square',1.02);
  for(const o of band.slots)place(o.u,o.n,offset(p,face,start-dir*o.j,o.k),index++);
  return band.depth;
 };
 group(front,3.4+group(ranged,2.15,1),1);
 group(rear,-3.4-group(magic,-2.15,-1),-1);
}
function validateLeader(s,d,h){
 const p=follows(s,d);
 if(p&&h.canLead(s,p)&&faction(s,p,h)===d.id)return p;
 if(d.guardOrder)clearGuardOrder(s,p,d,h);
 delete d.guardPick;delete d.guardPosts;
 const replacement=Object.values(s.players??{}).find(p=>live(p)&&faction(s,p,h)===d.id&&h.isRuler(s,p,d.id));
 if(replacement){
  d.leader=replacement.id;d.life=idOf(replacement);d.follow=false;d.followOffsets={};delete d.chain;clearVoice(d);return replacement;
 }
 for(const p of Object.values(s.players??{}))if(p.id===d.leader)delete p.rtsCommandMode;
 return null;
}
export function advanceRts(s,dt,h){
 if(!rtsEnabled(s))return;
 migrate(s,h);enlistMail(s,h);
 for(const d of Object.values(s.rts.factions)){
  const p=validateLeader(s,d,h);
  syncAdvisorLoss(s,d,h);
  setMusterAdvisor(s,d,unit(s,d.advisor));
  for(const u of Object.values(d.units)){
   const n=unit(s,u.id);
   if(!npc(n)){if(u.id!==d.advisor&&!d.breakup?.ids[u.id])release(s,d,u.id);continue;}
   if(u.commander&&(!npc(unit(s,u.commander))||!d.units[u.commander]?.captain||!sameTroopType(s,u.commander,u.id))){
    if(u.guard&&u.id!==d.advisor){delete u.guard;if(d.escort)d.escort.members=d.escort.members.filter(id=>id!==u.id);}
    u.commander=null;
   }
  }
  if(p){
   tickVoice(s,d,p,h);
   const pointer=aim(p);
   for(const u of Object.values(d.units))if(u.facingMode==='aim'&&!u.guard)storeFacing(u,pointer);
   tickMarch(s,d,h,dt);
  }
  if(!d.breakup)pumpStandardOrders(s,d,h);
  const breaking=!!d.breakup;
  const dispatched=breaking?tickBreakup(s,d,p,dt,h):new Set();
  const pendingMuster=!breaking&&p&&musterTick(s,p,d,dt,h);
  const campLeader=p??Object.values(s.players??{}).find(o=>o.id===d.leader);
  const work=!breaking&&h.campTable?tickFieldCampWatch(s,campLeader,d,dt,h):new Set();
  for(const id of dispatched)work.add(id);
  if(!breaking&&h.tickFieldCamp)for(const u of Object.values(d.units)){
   const n=unit(s,u.id);
   if(npc(n)&&n.fieldCampDuty&&campDowntime(d,u)&&!work.has(n.id)&&(
    !n.fieldCampDuty.command&&campLeader&&h.restFieldCamp?.(s,campLeader,n,dt)||h.tickFieldCamp(s,n,dt))){
    h.upkeep(s,n,dt);work.add(n.id);
   }
  }
  const escort=unit(s,d.advisor);let members=p&&d.escort?
   d.escort.members.map(id=>unit(s,id)).filter(n=>npc(n)&&!work.has(n.id)):[];
  if(p&&members.length){
   for(const n of members){h.upkeep(s,n,dt);if(n.musterDuty===escort?.id)delete n.musterDuty;}
   // A muster changes who is available for field commands, never whether
   // the appointed officer and guards move with the war party leader.
   if(tickGuardOrder(s,p,d,escort,members,dt,h)){}
   else if(npc(escort)){
    const royal=guardKing(s,p,d,h);
    if(d.guardPosts&&royal)members=members.filter(n=>{
      const post=d.guardPosts[n.id];if(!post)return true;
      tickRoyalGuardPost(s,p,n,post,dt,h);return false;
    });
    const room=p.inside??null;
    if(d.escort.indoorCall!==room)delete d.escort.indoorCall;
    // A captain already in the same room may raise the alarm when either
    // protected character is actually attacked, not just when a foe walks by.
    if(room&&!d.escort.indoorCall&&h.sameRoom(s,p,escort)&&(reaction(s,h,escort)||reaction(s,h,p)))
     h.speech(s,escort,'Guards!','shout');
    const called=room&&d.escort.indoorCall===room;
    // A stationed advisor is not silently pulled back into the mobile
    // escort. It still protects the king using only the king's hearing.
    const mobileOfficer=members.includes(escort)?escort:p;
    if(members.length)h.escort(s,{king:p.id,heading:stride(p),followIndoors:true,holdOutside:!!room&&!called,protectOfficer:!!called&&!royal,
     otherInterceptions:new Set((d.onMeClaims??[]).map(c=>c.foe))},d.escort,mobileOfficer,members,p,dt,h,null);
   }
   else for(const [i,n] of members.entries()){
    const foe=reaction(s,h,n);if(foe)h.musterStrike(s,n,foe);
    const target=p.inside?h.indoorEscort?.(s,p,n,i)??p:p;
    doWalk(s,h,n,target,dt,stride(p),dist(n,p)>2.7);
   }
  }
  if(!breaking&&h.regimentTorchWindow?.(s)){
   const groups=new Map();
   for(const u of Object.values(d.units)){
    const n=unit(s,u.id);if(!npc(n)||u.captain||!u.commander)continue;
    const row=groups.get(u.commander)??[];row.push(n);groups.set(u.commander,row);
   }
   for(const row of groups.values())for(const id of h.regimentTorchDuty(s,row,dt,n=>{
    const u=d.units[n.id];
    return !u.guard&&!work.has(n.id)&&!pendingMuster&&campDowntime(d,u)&&
     dist(n,u.point)<12;
   })){h.upkeep(s,unit(s,id),dt);work.add(id);}
  }
  if(pendingMuster||breaking)continue;
  const march=marchFrame(s,p,d,h),screen=onMeScreen(s,p,d,h,dt);
  for(const u of Object.values(d.units))if(!work.has(u.id)&&!screen.has(u.id))tickUnit(s,p,d,u,h,dt,march);
 }
}

