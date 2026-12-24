// A Choir-Master's duet is a real, life-bound living ally and an owned
// reanimated thrall. Independent modes expire independently; a recast on a
// different pair clears the previous bond, rather than buffing a whole army.
import {proceduralClassUnlocked} from './procedural-special.mjs';
const CLASS='cls-the-choir-master-of-the-damned';
const life=n=>n?.familyIdentity??(n?.role?n.id+'@'+(n.life??0):n?.id);
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const match=(r,n)=>r?.id===n?.id&&r?.life===life(n);
const ref=n=>({id:n.id,life:life(n)});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const allowed=(s,p,ally,t,api)=>live(p)&&live(ally)&&live(t)&&ally!==p&&!ally.golemId&&!ally.undead&&!/^Wight\b/.test(ally.creature??'')&&t.golemId==='class-thrall'&&api.owner(s,t)===p&&api.allied(s,p,ally)&&api.sameSpace(s,p,ally)&&api.sameSpace(s,p,t)&&gap(p,ally)<=12&&gap(p,t)<=12&&gap(ally,t)<=12;
export function choirPair(s,p,ally,thrall,api){
 return proceduralClassUnlocked(p,CLASS)&&allowed(s,p,ally,thrall,api);
}
export function putChoirBond(s,p,ally,thrall,mode,duration,api){
 if(!choirPair(s,p,ally,thrall,api)||!['shareDamage','shareHeal','sync','armor','shield','echo'].includes(mode))return false;
 let b=p.subclassChoir;
 if(!b||!match(b.ally,ally)||!match(b.thrall,thrall))b=p.subclassChoir={ally:ref(ally),thrall:ref(thrall),modes:{},notes:{}};
 b.modes[mode]=s.time+duration*(api.wallRate??.3);s.subclassChoirUntil=Math.max(s.subclassChoirUntil??0,b.modes[mode]);
 return true;
}
function visit(s,n,mode,api,fn){
 if(!(s.subclassChoirUntil>s.time)||!live(n))return null;
 for(const p of Object.values(s.players??{})){
  const b=p.subclassChoir;if(!b||!(b.modes?.[mode]>s.time))continue;
  if(!match(b.ally,n)&&!match(b.thrall,n))continue;
  const ally=api.actor(s,b.ally.id),t=api.actor(s,b.thrall.id);
  if(!match(b.ally,ally)||!match(b.thrall,t)||!choirPair(s,p,ally,t,api))continue;
  const result=fn(p,b,match(b.ally,n)?t:ally);if(result!=null)return result;
 }
 return null;
}
export function choirPartner(s,n,mode,api){return visit(s,n,mode,api,(_p,_b,partner)=>partner);}
export function choirArmor(s,n,api){return choirPartner(s,n,'armor',api)?2:0;}
// The second real weapon/minion contact receives the dice bonus only once per
// opposing contact. No fabricated action, no repeated buff from a miss.
export function choirSyncBonus(s,n,foe,api){
 return visit(s,n,'sync',api,(p,b,partner)=>{
  const q=b.notes?.[partner.id];
  if(!q||!match(q.foe,foe)||s.time-q.at>2.1*(api.wallRate??.3)||q.spent)return 0;
  q.spent=true;return api.roll(s,p,1,6);
 })??0;
}
export function choirNoteContact(s,n,foe,api){
 visit(s,n,'sync',api,(_p,b)=>{
  b.notes??={};b.notes[n.id]={foe:ref(foe),at:s.time,spent:false};return true;
 });
}
// Transfer an actual finite incoming heal budget, not a second healing
// invocation. A full recipient or partner redirects the unused half.
export function choirHealing(s,target,budget,limit,api){
 const partner=choirPartner(s,target,'shareHeal',api);
 const room=Math.max(0,limit(target)-target.hp);
 if(!partner)return {target:Math.min(room,budget),other:0,partner:null};
 const available=Math.max(0,limit(partner)-partner.hp);
 let own=Math.min(room,budget/2),other=Math.min(available,budget/2);
 let remaining=Math.max(0,budget-own-other);
 const more=Math.min(remaining,room-own);own+=more;remaining-=more;
 other+=Math.min(remaining,available-other);
 return {target:own,other,partner};
}

// A free reaction opportunity is a single real attack windup. Consume the
// lease only when the NPC can actually start the weapon action.
export function choirEcho(s,minion,foe,api){
 if(minion?.golemId!=='class-thrall')return false;
 return visit(s,minion,'echo',(api),(_p,b,ally)=>{
  if(b.echoAt===b.modes.echo||ally.role||!api.attack(s,ally,foe))return false;
  b.echoAt=b.modes.echo;return true;
 })??false;
}
