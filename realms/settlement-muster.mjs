// Settlement-backed muster: letters are delivered through the ordinary postal system.
import {captainDeathReported} from './settlement-ledger.mjs';
const rows=s=>s.settlementMuster?.requests??{};
const active=(s,n)=>n?.hp>0&&!n.dead&&!n.rescue&&!n.ghost;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(a,f=0,v=0)=>({x:a.x+a.dx*f-a.dy*v,y:a.y+a.dy*f+a.dx*v});
const isAvailable=r=>r?.phase==='waiting'||r?.phase==='forming';
const phases={idle:'Not invited',sent:'Awaiting reply',gathering:'Gathering regiment',travel:'On the road',waiting:'Waiting by the town flag',forming:'Forming by the town flag',advisor:'Joined as War Advisor',mustered:'Formed up',lost:'Status unconfirmed'};
// The appointed officer owns the existing call; changing officers does not
// recreate the ledger or leave the original recruiter on permanent duty.
export function setMusterAdvisor(s,party,n){
 const q=s.settlementMuster;
 if(!q||q.leader!==party.leader||q.advisor===n?.id||!active(s,n))return;
 const previous=s.people[q.advisor];
 if(previous&&previous.musterDuty===previous.id)delete previous.musterDuty;
 q.advisor=n.id;
 const request=rows(s)[n.id];
 if(request){
  for(const id of q.captains.find(c=>c.id===n.id)?.members??[]){
   const m=s.people[id];if(m?.musterDuty===n.id)delete m.musterDuty;
  }
  request.phase='advisor';request.reported=false;
 }
 if(n.musterDuty===n.id)delete n.musterDuty;
}
export function musterView(s,p){
 const q=s.settlementMuster;if(!q||p.id!==q.leader)return null;
 const flag=rallyFlag(s,q);
 return {phase:q.phase,rally:{x:flag.x,y:flag.y},canMuster:q.captains.some(c=>active(s,s.people[c.id])&&isAvailable(rows(s)[c.id])),
   captains:q.captains.filter(c=>c.id!==q.advisor).map(c=>{
    const n=s.people[c.id],r=rows(s)[c.id],o=s.postal?.letters?.[r?.letter],reply=s.postal?.letters?.[o?.answeredBy];
    const reportedDead=captainDeathReported(s,c.id),last=r?.phase==='lost'?(r.stage??'travel'):r?.phase;
    return {id:c.id,name:n?.name??c.name,town:c.town,count:c.members.length,phase:reportedDead?'Death reported':phases[last??'idle'],
      sent:!!r,reply:reply?.phase==='delivered'?reply.text:null,delivery:o?.phase??null,
      arrived:['waiting','forming','mustered'].includes(last),reported:!!r?.reported};
   })};
}
export function musterPosted(s,p,n,o){
 const q=s.settlementMuster;if(!q||p.id!==q.leader||n.id===q.advisor||o.meeting!=='comeHere'||!o.request.includes('warParty')||!q.captains.some(c=>c.id===n.id))return;
 rows(s)[n.id]={letter:o.id,phase:'sent'};
}
export function musterAccepts(s,o,n){
 const r=rows(s)[n.id];return r?.letter===o.id&&r.phase==='sent';
}
export function musterAccepted(s,o,n){
 const r=rows(s)[n.id];if(!r||r.letter!==o.id)return false;
 if(r.phase==='advisor')return true; // do not send the advisor to a second rendezvous
 if(r.phase!=='sent')return false;
 const q=s.settlementMuster,c=q.captains.find(row=>row.id===n.id);
 r.phase='gathering';r.at=s.time;r.stage='gathering';
 for(const id of c.members){const m=s.people[id];if(active(s,m)){m.musterDuty=c.id;m.bed=false;delete m.rest;delete m.talking;m.goal=null;}}
 return true;
}
export function musterRequest(s,p,a,h){
 const q=s.settlementMuster,n=s.people[q?.advisor];
 if(!q||q.leader!==p.id||q.phase!=='recruiting')return {ok:false,message:'No open muster at this settlement.'};
 if(!a.ids?.length||a.ids.length>q.captains.length||!Array.isArray(a.ids))return {ok:false,message:'Choose captains to invite.'};
 if(!active(s,n)||(a.id&&a.id!==n.id)||!h.sameRoom(s,p,n)||d(p,n)>2.55||!h.canSpeak(s,p,n))return {ok:false,message:'Speak with your War Advisor in person.'};
 const sent=[],skipped=[];
 for(const id of new Set(a.ids)){
  const c=q.captains.find(c=>c.id===id);if(!c||c.id===n.id||rows(s)[id])continue;
  const message=h.musterMail(s,p,c,q);
  (message.ok?sent:skipped).push(s.people[id]?.name??c.name);
 }
 if(!sent.length)return {ok:false,message:skipped.length?'No working postal route for those captains.':'None of those captains are available to invite.'};
 h.speech(s,n,'I have sent the call to '+sent.join(', ')+'.','talk');
 return {ok:true,message:'Sent '+sent.length+' muster request'+(sent.length===1?'':'s')+(skipped.length?'; '+skipped.length+' could not be sent.':'.')};
}
const rallyFlag=(s,q)=>s.buildings?.[q.flag]??q.gate;
const bearing=(q,c)=>({x:c.form?.dx??q.gate?.dx??0,y:c.form?.dy??q.gate?.dy??1});
function ensureRally(s,q,h){
 const migrating=q.rally!=='townFlag';
 if(!migrating&&s.time<(q.rallyCheckAt??-Infinity))return;
 const flag=rallyFlag(s,q);if(!Number.isFinite(flag?.x+flag?.y))return;
 q.rally='townFlag';q.rallyCheckAt=s.time+7;const used=[];let clearedOldFire=false;
 const legal=o=>Number.isFinite(o?.x+o?.y)&&h.clear(s,o.x,o.y)&&(!h.musterTownGround||h.musterTownGround(s,o,q.flag));
 for(const [i,c] of q.captains.entries()){
  for(const fire of c.fires??[])if(s.outdoorFurniture?.[fire.id]?.item==='furn_campfire'){delete s.outdoorFurniture[fire.id];clearedOldFire=true;}
  delete c.fires;
  const r=rows(s)[c.id];
  if(r?.phase==='mustered'||c.id===q.advisor)continue;
  if(!migrating&&legal(c.camp)&&legal(c.form)){used.push(c.camp);continue;}
  const choices=[6,8,10,12,15,19,23,26].flatMap(r=>Array.from({length:24},(_,k)=>{
   const a=(i+1)*2.399963+k*Math.PI/12;
   return {x:flag.x+Math.cos(a)*r,y:flag.y+Math.sin(a)*r};
  }));
  const gap=o=>used.every(p=>d(o,p)>4.6);
  const camp=!migrating&&legal(c.camp)?c.camp:choices.find(o=>legal(o)&&gap(o))??choices.find(legal);
  if(!camp)continue;
  const face=bearing(q,c);used.push(camp);c.camp=camp;c.form={...camp,dx:face.x,dy:face.y};
  if(!r||!['forming','waiting'].includes(r.phase))continue;
  delete r.posts;delete r.woodDuty;
  const n=s.people[c.id];if(n&&!at(n,camp,4)){
   r.phase=r.stage='travel';r.way=c.route?.length??0;delete r.leg;delete r.march;delete r.formAim;delete r.runner;delete r.returned;
  }else if(r.phase==='forming'){r.formAim=c.form;delete r.leg;delete r.march;}
 }
 const n=s.people[q.advisor];if(n?.musterDuty===n.id)delete n.musterDuty;
 if(clearedOldFire)h.musterMapChanged?.(s);
}
export function musterStart(s,p,h,voice='talk'){
 const q=s.settlementMuster;if(!q||q.leader!==p.id)return {ok:false,message:'No muster is ready.'};
 ensureRally(s,q,h);
 const n=s.people[q.advisor],ready=q.captains.filter(c=>c.id!==q.advisor&&active(s,s.people[c.id])&&isAvailable(rows(s)[c.id]));
 const hears=(who,volume)=>active(s,who)&&(h.hearsOrder?h.hearsOrder(s,who,p,volume):d(p,who)<=(volume==='shout'?12:4)&&h.sameRoom(s,p,who));
 const direct=!active(s,n)&&voice==='shout'&&ready.some(c=>hears(s.people[c.id],voice));
 if(!direct&&!hears(n,voice))return {ok:false,message:active(s,n)?'Say Form up where your War Advisor can hear you.':'The War Advisor cannot relay. Shout Form up within earshot of an arrived captain.'};
 if(!ready.length){
  if(q.phase==='active')return {ok:true,message:'The regiments here are already formed. Late arrivals will join them.'};
  return {ok:false,message:'No regiments have reached the town flag yet. As soon as one arrives, you can form up without the rest.'};
 }
 if(q.phase==='recruiting'){q.phase='assembling';q.calledAt=s.time;}
 if(active(s,n))h.speech(s,n,'Form up!','shout',h.beat*.45);
 for(const c of ready){
  const r=rows(s)[c.id];if(r.phase==='forming')continue;
  beginFormation(s,q,c,r,s.people[c.id],h);
 }
 return {ok:true,message:ready.length+' arrived regiment'+(ready.length===1?' is':'s are')+' forming by the town flag. The others will join when they arrive.'};
}
function beginFormation(s,q,c,r,cap,h){
 r.phase=r.stage='forming';r.formAt=s.time;r.lastProgress=s.time;delete r.march;delete r.formGap;
 delete r.leg;
 r.formAim=c.form??c.camp??rallyFlag(s,q);
 delete r.woodDuty;
 h.speech(s,cap,'Regiment, form up!','shout',h.beat*.9);
}
function fallbackFormation(s,q,c,cap,h){
 const anchor=c.camp??rallyFlag(s,q),flag=rallyFlag(s,q);
 const clear=o=>!o.inside&&h.clear(s,o.x,o.y)&&(!h.musterTownGround||h.musterTownGround(s,o,q.flag))&&(!h.musterStep||h.musterStep(s,cap,o));
 const choices=[anchor,...[2,3.6,5.4].flatMap(r=>Array.from({length:12},(_,i)=>({x:anchor.x+Math.cos(i*Math.PI/6)*r,y:anchor.y+Math.sin(i*Math.PI/6)*r})))];
 return choices.filter(clear).sort((a,b)=>d(a,cap)+.28*d(a,flag)-d(b,cap)-.28*d(b,flag))[0]??(!cap.inside&&d(cap,flag)<32?{x:cap.x,y:cap.y}:anchor);
}
const notes=['Keep an eye on the road.','Pass the waterskin, would you?','We made good time coming here.','We should find dry wood for tonight.','Stay close to the banner.','Is everyone ready when the order comes?'];
const rally=(a,j)=>({x:a.x+(j%5-2)*.82,y:a.y+Math.floor(j/5)*.82});
const at=(n,o,r=.65)=>!n.inside&&d(n,o)<=r;
const walk=(s,n,o,h,dt,r=.65)=>{if(!at(n,o,r))(h.musterWalk??h.walk)(s,n,o,dt,3.3);return at(n,o,r);};
// Keep real pathfinding and collisions. On a stalled leg, walk an alternate
// nearby approach, then retry the original leg. Never jump over an obstacle.
export function marchLeg(s,r,company,dest,dt,h,radius=1.4){
 const lead=company[0],gap=d(lead,dest),tag=dest.x+','+dest.y;
 if(!r.leg||r.leg.tag!==tag)r.leg={tag,gap,at:s.time,attempt:0};
 const leg=r.leg;
 if(gap<leg.gap-.42){leg.gap=gap;leg.at=s.time;leg.attempt=0;}
 if(at(lead,dest,radius))return true;
 if(leg.detour&&(at(lead,leg.detour,.72)||s.time>=leg.until)){delete leg.detour;leg.at=s.time;delete r.march;}
 if(!leg.detour&&s.time-leg.at>=7){
  const a=Math.atan2(dest.y-lead.y,dest.x-lead.x),tries=[.64,-.64,1.16,-1.16,1.65,-1.65,2.15,-2.15,Math.PI];
  const tryNo=leg.attempt++;
  const offset=tryNo%tries.length;
  for(let i=0;i<tries.length;i++){
   const b=a+tries[(i+offset)%tries.length],span=tryNo>=tries.length?4:2.7;
   const q={x:lead.x+Math.cos(b)*span,y:lead.y+Math.sin(b)*span};
   if(!h.clear(s,q.x,q.y)||lead.inside||h.musterStep&&!h.musterStep(s,lead,q))continue;
   leg.detour=q;leg.until=s.time+6;break;
  }
  leg.at=s.time;delete r.march;
 }
 const target=leg.detour??dest,before={x:lead.x,y:lead.y};
 h.musterMarch(s,r,company,target,dt,3.6);
 // A queued defense/healing assignment on a different soldier must not
 // turn the company march into a wait at the wrong waypoint indefinitely.
 if(s.time-leg.at>3&&d(lead,before)<.014&&!at(lead,target,.65)&&!lead.battleRetreat)
  (h.musterWalk??h.walk)(s,lead,target,dt,3.6);
 return at(lead,dest,radius);
}
function eligibleNote(s,p,c,r,q){
 const letter=s.postal?.letters[r.letter];if(!letter)return;
 (s.postal.warPartyAccepted??={})[p.id+':'+c.id]={actorId:p.id,captainId:c.id,acceptedAt:s.time,fromKey:letter.from,origin:letter.origin,location:q.office,musterFront:r.formAim??c.form,musterFacing:bearing(q,c)};
 r.phase='mustered';
}
export function musterTick(s,p,party,dt,h){
 const q=s.settlementMuster;if(!q||p.id!==q.leader)return false;
 ensureRally(s,q,h);
 const n=s.people[q.advisor],g=q.gate,flag=rallyFlag(s,q),staging=flag,night=h.musterNight?.(s)??false;
 if(n?.musterDuty===n.id)delete n.musterDuty;
 for(const c of q.captains){
  const r=rows(s)[c.id],cap=s.people[c.id];if(!r||c.id===q.advisor||r.phase==='advisor'||r.phase==='sent')continue;
  if(r.phase==='mustered')continue;
  if(r.phase==='lost'){
   if(!active(s,cap))continue;
   r.phase=['gathering','travel','waiting','forming'].includes(r.stage)?r.stage:'travel';delete r.leg;delete r.march;
  }
  const all=c.members.map(id=>s.people[id]).filter(m=>active(s,m));
  if(!active(s,cap)){
   // Downed/missing is not a death report or permission to reassign the regiment.
   if(cap&&!cap.rescue&&(cap.dead||cap.hp<=0)){
    r.stage=r.phase;r.phase='lost';
    for(const m of all)if(m.musterDuty===c.id)delete m.musterDuty;
   }
   continue;
  }
  // Old saves can lose the duty token on actors that were loading into town.
  for(const m of all)if(m.musterDuty!==c.id){m.musterDuty=c.id;m.bed=false;delete m.rest;}
  const company=[cap,...all.filter(m=>m!==cap)];
  for(const m of all){
   const enemyId=s.time-(h.lastHostileHit(s,m)??-Infinity)<=2.8?m.warLastHostileActor:null,enemy=s.foes?.[enemyId]??s.people?.[enemyId]??Object.values(s.players??{}).find(a=>a.id===enemyId);
   if(active(s,enemy)&&d(m,enemy)<=h.engagementReach(s,m)+.6&&h.isEnemyOf(s,m,enemy))h.musterStrike(s,m,enemy);
  }
  if(r.phase==='gathering'){
   let assembled=0;
   for(const [j,m] of all.entries()){
    const mark=rally(c.gather,j);
    if(!at(m,c.gather,4.25))walk(s,m,h.clear(s,mark.x,mark.y)?mark:c.gather,h,dt,1.15);
    if(at(m,c.gather,4.25))assembled++;
   }
   const nearby=company.filter(m=>at(m,cap,4.25)).length;
   const regrouped=s.time-r.at>16&&nearby>=Math.min(3,company.length);
   if((at(cap,c.gather,7)&&assembled>=Math.ceil(all.length*.75)||regrouped)&&s.time-r.at>h.beat*2){
    r.phase=r.stage='travel';r.way=0;
    h.speech(s,cap,'Regiment, on the road to '+q.town+'!','shout');
   }
  }else if(r.phase==='travel'){
   r.way=Number.isInteger(r.way)&&r.way>=0?r.way:0;
   const mark=c.route?.[r.way],dest=mark??c.camp;
   if(g&&d(cap,g)<8){h.openMusterGate?.(s,q,g);for(const id of [g.id,s.walls?.[g.id]?.gate?.pairedWith])if(s.walls?.[id]?.gate)s.walls[id].gate.npcHoldUntil=s.time+3;}
   if(marchLeg(s,r,company,dest,dt,h,mark?1.6:1.9)){
    delete r.leg;
    if(r.way<(c.route?.length??0)){r.way++;continue;}
    r.phase=r.stage='waiting';r.arrivedAt=s.time;r.runner=all.find(m=>m!==cap)?.id;
    r.chatAt=s.time+h.beat*2;
   }
  }else if(r.phase==='waiting'){
   if(q.phase!=='recruiting'){beginFormation(s,q,c,r,cap,h);continue;}
   const runner=s.people[r.runner];
   if(!r.reported&&active(s,runner)&&active(s,n)&&s.time-r.arrivedAt<23){
    if(h.sameRoom(s,runner,n)&&d(runner,n)<1.9){
     h.speech(s,runner,cap.name+' and '+all.length+' troops have arrived at the town flag.','talk');
     h.speech(s,n,'Tell them to stand by for my call.','talk',h.beat*.48);
     r.reported=true;
    }else (h.musterWalk??h.walk)(s,runner,n,dt,3.6);
   }else if(!r.reported&&(!active(s,runner)||!active(s,n)||s.time-r.arrivedAt>=23))r.reported=true;
   const posted=company.filter(m=>m!==runner||r.reported);
   if(r.woodDuty)delete r.woodDuty;
   const collecting=h.regimentTorchDuty?.(s,posted.filter(m=>m!==cap),dt,()=>true)??new Set();
   const slots=r.posts??={};
   const basis=bearing(q,c),center={...c.camp,dx:basis.x,dy:basis.y};
   const chatter=[];
   for(const [i,m] of posted.entries()){
    const mark=slots[m.id]??=(point(center,(Math.floor(i/5)-1)*1.05,(i%5-2)*1.05));
    if(collecting.has(m.id))continue;
    const dest=h.clear(s,mark.x,mark.y)?mark:c.camp;
    if(walk(s,m,dest,h,dt,.52)){
     if(i<2)h.face(m,m.x-center.x||basis.x,m.y-center.y||basis.y);
     else chatter.push(m);
    }
   }
   if(s.time>=(r.chatAt??0)&&chatter.length>1){
    const i=(r.chatIndex??0)%chatter.length,a=chatter[i],b=chatter[(i+1)%chatter.length];
    h.face(a,b.x-a.x,b.y-a.y);h.face(b,a.x-b.x,a.y-b.y);
    h.speech(s,a,notes[(r.chatIndex??0)%notes.length],'talk');
    h.speech(s,b,['Aye.','I hear you.','Right here with you.'][(r.chatIndex??0)%3],'talk',h.beat*1.3);
    r.chatIndex=(r.chatIndex??0)+1;r.chatAt=s.time+h.beat*12+2;
   }
  }else if(r.phase==='forming'){
   r.formAt??=s.time;r.lastProgress??=s.time;r.formAim??=c.form??staging;
   const before=d(cap,r.formAim);
   if(!Number.isFinite(r.formGap)||before<r.formGap-.34){r.formGap=before;r.lastProgress=s.time;}
   if(!h.clear(s,r.formAim.x,r.formAim.y)||s.time-r.lastProgress>5.5&&before>1.65){
    const fallback=fallbackFormation(s,q,c,cap,h);
    if(d(fallback,r.formAim)>.25){r.formAim=fallback;delete r.leg;delete r.march;}
    r.formGap=d(cap,r.formAim);r.lastProgress=s.time;
   }
   // The actual captain leads; an out-of-position runner still walks back
   // to the regiment but cannot veto the muster.
   marchLeg(s,r,company,r.formAim,dt,h,.38);
   // Once a living captain has physically arrived at the rendezvous, a
   // blocked final slot or stragglers must not make that captain uncommandable.
   // Actual roster members still receive movement targets, never teleports.
   const outdoorRally=!cap.inside&&d(cap,flag)<=Math.max(25,d(c.camp,flag)+5)&&h.clear(s,cap.x,cap.y);
   if(s.time-r.formAt>16&&outdoorRally&&r.arrivedAt!=null&&
       (!at(cap,r.formAim,2.5)||company.filter(m=>at(m,r.formAim,7.25)).length<Math.min(3,company.length))){
    r.formAim={x:cap.x,y:cap.y};delete r.leg;delete r.march;
    for(const m of company)delete m.musterDuty;
    eligibleNote(s,p,c,r,q);
    if(q.phase!=='active'){
     q.phase='active';q.formedAt=s.time;
    }
    continue;
   }
   if(at(cap,r.formAim,2.5)){
    for(const m of all)if(m!==cap&&!at(m,r.formAim,6.0))walk(s,m,r.formAim,h,dt,3.6,3.8);
    const present=company.filter(m=>at(m,r.formAim,7.25));
    const majority=Math.ceil(company.length*.58);
    // Normally wait for a majority. After a bounded regroup, a real
    // outdoor nucleus is enough; the rest retain their own route to posts.
    if(present.length>=majority||s.time-r.formAt>9&&present.length>=Math.min(3,company.length)){
     for(const m of company)delete m.musterDuty;
     eligibleNote(s,p,c,r,q);
     if(q.phase!=='active'){
      q.phase='active';q.formedAt=s.time;
      }
    }
   }
  }
 }
 return q.phase!=='active';
}
