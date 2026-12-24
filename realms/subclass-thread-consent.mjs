// Explicit per-caster consent for living Marionette companions. Consent
// belongs to the companion's current life, expires, and is not inherited
// merely because two actors share a faction or even party membership.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const CLASS='cls-the-shadow-puppeteer';
import {proceduralClassUnlocked,proceduralLearned} from './procedural-special.mjs';
export const threadCaster=p=>!!p&&proceduralClassUnlocked(p,CLASS)&&proceduralLearned(p).some(a=>a.classId===CLASS&&(a.id===CLASS+'-02'||a.id===CLASS+'-07'||a.id===CLASS+'-10'));
export function threadConsentValid(s,caster,ally,api){
 const r=ally?.subclassThreadConsent;return !!r&&!!caster&&caster!==ally&&api.alive(caster)&&api.alive(ally)&&threadCaster(caster)&&r.ownerId===caster.id&&r.ownerLife===api.life(caster)&&r.allyLife===api.life(ally)&&r.until>s.time&&api.party(s,caster,ally)&&api.same(s,caster,ally)&&api.safe(s,ally)&&gap(caster,ally)<=12;
}
function revoke(s,caster,ally,api){
 const r=ally?.subclassThreadConsent;if(!r||r.ownerId!==caster?.id)return false;
 delete ally.subclassThreadConsent;api.revoke(s,caster,ally);return true;
}
export function threadConsentAction(s,p,other,enabled,api){
 if(!other||other===p||!api.alive(p))return false;
 const npc=!other.role;
 const caster=npc?p:other,ally=npc?other:p;
 if(!enabled)return revoke(s,caster,ally,api);
 if(!threadCaster(caster)||!api.alive(caster)||!api.alive(ally)||!api.party(s,caster,ally)||!api.same(s,caster,ally)||gap(caster,ally)>3||!api.clear(s,caster,ally)||!api.safe(s,ally)||!api.safe(s,caster))return false;
 const prior=ally.subclassThreadConsent;
 if(npc&&(!api.npcAssent(s,caster,ally)||(prior?.until>s.time&&prior.ownerId!==caster.id)))return false;
 if(prior?.ownerId&&prior.ownerId!==caster.id){const old=api.actor(s,prior.ownerId);if(old)revoke(s,old,ally,api);}
 ally.subclassThreadConsent={ownerId:caster.id,ownerLife:api.life(caster),allyLife:api.life(ally),until:s.time+30*api.rate};
 return true;
}
export function threadConsentView(s,p,api){
 // Only visible nearby actual party members; a viewer learns no other
 // player's private consent or links. Existing own consent can be revoked.
 if(!api.alive(p))return [];
 const rows=[];
 const add=(n,kind)=>{const caster=kind==='offer'?n:p,ally=kind==='offer'?p:n;
  const consented=threadConsentValid(s,caster,ally,api);
  rows.push({id:n.id,name:n.name??'Party member',kind,consented});};
 for(const n of Object.values(s.players??{}))if(n!==p&&threadCaster(n)&&api.alive(n)&&api.party(s,n,p)&&api.same(s,n,p)&&gap(n,p)<=3&&api.visible(s,p,n))add(n,'offer');
 if(threadCaster(p))for(const n of api.near(s,p.x,p.y,3))if(!n.role&&!n.golemId&&api.alive(n)&&api.party(s,p,n)&&api.same(s,p,n)&&gap(n,p)<=3&&api.visible(s,p,n)&&(api.npcAssent(s,p,n)||n.subclassThreadConsent?.ownerId===p.id))add(n,'ask');
 if(threadCaster(p))for(const n of Object.values(s.people??{})){const r=n.subclassThreadConsent;if(r?.ownerId===p.id&&r.ownerLife===api.life(p)&&r.until>s.time&&!rows.some(x=>x.id===n.id))rows.push({id:n.id,name:'Thread companion',kind:'ask',consented:true});}
 const prev=p.subclassThreadConsent,old=prev&&api.actor(s,prev.ownerId);
 if(old&&prev.until>s.time&&!rows.some(r=>r.id===old.id))rows.push({id:old.id,name:'Thread caster',kind:'offer',consented:true});
 return rows.slice(0,12);
}
