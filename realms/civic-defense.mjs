// Reactive defense is separate from a citizen's job or a caravan's route.
// Only real impacts or contacts a sentry can see enter this state.
const civicDefenseGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const civicDefenseCode=id=>Array.from(String(id)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
const CIVIC_DEFENSE_RANGE=8, CIVIC_DEFENSE_MAX=12;
export function civicAssault(s,n,offender){
 if(!n||n.role||s.people[n.id]!==n||!offender||offender.id===n.id||n.hp<=0)return;
 const old=n.civicAssault;
 n.civicAssault={target:offender.id,x:old?.target===offender.id&&old.until>s.time?old.x:n.x,
  y:old?.target===offender.id&&old.until>s.time?old.y:n.y,until:s.time+9,
  reported:old?.target===offender.id&&old.until>s.time?old.reported:false,
  last:{x:offender.x,y:offender.y,inside:offender.inside??null}};
}
export function civicRetaliates(n,o,now){
 return !!o&&n.civicAssault?.target===o.id&&n.civicAssault.until>now;
}
function civicAssaultThreat(s,n,h,r=9){
 const q=n.civicAssault;
 if(!q||q.until<=s.time){if(q)delete n.civicAssault;return null;}
 const target=h.actor(s,q.target);
 if(!h.living(target)){delete n.civicAssault;return null;}
 return civicDefenseGap(n,target)<=r&&h.same(s,n,target)&&h.notice(s,n,target,r)?target:null;
}
const civicHealthy=(s,n,h)=>!n.child&&n.hp/h.max(s,n)>.27;
function civicDefenseFlee(s,n,target,home,dt,h){
 const old=n.civicFlight, r=n.civicFlight??={until:s.time+2.8,to:null,retry:0};
 if(target){r.until=s.time+2.8;r.last={x:target.x,y:target.y};}
 if(!target&&r.until<=s.time){delete n.civicFlight;return false;}
 h.awake(s,n,true);
 const threat=target??r.last, gap=threat?civicDefenseGap(n,threat):Infinity;
 if(!old&&(n.civicPanicAfter??0)<=s.time){
  n.civicPanicAfter=s.time+8;h.say(s,n,n.child?'Help!':'I’m hurt! I’m getting to safety!');
 }
 if(h.busy(s,n)||!threat)return true;
 const shelter=h.shelter(s,n,home,threat);
 if(shelter){
  if(n.inside!==shelter.id)h.walk(s,n,h.indoor(s,shelter),dt,3.65);
  else if(!target)return true;
  if(!target||n.inside!==shelter.id)return true;
 }
 if(gap>7&&!target)return true;
 if(r.retry<=s.time||!r.to||civicDefenseGap(n,r.to)<.46){
  const angle=Math.atan2(n.y-threat.y,n.x-threat.x);
  const choices=[];
  if(home&&civicDefenseGap(home,threat)>gap+.65&&civicDefenseGap(home,n)>1)choices.push(home);
  for(const step of [3.5,1.75])for(const turn of [0,.68,-.68,1.16,-1.16]){
   choices.push({x:n.x+Math.cos(angle+turn)*step,y:n.y+Math.sin(angle+turn)*step});
  }
  r.to=choices.find(p=>civicDefenseGap(p,threat)>gap+.45&&h.safe(s,n,p))??null;r.retry=s.time+(r.to?.id?1.4:.85);
 }
 if(r.to)h.walk(s,n,r.to,dt,3.65);
 else if(target)h.guard(s,n,target,dt);
 return true;
}
export function civicSelfDefense(s,n,dt,h,home=null){
 if(!h.living(n)||n.role)return false;
 const target=civicAssaultThreat(s,n,h);
 if(n.civicFlight||n.civicAssault?.until>s.time&&!civicHealthy(s,n,h)){
  const last=n.civicAssault?.last;
  if(!target&&last&&!n.civicFlight)civicDefenseFlee(s,n,last,home,0,h);
  if(n.civicFlight||target)return civicDefenseFlee(s,n,target,home,dt,h);
 }
 if(!target)return false;
 h.look(s,n,target);
 if(!h.visible(s,n,target,7))return false;
 const q=n.civicAssault;
 if(!q.reported){
  q.reported=true;
  if((n.civicCryAfter??0)<=s.time){n.civicCryAfter=s.time+7;h.say(s,n,'I’m under attack! I can hold them here!');}
 }
 h.awake(s,n);
 const limit=4-civicDefenseGap(n,q)*.35;
 if(civicDefenseGap(n,target)<=limit&&civicDefenseGap(n,q)<4.6)h.fight(s,n,target,dt,limit);
 else h.guard(s,n,target,dt);
 return true;
}
// The player uses normal Shout. Report only an actually perceived hostile
// to this camp, rather than parsing chat or accepting a client target ID.
export function civicCampWarn(s,camp,n,h){
 if(!h.living(n)||!camp||camp.phase==='lost'||camp.phase==='settled')return;
 const contact=h.near(s,n,CIVIC_DEFENSE_RANGE).filter(target=>target!==n&&h.living(target)&&h.enemy(s,n,target)&&
  h.visible(s,n,target,CIVIC_DEFENSE_RANGE)).sort((a,b)=>civicDefenseGap(n,a)-civicDefenseGap(n,b)||a.id.localeCompare(b.id))[0];
 if(!contact)return false;
 camp.civicWarning={id:contact.id,speaker:n.id,until:s.time+3};
 return true;
}
function civicCampContacts(s,camp,crew,dt,h){
 const seen=new Map(),reporters=new Map();
 const add=(target,n)=>{
  if(!target||seen.size>=CIVIC_DEFENSE_MAX&&!seen.has(target.id))return;
  seen.set(target.id,target);
  const previous=reporters.get(target.id);
  if(n&&(!previous||civicDefenseGap(n,target)<civicDefenseGap(previous,target)))reporters.set(target.id,n);
 };
 const memory=camp.civicDefense;
 for(const n of crew){
  const hit=civicAssaultThreat(s,n,h);
  if(hit)add(hit,n);
  // Distribute idle checks between actors. Contacts already reported below
  // are remembered briefly even if the observer turns to run.
  const phase=civicDefenseCode(n.id)%565*.001;
  if(Math.floor((s.time+phase)/.85)===Math.floor((s.time-dt+phase)/.85)&&!memory?.activeCheck)continue;
  const possible=h.near(s,n,CIVIC_DEFENSE_RANGE).filter(target=>target!==n&&h.living(target)&&h.enemy(s,n,target)&&civicDefenseGap(n,target)<=CIVIC_DEFENSE_RANGE)
   .sort((a,b)=>civicDefenseGap(n,a)-civicDefenseGap(n,b)||a.id.localeCompare(b.id)).slice(0,8);
  // A scout first recognizes danger using the normal perception delay.
  // Once alarmed, they can count a visible group, not only the single
  // individual their sight attention state happens to track.
  if(!memory&&!hit&&!possible.some(o=>h.confirmed(s,n,o,CIVIC_DEFENSE_RANGE)))continue;
  for(const target of possible)if(h.visible(s,n,target,CIVIC_DEFENSE_RANGE))add(target,n);
 }
 const warning=camp.civicWarning;
 if(warning?.until>s.time){
  const target=h.actor(s,warning.id),reporter=h.actor(s,warning.speaker);
  if(h.living(target)&&h.living(reporter)&&h.visible(s,reporter,target,CIVIC_DEFENSE_RANGE))add(target,reporter);
 }else if(warning)delete camp.civicWarning;
 return {seen,reporters};
}
function civicCampClear(s,camp,defense,h,crew,leader){
 const pause=s.time-defense.started;
 for(const k of ['since','forageUntil','forageSurvey','lastForage','campRetry','nightGrace','nextSurvey','progressAt']){
  if(Number.isFinite(camp[k]))camp[k]+=pause;
 }
 delete camp.civicDefense;
 delete camp.civicWarning;
 if(defense.mode==='muster'||defense.mode==='withdraw')
  h.say(s,leader,'All clear! Stand down and return to your duties.');
 for(const n of crew){
  delete n.campDefensePost;
  if(!n.role&&camp.members?.includes(n.id)){
   delete n.civicFlight;
   delete n.civicAssault;
   n.guardUntil=0;
   h.afterBattle?.(s,n);
  }else if(n.civicFlight?.until<=s.time)delete n.civicFlight;
 }
 h.record(s,'camp.defense_clear',{camp:camp.id});
}
function civicSelectPost(s,n,p,axis,side,h,used=[]){
 const posts=[p,...[.55,.95,1.35].flatMap(a=>[
  {x:p.x-axis.x*a-axis.y*a*side,y:p.y-axis.y*a+axis.x*a*side},
  {x:p.x-axis.x*a+axis.y*a*side,y:p.y-axis.y*a-axis.x*a*side}
 ])];
 return posts.find(q=>used.every(p=>civicDefenseGap(p,q)>.52)&&h.safe(s,n,q))??null;
}
// Traveling caravans have no walls to rely on. Split confirmed contacts
// by bearing, then give each available weapon role a defensible post.
function civicNomadPlan(s,center,crew,contacts,policy,h){
 const bearing=p=>Math.atan2(p.y-center.y,p.x-center.x);
 const angleBetween=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 const fronts=[];
 for(const q of contacts){
  const heading=bearing(q),group=fronts.find(f=>angleBetween(f.heading,heading)<Math.PI*.34);
  if(group){group.threats.push(q);continue;}
  fronts.push({heading,threats:[q]});
 }
 // Favor attackers that are already dealing damage, then those about to
 // reach the supplies. A remote, larger group still matters for withdrawal.
 const underAttack=(f,n)=>f.threats.some(q=>civicRetaliates(n,q,s.time));
 fronts.forEach(f=>{f.momentum=f.threats.length*1.65+
  crew.filter(n=>underAttack(f,n)).length*3+
  Math.max(0,7-civicDefenseGap(center,f.threats[0]))*1.4;});
 fronts.sort((a,b)=>b.momentum-a.momentum||a.threats[0].id.localeCompare(b.threats[0].id));
 const main=fronts[0],secondary=fronts[1],eligible=crew.filter(n=>!n.role&&h.living(n)&&civicHealthy(s,n,h)&&!n.civicFlight);
 const close=eligible.filter(n=>h.tacticalRole(s,n)==='melee'),cover=eligible.filter(n=>!close.includes(n));
 const shape=policy==='withdraw'?'ring':secondary&&eligible.length>=4?'split':policy==='muster'?'wedge':'screen';
 const working=shape==='split'?[main,secondary]:[main];
 const slots=new Map(),targets=new Map(),roleNames=new Map(),used=[];
 const place=(n,f,rank,count,melee,index)=>{
  const line=h.tacticalRole(s,n),sidestep=rank-(count-1)/2;
  let angle=f.heading,forward,lateral;
  if(shape==='ring'){
   // Keep spare faces away from the initial front; turn toward fresh
   // contacts on later surveys instead of leaving a vulnerable backside.
   angle+=index*Math.PI*2/Math.max(1,melee?close.length:cover.length)+(melee?0:.29);
   forward=melee?2.15:1.02;lateral=0;
  }else if(melee){
   forward=(shape==='wedge'?2.25:1.65)-Math.abs(sidestep)*(shape==='wedge'?.65:.15);
   lateral=sidestep*.94;
  }else{
   // Flanking ranged positions leave the front clear for shots; casters
   // stay one rank back, where they can support either side.
   const sign=rank%2===0?1:-1;
   forward=line==='magic'?-1.1:-.25;lateral=sign*(line==='magic'?2.05:2.35)+sidestep*.65;
  }
  const axis={x:Math.cos(angle),y:Math.sin(angle)};
  const point={x:center.x+axis.x*forward-axis.y*lateral,y:center.y+axis.y*forward+axis.x*lateral};
  const post=civicSelectPost(s,n,point,axis,lateral>=0?1:-1,h,used);
  if(post)used.push(post);
  slots.set(n.id,{post,base:point});
  targets.set(n.id,f.threats[rank%f.threats.length].id);
  roleNames.set(n.id,line);
 };
 for(const [melee,units] of [[true,close],[false,cover]]){
  // Keep adjacent roles alongside the individuals nearest that direction
  // without broadly retasking the party unto a distant target.
  const assigned=working.map(()=>[]);
  for(const [i,n] of units.entries()){
   let index=0;
   if(working.length===2){
    if(i===1||assigned[0].length>assigned[1].length+1)index=1;
    else if(i>1&&assigned[0].length>assigned[1].length&&
       civicDefenseGap(n,secondary.threats[0])+.55<civicDefenseGap(n,main.threats[0]))index=1;
   }
   assigned[index].push(n);
  }
  assigned.forEach((a,j)=>a.forEach((n,i)=>place(n,working[j],i,a.length,melee,i)));
 }
 return {shape,slots,targets,roleNames,fronts:fronts.map(f=>f.threats[0].id),threat:main.threats[0].id};
}
const civicNomadPlans=new WeakMap();
export function advanceCivicCampDefense(s,camp,center,leader,crew,dt,h){
 if(!h.living(leader)||!crew.length||!center)return false;
 let d=camp.civicDefense;
 let observed=null;
 if(!d||(d.surveyAt??0)<=s.time){
  if(d)d.activeCheck=true;
  observed=civicCampContacts(s,camp,crew,dt,h);
  if(d){delete d.activeCheck;d.surveyAt=s.time+.54;}
 }
 // A fresh sweep examines every available observer while alarmed.
 // No one standing in formation should hold it for stale coordinates.
 // Keep the shorter-range scout/escort contact memory to avoid thrash.
 if(observed&&observed.seen.size===0&&(d?.mode==='muster'||d?.mode==='withdraw')){
  civicCampClear(s,camp,d,h,crew,leader);return false;
 }
 if(observed?.seen.size){
  d=camp.civicDefense??={started:s.time,contacts:{},surveyAt:s.time+.54};
  for(const [id,o] of observed.seen)d.contacts[id]={x:o.x,y:o.y,until:s.time+2.8};
  const keys=Object.keys(d.contacts).sort((a,b)=>d.contacts[b].until-d.contacts[a].until);
  for(const k of keys.slice(CIVIC_DEFENSE_MAX))delete d.contacts[k];
 }
 if(!d)return false;
 const contacts=Object.entries(d.contacts).flatMap(([id,q])=>{
  const who=h.actor(s,id);
  if(!h.living(who)||q.until<=s.time){delete d.contacts[id];return [];}
  return [{id,...q}];
 });
 if(!contacts.length){civicCampClear(s,camp,d,h,crew,leader);return false;}
 contacts.sort((a,b)=>civicDefenseGap(center,a)-civicDefenseGap(center,b)||a.id.localeCompare(b.id));
 const lead=contacts[0],seenThreat=h.actor(s,lead.id);
 const close=contacts.filter(o=>civicDefenseGap(lead,o)<=CIVIC_DEFENSE_RANGE),reported=observed?.reporters.get(lead.id)??h.actor(s,d.reporter);
 const eligible=crew.filter(n=>h.living(n)&&civicHealthy(s,n,h)&&!n.civicFlight);
 const assessed=h.tacticalRole?contacts:close;
 const outranked=assessed.length>eligible.length,direct=crew.some(n=>assessed.some(contact=>civicRetaliates(n,contact,s.time)));
 const helperOrder=(a,b)=>Number(h.armed(b))-Number(h.armed(a))+(civicDefenseGap(a,lead)-civicDefenseGap(b,lead))*.085||b.hp-a.hp||a.id.localeCompare(b.id);
 const fitScout=reported&&!reported.role&&eligible.includes(reported)&&
  (h.armed(reported)||reported.hp/h.max(s,reported)>=.8)&&civicDefenseGap(reported,lead)<4.1;
 const support=eligible.filter(n=>h.armed(n)||n===reported&&fitScout);
 const policy=outranked?'withdraw':direct||assessed.length>=3?'muster':assessed.length===1&&fitScout&&civicDefenseGap(center,lead)>3.2?'self':'assist';
 let plan=h.tacticalRole?civicNomadPlans.get(d):null;
 if(h.tacticalRole&&(!plan||observed?.seen.size||plan.policy!==policy)){
  plan={...civicNomadPlan(s,center,crew,contacts,policy,h),policy};
  civicNomadPlans.set(d,plan);
 }
 const formationChanged=plan&&(d.formation!==plan.shape||d.primary!==plan.threat);
 if(plan){d.formation=plan.shape;d.primary=plan.threat;d.fronts=plan.fronts;}
 
 const changed=!d.mode||d.mode!==policy;
 const shouldOrder=changed||!d.orders||d.leader!==leader.id||d.orders.some(id=>!eligible.some(n=>n.id===id))||d.reorderAt<=s.time;
 if(shouldOrder||formationChanged){
  const formation=policy==='muster'||policy==='withdraw';
  const sorted=support.filter(n=>n!==leader&&n!==reported).sort(helperOrder);
  const helpers=formation?(policy==='muster'?eligible:[]):policy==='self'?[reported]:[
   ...support.filter(n=>n===reported),...sorted,...support.filter(n=>n===leader)
  ].slice(0,Math.min(eligible.length,Math.max(2,close.length+1)));
  d.orders=helpers.map(n=>n.id);d.reporter=reported?.id;d.leader=leader.id;d.mode=policy;d.reorderAt=s.time+2.2;
  if(changed||!d.announced||formationChanged&&(d.formationSaidAt??0)<=s.time){
   if(reported&&!reported.role&&(reported.civicCryAfter??0)<=s.time){
    reported.civicCryAfter=s.time+6;
    h.say(s,reported,policy==='self'?'Hostile ahead! I’ll handle it!':policy==='withdraw'?'We’re outnumbered! Falling back to camp!':'Enemies approaching! Captain, we need help!');
   }
   if(leader!==reported||policy!=='self'){
    const how=plan?.shape==='ring'?'Muster in a ring around the cart! Protect the supplies!':plan?.shape==='split'?'Muster! Two fronts, cover both approaches!':
     plan?.shape==='wedge'?'Muster in a wedge! Close fighters up front, casters and bows behind!':
     policy==='withdraw'?'Muster at the center! Hold together!':policy==='muster'?'Muster! Form a line toward the attack!':
     policy==='self'?'Hold the camp. Let our scout handle it.':(helpers.length?'Cover '+(reported?.name??'the approach')+'! Everyone else, hold here.':'Stay close. No one goes out alone.');
    h.say(s,leader,how,{delay:leader===reported?0.55:0});
   }
   d.announced=true;d.formationSaidAt=s.time+2.2;
   h.record(s,'camp.defense_order',{camp:camp.id,leader:leader.id,reporter:reported?.id,order:policy,responders:d.orders.length,hostiles:assessed.length,...(plan?{formation:plan.shape,fronts:plan.fronts}:null)});
  }
 }
 const length=Math.max(.05,civicDefenseGap(center,lead)),axis=length<.051?{x:1,y:0}:{x:(lead.x-center.x)/length,y:(lead.y-center.y)/length};
 const sorted=[...crew].sort((a,b)=>{
  const rank=n=>n===leader?0:h.armed(n)?1:2;
  return rank(a)-rank(b)||((a.y-center.y)*axis.x-(a.x-center.x)*axis.y)-((b.y-center.y)*axis.x-(b.x-center.x)*axis.y)||a.id.localeCompare(b.id);
 });
 for(const [i,n] of sorted.entries()){
  if(n.role||!h.living(n))continue;
  h.hold(s,n);
  const priority=plan?h.actor(s,plan.targets.get(n.id)??plan.threat):seenThreat;
  const assigned=plan&&d.contacts[plan.targets.get(n.id)??plan.threat];
  // Responders can turn toward a reported position. Visibility and the
  // actual hit are still checked from their own position, never the cart.
  if(assigned&&!h.busy(s,n))h.look(s,n,assigned);
  const personal=civicAssaultThreat(s,n,h),canSee=h.visible(s,n,priority,CIVIC_DEFENSE_RANGE);
  const target=personal??(canSee?priority:plan?contacts.map(o=>h.actor(s,o.id)).find(o=>
   h.visible(s,n,o,CIVIC_DEFENSE_RANGE)):null);
  if(n.civicFlight||!civicHealthy(s,n,h)){
   // Protect the vulnerable: fall behind the line even if the nearest
   // danger is momentarily out of sight.
   const remembered=target;
   if(!n.civicFlight&&!remembered)civicDefenseFlee(s,n,lead,center,dt,h);
   else civicDefenseFlee(s,n,remembered,center,dt,h);
   continue;
  }
  h.awake(s,n);
  if(h.busy(s,n))continue;
  const isResponder=d.orders.includes(n.id),inner=policy==='withdraw';
  if(plan){
   const {post,base}=plan.slots.get(n.id)??{},line=plan.roleNames.get(n.id);
   if(post)n.campDefensePost={mode:policy,shape:plan.shape,base,post};
   else delete n.campDefensePost;
   const gap=target?civicDefenseGap(n,target):Infinity,within=gap<=h.range(s,n)+.10;
   const reached=!post||civicDefenseGap(n,post)<1.18;
   if(target&&(within&&(line==='melee'&&gap<1.48||reached)||policy==='self'&&isResponder)){
    if(h.fight(s,n,target,dt,policy==='self'?5:0))continue;
    if(line!=='melee'&&reached){
     // The preferred target may be behind the shoulders of our own front
     // line. Try at most two observed alternatives with an open shot.
     let retries=0,fired=false;
     for(const q of contacts){
      if(q.id===target.id||civicDefenseGap(n,q)>h.range(s,n))continue;
      const alternate=h.actor(s,q.id);
      if(!h.visible(s,n,alternate,CIVIC_DEFENSE_RANGE))continue;
      retries++;
      if(h.fight(s,n,alternate,dt,0)){fired=true;break;}
      if(retries>=2)break;
     }
     if(fired)continue;
    }
   }
   if(post&&civicDefenseGap(n,post)>.35)h.walk(s,n,post,dt,inner?3.6:3.04);
   else if(target&&isResponder&&!inner&&line==='melee'&&civicDefenseGap(n,center)<5.2&&
       civicDefenseGap(target,center)<(policy==='muster'?4.2:6.0)){
    h.fight(s,n,target,dt,4.9);
   }else if(target)h.guard(s,n,target,dt);
   continue;
  }
  if(!inner&&policy!=='muster'&&isResponder&&target&&civicDefenseGap(n,center)<=9){
   h.fight(s,n,target,dt,5);continue;
  }
  const row=Math.floor(i/4),side=i%4-(Math.min(4,sorted.length-row*4)-1)/2;
  const forward=inner?-.55-row*.8:policy==='muster'?1.35-row*.86:-.35-row*.8;
  const p={x:center.x+axis.x*forward-axis.y*side*.91,y:center.y+axis.y*forward+axis.x*side*.91};
  const old=n.campDefensePost,usable=old&&old.mode===policy&&civicDefenseGap(old.base,p)<.88;
  const post=usable?old.post:civicSelectPost(s,n,p,axis,side>=0?1:-1,h);
  if(!usable)n.campDefensePost={mode:policy,base:p,post};
  if(target&&civicDefenseGap(n,target)<=Math.min(2,h.range(s,n)+.08)&&(!inner||!post||civicDefenseGap(n,post)<1.4)){
   h.fight(s,n,target,dt,0);continue;
  }
  if(post&&civicDefenseGap(n,post)>.38)h.walk(s,n,post,dt,inner?3.6:3.04);
  else if(target||policy==='muster'||inner)h.guard(s,n,target??lead,dt);
 }
 return true;
}
