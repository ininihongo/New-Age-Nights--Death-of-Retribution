// Wizard scrolls are individual gear objects. A public store's finite scroll
// shelf is the actual inventory which market vendors can offer and transfer.
import {mediaRecipe,mediaRecipes,makeSpellMediaGear,restoreSpellMediaGear,mediaCapacity} from './spell-media.mjs';
import {civicRankSpecial,civicRankLevel} from './civic-ranks.mjs';
import {civicPublicSupply,civicPublicMarket} from './civic-growth.mjs';

const wizardShelfLimit=12,wizardTownLimit=18;
const wizardInt=(n,d=0)=>Number.isSafeInteger(n)&&n>=0?n:d;
const wizardResult=(ok,message,extra={})=>({ok,message,...extra});
const wizardHash=value=>{let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const wizardGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const wizardKnownCache=new WeakMap();
const wizardKey=row=>[row.proceduralId??'',row.elements?.join('')??'',row.duration,!!row.defensive].join(':');

// Most NPCs advance via civilian/military rank, not the player's XP counter.
// Each earned Intelligence investment represents real training; expertise
// from finished building studies distinguishes veteran academic mages.
export function wizardScribingProfile(n){
 const invested=civicRankSpecial(n,'intelligence');
 const study=Math.min(3,Math.floor(wizardInt(n?.studyExperience)/2));
 const intelligence=Math.max(1,wizardInt(n?.stats?.intelligence,1),1+6*invested+study);
 return {...n,stats:{...n?.stats,intelligence}};
}
export function wizardKnownRecipes(n,maxSeconds=20){
 const profile=wizardScribingProfile(n),stamp=[profile.stats.intelligence,n.talentSeed,n.id,
  civicRankLevel(n),Array.isArray(n.elementalKnown)?n.elementalKnown.join(''):'intrinsic',maxSeconds,JSON.stringify(n.stats??{})].join(':');
 const prior=wizardKnownCache.get(n);
 if(prior?.stamp===stamp&&prior.picks===n.specialPicks)return prior.rows;
 // Use the media core's real recipe validator: no invented mastery, no
 // inaccessible elements, no spell above the physical 20-second medium.
 const available=mediaRecipes(profile,maxSeconds).filter(r=>r.elements?.length&&r.duration>=0);
 const rows=[],used=new Set();
 const put=r=>{if(r&&!used.has(wizardKey(r))){rows.push(r);used.add(wizardKey(r));}};
 const preference=wizardHash(n.talentSeed??n.id??'wizard')%4,letters=['E','A','F','W'],first=letters[preference];
 for(let tier=1;tier<=5;tier++){
  const candidates=available.filter(r=>r.tier===tier&&!r.proceduralId);
  if(!candidates.length)continue;
  const order=candidates.slice().sort((a,b)=>(Number(!a.elements.includes(first))-Number(!b.elements.includes(first)))||
   (wizardHash((n.talentSeed??n.id)+':'+wizardKey(a))-wizardHash((n.talentSeed??n.id)+':'+wizardKey(b))));
  put(order[0]);if(maxSeconds>20&&tier===5)put(candidates.slice().sort((a,b)=>b.duration-a.duration||wizardHash(wizardKey(a))-wizardHash(wizardKey(b)))[0]);
  // The mage also knows one single-element cantrip at the beginner tier.
  // This keeps small cards usable even when their favored spell is a composite.
  if(tier<=2)put(order.find(r=>r.elements.length===1));
  // Advanced practitioners choose a second recipe at their current tier,
  // including combinations or a defensive inscription when actually known.
  if(tier>1&&profile.stats.intelligence>=tier*5){
   const second=order.find(r=>wizardKey(r)!==wizardKey(order[0])&&r.elements.length!==order[0].elements.length)??order[1];
   put(second);
   if(tier===2&&wizardHash(n.id)%3===0)put(mediaRecipe(profile,{...order[0],defensive:true},20));
  }
 }
 for(const r of available)if(r.proceduralId)put(r);
 wizardKnownCache.set(n,{stamp,picks:n.specialPicks,rows});
 return rows;
}
const wizardMediumKeys={spellScroll:'paper',spellCard:'blankSpellCard',parchmentRoll:'parchmentRoll'};
const wizardMediumLimit=(n,medium)=>mediaCapacity(wizardScribingProfile(n),medium);
const wizardValidScroll=g=>Object.hasOwn(wizardMediumKeys,g?.kind)&&g.durability>0&&g.id&&
 Array.isArray(g.spellMedia?.entries)&&g.spellMedia.entries.length>0&&g.spellMedia.entries.length<=(g.kind==='parchmentRoll'?10:1);
const wizardStoreValid=(b,flag)=>civicPublicSupply(b,flag,'store');
function wizardStoreRows(b){
 return Object.values(b?.spellMediaStock??{}).filter(wizardValidScroll);
}
function wizardStores(s,flag){
 if(typeof flag!=='string'||!flag)return [];
 return Object.values(s.buildings??{}).filter(b=>wizardStoreValid(b,flag));
}
function wizardPublicTownRows(stores){
 return stores.flatMap(store=>wizardStoreRows(store).map(gear=>({store,gear})));
}
export function wizardSpellPrice(g){
 const rows=g?.spellMedia?.entries??[];
 return (g?.kind==='parchmentRoll'?8:g?.kind==='spellCard'?2:5)+rows.reduce((total,row)=>total+
  Math.max(1,wizardInt(row?.tier,1))*8+Math.ceil(Math.max(0,wizardInt(row?.duration))/2)+
  (row?.elements?.length??0)*3+(row?.defensive?3:0)+(row?.proceduralId?12:0),0);
}
function wizardVendorReady(s,n,p){
 const q=n?.civicStall,f=s.buildings?.[n?.flag],work=s.buildings?.[n?.job];
 // Same public stall rules as civic-economy's scalar goods. No private
 // business, merchant at home, other district or elevated room may sell.
 const publicWorker=work?.type!=='market'||civicPublicMarket(work,n.flag);
 const publicSlot=!f?.marketZone?.advisor||!q?.counter&&civicPublicMarket(work,f.id)&&
  f.marketZone?.slots?.some(a=>wizardGap(a,q)<.05);
 return !!(s.localDialogue&&n?.hp>0&&q?.phase==='open'&&f?.hp>0&&publicWorker&&publicSlot&&
  (q.flag==null||q.flag===n.flag)&&p?.hp>0&&!p.ghost&&!p.offline&&!p.rescue&&
  wizardGap(p,n)<=2.4&&wizardGap(p,q)<=2.55&&
  (p.inside??null)===(q.counter??null)&&(n.inside??null)===(q.counter??null)&&
  (!q.counter||s.buildings[q.counter]?.hp>0&&!Math.round(p.houseHeight??0)&&!Math.round(n.houseHeight??0)));
}
export function wizardVendorStock(s,p,n){
 if(s.wizardMarketView)return s.wizardMarketView[n?.id]??[];
 if(!wizardVendorReady(s,n,p))return [];
 return wizardPublicTownRows(wizardStores(s,n.flag)).map(({gear,store})=>{
  const r=gear.spellMedia.entries[0];
  return {id:gear.id,store:store.id,name:gear.name,kind:gear.kind,tier:r.tier,duration:r.duration,
   elements:r.elements,offensive:r.offensive,price:wizardSpellPrice(gear),
   ...(gear.kind==='parchmentRoll'?{spells:gear.spellMedia.entries.map(v=>({name:v.name,tier:v.tier,duration:v.duration}))}:{})};
 }).sort((a,b)=>a.tier-b.tier||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export function buyWizardScroll(s,p,n,a,api){
 if(!wizardVendorReady(s,n,p)||!api.canSpeak(s,p,n)||!api.canTrade(s,p,n))
  return wizardResult(false,'Speak to a working market vendor at their stall.');
 const store=s.buildings?.[a.store],gear=wizardStoreValid(store,n.flag)&&Object.hasOwn(store.spellMediaStock??{},a.gear)?
  store.spellMediaStock[a.gear]:null;
 // Reconstruct the exact recorded recipe, never accept client spell data.
 if(!wizardValidScroll(gear)||gear.id!==a.gear||!restoreSpellMediaGear(gear.id,gear))
  return wizardResult(false,'That particular scroll is no longer on the settlement shelf.');
 const price=wizardSpellPrice(gear),till=n.civicStall.till??={};
 if(a.quote!==price)return wizardResult(false,'The price changed; review the scroll shelf.');
 if(wizardInt(p.pack?.gold)<price)return wizardResult(false,'You need '+price+' gold.');
 if(!Number.isSafeInteger(wizardInt(till.gold)+price))return wizardResult(false,'That vendor cannot take more gold.');
 if(Object.hasOwn(p.gearItems??{},gear.id)||Object.keys(p.gearItems??{}).length>=100||!api.canReceive(s,p,gear))
  return wizardResult(false,'Make room for this individual spell scroll first.');
 // Synchronous authority: all checks complete, then exactly one object
 // moves. Gold accounting stays with the existing vendor till settlement.
 delete store.spellMediaStock[gear.id];(p.gearItems??={})[gear.id]=gear;
 api.pay(p.pack,price);till.gold=wizardInt(till.gold)+price;
 api.sale(s,n,price);api.report?.(s,p,n,gear,price);
 return wizardResult(true,'Bought '+gear.name+' for '+price+' gold.',{gear:gear.id});
}
const wizardRetry=(s,n,seconds=10)=>{delete n.wizardScribe;n.wizardScribeCheck=s.time+seconds;};
function wizardAvailableStore(stores,near){
 return stores.filter(b=>wizardStoreRows(b).length<wizardShelfLimit).sort((a,b)=>wizardGap(a,near)-wizardGap(b,near))[0]??null;
}
function wizardChooseRecipe(n,stores,medium){
 const cap=wizardMediumLimit(n,medium),rows=wizardKnownRecipes(n,cap).filter(r=>r.duration<=cap),stock=wizardPublicTownRows(stores);
 // One personal school may have several distinct spells, but two copies
 // of a recipe are enough on a finite shelf until a customer buys them.
 const wanted=rows.filter(r=>stock.filter(({gear})=>gear.kind===medium&&gear.spellMedia.entries.some(e=>wizardKey(e)===wizardKey(r))).length<2);
 if(!wanted.length)return null;
 const cursor=wizardInt(n.wizardScribed);
 const rotated=wanted.slice(cursor%wanted.length).concat(wanted.slice(0,cursor%wanted.length));
 return rotated.slice(0,medium==='parchmentRoll'?Math.min(4,1+Math.floor(wizardScribingProfile(n).stats.intelligence/5)):1);
}
// Call only from an eligible mage's existing work schedule. Idle retries
// are throttled, no all-population or world-wide per-frame query is needed.
// Physical paper remains in the NPC pack until the successful write;
// a scroll stays with its carrier until a store handoff succeeds.
export function tickWizardScribe(s,n,dt,api){
 let job=n.wizardScribe;
 if(!job&&(n.wizardScribeCheck??0)>s.time)return false;
 const stores=api.stores(s,n),workshop=api.workshop(s,n);
 if(!job){
  n.wizardScribeCheck=s.time+8;
  if(wizardPublicTownRows(stores).length>=wizardTownLimit)return false;
  const dest=wizardAvailableStore(stores,n);
  const personal=!dest,offers=(n.wizardOffers??[]).filter(id=>wizardValidScroll(n.gearItems?.[id])).slice(0,12);
  n.wizardOffers=offers;
  if(personal&&Object.values(n.gearItems??{}).some(wizardValidScroll))return false;
  if(dest&&offers.length){
   job=n.wizardScribe={phase:'deliver',gear:offers[0],medium:n.gearItems[offers[0]].kind,raw:wizardMediumKeys[n.gearItems[offers[0]].kind],
    dest:dest.id,flag:n.flag??null,until:s.time+180};
   return true;
  }
  // Unemployed/itinerant mages may write their own carried paper; only
  // resident mages can draw from an authorized public settlement depot.
  const kinds=['spellScroll','spellCard','parchmentRoll'],cursor=wizardInt(n.wizardScribed)%kinds.length;
  let choice;
  for(const medium of kinds.slice(cursor).concat(kinds.slice(0,cursor))){
   const raw=wizardMediumKeys[medium],carried=wizardInt(n.pack?.[raw]),source=carried?null:
    stores.filter(b=>api.free(s,b,raw)>=1).sort((a,b)=>wizardGap(n,a)-wizardGap(n,b))[0];
   if(!carried&&!source)continue;
   const recipes=wizardChooseRecipe(n,stores,medium);
   if(recipes?.length){choice={medium,raw,carried,source,recipes};break;}
  }
  if(!choice)return false;
  const {medium,raw,carried,source,recipes}=choice;
  job=n.wizardScribe={phase:carried?'write':'fetch',recipes,medium,raw,source:source?.id??null,
   dest:dest?.id??null,workshop:workshop?.id??null,flag:n.flag??null,
   remaining:recipes.reduce((total,recipe)=>total+5+recipe.tier*3+recipe.elements.length+(medium==='spellCard'?Math.max(0,recipe.duration-2)*.35:0),0),until:s.time+180};
 }
 if(job.flag!==(n.flag??null)||wizardMediumKeys[job.medium]!==job.raw||job.until<s.time){wizardRetry(s,n);return false;}
 if(job.phase==='fetch'){
  const src=stores.find(b=>b.id===job.source);
  if(!src||api.free(s,src,job.raw)<1){wizardRetry(s,n);return false;}
  if(!api.to(s,n,src,dt,false))return true;
  if(!api.takeBlank(s,n,src,job.raw)){wizardRetry(s,n);return false;}
  job.phase='write';job.until=s.time+180;return true;
 }
 if(job.phase==='write'){
  if(wizardInt(n.pack?.[job.raw])<1){wizardRetry(s,n);return false;}
  const profile=wizardScribingProfile(n);
  const rows=(job.recipes??[]).map(r=>mediaRecipe(profile,r,mediaCapacity(profile,job.medium)));
  if(!rows.length||rows.some(r=>!r)||rows.length>(job.medium==='parchmentRoll'?10:1)){wizardRetry(s,n);return false;}
  if(job.workshop&&workshop?.id!==job.workshop){wizardRetry(s,n);return false;}
  if(workshop&&!api.to(s,n,workshop,dt,true))return true;
  // A mage for whom the University is unavailable may use their real
  // scroll-writing materials elsewhere, but cannot advance a fake study.
  job.remaining=Math.max(0,job.remaining-dt*api.speed(s,n,workshop));
  api.pose?.(s,n,workshop??n);
  if(job.remaining>1e-7)return true;
  if(Object.keys(n.gearItems??{}).length>=100){wizardRetry(s,n);return false;}
  const gear=makeSpellMediaGear(s,job.medium,job.medium==='parchmentRoll'?null:rows[0]);
  if(gear&&job.medium==='parchmentRoll'){
   for(const row of rows)gear.spellMedia.entries.push({...row,id:'m'+(++s.serial)});
   gear.spellMedia.selectedId=gear.spellMedia.entries[0].id;
  }
  if(!gear||Object.hasOwn(n.gearItems??{},gear.id)){wizardRetry(s,n);return false;}
  api.useBlank(n,job.raw);
  (n.gearItems??={})[gear.id]=gear;n.wizardScribed=wizardInt(n.wizardScribed)+1;
  api.studied?.(s,n,gear);
  if(!job.dest){wizardRetry(s,n);return true;}
  n.wizardOffers=[...(n.wizardOffers??[]),gear.id].slice(-12);job.phase='deliver';job.gear=gear.id;job.until=s.time+180;return true;
 }
 if(job.phase==='deliver'){
  const gear=n.gearItems?.[job.gear];
  if(!wizardValidScroll(gear)){wizardRetry(s,n);return false;}
  const dest=stores.find(b=>b.id===job.dest&&wizardStoreRows(b).length<wizardShelfLimit)??wizardAvailableStore(stores,n);
  if(!dest||wizardPublicTownRows(stores).length>=wizardTownLimit){wizardRetry(s,n);return false;}
  job.dest=dest.id;
  if(!api.to(s,n,dest,dt,false))return true;
  // Never overwrite an existing ID even if a corrupted older save
  // refers to this very same writing. The carrier remains authoritative.
  if(Object.hasOwn(dest.spellMediaStock??{},gear.id)){wizardRetry(s,n);return false;}
  (dest.spellMediaStock??={})[gear.id]=gear;delete n.gearItems[gear.id];n.wizardOffers=(n.wizardOffers??[]).filter(id=>id!==gear.id);
  api.delivered?.(s,n,dest,gear);wizardRetry(s,n,12);return true;
 }
 wizardRetry(s,n);return false;
}
