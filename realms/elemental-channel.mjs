import {spellMediaOutcome,spellMediaLimits} from './spell-media.mjs';
import {subclassCastPlan,canonicalSubclassLetters} from './subclass-runtime.mjs';
import {resolveElementalOutcome,ELEMENTAL_LETTERS,ELEMENTAL_FOCUSES,SINGLE_THRESHOLDS,COMPOSITE_THRESHOLDS} from './elemental-catalog.mjs';

// Latched light stays at its last funded tier. Only Block starts its fade.
const GLOW_FADE_SECONDS=.75;
const canHoldGlow=p=>p?.hp>0&&!p.dead&&!p.offline&&!p.ghost&&!p.soulForm&&!p.rescue;
export function elementalRetainedGlow(s,p,wallRate=.3){
 const g=p?.elementalGlow;
 if(!g||!canHoldGlow(p)||!Number.isInteger(g.tier)||g.tier<1||g.tier>5)return null;
 const fading=Number.isFinite(g.fadeAt);
 if(fading&&s.time>=g.fadeAt+GLOW_FADE_SECONDS*wallRate)return null;
 return fading?{tier:g.tier,fadeAt:g.fadeAt}:{tier:g.tier};
}
export function elementalGlowStrength(s,g,wallRate=.3){
 return g?(Number.isFinite(g.fadeAt)?clamp(1-(s.time-g.fadeAt)/(GLOW_FADE_SECONDS*wallRate),0,1):1):0;
}
export function extinguishElementalGlow(s,p,api){
 if(!canHoldGlow(p))return false;
 const g=elementalRetainedGlow(s,p,api?.wallRate),c=p.elementalChannel;
 const charging=c&&!c.elements.length?resolveElementalOutcome([],c.fundedSeconds,{focus:c.focus})?.tier??0:0;
 const tier=Math.max(charging,g?.tier??0);
 if(!tier)return false;
 if(charging||!Number.isFinite(g?.fadeAt)){
  p.elementalGlow={tier,fadeAt:s.time};
  api?.glowChanged?.(s,p);
 }
 return true;
}
export const ELEMENTAL_BALANCE=Object.freeze({
 activation:3,manaPerSecond:4,wandCooldown:ELEMENTAL_FOCUSES.wand.cooldown,maxWritten:32,
 focus:Object.freeze({
  hands:Object.freeze({label:'Bare hands',capacity:ELEMENTAL_FOCUSES.bare.capacity,cap:null,rate:1,power:1}),
  wand:Object.freeze({label:'Wand',capacity:ELEMENTAL_FOCUSES.wand.capacity,cap:ELEMENTAL_FOCUSES.wand.maxSeconds,rate:1,power:1.05}),
  staff:Object.freeze({label:'Staff',capacity:ELEMENTAL_FOCUSES.staff.capacity,cap:ELEMENTAL_FOCUSES.staff.maxSeconds,rate:1.02,power:1.24}),
  grimoire:Object.freeze({label:'Grimoire',capacity:ELEMENTAL_FOCUSES.grimoire.capacity,cap:ELEMENTAL_FOCUSES.grimoire.maxSeconds,rate:1,power:1.12})
 })
});
const kinds={wand:'wand',spellstaff:'staff',book:'grimoire'};
const heldSlots=['weapon','auxWeapon'];
const allowed=new Set(['start','bonusStart','aim','release','interrupt','defend','add','swap','saveSpell','removeSpell','selectSpell','toggle','focus','bindLegacyBook']);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o??{},k)?o[k]:null;
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
const bad=message=>({ok:false,message});
const ok=(message='',extra={})=>({ok:true,message,...extra});
const handUse=(p,api)=>api?.hands?.(p)??{main:p.weapon,off:p.auxWeapon};
const activeGear=(p,slot)=>owns(p.gearItems,p.gearEquipped?.[slot]);
const exactBook=(p,id)=>owns(p.gearItems,id)?.kind==='book'?owns(p.gearItems,id):null;
const spellName=x=>typeof x==='string'?x.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,48):'';
const validLetters=e=>Array.isArray(e)&&e.length<=3&&e.every(x=>ELEMENTAL_LETTERS.includes(x));
export function cleanWrittenGrimoire(raw){
 const spells=[],seen=new Set();
 for(const r of (Array.isArray(raw?.spells)?raw.spells:[]).slice(0,ELEMENTAL_BALANCE.maxWritten)){
  if(typeof r?.id!=='string'||!/^s[1-9][0-9]{0,8}$/.test(r.id)||seen.has(r.id)||
   !validLetters(r.elements)||!Number.isInteger(r.duration)||r.duration<0||r.duration>99||!spellName(r.name))continue;
  seen.add(r.id);spells.push({id:r.id,name:spellName(r.name),elements:[...r.elements],duration:r.duration});
 }
 return {spells,selectedId:seen.has(raw?.selectedId)?raw.selectedId:spells[0]?.id??null};
}
function bookData(item){
 return cleanWrittenGrimoire(item?.elementalBook);
}
export function elementalKnown(p){
 // The four starting cantrips are intrinsic; knowledge is independent of
 // bought combat spells and can later be constrained per character.
 return Array.isArray(p?.elementalKnown)?ELEMENTAL_LETTERS.filter(x=>p.elementalKnown.includes(x)):[...ELEMENTAL_LETTERS];
}
function focusRow(p,api,slot){
 const kind=p?.[slot],name=owns(kinds,kind);if(!name)return null;
 const gear=activeGear(p,slot);
 if(gear?.kind===kind&&gear.durability<=0)return null;
 if(gear?.kind!==kind&&!(p.pack?.[kind]>0))return null;
 const stats=ELEMENTAL_BALANCE.focus[name];
 const dual=name==='wand'&&p.weapon==='wand'&&p.auxWeapon==='wand';
 return {...stats,id:gear?.id??null,kind:name,from:kind,slot,label:stats.label,capacity:dual?1:stats.capacity,dual};
}
function getFocus(p,api,slot=null,bonus=false){
 if(!p)return null;
 if(bonus||p.elementalChannel?.bonusCast){
  const focus=api?.bonusFocus?.(p);return focus?{...ELEMENTAL_BALANCE.focus.hands,kind:'bonusHand',id:focus.id,slot:null,label:'Bonus casting hand',capacity:1}:null;
 }
 const focus=focusRow(p,api,slot??p.elementalFocus)??focusRow(p,api,'weapon')??focusRow(p,api,'auxWeapon');
 if(focus)return focus;
 if(p.subclassReady){
  const plan=subclassCastPlan(p,p.subclassReady.id,p.subclassReady.letters,'spell'),attack=plan?.ops.find(o=>['attack','followupStrike','ankleStab','shadowStrike','shatterStrike','oilBlade','razorEdge','coinExtraAttack','lastWordStrike','wickStrike','draftStrike','umbraBackstab','skylineStrike'].includes(o.op))??(plan?.ops.some(o=>o.op==='femurBallista')?{line:'ranged',weapons:['crossbow','bow']}:plan?.ops.some(o=>o.action==='gutterRun'&&o.mode==='strike'||o.action==='contourPlunge')?{line:'melee'}:null),throwOp=plan?.ops.find(o=>o.op==='throwItem'||o.op==='propSwing'||o.op==='ribbonTie'||o.op==='brassRib'||o.op==='jawLatch'||o.op==='windingKey'||o.op==='ledgerIntercept'||o.op==='basketStance');
  const armed=throwOp?api?.classThrownFocus?.(p,throwOp.op==='propSwing'||throwOp.op==='ribbonTie'||throwOp.op==='brassRib'||throwOp.op==='jawLatch'||throwOp.op==='windingKey'?{...throwOp,source:'raw'}:throwOp):attack&&api?.classWeaponFocus?.(p,attack.line,attack);
  if(armed)return {...ELEMENTAL_BALANCE.focus.hands,kind:'classWeapon',id:armed.id,slot:'weapon',label:armed.label,capacity:4};
 }
 const hands=handUse(p,api);
 if(!hands.main&&!hands.off)return {...ELEMENTAL_BALANCE.focus.hands,kind:'hands',id:null,slot:null};
 return null;
}
function rates(s,p,f,api){
 const scale=clamp(finite(api?.manaScale?.(s,p),1),.15,5);
 return {activationMana:ELEMENTAL_BALANCE.activation*scale,manaPerSecond:ELEMENTAL_BALANCE.manaPerSecond*scale*(f?.rate??1)};
}
export function guardElementalChannel(p){
 const c=p?.elementalChannel;if(!c)return false;
 if(!c.subclassId&&!c.media)c.defensive=true;return true;
}
export function elementalGuardOutcome(o){
 const major=o?.tier>=4;
 return {...o,kind:'ward',name:major?'Greater elemental ward':'Directional elemental ward',allDirections:major};
}
function spellFor(p,f){
 const b=f?.kind==='grimoire'&&exactBook(p,f.id),data=b&&bookData(b);
 const row=data&&data.spells.find(r=>r.id===data.selectedId);
 return row?{...row,elements:[...row.elements]}:null;
}
function expiry(s,f,p,api){
 if(f?.kind!=='wand')return 0;
 const item=activeGear(p,f.slot);
 return Math.max(0,finite(item?.elementalReadyAt)-finite(s.time))/(api?.wallRate??.3);
}
export function elementalView(s,p,api){
 if(!p)return null;
 const f=getFocus(p,api);
 const b=Object.values(p.gearItems??{}).filter(x=>x?.kind==='book').slice(0,100).map(x=>({id:x.id,name:x.name??'Grimoire',...bookData(x)}));
 const focusOptions=heldSlots.map(x=>focusRow(p,api,x)).filter(Boolean).map(x=>({slot:x.slot,label:x.label,enabled:true}));
 const c=p.elementalChannel;
 return {mode:p.elementalMode===true,focus:f?.kind??null,focusSlot:f?.slot,focusOptions,focusLabel:f?.label??'No casting focus',
  capacity:p.subclassReady?4:f?.capacity??0,cap:p.subclassReady?null:f?.cap??null,bookId:f?.kind==='grimoire'?f.id:null,books:b,known:elementalKnown(p),mana:finite(p.mana),
  ...rates(s,p,f,api),grimoireManaPerSecond:rates(s,p,ELEMENTAL_BALANCE.focus.grimoire,api).manaPerSecond,cooldown:expiry(s,f,p,api),
  bonusReady:!!api?.bonusReady?.(s,p),elementSwapReady:!!api?.elementSwapReady?.(s,p),elementSwapMode:api?.elementSwapState?.(s,p)?.mode??null,subclassReady:p.subclassReady??null,channel:c?{proceduralId:c.proceduralId,focus:c.focus,bonusCast:!!c.bonusCast,subclassId:c.subclassId,subclassLetters:c.subclassLetters,elements:c.elements,fundedSeconds:c.fundedSeconds,defensive:!!c.defensive,id:c.spellId,name:c.name,duration:c.limit,targetSeconds:c.limit,
   walkPace:elementalChannelWalkPace(p,api)}:null,
  queued:p.elementalQueue?{name:p.elementalQueue.name,id:p.elementalQueue.id}:null,last:p.elementalLast??null};
}
function point(p,api,s,a){
 const vector=api?.direction?.(p,s)??{x:finite(p.aimX,finite(p.face,1)),y:finite(p.aimY)};
 const len=Math.hypot(vector.x,vector.y)||1,dir={x:vector.x/len,y:vector.y/len};
 const origin={x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,fortWall:p.fortWall??null,fortHeight:p.fortHeight??null,excavationZ:p.excavationZ??null,bridgeUnder:p.bridgeUnder??null};
 const maxAim=26,hasAim=Number.isFinite(a?.x)&&Number.isFinite(a?.y),dx=hasAim?a.x-p.x:dir.x*8,dy=hasAim?a.y-p.y:dir.y*8;
 const dist=Math.hypot(dx,dy),f=dist>maxAim?maxAim/dist:1;
 return {origin,dir,aim:{x:p.x+dx*f,y:p.y+dy*f},aimKind:hasAim?'point':'bearing'};
}
// Moving the mouse is not another cast or a channel interruption. Only a
// current channel can be steered; the server owns the origin and the range.
function retarget(p,c,raw,api,s){
 if(!c||!raw||typeof raw!=='object'||p.hp<=0||p.dead||p.offline)return false;
 const pt=point(p,api,s,null);
 let dx,dy;
 if(Number.isFinite(raw.x)&&Number.isFinite(raw.y)){dx=raw.x-p.x;dy=raw.y-p.y;}
 else if(Array.isArray(raw.dir)&&raw.dir.length===2&&raw.dir.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)){[dx,dy]=raw.dir;}
 else return false;
 const distance=Math.hypot(dx,dy);if(!Number.isFinite(distance)||distance<.025)return false;
 const dir={x:dx/distance,y:dy/distance};
 const hasPoint=Number.isFinite(raw.x)&&Number.isFinite(raw.y),r=hasPoint?Math.min(26,distance):8;
 Object.assign(c,{origin:pt.origin,dir,aimKind:hasPoint?'point':'bearing',aim:{x:p.x+dir.x*r,y:p.y+dir.y*r}});
 if(!c.bonusCast){p.aimX=dir.x;p.aimY=dir.y;p.mouseFacing=true;if(Math.abs(dir.x)>.02)p.face=Math.sign(dir.x);}
 return true;
}
function lockedFocus(p,c,api){
 if(c.media)return !!api?.mediaEntry?.(p,c);
 const f=c.focus==='classWeapon'?getFocus(p,api):c.slot?focusRow(p,api,c.slot):getFocus(p,api);
 if(!f||c.focus!==f.kind||c.focusId!==f.id||c.slot!==f.slot||
  c.focus==='wand'&&!c.subclassId&&c.elements.length>f.capacity)return false;
 return true;
}
// All elemental focuses can walk. Each accepted element takes one third
// of the ordinary walking pace; a three-element cast plants both feet.
// Null still means this is not a valid elemental walking channel.
export function elementalChannelWalkPace(p,api){
 const c=p?.elementalChannel;
 if(!c||!lockedFocus(p,c,api))return null;
 if(c.media)return 0;
 return Math.max(c.mobileClassChannel&&c.elements.includes('A')?1/3:0,(3-c.elements.length)/3);
}
function mobileCastPoint(p,c){
 const {origin,dir,aim}=c;
 // A locked target or bearing is retained; the spell itself originates at
 // the caster's current position and spatial layer.
 if(!Number.isFinite(p?.x+p?.y))return {origin,dir,aim};
 if(p.x===origin.x&&p.y===origin.y&&(p.inside??null)===origin.inside&&
    (p.houseHeight??0)===origin.houseHeight&&(p.excavationZ??null)===origin.excavationZ&&
    (p.fortWall??null)===origin.fortWall&&(p.fortHeight??null)===origin.fortHeight&&(p.bridgeUnder??null)===origin.bridgeUnder)
  return {origin,dir,aim};
 const now={x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,fortWall:p.fortWall??null,
  fortHeight:p.fortHeight??null,excavationZ:p.excavationZ??null,bridgeUnder:p.bridgeUnder??null};
 if(c.aimKind!=='point')return {origin:now,dir,aim:{x:aim.x+p.x-origin.x,y:aim.y+p.y-origin.y}};
 const dx=aim.x-p.x,dy=aim.y-p.y,d=Math.hypot(dx,dy),m=d>26?26/d:1;
 return {origin:now,dir:d>1e-6?{x:dx/d,y:dy/d}:dir,aim:{x:p.x+dx*m,y:p.y+dy*m}};
}
function usable(s,p,api,bonus=false){
 return p?.hp>0&&!p.dead&&!p.offline&&!p.ghost&&!p.rest&&!p.rescue&&!p.runEnded&&
  !p.marketStallOpen&&!p.bodyCarry&&!p.carryIce&&!p.carryingPlayerRole&&!p.guardHeld&&
  ((p.stunnedUntil??0)<=s.time||api?.recoveryAllowed?.(s,p)===true)&&(p.frozenUntil??0)<=s.time&&api?.startAllowed?.(s,p,bonus)!==false;
}
function issue(s,p,a,api,forced=null,bonus=false){
 if(!usable(s,p,api,bonus))return bad('Finish what you are doing before casting.');
 let f=getFocus(p,api,null,bonus);
 if(!f)return bad('Free both hands or equip a wand, staff, or grimoire.');
 if((f.kind==='grimoire'||f.kind==='wand')&&!f.id){
  const item=api?.bindLegacy?.(s,p,f.from,f.slot);
  if(!item?.ok)return item??bad('Bind this item before casting.');
  f=getFocus(p,api);
 }
 if(expiry(s,f,p,api)>0)return bad('That wand is still cooling down.');
 const classCast=p.subclassReady?subclassCastPlan(p,p.subclassReady.id,p.subclassReady.letters,'spell'):null;
 if(p.subclassReady&&!classCast)return bad('The readied subclass spell is not available.');
 if(bonus&&!api?.bonusAllowed?.(s,p,classCast))return bad('Choose a ready safe spell and recover the bonus-action slot first.');
 if(classCast&&(p.cooldowns?.['subclass:'+classCast.ability.id]??0)>s.time)return bad('That subclass spell is recovering.');
 const known=elementalKnown(p),trial=api?.trialElement?.(s,p),picked=!classCast&&f.kind==='grimoire'?spellFor(p,f):null;
 if(trial&&!known.includes(trial))known.push(trial);
 if(f.kind==='grimoire'&&!picked&&!classCast)return bad('Open this grimoire from Inventory and write a spell first.');
 if(picked&&!picked.elements.every(x=>known.includes(x)))return bad('You no longer know all of the written cantrips.');
 for(const letter of new Set(picked?.elements??[])){
  const missing=api?.missingSource?.(s,p,letter);if(missing)return bad(missing);
 }
 if(forced&&(forced.book!==f.id||forced.id!==picked?.id))return bad('The queued grimoire spell is no longer selected.');
 const {activationMana,manaPerSecond}=rates(s,p,f,api);
 if(!(p.mana>=activationMana))return bad('Not enough mana to start channeling.');
 if(bonus&&!api?.consumeBonus?.(s,p,classCast))return bad('Bonus-action slot unavailable.');
 p.mana-=activationMana;
 const c=p.elementalChannel={id:(p.elementalSerial=1+(p.elementalSerial??0)),focus:f.kind,focusId:f.id,slot:f.slot,bonusCast:bonus,
  limit:classCast?null:picked?.duration??f.cap,capacity:classCast?4:f.capacity,elements:picked?.elements??[],activationMana,manaPerSecond,
  manaSpent:activationMana,fundedSeconds:0,focusPower:f.power,ownerRole:p.role,sourceId:p.id,
  ...(classCast?.ops.some(o=>o.op==='channelMove')?{mobileClassChannel:true}:{}),...(api?.silentStart?.(s,p,classCast)?{silentChannel:true}:{}),...(api?.subtleStart?.(s,p)?{subtle:true}:{}),
  ownerLife:api?.ownerLife?.(p),...point(p,api,s,a),...(classCast?{subclassId:classCast.ability.id,subclassLetters:classCast.ability.letters,name:classCast.ability.name}:{}),...(picked?{spellId:picked.id,name:picked.name}:{})};
 retarget(p,c,a.castAim,api,s);
 refreshSources(s,p,c,api);
 if(!bonus)api?.stop?.(s,p);
 delete p.elementalLast;
 if(c.limit===0)return finishElementalChannel(s,p,'automatic',api);
 return ok();
}
// Learned mastery channels use the same focus, mana, material and aim
// pipeline as normal spells. The ID is resolved again by authority on release.
export function proceduralChannelStatus(s,p,n,api){
 const m=n?.magic;if(!m)return 'This elemental mastery is not learned.';
 const f=getFocus(p,api);
 if(!f||!['hands','wand','staff','grimoire'].includes(f.kind))return 'Free both hands or hold an elemental casting focus.';
 if(f.capacity<m.elements.length)return 'This spell needs a casting focus with '+m.elements.length+' element slots.';
 if(f.cap!=null&&f.cap<m.seconds||f.kind==='wand'&&m.elements.length===1&&m.tier>1)return 'Use a focus that can fund this '+m.seconds+' second channel.';
 if(expiry(s,f,p,api)>0)return 'That wand is still cooling down.';
 if(!m.elements.every(e=>elementalKnown(p).includes(e)))return 'Learn every required element first.';
 for(const e of new Set(m.elements)){const error=api?.missingSource?.(s,p,e);if(error)return error;}
 const rate=rates(s,p,f,api);
 if(p.mana+1e-6<rate.activationMana+rate.manaPerSecond*m.seconds)return 'Not enough mana to fund the full '+m.seconds+' second channel.';
 return null;
}
export function startProceduralChannel(s,p,n,api,a={}){
 if(p.elementalChannel||!usable(s,p,api))return bad('Finish what you are doing before casting.');
 const invalid=proceduralChannelStatus(s,p,n,api);if(invalid)return bad(invalid);
 let f=getFocus(p,api);
 if((f.kind==='grimoire'||f.kind==='wand')&&!f.id){
  const item=api?.bindLegacy?.(s,p,f.from,f.slot);
  if(!item?.ok)return item??bad('Bind your casting focus first.');
  f=getFocus(p,api);if(!f)return bad('No casting focus.');
 }
 const {activationMana,manaPerSecond}=rates(s,p,f,api);
 p.mana-=activationMana;
 const m=n.magic,c=p.elementalChannel={id:(p.elementalSerial=1+(p.elementalSerial??0)),proceduralId:n.id,spellId:n.id,name:n.name,proceduralGolemId:m.golem?.id??null,
  focus:f.kind,focusId:f.id,slot:f.slot,limit:m.seconds,capacity:m.elements.length,elements:[...m.elements],
  activationMana,manaPerSecond,manaSpent:activationMana,fundedSeconds:0,focusPower:f.power,
  ownerRole:p.role,sourceId:p.id,ownerLife:api?.ownerLife?.(p),...point(p,api,s,a)};
 retarget(p,c,a.castAim,api,s);refreshSources(s,p,c,api);api?.stop?.(s,p);delete p.elementalLast;
 return ok('Channeling '+n.name+'.');
}
// Stored writing never accepts caller-supplied effects or a partial release.
export function startRecordedChannel(s,p,e,row,a,api,card=false){
 if(p.elementalChannel||!usable(s,p,api))return bad('Finish what you are doing before casting.');
 const outcome=spellMediaOutcome(row);if(!outcome||!e?.id)return bad('That inscription is unavailable.');
 for(const letter of new Set(row.elements)){const missing=api?.missingSource?.(s,p,letter);if(missing)return bad(missing);}
 const {activationMana,manaPerSecond}=card?{activationMana:0,manaPerSecond:0}:rates(s,p,ELEMENTAL_BALANCE.focus.grimoire,api);
 if(!card&&p.mana+1e-6<activationMana+manaPerSecond*row.duration)return bad('Not enough mana to fund the full recorded spell.');
 p.mana-=activationMana;
 const c=p.elementalChannel={id:(p.elementalSerial=1+(p.elementalSerial??0)),focus:'grimoire',focusId:e.id,slot:e.field,
  media:{kind:e.kind,itemId:e.id,entryId:row.id,card,offensive:row.offensive},spellId:row.id,name:row.name,limit:row.duration,
  capacity:row.elements.length,elements:[...row.elements],defensive:row.defensive,activationMana,manaPerSecond,
  manaSpent:activationMana,fundedSeconds:card?row.duration:0,focusPower:card?spellMediaLimits(p).power:1,
  ownerRole:p.role,sourceId:p.id,ownerLife:api?.ownerLife?.(p),...point(p,api,s,a)};
 retarget(p,c,a.castAim,api,s);refreshSources(s,p,c,api);api?.stop?.(s,p);delete p.elementalLast;
 return card||c.limit===0?finishElementalChannel(s,p,'automatic',api):ok('Channeling '+row.name+'.');
}
export function aimRecordedChannel(s,p,a,api){
 const c=p.elementalChannel;if(!c?.media)return bad('No stored spell is channeling.');
 retarget(p,c,a.castAim??a,api,s);return ok();
}
function finishRecordedChannel(s,p,c,spatial,reason,api){
 const row=api?.mediaEntry?.(p,c),interrupted=reason!=='automatic',o=row&&spellMediaOutcome(row);
 let result=bad('Inscription cast interrupted; the writing remains intact.');
 if(!interrupted&&row&&o&&c.fundedSeconds+1e-6>=c.limit&&(!api?.ownerLife||c.ownerLife===api.ownerLife(p))){
  const missing=c.elements.map(e=>api?.missingSource?.(s,p,e)).find(Boolean);
  const power=c.focusPower*clamp(finite(api?.power?.(s,p),1),.25,3);
  const cast={...c,...spatial,power,interrupted:false,actor:api?.source?.(p)??p};
  if(missing)result=bad(missing);
  else if(o.procedural&&api?.mediaRequirements?.(s,p,o.procedural))result=bad(api.mediaRequirements(s,p,o.procedural));
  else if(row.defensive){const ward=elementalGuardOutcome(o);result=api?.ward?.(s,p,cast,ward)??bad('Could not raise the recorded ward.');}
  else if(o.kind==='light'&&canHoldGlow(p)){p.elementalGlow={tier:o.tier};api?.glowChanged?.(s,p);result=ok(row.name);}
  else if(o.kind==='spell'||o.kind==='golem'){
   // A card acts as a real aimed projectile even when the original weak
   // spell was a cone or short burst. The original effect releases where
   // the carrier stops. Ordinary projectile recipes already have flight.
   let outcome=c.media.card&&row.offensive&&o.kind==='spell'?{...o,effect:{...o.effect,phases:o.effect.phases.map(q=>q.mode==='projectile'?{...q,cardCarrier:true}:q)}}:o;
   if(c.media.card&&row.offensive&&o.kind==='spell'&&o.effect?.phases?.every(q=>(q.trigger??'release')==='release')&&!o.effect.phases.some(q=>['projectile','wave','scatter'].includes(q.mode))){
    const reach=Math.max(2,Math.min(9,Math.hypot(cast.aim.x-cast.origin.x,cast.aim.y-cast.origin.y)));
    outcome={...o,effect:{...o.effect,phases:[{mode:'projectile',damage:0,range:reach,radius:.12,speed:16,cardCarrier:true},...o.effect.phases.map(q=>({...q,anchor:'impact',trigger:'end',from:0}))]}};
   }
   const applied=api?.release?.(s,cast,outcome);
   result=applied&&applied.ok!==false?ok(row.name):bad(applied?.message??'The recorded spell could not be released.');
  }
  if(result.ok)api?.mediaComplete?.(s,p,c,row);
 }
 p.elementalLast={kind:result.ok?(row?.defensive?'ward':o?.kind??'spell'):'failure',name:c.name,message:result.message,fundedSeconds:c.fundedSeconds,reason,at:s.time,id:c.id};
 if(o)api?.castVisual?.(s,p,{...c,...spatial},row?.defensive?elementalGuardOutcome(o):o,!result.ok);
 return result;
}
function refreshSources(s,p,c,api){
 if(!api?.channelSources||!c.elements.length)return;
 c.sources=api.channelSources(s,p,c);c.nextSourceRefresh=s.time+.27;
}
function queue(s,p,a,api){
 const channel=p.elementalChannel,f=getFocus(p,api);
 if(channel.subclassId||channel.focus!=='grimoire'||f?.kind!=='grimoire'||channel.focusId!==f.id)return bad('Only your active grimoire can queue another cast.');
 if(p.elementalQueue)return bad('One spell is already queued.');
 const row=spellFor(p,f);
 if(!row)return bad('Select a spell to queue.');
 const queued={book:f.id,id:row.id,name:row.name};
 if(Number.isFinite(a.x)&&Number.isFinite(a.y)){const fixed=point(p,api,s,a);queued.x=fixed.aim.x;queued.y=fixed.aim.y;}
 const aim={};
 if(retarget({...p},aim,a.castAim,api,s))queued.castAim=aim.aimKind==='point'?aim.aim:{dir:[aim.dir.x,aim.dir.y]};
 p.elementalQueue=queued;
 return ok();
}
export function finishElementalChannel(s,p,reason,api){
 const c=p?.elementalChannel;if(!c)return bad('You are not channeling elemental mana.');
 const spatial=mobileCastPoint(p,c);
 // Clear before callbacks: damage, death, and a summon may synchronously
 // invoke another game action. The old cast can never be resolved twice.
 delete p.elementalChannel;
 const queued=p.elementalQueue;delete p.elementalQueue;
 if(c.media)return finishRecordedChannel(s,p,c,spatial,reason,api);
 const interrupted=['interrupted','equipment','death','leave','subclassCounter'].includes(reason);
 const wand=c.focus==='wand'&&owns(p.gearItems,c.focusId);
 if(wand)wand.elementalReadyAt=s.time+ELEMENTAL_BALANCE.wandCooldown*(api?.wallRate??.3);
 // Correct only accumulated floating-point error at a funded threshold.
 // A display rounded to the next second never changes the cast.
 const precision=Number.EPSILON*Math.max(1,c.fundedSeconds)*64;
 const n=(c.elements.length<2?[...SINGLE_THRESHOLDS,99,100,200]:[...COMPOSITE_THRESHOLDS,99,...Array.from({length:26},(_,i)=>23+i*3)])
  .find(t=>Math.abs(c.fundedSeconds-t)<=precision);
 if(n!=null)c.fundedSeconds=n;
 const assessing=api?.isExam?.(s,p)===true;
 if(c.proceduralId){
  const n=api?.proceduralSpell?.(p,c.proceduralId),m=n?.magic;
  const exact=!!m&&m.elements.join('')===c.elements.join('')&&m.seconds===c.limit&&(!api?.ownerLife||c.ownerLife===api.ownerLife(p));
  let result;
  if(interrupted)result=bad('Mastery spell interrupted; spent mana dissipated.');
  else if(!exact||c.fundedSeconds+1e-6<c.limit)result=bad('Mastery spell needs its full funded channel.');
  else{
   const missing=m.elements.map(e=>api?.missingSource?.(s,p,e)).find(Boolean);
   const power=c.focusPower*clamp(finite(api?.power?.(s,p),1),.25,3);
   result=missing?bad(missing):api?.proceduralRelease?.(s,p,n,{...c,...spatial,power,interrupted:false,actor:api?.source?.(p)??p})??bad('Mastery spell unavailable.');
  }
  p.elementalLast={kind:result.ok?'spell':'failure',name:c.name,message:result.message,fundedSeconds:c.fundedSeconds,reason,at:s.time,id:c.id};
  api?.castVisual?.(s,p,{...c,...spatial},{kind:c.defensive?'ward':m?.golem?'golem':'spell',name:c.name,tier:m?.tier??1,allDirections:c.defensive&&m?.tier>=4},!result.ok);
  return result;
 }
 if(c.subclassId){
  const letters=canonicalSubclassLetters(c.elements);
  const selected=canonicalSubclassLetters(c.subclassLetters);
  const complete=letters&&selected&&letters.join('')===selected.join('');
  const missing=letters?.map(e=>api?.missingSource?.(s,p,e)).find(Boolean);
  const plan=complete?subclassCastPlan(p,c.subclassId,letters,'spell'):null;
  const result=interrupted?bad('Subclass cast interrupted.'):
   !plan?bad('Imbue the exact selected elements before releasing.'):
   c.fundedSeconds<.5*(plan.tempo??1)?bad('Continue channeling before releasing the class spell.'):
   missing?bad(missing):
   api?.subclassRelease?.(s,p,plan,{...c,...spatial})??bad('Subclass cast unavailable.');
  const type=result.ok?'spell':'failure';
  p.elementalLast={kind:type,name:c.name??'Subclass spell',message:result.message,fundedSeconds:c.fundedSeconds,reason,at:s.time,id:c.id};
  api?.castVisual?.(s,p,{...c,...spatial},{kind:'spell',name:c.name,tier:Math.min(4,c.elements.length)},!result.ok);
  return result;
 }
 let original=interrupted&&(assessing||c.defensive||reason==='subclassCounter')?{kind:'cancel',name:'Elemental channel interrupted'}:resolveElementalOutcome(c.elements,c.fundedSeconds,{focus:c.focus==='bonusHand'?'hands':c.focus,interrupted});
 if(interrupted&&c.elements.length>1&&['spell','golem'].includes(original?.kind)&&api?.wildStabilize?.(s,p))original={kind:'cancel',name:'Checksum stabilized the interrupted composite; mana safely dissipated'};
 const outcome=!interrupted&&c.defensive&&['spell','golem','light'].includes(original?.kind)?elementalGuardOutcome(original):original;
 const name=outcome?.name??'Elemental cast';
 const missing=['spell','golem','ward'].includes(outcome?.kind)&&c.elements.map(e=>api?.missingSource?.(s,p,e)).find(Boolean);
 let applied=missing?bad(missing):null;
 if(missing){ /* The source was lost after imbuing. No effect is released. */ }
 else if(outcome?.kind==='spell'||outcome?.kind==='golem'){
  const stat=clamp(finite(api?.power?.(s,p),1),.25,3);
  const budget=Math.min(.6,Math.max(0,c.fundedSeconds-finite(outcome.threshold))*.031);
  const power=c.focusPower*stat*(1+budget)*clamp(c.manaSpent/(c.activationMana+c.manaPerSecond*c.fundedSeconds),.2,1);
  applied=api?.permitted?.(s,p,outcome)===false?bad('The unmastered spell fizzles. Retake its field test to cast reliably.'):
   api?.release?.(s,{...c,...spatial,power,interrupted,actor:api?.source?.(p)??{id:p.id,role:p.role,name:p.name}},outcome);
 }else if(outcome?.kind==='ward'){
  applied=api?.ward?.(s,p,{...c,...spatial},outcome)??bad('Could not raise the elemental ward.');
 }else if(outcome?.kind==='light'&&canHoldGlow(p)){
  p.elementalGlow={tier:outcome.tier};api?.glowChanged?.(s,p);
 }
 const failed=outcome?.kind==='failure'||applied===false||applied?.ok===false;
 if(outcome&&outcome.kind!=='cancel')api?.castVisual?.(s,p,{...c,...spatial},outcome,failed);
 const message=failed?(applied?.message??'Fails: insufficient channel time.'):outcome?.kind==='cancel'?(outcome.name??'Elemental channel interrupted.'):applied?.message??name;
 p.elementalLast={kind:failed?'failure':outcome?.kind??'cancel',name,message,fundedSeconds:c.fundedSeconds,reason,at:s.time,id:c.id};
 api?.assessment?.(s,p,{interrupted,ok:!failed&&['spell','golem'].includes(outcome?.kind),recipe:outcome?.recipe,tier:outcome?.tier});
 if(!interrupted&&queued&&usable(s,p,api)){
  // A queued spell was selected at the time the button was pressed. Subsequent
  // browsing may change the next selection but not that queued spell.
  const f=getFocus(p,api),book=f?.id===queued.book&&exactBook(p,f.id),data=book&&bookData(book);
  const row=data?.spells?.find(o=>o.id===queued.id);
  if(row){
   book.elementalBook={...data,selectedId:row.id};
   const started=issue(s,p,queued,api,queued);
   book.elementalBook.selectedId=data.selectedId;
   if(!started.ok)p.elementalLast={...p.elementalLast,queueError:started.message};
  }
 }
 return failed?bad(message):ok(['light','spell','golem'].includes(outcome?.kind)?'':message,{outcome:outcome?.kind});
}
export function stepElementalChannel(s,p,dt,api){
 const c=p?.elementalChannel;if(!c)return;
 if(p.hp<=0||p.dead)return finishElementalChannel(s,p,'death',api);
 if(p.offline)return finishElementalChannel(s,p,'leave',api);
 if(!lockedFocus(p,c,api))return finishElementalChannel(s,p,'equipment',api);
 const left=c.limit==null?Infinity:Math.max(0,c.limit-c.fundedSeconds);
 const have=Math.max(0,finite(p.mana))/c.manaPerSecond;
 const part=Math.min(Math.max(0,dt),left,have);
 c.fundedSeconds=part===left?c.limit:c.fundedSeconds+part;
 const paid=Math.min(p.mana,part*c.manaPerSecond);
 c.manaSpent+=paid;p.mana=Math.max(0,p.mana-paid);
 if((c.nextSourceRefresh??0)<=s.time)refreshSources(s,p,c,api);
 if(part===left)return finishElementalChannel(s,p,'automatic',api);
 if(part===have)return finishElementalChannel(s,p,'exhaustion',api);
}
export function elementalAction(s,p,a,api){
 if(!allowed.has(a.op))return bad('Choose an elemental magic action.');
 const c=p.elementalChannel;
 if(c?.media&&['start','bonusStart','add','swap','release','defend','saveSpell','selectSpell','removeSpell'].includes(a.op))return bad('The recorded spell releases automatically; interrupt to cancel.');
 if(c?.proceduralId&&['start','bonusStart','add','swap','release'].includes(a.op))return bad('This learned recipe releases automatically when fully funded. Use Interrupt to cancel.');
 switch(a.op){
 case 'toggle':
  if(typeof a.enabled!=='boolean')return bad('Choose whether to use elemental Attack.');
  if(c&&a.enabled!==true)finishElementalChannel(s,p,'interrupted',api);
  p.elementalMode=a.enabled;return ok(a.enabled?'Elemental casting ready.':'Standard Attack restored.');
 case 'focus':{
  if(!heldSlots.includes(a.slot)||!focusRow(p,api,a.slot))return bad('Choose a casting focus in your hands.');
  if(c&&c.slot!==a.slot)finishElementalChannel(s,p,'equipment',api);
  p.elementalFocus=a.slot;return ok();
 }
 case 'bindLegacyBook':return api?.bindLegacy?.(s,p,'book',null)??bad('No unbound grimoire in your inventory.');
 case 'bonusStart':
  if(!p.elementalMode||c)return bad('Ready a spell and finish any existing channel first.');
  return issue(s,p,a,api,null,true);
 case 'start':
  if(!p.elementalMode)return bad('Press X or enable casting in Spellbook first.');
  return c?queue(s,p,a,api):issue(s,p,a,api);
 case 'aim':
  if(c&&c.id===a.channel)retarget(p,c,a.castAim,api,s);
  return ok();
 case 'release':
  if(c&&(c.focus!=='grimoire'||c.subclassId)){retarget(p,c,a.castAim,api,s);return finishElementalChannel(s,p,'release',api);}
  return ok();
 case 'interrupt':return c?finishElementalChannel(s,p,'interrupted',api):ok();
 case 'defend':return guardElementalChannel(p)?ok(c?.subclassId?'Subclass wards are not implemented; channel continues normally.':undefined):bad('Start channeling to prepare a ward.');
 case 'swap':{
  const lease=api?.elementSwapState?.(s,p);
  if(!c||c.subclassId||c.focus==='grimoire'||!lease||!Number.isInteger(a.slot)||a.slot<0||a.slot>=c.elements.length)return bad('Prepare Substitution and select a cantrip in a manually channeled ordinary spell.');
  let element=a.element;
  if(lease.mode==='volatile'){
   const possible=elementalKnown(p).filter(l=>l!==c.elements[a.slot]&&!api?.missingSource?.(s,p,l));
   if(!possible.length)return bad('No different known sourced element can be substituted.');
   element=api?.chooseElementSwap?.(s,p,possible);
  }
  if(!elementalKnown(p).includes(element)||c.elements[a.slot]===element)return bad('Choose a different known cantrip.');
  const missing=api?.missingSource?.(s,p,element);if(missing)return bad(missing);
  c.elements[a.slot]=element;if(lease.volatile)c.volatileShift=true;
  refreshSources(s,p,c,api);api.consumeElementSwap?.(s,p);return ok('Substituted the chosen cantrip; funded channel retained.');
 }
 case 'add':{
  if(!c)return bad('Hold Attack to form the casting point first.');
  if(c.focus==='grimoire'&&!c.subclassId)return bad('A written spell cannot be edited while it is casting.');
  if(c.subclassId&&(!c.subclassLetters.includes(a.element)||c.elements.includes(a.element)))return bad('Imbue each selected subclass element exactly once.');
  if(!c.subclassId&&!elementalKnown(p).includes(a.element)&&api?.trialElement?.(s,p)!==a.element)return bad('That cantrip is not known.');
  if(c.elements.length>=c.capacity)return bad(c.capacity===1&&getFocus(p,api)?.dual?'Two wands cannot channel composites.':'This casting focus has no free cantrip slots.');
  const missing=api?.missingSource?.(s,p,a.element);if(missing)return bad(missing);
  c.elements.push(a.element);refreshSources(s,p,c,api);return ok();
 }
 default:{
  const book=exactBook(p,a.book);
  if(!book)return bad('That individual grimoire is no longer in your inventory.');
  const data=bookData(book),row=data.spells.find(x=>x.id===a.id);
  if(a.op==='selectSpell'){
   if(!row)return bad('That written spell is no longer in this grimoire.');
   book.elementalBook={...data,selectedId:row.id};
   if(getFocus(p,api)?.id===book.id)p.elementalMode=true;
   return ok();
  }
  if(a.op==='removeSpell'){
   if(!row)return bad('Choose a spell written in this grimoire.');
   data.spells=data.spells.filter(o=>o.id!==row.id);
   if(data.selectedId===row.id)data.selectedId=data.spells[0]?.id??null;
   book.elementalBook=data;return ok('Spell removed.');
  }
  if(a.id!=null&&!row)return bad('Choose a spell written in this grimoire.');
  const name=spellName(a.name);
  if(!name||!validLetters(a.elements)||!a.elements.every(x=>elementalKnown(p).includes(x))||!Number.isInteger(a.duration)||a.duration<0||a.duration>99)
   return bad('Give your spell a name, choose known cantrips, and set a duration from 0 to 99.');
  if(!row&&data.spells.length>=ELEMENTAL_BALANCE.maxWritten)return bad('This grimoire has no blank pages left.');
  // Monotonic per-item cursor prevents an obsolete queued ID from naming a replacement.
  const n=Math.max(finite(book.elementalPage),...data.spells.map(o=>Number(o.id.slice(1))),0);
  if(!row&&n>=999999999)return bad('This grimoire has no blank pages left.');
  const id=row?.id??'s'+(book.elementalPage=n+1);
  const entry={id,name,elements:[...a.elements],duration:a.duration};
  if(row)data.spells[data.spells.indexOf(row)]=entry;else data.spells.push(entry);
  book.elementalBook={...data,selectedId:data.selectedId??id};return ok('Spell written.',{id});
 }
 }
}
export function elementalChannelVisual(s,p){
 const c=p?.elementalChannel;if(!c||c.subtle)return null;
 const base=resolveElementalOutcome(c.elements,c.fundedSeconds,{focus:c.focus==='bonusHand'?'hands':c.focus});
 const out=c.proceduralId?{kind:c.defensive?'ward':c.proceduralGolemId?'golem':'spell',golemId:c.defensive?null:c.proceduralGolemId,name:c.name,tier:Math.max(1,base?.tier??1)}:c.defensive&&base?.kind!=='failure'?elementalGuardOutcome(base):base;
 return {id:c.id,focus:c.focus,elements:c.elements,seconds:c.fundedSeconds,defensive:!!c.defensive,kind:out?.kind,sources:c.sources,tier:out?.tier??0,mana:c.manaSpent,
  golemId:out?.golemId,name:out?.name,upgrades:out?.upgrades??0,...mobileCastPoint(p,c),light:out?.kind==='light'?out.tier:0};
}
