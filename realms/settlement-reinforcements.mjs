import {distance} from './world.mjs';
import {commissionReinforcementMail} from './postal.mjs';

const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.buried&&!n.rescue;
const values=o=>Object.values(o??{});
const pending=o=>o&&!['delivered','dead','undeliverable'].includes(o.phase);
const active=new WeakMap();
const townByFlag=(s,flag)=>values(s.director?.towns).find(t=>t.flag===flag);
const freeOfficer=(s,r,h)=>live(s.people[r.captain])&&!r.mission&&!h.reserved(s,r)&&
 !s.people[r.captain]?.rtsField&&!s.people[r.captain]?.musterDuty&&
 r.members.filter(id=>live(s.people[id])).length>=2;

export function tickSettlementReinforcements(s,dt,h){
 if((active.get(s)??-Infinity)>s.time)return;
 active.set(s,s.time+.48);
 const towns=s.director?.towns;if(!towns)return;
 for(const town of values(towns)){
  const flag=s.buildings[town.flag],desk=town.military,advisor=s.people[desk?.advisor];
  if(!live(flag)||!live(advisor)||!town.faction||town.kind==='warcamp')continue;
  const alert=desk.alert;
  if(alert?.stage!=='settlement'||s.time-alert.seenAt>4){
   if(desk.reinforcement&&s.time-desk.reinforcement.last>=8)delete desk.reinforcement;
   continue;
  }
  const state=desk.reinforcement??={id:'reinforce:'+town.id+':'+(++s.serial),last:s.time,posted:{},retryAt:0};
  state.last=s.time;
  if(state.retryAt>s.time)continue;
  const results=Object.values(state.posted);
  const outstanding=results.filter(id=>pending(s.postal?.letters?.[id])).length;
  const committed=results.filter(id=>s.postal?.letters?.[id]?.resolution==='Committed to defend').length;
  if(outstanding+committed>=2)continue;
  state.retryAt=s.time+3;
  const origin=h.offices(s,town.flag)[0];if(!origin)continue;
  const corps=values(s.director.royalRegiments);
  const neighbors=values(towns).filter(t=>t!==town&&t.kind!=='warcamp'&&t.faction===town.faction&&
   live(s.buildings[t.flag])&&distance(t,town)<=384&&h.sameLand(s,t,town))
   .sort((a,b)=>distance(a,town)-distance(b,town)||a.id.localeCompare(b.id));
  let slots=2-outstanding-committed,opened=0;
  for(const other of neighbors){
   const target=h.offices(s,other.flag)[0];if(!target)continue;
   for(const r of corps.filter(r=>r.flag===other.flag&&freeOfficer(s,r,h)&&!state.posted[r.captain]).sort((a,b)=>a.id.localeCompare(b.id))){
    const note=commissionReinforcementMail(s,origin,target,advisor,s.people[r.captain],town.id,h.postal,state.id);
    if(note){state.posted[r.captain]=note.id;opened++;if(--slots===0)break;}
   }
   if(!slots)break;
  }
  if(opened===1)h.speak(s,advisor,'Post Office! Send for reinforcements.','shout');
  if(opened===2)h.speak(s,advisor,'Post Office! Send for two regiments at once. We are under siege!','shout');
 }
}
export function receiveSettlementReinforcement(s,note,captain,h){
 const order=note.reinforcement;if(!order||!live(captain))return false;
 const town=s.director?.towns?.[order.town],home=townByFlag(s,captain.flag);
 const flag=s.buildings[town?.flag],regiments=s.director?.royalRegiments,prior=regiments?.[order.regiment],alert=town?.military?.alert;
 // The note is addressed to the captain, even if the commissioned roster
 // was reorganized during the courier's journey.
 const r=prior?.captain===captain.id?prior:values(regiments).find(r=>r.captain===captain.id&&r.flag===captain.flag);
 if(!live(flag)||!home||home.faction!==town.faction||town.military.reinforcement?.id!==order.dispatch||
    alert?.stage!=='settlement'||r?.captain!==captain.id||!freeOfficer(s,r,h))return false;
 const post=h.apron(s,town,captain,alert);
 if(!post||!h.depart(s,r,town,post,alert))return false;
 h.speak(s,captain,'Reinforcements called! Regiment, form up!','shout');
 h.note(s,'town.reinforcement_marching',{town:town.id,from:home.id,captain:captain.id,regiment:r.id});
 return true;
}
