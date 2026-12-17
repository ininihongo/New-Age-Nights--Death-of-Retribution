
import {architectureBounds} from './architecture.mjs';
const live=n=>n&&n.hp>0&&!n.rescue&&!n.buried&&!n.ghost&&!n.dead;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const token=n=>String(n.familyIdentity??n.id)+'@'+(n.life??0);
const turn=b=>b.angle??(b.facing??0)*Math.PI/2;
const local=(b,o)=>{const a=turn(b),x=o.x-b.x,y=o.y-b.y;return {u:x*Math.cos(a)+y*Math.sin(a),v:y*Math.cos(a)-x*Math.sin(a)};};
const world=(b,u,v)=>{const a=turn(b);return {x:b.x+u*Math.cos(a)-v*Math.sin(a),y:b.y+u*Math.sin(a)+v*Math.cos(a),inside:b.id,houseHeight:0};};
const present=s=>s.royalJails??{};
const cellAt=(b,i)=>b.jailCells?.[i];
const cells=b=>b.jailCells??=(Object.create(null));

export function jailLayout(b){
 const {w,h}=architectureBounds(b),front=-w*.21,half=Math.min(.40,h*.32);
 return [0,1].map(i=>({front,back:-w,lo:i?h*0:-h,hi:i?h:0,mid:(i?.5:-.5)*h,half,closed:!!cellAt(b,i)?.locked}));
}
export function jailCanStep(b,n,x,y){
 if(b?.type!=='jail'||!live(b))return true;
 const a=local(b,n),z=local(b,{x,y}),layout=jailLayout(b);
 const {front}=layout[0];
 if((a.u<front)!==(z.u<front)){
  const at=a.v+(z.v-a.v)*(front-a.u)/(z.u-a.u),cell=layout[at>=0?1:0];
  if(cell.closed||Math.abs(at-cell.mid)>cell.half-.045)return false;
 }
 if((a.v<0)!==(z.v<0)&&a.v!==z.v){
  const cross=a.u+(z.u-a.u)*(-a.v)/(z.v-a.v);
  if(cross<front-.005)return false;
 }
 return true;
}
export function royalDetained(s,n){
 return n?.royalRestraint?.until>s.time&&live(n)&&(!n.royalRestraint.booking||
  live(s.buildings?.[n.royalRestraint.booking.jail]));
}
export function jailedActor(s,n){
 const m=n?.royalCell,b=m&&s.buildings?.[m.jail];
 return live(n)&&live(b)&&cellAt(b,m.cell)?.locked&&cellAt(b,m.cell)?.life===token(n)?b:null;
}
export function setRoyalDetention(s,n,king,until,h){
 if(!live(n)||jailedActor(s,n)||!Number.isFinite(until)||until<=s.time)return false;
 const old=n.royalRestraint;if(old?.booking||old?.until>s.time&&old.king!==token(king))return false;
 n.royalRestraint={king:token(king),until};h.stop(s,n);return true;
}
export function clearRoyalDetention(s,n,king){
 if(n?.royalRestraint&&!n.royalRestraint.booking&&n.royalRestraint.king===token(king))delete n.royalRestraint;
}
const matches=(q,b,n)=>q&&q.booking===b.key&&q.target===n?.id&&q.life===token(n);
const actor=(s,r)=>r?.role?s.players?.[r.role]:s.people?.[r?.target]??s.foes?.[r?.target];
export function startJailEscort(s,king,n,h){
 const fail=message=>({ok:false,message});
 if(!royalDetained(s,n)||n.royalRestraint.king!==token(king)||n.royalRestraint.booking)return fail('First have your guards surround and hold that person.');
 const options=Object.values(present(s)).map(j=>s.buildings[j]).filter(b=>live(b)&&h.own(s,king,b)&&h.staffed(s,b)).sort((a,b)=>gap(a,n)-gap(b,n));
 if(!options.length)return fail('Build and staff a jail with available melee soldiers first.');
 for(const b of options){
  if(gap(n,b)>120)continue;
  const cell=[0,1].find(i=>!cellAt(b,i));if(cell==null)continue;
  const until=s.time+Math.max(40,20+gap(n,b)*.9),key=token(n)+':'+String(s.time),booking={jail:b.id,cell,key};
  cells(b)[cell]={booking:key,target:n.id,role:n.role,life:token(n),until,locked:false};
  n.royalRestraint={king:token(king),until,booking};h.stop(s,n);
  return {ok:true,message:'Your guards are escorting the prisoner to '+(b.name??'the jail')+'.',booking};
 }
 return fail('There is no empty jail cell within escort range.');
}
export function cancelJailEscort(s,n,o){
 if(!o)return;
 const b=s.buildings[o.jail],q=b&&cellAt(b,o.cell);
 if(q?.booking===o.key&&!q.locked)delete b.jailCells[o.cell];
 if(n?.royalRestraint?.booking?.key===o.key)delete n.royalRestraint;
}
export function tickJailEscort(s,king,n,o,members,dt,h){
 const b=s.buildings[o.jail],q=b&&cellAt(b,o.cell),list=members.filter(live);
 const fail=()=>{cancelJailEscort(s,n,o);return 'failed';};
 if(!live(b)||!live(n)||!list.length||!matches(q,o,n)||q.until<=s.time||!h.own(s,king,b)||!royalDetained(s,n)||n.royalRestraint.booking?.key!==o.key)return fail();
 const c=jailLayout(b)[o.cell],a=local(b,n),inside=n.inside===b.id;
 const gate=world(b,c.front+.40,c.mid),berth=world(b,(c.back+c.front)*.5,c.mid);
 if(inside&&a.u<c.front-.17&&Math.abs(a.v-c.mid)<c.half){
  q.locked=true;delete q.until;delete q.booking;
  n.royalCell={jail:b.id,cell:o.cell};delete n.royalRestraint;
  h.stop(s,n);h.saved(s,b);return 'done';
 }
 if(inside&&a.u>c.front+.21&&gap(n,gate)<.30)q.through=true;
 if(!inside)delete q.through;
 const hall=world(b,Math.max(.25,c.front+.42),0);
 const target=inside?(q.through?berth:gate):hall;
 let ready=false;
 for(const m of list){
  if(h.defend(s,m,dt))continue;
  if(gap(m,n)<1.7&&m.inside===n.inside)ready=true;
  if(gap(m,n)>.83||m.inside!==n.inside)h.walk(s,m,n,dt,2.65);
  h.face(m,n);
 }
 if(ready)h.force(s,n,target,dt,1.85,b);
 return 'continue';
}
export function jailCellView(s,p,b,h){
 if(!live(b)||b.type!=='jail')return [];
 const a=local(b,p);
 if(p.inside!==b.id||a.u<=jailLayout(b)[0].front+.03||!h.own(s,p,b))return [];
 return jailLayout(b).map((c,i)=>({i,locked:c.closed,
  near:Math.abs(a.u-c.front)<1.1&&Math.abs(a.v-c.mid)<.75})).filter(c=>c.near);
}
export function unlockJailCell(s,p,b,i,h){
 if(!Number.isInteger(i)||i<0||i>1||!jailCellView(s,p,b,h).some(c=>c.i===i&&c.locked))
  return {ok:false,message:'Only the settlement authority can unlock an occupied cell from beside its door in the corridor.'};
 const q=cellAt(b,i),n=actor(s,q);
 if(n?.royalCell?.jail===b.id&&n.royalCell.cell===i&&token(n)===q.life)delete n.royalCell;
 delete cells(b)[i];h.saved(s,b);
 return {ok:true,message:'Cell '+(i+1)+' unlocked. The prisoner is free to leave.'};
}
export function maintainJails(s,jails,npcs,h){
 const known=Object.create(null),reserved=new Set();
 const stationed=Object.create(null);
 // Existing duty assignments win unless a soldier is dispatched to a real mission.
 for(const b of jails)known[b.id]=b.id;
 for(const n of npcs)if(n.jailDuty){
  const id=n.jailDuty,b=s.buildings[id];
  if(!known[id]||!h.free(s,n,b)||(stationed[id]?.length??0)>=2)delete n.jailDuty;
  else{(stationed[id]??=[]).push(n);reserved.add(n.id);}
 }
 const available=new Map(),all=[...npcs,...Object.values(s.players),...Object.values(s.foes)];
 for(const n of all){
  if(n.royalRestraint?.until<=s.time)delete n.royalRestraint;
  if(n.royalCell&&!jailedActor(s,n))delete n.royalCell;
  if(!reserved.has(n.id)&&!n.role&&!n.creature&&h.free(s,n,null)){
   const g=available.get(n.flag)??[];g.push(n);available.set(n.flag,g);
  }
 }
 for(const b of jails){
  const guards=stationed[b.id]??=[];
  while(guards.length<2){
   const pool=available.get(b.flag),n=pool?.sort((a,c)=>gap(b,a)-gap(b,c))[0];
   if(!n)break;
   pool.shift();n.jailDuty=b.id;h.stop(s,n);guards.push(n);
  }
  b.jailGuards=guards.map(n=>n.id);
  for(const i of [0,1]){
   const q=cellAt(b,i);if(!q)continue;
   const n=actor(s,q);
   if(!live(n)||token(n)!==q.life||!q.locked&&(q.until<=s.time||!royalDetained(s,n)||n.royalRestraint.booking?.key!==q.booking)){
    if(n?.royalCell?.jail===b.id)delete n.royalCell;
    if(n?.royalRestraint?.booking?.key===q.booking)delete n.royalRestraint;
    delete cells(b)[i];h.saved(s,b);
   }else if(q.locked){
    const c=jailLayout(b)[i],a=local(b,n);
    if(n.inside!==b.id||a.u>c.front-.10||a.u<c.back||a.v<c.lo||a.v>c.hi){
     Object.assign(n,world(b,(c.back+c.front)*.5,c.mid));h.stop(s,n);
    }
   }
  }
 }
 s.royalJails=known;
}
export function stepJailGuard(s,n,dt,h){
 const b=s.buildings[n.jailDuty];if(!live(b)||!h.free(s,n,b))return false;
 if(h.defend(s,n,dt))return true;
 const list=b.jailGuards??[],offset=list[0]===n.id?-.40:.40;
 const {w}=architectureBounds(b),p=world(b,w-.48,offset);
 if(gap(n,p)>.24||n.inside!==b.id)h.walk(s,n,p,dt,2.5);
 else h.face(n,world(b,w+.70,offset));
 return true;
}
