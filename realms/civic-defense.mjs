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
 if(h.friendly?.(s,n,target)){
  // Discard old saved grievances and panic when the offender is a party member.
  delete n.civicAssault;delete n.civicFlight;return null;
 }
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
 const contact=h.near(s,n,CIVIC_DEFENSE_RANGE).filter(target=>civicCombatContact(s,n,target,h,CIVIC_DEFENSE_RANGE)&&
  h.visible(s,n,target,CIVIC_DEFENSE_RANGE)).sort((a,b)=>civicDefenseGap(n,a)-civicDefenseGap(n,b)||a.id.localeCompare(b.id))[0];
 if(!contact)return false;
 camp.civicWarning={id:contact.id,speaker:n.id,until:s.time+3};
 return true;
}
// An observer can initially signal any suspicious approach, but an opponent
// who has stopped at the perimeter (or can't reach the caravan) eventually
// becomes a watched contact, not a reason to cancel all travel/work forever.
const CIVIC_CARAVAN_ALERT=2.65,CIVIC_CARAVAN_WATCH_LIMIT=20;
function civicCaravanThreat(s,camp,center,target,n,h){
 if(!h.activeThreat)return true; // Existing non-caravan defenses are unchanged.
 const tracks=camp.civicContactWatch??={};
 let watch=Object.hasOwn(tracks,target.id)?tracks[target.id]:null;
 if(!watch){
  watch={closest:civicDefenseGap(target,center),seen:s.time,until:s.time+CIVIC_CARAVAN_ALERT};
  Object.defineProperty(tracks,target.id,{value:watch,enumerable:true,configurable:true,writable:true});
 }
 if(watch.seen<s.time){
  const range=civicDefenseGap(target,center);
  // Only real progress toward the camp extends an approach. Circling or
  // fidgeting at the same perimeter should not keep everybody on hold.
  if(range<(watch.closest??range)-.24){watch.closest=range;watch.until=s.time+CIVIC_CARAVAN_ALERT;}
  watch.seen=s.time;
 }
 if(h.activeThreat(s,n,target,center))watch.until=s.time+CIVIC_CARAVAN_ALERT;
 return watch.until>s.time;
}
function civicTrimContactWatch(s,camp){
 const watch=camp.civicContactWatch;if(!watch)return;
 const recent=Object.entries(watch).filter(([,q])=>q?.seen>=s.time-12);
 const keep=new Set(recent.sort((a,b)=>b[1].seen-a[1].seen||
  b[1].until-a[1].until||a[0].localeCompare(b[0])).slice(0,CIVIC_CARAVAN_WATCH_LIMIT).map(([id])=>id));
 for(const id of Object.keys(watch))if(!keep.has(id))delete watch[id];
 if(!Object.keys(watch).length)delete camp.civicContactWatch;
}
function civicCombatContact(s,n,target,h,range){
 // A serialized report is a hint, not permission to fight. Downed,
 // resting, allied, departed and cross-floor actors are not live threats.
 return h.living(target)&&target!==n&&!target.bed&&!target.rest&&!target.rescue&&
  h.same(s,n,target)&&h.enemy(s,n,target)&&civicDefenseGap(n,target)<=range;
}
function civicCampContacts(s,camp,center,crew,dt,h){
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
  if(hit&&civicCombatContact(s,n,hit,h,9))add(hit,n);
  // Distribute idle checks between actors. Contacts already reported below
  // are remembered briefly even if the observer turns to run.
  const phase=civicDefenseCode(n.id)%565*.001;
  if(Math.floor((s.time+phase)/.85)===Math.floor((s.time-dt+phase)/.85)&&!memory?.activeCheck)continue;
  const possible=h.near(s,n,CIVIC_DEFENSE_RANGE).filter(target=>civicCombatContact(s,n,target,h,CIVIC_DEFENSE_RANGE))
   .sort((a,b)=>civicDefenseGap(n,a)-civicDefenseGap(n,b)||a.id.localeCompare(b.id)).slice(0,8);
  // A scout first recognizes danger using the normal perception delay.
  // Once alarmed, they can count a visible group, not only the single
  // individual their sight attention state happens to track.
  if(!memory&&!hit&&!possible.some(o=>h.confirmed(s,n,o,CIVIC_DEFENSE_RANGE)))continue;
  for(const target of possible)if(h.visible(s,n,target,CIVIC_DEFENSE_RANGE)&&civicCaravanThreat(s,camp,center,target,n,h))add(target,n);
 }
 const warning=camp.civicWarning;
 if(warning?.until>s.time){
  const target=h.actor(s,warning.id),reporter=h.actor(s,warning.speaker);
  if(h.living(reporter)&&civicCombatContact(s,reporter,target,h,CIVIC_DEFENSE_RANGE)&&h.visible(s,reporter,target,CIVIC_DEFENSE_RANGE)&&civicCaravanThreat(s,camp,center,target,reporter,h))add(target,reporter);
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
 if(defense.mustered||defense.mode==='muster'||defense.mode==='withdraw'||h.activeThreat&&defense.mode==='assist')
  h.say(s,leader,'All clear! Stand down and return to your duties.',h.activeThreat?{voice:'talk'}:undefined);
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
// Regiment grid: each usable weapon gets its own compact, centered grid.
// Spread across at most two fronts; rear groups never replace the screen.
export function captainDetachmentPlan(s,center,crew,contacts,policy,h){
 const bearing=p=>Math.atan2(p.y-center.y,p.x-center.x);
 const gapAngle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),fronts=[];
 for(const target of contacts){
  const heading=bearing(target),f=fronts.find(q=>gapAngle(q.heading,heading)<Math.PI*.34);
  if(f)f.threats.push(target);else fronts.push({heading,threats:[target]});
 }
 const underAttack=(f,n)=>f.threats.some(q=>civicRetaliates(n,q,s.time));
 for(const f of fronts)f.momentum=f.threats.length*1.65+crew.filter(n=>underAttack(f,n)).length*3+
  Math.max(0,7-civicDefenseGap(center,f.threats[0]))*1.4;
 fronts.sort((a,b)=>b.momentum-a.momentum||a.threats[0].id.localeCompare(b.threats[0].id));
 const fit=crew.filter(n=>!n.role&&h.living(n)&&civicHealthy(s,n,h)&&!n.civicFlight);
 const kits={melee:[],ranged:[],magic:[]};
 for(const n of fit){const line=h.tacticalRole(s,n);(Object.hasOwn(kits,line)?kits[line]:kits.melee).push(n);}
 const splitting=fronts.length>1&&fit.length>=4&&kits.melee.length>=2&&
  gapAngle(fronts[0].heading,fronts[1].heading)>=Math.PI*.34;
 const working=fronts.slice(0,splitting?2:1),total=working.length;
 const shape=policy==='withdraw'?'ring':splitting?'split':policy==='muster'?'wedge':'screen';
 const slots=new Map(),targets=new Map(),roleNames=new Map(),positions=new Map(),lanes=[],used=[];
 if(!total)return {shape,slots,targets,roleNames,positions,fronts:[],lanes,threat:null};
 const work=working.map((f,i)=>({...f,i,melee:[],ranged:[],magic:[],rows:[]}));
 for(const [line,units] of Object.entries(kits)){
  const unassigned=units.slice().sort((a,b)=>a.id.localeCompare(b.id));
  if(total===2&&unassigned.length>1){
   // A split reserves somebody of every available role on each front;
   // allocate extras by distance, with a slight bias toward the larger threat.
   for(const f of work){
    unassigned.sort((a,b)=>civicDefenseGap(a,f.threats[0])-civicDefenseGap(b,f.threats[0])||a.id.localeCompare(b.id));
    f[line].push(unassigned.shift());
   }
  }
  for(const n of unassigned){
   const index=total===2&&work[1][line].length<Math.max(1,work[0][line].length+1)&&
     (work[0][line].length>work[1][line].length+1||civicDefenseGap(n,work[1].threats[0])+1<civicDefenseGap(n,work[0].threats[0]))?1:0;
   work[index][line].push(n);
  }
 }
 for(const f of work){
  const axis={x:Math.cos(f.heading),y:Math.sin(f.heading)},across={x:-axis.y,y:axis.x};
  let lineLead=policy==='withdraw'?1.38:2.10;
  const outwardShift=total===2?(f.i===0?-1:1)*.45:0;
  for(const line of ['melee','ranged','magic']){
   const members=f[line].sort((a,b)=>((a.x-b.x)*across.x+(a.y-b.y)*across.y)||a.id.localeCompare(b.id));
   if(!members.length)continue;
   const width=Math.ceil(Math.sqrt(members.length)),depth=Math.ceil(members.length/width);
   for(const [i,n] of members.entries()){
    const row=Math.floor(i/width),qty=Math.min(width,members.length-row*width),side=i%width-(qty-1)*.5;
    const forward=lineLead-row*.85;
    const lateral=side*(line==='melee'?1.02:.97)+outwardShift+(line==='ranged'?.48:line==='magic'?-.47:0);
    const angle=f.heading+(i-(members.length-1)*.5)*Math.min(.71,Math.PI/Math.max(2,members.length));
    const radius=line==='melee'?2.3:line==='ranged'?1.36:.72;
    const base=policy==='withdraw'?{x:center.x+Math.cos(angle)*radius,y:center.y+Math.sin(angle)*radius}:
     {x:center.x+axis.x*forward+across.x*lateral,y:center.y+axis.y*forward+across.y*lateral};
    const post=civicSelectPost(s,n,base,axis,lateral<0?-1:1,h,used);
    if(post)used.push(post);
    const order={n,front:f.i,row,line,post,base,axis};
    slots.set(n.id,{post,base});positions.set(n.id,order);
    targets.set(n.id,f.threats[i%f.threats.length].id);roleNames.set(n.id,line);
    if(line==='melee')(f.rows[row]??=[]).push(order);
   }
   lineLead-=depth*.85+.85;
  }
  lanes.push(f);
 }
 return {shape,slots,targets,roleNames,positions,fronts:fronts.map(f=>f.threats[0].id),lanes,threat:fronts[0].threats[0].id,center};
}
export function captainDetachmentCommands(s,leader,plan,policy,h,orders){
 const now=s.time;
 const notify=(key,text)=>{
  if(!(orders.quiet?.[key]>now)){(orders.quiet??={})[key]=now+2.6;h.say(s,leader,text);}
 };
 for(const f of plan.lanes){
  const state=(orders.lanes??={})[f.i]??={holdRow:0};
  const targets=f.threats.map(o=>h.actor(s,o.id)).filter(o=>h.living(o));
  const canSee=(n,o,range)=>civicCombatContact(s,n,o,h,range)&&(!h.visible||h.visible(s,n,o,range));
  const nearest=(entries,margin=0)=>Math.min(Infinity,...entries.flatMap(({n})=>targets.map(o=>{
   if(!canSee(n,o,CIVIC_DEFENSE_RANGE))return Infinity;
   return civicDefenseGap(n,o)-margin*(h.range(s,n)??1);
  })));
  const firstWithin=f.rows.findIndex(row=>nearest(row,1)<=.12);
  state.holdRow=firstWithin<0?0:firstWithin;
  const front=(f.rows[0]??[]).filter(({n})=>civicHealthy(s,n,h)&&!n.civicFlight&&h.tacticalRole(s,n)==='melee');
  const allowsCharge=(n,o,gap)=>canSee(n,o,gap)&&(!h.chargeAllowed||h.chargeAllowed(n,o,plan.center));
  const current=targets.find(o=>o.id===state.target);
  const charging=policy==='muster'&&state.chargeUntil>now&&current&&
   front.some(({n})=>allowsCharge(n,current,5.5));
  // A limited scout/escort response cannot give the line a Charge it won't
  // execute. Start only with a presently visible opponent within reach of
  // an able front member, and tie the order to that actual opponent.
  let charge=null;
  if(!charging&&policy==='muster'&&f.threats.length<=f.melee.length+2&&!(state.chargeAfter>now)){
   for(const o of targets)for(const {n} of front){
    if(h.busy?.(s,n))continue;
    const gap=civicDefenseGap(n,o);
    if(gap>Math.max(1.15,(h.range(s,n)??1)+.12)&&gap<=4.05&&
       (!charge||gap<charge.gap)&&allowsCharge(n,o,4.05))charge={target:o.id,gap};
   }
  }
  if(charge){
   state.mode='charge';state.chargeUntil=now+2.3;state.chargeAfter=now+6;state.target=charge.target;
   notify('melee','Melee front row, charge!');
  }else if(!charging){
   if(f.melee.length&&state.mode!=='hold'&&policy==='muster'&&targets.some(o=>f.melee.some(n=>canSee(n,o,CIVIC_DEFENSE_RANGE))))
    notify('melee','Melee, hold the line!');
   state.mode='hold';state.chargeUntil=0;delete state.target;
  }
  for(const type of ['ranged','magic']){
   const ready=f[type].some(n=>targets.some(o=>canSee(n,o,h.range(s,n)+.04)));
   if(ready){
    if(!(state[type]>now))notify(type,type==='ranged'?'Ranged detachment, fire!':'Casters, cover the front!');
    state[type]=now+.63;
   }
  }
 }
 return orders.lanes??{};
}
const civicNomadPlans=new WeakMap();
export function advanceCivicCampDefense(s,camp,center,leader,crew,dt,h){
 if(!h.living(leader)||!crew.length||!center)return false;
 let d=camp.civicDefense;
 let observed=null;
 if(!d||(d.surveyAt??0)<=s.time){
  if(d)d.activeCheck=true;
  observed=civicCampContacts(s,camp,center,crew,dt,h);
  if(h.activeThreat)civicTrimContactWatch(s,camp);
  if(d){delete d.activeCheck;d.surveyAt=s.time+.54;}
 }
 // A fresh sweep examines every available observer while alarmed.
 // No one standing in formation should hold it for stale coordinates.
 // Keep the shorter-range scout/escort contact memory to avoid thrash.
 if(d&&observed&&observed.seen.size===0&&(h.activeThreat||d.mode==='muster'||d.mode==='withdraw')){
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
  if(q.until<=s.time||!crew.some(n=>h.living(n)&&civicCombatContact(s,n,who,h,9))){delete d.contacts[id];return [];}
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
  d.detachmentAnchor??={x:leader.x,y:leader.y};
  plan={...captainDetachmentPlan(s,d.detachmentAnchor,crew.filter(n=>n!==leader),contacts,policy,h),policy};
  civicNomadPlans.set(d,plan);
 }
 const formationChanged=plan&&(d.formation!==plan.shape||d.primary!==plan.threat);
 if(plan){d.formation=plan.shape;d.primary=plan.threat;d.fronts=plan.fronts;}
 
 // Reporting one last hostile can downgrade the current response to an
 // escort/assist. Still tell the crew when its earlier muster is cleared.
 if(d.mode==='muster'||d.mode==='withdraw'||policy==='muster'||policy==='withdraw')d.mustered=true;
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
 const detach=plan&&captainDetachmentCommands(s,leader,plan,policy,h,d.detachOrders??={});
 const length=Math.max(.05,civicDefenseGap(center,lead)),axis=length<.051?{x:1,y:0}:{x:(lead.x-center.x)/length,y:(lead.y-center.y)/length};
 const sorted=[...crew].sort((a,b)=>{
  const rank=n=>n===leader?0:h.armed(n)?1:2;
  return rank(a)-rank(b)||((a.y-center.y)*axis.x-(a.x-center.x)*axis.y)-((b.y-center.y)*axis.x-(b.x-center.x)*axis.y)||a.id.localeCompare(b.id);
 });
 for(const [i,n] of sorted.entries()){
  if(n.role||!h.living(n))continue;
  h.hold(s,n);
  const assignment=plan?.positions.get(n.id),rowOrder=detach?.[assignment?.front];
  const chargeId=assignment?.line==='melee'&&assignment.row===0&&rowOrder?.mode==='charge'&&d.orders.includes(n.id)?rowOrder.target:null;
  const priorityId=plan&&(chargeId??plan.targets.get(n.id)??plan.threat);
  const priority=plan?h.actor(s,priorityId):seenThreat;
  const assigned=plan&&d.contacts[priorityId];
  // Responders can turn toward a reported position. Visibility and the
  // actual hit are still checked from their own position, never the cart.
  if(assigned&&!h.busy(s,n))h.look(s,n,assigned);
  const isVisible=o=>civicCombatContact(s,n,o,h,CIVIC_DEFENSE_RANGE)&&h.visible(s,n,o,CIVIC_DEFENSE_RANGE);
  const strike=civicAssaultThreat(s,n,h),personal=isVisible(strike)?strike:null;
  const target=personal??(isVisible(priority)?priority:plan?contacts.map(o=>h.actor(s,o.id)).find(isVisible):null);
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
   if(n===leader){if(target)h.look(s,n,target);continue;}
   const {post,base,line,row,front}=assignment??{},orders=rowOrder;
   if(!assignment)continue;
   if(post)n.campDefensePost={mode:policy,shape:plan.shape,base,post,line,row,front};
   else delete n.campDefensePost;
   const gap=target?civicDefenseGap(n,target):Infinity,reached=!post||civicDefenseGap(n,post)<.78;
   if(line==='melee'){
    const anchor=d.detachmentAnchor??center;
    const charged=chargeId?h.actor(s,chargeId):null;
    if(charged&&isVisible(charged)&&(!h.chargeAllowed||h.chargeAllowed(n,charged,anchor))&&
       h.fight(s,n,charged,dt,5.5,true))continue;
    if(target&&isResponder&&(policy==='self'||policy==='assist')&&
       civicDefenseGap(n,anchor)<7.3&&h.fight(s,n,target,dt,5))continue;
    if(target&&row===(orders?.holdRow??0)&&gap<=h.range(s,n)+.10&&h.fight(s,n,target,dt,0))continue;
   }else if(target&&reached&&orders?.[line]>s.time){
    const attack=(q,loose)=>isVisible(q)&&
     (h.detachmentFight?h.detachmentFight(s,n,q,loose):h.fight(s,n,q,dt,0));
    const possible=[target,...contacts.map(o=>h.actor(s,o.id)).filter(o=>o&&o!==target)].slice(0,4);
    if(possible.some(q=>civicDefenseGap(n,q)<=h.range(s,n)+.05&&attack(q,false)))continue;
    if(line==='ranged'&&gap>h.range(s,n)&&gap<=h.range(s,n)+2&&attack(target,true))continue;
   }
   if(post&&civicDefenseGap(n,post)>.31)h.walk(s,n,post,dt,inner?3.6:3.04);
   else if(target)h.guard(s,n,target,dt);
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
