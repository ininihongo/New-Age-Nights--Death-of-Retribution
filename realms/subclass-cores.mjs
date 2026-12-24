// Persistent, authority-owned class resources. These are not client inputs.
// Six real seconds are one turn, and a realm tile is five feet.
import {proceduralClassUnlocked} from './procedural-special.mjs';
import {creditRecoveryPoint,recoveryPoint,armSlotRefund} from './subclass-recovery.mjs';

export const CLASS_CORES=Object.freeze({
 bell:'cls-the-bell-ringer-campanologist',
 debt:'cls-the-debt-collector',
 courier:'cls-the-courier-post-rider',
 cartographer:'cls-the-cartographer',
 soul:'cls-the-phylactery-artificer',
 conduit:'cls-the-bile-vicar-blood-bellows',
 wick:'cls-the-soul-lantern-shepherd',
 threads:'cls-the-shadow-puppeteer',
 coin:'cls-coin-flip-arbiter',
 cantor:'cls-debt-collector-cantor',
});
const owns=(p,k)=>Array.isArray(p?.specialPicks)&&p.specialPicks.length>0&&proceduralClassUnlocked(p,CLASS_CORES[k]);
const finite=(x,sub=0)=>Number.isFinite(x)?x:sub;
const number=(v,min,max)=>Math.max(min,Math.min(max,finite(v)));
const state=(p,key,init)=>{const bag=p.subclassCores??={};const prior=bag[key];return prior&&typeof prior==='object'&&!Array.isArray(prior)?prior:bag[key]=init();};
const debtState=p=>state(p,'debt',()=>({amount:0,until:0,conditions:[]}));
const bellState=p=>state(p,'bell',()=>({stacks:0}));
const courierState=p=>state(p,'courier',()=>({tiles:0,at:-1,dx:0,dy:0}));
const surveyState=p=>state(p,'cartographer',()=>({ink:3,progress:0}));
const soulState=p=>state(p,'soul',()=>({charges:0,capacity:2,infiniteUntil:0}));
const conduitState=p=>state(p,'conduit',()=>({links:[],until:0}));
const wickState=p=>state(p,'wick',()=>({links:[]}));
const threadsState=p=>state(p,'threads',()=>({links:[]}));
const coinState=p=>state(p,'coin',()=>({tokens:1,misses:0,face:null}));
const cantorState=p=>state(p,'cantor',()=>({debts:{}}));

// Bell contacts accumulate to a five-strike release. The caller detonates an
// actual nearby hostile-only shockwave through the combat authority.
export function coreCreditResonance(p,amount=1){
 if(!owns(p,'bell'))return {stacks:0,bursts:0};
 const b=bellState(p),total=number(b.stacks,0,4)+number(amount,0,20);
 const bursts=Math.floor(total/5);b.stacks=total%5;
 return {stacks:b.stacks,bursts};
}
export function coreResonance(p){return owns(p,'bell')?number(p.subclassCores?.bell?.stacks,0,4):0;}
export function coreSpendResonance(p){
 if(!owns(p,'bell'))return 0;const b=bellState(p),q=coreResonance(p);b.stacks=0;return q;
}
// Wards may intercept up to a finite, visible store of incoming damage. The
// attack authority calls these only after checking the ward caster's faction,
// proximity, life, and the source's actual contact.
export function coreOpenLedger(p,until){
 if(!owns(p,'debt')||!Number.isFinite(until))return false;
 const d=debtState(p);d.until=Math.max(finite(d.until),until);return true;
}
export function coreLedgerActive(p,now){return owns(p,'debt')&&(p.subclassCores?.debt?.until??0)>now;}
export function coreDebt(p){return owns(p,'debt')?number(p.subclassCores?.debt?.amount,0,100):0;}
export function coreAbsorbDebt(p,amount,now,source=null){
 if(!coreLedgerActive(p,now)||!Number.isFinite(amount)||amount<=0)return 0;
 const d=debtState(p),paid=Math.min(amount,100-coreDebt(p));d.amount=coreDebt(p)+paid;
 const ref=resourceIdentity(source);
 if(paid>0&&ref){
  const debts=d.sources??={};
  // Each source records the actual intercepted harm, never an aim target.
  const prior=debts[ref.id];
  debts[ref.id]={...ref,amount:(prior&&matches(prior,source)?prior.amount:0)+paid};
 }
 return paid;
}
export function coreStoreCondition(p,key,remaining,magnitude=1,detail={}){
 if(!owns(p,'debt')||typeof key!=='string'||!Number.isFinite(remaining)||remaining<=0)return false;
 const d=debtState(p);d.conditions=Array.isArray(d.conditions)?d.conditions.filter(x=>x&&typeof x.key==='string').slice(0,4):[];
 if(d.conditions.length>=4)return false;
 d.conditions.push({key,remaining:number(remaining,0,180),magnitude:number(magnitude,0,100),
  ...(Array.isArray(detail.dice)&&detail.dice.length===2?{dice:detail.dice.slice(),interval:number(detail.interval??6,.5,12)}:{})});return true;
}
export function corePeekCondition(p){return owns(p,'debt')?p.subclassCores?.debt?.conditions?.[0]??null:null;}
export function coreConditionCount(p){return owns(p,'debt')?(p.subclassCores?.debt?.conditions?.length??0):0;}
export function coreTakeCondition(p){
 if(!owns(p,'debt'))return null;
 const d=debtState(p);return Array.isArray(d.conditions)?d.conditions.shift()??null:null;
}
export function coreForeclose(p){
 if(!owns(p,'debt'))return {principal:0,interest:0,total:0};
 const d=debtState(p),principal=coreDebt(p),interest=principal*.25;d.amount=0;delete d.sources;delete d.penalties;delete d.escrow;delete d.payoutPointArmed;
 return {principal,interest,total:principal+interest};
}

// Escrow protection lasts only for the current unpaid balance. A paid
// balance cannot reactivate the old escrow on the next ledger deposit.
export function coreEscrowDR(p){return coreDebt(p)>0&&p.subclassCores?.debt?.escrow===true?3:0;}
export function coreDebtSource(p,n){
 const row=p.subclassCores?.debt?.sources?.[n?.id];
 return coreDebt(p)>0&&row&&row.amount>0&&matches(row,n)?row:null;
}
export function corePrimaryDebtor(p,resolve,eligible){
 if(!coreDebt(p))return null;
 const row=Object.values(p.subclassCores?.debt?.sources??{}).sort((a,b)=>b.amount-a.amount||a.id.localeCompare(b.id))[0];
 const primary=row?resolve(row.id):null;
 return coreDebtSource(p,primary)&&eligible(primary)?primary:null;
}
// Compound Penalty accrues only against the actual source of an unpaid
// contribution, at six wall-second boundaries. A replacement life,
 // settlement of the ledger, or a dead debtor cancels the penalty.
export function corePenaltyBegin(p,n,mode,now,rate=.3){
 if(!coreDebtSource(p,n)||!['armor','burn','turn'].includes(mode))return false;
 const bag=debtState(p).penalties??={},prior=bag[n.id];
 const row=prior&&matches(prior,n)?prior:bag[n.id]={...resourceIdentity(n),stacks:0,next:now+6*rate};
 row[mode]=true;if(mode==='turn'&&!row.stacks)row.next=now;return true;
}
export function corePenaltyArmor(s,n){
 if(!(s.subclassPenaltyActive))return 0;
 let q=0;
 for(const p of Object.values(s.players??{})){
  if(p.hp<=0||p.offline||p.ghost||!coreDebtSource(p,n))continue;
  const row=p.subclassCores?.debt?.penalties?.[n.id];
  if(matches(row,n))q+=row.armor?row.stacks:row.turn&&!row.burn&&row.stacks>0?1:0;
 }
 return q;
}
export function stepCorePenalty(s,p,api){
 const rows=p.subclassCores?.debt?.penalties;
 if(!rows)return false;
 if(p.hp<=0||p.offline||p.ghost){delete p.subclassCores.debt.penalties;return false;}
 const rate=api.wallRate??.3;
 for(const [id,row] of Object.entries(rows)){
  const n=api.actor(id);
  if(!coreDebtSource(p,n)||!matches(row,n)||!api.eligible(n)){delete rows[id];continue;}
  if(row.turn||row.next>s.time)continue;
  row.next=s.time+6*rate;row.stacks=Math.min(100,row.stacks+1);
  if(row.burn)api.damage(n,api.roll(row.stacks,6),'fire');
 }
 return Object.keys(rows).length>0;
}
// A real-time turn begins on an actual committed attack/cast or physical
// movement, at most once per six wall seconds. Idle debtors do not tick A.
export function corePenaltyTurn(s,p,n,api){
 const row=p.subclassCores?.debt?.penalties?.[n?.id];
 if(!row?.turn||row.next>s.time||!coreDebtSource(p,n)||!matches(row,n)||!api.eligible(n)||p.hp<=0||p.offline||p.ghost)return false;
 row.next=s.time+6*(api.wallRate??.3);row.stacks=Math.min(100,row.stacks+1);
 if(row.burn)api.damage(n,api.roll(row.stacks,6),'fire');return true;
}
export function coreResonanceGuard(p,until){
 if(!owns(p,'bell')||!Number.isFinite(until))return false;
 bellState(p).guardUntil=until;return true;
}
export function coreGuardResonance(p,now){
 if(!owns(p,'bell')||!(p.subclassCores?.bell?.guardUntil>now))return 0;
 return coreCreditResonance(p,1).bursts;
}

// Kinetic distance is actual position delta, not an input vector or a
// requested destination. Turning >20 degrees or pausing >1 wall second drops
// momentum. A documented 60-foot (12 tile) cap avoids limitless bonuses.
export function coreRecordMovement(p,fromX,fromY,now,wallRate=.3){
 if(!owns(p,'courier')||!Number.isFinite(fromX+fromY+p.x+p.y+now))return 0;
 const c=courierState(p),x=p.x-fromX,y=p.y-fromY,len=Math.hypot(x,y);
 if(len<1e-6)return coreMomentum(p,now,wallRate);
 // A discontinuous teleport/displacement is never walking momentum.
 if(len>2.5){c.tiles=0;c.at=now;c.dx=0;c.dy=0;return 0;}
 const dx=x/len,dy=y/len,continuous=now+1e-9>=c.at&&now-c.at<=wallRate+1e-9&&dx*finite(c.dx)+dy*finite(c.dy)>=Math.cos(Math.PI/9);
 c.tiles=number((continuous?finite(c.tiles):0)+len,0,12);c.at=now;c.dx=dx;c.dy=dy;return c.tiles;
}
export function coreMomentum(p,now,wallRate=.3){
 const c=p.subclassCores?.courier;
 return owns(p,'courier')&&c&&now+1e-9>=c.at&&now-c.at<=wallRate+1e-9?number(c.tiles,0,12):0;
}
export function coreKineticBonuses(p,now,wallRate=.3){
 const feet=coreMomentum(p,now,wallRate)*5;
 return {feet,armor:Math.floor(feet/10),damageDice:Math.floor(feet/15),critical:feet>=30};
}

// One point for each 64 newly explored hexes. Reveal calls credit only new
// bits; standing still or revisiting a charted area cannot farm survey points.
export function coreCreditSurvey(p,tiles){
 if(!owns(p,'cartographer')||!Number.isSafeInteger(tiles)||tiles<=0)return 0;
 const v=surveyState(p),q=number(v.progress,0,63)+tiles;v.ink=number(number(v.ink,0,12)+Math.floor(q/64),0,12);v.progress=q%64;return v.ink;
}
export function coreSurvey(p){return owns(p,'cartographer')?number(p.subclassCores?.cartographer?.ink??3,0,12):0;}
export function coreSpendSurvey(p,amount=1){
 if(!Number.isInteger(amount)||amount<1||coreSurvey(p)<amount)return false;
 const v=surveyState(p);v.ink=coreSurvey(p)-amount;return true;
}

// Soul charges are derived from a genuine kill/corpse consumed by the
// authority. The caller verifies actual death and marks an already harvested
// corpse; no client-provided identifier can award charges directly.
export function coreSoulCharges(p,now=Infinity){
 if(!owns(p,'soul'))return 0;
 const v=p.subclassCores?.soul;
 return v?.infiniteUntil>now?Infinity:number(v?.charges,0,number(v?.capacity??2,2,4));
}
export function coreSoulCapacity(p){return owns(p,'soul')?number(p.subclassCores?.soul?.capacity??2,2,4):0;}
export function coreExpandSoul(p){if(!owns(p,'soul'))return false;soulState(p).capacity=4;return true;}
export function coreCreditSoul(p,amount=1){
 if(!owns(p,'soul')||!Number.isInteger(amount)||amount<1)return 0;
 const v=soulState(p);const prior=coreSoulCharges(p);v.charges=Math.min(coreSoulCapacity(p),prior+amount);return v.charges-prior;
}
export function coreSpendSoul(p,amount=1,now=Infinity){
 if(!Number.isInteger(amount)||amount<=0||coreSoulCharges(p,now)<amount)return false;
 if(coreSoulCharges(p,now)!==Infinity)soulState(p).charges-=amount;
 return true;
}
export function coreInfiniteSoul(p,until){
 if(!owns(p,'soul')||!Number.isFinite(until))return false;
 const v=soulState(p);v.infiniteUntil=Math.max(finite(v.infiniteUntil),until);return true;
}

// Links are identity-bound to actual authoritative actors or corpse objects.
// Expiration and per-owner bounds are checked at each use. The engine must
// validate eligible ally, foe, corpse or summon before calling link creation.
function resourceIdentity(actor){if(!actor||typeof actor.id!=='string')return null;return {id:actor.id,life:String(actor.life??actor.ownerLife??actor.corpse?.actorId??'')};}
function matches(ref,actor){const v=resourceIdentity(actor);return !!v&&v.id===ref?.id&&v.life===ref.life;}
function activeLinks(p,key,now){
 if(!owns(p,key))return [];
 const links=p.subclassCores?.[key]?.links;return Array.isArray(links)?links.filter(x=>x&&typeof x.id==='string'&&x.until>now):[];
}
function putLink(p,key,actor,until,max,kind,now){
 if(!owns(p,key)||!Number.isFinite(until)||until<=now)return false;
 const ref=resourceIdentity(actor);if(!ref)return false;
 const v=key==='conduit'?conduitState(p):key==='wick'?wickState(p):threadsState(p);
 v.links=activeLinks(p,key,now).filter(x=>x.id!==ref.id).slice(-(max-1));
 v.links.push({...ref,until,kind});return true;
}
export function coreLinkConduit(p,actor,until,now,kind='blood'){return putLink(p,'conduit',actor,until,8,kind,now);}
export function coreLinkWick(p,actor,until,now){return putLink(p,'wick',actor,until,4,'wick',now);}
export function coreLinkThread(p,actor,until,now,kind='ally'){return putLink(p,'threads',actor,until,3,kind,now);}
export function coreUnlinkThread(p,actor,kind='ally'){const rows=p?.subclassCores?.threads?.links;if(!Array.isArray(rows))return false;const next=rows.filter(r=>!(r.kind===kind&&r.id===actor?.id));p.subclassCores.threads.links=next;return next.length!==rows.length;}
export function coreLinks(p,key,now,resolve){
 return activeLinks(p,key,now).flatMap(ref=>{const actor=resolve(ref.id);return matches(ref,actor)?[actor]:[];});
}
export function coreHasLink(p,key,actor,now){return activeLinks(p,key,now).some(ref=>matches(ref,actor));}
// Determine a conserved damage allocation; the engine applies it with the
// ordinary HP/death/corpse hooks. No linked actor is killed while enough
// aggregate HP remains to take the blow with everyone at one HP. Remaining
// damage then falls to the struck actor. Only an owned, living Thrall can
// enable Sanguine Conduit, not an arbitrary unrelated ally.
export function coreConduitDamage(p,target,force,others,now){
 if(!owns(p,'conduit')||!(force>0)||!coreHasLink(p,'conduit',target,now)&&target!==p)return null;
 const unique=new Map([[target.id,target]]);
 for(const a of [p,...others])if(a?.hp>0&&!a.dead&&!a.ghost&&(a===p||coreHasLink(p,'conduit',a,now)))unique.set(a.id,a);
 const all=[...unique.values()],thralls=all.filter(a=>a!==target&&a.golemId==='class-thrall'&&a.ownerId===p.id);
 if(all.length<2||!all.some(a=>a.golemId==='class-thrall'&&a.ownerId===p.id))return null;
 const redirect=activeLinks(p,'conduit',now).some(ref=>matches(ref,target)&&ref.kind==='redirect');
 if(redirect&&thralls.length){
  let remaining=force;const shares=[];
  for(const actor of thralls){const amount=Math.min(remaining,actor.hp);remaining-=amount;shares.push({actor,amount});}
  shares.push({actor:target,amount:remaining});return shares;
 }
 const buffer=all.reduce((n,a)=>n+Math.max(0,a.hp-1),0);
 const q=Math.min(force,buffer),shares=all.map(a=>({actor:a,amount:buffer>0?q*Math.max(0,a.hp-1)/buffer:0}));
 shares.find(x=>x.actor===target).amount+=force-q;
 return shares;
}

// Coin flips cost a real, finite token and use an authority roll; the
// outcome is saved for the player to inspect. No timestamp or client value
// can choose Heads or Tails, and one composite consumes a single token.
export function coreCoinTokens(p){return owns(p,'coin')?number(p.subclassCores?.coin?.tokens??1,0,1):0;}
export function coreCoinRecharge(p){if(!owns(p,'coin'))return false;coinState(p).tokens=1;return true;}
export function coreCoinFlip(p,roll){
 if(!coreCoinTokens(p)||typeof roll!=='function')return null;
 const q=coinState(p);q.tokens--;q.face=roll(1,2)===1?'tails':'heads';return q.face;
}
export function coreCoinMiss(p){if(!owns(p,'coin'))return 0;const q=coinState(p);q.misses=number(q.misses+1,0,8);return q.misses;}
export function coreCoinHit(p){if(owns(p,'coin'))coinState(p).misses=0;}
export function coreCoinMisses(p){return owns(p,'coin')?number(p.subclassCores?.coin?.misses,0,8):0;}

// Compound Interest is an actual target-bound recurring debt. A six-second
// round accrues one stack, up to six, and the owner may cash accrued stacks
// for healing. Each debt expires, and a replacement body never inherits it.
export function coreInterestRecord(p,target,now){
 if(!owns(p,'cantor'))return null;const row=p.subclassCores?.cantor?.debts?.[target?.id];
 return row?.until>now&&matches(row,target)?row:null;
}
export function coreInterestBegin(p,target,mode,now,rate=.3){
 if(!owns(p,'cantor')||!['save','damage','clock'].includes(mode))return false;
 let r=coreInterestRecord(p,target,now);
 if(mode==='clock'&&!r)return false;
 if(!r){
  const identity=resourceIdentity(target);if(!identity)return false;
  const debts=cantorState(p).debts??={};
  for(const [k,x]of Object.entries(debts))if(x.until<=now)delete debts[k];
  if(Object.keys(debts).length>=6)return false;
  r=debts[target.id]={...identity,stacks:0,next:now+6*rate,until:now+36*rate,save:false,damage:false};
 }
 if(mode==='clock')r.next=(Math.floor(now/(6*rate))+1)*6*rate;
 else r[mode]=true;
 return true;
}
export function coreInterestCash(p,target,now){
 const row=coreInterestRecord(p,target,now);
 if(!row)return 0;const stacks=number(row.stacks,0,6);delete cantorState(p).debts[target.id];return stacks;
}
export function coreInterestSave(s,target){
 if(!(s.subclassInterestUntil>s.time))return 0;
 let penalty=0;
 for(const p of Object.values(s.players??{})){const row=coreInterestRecord(p,target,s.time);if(row?.save&&p.hp>0&&!p.ghost&&!p.offline)penalty+=row.stacks;}
 return penalty?-Math.min(12,penalty):0;
}
export function stepCoreInterest(s,p,api){
 if(!owns(p,'cantor')||p.hp<=0||p.offline||p.ghost)return;
 const bag=p.subclassCores?.cantor?.debts;if(!bag)return;
 const rate=api.wallRate??.3;
 for(const [id,row]of Object.entries(bag)){
  const target=api.actor(id);
  if(row.until<=s.time||!matches(row,target)||!api.eligible(target)){delete bag[id];continue;}
  if(row.next>s.time)continue;
  row.next=s.time+6*rate;row.stacks=Math.min(6,row.stacks+1);
  if(row.damage)api.damage(target,api.roll(row.stacks,6),'psychic');
 }
}
export function coreSnapshot(p,now,rate=.3){
 const result={};
 if(owns(p,'bell'))result.resonance={value:coreResonance(p),max:5};
 if(owns(p,'debt'))result.debt={value:coreDebt(p),max:100,active:coreLedgerActive(p,now),conditions:coreConditionCount(p)};
 if(owns(p,'courier'))result.momentum={value:coreMomentum(p,now,rate)*5,max:60};
 if(owns(p,'cartographer'))result.survey={value:coreSurvey(p),max:12};
 if(owns(p,'soul'))result.soul={value:coreSoulCharges(p,now)===Infinity?coreSoulCapacity(p):coreSoulCharges(p,now),max:coreSoulCapacity(p),active:coreSoulCharges(p,now)===Infinity};
 if(owns(p,'conduit'))result.conduit={value:activeLinks(p,'conduit',now).length,max:8};
 if(owns(p,'wick'))result.wick={value:activeLinks(p,'wick',now).length,max:4};
 if(owns(p,'threads'))result.threads={value:activeLinks(p,'threads',now).length,max:3};
 if(owns(p,'cantor'))result.cantor={value:Object.values(p.subclassCores?.cantor?.debts??{}).filter(r=>r.until>now).reduce((q,r)=>q+r.stacks,0),max:36};
 if(owns(p,'coin'))result.coin={value:coreCoinTokens(p),max:1,face:p.subclassCores?.coin?.face??null,misses:coreCoinMisses(p)};
 return result;
}

// Cast-level resource validation precedes mana, cooldown, and world mutation.
// World operations themselves still run the ordinary terrain/ownership checks.
function surveyCost(plan){
 if(plan.ability.classId!==CLASS_CORES.cartographer)return 0;
 if(!plan.ops.some(o=>o.op==='world'&&['terrainPit','terrainRaise','terrainRubble','terrainClear','slopeSmooth','waterDrain','waterFill','foldSpace','eraseLine','terrainChasm','redrawReality','marginNote'].includes(o.action)))return 0;
 return plan.ability.id.endsWith('-10')?3:1;
}
export function subclassCoreCheck(p,plan,first,now=Infinity){
 const cost=surveyCost(plan);
 if(plan.ops.every(o=>o.op==='coreRecoveryPoint')&&recoveryPoint(p,plan.ability.classId)===1)return 'Your combat class recovery point is already full.';
 const soulCost=plan.ops.filter(o=>o.op==='coreSoulDamage'||o.op==='coreSoulHeal').length;
 if(plan.ops.some(o=>o.op==='coreInterest'&&['save','damage'].includes(o.mode))&&!coreInterestRecord(p,first,now)&&Object.values(p.subclassCores?.cantor?.debts??{}).filter(r=>r.until>now).length>=6)return 'Your ledger is full. Settle an existing debt first.';
 if(plan.ops.some(o=>o.op==='coreInterest'&&o.mode==='clock')&&!plan.ops.some(o=>o.op==='coreInterest'&&['save','damage'].includes(o.mode))&&!coreInterestRecord(p,first,now))return 'Place Compound Interest on a debtor before scheduling its payment.';
 if(plan.ops.some(o=>o.op==='coreInterestCash')&&!(coreInterestRecord(p,first,now)?.stacks>0))return 'The debtor has no accrued Interest stacks.';
 if(plan.ops.some(o=>o.op==='coreDoubleDown'||o.op==='coreCoinFlip')&&!coreCoinTokens(p))return 'No flip token. Recharge one with Loaded Rim.';
 if(soulCost>coreSoulCharges(p,now))return 'Not enough Soul Charges. Defeat a hostile or harvest a soul first.';
 if(cost>coreSurvey(p))return 'Not enough Survey ink. Explore new land to replenish it.';
 if(plan.ops.some(o=>o.op==='coreForeclose')){
  if(!first)return 'Face a visible debtor before foreclosing.';
  if(coreDebt(p)<=0)return 'The Ledger has no outstanding debt.';
 }
 if(plan.ops.some(o=>o.op==='coreOverload')&&coreResonance(p)<=0)return 'Build Resonance by landing strikes before overloading.';
 if(plan.ops.some(o=>o.op==='coreAuditHeal')&&coreDebt(p)<=0)return 'The Ledger has no payout to redistribute.';
 if(plan.ops.some(o=>['corePenalty','coreDebtPointArmed'].includes(o.op))&&!coreDebtSource(p,first))return 'Compound Penalty requires a debtor whose attack is stored in your ledger.';
 if(plan.ops.some(o=>['coreDebtShield','coreEscrow'].includes(o.op))&&coreDebt(p)<=0)return 'The Ledger has no stored debt to ward with.';
 return null;
}
export function subclassCorePay(p,plan){
 const cost=surveyCost(plan);return !cost||coreSpendSurvey(p,cost);
}
// one memory object per cast, so two purchased elements that both use the
// ledger or the same resonance stack cannot spend/damage twice.
export function applySubclassCore(ctx,o){
 const {s,p,n,first,api}=ctx,mem=ctx.memory??={},duration=o.duration??6,rate=api.wallRate??.3;
 const roll=(n,sides)=>n>0?api.roll(n,sides):0;
 switch(o.op){
  case 'coreInterest':{
   if(o.mode==='clock'&&!coreInterestRecord(p,n,s.time)){mem.interestClock=true;return true;}
   if(coreInterestBegin(p,n,o.mode,s.time,rate)){
    if(mem.interestClock)coreInterestBegin(p,n,'clock',s.time,rate);
    s.subclassInterestUntil=Math.max(s.subclassInterestUntil??0,s.time+36*rate);
   }
   return true;
  }
  case 'coreInterestCash':{
   const count=coreInterestCash(p,first,s.time);if(count)api.heal(n,roll(count,6));return true;
  }
  case 'coreCoinRecharge':coreCoinRecharge(p);return true;
  case 'coreCoinFlip':
  case 'coreDoubleDown':{
   mem.coinFace??=coreCoinFlip(p,api.roll);
   if(mem.coinFace==='tails'&&o.mode==='mitigate')api.buff(n,'damageTaken',-.5,duration);
   if(mem.coinFace==='heads'&&o.mode==='damage')api.buff(n,'damage',1,duration);
   if(mem.coinFace==='heads'&&o.mode==='healing')api.buff(n,'healPower',1,duration);
   return true;
  }
  case 'corePity':{
   const misses=coreCoinMisses(p);
   if(o.mode==='armor')api.buff(n,'armor',misses,duration);
   if(o.mode==='speed')api.buff(n,'moveFlat',misses*5/5/1.8,duration);
   if(o.mode==='damage'&&misses)api.damage(n,roll(misses,6),'bludgeon');
   if(o.mode==='heal'&&misses>=2)api.heal(n,roll(1,4));
   return true;
  }
  case 'coreSoulCapacity':coreExpandSoul(p);return true;
  case 'coreSoulDamage':if(coreSpendSoul(p,1,s.time))api.damage(n,roll(1,8),'force');return true;
  case 'coreSoulHeal':if(coreSpendSoul(p,1,s.time))api.heal(n,roll(2,6));return true;
  case 'coreSoulRecharge':coreCreditSoul(p,1);return true;
  case 'coreSoulInfinite':coreInfiniteSoul(p,s.time+60*rate);return true;
  case 'coreConduitLink':{
   for(const t of api.thralls())coreLinkConduit(p,t,s.time+duration*rate,s.time);
   coreLinkConduit(p,n,s.time+duration*rate,s.time,o.mode==='redirect'?'redirect':'blood');return true;
  }
  case 'coreThrallOvercharge':{
   const t=api.thralls()[0];if(t)t.subclassThrallOvercharge={until:s.time+duration*rate,dice:[1,6]};return true;
  }
  case 'coreThrallDrain':{
   const t=api.thralls()[0];if(t){const q=roll(2,6),paid=Math.min(t.hp,q);api.drainThrall(t,paid);api.heal(n,paid);}return true;
  }
  case 'coreWickLink':if(coreLinkWick(p,n,s.time+duration*rate,s.time))s.subclassWicksUntil=Math.max(s.subclassWicksUntil??0,s.time+duration*rate);return true;
  case 'coreThreadLink':coreLinkThread(p,n,s.time+duration*rate,s.time,o.kind??'ally');return true;
  case 'coreLedger':coreOpenLedger(p,s.time+duration*rate);return true;
  case 'coreDebtShield':api.shield(n,coreDebt(p),duration);return true;
  case 'corePadArm':armSlotRefund(p,s.time,rate);return true;
  case 'coreRecoveryPoint':creditRecoveryPoint(p,ctx.plan.ability.classId);return true;
  case 'coreDebtPointArmed':if(coreDebtSource(p,n))debtState(p).payoutPointArmed=true;return true;
  case 'coreDebtTransfer':if(!mem.debtTransfer){mem.debtTransfer=true;api.debtTransfer();}return true;
  case 'coreAuditTeleport':if(!mem.auditMoved){mem.auditMoved=true;api.auditTeleport();}return true;
  case 'coreAuditHeal':{
   if(!mem.auditPaid){mem.auditPaid=true;const reward=debtState(p).payoutPointArmed;const paid=coreForeclose(p);if(api.auditHeal(paid.total)>0&&reward)creditRecoveryPoint(p,CLASS_CORES.debt);}
   return true;
  }
  case 'coreEscrow':if(coreDebt(p)>0)debtState(p).escrow=true;return true;
  case 'corePenalty':if(corePenaltyBegin(p,n,o.mode,s.time,rate))s.subclassPenaltyActive=true;return true;
  case 'coreResonanceGuard':coreResonanceGuard(p,s.time+duration*rate);return true;
  case 'coreForeclose':{
   if(!mem.foreclose){
    const reward=debtState(p).payoutPointArmed;const paid=coreForeclose(p),dealt=api.damage(first,paid.total,'force');
    if(dealt>0&&reward)creditRecoveryPoint(p,CLASS_CORES.debt);
    mem.foreclose={...paid,dealt,interestDealt:paid.total>0?dealt*paid.interest/paid.total:0};
   }
   if(o.mode==='heal')api.heal(n,mem.foreclose.interestDealt*.5);
   if(o.mode==='prone'&&mem.foreclose.dealt>0&&first.hp>0)api.prone(first);
   return true;
  }
  case 'coreResonance':{
   const b=coreCreditResonance(p,o.amount??1);
   if(b.bursts)api.resonanceBurst(p,b.bursts);return true;
  }
  case 'coreOverload':{
   mem.spentResonance??=coreSpendResonance(p);
   if(o.mode==='heal')api.heal(n,roll(mem.spentResonance,6));
   else api.damage(n,roll(mem.spentResonance,8),'thunder');
   return true;
  }
  case 'coreKinetic':{
   const b=coreKineticBonuses(p,s.time,rate);
   if(o.mode==='armor')api.buff(n,'armor',b.armor,duration);
   else if(o.mode==='damage'&&b.damageDice)api.damage(first,roll(b.damageDice,6),'bludgeon');
   else if(o.mode==='crit'&&b.critical)api.buff(n,'crit',1,duration);
   return true;
  }
  default:return false;
 }
}
