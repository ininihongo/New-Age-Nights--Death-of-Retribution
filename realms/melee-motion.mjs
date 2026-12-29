// Shared authority and renderer choreography. No client RNG or per-frame state.
import {smartHostileKin,orcChieftainClass,hostileLevel} from './wildlife.mjs';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(a,b,u)=>a+(b-a)*u;
const shaman=n=>orcChieftainClass(n)==='magic'||(!n.chieftain&&n.tier===3)||/\bshaman\b/i.test(n.creature??'');
export const comboLimit=n=>smartHostileKin(n)==='Orc'&&!shaman(n)?2:4;
export function kinStrike(n){
 const kin=smartHostileKin(n);
 if(!kin)return 1;
 const level=hostileLevel(n)-1;
 // Small extra gain on top of the game's existing rank progression.
 const rank=1+.01*level/(1+level/30);
 if(kin==='Goblin')return rank;
 return (shaman(n)?12:2)*rank;
}
export function styleFor(n,key,seed){
 const weapon=key==='enemy'&&!n.weapon&&!n.earnedKit&&smartHostileKin(n)?(smartHostileKin(n)==='Orc'?'greatclub':'axe'):(!key||key==='enemy')?n.weapon:key;
 const family=weapon==='sword'?'blade':weapon==='quarterstaff'||weapon==='polearm'?'staff':
  ['axe','greatclub','hammer','hatchet','pick','shovel'].includes(weapon)?'heavy':'fist';
 // Prior recovery is replicated, unlike the predicting client's clock.
 let h=(seed|0)^Math.round((n.nextHit??0)*1000);
 for(const c of String(n.id))h=Math.imul(h^c.charCodeAt(0),16777619);
 h=Math.imul(h^(h>>>16),0x45d9f3b);
 return {family,...(key==='fist'?{item:null}:['axe','sword','quarterstaff','greatclub','gauntlet'].includes(weapon)?{item:weapon}:{}),variant:(h^(h>>>16))&255};
}
// A 4-chain reserves 40% for its last beat. Handle long authority steps
// by returning fractional strike indices for the existing per-hit ledger.
export function beat(t,count){
 const split=(count-1)/(count+1);
 return t<split?t*(count+1):count-1+(t-split)*(count+1)*.5;
}
export function stroke(style,count,i,u,half){
 const {family,variant:v}=style;
 const heavy=family==='heavy',staff=family==='staff',fist=family==='fist';
 const last=i===count-1;
 const stab=last&&count>1&&!heavy&&(fist||!!(v&(staff?2:4)));
 // Sometimes turn a middle beat into a central chop or jab. The
 // checking hand returns to the same side, so the next cut can start
 // from there instead of forcing every chain into an alternating arc.
 const check=count>=3&&(fist||!!(v&32));
 const centre=check&&i===1,jab=centre&&!heavy,chop=centre&&heavy;
 const dir=((v&1)?1:-1)*((i-(check&&i>1?1:0))%2?-1:1),from=-dir*half;
 // The end of each cut is also the next one's chamber.
 function high(j){
  const lift=((v>>(j+2))&3)*.12;
  if(j===count)return heavy?-.63:staff?-.18:fist?.1:-.32;
  if(!j)return heavy?1.07+lift:staff?.27+lift:fist?.1:.52+lift;
  if(j===count-1&&heavy)return 1.18;
  if(heavy&&check&&j===1)return .96;
  if(j===2&&check)return staff?.54:.31;
  return (j%2?-.48:.38)+lift;
 }
 const t=stab?ease(u/.4):ease((u-(last?.12:0))/(last?.78:1));
 const phase=centre?from*(1-Math.sin(t*Math.PI)):from*(1-(stab?1:2)*t);
 const drive=stab?ease((u-.23)/.34)*(1-ease((u-.73)/.27)):Math.sin(Math.PI*t);
 const pitch=centre?mix(mix(high(i),high(i+1),t),chop?-.32:0,drive):mix(high(i),stab?.02:high(i+1),t)+
  (heavy&&last?.28:staff?-.16:fist?0:.09)*drive*(stab?0:1);
 return {i,cut:u,dir,from,phase,pitch,drive,stab:stab||jab,centre,last,weight:last?1:.69};
}
export function choreograph(cue,time){
 const {start,impact,contactEnd,end,combo:count,style}=cue;
 const at=beat(clamp((time-impact)/(contactEnd-impact)),count);
 const i=Math.min(count-1,Math.floor(at));
 const move=stroke(style,count,i,at-i,cue.half??1.08);
 const load=ease((time-start)/(impact-start)),settle=ease((time-contactEnd)/(end-contactEnd));
 const blend=load*(1-settle);
 return {...move,blend,settle,phase:mix(.32,move.phase,blend),pitch:mix(.67,move.pitch,blend)};
}
