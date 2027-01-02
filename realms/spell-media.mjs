// Spell inscriptions are real individual items, never an anonymous stock count.
// Only validated recipes are inscribed; spell effects are reconstructed from the
// existing catalogue or the recorder's immutable procedural ancestry.
import {ELEMENTAL_LETTERS,SINGLE_THRESHOLDS,COMPOSITE_THRESHOLDS,resolveElementalOutcome} from './elemental-catalog.mjs';
import {proceduralMediumSkill,proceduralMediumSkills,proceduralRankRequirement} from './procedural-special.mjs';
import {specialBuff} from './special-tree.mjs';
export const SPELL_MEDIA_KINDS=Object.freeze(['spellScroll','spellCard','spellDeck','parchmentRoll']);
export const isSpellMediaKind=k=>SPELL_MEDIA_KINDS.includes(k);
const mediaNames={spellScroll:'Spell scroll',spellCard:'Spell card',spellDeck:'Spell deck',parchmentRoll:'Roll of parchment'};
const mediaClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mediaOwn=(o,k)=>typeof k==='string'&&Object.hasOwn(o??{},k)?o[k]:null;
const mediaId=id=>typeof id==='string'&&/^gear-(?:\d{1,10}-)?\d{1,16}$/.test(id);
const mediaEntryId=id=>mediaId(id)||(typeof id==='string'&&/^m[1-9]\d{0,15}$/.test(id));
const mediaOk=(message='',extra={})=>({ok:true,message,...extra});
const mediaBad=message=>({ok:false,message});
const mediaRank=(p,k)=>mediaClamp(Math.floor(Number(p?.stats?.[k])||1),1,200);
const mediaKnownElements=p=>Array.isArray(p?.elementalKnown)?ELEMENTAL_LETTERS.filter(e=>p.elementalKnown.includes(e)):[...ELEMENTAL_LETTERS];
const mediaTierRank=t=>[1,1,5,10,15,20][t]??20;
// A novice still writes a two-second card. Ranks alone top out at a
// 40-second imprint; chosen magic upgrades can push the material to 99.
// Stored cards retain their exact inscription after trade or item transfer.
const mediaCap={spellScroll:20,spellCard:99,parchmentRoll:40};
const infusionCache=new WeakMap();
const infusionPerks=['magic','magicDamage','magicRange','manaEffort','ward','fire','manaRegen','manaLow','healSelf','indoorMana','magicTempo','lowManaCost'];
function cardInfusion(p,intelligence,perception,agility){
 const picks=p?.specialPicks,key=Array.isArray(picks)?picks:p,stamp=[intelligence,perception,agility,p?.talentSeed,...['strength','endurance','charisma','luck'].map(k=>mediaRank(p,k))].join(':');
 const old=key&&infusionCache.get(key);if(old&&old.stamp===stamp)return old.value;
 const rankSeconds=Math.min(40,2+Math.floor((intelligence-1)/4)+Math.floor((perception-1)/12)+Math.floor((agility-1)/16));
 let mastery=0,study=0;
 if(picks?.length){
  study=infusionPerks.reduce((sum,k)=>sum+Math.max(0,specialBuff(p,k)),0)*95+Math.max(0,specialBuff(p,'maxManaFlat'))*.35;
  for(const n of proceduralMediumSkills(p))if(n.magic&&!proceduralRankRequirement(p,n))mastery+=Math.min(4,1+(n.magic.tier??1)*.6);
 }
 const upgradeSeconds=Math.min(mediaCap.spellCard-rankSeconds,Math.floor((intelligence-1)/2),Math.max(0,Math.round(study+Math.min(24,mastery))));
 const value={rankSeconds,upgradeSeconds,seconds:rankSeconds+upgradeSeconds};
 if(key)infusionCache.set(key,{stamp,value});return value;
}
export function mediaCapacity(p,kind){return kind==='spellCard'?spellMediaLimits(p).cardSeconds:mediaCap[kind]??0;}
export function spellMediaLimits(p){
 const intelligence=mediaRank(p,'intelligence'),perception=mediaRank(p,'perception'),agility=mediaRank(p,'agility'),infusion=cardInfusion(p,intelligence,perception,agility);
 return {hand:mediaClamp(5+Math.floor((perception-1)/5),5,10),deck:mediaClamp(15+Math.floor((intelligence-1)*1.5),15,30),
  drawSeconds:Math.max(.20,.75/(1+(agility-1)*.055)),castSeconds:Math.max(.20,.65/(1+(agility-1)*.042)),
  power:1+Math.min(.65,(intelligence-1)*.025),scrollSeconds:20,cardSeconds:infusion.seconds,cardRankSeconds:infusion.rankSeconds,cardUpgradeSeconds:infusion.upgradeSeconds,parchmentSeconds:40,parchment:10};
}
function mediaOriginFor(p,id){
 const parts=id?.split(':');if(parts?.length!==3||parts[0]!=='ps'||!/^[012]{1,20}$/.test(parts[2]))return null;
 const prefix=parts.slice(0,2).join(':')+':',path=parts[2];
 const picks=(p.specialPicks??[]).filter(q=>{if(typeof q!=='string'||!q.startsWith(prefix))return false;
  const rest=q.slice(prefix.length).split(':');return rest.length===2&&/^[012]+$/.test(rest[0])&&path.startsWith(rest[0])&&/^f[0-7]$/.test(rest[1]);});
 const talentSeed=Number.isInteger(p.talentSeed)?p.talentSeed>>>0:0;
 return {talentSeed,specialPicks:picks.slice(0,80)};
}
function mediaProcFrom(row){
 if(typeof row?.proceduralId!=='string'||!Number.isInteger(row?.origin?.talentSeed)||!Array.isArray(row.origin.specialPicks)||row.origin.specialPicks.length>80)return null;
 const source={talentSeed:row.origin.talentSeed>>>0,specialPicks:row.origin.specialPicks};
 const origin=mediaOriginFor(source,row.proceduralId);if(!origin||origin.specialPicks.length!==source.specialPicks.length)return null;
 return proceduralMediumSkill(source,row.proceduralId);
}
export function spellMediaOutcome(row){
 const n=row?.proceduralId?mediaProcFrom(row):null;
 if(row?.proceduralId&&!n?.magic)return null;
 if(n){const m=n.magic;return {kind:m.golem?'golem':'spell',name:n.name,recipe:m.recipe,elements:[...m.elements],tier:m.tier,threshold:m.seconds,profile:m.profile,
  ...(m.golem?{golemId:m.golem.id,primary:m.golem.primary,modifiers:m.golem.modifiers,upgrades:m.golem.upgrades}:{}),effect:{phases:m.phases,healBudget:Math.max(0,...m.phases.map(q=>q.healBudget??q.heal??0))},procedural:n};}
 if(!Array.isArray(row?.elements)||row.elements.length>3||row.elements.some(e=>!ELEMENTAL_LETTERS.includes(e))||!Number.isInteger(row.duration)||row.duration<0||row.duration>mediaCap.spellCard)return null;
 return resolveElementalOutcome(row.elements,row.duration,{focus:'grimoire'});
}
function mediaOffense(o,defensive){
 if(defensive||o.kind==='light'||o.kind==='golem')return false;
 return !!o.effect?.phases?.some(q=>q.damage>0||(q.push||q.terrain)&&!q.applyAllies&&!q.telegraph||q.status?.some(r=>['burn','ignite','root','stagger','fear','slow','aim','poison','healBlock','sleep'].includes(r.id))&&!q.applyAllies);
}
function mediaCleanRecipe(row,max=40){
 const o=spellMediaOutcome(row);if(!o||!['spell','golem','light'].includes(o.kind))return null;
 const n=o.procedural,duration=n?.magic.seconds??row.duration;
 if(!Number.isInteger(duration)||duration<0||duration>Math.min(max,mediaCap.spellCard))return null;
 const defensive=row.defensive===true;
 return {id:mediaEntryId(row.id)?row.id:null,name:(defensive?'Ward: ':'')+o.name,elements:[...o.elements],duration,defensive,
  offensive:mediaOffense(o,defensive),tier:o.tier,...(n?{proceduralId:n.id,origin:mediaOriginFor(row.origin,n.id)}:{})};
}
export function mediaRecipe(p,req,max=40){
 if(!p||!req)return null;
 const n=req.proceduralId?proceduralMediumSkill(p,req.proceduralId):null;
 if(req.proceduralId&&(!n?.magic||proceduralRankRequirement(p,n)))return null;
 const r=n?{proceduralId:n.id,origin:mediaOriginFor(p,n.id),defensive:req.defensive===true}:req;
 const row=mediaCleanRecipe(r,max);if(!row||!row.elements.every(e=>mediaKnownElements(p).includes(e)))return null;
 // Ordinary recipe knowledge uses the existing intrinsic cantrips and the
 // recorder's actual Intelligence. Discovered SPECIAL recipes use their own
 // already enforced prerequisites instead.
 if(!n&&mediaRank(p,'intelligence')<mediaTierRank(row.tier))return null;
 return row;
}
const mediaRecipeCache=new WeakMap();
export function mediaRecipes(p,maxSeconds=20){
 const signature=[p.talentSeed,mediaRank(p,'intelligence'),mediaKnownElements(p).join(''),p.specialPicks?.length??0,maxSeconds].join(':');
 const prior=mediaRecipeCache.get(p);if(prior?.signature===signature&&prior.picks===p.specialPicks)return prior.rows;
 const rows=[],letters=mediaKnownElements(p),combos=[[],...letters.map(a=>[a])];
 for(let i=0;i<letters.length;i++)for(let j=i;j<letters.length;j++){combos.push([letters[i],letters[j]]);for(let k=j;k<letters.length;k++)combos.push([letters[i],letters[j],letters[k]]);}
 for(const elements of combos)for(const duration of [...new Set([...(elements.length<=1?SINGLE_THRESHOLDS:COMPOSITE_THRESHOLDS),...(maxSeconds>20?[40,60,80,99,maxSeconds]:[])])]){
  if(duration>maxSeconds)continue;
  const row=mediaRecipe(p,{elements,duration},maxSeconds);if(row)rows.push({...row,id:'recipe:'+elements.join('')+':'+duration});
 }
 for(const n of proceduralMediumSkills(p))if(n.magic&&n.magic.seconds<=maxSeconds){const row=mediaRecipe(p,{proceduralId:n.id},maxSeconds);if(row)rows.push({...row,id:n.id});}
 mediaRecipeCache.set(p,{signature,picks:p.specialPicks,rows});return rows;
}
export function makeSpellMediaGear(s,kind,spell=null){
 if(!isSpellMediaKind(kind))return null;
 const id='gear-'+(s.seed>>>0)+'-'+(++s.serial);
 const data={entries:[],cards:[],selectedId:null};
 if(kind==='spellScroll'||kind==='spellCard'){
  const row=mediaCleanRecipe(spell,mediaCap[kind]);if(!row)return null;
  row.id=id;data.entries=[row];data.selectedId=row.id;
 }
 return {id,kind,name:spell?.name?spell.name+' '+(kind==='spellCard'?'card':'scroll'):mediaNames[kind],parts:[],rarity:0,durability:1,maxDurability:1,sockets:[],spellMedia:data};
}
export function restoreSpellMediaGear(id,raw){
 if(!mediaId(id)||!isSpellMediaKind(raw?.kind)||!raw.spellMedia)return null;
 const kind=raw.kind,data={entries:[],cards:[],selectedId:null},seen=new Set();
 if(kind==='spellDeck'){
  for(const row of (Array.isArray(raw.spellMedia.cards)?raw.spellMedia.cards:[]).slice(0,30)){const r=mediaCleanRecipe(row,mediaCap.spellCard);if(!r||!mediaId(r.id)||r.id===id||seen.has(r.id))continue;data.cards.push(r);seen.add(r.id);}
 }else{
  for(const row of (Array.isArray(raw.spellMedia.entries)?raw.spellMedia.entries:[]).slice(0,kind==='parchmentRoll'?10:1)){
   const r=mediaCleanRecipe(row,mediaCap[kind]);if(!r||!mediaEntryId(r.id)||seen.has(r.id))continue;
   if(kind!=='parchmentRoll')r.id=id;
   seen.add(r.id);data.entries.push(r);
  }
  if(kind!=='parchmentRoll'&&!data.entries.length)return null;
 }
 const rows=kind==='spellDeck'?data.cards:data.entries;
 data.selectedId=rows.some(r=>r.id===raw.spellMedia.selectedId)?raw.spellMedia.selectedId:rows[0]?.id??null;
 return {id,kind,name:kind==='spellScroll'||kind==='spellCard'?data.entries[0].name+' '+(kind==='spellCard'?'card':'scroll'):mediaNames[kind],parts:[],rarity:0,durability:1,maxDurability:1,sockets:[],spellMedia:data};
}
// An identical inscription is a stack; the individual identity still
// travels with each card and is retained in the ordered deck.
export function spellCardStackKey(g){
 const r=g?.kind==='spellCard'?g.spellMedia?.entries?.[0]:null;
 return r?JSON.stringify([r.elements,r.duration,r.defensive===true,r.proceduralId??null,r.origin?.talentSeed??null,r.origin?.specialPicks??[]]):null;
}
export function spellMediaGearName(g){return g?.spellMedia?g.name??mediaNames[g.kind]:null;}
export function spellMediaEquipped(p,api){
 if(!p||!isSpellMediaKind(p.weapon)&&!isSpellMediaKind(p.auxWeapon))return null;
 const hands=api.hands(p);
 for(const hand of ['main','off']){
  const slot=hands[hand],id=p.gearEquipped?.[slot],item=mediaOwn(p.gearItems,id);
  if(!item?.spellMedia||!['spellDeck','spellScroll','parchmentRoll'].includes(item.kind))continue;
  return {id,kind:item.kind,slot:hand==='main'?'right':'left',field:slot,item,free:!hands[hand==='main'?'off':'main']};
 }
 return null;
}
function mediaDrawState(p,e,s,api){
 if(!e||e.kind!=='spellDeck'||!e.free){delete p.spellMediaDraw;p.spellMediaHand=0;return null;}
 const cards=e.item.spellMedia.cards,valid=new Set(cards.map(x=>x.id)),limits=spellMediaLimits(p);
 let d=p.spellMediaDraw;
 if(!d||d.deckId!==e.id){d=p.spellMediaDraw={deckId:e.id,held:[],queued:[],selectedId:null,nextDraw:s.time+limits.drawSeconds*api.wallRate};}
 d.held=[...new Set((d.held??[]).filter(id=>valid.has(id)))].slice(0,limits.hand);
 d.queued=[...new Set((d.queued??[]).filter(id=>d.held.includes(id)))];
 if(!d.held.includes(d.selectedId))d.selectedId=d.held.find(id=>!d.queued.includes(id))??d.held[0]??null;
 p.spellMediaHand=d.held.length;return d;
}
const mediaFind=(it,id)=>it?.spellMedia?.entries.find(r=>r.id===id);
function mediaDelete(p,id,api,s){api.removeGear(s,p,id);}
function mediaAccessible(p,id,api,s){const it=mediaOwn(p.gearItems,id);return it?.spellMedia&&api.accessible(s,p,id)?it:null;}
const mediaIdle=(p,api,s)=>api.allowed(s,p)!==false&&!p.elementalChannel;
function mediaRecord(s,p,a,api){
 const kind={scroll:'spellScroll',card:'spellCard',parchment:'parchmentRoll'}[a.media];if(!kind)return mediaBad('Choose paper, card, or parchment.');
 const cap=mediaCapacity(p,kind),row=mediaRecipe(p,a,cap);if(!row)return mediaBad('Choose a learned spell within this medium’s '+cap+'-second inscription limit.');
 if(kind==='parchmentRoll'){
  const it=mediaAccessible(p,a.id,api,s);if(it?.kind!==kind)return mediaBad('Choose your roll of parchment.');
  const data=it.spellMedia;if(data.entries.length>=10)return mediaBad('This roll already holds ten spells.');
  row.id='m'+(++s.serial);data.entries.push(row);data.selectedId=row.id;
  return mediaOk(row.name+' recorded in your parchment.',{id:row.id});
 }
 if(kind==='spellCard'&&a.drop!=null){
  return api.inscribeGroundCard?.(s,p,a.drop,row)??mediaBad('That card is no longer within reach.');
 }
 if(kind==='spellCard'&&a.id!=null){
  const it=mediaAccessible(p,a.id,api,s);
  if(it?.kind!=='spellCard'||Object.values(p.gearEquipped??{}).includes(it.id)||Object.values(p.carriedSlots??{}).some(x=>x.gear===it.id))return mediaBad('Choose a loose card in your inventory.');
  const revised=restoreSpellMediaGear(it.id,{kind:'spellCard',spellMedia:{entries:[{...row,id:it.id}]}});
  if(!revised||!api.rewriteCard?.(s,p,it,revised))return mediaBad('Make room for the new inscription in its inventory.');
  return mediaOk(row.name+' recorded on the same card.',{id:it.id});
 }
 const it=makeSpellMediaGear(s,kind,row),blank=kind==='spellScroll'?'paper':'blankSpellCard';
 if(!it||!api.inscribe(s,p,blank,it))return mediaBad('Bring the blank writing material and make room for the finished spell.');
 return mediaOk(row.name+' recorded.',{id:it.id});
}
export function spellMediaAction(s,p,a,api){
 const e=spellMediaEquipped(p,api);
 if(a.op==='aim'){if(!p.elementalChannel?.media)return mediaBad('No stored spell is channeling.');return api.aim(s,p,a);}
 if(a.op==='interrupt'){
  if(p.spellMediaDraw)delete p.spellMediaDraw.sequence;
  return p.elementalChannel?.media?api.interrupt(s,p):mediaOk('Queued casting stopped.');
 }
 if(!mediaIdle(p,api,s))return mediaBad('Finish your current action before handling writing media.');
 if(a.op==='bind'){
  if(!['spellDeck','parchmentRoll'].includes(a.kind))return mediaBad('Choose an empty deck or roll.');
  const it=makeSpellMediaGear(s,a.kind);
  return it&&api.inscribe(s,p,a.kind,it)?mediaOk(it.name+' opened.',{id:it.id}):mediaBad('Bring the crafted item and make room first.');
 }
 if(a.op==='record')return mediaRecord(s,p,a,api);
 if(a.op==='equip'||a.op==='unequip'){
  const it=mediaAccessible(p,a.id,api,s);
  if(!it||it.kind==='spellCard')return mediaBad('Choose your scroll, deck or roll of parchment.');
  const result=a.op==='equip'?api.equip(s,p,it,a.slot):api.unequip(s,p,it);
  if(result.ok)mediaDrawState(p,spellMediaEquipped(p,api),s,api);
  return result;
 }
 if(['select','reorder','deckAdd','deckRemove'].includes(a.op)){
  const it=mediaAccessible(p,a.id,api,s);if(!it)return mediaBad('Choose your own writing medium.');
  const data=it.spellMedia,rows=it.kind==='spellDeck'?data.cards:data.entries;
  if(p.spellMediaDraw?.deckId===it.id&&p.spellMediaDraw.sequence)return mediaBad('Wait for the queued cards to finish.');
  if(a.op==='select'){
   if(!rows.some(r=>r.id===a.entryId))return mediaBad('That inscription no longer exists.');
   data.selectedId=a.entryId;return mediaOk();
  }
  if(a.op==='reorder'){
   if(!Number.isInteger(a.index)||a.index<0||a.index>=rows.length)return mediaBad('Choose a valid priority.');
   const index=rows.findIndex(r=>r.id===a.entryId);if(index<0)return mediaBad('That inscription no longer exists.');
   rows.splice(a.index,0,rows.splice(index,1)[0]);return mediaOk();
  }
  if(it.kind!=='spellDeck')return mediaBad('Choose your deck.');
  if(a.op==='deckAdd'){
   const card=mediaAccessible(p,a.cardId,api,s);
   if(card?.kind!=='spellCard'||Object.values(p.gearEquipped??{}).includes(card.id)||Object.values(p.carriedSlots??{}).some(x=>x.gear===card.id)||rows.length>=spellMediaLimits(p).deck)return mediaBad('Choose a loose spell card and a deck with room.');
   if(rows.some(r=>r.id===card.id))return mediaBad('This card is already in the deck.');
   mediaDelete(p,card.id,api,s);rows.push({...card.spellMedia.entries[0],id:card.id});return mediaOk('Card added to the deck.');
  }
  const index=rows.findIndex(r=>r.id===a.cardId);
  if(index<0)return mediaBad('That card is no longer in the deck.');
  const row=rows[index],card=restoreSpellMediaGear(row.id,{kind:'spellCard',spellMedia:{entries:[row]}});
  if(!card||!api.receive(s,p,card))return mediaBad('Make room in your inventory before removing a card.');
  rows.splice(index,1);mediaDrawState(p,e,s,api);return mediaOk('Card taken out of the deck.');
 }
 if(!e||!e.free)return mediaBad('Equip one writing medium and leave the other hand free.');
 const d=mediaDrawState(p,e,s,api);
 if(a.op==='selectCard'){
  if(!d?.held.includes(a.entryId))return mediaBad('That card is not drawn.');
  d.selectedId=a.entryId;return mediaOk();
 }
 if(a.op==='queue'){
  if(!d||d.sequence)return mediaBad('Hold a deck and wait for the current sequence.');
  const id=a.entryId??d.selectedId;
  if(!id||!d.held.includes(id))return mediaBad('Draw a card before queueing it.');
  if(!d.queued.includes(id))d.queued.push(id);
  d.selectedId=d.held.find(r=>!d.queued.includes(r))??id;
  return mediaOk('Card queued.');
 }
 if(a.op==='cast'){
  if(e.kind==='spellDeck'){
   if(!d||d.sequence||!d.queued.length)return mediaBad('Queue one or more drawn cards first.');
   d.sequence={ids:[...d.queued],aim:api.castAim(p,a),next:s.time};spellMediaTick(s,p,api);
   return mediaOk('Casting queued cards.');
  }
  const row=mediaFind(e.item,e.item.spellMedia.selectedId);
  if(!row)return mediaBad('Choose an inscription first.');
  return api.start(s,p,e,row,a,false);
 }
 return mediaBad('Choose a valid spell media action.');
}
export function spellMediaChannelEntry(p,c,api){
 const e=spellMediaEquipped(p,api);
 if(!e||!e.free||e.id!==c.media?.itemId||e.kind!==c.media.kind)return null;
 const row=e.kind==='spellDeck'?e.item.spellMedia.cards.find(x=>x.id===c.media.entryId&&p.spellMediaDraw?.held.includes(x.id)):mediaFind(e.item,c.media.entryId);
 return row&&row.duration===c.limit&&row.elements.join('')===c.elements.join('')&&row.defensive===!!c.defensive?row:null;
}
export function spellMediaComplete(s,p,c,row,api){
 const e=spellMediaEquipped(p,api);
 if(!e||!spellMediaChannelEntry(p,c,api))return false;
 const item=e.item,data=item.spellMedia,kind=e.kind;
 const inkOnly=kind==='parchmentRoll'||kind==='spellDeck'&&!row.offensive;
 if(kind==='spellScroll')mediaDelete(p,item.id,api,s);
 else if(kind==='parchmentRoll'){
  data.entries=data.entries.filter(r=>r.id!==row.id);data.selectedId=data.entries[0]?.id??null;
 }else{
  data.cards=data.cards.filter(r=>r.id!==row.id);
  const d=p.spellMediaDraw;
  d.held=d.held.filter(id=>id!==row.id);p.spellMediaHand=d.held.length;d.queued=d.queued.filter(id=>id!==row.id);
  if(d.sequence)d.sequence.ids=d.sequence.ids.filter(id=>id!==row.id);
  if(!row.offensive)api.returnBlank(s,p);
  d.nextDraw=s.time+spellMediaLimits(p).drawSeconds*api.wallRate;
 }
 p.spellMediaLast={serial:++s.serial,kind,name:row.name,entryId:row.id,offensive:row.offensive,inkOnly,at:s.time};
 api.burn(s,p,c,row,inkOnly);
 return true;
}
export function spellMediaTick(s,p,api){
 if(!p.spellMediaDraw&&!SPELL_MEDIA_KINDS.includes(p.weapon)&&!SPELL_MEDIA_KINDS.includes(p.auxWeapon))return;
 if(!p.hp||p.hp<=0||p.dead||p.offline||p.ghost||p.rescue){delete p.spellMediaDraw;p.spellMediaHand=0;return;}
 const e=spellMediaEquipped(p,api),d=mediaDrawState(p,e,s,api);if(!d)return;
 const limits=spellMediaLimits(p),cards=e.item.spellMedia.cards,remaining=cards.filter(r=>!d.held.includes(r.id)).length;
 if(!d.sequence&&!p.elementalChannel&&d.held.length<limits.hand&&remaining&&d.nextDraw<=s.time){
  d.held.push(cards.find(r=>!d.held.includes(r.id)).id);d.selectedId??=d.held.at(-1);
  d.nextDraw=s.time+limits.drawSeconds*api.wallRate;
 }
 const stock=cards.length-d.held.length,warning=stock===0?'empty':stock<=3?'low':null;
 if(warning&&d.warn!==warning)api.thought(s,p,warning==='empty'?'My spell deck is empty.':'My spell deck is running low.');
 d.warn=warning;p.spellMediaHand=d.held.length;
 if(!d.sequence)return;
 if(d.sequence.ids.length===0){delete d.sequence;return;}
 if(p.elementalChannel||d.sequence.next>s.time)return;
 if(!mediaIdle(p,api,s)){delete d.sequence;return;}
 const id=d.sequence.ids[0],row=cards.find(x=>x.id===id&&d.held.includes(id));
 if(!row){d.sequence.ids.shift();d.sequence.next=s.time+limits.castSeconds*api.wallRate;return;}
 const seq=d.sequence,res=api.start(s,p,e,row,{castAim:seq.aim},true);
 if(!res.ok){delete d.sequence;api.thought(s,p,res.message);return;}
 if(d.sequence)d.sequence.next=s.time+limits.castSeconds*api.wallRate;
}
export function spellMediaView(s,p,api){
 if(!p)return null;
 const equipped=spellMediaEquipped(p,api),d=p.spellMediaDraw?.deckId===equipped?.id?p.spellMediaDraw:null,
  items=Object.values(p.gearItems??{}).filter(g=>g.spellMedia).map(g=>({id:g.id,kind:g.kind,name:g.name??mediaNames[g.kind],...g.spellMedia}));
 const limits=spellMediaLimits(p),blank=api.inventory(s,p),known=items.length||blank.paper||blank.blankSpellCard||blank.parchmentRoll||blank.spellDeck?mediaRecipes(p,Math.max(40,limits.cardSeconds)):[];
 const c=p.elementalChannel;
 return {items,equipped:equipped?{id:equipped.id,kind:equipped.kind,slot:equipped.slot,free:equipped.free}:null,
  held:equipped&&d?d.held.map(id=>equipped.item.spellMedia.cards.find(r=>r.id===id)).filter(Boolean):[],queued:[...(d?.queued??[])],selectedCard:d?.selectedId??null,
  casting:c?.media?{kind:c.media.kind,name:c.name,duration:c.limit,fundedSeconds:c.fundedSeconds}:d?.sequence?{kind:'spellDeck',name:'Queued cards',duration:0,fundedSeconds:0}:null,
  limits,blank,known,last:p.spellMediaLast??null,notice:p.spellMediaNotice??null};
}
