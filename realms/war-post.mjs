import {buildingWorkRate} from './building-levels.mjs';
import {distance} from './world.mjs';
import {civicRankLevel} from './civic-ranks.mjs';
import {prepareRoyalRegiment,royalRegimentReady,royalRegimentRoster,recallRoyalRegiment} from './royal-regiments.mjs';

export const WAR_POST_ORDERS={
 reinforce:'Request reinforcements',
 aidTown:'Aid selected settlement',
 aidCaptain:'Aid selected captain',
 assemble:'Assemble War Party'
};
const wpOwn=(o,k)=>typeof k==='string'&&o&&Object.hasOwn(o,k)?o[k]:null;
const wpLive=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.buried;
const wpReady=n=>wpLive(n)&&!n.offline&&!n.child;
const wpPoint=n=>Number.isFinite(n?.x)&&Number.isFinite(n?.y);
const wpId=n=>n.role>=2?('p:'+n.role+':'+(n.familyIdentity??n.id)+':'+(n.life??0)):('n:'+n.id);
const wpPlayers=s=>Object.values(s.players??{}).filter(p=>p?.role>=2);
const wpBook=s=>s.warPost??={known:{},letters:{},columns:{},paths:{}};
function wpRecord(s,p){
 const known=wpBook(s).known,key=wpId(p);
 if(known[key])return known[key];
 // An heir or fresh character has not met their predecessor's contacts.
 // Remove obsolete knowledge from the persistent book, not the letters.
 const current=new Set(wpPlayers(s).map(wpId));current.add(key);
 for(const id of Object.keys(known))if(!current.has(id))delete known[id];
 return known[key]={people:{},towns:{}};
}
const wpFlag=(s,id)=>{const f=wpOwn(s.buildings,id);return f?.type==='flag'&&wpLive(f)?f:null;};
const wpTown=(s,flag)=>Object.values(s.director?.towns??{}).find(t=>t.flag===flag);
const wpLabel=(s,id)=>wpTown(s,id)?.name??s.buildings?.[id]?.name??'Settlement';
const wpRegiments=s=>Object.values(s.director?.royalRegiments??{});
const wpIsPost=(s,b)=>b?.type==='posthouse'&&wpLive(b)&&!!wpFlag(s,b.flag);
const wpNear=(s,a,b,h,max=2.6)=>wpPoint(a)&&wpPoint(b)&&distance(a,b)<=max&&(h.inSameSpace?.(s,a,b)??((a.inside??null)===(b.inside??null)));
const wpName=n=>n?.name??(n?.role>=2?'Hero '+n.role:'Officer');
const wpAnswer=(ok,message,rest={})=>({ok,message,...rest});
const wpClock=s=>Number.isFinite(s.time)?s.time:0;
const wpNotes=(s,h,type,props)=>h.noteWorld?.(s,type,props);
const wpClose=['returned','lost','cancelled'];
const wpReport=(s,h,person,speaker,message,id)=>{if(person?.role>=2)h.pushReport?.(s,speaker,message,'message',{privateTo:person.role,post:id});};
const wpPerson=(s,id)=>{
 if(typeof id!=='string')return null;
 if(id.startsWith('p:'))return wpPlayers(s).find(p=>wpId(p)===id)??null;
 if(id.startsWith('n:'))return wpOwn(s.people,id.slice(2));
 return null;
};
function wpGovernment(s,p,h){
 if(!wpReady(p)||p.role<2)return [];
 if(h.governedFlags)return h.governedFlags(s,p).filter(f=>wpFlag(s,f.id));
 return Object.values(s.buildings??{}).filter(f=>f.type==='flag'&&wpLive(f)&&(h.canGovern?.(s,p,f)??(!f.generated&&(f.owner??2)===p.role)));
}
function wpOfficeAccess(s,p,b,h){
 if(!wpReady(p)||!wpIsPost(s,b)||!wpGovernment(s,p,h).some(f=>f.id===b.flag))return false;
 // The worker can accept orders at the counter or at the posthouse door.
 return p.inside===b.id&&distance(p,b)<(b.radius??2)+1 ||
  !p.inside&&distance(p,h.atBuilding?.(b)??b)<=2.15;
}
function wpWorkers(s,office,h){
 return Object.values(s.people??{}).filter(n=>wpReady(n)&&n.settled&&n.job===office.id&&n.flag===office.flag&&
  !n.warCourier&&!n.event&&!n.unit&&!n.watch&&!n.party&&!n.messenger&&!n.royalDuty&&!n.royalDeployment&&!n.construction&&
  !n.bed&&!n.sheltering&&!n.childcare&&
  (n.inside===office.id||distance(n,h.atBuilding?.(office)??office)<=2.6)).sort((a,b)=>a.id.localeCompare(b.id));
}
function wpTitle(s,n,h){
 if(!wpLive(n)||n.child)return null;
 if(n.role>=2){
  const cap=h.playerCaptain?.(s,n);
  const regiment=cap&&h.playerRegiment?.(s,n);
  const own=wpGovernment(s,n,h).sort((a,b)=>distance(n,a)-distance(n,b))[0];
  if(own)return {kind:'King',flag:own.id,order:!!(regiment||wpRegiments(s).some(r=>r.flag===own.id)),captain:!!regiment};
  if(cap?.flag&&wpFlag(s,cap.flag))return {kind:'Captain',flag:cap.flag,order:!!regiment,captain:true};
  return null;
 }
 if(!wpFlag(s,n.flag))return null;
 const town=wpTown(s,n.flag),crown=town&&wpOwn(s.crowns,town.faction);
 if(n.royalDeputy||crown?.king===n.id||n.royalTitle||n.royalCrown)
  return {kind:'King',flag:n.flag,order:wpRegiments(s).some(r=>r.flag===n.flag)};
 if(n.militaryRank==='captain'||civicRankLevel(n)>=10&&(n.unit||n.watch)||wpRegiments(s).some(r=>r.captain===n.id))
  return {kind:'Captain',flag:n.flag,order:wpRegiments(s).some(r=>r.captain===n.id),captain:true};
 return null;
}
function wpRemember(bucket,id,at,max){
 bucket[id]=at;
 const ids=Object.keys(bucket);
 if(ids.length>max)delete bucket[ids.sort((a,b)=>bucket[a]-bucket[b])[0]];
}
export function rememberWarPostContact(s,p,n,h){
 if(!wpReady(p)||p.role<2||!wpReady(n)||p.id===n.id||!wpNear(s,p,n,h,2.85)||!wpTitle(s,n,h))return false;
 wpRemember(wpRecord(s,p).people,wpId(n),wpClock(s),128);return true;
}
export function rememberWarPostVisit(s,p,flag,h){
 const f=wpFlag(s,typeof flag==='string'?flag:flag?.id);
 if(!wpReady(p)||p.role<2||!f||distance(p,f)>Math.min(25,Math.max(7,(f.radius??1)+3)))return false;
 const record=wpRecord(s,p).towns;
 if(!Object.hasOwn(record,f.id))wpRemember(record,f.id,wpClock(s),192);
 return true;
}
function wpRelation(s,from,to,h){
 if(!from||!to)return 'hostile';
 if(from===to)return 'allied';
 const a=wpFlag(s,from),b=wpFlag(s,to);
 if(!a||!b)return 'hostile';
 const rel=h.postRelation?.(s,a,b);
 if(['allied','neutral','hostile'].includes(rel))return rel;
 const src=wpTown(s,from),dst=wpTown(s,to),same=(src?.faction&&src.faction===dst?.faction)||(!a.generated&&!b.generated&&(a.owner??2)===(b.owner??2));
 if(same)return 'allied';
 if(src&&dst&&h.alliedTowns?.(s,s.director,src,dst))return 'allied';
 if(b.hostile||b.camp||dst?.kind==='warcamp'||Object.values(s.director?.wars??{}).some(w=>w.state==='active'&&
  (([from,src?.id].includes(w.origin)&&[to,dst?.id].includes(w.target))||([to,dst?.id].includes(w.origin)&&[from,src?.id].includes(w.target)))))
  return 'hostile';
 return 'neutral';
}
function wpCatalog(s,p,flag,h){
 const record=wpOwn(s.warPost?.known,wpId(p)),people=[],towns=[];
 for(const key of Object.keys(record?.people??{})){
  const n=wpPerson(s,key),title=wpTitle(s,n,h);if(!title||!wpLive(n)||n===p)continue;
  people.push({id:key,name:wpName(n),title:title.kind,captain:!!title.captain,town:wpLabel(s,title.flag),relation:wpRelation(s,flag,title.flag,h),order:title.order});
 }
 for(const id of Object.keys(record?.towns??{})){
  if(!wpFlag(s,id))continue;
  const relation=wpRelation(s,flag,id,h);
  if(relation!=='hostile')towns.push({id,name:wpLabel(s,id),relation});
 }
 const sort=(a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id);
 return {people:people.sort(sort),towns:towns.sort(sort)};
}
function wpProjection(s,o,p){
 const outgoing=o.from===wpId(p),incoming=o.to===wpId(p)&&o.reachedAt!=null,own=outgoing||incoming;
 if(!own)return null;
 return {id:o.id,kind:o.kind,order:o.order??null,direction:outgoing?'out':'in',state:o.phase,
  from:o.fromName,to:o.toName,office:o.office,postedAt:o.created,reachedAt:outgoing&&!wpClose.includes(o.phase)?null:o.reachedAt??null,
  text:o.text??'',purpose:o.purpose??'',resolution:outgoing&&!wpClose.includes(o.phase)?null:o.result??null,
  accept:incoming&&o.phase==='awaiting'&&o.kind!=='direct'};
}
export function warPostSnapshot(s,p,h){
 if(!p||p.role<2)return null;
 const flags=wpGovernment(s,p,h);
 const offices=flags.flatMap(f=>h.buildingsOf?.(s,'posthouse',f.id)??Object.values(s.buildings??{}).filter(b=>b.type==='posthouse'&&b.flag===f.id))
  .filter(b=>wpOfficeAccess(s,p,b,h)).slice(0,3).map(b=>({id:b.id,flag:b.flag,name:wpLabel(s,b.flag),staff:wpWorkers(s,b,h).length,...wpCatalog(s,p,b.flag,h)}));
 const ledger=Object.values(s.warPost?.letters??{}).map(o=>wpProjection(s,o,p)).filter(Boolean).sort((a,b)=>b.postedAt-a.postedAt).slice(0,24);
 const companies=[];
 for(const c of Object.values(s.warPost?.columns??{})){
  if(!['arrived','follow'].includes(c.phase))continue;
  const r=wpOwn(s.director?.royalRegiments,c.regiment),captain=r&&s.people[r.captain],officer=wpPerson(s,c.officer);
  if(!r||!wpReady(captain)||c.king!==wpId(p)&&c.officer!==wpId(p))continue;
  companies.push({id:r.id,captain:captain.id,hero:officer?.role>=2?officer.id:null,name:wpName(officer??captain),state:c.phase,canForm:c.king===wpId(p)&&c.kind==='assemble',home:wpLabel(s,r.flag)});
 }
 return {offices,ledger,companies};
}
function wpTrim(s,book){
 const rows=Object.values(book.letters);
 if(rows.length<128)return;
 const older=rows.filter(o=>wpClose.includes(o.phase)&&!Object.values(book.columns).some(c=>c.letter===o.id))
  .sort((a,b)=>a.created-b.created);
 for(const row of older.slice(0,rows.length-127))delete book.letters[row.id];
}
function wpSend(s,p,a,h){
 const office=wpOwn(s.buildings,a.office);
 if(!wpOfficeAccess(s,p,office,h))return wpAnswer(false,'Visit a Posthouse in a settlement you govern.');
 if(!['direct','order','assemble'].includes(a.kind))return wpAnswer(false,'Choose a letter, direct order, or war-party summons.');
 const n=wpPerson(s,a.to),title=wpTitle(s,n,h);
 if(!title||n===p||!Object.hasOwn(wpOwn(s.warPost?.known,wpId(p))?.people??{},a.to))
  return wpAnswer(false,'Choose a living king or captain you have met in person.');
 if(h.sameRealmLand&&!h.sameRealmLand(s,office,n))return wpAnswer(false,'There is no land route from this Posthouse to that recipient.');
 const book=wpBook(s);
 if(Object.values(book.letters).filter(o=>o.from===wpId(p)&&!wpClose.includes(o.phase)).length>=8)
  return wpAnswer(false,'Wait for an outstanding dispatch before sending another.');
 const worker=wpWorkers(s,office,h)[0];
 if(!worker)return wpAnswer(false,'An available messenger must be at this Posthouse.');
 const o={id:'post:'+((s.serial??0)+1),kind:a.kind,from:wpId(p),fromName:wpName(p),
  to:a.to,toName:wpName(n),origin:office.flag,office:office.id,worker:worker.id,phase:'outbound',created:wpClock(s)};
 if(a.kind==='direct'){
  if(typeof a.text!=='string'||!(o.text=a.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim())||
   Array.from(o.text).length>360)return wpAnswer(false,'Write a message of 1 to 360 characters.');
 }else{
  const order=a.kind==='assemble'?'assemble':a.order;
  const relation=wpRelation(s,office.flag,title.flag,h);
  if(relation==='hostile'||!title.order||order==='assemble'&&!title.captain)
   return wpAnswer(false,'Choose an allied or neutral officer with a commissioned regiment.');
  if(a.kind==='order'&&!['reinforce','aidTown','aidCaptain'].includes(order))return wpAnswer(false,'Choose a direct order.');
  o.order=order;o.purpose=WAR_POST_ORDERS[order];
  if(order==='aidTown'){
   if(!Object.hasOwn(wpOwn(s.warPost?.known,wpId(p))?.towns??{},a.target)||wpRelation(s,office.flag,a.target,h)==='hostile')
    return wpAnswer(false,'Choose an allied or neutral settlement you have visited.');
   o.target=a.target;o.purpose+=': '+wpLabel(s,o.target);
  }else if(order==='aidCaptain'){
   const captain=wpPerson(s,a.target),other=wpTitle(s,captain,h);
   if(!other||a.target===a.to||!other.captain||!Object.hasOwn(wpOwn(s.warPost?.known,wpId(p))?.people??{},a.target)||
    wpRelation(s,office.flag,other.flag,h)==='hostile')return wpAnswer(false,'Choose an allied or neutral captain you have met.');
   o.target=a.target;o.purpose+=': '+wpName(captain);
  }
 }
 wpTrim(s,book);
 if(Object.keys(book.letters).length>=128)return wpAnswer(false,'The realm’s dispatch ledger is full. Let some messengers return first.');
 // The clock allows a physically long road rather than guessing from
 // the usual camera radius. Unreachable routes still time out.
 o.deadline=o.created+Math.min(14400,Math.max(420,distance(office,n)*12));
 s.serial=(s.serial??0)+1;book.letters[o.id]=o;worker.warCourier=o.id;worker.bed=false;
 wpNotes(s,h,'post.dispatched',{id:o.id,origin:o.origin,kind:o.kind,order:o.order??null,worker:o.worker});
 return wpAnswer(true,'Messenger departed for '+o.toName+'.',{id:o.id});
}
function wpRecipients(s,n,o,h){
 const own=h.playerRegiment?.(s,n);
 if(own)return [own];
 const title=wpTitle(s,n,h);
 if(!title||o.order==='assemble'&&!title.captain)return [];
 if(title.kind==='King')return wpRegiments(s).filter(r=>r.flag===title.flag).slice(0,3);
 return wpRegiments(s).filter(r=>r.captain===n.id).slice(0,1);
}
function wpRegimentBegin(s,o,n,h){
 const title=wpTitle(s,n,h);
 if(!title||wpRelation(s,o.origin,title.flag,h)==='hostile')
  return 'The recipient no longer has friendly or neutral standing with your settlement.';
 if(o.order==='aidTown'&&wpRelation(s,o.origin,o.target,h)==='hostile')return 'The selected settlement is no longer eligible for aid.';
 if(o.order==='aidCaptain'){
  const peer=wpPerson(s,o.target),details=wpTitle(s,peer,h);
  if(!details||!details.captain||wpRelation(s,o.origin,details.flag,h)==='hostile')return 'That captain can no longer receive aid.';
 }
 const book=wpBook(s),slots=wpRecipients(s,n,o,h).filter(r=>!book.columns[r.id]&&wpReady(s.people[r.captain])&&
  !h.battleRegimentAttached?.(s,r)&&!r.mission?.external);
 if(!slots.length)return 'No free commissioned regiment could take the order.';
 if(slots.length+Object.keys(book.columns).length>48)return 'The field command limit is reached. Recall an existing mission first.';
 let count=0;
 for(const r of slots){
  const key='dispatch:'+o.id+':'+r.id;
  book.columns[r.id]={id:key,letter:o.id,regiment:r.id,officer:o.to,king:o.from,authority:o.from,
   origin:o.origin,target:o.target??null,kind:o.order,phase:'gather',at:wpClock(s),created:wpClock(s)};
  count++;
 }
 return count===1?'One captain has accepted and called their regiment to muster.':count+' captains have accepted and called their regiments to muster.';
}
function wpAnswerOrder(s,p,a,h){
 const book=s.warPost,o=wpOwn(book?.letters,a.id);
 if(!wpReady(p)||!o||o.phase!=='awaiting'||o.to!==wpId(p)||typeof a.accept!=='boolean')return wpAnswer(false,'There is no delivered dispatch to answer.');
 o.result=a.accept?wpRegimentBegin(s,o,p,h):'The recipient declined the order.';
 o.phase='returning';o.returnBy=wpClock(s)+Math.min(14400,Math.max(420,(o.deadline-o.created)));
 return wpAnswer(true,o.result);
}
function wpDismiss(s,r,c,h){
 const m=r?.mission;
 if(m?.id===c.id)recallRoyalRegiment(s,r,m.id,'The Captain ordered this regiment home.');
 c.phase='home';c.at=wpClock(s);
 wpNotes(s,h,'post.regiment_home',{order:c.letter,regiment:c.regiment});
}
function wpCaptainOrder(s,p,a,h){
 const book=s.warPost,c=wpOwn(book?.columns,a.id),r=c&&wpOwn(s.director?.royalRegiments,c.regiment),n=r&&s.people[r.captain],officer=c&&wpPerson(s,c.officer);
 if(!c||!r||!wpReady(n)||!wpReady(p)||(!wpNear(s,p,n,h,3)&&!(officer?.role>=2&&officer!==p&&wpNear(s,p,officer,h,3)))||![c.king,c.officer].includes(wpId(p))||
  !['arrived','follow'].includes(c.phase)||h.battleRegimentAttached?.(s,r))
  return wpAnswer(false,'Speak to the nearby captain of a waiting regiment under your command.');
 if(a.mode==='home'){wpDismiss(s,r,c,h);return wpAnswer(true,wpName(n)+' is returning with their regiment to '+wpLabel(s,r.flag)+'.');}
 if(a.mode!=='follow'||c.king!==wpId(p)||c.kind!=='assemble')return wpAnswer(false,'Only the summoning king can form up a waiting war-party regiment.');
 c.phase='follow';c.join=wpClock(s);c.at=wpClock(s);
 wpNotes(s,h,'post.regiment_follow',{regiment:r.id,king:p.role});return wpAnswer(true,wpName(n)+' and their regiment have formed up behind you.');
}
export function applyWarPost(s,p,a,h){
 if(a.action==='warPostSend')return wpSend(s,p,a,h);
 if(a.action==='warPostRead')return wpAnswerOrder(s,p,a,h);
 if(a.action==='warPostCaptain')return wpCaptainOrder(s,p,a,h);
 return null;
}
export const warPostWorkerBusy=(s,n)=>!!n?.warCourier&&Boolean(wpOwn(s.warPost?.letters,n.warCourier)&&!wpClose.includes(s.warPost.letters[n.warCourier].phase));
export function warPostArmyRegiments(s,p){
 if(!p)return [];
 return Object.values(s.warPost?.columns??{}).filter(c=>c.kind==='assemble'&&c.king===wpId(p)&&['arrived','follow'].includes(c.phase))
  .map(c=>wpOwn(s.director?.royalRegiments,c.regiment)).filter(r=>r&&r.mission?.stage==='external');
}
export function clearWarPostRegiment(s,r){
 const c=wpOwn(s.warPost?.columns,r.id);
 if(!c)return false;
 if(r.mission?.id===c.id)recallRoyalRegiment(s,r,c.id,'The Captain and regiment were ordered home.');
 c.phase='home';c.at=wpClock(s);return true;
}
function wpLetterTick(s,o,dt,h){
 const n=wpOwn(s.people,o.worker),office=wpOwn(s.buildings,o.office),p=wpPerson(s,o.from),recipient=wpPerson(s,o.to),now=wpClock(s);
 if(!wpReady(n)||!wpFlag(s,o.origin)){
  if(n&&n.warCourier===o.id)delete n.warCourier;
  o.phase='lost';if(!o.reachedAt)o.result='The messenger was lost before delivery.';
  wpReport(s,h,p,'Posthouse',o.result??'The messenger was lost on the return trip.',o.id);
  wpNotes(s,h,'post.messenger_lost',{id:o.id,worker:o.worker});return;
 }
 n.bed=false;
 // Trained Posthouse messengers move their own routes faster. Regiments
 // and recipients retain their normal movement and deadlines.
 const routeRate=wpLive(office)?buildingWorkRate(office):1;
 if(o.phase==='outbound'){
  if(!wpLive(recipient)||now>=o.deadline){
   o.phase='returning';o.result='The recipient could not be reached.';o.returnBy=now+(o.deadline-o.created);return;
  }
  if(recipient.offline||recipient.bed||recipient.downed)return;
  if(!wpNear(s,n,recipient,h,1.5)){
   h.walk?.(s,n,recipient,dt,3.65*routeRate);return;
  }
  o.reachedAt=now;wpNotes(s,h,'post.delivered',{id:o.id,worker:o.worker,recipient:recipient.id});
  if(o.kind!=='direct'&&recipient.role>=2){
   o.phase='awaiting';o.acceptBy=now+240;
   wpReport(s,h,recipient,'Messenger',o.purpose+' from '+o.fromName+'. Open the Posthouse ledger to accept or decline.',o.id);return;
  }
  if(o.kind==='direct'){
   o.result='Delivered in person.';
   if(recipient.role>=2)wpReport(s,h,recipient,'Messenger','From '+o.fromName+': '+o.text,o.id);
  }else o.result=wpRegimentBegin(s,o,recipient,h);
  o.phase='returning';o.returnBy=now+(o.deadline-o.created);return;
 }
 if(o.phase==='awaiting'){
  if(!wpLive(recipient)||now>=o.acceptBy){
   o.phase='returning';o.returnBy=now+(o.deadline-o.created);o.result='No officer answered the request.';return;
  }
  if(!recipient.offline&&!recipient.bed&&distance(n,recipient)>3.2)h.walk?.(s,n,recipient,dt,3.4*routeRate);
  return;
 }
 if(o.phase==='returning'){
  const flag=wpFlag(s,o.origin),home=wpLive(office)?office:flag,point=h.atBuilding?.(home)??home;
  if(distance(n,point)>1.25&&!h.walk?.(s,n,point,dt,3.55*routeRate)){
   if(now<o.returnBy)return;
   o.phase='lost';o.result=(o.result??'No reply.')+' Messenger could not return.';
  }else o.phase='returned';
  delete n.warCourier;
  wpReport(s,h,p,'Posthouse','Dispatch to '+o.toName+': '+(o.result??'returned.'),o.id);
  wpNotes(s,h,'post.returned',{id:o.id,state:o.phase});
 }
}
function wpTrace(book,p,s){
 const key=wpId(p),moved=Math.hypot(p.marchX??0,p.marchY??0),trace=book.paths[key]??={points:[],last:0,hx:moved?p.marchX/moved:1,hy:moved?p.marchY/moved:0};
 if(wpClock(s)-trace.last<.12)return trace;
 const q=trace.points.at(-1),d=q&&distance(q,p);
 if(!q||d>.6){
  if(d){trace.hx=(p.x-q.x)/d;trace.hy=(p.y-q.y)/d;}
  // Retain enough steps for the back regiment to follow the actual
  // route through a bridge or gate, not cut a corner to the king.
  trace.points.push({x:p.x,y:p.y,walk:(q?.walk??0)+(d||0)});
  if(trace.points.length>160)trace.points.shift();
  trace.last=wpClock(s);
 }
 return trace;
}
function wpPathPoint(trace,distanceTo){
 if(!trace.points.length)return null;
 for(let i=trace.points.length-1;i>0;i--){
  const a=trace.points[i],b=trace.points[i-1];
  if(b.walk>distanceTo)continue;
  const k=(a.walk-distanceTo)/(a.walk-b.walk||1);
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
 }
 const first=trace.points[0];return {x:first.x-trace.hx*(first.walk-distanceTo),y:first.y-trace.hy*(first.walk-distanceTo)};
}
function wpExitPoint(s,f,roster,c,h,span=5){
 const center=h.atBuilding?.(f)??f;
 const v={x:center.x-f.x,y:center.y-f.y},len=Math.hypot(v.x,v.y);
 const bearing=len>.25?Math.atan2(v.y,v.x):.62;
 const spin=(c.length??0)*.39;
 for(let i=0;i<12;i++){
  const a=bearing+spin+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/6;
  const point={x:f.x+Math.cos(a)*span,y:f.y+Math.sin(a)*span};
  if((!h.blocked||!h.blocked(s,point.x,point.y))&&(!h.sameRealmLand||h.sameRealmLand(s,f,point)))return point;
 }
 return center;
}
function wpDestination(s,c,r,roster,h){
 if(c.kind==='aidCaptain'){
  const n=wpPerson(s,c.target);
  if(!wpReady(n)||wpRelation(s,c.origin,wpTitle(s,n,h)?.flag,h)==='hostile')return null;
  return {x:n.x-.55,y:n.y+1.3};
 }
 const f=wpFlag(s,c.kind==='aidTown'?c.target:c.origin);
 return f&&wpRelation(s,c.origin,f.id,h)!=='hostile'?wpExitPoint(s,f,roster,r.id,h,5+(c.stagger??0)*2.4):null;
}
function wpMarch(s,c,roster,point,dt,h,speed){
 if(h.marchTownCompany)return h.marchTownCompany(s,c,roster,point,dt,speed)>=roster.length;
 let ready=0;
 for(const [i,n] of roster.entries()){
  const q={x:point.x-Math.floor(i/2)*.68,y:point.y+(i%2)*.72};
  if(distance(n,q)<.6||h.walk?.(s,n,q,dt,speed))ready++;
 }
 return ready===roster.length;
}
function wpBattle(s,c,roster,h,dt){
 if(!h.engage||!h.nearCombat)return false;
 const captain=roster[0];if(!captain)return false;
 if((c.nextSurvey??0)<=wpClock(s)){
  c.nextSurvey=wpClock(s)+.62;
  c.targetIds=[...new Set(roster.flatMap(n=>h.nearCombat(s,n.x,n.y,8).filter(o=>wpLive(o)&&!o.offline&&
   (h.battleVisible?.(s,n,o,8)??(h.isEnemyOf?.(s,n,o)&&distance(n,o)<=8))).map(o=>o.id)))].slice(0,12);
 }
 const enemies=(c.targetIds??[]).map(id=>s.foes?.[id]??s.people?.[id]??wpPlayers(s).find(p=>p.id===id))
  .filter(o=>wpLive(o)&&!o.offline&&distance(o,captain)<=14);
 if(!enemies.length){delete c.progress;return false;}
 if(h.campaignFightProgress&&!h.campaignFightProgress(s,c,roster,enemies)){delete c.progress;c.targetIds=[];c.nextSurvey=wpClock(s)+3;return false;}
 h.engage(s,roster,enemies,captain,dt);return true;
}
function wpColumnTick(s,book,c,dt,h){
 const r=wpOwn(s.director?.royalRegiments,c.regiment);
 if(!r){delete book.columns[c.regiment];return;}
 if(c.phase==='home'){
  if(r.mission?.id!==c.id)delete book.columns[c.regiment];
  return;
 }
 if(h.battleRegimentAttached?.(s,r))return;
 const n=wpOwn(s.people,r.captain),king=wpPerson(s,c.king),receiving=wpPerson(s,c.officer),home=wpFlag(s,r.flag),origin=wpFlag(s,c.origin);
 if(!wpReady(n)||!wpLive(king)||!wpLive(receiving)||!home||!origin||
  !(h.canGovern?.(s,king,origin)??(!origin.generated&&(origin.owner??2)===king.role))||
  wpRelation(s,c.origin,r.flag,h)==='hostile'){
  wpDismiss(s,r,c,h);return;
 }
 const now=wpClock(s),hooks=h.regimentHooks??h;
 if(c.phase==='gather'){
  if((c.nextCheck??0)>now)return;
  c.nextCheck=now+1;
  if(now-c.at>150){wpDismiss(s,r,c,h);wpReport(s,h,king,'Posthouse',wpName(n)+' could not muster the regiment.',c.letter);return;}
  if(r.mission?.id!==c.id)prepareRoyalRegiment(s,r,{id:c.id,kind:'courierOrder'},hooks);
  if(royalRegimentReady(s,r,c.id)){c.phase='homeMuster';c.at=now;}
  return;
 }
 const m=r.mission,roster=m?.id===c.id?royalRegimentRoster(s,r).filter(a=>m.roster.includes(a.id)&&a.royalDeployment===m.id):[];
 if(!roster.length){wpDismiss(s,r,c,h);return;}
 if(c.phase==='homeMuster'){
  c.homePoint??=wpExitPoint(s,home,roster,r.id,h);
  if(wpBattle(s,c,roster,h,dt))return;
  if(wpMarch(s,c,roster,c.homePoint,dt,h,2.9)){c.phase='travel';c.at=now;c.travelDeadline=now+Math.min(14400,Math.max(460,distance(home,wpDestination(s,c,r,roster,h)??origin)*14));}
  else if(now-c.at>110)wpDismiss(s,r,c,h);
  return;
 }
 if(wpBattle(s,c,roster,h,dt))return;
 if(c.phase==='follow'){
  if(king.offline||king.inside)return;
  const following=Object.values(book.columns).filter(d=>d.king===c.king&&d.phase==='follow'&&!h.battleRegimentAttached?.(s,wpOwn(s.director?.royalRegiments,d.regiment)))
   .sort((a,b)=>a.join-b.join||a.id.localeCompare(b.id));
  const i=following.indexOf(c),trace=wpTrace(book,king,s),last=trace.points.at(-1);
  if(!last)return;
  const tail=last.walk-(3.5+Math.max(0,i)*5.5);
  // Follow retained corners one waypoint at a time. Advancing the
  // camera or running ahead does not make a company cut across a gate
  // or jump to a faraway coordinate.
  if(c.pathWalk==null)c.pathWalk=tail;
  const oldest=trace.points[0],next=trace.points.find(q=>q.walk>c.pathWalk+.12);
  if(oldest.walk>c.pathWalk+30)c.pathWalk=oldest.walk;
  const ceiling=Math.min(tail,next?.walk??tail),current=Math.min(c.pathWalk,tail);
  const point=wpPathPoint(trace,current);
  if(point){
   wpMarch(s,c,roster,point,dt,h,3.5);
   if(distance(roster[0],point)<.52)c.pathWalk=Math.max(current,Math.min(ceiling,current+.82));
  }
  return;
 }
 if(c.phase==='aid'){
  if(now>=c.until||c.kind==='aidTown'&&wpRelation(s,c.origin,c.target,h)==='hostile'){wpDismiss(s,r,c,h);return;}
  if(c.kind==='aidCaptain'){const to=wpDestination(s,c,r,roster,h);if(!to)wpDismiss(s,r,c,h);else wpMarch(s,c,roster,to,dt,h,2.9);}
  return;
 }
 if(c.phase!=='travel')return;
 c.stagger??=Object.values(book.columns).filter(d=>d.regiment!==c.regiment&&d.origin===c.origin&&
  ['travel','arrived'].includes(d.phase)&&d.created<=c.created).length%6;
 const to=wpDestination(s,c,r,roster,h);
 if(!to||now>c.travelDeadline){wpDismiss(s,r,c,h);wpReport(s,h,king,'Posthouse',wpName(n)+' turned back before reaching the destination.',c.letter);return;}
 if(wpMarch(s,c,roster,to,dt,h,3.15)){
  c.phase=c.kind==='assemble'?'arrived':'aid';c.at=now;c.until=now+125;
  wpReport(s,h,king,'Posthouse',wpName(n)+(c.kind==='assemble'?' has arrived with their regiment. Speak to the captain to form up or send them home.':' has reached the destination and is providing aid.'),c.letter);
  wpNotes(s,h,'post.regiment_arrived',{order:c.letter,regiment:c.regiment,kind:c.kind});
 }
}
const wpVisitTimers=new WeakMap();
export function advanceWarPost(s,dt,h){
 if(!s.director)return;
 if((wpVisitTimers.get(s)??0)<=wpClock(s)){
  wpVisitTimers.set(s,wpClock(s)+2);
  const people=wpPlayers(s).filter(wpReady);
  const flags=Object.values(s.buildings??{}).filter(f=>f.type==='flag'&&wpLive(f));
  for(const p of people)for(const f of flags)if(distance(f,p)<=8)rememberWarPostVisit(s,p,f,h);
 }
 const book=s.warPost;if(!book)return;
 for(const o of Object.values(book.letters))if(!wpClose.includes(o.phase))wpLetterTick(s,o,dt,h);
 for(const c of Object.values(book.columns))wpColumnTick(s,book,c,dt,h);
 for(const k of Object.keys(book.paths))if(!Object.values(book.columns).some(c=>c.king===k&&c.phase==='follow'))delete book.paths[k];
}
