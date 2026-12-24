// Identity-bound Soul-Tether: anchors are actual enemy restrictions, and
// consenting allied links share eligible active effects, never inventory.
import {proceduralLearned} from './procedural-special.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ref=(n,api)=>({id:n.id,life:api.life(n)});
const matches=(n,r,api)=>!!n&&n.id===r?.id&&api.life(n)===r.life;
const knows=n=>!!n&&proceduralLearned(n).some(a=>a.id==='cls-the-phylactery-artificer-05'&&a.letters.some(x=>x==='A'||x==='W'));
export function soulConsentValid(s,p,n,api){
 const r=n?.subclassSoulConsent;
 return api.alive(p)&&api.alive(n)&&p!==n&&knows(p)&&matches(p,r?.caster,api)&&matches(n,r?.ally,api)&&r.until>s.time&&api.party(s,p,n)&&api.same(s,p,n)&&gap(p,n)<=6&&api.safe(s,n);
}
export function soulConsent(s,n,p,enabled,api){
 if(!n?.role||!p?.role||n===p||!api.alive(n)||!p)return false;
 if(!enabled){if(n.subclassSoulConsent?.caster?.id!==p.id)return false;delete n.subclassSoulConsent;return true;}
 if(!knows(p)||!api.alive(p)||!api.party(s,n,p)||!api.same(s,n,p)||gap(n,p)>3||!api.clear(s,n,p)||!api.safe(s,n))return false;
 n.subclassSoulConsent={caster:ref(p,api),ally:ref(n,api),until:s.time+30*api.rate};return true;
}
export function soulConsentView(s,n,api){
 const rows=Object.values(s.players??{}).filter(p=>p!==n&&api.alive(p)&&knows(p)&&api.party(s,n,p)&&api.same(s,n,p)&&gap(n,p)<=3&&api.visible(s,n,p)).map(p=>({id:p.id,name:p.name??'Party member',consented:soulConsentValid(s,p,n,api)}));
 const prior=n?.subclassSoulConsent?.caster,p=prior&&api.actor(s,prior.id);if(p&&matches(p,prior,api)&&n.subclassSoulConsent.until>s.time&&!rows.some(r=>r.id===p.id))rows.push({id:p.id,name:'Soul-Tether caster',consented:true});
 return rows.slice(0,12);
}
export function soulAnchorActive(s,n,api){
 const r=n?.subclassSoulAnchor,p=r&&api.actor(s,r.caster.id);
 return !!r&&r.until>s.time&&matches(n,r.foe,api)&&matches(p,r.caster,api)&&api.alive(p)&&api.alive(n)&&api.enemy(s,p,n)&&api.same(s,p,n);
}
export function prepareSoulTether(s,p,ops,foe,allies,api){
 const modes=new Set(ops.map(o=>o.mode)),requiresFoe=['anchor','pull','arc'].some(x=>modes.has(x));
 if(requiresFoe&&(!api.alive(foe)||!api.enemy(s,p,foe)||!api.same(s,p,foe)||!api.clear(s,p,foe)))return null;
 const requiresAlly=modes.has('pull')||modes.has('share'),ally=requiresAlly?allies.find(n=>soulConsentValid(s,p,n,api)&&api.clear(s,p,n)):null;
 if(requiresAlly&&!ally)return null;
 let move=null;
 if(modes.has('pull')){
  if(!api.safe(s,ally)||!api.clear(s,ally,foe)||!api.same(s,ally,foe))return null;
  move=api.pullPlan(s,ally,foe);if(!move)return null;
 }
 const endpoint=ally??p;if(modes.has('arc')&&(!api.same(s,endpoint,foe)||gap(endpoint,foe)>6||!api.clear(s,endpoint,foe)))return null;
 return {modes,foe:requiresFoe?foe:null,ally,move,endpoint};
}
export function executeSoulTether(s,p,q,api){
 const {modes,foe,ally,move,endpoint}=q,until=s.time+6*api.rate;
 if(modes.has('anchor'))foe.subclassSoulAnchor={caster:ref(p,api),foe:ref(foe,api),until};
 if(move)api.pullCommit(s,ally,move);
 if(modes.has('share')){
  const r={caster:ref(p,api),ally:ref(ally,api),until};
  p.subclassSoulShare=r;ally.subclassSoulShare=r;s.subclassSoulShareUntil=Math.max(s.subclassSoulShareUntil??0,until);
 }
 if(modes.has('arc'))api.arc(s,p,endpoint,foe);
 return true;
}
const SHARED=new Set(['armor','physicalDR','move','moveFlat','damage','damageTaken','healTaken','reach','crit','armorRanged','armorWeapon','armorProjectile','darkvision','blindsight','tremorsense','detectHidden','truesight','ignoreWaterSlow','ignoreSlopeSlow','ignoreDifficult']);
export function soulSharedBuff(s,n,key,api){
 if(!(s.subclassSoulShareUntil>s.time)||!SHARED.has(key)&&!key.startsWith('resist:')&&!key.startsWith('DR:'))return null;
 const r=n?.subclassSoulShare,p=r&&api.actor(s,r.caster.id),ally=r&&api.actor(s,r.ally.id);
 if(!r||r.until<=s.time||!matches(p,r.caster,api)||!matches(ally,r.ally,api)||!soulConsentValid(s,p,ally,api)||!api.clear(s,p,ally))return null;
 const other=n===p?ally:n===ally?p:null,q=other?.subclassBuffs?.[key];
 if(!q||!Number.isFinite(q.amount)||q.until<=s.time||q.until===Number.MAX_SAFE_INTEGER||q.condition||q.onceOnHit||q.life&&q.life!==api.life(other)|| (key==='damageTaken'?q.amount>=0:q.amount<=0))return null;
 return q.amount;
}
