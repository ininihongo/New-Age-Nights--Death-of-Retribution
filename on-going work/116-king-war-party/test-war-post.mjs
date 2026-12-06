import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../../docs/realms/',import.meta.url);
const {applyWarPost,advanceWarPost,rememberWarPostContact,rememberWarPostVisit,warPostSnapshot,warPostWorkerBusy,warPostArmyRegiments}
 =await import(new URL('war-post.mjs',dir));
const {advanceRoyalRegiments}=await import(new URL('royal-regiments.mjs',dir));
const {warPostPanel}=await import(new URL('war-post-ui.mjs',dir));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const build=(id,type,flag,x,y,extra={})=>({id,type,flag,x,y,stock:{},hp:100,...extra});
const person=(id,flag,x,y,extra={})=>({id,flag,x,y,name:id,hp:100,settled:true,...extra});
function start(){
 const K=person('hero','home',-4,1,{role:2,life:0}),G=person('guest','keep',18,1,{role:3,life:0}),Z=person('stranger','lost',-7,-6,{role:4});
 const N={
  courier:person('courier','home',-4,1,{job:'office'}),
  cap:person('cap','keep',18,0,{militaryRank:'captain',unit:{kind:'melee'},weapon:'sword',royalRegiment:'reg'}),
  wing:person('wing','keep',19,0,{unit:{kind:'melee'},weapon:'axe',royalRegiment:'reg'}),
  other:person('other','keep',22,0,{militaryRank:'captain',unit:{kind:'ranged'},weapon:'bow',royalRegiment:'reg2'}),
  guard:person('guard','keep',23,0,{unit:{kind:'ranged'},weapon:'bow',royalRegiment:'reg2'})
 };
 const buildings={home:build('home','flag','home',0,0,{owner:2}),office:build('office','posthouse','home',-4,0),
  keep:build('keep','flag','keep',16,0,{owner:3,generated:true}),store:build('store','store','keep',17,0,{stock:{food:10,water:10}}),
  aid:build('aid','flag','aid',5,14,{owner:4,generated:true})};
 const R={id:'reg',flag:'keep',captain:'cap',members:['cap','wing'],hold:true};
 const R2={id:'reg2',flag:'keep',captain:'other',members:['other','guard'],hold:true};
 return {players:{2:K,3:G,4:Z},people:N,buildings,time:20,serial:0,reports:[],march:[],foes:{},formations:{},markets:{},seed:19,
  director:{serial:0,royalRegiments:{reg:R,reg2:R2},towns:{home:{name:'Rivertown',flag:'home'},keep:{name:'Hill Keep',flag:'keep'},aid:{name:'Mill Town',flag:'aid'}},wars:{}},crowns:{}};
}
const h={buildingsOf:(s,key,flag)=>Object.values(s.buildings).filter(b=>b.type===key&&b.flag===flag&&b.hp>0),
 canGovern:(s,p,f)=>f.id==='home'&&p.role===2,playerCaptain:(s,p)=>p.role===3?{flag:'keep'}:null,
 playerRegiment:(s,p)=>p.role===3?s.director.royalRegiments.reg:null,
 atBuilding:b=>({x:b.x,y:b.y+1}),
 sameRealmLand:()=>true,blocked:()=>false,isCaptain:(s,n)=>n.militaryRank==='captain',
 walk(s,n,p,dt,pace){
  const gap0=gap(n,p);if(gap0<1e-9)return true;
  const step=Math.min(gap0,dt*pace);
  n.x+=(p.x-n.x)*step/gap0;n.y+=(p.y-n.y)*step/gap0;
  assert(step<=dt*3.8+.000001);
  return gap0-step<.12;
 },
 nearCombat:(s,x,y,d)=>Object.values(s.foes).filter(n=>n.hp>0&&gap({x,y},n)<=d),
 isEnemyOf:(s,n,e)=>e.hostile,
 engage(s,roster,targets,point,dt){
  for(const n of roster)for(const e of targets){
   if(gap(n,e)>1.1)h.walk(s,n,e,dt,3.3);else e.hp=Math.max(0,e.hp-dt*9);
  }
 },
 pushReport(s,n,message,type,meta){s.reports.push({t:s.time,n,message,type,meta});},
 marchTownCompany(s,c,roster,point,dt,pace){
  if(c.phase)s.march.push({id:c.regiment,phase:c.phase,x:point.x,y:point.y});
  let ready=0;
  for(let i=0;i<roster.length;i++){
   const n=roster[i],q={x:point.x-i*.54,y:point.y+i*.42};
   if(gap(n,q)<.14||h.walk(s,n,q,dt,pace))ready++;
  }
  return ready;
 }
};
function step(s,seconds){
 for(let i=0;i<seconds*4;i++){
  s.time+=.25;advanceRoyalRegiments(s,.25,h);advanceWarPost(s,.25,h);
 }
}
function meet(s,n){
 const K=s.players[2],save={x:K.x,y:K.y};K.x=n.x-.5;K.y=n.y;
 assert(rememberWarPostContact(s,K,n,h));
 Object.assign(K,save);
 return warPostSnapshot(s,K,h).offices[0].people.find(c=>c.name===n.name).id;
}
function send(s,args){
 return applyWarPost(s,s.players[2],{action:'warPostSend',office:'office',...args},h);
}
{
 const s=start(),K=s.players[2],G=s.players[3],Z=s.players[4];
 assert(!send(s,{kind:'direct',to:'n:cap',text:'Unseen'}).ok,'guessing a recipient is not contact');
 const to=meet(s,G);
 assert(!send(s,{kind:'direct',to,text:' '.repeat(10)}).ok);
 assert(!send(s,{kind:'direct',to,text:'x'.repeat(361)}).ok);
 const r=send(s,{kind:'direct',to,text:'Meet at the bridge. <b>Private</b>'});assert(r.ok,r.message);
 assert(warPostWorkerBusy(s,s.people.courier));
 assert(!send(s,{kind:'direct',to,text:'One messenger, one letter at a time.'}).ok);
 assert.equal(warPostSnapshot(s,G,h).ledger.length,0);
 step(s,1);assert(s.people.courier.x>-4&&s.people.courier.x<0);
 step(s,8);
 const arrived=warPostSnapshot(s,G,h).ledger[0];assert.equal(arrived.text,'Meet at the bridge. <b>Private</b>');
 assert(warPostPanel(warPostSnapshot(s,G,h)).includes('&lt;b&gt;Private&lt;/b&gt;'));
 assert.equal(warPostSnapshot(s,Z,h).ledger.length,0);
 assert.equal(warPostSnapshot(s,K,h).ledger[0].resolution,null,'the king receives the answer after the return walk');
 step(s,12);assert.equal(warPostSnapshot(s,K,h).ledger[0].state,'returned');
 assert(!warPostWorkerBusy(s,s.people.courier));
 assert(s.reports.every(r=>[2,3].includes(r.meta.privateTo)));
}
{
 const s=start(),K=s.players[2],G=s.players[3],Z=s.players[4];
 const to=meet(s,G);
 assert(!send(s,{kind:'order',order:'aidTown',target:'aid',to}).ok,'unknown town cannot receive aid');
 const prior={x:K.x,y:K.y};Object.assign(K,{x:5,y:14});
 assert(rememberWarPostVisit(s,K,s.buildings.aid,h));Object.assign(K,prior);
 const r=send(s,{kind:'order',order:'aidTown',target:'aid',to});assert(r.ok,r.message);
 function accept(person){return applyWarPost(s,person,{action:'warPostRead',id:r.id,accept:true},h);}
 assert(!accept(G).ok,'no answering until the messenger arrives');
 step(s,8);
 assert(warPostSnapshot(s,G,h).ledger[0].accept);
 assert(!accept(Z).ok,'not the recipient');assert(accept(G).ok);assert(!accept(G).ok,'no redelivery');
 step(s,36);
 assert.equal(s.warPost.columns.reg.phase,'aid');assert(!s.warPost.columns.reg2);
 assert(gap(s.people.cap,s.buildings.aid)<8);
 assert(s.march.some(m=>m.phase==='homeMuster')&&s.march.some(m=>m.phase==='travel'));
 step(s,190);
 assert(!s.warPost.columns.reg&&gap(s.people.cap,s.buildings.keep)<4);
}
{
 let s=start(),K=s.players[2],to=meet(s,s.people.cap),other=meet(s,s.people.other);
 const sent=send(s,{kind:'assemble',to});assert(sent.ok,sent.message);
 s.foes.foe=person('foe','field',7,2,{hostile:true,hp:6});
 step(s,9);assert(warPostArmyRegiments(s,K).length===0,'courier delivery does not teleport a regiment');
 const after=JSON.parse(JSON.stringify(s));step(s,35);step(after,35);
 assert.equal(s.warPost.columns.reg.phase,'arrived');assert.equal(after.warPost.columns.reg.phase,'arrived');
 assert.equal(s.foes.foe.hp,0,'muster regiment engages enemies along the road');
 K.x=s.people.cap.x+.2;K.y=s.people.cap.y;
 assert(applyWarPost(s,K,{action:'warPostCaptain',id:'reg',mode:'follow'},h).ok);
 for(let i=0;i<7;i++){K.x-=.85;step(s,1);}
 for(let i=0;i<9;i++){K.y-=1;step(s,1);}
 assert(s.march.some(m=>m.phase==='follow'&&m.x<-1),'company follows the king’s travelled path');
 const res=send(s,{kind:'order',order:'aidCaptain',target:other,to});assert(!res.ok,'cannot dispatch from out in the field');
 K.x=s.people.cap.x+.2;K.y=s.people.cap.y;
 assert(!applyWarPost(s,s.players[4],{action:'warPostCaptain',id:'reg',mode:'home'},h).ok);
 assert(applyWarPost(s,K,{action:'warPostCaptain',id:'reg',mode:'home'},h).ok);
 assert(!warPostArmyRegiments(s,K).length);
 const untouched={x:s.people.other.x,y:s.people.other.y};
 step(s,36);
 assert(gap(s.people.cap,s.buildings.keep)<4);
 assert.deepEqual({x:s.people.other.x,y:s.people.other.y},untouched,'only selected captain’s regiment returns');
}
{
 const s=start(),K=s.players[2],to=meet(s,s.people.cap),target=meet(s,s.people.other);
 assert(send(s,{kind:'order',order:'aidCaptain',to,target}).ok);
 step(s,45);
 assert.equal(s.warPost.columns.reg.phase,'aid');
 assert.equal(s.warPost.columns.reg.target,target);
}
{
 const s=start(),to=meet(s,s.people.cap);
 assert(send(s,{kind:'order',order:'reinforce',to}).ok);
 step(s,60);assert.equal(s.warPost.columns.reg.phase,'aid');
 assert(gap(s.people.cap,s.buildings.home)<8);
}
console.log('PASS Posthouse: actual delivery and return, private correspondence, valid known recipients, player acceptance, all goals, save/load, and a single regiment forming up and going home.');
