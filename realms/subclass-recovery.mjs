// In this continuous-time realm, the charged reusable spell/ability slot is
// represented by its authoritative named cooldown. Combat class points are
// separate from permanent SPECIAL investment: one recovery credit per class,
// only the documented class recovery skills restore it. Never grant ranks,
// spend or refund invested upgrades, mana, weapon timers, or travel timers.
import {proceduralClassUnlocked,proceduralLearned} from './procedural-special.mjs';
export const CLASS_RECOVERY_SOURCES=Object.freeze({
 'cls-debt-collector-cantor':'cls-debt-collector-cantor-07',
 'cls-the-debt-collector':'cls-the-debt-collector-09',
 'cls-the-grave-robber-gambler':'cls-the-grave-robber-gambler-08'
});
export function recoveryPoint(p,id){
 if(!Object.hasOwn(CLASS_RECOVERY_SOURCES,id)||!proceduralClassUnlocked(p,id))return null;
 return p.subclassCores?.recovery?.[id]===0?0:1;
}
export function creditRecoveryPoint(p,id){
 if(recoveryPoint(p,id)===null)return false;
 const bank=(p.subclassCores??={}).recovery??={};bank[id]=1;return true;
}
export function recoveryCandidates(p,id,now){
 if(recoveryPoint(p,id)===null)return [];
 return proceduralLearned(p).filter(a=>a.classId===id&&a.id!==CLASS_RECOVERY_SOURCES[id]&&p.cooldowns?.['subclass:'+a.id]>now)
 .sort((a,b)=>p.cooldowns['subclass:'+b.id]-p.cooldowns['subclass:'+a.id]||a.id.localeCompare(b.id));
}
export function spendRecoveryPoint(p,id,now){
 if(recoveryPoint(p,id)!==1)return null;
 const target=recoveryCandidates(p,id,now)[0];
 if(!target)return null;
 const bank=(p.subclassCores??={}).recovery??={};bank[id]=0;
 p.cooldowns['subclass:'+target.id]=now;return target;
}
export function noteClassSlot(p,ability){
 if(!ability?.id||!Array.isArray(ability.letters)||ability.letters.length<1||ability.letters.length>4)return;
 const core=p.subclassCores??={},tiers=core.slotTiers??={},versions=core.slotVersions??={};
 tiers[ability.id]=ability.letters.length;(core.slotLetters??={})[ability.id]=ability.letters.join('');
 core.slotSerial=(Number.isSafeInteger(core.slotSerial)?core.slotSerial:0)+1;versions[ability.id]=core.slotSerial;
}
// One actual known spell, or all actual known class spell/skill slots.
// Low-level slots mean the 1-element tier (not character level).
export function recoveringClassSlots(p,now,{kind=null,maxElements=null,except=null}={}){
 return proceduralLearned(p).filter(a=>a.id!==except&&(!kind||a.kind===kind)&&(!maxElements||(p.subclassCores?.slotTiers?.[a.id]??a.letters.length)<=maxElements)&&p.cooldowns?.['subclass:'+a.id]>now)
 .sort((a,b)=>p.cooldowns['subclass:'+b.id]-p.cooldowns['subclass:'+a.id]||a.id.localeCompare(b.id));
}
export function refreshClassSlots(p,now,opts={}){
 const rows=recoveringClassSlots(p,now,opts).slice(0,opts.all?Infinity:1);
 for(const a of rows)p.cooldowns['subclass:'+a.id]=now;
 return rows;
}

const PAD_CLASS='cls-cipher-weaver',PAD_ID=PAD_CLASS+'-01';
// A named charge can be refunded only after actual defensive contact. A cast
// stamp is unique per paid activation, never a client-provided slot ID.
export function armSlotRefund(p,now,rate=.3){
 if(!proceduralClassUnlocked(p,PAD_CLASS))return false;
 (p.subclassCores??={}).pad={until:now+6*rate,life:String(p.life??0)};return true;
}
export function slotRefundStamp(p,ability,now){
 const core=p.subclassCores,pad=core?.pad;
 if(ability.kind!=='spell'||ability.id===PAD_ID||!(pad?.until>now)||pad.life!==String(p.life??0))return null;
 const version=core.slotVersions?.[ability.id];
 if(!Number.isSafeInteger(version))return null;
 return {id:ability.id,actor:p.id,life:pad.life,version};
}
export function refundBlockedSlot(p,stamp,now){
 const core=p?.subclassCores,pad=core?.pad;
 if(!stamp||!p||p.hp<=0||p.offline||p.ghost||!(pad?.until>now)||p.id!==stamp.actor||
    String(p.life??0)!==stamp.life||pad.life!==stamp.life||core.slotVersions?.[stamp.id]!==stamp.version||
    !(p.cooldowns?.['subclass:'+stamp.id]>now)||!proceduralLearned(p).some(a=>a.id===stamp.id&&a.kind==='spell'))return false;
 p.cooldowns['subclass:'+stamp.id]=now;delete core.pad;return true;
}
