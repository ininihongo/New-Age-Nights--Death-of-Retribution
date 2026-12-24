import {proceduralClassUnlocked} from './procedural-special.mjs';
// Authoritative, identity-bound class marks. Numeric attack/AC bonuses map
// to actual real-time impact force/physical absorption; no random miss is
// fabricated after a weapon physically contacts its target. One mark per
// ability per caster; recasting replaces that mark, never stacks it.
const limit=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:0));
const life=n=>n?.familyIdentity??(n?.role?n.id+'@'+(n.life??0):n?.id??null);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline;
const match=(m,n)=>m?.id===n?.id&&m.life===life(n);
export function applyClassMark(s,p,n,abilityId,o,wallRate=.3){
 if(!live(p)||!live(n)||n===p||typeof abilityId!=='string')return false;
 const bank=p.subclassMarks??={};
 for(const [key,row]of Object.entries(bank))if(row.until<=s.time)delete bank[key];
 if(!bank[abilityId]&&Object.keys(bank).length>=8)delete bank[Object.keys(bank).sort((a,b)=>bank[a].until-bank[b].until)[0]];
 let row=bank[abilityId];
 if(!row||!match(row,n)||row.started!==s.time)row=bank[abilityId]={id:n.id,life:life(n),started:s.time,until:s.time,scope:'owner',flags:{},scopes:{}};
 row.until=Math.max(row.until,s.time+limit(o.duration??6,1,30)*wallRate);
 row.scope=o.scope==='party'||row.scope==='party'?'party':'owner';
 const f=row.flags;
 // Different purchased elements merge different fields for this cast.
 for(const k of ['attackPenalty','nonOwnerAttackPenalty','savePenalty','armorPenalty','healOnHit','shieldOnKill','defense','suppressReactions','moveToward'])if(Number.isFinite(o[k])){f[k]=limit(o[k],0,20);row.scopes[k]=o.scope==='party'?'party':'owner';}
 for(const k of ['markDice','healDice','necroticDice'])if(Array.isArray(o[k])){f[k]=[limit(Math.floor(o[k][0]),1,6),limit(Math.floor(o[k][1]),2,20)];row.scopes[k]=o.scope==='party'?'party':'owner';}
 for(const k of ['healFullOnKill','dodge'])if(o[k]){f[k]=true;row.scopes[k]=o.scope==='party'?'party':'owner';}
 s.subclassMarkUntil=Math.max(s.subclassMarkUntil??0,row.until);if(f.moveToward)s.subclassMarkMoveUntil=Math.max(s.subclassMarkMoveUntil??0,row.until);return true;
}
function visit(s,target,api,fn){
 if(!(s.subclassMarkUntil>s.time)||!target?.id)return;
 for(const owner of Object.values(s.players??{})){
  if(!live(owner)||!owner.subclassMarks)continue;
  for(const row of Object.values(owner.subclassMarks))if(row.until>s.time&&match(row,target))fn(owner,row);
 }
}
const eligible=(s,owner,row,actor,api,key)=>live(actor)&&(actor.id===owner.id||(row.scopes?.[key]??row.scope)==='party'&&api.allied(s,owner,actor));
export function classMarkForces(s,attacker,target,api){
 let attackPenalty=0,armorPenalty=0,defense=0,bonuses=[],necrotic=[],dodge=null;
 visit(s,attacker,api,(owner,row)=>{
  const f=row.flags;if(!f)return;
  attackPenalty+=f.attackPenalty??0;
  if(!proceduralClassUnlocked(target,'cls-the-debt-collector'))attackPenalty+=f.nonOwnerAttackPenalty??0;
  if(eligible(s,owner,row,target,api,'defense'))defense+=f.defense??0;
  if(f.dodge&&!dodge&&eligible(s,owner,row,target,api,'dodge'))dodge={owner,row};
 });
 visit(s,target,api,(owner,row)=>{
  const f=row.flags;if(!f)return;
  armorPenalty+=f.armorPenalty??0;
  if(f.markDice&&eligible(s,owner,row,attacker,api,'markDice'))bonuses.push(f.markDice);
  if(f.necroticDice&&eligible(s,owner,row,attacker,api,'necroticDice'))necrotic.push(f.necroticDice);
 });
 return {attackPenalty:limit(attackPenalty,0,12),armorPenalty:limit(armorPenalty,0,12),defense:limit(defense,0,12),bonuses:bonuses.slice(0,4),necrotic:necrotic.slice(0,4),dodge};
}
export function classMarkSave(s,target,api){
 let q=0;visit(s,target,api,(_owner,row)=>q+=row.flags?.savePenalty??0);return q?-limit(q,0,12):0;
}
export function classMarkSuppress(s,target,api){
 let yes=false;visit(s,target,api,(_owner,row)=>{if(row.flags?.suppressReactions)yes=true;});return yes;
}
export function classMarkContact(s,attacker,target,amount,killed,api){
 if(!(amount>0))return;
 visit(s,target,api,(owner,row)=>{
  const f=row.flags;if(!f)return;
  if(f.healOnHit&&eligible(s,owner,row,attacker,api,'healOnHit'))api.heal(attacker,Math.min(amount,f.healOnHit));
  if(f.healDice&&eligible(s,owner,row,attacker,api,'healDice'))api.heal(attacker,api.roll(owner,...f.healDice));
  if(killed&&f.shieldOnKill&&eligible(s,owner,row,attacker,api,'shieldOnKill'))api.shield(attacker,f.shieldOnKill,6);
  if(killed&&f.healFullOnKill&&eligible(s,owner,row,attacker,api,'healFullOnKill'))api.fullHeal(attacker);
 });
}
export function consumeMarkedDodge(forces){
 if(!forces?.dodge)return false;delete forces.dodge.row.flags.dodge;return true;
}
export function classMarkRows(s,p,api){
 // This projection is deliberately limited to marks owned by the viewer.
 // It has no position (scouting is the separate authorized tracker).
 if(!live(p))return [];
 return Object.entries(p.subclassMarks??{}).filter(([,r])=>r.until>s.time&&match(r,api.actor(s,r.id)))
  .map(([abilityId,r])=>({abilityId,targetId:r.id,until:r.until,scope:r.scope}));
}

// Movement bonus is directional, not a permanent speed boost. Only a
// currently visible, identity-valid target can inform an ally's direction.
// Client prediction receives the same sanitized owner-view rows (no raw
// mark bank or out-of-sight target position).
export function classMarkMoveRows(s,actor,api){
 if(!live(actor)||!(s.subclassMarkUntil>s.time))return [];
 const rows=[];
 for(const owner of Object.values(s.players??{})){
  if(!live(owner)||!owner.subclassMarks)continue;
  for(const row of Object.values(owner.subclassMarks)){
   if(row.until<=s.time||!row.flags?.moveToward||!eligible(s,owner,row,actor,api,'moveToward'))continue;
   const target=api.actor(s,row.id);
   if(!live(target)||!match(row,target)||!api.visible(s,actor,target))continue;
   rows.push({x:target.x,y:target.y,until:row.until,feet:row.flags.moveToward});
  }
 }
 return rows.slice(0,8);
}
export function classMarkMoveBonus(rows,actor,dx,dy,now,wallRate=.3){
 const len=Math.hypot(dx,dy);if(!len)return 0;
 let bonus=0;
 for(const row of rows??[]){
  if(row.until<=now)continue;const x=row.x-actor.x,y=row.y-actor.y,d=Math.hypot(x,y);
  if(d>.4&&(dx*x+dy*y)/(len*d)>=.707)bonus=Math.max(bonus,limit(row.feet,0,20)/5/(6*wallRate));
 }
 return bonus;
}

export function clearClassMarksOn(s,target){
 let n=0;visit(s,target,{},(owner,row)=>{for(const [key,r]of Object.entries(owner.subclassMarks??{}))if(r===row){delete owner.subclassMarks[key];n++;}});return n;
}

export function classHasDebtor(s,p,n){const row=p.subclassMarks?.['cls-debt-collector-cantor-01'];return !!row&&row.until>s.time&&match(row,n)&&live(p)&&live(n);}
