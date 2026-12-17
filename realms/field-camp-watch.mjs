// Physical garrison orders for RTS field camps. Never spawns soldiers or changes faction identity.
import {distance} from './world.mjs';
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.downed&&!n.rescue&&!n.ghost&&!n.offline&&!n.buried&&!n.child;
const pt=o=>Number.isFinite(o?.x+o?.y);
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const byId=(a,b)=>a.id.localeCompare(b.id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const projected=(g,along,lateral=0)=>({x:g.x+g.dx*along-g.dy*lateral,y:g.y+g.dy*along+g.dx*lateral,inside:null});
const depth=(g,n)=>(n.x-g.x)*g.dx+(n.y-g.y)*g.dy;
const sq=(n,q)=>(n.x-q.x)**2+(n.y-q.y)**2;
const gatesOf=(s,c)=>Object.entries(c.gates??{}).flatMap(([side,g])=>{
 const w=s.walls?.[g.id];return g.built&&w?.gate&&(w.hp??1)>0&&w.warCamp===c.id?[{...g,side}]:[];
});
const marker=(c,role)=>c.id+':'+role;
function captain(s,d,id){
 const u=d.units[id],n=s.people[id];
 return u?.captain&&!u.guard&&live(n)?n:null;
}
function company(s,d,id){
 return Object.values(d.units).filter(u=>u.id===id||u.commander===id).flatMap(u=>!u.guard&&live(s.people[u.id])?[s.people[u.id]]:[]).sort(byId);
}
export function fieldCampStaffView(s,p,d,h){
 const c=h.campTable?.(s,p);
 if(!c?.army||c.owner!==p.role||!d||!live(p))return null;
 const security=c.security??{},gates=gatesOf(s,c);
 const choices=Object.values(d.units).filter(u=>captain(s,d,u.id)).map(u=>{
  const n=s.people[u.id],rows=company(s,d,u.id);
  const available=rows.filter(o=>distance(o,c)<=c.radius+45).length;
  return {id:u.id,name:n.name,count:rows.length,available};
 }).sort((a,b)=>a.name.localeCompare(b.name));
 return {id:c.id,gate:security.gateCaptain??null,patrol:security.patrolCaptain??null,
  gates:gates.length,gateStaff:Object.keys(security.posts??{}).length,patrols:security.patrols?.length??0,choices};
}
export function assignFieldCampStaff(s,p,d,a,h){
 const view=fieldCampStaffView(s,p,d,h);
 if(!view)return no('Use the command table inside your own field camp.');
 const {position,id}=a;if(!['gate','patrol'].includes(position)||id!==null&&typeof id!=='string')return no('Choose a gate or patrol captain.');
 const candidate=id&&view.choices.find(n=>n.id===id);
 if(id&&(!candidate||candidate.available<2))return no('Choose an available field captain with at least two soldiers near camp.');
 if(id&&(position==='gate'?view.patrol:view.gate)===id)return no('Assign a different captain to the other post.');
 const c=h.campTable(s,p),w=c.security??={};
 const k=position==='gate'?'gateCaptain':'patrolCaptain';
 if(id)w[k]=id;else delete w[k];
 delete w.rosterStamp;delete w.nextRoster;
 if(candidate)h.speech?.(s,s.people[id],position==='gate'?'My regiment will hold the gates.':'My regiment will patrol the perimeter.','talk');
 return ok(candidate?candidate.name+' assigned to '+(position==='gate'?'gate watch.':'camp patrols.'):'Camp post relieved.');
}
const runtime=new WeakMap();
function working(c){
 let a=runtime.get(c);if(!a){a={slots:new Map(),routes:null,retreat:new Map(),pace:new Map()};runtime.set(c,a);}return a;
}
function reconcile(s,c,d,gates){
 const w=c.security;if(!w)return;
 if((w.nextRoster??0)>s.time)return;w.nextRoster=s.time+.64;
 for(const key of ['patrolCaptain','gateCaptain'])if(w[key]&&!captain(s,d,w[key]))delete w[key];
 const employ=(id)=>id?company(s,d,id).filter(n=>distance(n,c)<=c.radius+54):[];
 const guards=employ(w.gateCaptain),patrol=employ(w.patrolCaptain);
 const stamp=[gates.map(g=>g.id).join(','),w.gateCaptain,w.patrolCaptain,guards.map(n=>n.id).join(','),patrol.map(n=>n.id).join(',')].join('/');
 if(w.rosterStamp===stamp)return;
 w.rosterStamp=stamp;
 const posts=Object.create(null),patrols=[];
 // Post one outside and one inside before doubling the two sides.
 // With a full regiment the four slots are one on each jamb, inside and out.
 for(const [i,n] of guards.slice(0,gates.length*4).entries()){
  const g=gates[i%gates.length],slot=Math.floor(i/gates.length);
  posts[n.id]={side:g.side,gate:g.id,outer:slot%2===0,jamb:slot<2?-1:1};
 }
 if(patrol.length>=2&&gates.length){
  const count=Math.ceil(patrol.length/4),size=Math.floor(patrol.length/count),rem=patrol.length%count;
  for(let i=0,k=0;i<count;i++){
   const ids=patrol.slice(k,k+=size+(i<rem?1:0)).map(n=>n.id);
   patrols.push({id:i,members:ids,way:i,gate:gates[i%gates.length].id});
  }
 }
 w.posts=posts;w.patrols=patrols;
 const data=working(c);data.patrolIds=new Set(patrols.flatMap(q=>q.members));
 data.slots.clear();data.routes=null;data.retreat.clear();data.pace.clear();
}
function repose(s,c,gate,n,dest,dt,h){
 if(n.inside)return h.walk(s,n,dest,dt,2.7);
 const side=depth(gate,n),end=depth(gate,dest);
 const d=working(c),saved=d.retreat.get(n.id);
 const needs=side*end<0&&Math.abs(end)>.45;
 if(!needs&&!saved)return h.walk(s,n,dest,dt,2.8);
 const toSide=Math.sign(end)||1;
 if(saved&&saved.gate!==gate.id)d.retreat.delete(n.id);
 if(Math.abs(depth(gate,n))>1.12&&Math.sign(side)===toSide){
  d.retreat.delete(n.id);return h.walk(s,n,dest,dt,2.8);
 }
 d.retreat.set(n.id,{gate:gate.id});
 const flank=-((n.x-gate.x)*gate.dy)+(n.y-gate.y)*gate.dx;
 const cross=Math.abs(side)>.42&&Math.sign(side)!==toSide&&Math.abs(flank)>.23?
  projected(gate,-toSide*clamp(Math.abs(side),.82,2.9),0):projected(gate,toSide*1.25,0);
 if(distance(n,gate)<3.35)h.fieldGateOpen?.(s,c,gate,n);
 return h.walk(s,n,cross,dt,3.05);
}
function postPoint(s,c,g,post,h){
 const data=working(c),key=g.id+'/'+post.outer+'/'+post.jamb;
 const old=data.slots.get(key);if(old?.revision===s.mapRevision)return old.point;
 const d=post.outer?1:-1;
 const samples=[1.18,1.65,2.05].flatMap(along=>[.75,1.05,1.34].map(l=>projected(g,d*along,post.jamb*l)));
 const point=samples.find(q=>h.clear(s,q.x,q.y))??projected(g,d*1.2,post.jamb*.8);
 data.slots.set(key,{revision:s.mapRevision,point});return point;
}
function patrolRoute(s,c,base,h){
 const d=working(c);if(d.routes?.stamp===s.mapRevision)return d.routes.points;
 const points=[];
 for(let i=0;i<20;i++){
  const a=2*Math.PI*i/20,r=c.radius;
  const p=[3.3,4.2,5.6,7.2].flatMap(x=>[0,.08,-.08].map(t=>({x:c.x+Math.cos(a+t)*(r+x),y:c.y+Math.sin(a+t)*(r+x),inside:null}))).find(q=>h.clear(s,q.x,q.y));
  if(p)points.push(p);
 }
 d.routes={stamp:s.mapRevision,points:points.length?points:[projected(base,2.4,0)]};return d.routes.points;
}
function hostileSeen(s,c,n,h,range){
 return h.nearCombat(s,n.x,n.y,range).find(q=>live(q)&&!q.inside&&q!==n&&sq(n,q)<=range*range&&distance(q,c)<c.radius+11&&h.isEnemyOf(s,n,q)&&h.reactionVisible(s,n,q));
}
function alertScan(s,c,d,gates,h,night){
 const w=c.security;if((w.nextAlert??0)>s.time)return;w.nextAlert=s.time+.28;
 const previous=w.alarm;
 const watchers=Object.entries(w.posts??{}).flatMap(([id,o])=>{
  const n=s.people[id],g=gates.find(a=>a.id===o.gate);
  return live(n)&&g&&!n.inside&&distance(n,g)<3.9?[{n,g,post:true}]:[];
 });
 if(!night)for(const group of w.patrols??[]){
  const n=group.members.map(id=>s.people[id]).find(n=>live(n)&&!n.inside);
  if(n)watchers.push({n,g:null});
 }
 for(const {n,g,post} of watchers){
  const foe=hostileSeen(s,c,n,h,post?12:8);
  if(!foe)continue;
  const gate=g??gates.slice().sort((a,b)=>sq(a,foe)-sq(b,foe))[0];
  if(!gate)continue;
  w.alarm={gate:gate.id,foe:foe.id,until:s.time+2.15};
  if(!previous||previous.gate!==gate.id){
   h.speech?.(s,n,'To arms! Hostiles at the '+gate.side+' gate!','shout');
   h.noteWorld?.(s,'war.camp_alarm',{camp:c.id,gate:gate.id,reporter:n.id,hostile:foe.id});
  }
  return;
 }
 if(previous&&previous.until<=s.time){
  delete w.alarm;
  const n=s.people[w.patrolCaptain]??s.people[w.gateCaptain];
  if(live(n))h.speech?.(s,n,'All clear! Back to your posts.','shout');
 }
}
const actor=(s,id)=>s.people[id]??s.foes?.[id]??s.elementalGolems?.[id]??Object.values(s.players??{}).find(o=>o.id===id);
function returnFire(s,n,w,h){
 const foe=actor(s,n.warLastHostileActor);
 if(!live(foe)||n.warLastHostileHit<s.time-1.8||!h.isEnemyOf(s,n,foe)||!h.reactionVisible(s,n,foe))return false;
 if(!h.musterAttackBusy(s,n))h.musterStrike(s,n,foe);
 return distance(n,foe)<=h.engagementReach(s,n)+.1;
}
function runPatrol(s,c,group,gates,dt,h,night,used){
 const w=c.security,list=group.members.map(id=>s.people[id]).filter(live);
 if(!list.length)return;
 const lead=list[0],alarm=w.alarm,foe=actor(s,alarm?.foe);
 const ready=alarm&&live(foe)&&alarm.until>s.time&&distance(c,foe)<c.radius+11;
 const g=(ready&&gates.find(g=>g.id===alarm.gate))||gates.find(g=>g.id===group.gate)||gates[0];
 const inside=night&&!ready,route=inside||ready?[]:patrolRoute(s,c,g,h);
 const index=(group.way??0)%Math.max(1,route.length);
 const rally=projected(g,inside?-4:1.75,(group.id%3-1)*1.7);
 const routePoint=route[index],goal=ready?rally:inside?rally:routePoint;
 if(!inside&&!ready){
  const membersReady=list.filter(n=>distance(n,routePoint)<3.45).length;
  const now=working(c).pace.get(group.id);
  if(now?.way!==index||distance(lead,routePoint)<(now?.dist??Infinity)-.4)
   working(c).pace.set(group.id,{way:index,dist:distance(lead,routePoint),retryAt:s.time+14});
  if(distance(lead,routePoint)<1.05&&membersReady>=Math.ceil(list.length*.60)||now?.way===index&&now.retryAt<s.time){group.way=(index+1)%route.length;}
 }
 for(const [i,n] of list.entries()){
  used.add(n.id);h.upkeep(s,n,dt);n.bed=false;delete n.fieldAsleep;
  if(returnFire(s,n,w,h))continue;
  if(ready&&h.isEnemyOf(s,n,foe)){
   if(depth(g,n)<.65&&depth(g,foe)>.55&&distance(n,g)<c.radius*1.75){repose(s,c,g,n,rally,dt,h);continue;}
   h.fieldCampFight?.(s,n,foe,dt);continue;
  }
  const dir=Math.atan2(goal.y-lead.y,goal.x-lead.x),row=(i>>1)+1,side=i%2===0?-1:1;
  let to=i===0?goal:{x:goal.x-Math.cos(dir)*row*.70-Math.sin(dir)*side*.48,y:goal.y-Math.sin(dir)*row*.70+Math.cos(dir)*side*.48,inside:null};
  if(!h.clear(s,to.x,to.y))to=goal;
  const crossing=gates.filter(q=>depth(q,n)*depth(q,to)<0).sort((a,b)=>distance(a,n)+distance(a,to)-distance(b,n)-distance(b,to))[0]??g;
  const exterior=distance(n,c)>c.radius+.30,targetExterior=distance(to,c)>c.radius+.30;
  const continuing=working(c).retreat.get(n.id);
  const gate=continuing?gates.find(v=>v.id===continuing.gate)??crossing:crossing;
  if(continuing||exterior!==targetExterior)repose(s,c,gate,n,to,dt,h);
  else if(distance(n,to)>.45||n.inside)h.walk(s,n,to,dt,2.75);
 }
}
export function tickFieldCampWatch(s,p,d,dt,h){
 const used=new Set(),c=p&&h.camp?.(s,p);
 if(!c?.army||c.owner!==p.role||!c.security){
  for(const u of Object.values(d.units))if(u.campDuty)delete u.campDuty;
  return used;
 }
 const gates=gatesOf(s,c),w=c.security;
 reconcile(s,c,d,gates);
 for(const u of Object.values(d.units)){
  if(w.posts?.[u.id])u.campDuty=marker(c,'gate');
  else if(working(c).patrolIds?.has(u.id)??w.patrols?.some(o=>o.members.includes(u.id)))u.campDuty=marker(c,'patrol');
  else if(u.campDuty)delete u.campDuty;
 }
 if(!gates.length)return used;
 const night=!!h.fieldCampNight(s);
 alertScan(s,c,d,gates,h,night);
 for(const [id,post] of Object.entries(w.posts??{})){
  const n=s.people[id],g=gates.find(g=>g.id===post.gate);if(!live(n)||!g)continue;
  used.add(id);h.upkeep(s,n,dt);n.bed=false;delete n.fieldAsleep;
  if(returnFire(s,n,w,h))continue;
  const foe=actor(s,w.alarm?.foe);
  if(live(foe)&&distance(n,foe)<=h.engagementReach(s,n)+.1&&h.isEnemyOf(s,n,foe)&&h.reactionVisible(s,n,foe)){
   if(!h.musterAttackBusy(s,n))h.musterStrike(s,n,foe);
   continue;
  }
  const to=postPoint(s,c,g,post,h);
  if(distance(n,to)>.32||n.inside)repose(s,c,g,n,to,dt,h);
  if(!h.musterAttackBusy(s,n))h.face(n,g.dx,g.dy);
 }
 for(const group of w.patrols??[])runPatrol(s,c,group,gates,dt,h,night,used);
 return used;
}
