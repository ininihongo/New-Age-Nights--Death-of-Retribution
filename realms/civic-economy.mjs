import {firstFoodItem,foodAmount,isEdibleFood} from './food-items.mjs';
import {territoryAt} from './territory.mjs';
import {civicTavernReserve,civicPublicSupply,civicPublicMarket} from './civic-growth.mjs';
import {priceAnyMarket,recordMarketTrade} from './market-pricing.mjs';
import {buildingLevel,buildingWorkRate} from './building-levels.mjs';
import {awardCivicLabor} from './civic-ranks.mjs';
import {INDUSTRY_ITEMS,INDUSTRY_RECIPES} from './industry.mjs';
import {DAY,realmCalendarTime,realmDayPhase,realmDayLength,realmSunHours,realmSunIsUp,cellKey,chunkAt,hash,wetPlacementTile,wetPlacementFootprint,nodeAt,roadTier,wallBlocks} from './world.mjs';
import {GEAR,HOUSING,JOBS,REALM_SPELLS,realmSoulScrollStock,display,itemPrice} from './rules.mjs';
import {bindMarketBag,stampMarketBag,withdrawMarketOrigin,receiveMarketOrigins,marketMadeAvailable,strictTownMarkets,townMarketPriceStock} from './shop.mjs';
import {GEAR_BLUEPRINTS,gearBuild,gearCommissionCost,generateGearPart,gearEquippedItem} from './gear.mjs';

const civicOk=message=>({ok:true,message});
const civicNo=message=>({ok:false,message});
const civicItems=['farmEgg','freshMilk','water','wood','fiber','stone','ore','crystal','seed','dirt',...new Set(Object.keys(INDUSTRY_ITEMS)),...Object.values(REALM_SPELLS).map(r=>r.scroll)];
const civForSale=new Set(civicItems);
export const TAVERN_MENU=Object.freeze({water:5,bread:7,stew:9,cheese:10,farmMeal:12,driedFruit:3,
 blackberry:3,salmonberry:3,huckleberry:4,serviceberry:3});
const civTavernItems=Object.keys(TAVERN_MENU);
const civGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const civCoins=(o,k='gold')=>k==='food'?foodAmount(o):Number.isSafeInteger(o?.[k])&&o[k]>0?o[k]:0;
const civEnsure=(o,k)=>o[k]??={};
const civClean=(o,k,n)=>n>0?o[k]=n:delete o[k];
const civIncrement=(o,k,n)=>civClean(o,k,civCoins(o,k)+n);
const civNearest=(rows,to)=>rows.reduce((winner,b)=>!winner||civGap(b,to)<civGap(winner,to)?b:winner,null);
function civMove(from,to,k,n,flag=null,freshAt=null){
 const amount=Math.min(civCoins(from,k),Math.max(0,Math.floor(n)));
 if(amount){const origins=withdrawMarketOrigin(from,k,amount,flag,freshAt);civIncrement(from,k,-amount);civIncrement(to,k,amount);receiveMarketOrigins(to,k,origins);}
 return amount;
}
const civByDay=s=>Math.floor(realmCalendarTime(s)/DAY);
const civDayPhase=s=>realmDayPhase(s);
const civDaylight=realmSunIsUp;
function civicShift(s){
 const phase=civDayPhase(s),sun=realmSunHours(s);
 return phase>=sun.sunrise&&phase<sun.sunset-6;
}
function civicAfterHours(s,phase=civDayPhase(s)){
 const sun=realmSunHours(s);
 return phase>=sun.sunset-5||phase<sun.sunrise;
}
// Town rates are properties of the banner, not of the realm or the client.
export const CIVIC_POLICY_FIELDS=Object.freeze({
 homeTax:{label:'Home property tax',unit:'gold per level / day',max:50,fallback:1},
 businessTax:{label:'Business property tax',unit:'gold per level / day',max:100,fallback:2},
 smithLevy:{label:'Blacksmith sales tax',unit:'% of sales',max:100,fallback:25},
 tavernLevy:{label:'Tavern sales tax',unit:'% of sales',max:100,fallback:25},
 vendorCommission:{label:'Market-stall commission',unit:'% of items sold, in gold',max:100,fallback:25}
});
const civValidRate=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const civTownRate=(f,k)=>{
 const value=f?.civicPolicy?.[k],{max,fallback}=CIVIC_POLICY_FIELDS[k];
 return civValidRate(value,0,max)?value:fallback;
};
export function civicTownPolicy(f){
 return Object.fromEntries(Object.keys(CIVIC_POLICY_FIELDS).map(k=>[k,civTownRate(f,k)]));
}
const civTaxFlag=f=>f?.type==='flag'&&f.hp>0&&!f.estateUnclaimed;
const civPlayerTaxKey=p=>p&&Number.isSafeInteger(p.role)&&p.role>=2?p.role+':'+(p.life??0):null;
export function civicTaxBalance(s,p,f){
 const key=civPlayerTaxKey(p);
 return key&&f?civCoins(s.civicTaxBills?.[f.id],key):0;
}
export function civicTaxBillView(s,p){
 const key=civPlayerTaxKey(p);
 if(!key)return {};
 return Object.fromEntries(Object.entries(s.civicTaxBills??{}).flatMap(([flag,bills])=>
  civCoins(bills,key)?[[flag,{[key]:bills[key]}]]:[]));
}
export function civicTaxForBuilding(s,b){
 const f=s.buildings?.[b?.flag];
 if(!civTaxFlag(f)||!b||b.hp<=0||b.buried||b.fieldCamp)return 0;
 const kind=HOUSING.includes(b.type)?'homeTax':Object.hasOwn(JOBS,b.type)?'businessTax':null;
 return kind?civTownRate(f,kind)*buildingLevel(b):0;
}
export function tickCivicTaxes(s){
 if(!s.localDialogue||s.civicTaxVersion!==1)return;
 const day=civByDay(s),prior=s.civicTaxDay;
 // Existing realms start billing after the next full date boundary, with
 // no retroactive charge on installing the patch or checking the ledger.
 if(!Number.isSafeInteger(prior)){s.civicTaxDay=day;return;}
 if(day<=prior)return;
 s.civicTaxDay=day;
 const current=new Set(Object.values(s.players??{}).map(civPlayerTaxKey).filter(Boolean));
 for(const [flag,bills] of Object.entries(s.civicTaxBills??{})){
  if(!civTaxFlag(s.buildings[flag])){delete s.civicTaxBills[flag];continue;}
  for(const key of Object.keys(bills))if(!current.has(key))delete bills[key];
  if(!Object.keys(bills).length)delete s.civicTaxBills[flag];
 }
 for(const b of Object.values(s.buildings??{})){
  const role=b.claimedBy??(HOUSING.includes(b.type)?b.reservedHome:null);
  if(!Number.isSafeInteger(role)||role<2)continue;
  const p=s.players[role],key=civPlayerTaxKey(p),tax=civicTaxForBuilding(s,b);
  if(!key||!tax||p.dead||p.runEnded||p.hp<=0&&!p.rescue&&!p.soulForm)continue;
  const ledger=civEnsure(civEnsure(s,'civicTaxBills'),b.flag);
  ledger[key]=Math.min(Number.MAX_SAFE_INTEGER,civCoins(ledger,key)+tax*(day-prior));
 }
}
export function changeCivicTownPolicy(s,f,patch){
 if(s.civicTaxVersion!==1||!civTaxFlag(f)||!patch||typeof patch!=='object'||Array.isArray(patch))return civicNo('Choose valid settlement settings.');
 const fields=Object.entries(patch);
 if(!fields.length||fields.some(([k,v])=>!Object.hasOwn(CIVIC_POLICY_FIELDS,k)||!civValidRate(v,0,CIVIC_POLICY_FIELDS[k].max)))
  return civicNo('Use whole numbers within the ranges shown. No settings were changed.');
 tickCivicTaxes(s); // Collect earlier dates under the prior policy.
 f.civicPolicy={...civicTownPolicy(f),...patch};
 return civicOk('Settlement policies saved.');
}
export function payCivicPropertyTaxes(s,p,bank,h){
 const f=s.buildings?.[bank?.flag],key=civPlayerTaxKey(p);
 if(!s.localDialogue||s.civicTaxVersion!==1||!civTaxFlag(f)||bank.type!=='bank'||bank.hp<=0||bank.buried||!key)return civicNo('Visit an open settlement bank to pay its taxes.');
 tickCivicTaxes(s);
 const due=civicTaxBalance(s,p,f);
 if(!due)return civicNo('You do not owe property taxes to this settlement.');
 const amount=civMove(p.pack,civEnsure(bank,'stock'),'gold',due);
 if(!amount)return civicNo('There is no gold in your pack to pay the balance.');
 civClean(s.civicTaxBills[f.id],key,due-amount);
 civSaleNote(s,h,'bank.property_tax_payment',{town:f.id,bank:bank.id,amount});
 return civicOk('Paid '+amount+' gold in property taxes.'+(amount<due?' '+(due-amount)+' gold remains due.':' Your account is up to date.'));
}
const civValidId=(o,k)=>typeof k==='string'&&o&&Object.hasOwn(o,k)?o[k]:null;
// Mail, food and coins in a resident’s personal pack are not work freight.
const civCountPackLoad=pack=>Object.keys(pack??{}).some(k=>!['gold','water'].includes(k)&&!isEdibleFood(k)&&civCoins(pack,k)>0);
const civStalled=(n)=>n?.civicStall?.phase==='open';

export function civicWork(s,n,units=1){
 if(!s.localDialogue||!n||!Number.isSafeInteger(units)||units<=0)return 0;
 const c=civEnsure(n,'civic');const cap=Number.MAX_SAFE_INTEGER;
 c.payDue=Math.min(cap,(c.payDue??0)+units);
 if(s.royalRealms===1)awardCivicLabor(s,n,units);
 return c.payDue;
}
export function civicEat(s,n){
 if(!s.localDialogue)return false;
 const purse=civicPurse(n);
 const food=civCoins(n.householdGoods,'food')?n.householdGoods:purse;
 const water=civCoins(n.householdGoods,'water')?n.householdGoods:purse;
 if(!civCoins(food,'food')||!civCoins(water,'water'))return false;
 civIncrement(food,firstFoodItem(food),-1);civIncrement(water,'water',-1);
 n.mealUntil=s.time+realmDayLength(s);return true;
}

function civOrient(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function civOnEdge(a,b,c){
 return Math.abs(civOrient(a,b,c))<1e-7&&Math.min(a.x,b.x)-1e-7<=c.x&&c.x<=Math.max(a.x,b.x)+1e-7&&Math.min(a.y,b.y)-1e-7<=c.y&&c.y<=Math.max(a.y,b.y)+1e-7;
}
function civIntersects(a,b,c,d){
 const a1=civOrient(a,b,c),a2=civOrient(a,b,d),b1=civOrient(c,d,a),b2=civOrient(c,d,b);
 return a1*a2<0&&b1*b2<0||civOnEdge(a,b,c)||civOnEdge(a,b,d)||civOnEdge(c,d,a)||civOnEdge(c,d,b);
}
export function insideMarketZone(points,x,y){
 const test={x,y};let inside=false;
 for(let j=points.length-1,i=0;i<points.length;j=i++){
  const a=points[j],b=points[i];
  if(civOnEdge(a,b,test))return true;
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
const civOwns=(s,f,x,y)=>territoryAt(s,x,y)===f.id;
function civStallGround(s,x,y,places){
 const i=Math.floor(x),j=Math.floor(y);
 return !wetPlacementFootprint(s,x,y,.75)&&[null,undefined,'clear'].includes(nodeAt(s,i,j))&&!roadTier(s,i,j)&&!wallBlocks(s,x,y,.8)&&
  !places.some(b=>civGap({x,y},b)<(b.radius??1)+.95);
}
export function defineMarketZone(s,p,id,input,canBuild=null){
 const f=civValidId(s.buildings,id);
 if(!s.localDialogue||!f||f.type!=='flag'||f.generated||f.hp<=0||!(canBuild?canBuild(s,p,f):(f.owner??2)===p.role)||p.ghost||p.hp<=0||civGap(f,p)>8)
  return civicNo('Stand at your own claim banner to mark a market zone.');
 const zone=civMarketLayout(s,f,input);
 if(!zone.slots)return zone;
 if(Object.values(s.playerMarketShifts??{}).some(q=>q.flag===f.id&&q.open)||Object.values(s.people).some(n=>n.flag===f.id&&n.civicStall))return civicNo('Wait for current merchants to pack up and settle their tills before moving the market.');
 f.marketZone=zone;
 return civicOk('Market zone marked with '+zone.slots.length+' stall '+(zone.slots.length===1?'space.':'spaces.'));
}
function civMarketLayout(s,f,input,check=null){
 if(!Array.isArray(input)||input.length<3||input.length>12)return civicNo('Place between three and twelve flags to mark the market.');
 const points=[];
 for(const o of input){
  if(!o||typeof o.x!=='number'||typeof o.y!=='number'||!Number.isFinite(o.x+o.y))return civicNo('Choose valid flag positions.');
  const q=s.floatObjects===1?{x:o.x,y:o.y}:{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5};
  if(wetPlacementTile(s,q.x,q.y)||!civOwns(s,f,q.x,q.y)||civGap(q,f)>18||points.some(a=>civGap(q,a)<.9))
   return civicNo('Use separate flags on claimed tiles within 18 tiles of the banner.');
  points.push(q);
 }
 let area=0;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  area+=a.x*b.y-b.x*a.y;
  for(let j=0;j<i-1;j++){
   if(j===0&&i===points.length-1)continue;
   if(civIntersects(a,b,points[j],points[j+1]))return civicNo('The market boundary crosses itself. Walk its perimeter in order.');
  }
 }
 if(Math.abs(area)<12||Math.abs(area)>280)return civicNo('Mark an area between 6 and 140 square tiles.');
 const l=Math.min(...points.map(a=>a.x)),r=Math.max(...points.map(a=>a.x)),t=Math.min(...points.map(a=>a.y)),b=Math.max(...points.map(a=>a.y));
 const candidates=[],places=check?.places??Object.values(s.buildings).filter(o=>o.hp>0&&!o.buried);
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  if(!insideMarketZone(points,x,y))continue;
  if(!civOwns(s,f,x,y))return civicNo('The whole market must be within your claim.');
  if(civStallGround(s,x,y,places)&&(!check?.clear||check.clear(x,y)))candidates.push({x,y});
 }
 // A single dry tile on a flag line isn't enough to hold a tent.
 const inset=candidates.filter(({x,y})=>[[.65,0],[-.65,0],[0,.65],[0,-.65]].every(([u,v])=>insideMarketZone(points,x+u,y+v)));
 if(!inset.length)return civicNo('Leave clear, dry room inside the flags for at least one stall.');
 const center={x:(l+r)/2,y:(t+b)/2},slots=[];
 for(const point of inset.sort((a,b)=>civGap(a,center)-civGap(b,center))){
  if(slots.every(a=>civGap(a,point)>=2.4))slots.push(point);
  if(slots.length>=6)break;
 }
 return {points,slots};
}

const civAdvisorAt=(s,f,n)=>n&&f?.generated&&f.type==='flag'&&f.hp>0&&!f.estateUnclaimed&&f.advisor===n?.id&&
 n.flag===f.id&&n.advisor&&n.hp>0&&!n.dead&&!n.ghost&&!n.party&&!n.unit&&!n.watch;
const civMarketBox=(x,y,r)=>{
 const left=Math.floor(x)+.5-r,north=Math.floor(y)+.5-r;
 return [{x:left,y:north},{x:left+2*r,y:north},{x:left+2*r,y:north+2*r},{x:left,y:north+2*r}];
};
// Check only a bounded portion of the public market neighborhood at a time.
export function civicAdvisorMarketPlan(s,f,n,market,depot,step=0,clear=null){
 if(!civAdvisorAt(s,f,n)||f.marketZone||!civicPublicMarket(market,f.id)||!civicPublicSupply(depot,f.id,'store'))return null;
 const places=Object.values(s.buildings).filter(b=>b.hp>0&&!b.buried&&civGap(b,f)<24+(b.radius??0));
 const points=[];
 for(const anchor of [market,f,depot]){
  for(let d=4;d<=13;d+=2)for(let i=0;i<12;i++){
   const angle=i*Math.PI/6+(d%3)*Math.PI/12, x=Math.floor(anchor.x+Math.cos(angle)*d)+.5,
    y=Math.floor(anchor.y+Math.sin(angle)*d)+.5;
   if(civGap({x,y},f)<=15)points.push({x,y});
  }
 }
 const unique=[...new Map(points.map(q=>[q.x+','+q.y,q])).values()];
 unique.sort((a,b)=>civGap(a,market)+civGap(a,depot)*.28-civGap(b,market)-civGap(b,depot)*.28||a.x-b.x||a.y-b.y);
 const end=Math.min(step+10,unique.length);
 for(let i=step;i<end;i++)for(const r of [2,1.5]){
  const zone=civMarketLayout(s,f,civMarketBox(unique[i].x,unique[i].y,r),{clear,places});
  if(zone.slots)return {zone,stand:zone.slots[0],next:i+1,market:market.id,depot:depot.id};
 }
 return end<unique.length?{next:end}:null;
}
// The advisor must actually visit the site; stale plans cannot mark it from afar.
export function civicAdvisorMarkMarket(s,f,n,plan,clear=null){
 if(!civAdvisorAt(s,f,n)||f.marketZone||n.inside||!plan?.stand||civGap(n,plan.stand)>1.55||
  !civicPublicMarket(s.buildings[plan.market],f.id)||!civicPublicSupply(s.buildings[plan.depot],f.id,'store'))return false;
 const zone=civMarketLayout(s,f,plan.zone.points,{clear});
 if(!zone.slots)return false;
 f.marketZone={...zone,advisor:n.id,x:plan.stand.x,y:plan.stand.y};
 return true;
}

const civRealmCivicCache=new WeakMap();
function civDistrict(s,f){
 let c=civRealmCivicCache.get(s);
 if(!c||c.rev!==s.mapRevision||c.until<=s.time||c.from>s.time){
  c={from:s.time,until:s.time+.65,rev:s.mapRevision,districts:new Map()};
  const at=id=>{
   let r=c.districts.get(id);
   if(!r){r={pop:[],banks:[],stores:[],smiths:[],levies:[],places:[]};c.districts.set(id,r);}
   return r;
  };
  for(const b of Object.values(s.buildings))if(b.hp>0){
   if(!b.buried)at(b.flag??b.id).places.push(b);
   if(['bank','store','smith','tavern'].includes(b.type))at(b.flag)[b.type==='tavern'?'levies':b.type+'s'].push(b);
  }
  for(const n of Object.values(s.people))if(n.hp>0)at(n.flag).pop.push(n);
  civRealmCivicCache.set(s,c);
 }
 return c.districts.get(f.id)??{pop:[],banks:[],stores:[],smiths:[],levies:[],places:[]};
}
function civPriceOf(s,k,h,flag){
 const pricing=townMarketPriceStock(s,flag,k);
 return Math.max(1,Math.floor(h.price?.(s,k,'buy',flag,pricing)??(s.marketEconomy===1?priceAnyMarket(s,k,'buy',flag,pricing):itemPrice(k))));
}
export function civicRetailPrice(s,k,flag){return civPriceOf(s,k,{},flag);}
export function tavernPrice(s,b,k){return s.marketEconomy===1?civicRetailPrice(s,k,b.flag)+1:TAVERN_MENU[k];}
function staleCivicPrice(s,p,h,cost){
 return s.marketEconomy===1&&p.role&&Object.hasOwn(h,'quote')&&h.quote!==cost;
}
const civHandoff=(s,n,b,dt,h,inside=false,workRate=1)=>inside&&h.walkToWork?h.walkToWork(s,n,b,dt,2.85*workRate):h.walk(s,n,inside?b:h.atBuilding(b),dt,2.85*workRate);
const civSpendable=(s,b,k,h)=>{
 const available=civCoins(b.stock,k);
 return available?Math.min(available,Math.max(0,h.freeAt?.(s,b,k)??available)):0;
};
const civicDepotOffer=(s,b,k,h)=>Math.max(0,marketMadeAvailable(s,b,k)-Math.max(0,civCoins(b.stock,k)-civSpendable(s,b,k,h)));
export function civicStallQuantity(s,n,k){
 const q=n?.civicStall,f=s.buildings[n?.flag];
 const job=s.buildings[n?.job],publicWorker=job?.type!=='market'||civicPublicMarket(job,n.flag);
 const publicSlot=!f?.marketZone?.advisor||!q?.counter&&civicZoneSlot(f,q)&&civicPublicMarket(job,f.id);
 return publicWorker&&publicSlot&&q?.phase==='open'&&(q.flag==null||q.flag===n.flag)?marketMadeAvailable(s,q,k,n.flag):0;
}
const civAgeFuel=(s,n)=>n.home&&s.buildings[n.home]?.hp>0?s.buildings[n.home]:null;
const civSaleNote=(s,h,type,data)=>h.note?.(s,type,data);

export function civicMarketSale(s,n,gross,units=1){
 if(!s.localDialogue||!n?.civicStall||!Number.isSafeInteger(gross)||gross<=0)return;
 const q=n.civicStall;
 q.units=(q.units??0)+units;
}
export function civicSmithSale(s,b,gross){
 if(!s.localDialogue||b?.type!=='smith'||!Number.isSafeInteger(gross)||gross<1)return;
 civRecordLevy(s,b,gross);
}
function civRecordLevy(s,b,gross){
 const rate=civTownRate(s.buildings?.[b.flag],b.type==='smith'?'smithLevy':'tavernLevy');
 const tax=(b.civicTaxHundredths??((b.civicTaxRemainder??0)*25))+gross*rate;
 b.civicTaxHundredths=tax%100;delete b.civicTaxRemainder;
 b.civicTaxDue=(b.civicTaxDue??0)+Math.floor(tax/100);
}
export function buyTavernServing(s,p,b,k,h={}){
 if(!s.localDialogue||b?.type!=='tavern'||b.hp<=0||p.hp<=0||p.ghost||p.inside!==b.id||civGap(p,b)>b.radius+1||!Object.hasOwn(TAVERN_MENU,k))return civicNo('Enter a tavern and choose an item on the menu.');
 if(!civCoins(b.stock,k))return civicNo('The tavern is out of '+display(k).toLowerCase()+'.');
 const staff=civDistrict(s,s.buildings[b.flag]??{id:b.flag}).pop.some(n=>n.hp>0&&n.job===b.id&&n.inside===b.id&&!n.event&&!n.party&&!n.unit);
 if(!staff)return civicNo('The innkeeper is away. Try again after they return.');
 const cost=tavernPrice(s,b,k);
 if(staleCivicPrice(s,p,h,cost))return civicNo('The price changed. Reopen the menu to see the current price.');
 const purse=p.role?p.pack:(civCoins(p.civic?.purse)>=cost?p.civic.purse:p.pack);
 if(civCoins(purse)<cost)return civicNo('You need '+cost+' gold.');
 bindMarketBag(b);if(p.role)bindMarketBag(p,p.pack);
 civMove(purse,b.stock,'gold',cost);
 civMove(b.stock,p.role?p.pack:purse,k,1);
 civRecordLevy(s,b,cost);
 recordMarketTrade(s,b.flag,'buy',k,1);
 civSaleNote(s,h,'tavern.retail',{person:p.id,tavern:b.id,item:k,amount:cost,town:b.flag});
 return civicOk('Bought '+display(k).toLowerCase()+' for '+cost+' gold.');
}
const civTavernStockable=(s,b,st,k,h,m)=>{
 const spendable=civSpendable(s,st,k,h);
 if(!spendable||!s.buildings[b.flag]?.generated||k!=='water'&&!isEdibleFood(k))return spendable;
 const population=m.pop.filter(n=>n.settled&&!n.child&&!n.dead&&!n.ghost).length;
 const available=m.stores.reduce((sum,bin)=>sum+civSpendable(s,bin,k==='water'?'water':'food',h),0);
 return Math.min(spendable,Math.max(0,available-civicTavernReserve(population)));
};
function civTavernWork(s,n,b,dt,h,m){
 const c=civEnsure(n,'civic');
 if(c.tavernCargo&&c.tavernCargo.tavern!==b?.id){
  const old=s.buildings[c.tavernCargo.tavern];
  const dest=old?.hp>0?old:civNearest(m.stores,n);
  if(!dest)return false; // Keep carrying it until a valid depot exists.
  if(!civHandoff(s,n,dest,dt,h,dest.type==='tavern'))return true;
  bindMarketBag(c.tavernCargo,c.tavernCargo.goods);bindMarketBag(dest);
  for(const k of civTavernItems)civMove(c.tavernCargo.goods,dest.stock,k,civCoins(c.tavernCargo.goods,k));
  delete c.tavernCargo;return true;
 }
 if(b?.type!=='tavern'||b.hp<=0)return false;
 if(c.tavernCargo){
  bindMarketBag(c.tavernCargo,c.tavernCargo.goods);bindMarketBag(b);
  if(!civHandoff(s,n,b,dt,h,true))return true;
  for(const k of civTavernItems)civMove(c.tavernCargo.goods,b.stock,k,civCoins(c.tavernCargo.goods,k));
  delete c.tavernCargo;civicWork(s,n,1);
 }
 const duringShift=h.onShift??civicShift(s);
 if(duringShift&&(c.tavernCheckAt??0)<=s.time){
  c.tavernCheckAt=s.time+3/buildingWorkRate(b);
  c.tavernSource=civNearest(m.stores.filter(st=>st.hp>0&&civTavernItems.some(k=>civCoins(b.stock,k)<=3&&civTavernStockable(s,b,st,k,h,m)>0)),n)?.id??null;
 }
 const src=duringShift&&s.buildings[c.tavernSource];
 if(src?.hp>0&&src.flag===b.flag){
  if(!civHandoff(s,n,src,dt,h))return true;
  const goods={},cargo={tavern:b.id,goods};
  bindMarketBag(src);bindMarketBag(cargo,goods);
  for(const k of civTavernItems)civMove(src.stock,goods,k,Math.min(8-civCoins(b.stock,k),civTavernStockable(s,b,src,k,h,m)));
  if(Object.keys(goods).length)c.tavernCargo=cargo;
  c.tavernSource=null;
  return true;
 }
 if(duringShift||Object.values(b.tavernGuests??{}).some(v=>v>s.time)){
  civHandoff(s,n,b,dt,h,true);return true;
 }
 return false;
}
function civBuyStall(s,p,n,k,h){
 const q=n?.civicStall;
 if(!q||q.phase!=='open'||q.flag!=null&&q.flag!==n.flag||!n.hp||!civForSale.has(k)||!civicStallQuantity(s,n,k))return civicNo('This stall does not have that item.');
 const cost=civPriceOf(s,k,h,n.flag),purse=civicPurse(p);
 if(staleCivicPrice(s,p,h,cost))return civicNo('The price changed. Reopen the stall to see the current price.');
 if(civCoins(purse)<cost)return civicNo('You need '+cost+' gold.');
 bindMarketBag(q);if(p.role)bindMarketBag(p,purse);
 civMove(purse,q.till,'gold',cost);civMove(q.stock,purse,k,1,strictTownMarkets(s)?n.flag:null,realmCalendarTime(s));
 civicMarketSale(s,n,cost);
 h.talk?.(s,p,n,1.2,{ask:'May I buy some '+display(k).toLowerCase()+'?',reply:'Of course. That’ll be '+cost+' gold.'});
 recordMarketTrade(s,n.flag,'buy',k,1);
 civSaleNote(s,h,'market.retail',{person:p.id,vendor:n.id,item:k,amount:cost,town:n.flag});
 return civicOk('Bought '+display(k).toLowerCase()+' for '+cost+' gold.');
}
export function buyCivicStall(s,p,id,k,h={}){
 const n=civValidId(s.people,id),q=n?.civicStall;
 if(!s.localDialogue||!q||p.hp<=0||p.ghost||civGap(p,n)>2.4||civGap(p,q)>2.55||
    (p.inside??null)!==(q.counter??null)||(n.inside??null)!==(q.counter??null)||
    (q.counter&&(!(s.buildings[q.counter]?.hp>0)||Math.round(p.houseHeight??0)||Math.round(n.houseHeight??0))))
  return civicNo(q?.counter?'Meet the merchant at the counter inside the market.':'Approach a merchant at an open stall.');
 return civBuyStall(s,p,n,k,h);
}
const civForgeId=s=>'gear-'+(s.seed>>>0)+'-'+(++s.serial);
function civCreateGear(s,kind,rank){
 const def=GEAR_BLUEPRINTS[kind];
 if(!def)return null;
 const rarity=Math.max(0,Math.min(4,rank));
 const parts=def.slots.map((part,i)=>generateGearPart(part,rarity,hash(s.seed,s.serial,i,930),civForgeId(s)));
 return gearBuild(kind,parts,civForgeId(s));
}
export function maybeCivicSmithOrder(s,n,b,h={}){
 if(!s.localDialogue||!b||!Array.isArray(b.queue)||b.queue.length)return null;
 const c=civEnsure(b,'civicForge');
 if(s.time<(c.next??0))return null;
 c.next=s.time+5/buildingWorkRate(b);
 const m=civDistrict(s,{id:b.flag});
 const recipe=INDUSTRY_RECIPES.lockpick;
 const town=s.director?.towns?.[n.town];
 const trained=!!(b.generated&&['town','city'].includes(town?.kind))||(c.completed??0)>=3;
 // Reserve only the materials already in this district; none are created by the shop.
 if(trained&&m.stores.length&&!s.drops?.[c.lockpickDrop]&&
  m.stores.reduce((sum,st)=>sum+marketMadeAvailable(s,st,'lockpick'),0)+m.pop.reduce((sum,v)=>sum+
   marketMadeAvailable(s,v.civicStall,'lockpick',b.flag)+marketMadeAvailable(s,v,'lockpick',b.flag,v.pack),0)<4&&
  Object.entries(recipe.inputs).every(([k,q])=>m.stores.reduce((sum,st)=>sum+civSpendable(s,st,k,h),0)>=q)){
  const order={item:recipe.item,req:{...recipe.inputs},loaded:{},progress:0,civic:true,lockpickBatch:true};
  b.queue.push(order);
  return order;
 }
 if(Object.keys(b.civicGear??{}).length>=8)return null;
 const options=['hatchet','quarterstaff','leathers','pick','shovel','sword','bow','armor'];
 const cycle=options.slice((c.index??0)%options.length).concat(options.slice(0,(c.index??0)%options.length));
 for(const kind of cycle){
  const req=gearCommissionCost(s,kind);if(!req||!Object.entries(req).every(([k,n])=>m.stores.reduce((a,st)=>a+civSpendable(s,st,k,h),0)>=n))continue;
  const order={item:kind,req,loaded:{},progress:0,civic:true};
  b.queue.push(order);c.index=(options.indexOf(kind)+1)%options.length;return order;
 }
 return null;
}
export function civicForgeOutput(s,n,b,o){
 if(!s.localDialogue||!o?.civic||!Object.entries(o.req??{}).every(([k,n])=>civCoins(o.loaded,k)>=n))return false;
 const practice=b.civicForge?.completed??0;
 const rarity=Math.min(4,Math.floor(practice/4)+(hash(s.seed,s.serial,practice,935)<.27?1:0));
 const item=civCreateGear(s,o.item,rarity);if(!item)return false;
 civEnsure(b,'civicGear')[item.id]=item;civEnsure(b,'civicForge').completed=practice+1;
 civicWork(s,n,1);
 return true;
}
function civSmithItems(b,condition){
 return [...Object.values(b.civicGear??{}).filter(v=>v.durability>0&&condition(v.kind)).map(item=>({item,kind:item.kind,rarity:item.rarity})),
  ...Object.keys(GEAR).filter(k=>civCoins(b.stock,k)>0&&condition(k)).map(kind=>({kind,rarity:Math.max(0,Math.min(4,(b.qualities?.[kind]??1)-1))}))];
}
function civSmithPrice(s,q,h,flag){return civPriceOf(s,q.kind,h,flag)+q.rarity*3;}
export function civicSmithPrice(s,b,kind,rarity){return civSmithPrice(s,{kind,rarity},{},b.flag);}
function civBuySmith(s,p,b,q,h){
 const cost=civSmithPrice(s,q,h,b.flag),purse=civicPurse(p);
 if(staleCivicPrice(s,p,h,cost))return civicNo('The price changed. Reopen the smithy to see the current price.');
 if(civCoins(purse)<cost)return civicNo('You need '+cost+' gold.');
 if(Object.keys(p.gearItems??{}).length>=64)return civicNo('Your gear pouch is full.');
 let item=q.item??civCreateGear(s,q.kind,q.rarity);
 if(!item)return civicNo('This item is no longer for sale.');
 if(Object.hasOwn(p.gearItems??{},item.id)){
  const id=civForgeId(s),parts=item.parts.map(p=>({...p,id:civForgeId(s)}));
  item={...item,id,parts};
  if(Object.hasOwn(p.gearItems??{},id))return civicNo('Try selecting this piece of equipment again.');
 }
 if(q.item)delete b.civicGear[q.item.id];else civIncrement(b.stock,q.kind,-1);
 civMove(purse,civEnsure(b,'stock'),'gold',cost);
 civEnsure(p,'gearItems')[item.id]=item;
 if(!p.role){
  const slot=GEAR[item.kind].slot;
  civEnsure(p,'gearEquipped')[slot==='tool'?item.kind:slot]=item.id;
  if(slot!=='tool')p[slot]=item.kind;
 }
 civicSmithSale(s,b,cost);
 recordMarketTrade(s,b.flag,'buy',item.kind,1);
 civSaleNote(s,h,'forge.retail',{person:p.id,smith:b.id,item:item.kind,equipment:item.id,amount:cost,town:b.flag});
 return civicOk('Bought '+item.kind+' for '+cost+' gold.');
}
export function buyCivicSmithGear(s,p,b,id,h={}){
 if(!s.localDialogue||!b||b.type!=='smith'||b.hp<=0||p.hp<=0||p.ghost||p.inside!==b.id||civGap(p,b)>b.radius+1)
  return civicNo('Enter the smithy to buy equipment.');
 const q=civSmithItems(b,()=>true).find(v=>v.item?.id===id||!v.item&&v.kind===id);
 if(!q)return civicNo('That item is no longer available.');
 return civBuySmith(s,p,b,q,h);
}

function civicPurse(n){
 return n.role?civEnsure(n,'pack'):civEnsure(civEnsure(n,'civic'),'purse');
}
export function assignCivicMerchant(s,p,n,canAssign=null){
 const f=s.buildings[n?.flag];
 if(!s.localDialogue||!f||!f.marketZone||f.generated||!(canAssign?canAssign(s,p,f):(f.owner??2)===p.role)||!n.settled||!n.hp||n.unit||n.watch||n.event||n.messenger||n.party||n.advisor||n.task?.kind==='road'||p.ghost||civGap(p,n)>2.5||(p.inside??null)!==(n.inside??null))
  return civicNo('Speak to an available resident of your own market zone.');
 if(n.civicStall)return civicNo('This merchant is already tending a stall.');
 if(Object.values(s.markets).some(o=>o.runner===n.id||Object.hasOwn(o.errands??{},n.id)))return civicNo('Wait for this merchant to finish the caravan.');
 n.civicVocation='merchant';n.job=null;n.customJob=null;n.task=null;n.dest=null;n.workAt=0;delete n.nav;
 for(const d of Object.values(s.drops))if(d.reserved===n.id)d.reserved=null;
 for(const j of Object.values(s.roadJobs))if(j.worker===n.id)j.worker=null;
 return civicOk(n.name+' will set up a market stall.');
}

const civicZoneSlot=(f,q)=>q&&f.marketZone?.slots?.some(a=>civGap(a,q)<.05);
function civicMarketSlots(s,f,b,h){
 if(f.marketZone)return f.marketZone.slots;
 if(b?.type!=='market'||!f.generated&&s.buildingLevels!==1)return [];
 // Keep the original three spots for old saves; staffing is capped separately.
 // Formal market zones retain their physically usable tent positions.
 const level=buildingLevel(b),spots=[0,-1,1,-2,2,3].slice(0,Math.max(3,level*2));
 if(s.directed&&h.workPoint)return spots.map(i=>({...h.workPoint(s,b,i),counter:b.id}));
 const entry=h.atBuilding(b),vx=entry.x-b.x,vy=entry.y-b.y,len=Math.hypot(vx,vy)||1;
 return spots.map(i=>({x:entry.x-vy/len*i*1.45,y:entry.y+vx/len*i*1.45}));
}
function civicScrollOrder(s,n,f,q,h,m){
 if(!(q.counter||q.workshop)||!h.drop||q.inscription||(n.civic.nextInscription??0)>s.time)return null;
 const town=s.director?.towns?.[n.town],kind=town?.flag===f.id?town.kind:null;
 if(!['village','town','city'].includes(kind))return null;
 const allowed={scrollEmber:1,scrollLance:1,...(s.soulVersion?realmSoulScrollStock(kind):{})},items=Object.keys(allowed);
 const cursor=(n.civic.inscriptionIndex??0)%items.length;
 for(let i=0;i<items.length;i++){
  const j=(i+cursor)%items.length,k=items[j];
  const available=m.stores.reduce((sum,t)=>sum+marketMadeAvailable(s,t,k),0)+m.pop.reduce((sum,v)=>{
   const booth=v.civicStall,waiting=s.drops?.[v.civic?.lastInscription];
   return sum+(booth?.flag===f.id?marketMadeAvailable(s,booth,k,f.id):0)+Number(!!(booth?.inscription?.item===k||waiting?.flag===f.id&&waiting.pack?.[k]>0||v.marketOrigins?.[k]?.some(row=>row.flag===f.id)));
  },0);
  if(available<allowed[k])return {item:k,next:j+1};
 }
 return null;
}
function civicVendor(s,n,f,b,dt,h,m){
 let q=n.civicStall;
 const stallRate=buildingWorkRate(b);
 const townWorker=civicPublicMarket(b,f.id)&&!n.advisor||n.civicVocation==='merchant'&&!f.marketZone?.advisor;
 const working=(!q?.flag||q.flag===f.id)&&(h.onShift??civicShift(s))&&!h.urgent&&townWorker;
 const slots=working?civicMarketSlots(s,f,b,h):[];
 const available=a=>(!f.marketZone?.advisor||civStallGround(s,a.x,a.y,m.places))&&
  !Object.values(s.playerMarketShifts??{}).some(v=>v.open&&civGap(v,a)<1.45)&&
  m.pop.every(v=>v===n||!v.civicStall||civGap(v.civicStall,a)>(a.counter?.25:.6));
 if(!q){
  if(!slots.length)return false;
  if((n.civicRetryAt??0)>s.time)return false;
  const eligible=slots.find(available);
  if(!eligible){n.civicRetryAt=s.time+4/stallRate;return false;}
  q=n.civicStall={...eligible,phase:'fetch',stock:{},till:{},units:0,day:civByDay(s),flag:f.id};
 }
 // A traveling/reassigned merchant cannot sell a different town's stock.
 // Close the stall and return goods to the original town before setting up.
 q.flag??=s.buildings[q.source]?.flag??n.flag;
 bindMarketBag(q);
 if(q.flag!==f.id){
  q.phase='rehouse';q.ready=null;m=civDistrict(s,{id:q.flag});
 }
 // Move a legacy outdoor table to an indoor counter without resetting stock
 // or the merchant's till. A working merchant must walk there before selling.
 if(working&&slots[0]?.counter&&!q.counter){
  const desk=slots.find(a=>m.pop.every(v=>v===n||!v.civicStall||civGap(v.civicStall,a)>.25))??slots[0];
  Object.assign(q,desk);
  if(q.phase==='open'){q.phase='pitch';q.ready=null;}
 }
 // Move old indoor merchants to a designated public stall without creating another
 // stock bag or losing their cash till. Unavailable stalls pack up first.
 if(working&&f.marketZone?.advisor&&(q.counter||!slots.some(a=>civGap(a,q)<.05))&&['open','pitch','fetch'].includes(q.phase)){
  const stall=slots.find(available);
  if(stall){Object.assign(q,stall);delete q.counter;if(q.phase==='open'){q.phase='pitch';q.ready=null;}}
  else {q.phase='rehouse';q.ready=null;}
 }
 if(working&&f.marketZone?.advisor&&civicPublicMarket(b,f.id))q.workshop=b.id;
 const stores=m.stores.filter(v=>civicPublicSupply(v,q.flag,'store'));
 if(!working||q.day!==civByDay(s)){
  if(!['pack','rehouse','bank'].includes(q.phase)){q.phase='pack';q.ready=null;}
 }
 const anchor={x:q.x,y:q.y};
 if(q.phase==='fetch'){
  // Move real goods out of each storehouse, respecting caravan reservations.
  let src=civValidId(s.buildings,q.source);
  if(!civicPublicSupply(src,q.flag,'store')||!civicItems.some(k=>(q.stock[k]??0)<civicStockLimit(k)&&civicDepotOffer(s,src,k,h)>0))
   src=civNearest(stores.filter(v=>civicItems.some(k=>(q.stock[k]??0)<civicStockLimit(k)&&civicDepotOffer(s,v,k,h)>0)),n);
  const order=civicScrollOrder(s,n,f,q,h,m),need={fiber:1,crystal:1};
  const ready=b=>!!b&&Object.entries(need).every(([k,qty])=>civSpendable(s,b,k,h)>=qty);
  if(order&&!ready(src))src=civNearest(stores.filter(ready),n)??src;
  q.source=src?.id??null;
  if(src&&!civHandoff(s,n,src,dt,h))return true;
  if(src){
   bindMarketBag(src);
   if(order&&ready(src)){
    const goods={};for(const [raw,amount] of Object.entries(need))civMove(src.stock,goods,raw,amount);
    q.inscription={item:order.item,goods};n.civic.nextInscription=s.time+12/stallRate;n.civic.inscriptionIndex=order.next;
   }
   for(const k of civicItems){
    const want=Math.min(civicStockLimit(k)-civCoins(q.stock,k),civicDepotOffer(s,src,k,h));
    civMove(src.stock,q.stock,k,want,strictTownMarkets(s)?q.flag:null,realmCalendarTime(s));
   }
  }
  q.phase='pitch';q.ready=null;
 }
 if(q.phase==='pitch'){
  if(!q.counter&&(wetPlacementFootprint(s,q.x,q.y,.75)||f.marketZone?.advisor&&!civStallGround(s,q.x,q.y,m.places))){q.phase='rehouse';return true;}
  if(!h.walk(s,n,anchor,dt,2.8))return true;
  if(!q.ready){q.pitchStarted=s.time;q.ready=s.time+(q.inscription?7.5:1.9)/stallRate;}
  if(s.time>=q.ready){
   if(q.inscription){
    const counter=s.buildings[q.counter??q.workshop],lot=counter?.hp>0&&h.drop?.(s,h.atBuilding(counter),{[q.inscription.item]:1},q.flag);
    if(lot){
     stampMarketBag(lot,q.inscription.item,q.flag,1);
     n.civic.lastInscription=lot.id;delete q.inscription;civicWork(s,n,1);
    }
   }
   q.phase='open';q.ready=null;q.next=s.time+4/stallRate;
  }
  return true;
 }
 if(q.phase==='open'){
  if(!working||!q.counter&&(wetPlacementFootprint(s,q.x,q.y,.75)||f.marketZone?.advisor&&!civStallGround(s,q.x,q.y,m.places))){q.phase='rehouse';return true;}
  if(civGap(n,q)>.22||q.counter&&n.inside!==q.counter)h.walk(s,n,anchor,dt,2.8);
  if(s.time>=q.next){
   q.next=s.time+8/stallRate;
   const replacement=civicItems.some(k=>civCoins(q.stock,k)<=(isEdibleFood(k)||['water','wood'].includes(k)?2:0)&&stores.some(st=>civicDepotOffer(s,st,k,h)>0));
   const inks=civicScrollOrder(s,n,f,q,h,m)&&stores.some(st=>civSpendable(s,st,'fiber',h)>0&&civSpendable(s,st,'crystal',h)>0);
   if(replacement||inks){
    q.phase='fetch';
   }
  }
  return true;
 }
 if(q.phase==='pack'){
  if(!h.walk(s,n,anchor,dt,2.8))return true;
  q.ready??=s.time+1.5/stallRate;
  if(s.time<q.ready)return true;
  q.phase='rehouse';q.ready=null;
 }
 if(q.phase==='rehouse'){
  const src=stores.find(v=>v.id===q.source)??civNearest(stores,n);
  if(q.inscription||civicItems.some(k=>civCoins(q.stock,k))){
   if(!src){if(!civDaylight(s))return false;return true;}
   if(!civHandoff(s,n,src,dt,h))return true;
   bindMarketBag(src);
   for(const k of civicItems)civMove(q.stock,src.stock,k,civCoins(q.stock,k));
   for(const [k,amount] of Object.entries(q.inscription?.goods??{}))civMove(q.inscription.goods,src.stock,k,amount);
   delete q.inscription;
  }
  q.phase='bank';
 }
 if(q.phase==='bank'){
  if(!civCoins(q.till)){delete n.civicStall;return false;}
  // The public depot is the treasury while a new town has no bank.
  const bank=civNearest(m.banks.filter(b=>civicPublicSupply(b,q.flag,'bank')),n)??civNearest(stores,n);
  if(!bank){n.civicRetryAt=s.time+5;return false;}
  if(!civHandoff(s,n,bank,dt,h,bank.type==='bank'))return true;
  const earned=civCoins(q.till),rate=civTownRate(f,'vendorCommission');
  const carry=(n.civic.marketHundredths??((n.civic.marketRemainder??0)*25))+(q.units??0)*rate;
  n.civic.marketHundredths=carry%100;delete n.civic.marketRemainder;
  const share=Math.min(earned,Math.floor(carry/100));
  civMove(q.till,civicPurse(n),'gold',share);
  civMove(q.till,civEnsure(bank,'stock'),'gold',civCoins(q.till));
  civSaleNote(s,h,'market.settled',{person:n.id,town:f.id,gross:earned,items:q.units,commission:share,payee:bank.id});
  delete n.civicStall;
  return false;
 }
 return false;
}
const civicStockLimit=k=>isEdibleFood(k)||k==='water'?12:5;

function civicNightBank(s,n,f,b,dt,h,m){
 const c=civEnsure(n,'civic'),phase=civDayPhase(s),purse=civicPurse(n);
 const official=b?.type==='bank'&&b.hp>0&&b.flag===f.id&&m.banks.includes(b);
 const banks=(flag,banner,owner)=>civDistrict(s,flag).banks.filter(q=>
  q.hp>0&&!q.buried&&q.flag===banner&&(q.claimedBy??null)===owner);
 if(civCoins(c.bankCargo)){
  const origin=civValidId(s.buildings,c.bankBank),banner=c.bankFlag??origin?.flag??f.id;
  const coinOwner=Object.hasOwn(c,'bankClaimant')?c.bankClaimant:origin?.claimedBy??null;
  const options=banks({id:banner},banner,coinOwner);
  const dest=options.find(q=>q.id===c.bankBank)??civNearest(options,n);
  if(!dest){
   const source=civValidId(s.buildings,c.bankSource);
   if(source?.hp>0&&source.flag===banner){
    if(!civHandoff(s,n,source,dt,h,true))return true;
    civMove(c.bankCargo,civEnsure(source,'stock'),'gold',civCoins(c.bankCargo));
   }else if(!h.drop?.(s,n,{gold:civCoins(c.bankCargo)},banner))return false;
  }else{
   if(!civHandoff(s,n,dest,dt,h,true,buildingWorkRate(dest)))return true;
   const sum=civMove(c.bankCargo,civEnsure(dest,'stock'),'gold',civCoins(c.bankCargo));
   if(sum){
    civSaleNote(s,h,'bank.deposit',{person:n.id,town:banner,amount:sum});
    // A sweep of misplaced coins is not a new revenue-producing task.
    if(c.bankSourceKind!=='store')civicWork(s,n,1);
   }
  }
  delete c.bankCargo;delete c.bankBank;delete c.bankFlag;delete c.bankClaimant;delete c.bankSource;delete c.bankSourceKind;
 }
 if(official&&h.onShift!==false){
  const levy=civicAfterHours(s,phase)?[...m.smiths,...m.levies].filter(q=>
   q.hp>0&&!q.buried&&q.flag===f.id&&q.civicTaxDue>0&&civSpendable(s,q,'gold',h)>0):[];
  const sweeps=s.civicTaxVersion===1&&(c.storeGoldAt??0)<=s.time?m.stores.filter(q=>
   q.hp>0&&!q.buried&&q.flag===f.id&&civSpendable(s,q,'gold',h)>0):[];
  const target=civNearest([...levy,...sweeps],n);
  if(target){
   if(!civHandoff(s,n,target,dt,h,true,buildingWorkRate(b)))return true;
   const store=target.type==='store',free=civSpendable(s,target,'gold',h);
   const sum=civMove(target.stock,civEnsure(c,'bankCargo'),'gold',store?free:Math.min(free,target.civicTaxDue));
   if(!store)target.civicTaxDue-=sum;
   if(sum){
    c.bankBank=b.id;c.bankFlag=f.id;c.bankClaimant=b.claimedBy??null;c.bankSource=target.id;c.bankSourceKind=target.type;
    const type=store?'bank.storehouse_collection':target.type==='tavern'?'bank.tavern_collection':'bank.forge_collection';
    civSaleNote(s,h,type,{person:n.id,[store?'storehouse':target.type]:target.id,town:f.id,amount:sum});
   }
   return true;
  }
  if(s.civicTaxVersion===1&&!sweeps.length&&(c.storeGoldAt??0)<=s.time)c.storeGoldAt=s.time+2;
 }
 if(h.onShift===false||!civicAfterHours(s,phase)||!c.payDue||s.time<(c.payRetry??0))return false;
 const bank=civNearest(m.banks.filter(q=>civSpendable(s,q,'gold',h)>0),n);
 if(!bank){c.payRetry=s.time+4;return false;}
 if(!civHandoff(s,n,bank,dt,h,true))return true;
 const amount=civMove(bank.stock,purse,'gold',Math.min(c.payDue,civSpendable(s,bank,'gold',h)));
 c.payDue-=amount;c.payRetry=s.time+3/buildingWorkRate(bank);
 if(amount)civSaleNote(s,h,'bank.wages',{person:n.id,town:f.id,bank:bank.id,gold:amount,unpaid:c.payDue});
 return false;
}
function civicGearDesire(n,b){
 const tool={lumber:'hatchet',mine:'pick',gatherer:'shovel'}[b?.type];
 if(tool){
  const item=gearEquippedItem(n,tool);
  if(!item||item.durability<=0)return k=>k===tool;
 }
 const w=gearEquippedItem(n,'weapon');
 if(!w||w.durability<=0)return k=>GEAR[k].slot==='weapon';
 const a=gearEquippedItem(n,'armor');
 if(!a||a.durability<=0)return k=>GEAR[k].slot==='armor';
 return ()=>false;
}
function civicShopping(s,n,f,b,dt,h,m){
 const c=n.civic,purse=civicPurse(n),home=civAgeFuel(s,n);
 if(!civDaylight(s))return false;
 const fuelDue=home&&home.civicHeatDay!==civByDay(s),wood=civCoins(n.householdGoods,'wood')?n.householdGoods:purse;
 const wish=['food','water'].filter(k=>civCoins(purse,k)+civCoins(n.householdGoods,k)<2);
 if(fuelDue&&!civCoins(wood,'wood'))wish.push('wood');
 if(fuelDue&&civCoins(wood,'wood')&&n.inside===home.id){
  civIncrement(wood,'wood',-1);home.civicHeatDay=civByDay(s);
 }
 const table=[];
 for(const seller of m.pop)if(n!==seller&&civStalled(seller)&&
    (!seller.civicStall.counter||seller.inside===seller.civicStall.counter&&s.buildings[seller.civicStall.counter]?.hp>0)){
  const wants=wish.flatMap(k=>k==='food'?Object.keys(seller.civicStall.stock??{}).filter(isEdibleFood):[k]);
  const k=wants.find(k=>civicStallQuantity(s,seller,k)&&civPriceOf(s,k,h,seller.flag)<=civCoins(purse));
  if(k)table.push({seller,k,pt:seller.civicStall});
 }
 const pick=civNearest(table.map(v=>({...v,x:v.pt.x,y:v.pt.y})),n);
 if(pick){
  // Shoppers approach the booth, never snap directly onto its owner.
  if((civGap(n,pick)>1.32||pick.pt.counter&&n.inside!==pick.pt.counter)&&!h.walk(s,n,pick,dt,2.75))return true;
  if(pick.pt.counter&&(n.inside!==pick.pt.counter||pick.seller.inside!==pick.pt.counter))return false;
  civBuyStall(s,n,pick.seller,pick.k,h);c.buyAt=s.time+2.5;return true;
 }
 if(home&&fuelDue&&civCoins(wood,'wood')){
  if(!civHandoff(s,n,home,dt,h,true))return true;
  civIncrement(wood,'wood',-1);home.civicHeatDay=civByDay(s);
  c.buyAt=s.time+4;return true;
 }
 const reserved=wish.length?civPriceOf(s,'bread',h,f.id)+civPriceOf(s,'water',h,f.id):0;
 const desire=civicGearDesire(n,b);
 const sellers=m.smiths.filter(q=>m.pop.some(a=>a.job===q.id&&a.hp>0)&&Object.keys(q.civicGear??{}).length+Object.keys(q.stock??{}).length>0);
 const rows=sellers.map(q=>({b:q,...civSmithItems(q,desire).filter(o=>civSmithPrice(s,o,h,q.flag)+reserved<=civCoins(purse)).sort((a,b)=>civSmithPrice(s,a,h,q.flag)-civSmithPrice(s,b,h,q.flag))[0]})).filter(q=>q.kind);
 const offer=rows.sort((a,b)=>civGap(a.b,n)-civGap(b.b,n))[0];
 if(offer){
  if(!civHandoff(s,n,offer.b,dt,h,true))return true;
  const result=civBuySmith(s,n,offer.b,offer,h);
  if(result.ok){const smith=m.pop.find(a=>a.job===offer.b.id&&a.inside===offer.b.id&&a.hp>0);if(smith)h.talk?.(s,n,smith,1.2,{ask:'Is that '+display(offer.kind).toLowerCase()+' for sale?',reply:'It is. Here you are.'});}
  c.buyAt=s.time+10;return true;
 }
 c.buyAt=s.time+9;return false;
}

export function tickCivicResident(s,n,f,b,dt,h){
 if(!s.localDialogue||!n.settled||!n.hp||n.unit||n.watch||n.party||n.event||n.messenger||!f||f.hp<=0)return false;
 if(!n.civic&&!n.civicStall&&!n.civicVocation&&!b)return false;
 const c=civEnsure(n,'civic');
 const marketWork=!!(n.civicStall||n.civicVocation==='merchant'||b?.type==='market');
 const phase=civDayPhase(s),afterHours=civicAfterHours(s,phase);
 const bankWork=!!(civCoins(c.bankCargo)||afterHours&&(c.payDue||b?.type==='bank')||s.civicTaxVersion===1&&b?.type==='bank');
 const shopping=(h.onShift??civicShift(s))&&(c.buyAt??0)<=s.time&&(civCoins(civicPurse(n))>0||civCoins(n.householdGoods,'wood')>0);
 const tavernWork=b?.type==='tavern'||!!c.tavernCargo;
 if(!marketWork&&!bankWork&&!shopping&&!tavernWork&&!(b?.hp>0&&!n.adventurer&&civicShift(s)))return false;
 const caravan=s.markets?.[n.job];
 const shipping=caravan&&!['done','cancelled'].includes(caravan.phase);
 if(shipping||h.urgent){
  // The outbound order remains authoritative. A packed stall keeps its
  // actual inventory and till until the merchant is free to return them.
  if(n.civicStall?.phase==='open'){n.civicStall.phase='rehouse';n.civicStall.ready=null;}
  return false;
 }
 const m=civDistrict(s,f);
 if(n.bed&&(h.onShift===true||h.onShift==null&&civDaylight(s)))n.bed=false;
 if(marketWork&&civicVendor(s,n,f,b,dt,h,m))return true;
 if(tavernWork&&Object.values(b?.tavernGuests??{}).some(v=>v>s.time)&&civTavernWork(s,n,b,dt,h,m))return true;
 if(bankWork&&civicNightBank(s,n,f,b,dt,h,m))return true;
 if(tavernWork&&civTavernWork(s,n,b,dt,h,m))return true;
 if(b?.hp>0&&b.type!=='tavern'&&!n.leader&&!n.advisor&&!n.customJob&&!n.civicVocation&&!c.tavernCargo&&!civCoins(c.bankCargo)&&!civCountPackLoad(n.pack)&&n.task?.kind!=='road'&&!n.adventurer&&civicShift(s)){
  if(c.tavernTryAt==null)c.tavernTryAt=s.time+35+hash(s.seed,n.x,n.y,882)*50;
  if(c.tavernTryAt<=s.time){
   const inn=civValidId(s.buildings,c.tavernInterest)??civNearest(m.levies.filter(v=>v.type==='tavern'&&v.hp>0&&m.pop.some(a=>a.job===v.id&&a.hp>0)),n);
   if(!inn?.hp||!m.pop.some(a=>a.job===inn.id&&a.hp>0&&!a.unit&&!a.party&&!a.event)||m.pop.filter(a=>a.adventurer===inn.id).length>=4){c.tavernTryAt=s.time+36;delete c.tavernInterest;}
   else{
    c.tavernInterest=inn.id;
    if(!civHandoff(s,n,inn,dt,h,true))return true;
    n.adventurer=inn.id;delete c.tavernInterest;
    civSaleNote(s,h,'tavern.adventurer_joined',{person:n.id,tavern:inn.id,town:f.id});
    return true;
   }
  }
 }
 if(!shopping)return false;
 return civicShopping(s,n,f,b,dt,h,m);
}

// Return real holdings to the ground when a civilian dies or their flag
// is lost. A temporary new duty closes rather than forfeits a stall.
export function sweepCivicResidents(s,drop){
 if(!s.localDialogue||(s.civicSweepAt??0)>s.time)return;
 s.civicSweepAt=s.time+2;
 for(const n of Object.values(s.people??{})){
  const q=n.civicStall,c=n.civic,flag=s.buildings[n.flag];
  if(n.hp>0&&flag?.hp>0){
   if((n.unit||n.party||n.watch)&&q?.phase==='open'){q.phase='rehouse';q.ready=null;}
   continue;
  }
  // Keep the in-transit coins authoritative until an actual replacement
  // pile exists. A flooded tile can prevent a physical drop.
  const bankGold=civCoins(c?.bankCargo);
  if(bankGold&&drop(s,n,{gold:bankGold},c.bankFlag??n.flag)){
   delete c.bankCargo;delete c.bankBank;delete c.bankFlag;delete c.bankClaimant;delete c.bankSource;delete c.bankSourceKind;
  }
  const cargo={};
  for(const source of [q?.stock,q?.inscription?.goods,q?.till,c?.tavernCargo?.goods,...(n.hp<=0?[c?.purse,n.householdGoods]:[])]){
   if(!source)continue;
   for(const [k,v] of Object.entries(source))civMove(source,cargo,k,v);
  }
  if(Object.keys(cargo).length)drop(s,n,cargo,n.flag);
  delete n.civicStall;if(c){delete c.tavernCargo;delete c.tavernSource;}
 }
}
