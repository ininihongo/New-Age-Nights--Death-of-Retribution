import {resolveElementalOutcome,ELEMENTAL_LETTERS,ELEMENTAL_FOCUSES,SINGLE_THRESHOLDS,COMPOSITE_THRESHOLDS} from './elemental-catalog.mjs';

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
const allowed=new Set(['start','release','interrupt','add','saveSpell','removeSpell','selectSpell','toggle','focus','bindLegacyBook']);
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
function getFocus(p,api,slot=null){
 if(!p)return null;
 const focus=focusRow(p,api,slot??p.elementalFocus)??focusRow(p,api,'weapon')??focusRow(p,api,'auxWeapon');
 if(focus)return focus;
 const hands=handUse(p,api);
 if(!hands.main&&!hands.off)return {...ELEMENTAL_BALANCE.focus.hands,kind:'hands',id:null,slot:null};
 return null;
}
function rates(s,p,f,api){
 const scale=clamp(finite(api?.manaScale?.(s,p),1),.15,5);
 return {activationMana:ELEMENTAL_BALANCE.activation*scale,manaPerSecond:ELEMENTAL_BALANCE.manaPerSecond*scale*(f?.rate??1)};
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
  capacity:f?.capacity??0,cap:f?.cap??null,bookId:f?.kind==='grimoire'?f.id:null,books:b,known:elementalKnown(p),mana:finite(p.mana),
  ...rates(s,p,f,api),grimoireManaPerSecond:rates(s,p,ELEMENTAL_BALANCE.focus.grimoire,api).manaPerSecond,cooldown:expiry(s,f,p,api),
  channel:c?{focus:c.focus,elements:c.elements,fundedSeconds:c.fundedSeconds,id:c.spellId,name:c.name,duration:c.limit,targetSeconds:c.limit}:null,
  queued:p.elementalQueue?{name:p.elementalQueue.name,id:p.elementalQueue.id}:null,last:p.elementalLast??null};
}
function point(p,api,s,a){
 const vector=api?.direction?.(p,s)??{x:finite(p.aimX,finite(p.face,1)),y:finite(p.aimY)};
 const len=Math.hypot(vector.x,vector.y)||1,dir={x:vector.x/len,y:vector.y/len};
 const origin={x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,fortWall:p.fortWall??null,fortHeight:p.fortHeight??null,excavationZ:p.excavationZ??null,bridgeUnder:p.bridgeUnder??null};
 const maxAim=26,hasAim=Number.isFinite(a?.x)&&Number.isFinite(a?.y),dx=hasAim?a.x-p.x:dir.x*8,dy=hasAim?a.y-p.y:dir.y*8;
 const dist=Math.hypot(dx,dy),f=dist>maxAim?maxAim/dist:1;
 return {origin,dir,aim:{x:p.x+dx*f,y:p.y+dy*f}};
}
function lockedFocus(p,c,api){
 const f=c.slot?focusRow(p,api,c.slot):getFocus(p,api);
 if(!f||c.focus!==f.kind||c.focusId!==f.id||c.slot!==f.slot||
  c.focus==='wand'&&c.elements.length>f.capacity)return false;
 return true;
}
function usable(s,p,api){
 return p?.hp>0&&!p.dead&&!p.offline&&!p.ghost&&!p.rest&&!p.rescue&&!p.runEnded&&
  !p.marketStallOpen&&!p.bodyCarry&&!p.carryIce&&!p.carryingPlayerRole&&!p.guardHeld&&
  (p.stunnedUntil??0)<=s.time&&(p.frozenUntil??0)<=s.time&&api?.startAllowed?.(s,p)!==false;
}
function issue(s,p,a,api,forced=null){
 if(!usable(s,p,api))return bad('Finish what you are doing before casting.');
 let f=getFocus(p,api);
 if(!f)return bad('Free both hands or equip a wand, staff, or grimoire.');
 if((f.kind==='grimoire'||f.kind==='wand')&&!f.id){
  const item=api?.bindLegacy?.(s,p,f.from,f.slot);
  if(!item?.ok)return item??bad('Bind this item before casting.');
  f=getFocus(p,api);
 }
 if(expiry(s,f,p,api)>0)return bad('That wand is still cooling down.');
 const known=elementalKnown(p),picked=f.kind==='grimoire'?spellFor(p,f):null;
 if(f.kind==='grimoire'&&!picked)return bad('Open this grimoire from Inventory and write a spell first.');
 if(picked&&!picked.elements.every(x=>known.includes(x)))return bad('You no longer know all of the written cantrips.');
 if(forced&&(forced.book!==f.id||forced.id!==picked?.id))return bad('The queued grimoire spell is no longer selected.');
 const {activationMana,manaPerSecond}=rates(s,p,f,api);
 if(!(p.mana>=activationMana))return bad('Not enough mana to start channeling.');
 p.mana-=activationMana;
 const c=p.elementalChannel={id:(p.elementalSerial=1+(p.elementalSerial??0)),focus:f.kind,focusId:f.id,slot:f.slot,
  limit:picked?.duration??f.cap,capacity:f.capacity,elements:picked?.elements??[],activationMana,manaPerSecond,
  manaSpent:activationMana,fundedSeconds:0,focusPower:f.power,ownerRole:p.role,sourceId:p.id,
  ownerLife:api?.ownerLife?.(p),...point(p,api,s,a),...(picked?{spellId:picked.id,name:picked.name}:{})};
 api?.stop?.(s,p);
 delete p.elementalLast;
 if(c.limit===0)return finishElementalChannel(s,p,'automatic',api);
 return ok();
}
function queue(s,p,a,api){
 const channel=p.elementalChannel,f=getFocus(p,api);
 if(channel.focus!=='grimoire'||f?.kind!=='grimoire'||channel.focusId!==f.id)return bad('Only your active grimoire can queue another cast.');
 if(p.elementalQueue)return bad('One spell is already queued.');
 const row=spellFor(p,f);
 if(!row)return bad('Select a spell to queue.');
 p.elementalQueue={book:f.id,id:row.id,name:row.name,x:a.x,y:a.y};
 return ok();
}
export function finishElementalChannel(s,p,reason,api){
 const c=p?.elementalChannel;if(!c)return bad('You are not channeling elemental mana.');
 // Clear before callbacks: damage, death, and a summon may synchronously
 // invoke another game action. The old cast can never be resolved twice.
 delete p.elementalChannel;
 const queued=p.elementalQueue;delete p.elementalQueue;
 const interrupted=['interrupted','equipment','death','leave'].includes(reason);
 const wand=c.focus==='wand'&&owns(p.gearItems,c.focusId);
 if(wand)wand.elementalReadyAt=s.time+ELEMENTAL_BALANCE.wandCooldown*(api?.wallRate??.3);
 // Correct only accumulated floating-point error at a funded threshold.
 // A display rounded to the next second never changes the cast.
 const precision=Number.EPSILON*Math.max(1,c.fundedSeconds)*24;
 const n=(c.elements.length<2?SINGLE_THRESHOLDS:[...COMPOSITE_THRESHOLDS,...Array.from({length:26},(_,i)=>23+i*3)])
  .find(t=>Math.abs(c.fundedSeconds-t)<=precision);
 if(n!=null)c.fundedSeconds=n;
 const outcome=resolveElementalOutcome(c.elements,c.fundedSeconds,{focus:c.focus,interrupted});
 const name=outcome?.name??'Elemental cast';
 let applied=null;
 if(outcome?.kind==='spell'||outcome?.kind==='golem'){
  const stat=clamp(finite(api?.power?.(s,p),1),.25,3);
  const budget=Math.min(.6,Math.max(0,c.fundedSeconds-finite(outcome.threshold))*.031);
  const power=c.focusPower*stat*(1+budget)*clamp(c.manaSpent/(c.activationMana+c.manaPerSecond*c.fundedSeconds),.2,1);
  applied=api?.release?.(s,{...c,power,actor:api?.source?.(p)??{id:p.id,role:p.role,name:p.name}},outcome);
 }else if(outcome?.kind==='light')api?.fade?.(s,c,outcome);
 const failed=outcome?.kind==='failure'||applied===false||applied?.ok===false;
 const message=failed?(applied?.message??'Fails: insufficient channel time.'):outcome?.kind==='cancel'?'Elemental channel interrupted.':applied?.message??name;
 p.elementalLast={kind:failed?'failure':outcome?.kind??'cancel',name,message,fundedSeconds:c.fundedSeconds,reason,at:s.time,id:c.id};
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
 if(part===left)return finishElementalChannel(s,p,'automatic',api);
 if(part===have)return finishElementalChannel(s,p,'exhaustion',api);
}
export function elementalAction(s,p,a,api){
 if(!allowed.has(a.op))return bad('Choose an elemental magic action.');
 const c=p.elementalChannel;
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
 case 'start':
  if(!p.elementalMode)return bad('Enable elemental casting in Spellbook first.');
  return c?queue(s,p,a,api):issue(s,p,a,api);
 case 'release':
  return c&&c.focus!=='grimoire'?finishElementalChannel(s,p,'release',api):ok();
 case 'interrupt':return c?finishElementalChannel(s,p,'interrupted',api):ok();
 case 'add':{
  if(!c)return bad('Hold Attack to form the casting point first.');
  if(c.focus==='grimoire')return bad('A written spell cannot be edited while it is casting.');
  if(!elementalKnown(p).includes(a.element))return bad('That cantrip is not known.');
  if(c.elements.length>=c.capacity)return bad(c.capacity===1&&getFocus(p,api)?.dual?'Two wands cannot channel composites.':'This casting focus has no free cantrip slots.');
  c.elements.push(a.element);return ok();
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
 const c=p?.elementalChannel;if(!c)return null;
 const out=resolveElementalOutcome(c.elements,c.fundedSeconds,{focus:c.focus});
 return {id:c.id,focus:c.focus,elements:c.elements,seconds:c.fundedSeconds,kind:out?.kind,
  golemId:out?.golemId,name:out?.name,upgrades:out?.upgrades??0,origin:c.origin,dir:c.dir,aim:c.aim,light:out?.kind==='light'?out.tier:0};
}
