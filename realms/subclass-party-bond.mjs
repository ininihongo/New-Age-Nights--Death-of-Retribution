// Voluntary, short party links. Never exposes raw identity or consent state to spectators.
import {proceduralLearned} from './procedural-special.mjs';
const SORROW='cls-funeral-mourner-03',POT='cls-coin-flip-arbiter-09',CROWD='cls-town-crier-herald-06',KEY='cls-cipher-weaver-06',DRAFT='cls-cart-wright-ravager-07';
const TELEPATH='cls-the-choir-master-of-the-damned-08',ECLIPSE='cls-the-soul-lantern-shepherd-10',REQUIEM='cls-the-choir-master-of-the-damned-10';
const definitions={['cls-rooftop-laundry-runner-07']:{name:'Basket Toss (allow landing catch or item catch)',letters:'W'},['cls-the-grave-robber-gambler-06']:{name:'Curse Roulette (allow curse transfer)',letters:'W'},['cls-the-grave-robber-gambler-04']:{name:'Borrowed Time (allow additional movement)',letters:'A'},[TELEPATH]:{name:'Soul-Covenant (private telepathy)',letters:'A'},[ECLIPSE]:{name:'Lantern Eclipse (allow wick relocation)',letters:'A'},[REQUIEM]:{name:'Grand Requiem (allow coordinated move)',letters:'A'},[SORROW]:{name:'Shared Sorrow (damage and healing link)',letters:'EAFW'},[POT]:{name:'Split Pot (HP exchange, mitigation and healing)',letters:'EAW'},[CROWD]:{name:'Crowd Swell (share healing)',letters:'W'},[KEY]:{name:'Key-Split (share buffs)',letters:'W'},[DRAFT]:{name:'Draft-Harness (voluntary physical tether and shared healing)',letters:'EAW'}};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ref=(n,api)=>({id:n.id,life:api.life(n)});
const match=(n,r,api)=>!!n&&n.id===r?.id&&api.life(n)===r.life;
const live=(n,api)=>!!n&&api.alive(n)&&!n.offline&&!n.ghost&&!n.rescue&&!n.golemId;
const knows=(p,id)=>typeof id==='string'&&Object.hasOwn(definitions,id)&&proceduralLearned(p).some(a=>a.id===id&&a.letters.some(l=>definitions[id].letters.includes(l)));
const nearby=(s,p,n,api,id)=>live(p,api)&&live(n,api)&&api.party(s,p,n)&&(id===TELEPATH?api.sameLand(s,p,n)&&gap(p,n)<=12:api.same(s,p,n)&&gap(p,n)<=([ECLIPSE,REQUIEM].includes(id)?12:6.1)&&api.clear(s,p,n));
const consentKey=(p,id)=>p.id+'|'+id;
function accepted(s,p,n,id,api){
 if(n===p)return live(p,api);
 if(!nearby(s,p,n,api,id))return false;
 // An assigned NPC companion may perform its commander-authorised support role.
 // Player-controlled companions always need an explicit, revocable grant.
 if(!n.role)return ![TELEPATH,ECLIPSE].includes(id);
 const r=n.subclassPartyBondConsent?.[consentKey(p,id)];
 return !!r&&r.until>s.time&&match(n,r.ally,api)&&match(p,r.caster,api);
}
export function partyBondConsent(s,n,p,id,enabled,api){
 if(!p||!n?.role||n===p||typeof id!=='string'||!Object.hasOwn(definitions,id)||typeof enabled!=='boolean')return false;
 const key=consentKey(p,id),bag=n.subclassPartyBondConsent??={};
 if(!enabled){if(!bag[key])return false;delete bag[key];return true;}
 if(!nearby(s,p,n,api,id)||!knows(p,id))return false;
 for(const [k,v] of Object.entries(bag))if(v.until<=s.time)delete bag[k];
 if(!bag[key]&&Object.keys(bag).length>=12)delete bag[Object.keys(bag)[0]];
 bag[key]={caster:ref(p,api),ally:ref(n,api),until:s.time+30*api.rate};return true;
}
export function partyBondConsentView(s,n,api){
 const rows=[];
 for(const p of Object.values(s.players??{}))if(p!==n)for(const [id,d] of Object.entries(definitions)){
  const prior=n.subclassPartyBondConsent?.[consentKey(p,id)];
  if((nearby(s,p,n,api,id)&&knows(p,id))||(prior?.until>s.time&&match(p,prior.caster,api)&&match(n,prior.ally,api)))rows.push({id:p.id,ability:id,name:(p.name??'Party member')+' · '+d.name,consented:!!prior&&prior.until>s.time&&match(p,prior.caster,api)&&match(n,prior.ally,api)});
 }
 return rows.slice(0,16);
}
const SHARED=new Set(['armor','physicalDR','move','moveFlat','damage','healTaken','reach','crit','armorRanged','armorWeapon','armorProjectile','darkvision','blindsight','tremorsense','detectHidden','truesight','ignoreWaterSlow','ignoreSlopeSlow','ignoreDifficult']);
function positive(n,key,s,api){const r=n?.subclassBuffs?.[key];return r&&r.until>s.time&&r.until!==Number.MAX_SAFE_INTEGER&&(!r.life||r.life===api.life(n))&&!r.condition&&!r.onceOnHit&&Number.isFinite(r.amount)&&r.amount>0?r:null;}
const drKey=k=>k==='physicalDR'||k.startsWith('DR:');
export function shareableBuffs(s,n,api,onlyDR=false){
 return Object.keys(n?.subclassBuffs??{}).filter(k=>(onlyDR?drKey(k):(SHARED.has(k)||k.startsWith('resist:')||drKey(k)))&&positive(n,k,s,api)).map(k=>({key:k,...positive(n,k,s,api)}));
}
export function preparePartyBond(s,p,id,ops,allies,foe,api){
 if(typeof id!=='string'||!Object.hasOwn(definitions,id))return null;const modes=new Set(ops.map(o=>o.mode));
 const eligible=allies.filter(n=>n!==p&&accepted(s,p,n,id,api)&&(id!==DRAFT||gap(p,n)<=1.5&&api.towReady?.(s,p,n)));
 const count=id===CROWD||id===SORROW&&modes.has('link')?2:1;
 if(eligible.length<count)return null;
 let chosen=eligible.slice(0,1);if(count===2){chosen=null;for(let i=0;i<eligible.length&&!chosen;i++)for(let j=i+1;j<eligible.length;j++)if(gap(eligible[i],eligible[j])<=6.1&&api.clear(s,eligible[i],eligible[j])){chosen=[eligible[i],eligible[j]];break;}if(!chosen)return null;}
 const members=id===SORROW&&modes.has('link')?chosen:[p,...chosen];
 if(modes.has('echo')&&(!live(foe,api)||!api.hostile(s,p,foe)||!api.clear(s,p,foe)))return null;
 if(modes.has('dr')&&!members.some(n=>shareableBuffs(s,n,api,true).length))return null;
 if(modes.has('buff')&&!shareableBuffs(s,p,api).length)return null;
 return {id,modes,members,foe:modes.has('echo')?foe:null};
}
export function commitPartyBond(s,p,q,api){
 if(!q.members.every(n=>accepted(s,p,n,q.id,api)))return false;
 if(q.modes.has('swap')){
  const [a,b]=q.members,am=api.maxHp(s,a),bm=api.maxHp(s,b);
  if(!(am>0&&bm>0&&a.hp>0&&b.hp>0))return false;
  const ah=a.hp,bh=b.hp;a.hp=Math.min(am,am*bh/bm);b.hp=Math.min(bm,bm*ah/am);
 }
 const until=s.time+6*api.rate;
 (p.subclassPartyBonds??={})[q.id]={caster:ref(p,api),members:q.members.map(n=>ref(n,api)),foe:q.foe?ref(q.foe,api):null,modes:[...q.modes],until};
 s.subclassPartyBondUntil=Math.max(s.subclassPartyBondUntil??0,until);return true;
}
function active(s,n,mode,api){
 if(!(s.subclassPartyBondUntil>s.time)||!live(n,api))return null;
 for(const p of Object.values(s.players??{}))for(const [id,r] of Object.entries(p.subclassPartyBonds??{})){
  if(!r.modes.includes(mode)||r.until<=s.time||!match(p,r.caster,api)||!knows(p,id)||!r.members.some(rr=>match(n,rr,api)))continue;
  const members=r.members.map(rr=>api.actor(s,rr.id));
  if(!members.every((m,i)=>match(m,r.members[i],api)&&accepted(s,p,m,id,api))||members.some(m=>!api.same(s,n,m)||gap(n,m)>6.1||!api.clear(s,n,m)))continue;
  return {p,r,members,others:members.filter(m=>m!==n)};
 }
 return null;
}
export const partyBondDamagePartner=(s,n,api)=>active(s,n,'damage',api)?.others[0]??null;
export function partyBondEcho(s,n,api){const a=active(s,n,'echo',api);if(!a)return null;const foe=api.actor(s,a.r.foe?.id);return match(foe,a.r.foe,api)&&live(foe,api)&&api.hostile(s,a.p,foe)&&api.same(s,a.p,foe)&&gap(a.p,foe)<=6.1&&api.clear(s,a.p,foe)?{caster:a.p,foe}:null;}
export const partyBondSave=(s,n,api)=>active(s,n,'save',api)??null;
export function partyBondHealing(s,n,budget,limit,api){
 let a=active(s,n,'heal',api);if(!a){a=active(s,n,'towHeal',api);if(a&&!api.towReady?.(s,a.p,a.members.find(m=>m!==a.p)))a=null;}if(!a)return null;
 const all=[n,...a.others],amounts=all.map(m=>Math.min(Math.max(0,limit(m)-m.hp),budget/all.length));
 let left=Math.max(0,budget-amounts.reduce((sum,x)=>sum+x,0));
 for(let i=0;i<all.length&&left>0;i++){const more=Math.min(left,Math.max(0,limit(all[i])-all[i].hp-amounts[i]));amounts[i]+=more;left-=more;}
 return all.map((actor,i)=>({actor,amount:amounts[i]}));
}
export function partyBondSharedBuff(s,n,key,api){
 if(!(s.subclassPartyBondUntil>s.time))return 0;
 const mode=drKey(key)?'dr':'buff';if(mode==='buff'&&!SHARED.has(key)&&!key.startsWith('resist:'))return 0;
 const a=active(s,n,mode,api)??(mode==='dr'?active(s,n,'buff',api):null);
 if(!a)return 0;
 return Math.max(0,...a.others.map(m=>positive(m,key,s,api)?.amount??0));
}

export function partyBondStatusView(s,n,api){
 const rows=[];
 if(!(s.subclassPartyBondUntil>s.time)||!live(n,api))return rows;
 for(const p of Object.values(s.players??{}))for(const [id,r] of Object.entries(p.subclassPartyBonds??{})){
  if(r.until<=s.time||!match(p,r.caster,api)||n!==p&&!r.members.some(rr=>match(n,rr,api)))continue;
  const members=r.members.map(rr=>api.actor(s,rr.id));if(!members.every((m,i)=>match(m,r.members[i],api)&&accepted(s,p,m,id,api))||members.some(a=>members.some(b=>!api.same(s,a,b)||gap(a,b)>6.1||a!==b&&!api.clear(s,a,b))))continue;
  rows.push({name:definitions[id].name,companions:members.map(q=>q.name??'Party member'),until:r.until});
 }
 return rows.slice(0,8);
}

export function classPartyConsent(s,p,n,id,api){return accepted(s,p,n,id,api);}
const teleLog=new WeakMap();
function teleMembers(s,p,api){
 const r=p.subclassTelepathy;if(!r||r.until<=s.time||!match(p,r.owner,api)||!knows(p,TELEPATH)||!live(p,api))return [];
 return [p,...r.peers.map(rr=>api.actor(s,rr.id)).filter(n=>r.peers.some(rr=>match(n,rr,api))&&accepted(s,p,n,TELEPATH,api))];
}
function telePeers(s,n,api){
 const all=new Set();for(const p of Object.values(s.players??{})){const members=teleMembers(s,p,api);if(!members.includes(n))continue;
 for(const q of members)if(q!==n&&gap(n,q)<=12&&api.sameLand(s,n,q))all.add(q);}
 return [...all];
}
export function startTelepathy(s,p,api){const peers=Object.values(s.players??{}).filter(n=>n!==p&&accepted(s,p,n,TELEPATH,api));if(!peers.length)return false;p.subclassTelepathy={owner:ref(p,api),peers:peers.map(n=>ref(n,api)),until:s.time+30*api.rate};return true;}
export function telepathyView(s,n,api){
 const peers=telePeers(s,n,api);if(!peers.length)return null;const log=teleLog.get(s)??[];
 return {peers:peers.map(q=>q.name??'Party ally'),messages:log.filter(r=>r.until>s.time&&r.recipients.some(rr=>match(n,rr,api))&&peers.some(q=>match(q,r.from,api))||r.until>s.time&&match(n,r.from,api)).slice(-12).map(r=>({name:r.name,text:r.text}))};
}
export function sendTelepathy(s,n,text,api){const peers=telePeers(s,n,api);if(!peers.length||typeof text!=='string'||!text.trim()||n.subclassTelepathySendAt>s.time)return false;const rows=(teleLog.get(s)??[]).filter(r=>r.until>s.time).slice(-39);rows.push({from:ref(n,api),name:n.name??'Party ally',text,recipients:peers.map(q=>ref(q,api)),until:s.time+30*api.rate});teleLog.set(s,rows);n.subclassTelepathySendAt=s.time+.3*api.rate;return true;}

export function partyTowLink(s,p,api){
 if(!p?.subclassPartyBonds?.[DRAFT]?.modes?.some(m=>m==='towFull'||m==='towHeal'))return null;
 const a=active(s,p,'towFull',api)??active(s,p,'towHeal',api);if(!a||a.p!==p)return null;
 const ally=a.others[0];if(!ally||gap(p,ally)>2.2||!api.towReady?.(s,p,ally))return null;return {ally,full:a.r.modes.includes('towFull')};
}
export function partyTowAnchored(s,n,api){
 const a=active(s,n,'anchorPull',api);return !!a&&a.p!==n&&gap(a.p,n)<=2.2&&api.towReady?.(s,a.p,n);
}
