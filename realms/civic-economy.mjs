import {firstFoodItem,foodAmount,isEdibleFood,isDrinkItem,DRINK_HYDRATION} from './food-items.mjs';
import {territoryAt} from './territory.mjs';
import {civicTavernReserve,civicPublicSupply,civicPublicMarket} from './civic-growth.mjs';
import {priceAnyMarket,recordMarketTrade} from './market-pricing.mjs';
import {buildingLevel,buildingWorkRate} from './building-levels.mjs';
import {awardCivicLabor} from './civic-ranks.mjs';
import {INDUSTRY_ITEMS,INDUSTRY_RECIPES,industryRecipes,industryOutputs,industryBatchSeconds} from './industry.mjs';
import {DAY,realmCalendarTime,realmDayPhase,realmDayLength,realmSunHours,realmSunIsUp,cellKey,chunkAt,hash,wetPlacementTile,wetPlacementFootprint,nodeAt,resourcePositionAt,roadTier,roadBodyCell,roadBridgeAt,bridgeJointWidth,roadLandHexesForCell,wallBlocks} from './world.mjs';
import {architectureOutline} from './architecture.mjs';
import {segmentGap} from './road-alignment.mjs';
import {hexCorners,hexesOverRect,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {workedRoadHex} from './worked-road.mjs';
import {GEAR,HOUSING,JOBS,REALM_SPELLS,realmSoulScrollStock,display,itemPrice} from './rules.mjs';
import {bindMarketBag,stampMarketBag,withdrawMarketOrigin,receiveMarketOrigins,marketMadeAvailable,strictTownMarkets,townMarketPriceStock} from './shop.mjs';
import {GEAR_BLUEPRINTS,gearBuild,gearCommissionCost,generateGearPart,gearEquippedItem} from './gear.mjs';

const civicOk=message=>({ok:true,message});
const civicNo=message=>({ok:false,message});
const civicItems=['farmEgg','freshMilk','water','wood','fiber','stone','ore','crystal','seed','dirt',...new Set(Object.keys(INDUSTRY_ITEMS)),...Object.values(REALM_SPELLS).map(r=>r.scroll)];
const civForSale=new Set(civicItems);
export const TAVERN_MENU=Object.freeze({water:5,bread:7,stew:9,cheese:10,farmMeal:12,driedFruit:3,
 blackberry:3,salmonberry:3,huckleberry:4,serviceberry:3,beer:8,herbalTea:5,berryJuice:6,roastMeat:7,berryPreserve:7});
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
function civMarketInsideRing(points,x,y){
 if(!points?.length)return false;
 const test={x,y};let inside=false;
 for(let j=points.length-1,i=0;i<points.length;j=i++){
  const a=points[j],b=points[i];
  if(civOnEdge(a,b,test))return true;
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
export function insideMarketZone(zone,x,y){
 if(Array.isArray(zone))return civMarketInsideRing(zone,x,y);
 return civMarketInsideRing(zone?.points,x,y)&&!(zone.holes??[]).some(ring=>civMarketInsideRing(ring,x,y));
}
const civMarketRingGap=(points,p)=>{
 if(!points?.length)return Infinity;
 let gap=Infinity;
 for(let i=0;i<points.length;i++)gap=Math.min(gap,segmentGap(p,points[i],points[(i+1)%points.length]));
 return gap;
};
// Used by both the placement survey and later roads/buildings. An excluded
// courtyard does not become occupied merely because it lies inside the rim.
export function civicMarketZoneTouches(zone,p,radius=0){
 if(!zone?.points?.length)return false;
 if(insideMarketZone(zone,p.x,p.y))return true;
 return [zone.points,...(zone.holes??[])].some(ring=>civMarketRingGap(ring,p)<radius);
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
 // A manually drawn zone also cannot reserve a road or building interior.
 const geometry=civMarketGeometry(s,l,t,r,b,places);
 if(geometry.overlaps(points))return civicNo('Keep the market boundary clear of roads, buildings, and obstructing resources.');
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
// Half-tile cells are a conservative survey lattice, not the saved market.
// We trace their union into world-space boundaries after visiting every
// connected candidate. The full cell (not just its center) is kept off the
// actual collision footprint, including angled buildings and curved roads.
const civMarketStep=.5,civMarketHalf=civMarketStep/2,civMarketCellR=Math.SQRT2*civMarketHalf+.035,
 civMarketSurveyRadius=10.5,civMarketRoadAccess=1.6,civMarketMaxCells=560,civMarketMinCells=24;
const civMarketDirs=[[1,0],[0,1],[-1,0],[0,-1]];
const civMarketKey=(i,j)=>i+','+j;
const civMarketCell=(i,j)=>({i,j,x:(i+.5)*civMarketStep,y:(j+.5)*civMarketStep});
const civMarketPolyGap=(poly,p)=>civMarketInsideRing(poly,p.x,p.y)?0:civMarketRingGap(poly,p);
function civMarketStrip(a,b,width){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!len||!(width>0))return null;
 const u=-dy*width/(2*len),v=dx*width/(2*len);
 return [{x:a.x+u,y:a.y+v},{x:b.x+u,y:b.y+v},{x:b.x-u,y:b.y-v},{x:a.x-u,y:a.y-v}];
}
// Build a bounded spatial index once per survey. RoadBodyCell is the same
// actual travel/render body, with bridges and worked earth added explicitly.
function civMarketGeometry(s,l,t,r,b,places){
 const bins=new Map(),all=[],S=2,margin=civMarketRoadAccess+civMarketCellR;
 const add=(poly=null,circle=null,road=false)=>{
  if(!poly&&!circle)return;
  const x=poly?poly.map(p=>p.x):[circle.x-circle.r,circle.x+circle.r],y=poly?poly.map(p=>p.y):[circle.y-circle.r,circle.y+circle.r];
  const left=Math.min(...x),right=Math.max(...x),top=Math.min(...y),bottom=Math.max(...y);
  if(left>r+margin||right<l-margin||top>b+margin||bottom<t-margin)return;
  const row={poly,circle,road,left,right,top,bottom};all.push(row);
  for(let j=Math.floor((top-margin)/S);j<=Math.floor((bottom+margin)/S);j++)
   for(let i=Math.floor((left-margin)/S);i<=Math.floor((right+margin)/S);i++){
    const k=civMarketKey(i,j);let arr=bins.get(k);if(!arr)bins.set(k,arr=[]);arr.push(row);
   }
 };
 const near=(x,y)=>x>=l-margin&&x<=r+margin&&y>=t-margin&&y<=b+margin;
 for(const p of places){
  const radius=p.radius??1;if(p.x+radius+2<l||p.x-radius-2>r||p.y+radius+2<t||p.y-radius-2>b)continue;
  if(['flag','well'].includes(p.type)||p.fortWall){add(null,{x:p.x,y:p.y,r:radius*.82+.16});continue;}
  const angle=Number.isFinite(p.angle)?p.angle:(p.facing??0)*Math.PI/2,c=Math.cos(angle),d=Math.sin(angle);
  add(architectureOutline(p,.20).map(([u,v])=>({x:p.x+u*c-v*d,y:p.y+u*d+v*c})));
  // Keep the door apron open for buyers and residents, too.
  const frame=architectureOutline(p),door=Math.max(...frame.map(a=>a[0])),a={x:p.x+c*door,y:p.y+d*door};
  add(civMarketStrip(a,{x:a.x+c*.85,y:a.y+d*.85},1.1));
 }
 for(let j=Math.floor(t)-4;j<=Math.floor(b)+4;j++)for(let i=Math.floor(l)-4;i<=Math.floor(r)+4;i++){
  const row=roadBodyCell(s,i,j);
  if(row){
   const bridge=row.tier!=='foot'?roadBridgeAt(s,i,j):null;
   if(bridge){
    for(const e of bridge.edges)add(civMarketStrip(bridge,e,e.width),null,true);
    const joint=bridgeJointWidth(bridge);if(joint)add(null,{x:bridge.x,y:bridge.y,r:joint*.5},true);
   }
   if(!bridge?.deck)for(const h of roadLandHexesForCell(s,i,j))add(hexCorners(h.q,h.r,TERRAIN_HEX_RADIUS),null,true);
  }
  // Forest, boulders, stumps and similar real obstructions remain outside
  // the reserved market. Soft grass doesn't prescribe the perimeter.
  if(near(i+.5,j+.5)){
   const kind=nodeAt(s,i,j);
   if(kind&&kind!=='clear'&&kind!=='grass'){
    const p=resourcePositionAt(s,i,j);add(null,{x:p.x,y:p.y,r:kind==='stone'?.34:.26});
   }
  }
 }
 if(s.fineEarth)for(const h of hexesOverRect(l-margin,t-margin,r+margin,b+margin,TERRAIN_HEX_RADIUS))
  if(workedRoadHex(s,h.q,h.r))add(hexCorners(h.q,h.r,TERRAIN_HEX_RADIUS),null,true);
 const query=p=>{
  let obstacle=Infinity,road=Infinity;
  for(const row of bins.get(civMarketKey(Math.floor(p.x/S),Math.floor(p.y/S)))??[]){
   if(Math.max(row.left-p.x,p.x-row.right,row.top-p.y,p.y-row.bottom)>margin)continue;
   const gap=row.circle?Math.max(0,civGap(p,row.circle)-row.circle.r):civMarketPolyGap(row.poly,p);
   if(row.road)road=Math.min(road,gap);else obstacle=Math.min(obstacle,gap);
  }
  return {road,obstacle};
 };
 // Manual boundaries can be diagonal or concave; intersect the actual
 // shape rather than sampling them and missing a thin path between samples.
 query.overlaps=points=>all.some(({poly,circle,left,right,top,bottom})=>{
  if(left>r||right<l||top>b||bottom<t)return false;
  if(circle)return civMarketPolyGap(points,circle)<=circle.r;
  if(points.some(p=>civMarketInsideRing(poly,p.x,p.y))||poly.some(p=>civMarketInsideRing(points,p.x,p.y)))return true;
  return points.some((p,i)=>poly.some((q,j)=>civIntersects(p,points[(i+1)%points.length],q,poly[(j+1)%poly.length])));
 });
 return query;
}
function civMarketProbe(s,f,market,places,clear,bounds){
 const gap=civMarketGeometry(s,...bounds,places),wet=new Map();
 const claim=(p)=>{
  if(!civOwns(s,f,p.x,p.y))return false;
  for(const [dx,dy] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]])
   if(!civOwns(s,f,p.x+dx*civMarketHalf,p.y+dy*civMarketHalf))return false;
  return true;
 };
 return p=>{
  if(civGap(p,market)>civMarketSurveyRadius-civMarketCellR||civGap(p,f)>18-civMarketCellR||!claim(p))return null;
  const g=gap(p);if(Math.min(g.road,g.obstacle)<=civMarketCellR)return null;
  // A square's corners may be in a neighboring coarse terrain cell.
  for(let j=Math.floor(p.y-civMarketHalf);j<=Math.floor(p.y+civMarketHalf);j++)for(let i=Math.floor(p.x-civMarketHalf);i<=Math.floor(p.x+civMarketHalf);i++){
   const k=civMarketKey(i,j);let q=wet.get(k);if(q===undefined){q=wetPlacementTile(s,i,j);wet.set(k,q);}if(q)return null;
  }
  if(wallBlocks(s,p.x,p.y,civMarketCellR)||clear&&!clear(p.x,p.y,civMarketCellR))return null;
  return {...p,road:g.road};
 };
}
function civMarketCellOutline(cells){
 const keys=new Set(cells.map(p=>civMarketKey(p.i,p.j))),edges=new Map(),outgoing=new Map();
 const add=(a,b,dir)=>{
  const k=civMarketKey(...a),id=k+'>'+civMarketKey(...b),e={a,b,id,dir};edges.set(id,e);
  let rows=outgoing.get(k);if(!rows)outgoing.set(k,rows=[]);rows.push(e);
 };
 for(const {i,j} of cells){
  if(!keys.has(civMarketKey(i,j-1)))add([i,j],[i+1,j],0);
  if(!keys.has(civMarketKey(i+1,j)))add([i+1,j],[i+1,j+1],1);
  if(!keys.has(civMarketKey(i,j+1)))add([i+1,j+1],[i,j+1],2);
  if(!keys.has(civMarketKey(i-1,j)))add([i,j+1],[i,j],3);
 }
 const rings=[];
 while(edges.size){
  let e=edges.values().next().value,first=e.a,ring=[];
  while(e){
   ring.push(e.a);edges.delete(e.id);
   if(e.b[0]===first[0]&&e.b[1]===first[1])break;
   // Prefer a right turn at a shared corner. This preserves closed rings
   // at pinches and never treats diagonal cells as a connected market.
   const turn=q=>[1,0,3,2][(q.dir-e.dir+4)%4];
   e=(outgoing.get(civMarketKey(...e.b))??[]).filter(q=>edges.has(q.id)).sort((a,b)=>turn(a)-turn(b))[0];
  }
  if(!e||ring.length<4)return null;
  ring=ring.filter((p,i)=>{
   const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];
   return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);
  }).map(([x,y])=>({x:x*civMarketStep,y:y*civMarketStep}));
  const area=ring.reduce((n,p,i)=>{const q=ring[(i+1)%ring.length];return n+p.x*q.y-q.x*p.y;},0)*.5;
  if(area)rings.push({ring,area});
 }
 const outer=rings.filter(q=>q.area>0);
 if(outer.length!==1)return null;
 return {points:outer[0].ring,holes:rings.filter(q=>q.area<0).map(q=>q.ring),area:cells.length*civMarketStep*civMarketStep};
}
function civMarketSlotPoints(s,cells,places,clear,market,depot){
 const keys=new Set(cells.map(p=>civMarketKey(p.i,p.j))),ordered=cells.slice().sort((a,b)=>civGap(a,market)+.18*civGap(a,depot)-civGap(b,market)-.18*civGap(b,depot)||a.i-b.i||a.j-b.j),slots=[];
 for(const p of ordered){
  if(slots.some(q=>civGap(q,p)<2.4))continue;
  // Three cells across each axis reserve a real 1.5 × 1.5 pitch.
  if(![-1,0,1].every(i=>[-1,0,1].every(j=>keys.has(civMarketKey(p.i+i,p.j+j)))))continue;
  if(!civStallGround(s,p.x,p.y,places)||clear&&!clear(p.x,p.y,.95))continue;
  slots.push({x:p.x,y:p.y});if(slots.length>=6)break;
 }
 return slots;
}
const civMarketBounds=m=>[m.x-civMarketSurveyRadius,m.y-civMarketSurveyRadius,m.x+civMarketSurveyRadius,m.y+civMarketSurveyRadius];
function civMarketPlaces(s,m){return Object.values(s.buildings).filter(b=>b.hp>0&&!b.buried&&civGap(b,m)<civMarketSurveyRadius+(b.radius??1)+5);}
export function civicAdvisorMarketPlan(s,f,n,market,depot,step=0,clear=null){
 if(!civAdvisorAt(s,f,n)||f.marketZone||!civicPublicMarket(market,f.id)||!civicPublicSupply(depot,f.id,'store'))return null;
 const places=civMarketPlaces(s,market),bounds=civMarketBounds(market),[l,t,r,b]=bounds,probe=civMarketProbe(s,f,market,places,clear,bounds);
 const cells=new Map();
 for(let j=Math.floor(t/civMarketStep);j<=Math.floor(b/civMarketStep);j++)for(let i=Math.floor(l/civMarketStep);i<=Math.floor(r/civMarketStep);i++){
  const p=probe(civMarketCell(i,j));if(p)cells.set(civMarketKey(i,j),p);
 }
 // Flood every component, ordered by actual usable area, not the first
 // rectangle with one free pitch. A component must meet an existing road.
 const seen=new Set(),patches=[];
 for(const [key,p] of cells){
  if(seen.has(key))continue;
  const rows=[p];seen.add(key);
  for(let at=0;at<rows.length;at++)for(const [dx,dy] of civMarketDirs){
   const k=civMarketKey(rows[at].i+dx,rows[at].j+dy),q=cells.get(k);
   if(q&&!seen.has(k)){seen.add(k);rows.push(q);}
  }
  const frontage=rows.filter(p=>p.road<=civMarketRoadAccess);
  if(rows.length>=civMarketMinCells&&frontage.length)patches.push({rows,frontage});
 }
 patches.sort((a,b)=>b.rows.length-a.rows.length);
 let best=null;
 for(const patch of patches){
  if(best&&Math.min(patch.rows.length,civMarketMaxCells)<best.cells.length)break;
  let selected=patch.rows;
  if(selected.length>civMarketMaxCells){
   // Respect the same 140-square-tile limit as hand-drawn markets. Start
   // on the nearest roadside frontage and retain contiguous cells.
   const start=patch.frontage.sort((a,b)=>civGap(a,market)-civGap(b,market)||a.i-b.i||a.j-b.j)[0];
   selected=[start];const keep=new Set([civMarketKey(start.i,start.j)]);
   outer:for(let at=0;at<selected.length;at++)for(const [dx,dy] of civMarketDirs){
    const k=civMarketKey(selected[at].i+dx,selected[at].j+dy),q=cells.get(k);
    if(q&&!keep.has(k)){keep.add(k);selected.push(q);if(selected.length===civMarketMaxCells)break outer;}
   }
  }
  const slots=civMarketSlotPoints(s,selected,places,clear,market,depot);if(!slots.length)continue;
  const outline=civMarketCellOutline(selected);if(!outline)continue;
  const score=civGap(slots[0],market);
  if(!best||selected.length>best.cells.length||selected.length===best.cells.length&&score<best.score)
   best={zone:{...outline,slots,contour:1},stand:slots[0],cells:selected.map(({i,j})=>({i,j})),score,market:market.id,depot:depot.id};
 }
 return best;
}
// The advisor must visit the site and revalidate every reserved tile,
// including new works or roads laid while they were walking.
export function civicAdvisorMarkMarket(s,f,n,plan,clear=null){
 const market=s.buildings[plan?.market],depot=s.buildings[plan?.depot];
 if(!civAdvisorAt(s,f,n)||f.marketZone||n.inside||!plan?.stand||civGap(n,plan.stand)>1.55||
  !civicPublicMarket(market,f.id)||!civicPublicSupply(depot,f.id,'store')||plan.zone?.contour!==1)return false;
 const places=civMarketPlaces(s,market),probe=civMarketProbe(s,f,market,places,clear,civMarketBounds(market));
 const [l,t,r,b]=civMarketBounds(market),cells=[];
 for(let j=Math.floor(t/civMarketStep);j<=Math.floor(b/civMarketStep);j++)for(let i=Math.floor(l/civMarketStep);i<=Math.floor(r/civMarketStep);i++){
  const cell=civMarketCell(i,j);if(insideMarketZone(plan.zone,cell.x,cell.y))cells.push(probe(cell));
 }
 if(cells.length< civMarketMinCells||cells.length>civMarketMaxCells||cells.some(p=>!p)||!cells.some(p=>p.road<=civMarketRoadAccess))return false;
 const boundary=civMarketCellOutline(cells),slots=civMarketSlotPoints(s,cells,places,clear,market,depot);
 if(!boundary||!slots.length||!slots.some(q=>civGap(q,plan.stand)<.01))return false;
 f.marketZone={...boundary,slots,contour:1,advisor:n.id,x:plan.stand.x,y:plan.stand.y};
 return true;
}

const civRealmCivicCache=new WeakMap();
function civDistrict(s,f){
 let c=civRealmCivicCache.get(s);
 if(!c||c.rev!==s.mapRevision||c.until<=s.time||c.from>s.time){
  c={from:s.time,until:s.time+.65,rev:s.mapRevision,districts:new Map()};
  const at=id=>{
   let r=c.districts.get(id);
   if(!r){r={pop:[],banks:[],stores:[],smiths:[],levies:[],places:[],guests:new Map()};c.districts.set(id,r);}
   return r;
  };
  for(const b of Object.values(s.buildings))if(b.hp>0){
   if(!b.buried)at(b.flag??b.id).places.push(b);
   if(['bank','store','smith','tavern'].includes(b.type))at(b.flag)[b.type==='tavern'?'levies':b.type+'s'].push(b);
  }
  for(const n of Object.values(s.people))if(n.hp>0){
   at(n.flag).pop.push(n);const inn=s.buildings[n.inside];
   if(inn?.type==='tavern'){const guests=at(inn.flag).guests;let rows=guests.get(inn.id);if(!rows)guests.set(inn.id,rows=[]);rows.push(n);}
  }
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
 if(!s.localDialogue||b?.type!=='tavern'||b.hp<=0||p.hp<=0||p.ghost||p.inside!==b.id||Math.round(p.houseHeight??0)||p.houseRamp!=null||civGap(p,b)>b.radius+1||!Object.hasOwn(TAVERN_MENU,k))return civicNo('Enter a tavern and choose an item on the menu.');
 if(!civCoins(b.stock,k))return civicNo('The tavern is out of '+display(k).toLowerCase()+'.');
 const staff=civDistrict(s,s.buildings[b.flag]??{id:b.flag}).pop.some(n=>tavernStaff(n,b)&&n.inside===b.id&&!Math.round(n.houseHeight??0)&&n.houseRamp==null);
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
// Every overnight quote reserves a full meal, water and a distinct
// gift per night. A scarce good commands a higher price; no phantom stock.
const roomMeals=['stew','farmMeal','roastMeat','bread','cheese','driedFruit','berryPreserve','blackberry','salmonberry','huckleberry','serviceberry'];
const roomGifts=['fiber','paper','wood','herbalTea','berryJuice','beer','berryPreserve','driedFruit','blackberry','serviceberry','bread','cheese'];
export function tavernRoomQuote(s,b,nights=1,prices=new Map()){
 if(!Number.isSafeInteger(nights)||nights<1||nights>7||b?.type!=='tavern'||b.hp<=0)return null;
 const goods={...b.stock},bundles=[],priceOf=k=>{
  if(!prices.has(k))prices.set(k,Math.max(1,tavernPrice(s,b,k)||civicRetailPrice(s,k,b.flag)||itemPrice(k)||1));
  return prices.get(k);
 };
 let cost=0;
 for(let i=0;i<nights;i++){
  const food=roomMeals.find(k=>civCoins(goods,k)>0);
  if(!food||!civCoins(goods,'water'))return null;
  goods[food]--;goods.water--;
  const gift=roomGifts.find(k=>civCoins(goods,k)>0);
  if(!gift)return null;
  goods[gift]--;
  const amount=k=>Math.ceil(priceOf(k)*(1+Math.max(0,4-civCoins(goods,k))*.10));
  cost+=Math.max(1,Math.ceil((amount(food)+amount('water')+amount(gift))*.9))+2;
  bundles.push({food,water:'water',gift});
 }
 return {cost,bundles,signature:bundles.map(x=>x.food+','+x.gift).join(';')};
}
export function sellTavernLodging(s,n,b,clerk,h={}){
 if(!s.localDialogue||b?.type!=='tavern'||b.hp<=0||n.hp<=0||n.ghost||n.inside!==b.id||clerk?.inside!==b.id||
  Math.round(n.houseHeight??0)!==0||Math.round(clerk.houseHeight??0)!==0||n.houseRamp!=null||clerk.houseRamp!=null||
  civGap(n,clerk)>1.8||!tavernStaff(clerk,b)||clerk.bed||clerk.combat)return civicNo('Speak to a working tavern clerk on the ground floor.');
 const quote=tavernRoomQuote(s,b,h.nights??1);
 if(!quote)return civicNo('There are not enough provisions for every night of that stay.');
 const {cost,bundles,signature}=quote,purse=!n.role&&civCoins(n.civic?.purse)>=cost?n.civic.purse:n.pack;
 if(n.role&&(h.quote!==cost||h.signature!==signature))return civicNo('The supply or price has changed. Select a room again.');
 if(civCoins(purse)<cost)return civicNo('This stay costs '+cost+' gold.');
 if(!n.role&&h.talk&&!h.talk(s,n,clerk,1.2,{ask:'May I rent a room?',reply:'Your room and provisions are reserved upstairs. '+cost+' gold, please.'}))return civicNo('Wait for the clerk to finish speaking.');
 bindMarketBag(b);if(n.role)bindMarketBag(n,purse);
 civMove(purse,b.stock,'gold',cost);
 // Reserve actual finite items now, so the room cannot be advertised
 // using a dinner somebody has already bought. Guest stock is private.
 for(const bundle of bundles)for(const k of Object.values(bundle)){withdrawMarketOrigin(b.stock,k,1);civIncrement(b.stock,k,-1);}
 civRecordLevy(s,b,cost);civicWork(s,clerk,1);
 civSaleNote(s,h,'tavern.lodging',{person:n.id,tavern:b.id,amount:cost,town:b.flag});
 return {...civicOk('Rented an upstairs room for '+cost+' gold.'),cost,bundles};
}
const civTavernStockable=(s,b,st,k,h,m)=>{
 const spendable=civSpendable(s,st,k,h);
 if(!spendable||!s.buildings[b.flag]?.generated||k!=='water'&&!isEdibleFood(k))return spendable;
 const population=m.pop.filter(n=>n.settled&&!n.child&&!n.dead&&!n.ghost).length;
 const available=m.stores.reduce((sum,bin)=>sum+civSpendable(s,bin,k==='water'?'water':'food',h),0);
 return Math.min(spendable,Math.max(0,available-civicTavernReserve(population)));
};
// Grain must leave seed in the source; the tavern only gets the harvest
// surplus. Other staples retain the original civic reserves.
function tavernSupplyAvailable(s,b,st,k,h,m){
 if(st.claimedBy||st.npcBusinessDeed||st.estateUnclaimed)return 0;
 if(k==='grain')return Math.max(0,civSpendable(s,st,k,h)-2);
 return civTavernStockable(s,b,st,k,h,m);
}
const tavernStaff=(n,b)=>n?.hp>0&&n.job===b?.id&&!n.event&&!n.party&&!n.unit&&!n.messenger&&!n.watch&&!n.adventurer;
const tavernDrinks=['beer','herbalTea','berryJuice','water'];
const tavernInputs=new Set(['grain','water','wood','malt','wort','woodSorrel','blackberry','serviceberry','meat','meal','dough','farmEgg','fiber','paper']);
const tavernGoods=[...new Set([...civTavernItems,...tavernInputs])];
export function tavernStaffRole(n){return n?.civic?.tavernRole??null;}
function assignTavernRole(s,n,b,m){
 const assigned=m.tavernRoles??=new Map();
 let roster=assigned.get(b.id);
 if(!roster){roster=m.pop.filter(q=>tavernStaff(q,b)).sort((a,b)=>a.id.localeCompare(b.id));assigned.set(b.id,roster);}
 const chosen=roster.find(q=>q.civic?.tavernRole==='counter')??roster[0];
 for(const q of roster)civEnsure(q,'civic').tavernRole=q===chosen?'counter':'server';
 return n.civic.tavernRole;
}
function tavernRecipeSelection(s,b){
 if(!b.stock)return null;
 // One paid batch at a time; prioritize the next stage of the beer supply
 // chain, reserving a seed grain and sane ingredient/retail quantities.
 const recipes=industryRecipes('tavern',s);
 const priority={beer:0,wort:1,malt:2,herbalTea:3,berryJuice:4,roastMeat:5,stew:6,farmMeal:7,bread:8,berryPreserve:9};
 return recipes.filter(r=>civCoins(b.stock,r.item)<(r.item==='beer'?8:r.item==='wort'?4:r.item==='malt'?3:4)&&
  Object.entries(r.inputs).every(([k,num])=>civCoins(b.stock,k)>=num)).sort((a,b)=>(priority[a.item]??20)-(priority[b.item]??20))[0]??null;
}
function tavernRecipeWork(s,n,b,dt,h){
 const pending=b.tavernBatch;
 if(pending){
  if(s.time<pending.ready)return false;
  // Completed physical work remains at the brewery while staff are absent.
  for(const [k,num] of Object.entries(pending.outputs)){
   civIncrement(b.stock,k,num);stampMarketBag(b,k,b.flag,num);
  }
  delete b.tavernBatch;civicWork(s,n,1);return true;
 }
 const r=tavernRecipeSelection(s,b);if(!r)return false;
 if(!civHandoff(s,n,b,dt,h,true))return true;
 bindMarketBag(b);
 for(const [k,num] of Object.entries(r.inputs)){withdrawMarketOrigin(b.stock,k,num);civIncrement(b.stock,k,-num);}
 b.tavernBatch={item:r.item,inputs:{...r.inputs},outputs:industryOutputs(r),ready:s.time+industryBatchSeconds(r,b)};
 civSaleNote(s,h,'tavern.production_started',{tavern:b.id,item:r.item,worker:n.id});
 return true;
}
function chooseTavernDrink(s,b,patron){
 const budget=Math.max(civCoins(patron.civic?.purse),civCoins(patron.pack));
 return tavernDrinks.find(k=>civCoins(b.stock,k)>0&&tavernPrice(s,b,k)<=budget)??null;
}
function tavernServeNPC(s,n,b,patron,drink,h,offered){
 if(n.inside!==b.id||patron.inside!==b.id||Math.round(n.houseHeight??0)||Math.round(patron.houseHeight??0)||n.houseRamp!=null||patron.houseRamp!=null||civGap(n,patron)>2.4)return false;
 const wants=drink&&(!offered||patron.civic?.tavernVisit||(patron.water??100)<82||hash(s.seed,patron.x,patron.y,Math.floor(s.time)+3113)<.22)&&(patron.civic?.tavernServedAt??0)<=s.time;
 const ask=offered?'Would you like a drink?':drink?'May I have '+display(drink).toLowerCase()+'?':'Is anything available to drink?';
 const reply=offered?(wants?'Yes, '+display(drink).toLowerCase()+' please.':'No, thank you.'):(wants?'Certainly. Here you are.':'Not just now, sorry.');
 if(h.talk&&!h.talk(s,offered?n:patron,offered?patron:n,1.2,{ask,reply}))return false;
 const pc=civEnsure(patron,'civic');pc.tavernServedAt=s.time+24;
 if(wants){
  const cost=tavernPrice(s,b,drink),bag=civCoins(patron.civic?.purse)>=cost?patron.civic.purse:patron.pack;
  const sold=buyTavernServing(s,patron,b,drink,h);
  if(sold.ok){
   if(civCoins(bag,drink)){civIncrement(bag,drink,-1);patron.water=Math.min(100,(patron.water??0)+DRINK_HYDRATION[drink]);}
   civicWork(s,n,1);
  }
 }
 return true;
}
function tavernPatronVisit(s,n,b,dt,h,m){
 if(n.adventurer||b?.type==='tavern'||n.party||n.unit||n.event||n.leader||n.advisor||n.messenger||n.watch||n.child||n.combat||n.civicBuild||n.civicSupply)return false;
 const c=civEnsure(n,'civic');
 if(!c.tavernVisit){
  if(c.tavernVisitAt==null)c.tavernVisitAt=s.time+8+hash(s.seed,n.x,n.y,3104)*30;
  if(c.tavernVisitAt>s.time)return false;
  c.tavernVisitAt=s.time+20+hash(s.seed,n.x,n.y,3107)*26;
  // Settled citizens' meal system often fills their meters. A tavern is
  // also a leisure destination, so social drinkers exist independently
  // of physical thirst; cap concurrent visits to preserve the workforce.
  if(!h.tavernNeedsRest?.(s,n)&&(n.water??100)>=72&&hash(s.seed,n.x,n.y,Math.floor(s.time)+3108)>.28||
   m.pop.filter(q=>q.civic?.tavernVisit).length>=6)return false;
 }
 const inn=c.tavernVisit&&s.buildings[c.tavernVisit]||civNearest(m.levies.filter(x=>x.type==='tavern'&&x.hp>0&&m.pop.some(q=>tavernStaff(q,x)&&q.civic?.tavernRole==='counter'&&q.inside===x.id)&&(chooseTavernDrink(s,x,n)||h.tavernNeedsRest?.(s,n))),n);
 if(!inn?.hp){delete c.tavernVisit;delete c.tavernVisitUntil;c.tavernVisitAt=s.time+12;return false;}
 if(!c.tavernVisit){c.tavernVisit=inn.id;c.tavernVisitUntil=s.time+95;}
 if(c.tavernVisitUntil<=s.time){delete c.tavernVisit;delete c.tavernVisitUntil;c.tavernVisitAt=s.time+32;return false;}
 const server=m.pop.find(q=>tavernStaff(q,inn)&&q.civic?.tavernRole==='server'&&q.inside===inn.id);
 // Choose a real table seat first. A circulating server can take the
 // order there, while solo counter inns retain their existing walk-up route.
 if(h.tavernRest&&(server||h.tavernNeedsRest?.(s,n)||(c.tavernServedAt??0)>s.time)){
  const rest=h.tavernRest(s,n,inn,dt,{force:true,hold:c.tavernVisitUntil>s.time+12&&(!!server&&(c.tavernServedAt??0)<=s.time)});
  if(rest==='resting'||rest==='seeking')return true;
  if(rest==='done'&&(server||(c.tavernServedAt??0)>s.time)){delete c.tavernVisit;delete c.tavernVisitUntil;c.tavernVisitAt=s.time+32;return false;}
 }
 if((c.tavernServedAt??0)>s.time){if(h.tavernStanding&&c.tavernVisitUntil>s.time+12){const r=h.tavernStanding(s,n,inn,dt,'idle');if(r==='ready'||r==='seeking'||r==='waiting')return true;}delete c.tavernVisit;delete c.tavernVisitUntil;c.tavernVisitAt=s.time+32;return false;}
 const counter=m.pop.find(q=>tavernStaff(q,inn)&&q.civic?.tavernRole==='counter'&&q.inside===inn.id);
 if(!counter){delete c.tavernVisit;c.tavernVisitAt=s.time+12;return false;}
 if(n.inside!==inn.id||civGap(n,counter)>1.8){
  if(n.inside!==inn.id)civHandoff(s,n,inn,dt,h,true);
  else if(h.tavernStanding)h.tavernStanding(s,n,inn,dt,'counter',counter);
  else h.walk(s,n,{x:counter.x+(n.x-counter.x)*.6,y:counter.y+(n.y-counter.y)*.6},dt,2.0);
  return true;
 }
 tavernServeNPC(s,counter,inn,n,chooseTavernDrink(s,inn,n),h,false);return true;
}
function civTavernWork(s,n,b,dt,h,m){
 const c=civEnsure(n,'civic');
 if(c.tavernCargo&&c.tavernCargo.tavern!==b?.id){
  const old=s.buildings[c.tavernCargo.tavern];
  const dest=old?.hp>0?old:civNearest(m.stores,n);
  if(!dest)return false; // Keep carrying it until a valid depot exists.
  if(!civHandoff(s,n,dest,dt,h,dest.type==='tavern'))return true;
  bindMarketBag(c.tavernCargo,c.tavernCargo.goods);bindMarketBag(dest);
  for(const k of tavernGoods)civMove(c.tavernCargo.goods,dest.stock,k,civCoins(c.tavernCargo.goods,k));
  delete c.tavernCargo;return true;
 }
 if(b?.type!=='tavern'||b.hp<=0)return false;
 if(c.tavernCargo){
  bindMarketBag(c.tavernCargo,c.tavernCargo.goods);bindMarketBag(b);
  if(!civHandoff(s,n,b,dt,h,true))return true;
  for(const k of tavernGoods)civMove(c.tavernCargo.goods,b.stock,k,civCoins(c.tavernCargo.goods,k));
  delete c.tavernCargo;civicWork(s,n,1);
 }
 const duringShift=h.onShift??civicShift(s);
 const role=assignTavernRole(s,n,b,m);
 const solo=role==='counter'&&m.tavernRoles.get(b.id)?.length===1;
 const guests=m.guests?.get(b.id)??m.pop;
 const patronPresent=solo&&guests.some(q=>q!==n&&q.hp>0&&q.inside===b.id&&q.job!==b.id);
 const opening=Object.values(b.tavernGuests??{}).some(v=>v>s.time)||civDaylight(s)&&guests.some(q=>q!==n&&q.hp>0&&q.inside===b.id&&q.job!==b.id&&(q.civic?.tavernVisit===b.id||q.adventurer===b.id||q.adventureCompany));
 // A solo keeper may collect provisions when no customer is present. During
 // a delivery the counter is genuinely unstaffed, not silently served.
 if(solo&&duringShift&&!patronPresent&&!opening&&(c.tavernCheckAt??0)<=s.time){
  c.tavernCheckAt=s.time+10/buildingWorkRate(b);
  c.tavernSource=civNearest(m.stores.filter(st=>st.hp>0&&tavernGoods.some(k=>civCoins(b.stock,k)<=3&&tavernSupplyAvailable(s,b,st,k,h,m)>0)),n)?.id??null;
 }
 if(role==='counter'&&(duringShift||opening)&&(!c.tavernSource||!solo||patronPresent||opening)){
  // Do not abandon the counter to collect a shipment: the serving worker
  // carries it. A tiny one-person inn remains open, including a paid batch.
  const point=h.workPoint?.(s,b,-2);
  if(point){h.walk(s,n,{...point,inside:b.id,floor:0,houseHeight:0},dt,2.0);}else civHandoff(s,n,b,dt,h,true);
  if(n.inside===b.id&&b.tavernBatch?.ready<=s.time)tavernRecipeWork(s,n,b,dt,h);
  if(n.inside===b.id&&!b.tavernBatch&&solo){
   const r=tavernRecipeSelection(s,b);
   if(r){for(const [k,num] of Object.entries(r.inputs)){withdrawMarketOrigin(b.stock,k,num);civIncrement(b.stock,k,-num);}
    b.tavernBatch={item:r.item,inputs:{...r.inputs},outputs:industryOutputs(r),ready:s.time+industryBatchSeconds(r,b)};}
  }
  return true;
 }
 if(role==='server'&&(duringShift||opening)&&n.inside===b.id&&(c.tavernOfferAt??0)<=s.time){
  const eligible=guests.filter(q=>q!==n&&q.inside===b.id&&q.hp>0&&q.job!==b.id&&!q.combat&&!q.child&&!q.bed&&!Math.round(q.houseHeight??0)&&q.houseRamp==null&&
   (q.civic?.tavernServedAt??0)<=s.time);
  // Real seated customers are first, regardless of how close somebody
  // standing is. Then the server offers a drink to the remaining guests.
  const patron=civNearest(eligible.filter(q=>q.seatPose>0),n)??civNearest(eligible,n);
  if(patron){
   if(civGap(n,patron)>1.8){if(h.tavernStanding)h.tavernStanding(s,n,b,dt,'service',patron);else h.walk(s,n,{x:patron.x+(n.x-patron.x)*.5,y:patron.y+(n.y-patron.y)*.5,inside:b.id},dt,2.1);return true;}
   if(tavernServeNPC(s,n,b,patron,chooseTavernDrink(s,b,patron),h,true))c.tavernOfferAt=s.time+5;
   else c.tavernOfferAt=s.time+1;
   return true;
  }
  c.tavernOfferAt=s.time+3;
 }
 if(role==='server'&&duringShift&&tavernRecipeWork(s,n,b,dt,h))return true;
 if(role==='server'&&duringShift&&(c.tavernCheckAt??0)<=s.time){
  c.tavernCheckAt=s.time+3/buildingWorkRate(b);
  c.tavernSource=civNearest(m.stores.filter(st=>st.hp>0&&tavernGoods.some(k=>civCoins(b.stock,k)<=3&&tavernSupplyAvailable(s,b,st,k,h,m)>0)),n)?.id??null;
 }
 const src=duringShift&&s.buildings[c.tavernSource];
 if(c.tavernSource&&!src?.hp)delete c.tavernSource;
 if(src?.hp>0&&src.flag===b.flag){
  if(!civHandoff(s,n,src,dt,h))return true;
  const goods={},cargo={tavern:b.id,goods};
  bindMarketBag(src);bindMarketBag(cargo,goods);
  for(const k of tavernGoods)civMove(src.stock,goods,k,Math.min(8-civCoins(b.stock,k),tavernSupplyAvailable(s,b,src,k,h,m)));
  if(Object.keys(goods).length)c.tavernCargo=cargo;
  c.tavernSource=null;
  return true;
 }
 if(duringShift||opening){
  if(h.tavernStanding&&role==='server')h.tavernStanding(s,n,b,dt,'idle');else civHandoff(s,n,b,dt,h,true);return true;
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
 return [...Object.values(b.civicGear??{}).filter(v=>v.durability>0&&!GEAR[v.kind]?.spellMedia&&condition(v.kind)).map(item=>({item,kind:item.kind,rarity:item.rarity})),
  ...Object.keys(GEAR).filter(k=>!GEAR[k]?.spellMedia&&civCoins(b.stock,k)>0&&condition(k)).map(kind=>({kind,rarity:Math.max(0,Math.min(4,(b.qualities?.[kind]??1)-1))}))];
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
  q.source=src?.id??null;
  if(src&&!civHandoff(s,n,src,dt,h))return true;
  if(src){
   bindMarketBag(src);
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
   if(replacement){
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

// Off-duty and unassigned citizens have their own short, private outing
// intent, not a new job or a global flag rendezvous. Visits are deliberately
// bounded, staggered, and use the established local market's actual cash,
// shelves, ownership, prices, and walking paths.
const idleOutings=new WeakMap();
const idlePersonalRaw=new Set(['wood','fiber','stone','ore','crystal','seed','dirt']);
const idleVisitTypes=new Set(['market','tavern','smith','bakehouse','loomhouse','joinery','pottery','dyehouse','tannery','glassworks','gristmill','farmstead','gatherer','lumber','mine','well','posthouse','bank','school']);
const idlePurchases=['bread','driedFruit','cheese','berryPreserve','water','wood','fiber','woolCloth','wovenCloth','paper'];
const idleOpenVendor=(s,n,v)=>v!==n&&v.flag===n.flag&&v.hp>0&&civStalled(v)&&v.civicStall.stock&&v.civicStall.till&&!v.combat&&!v.bed&&
 (v.inside??null)===(v.civicStall.counter??null)&&civGap(v,v.civicStall)<2.55&&
 (!v.civicStall.counter||s.buildings[v.civicStall.counter]?.hp>0)&&
 (!s.buildings[v.job]||s.buildings[v.job].type!=='market'||civicPublicMarket(s.buildings[v.job],v.flag));
function personalSurplus(s,n,v,h){
 const purse=civicPurse(n),q=v.civicStall,holder=n.civic;
 bindMarketBag(holder,purse);bindMarketBag(q);
 // Only a citizen's private purse or household supplies are eligible.
 // Their work pack, assigned cargo, equipment and reserved needs are not.
 for(const bag of [purse,n.householdGoods]){
  if(!bag)continue;
  for(const k of Object.keys(bag).filter(k=>k!=='gold'&&civForSale.has(k)).slice(0,12)){
   const reserve=isEdibleFood(k)||k==='water'||k==='wood'?4:2;
   if(civCoins(bag,k)<=reserve||civCoins(q.stock,k)>=civicStockLimit(k))continue;
   if(!idlePersonalRaw.has(k)&&(bag!==purse||!marketMadeAvailable(s,holder,k,n.flag,purse)))continue;
   const retail=civPriceOf(s,k,h,n.flag),cost=Math.max(1,Math.min(retail,Math.floor(retail*.58)));
   if(civCoins(q.till)>=cost)return {bag,k,cost};
  }
 }
 return null;
}
function leisureBuy(s,n,v,h){
 const purse=civicPurse(n),cash=civCoins(purse);
 const reserved=civCoins(purse,'water')+civCoins(n.householdGoods,'water')<2||civCoins(purse,'food')+civCoins(n.householdGoods,'food')<2?4:1;
 for(const k of idlePurchases){
  if(civCoins(purse,k)+civCoins(n.householdGoods,k)>=3||!civicStallQuantity(s,v,k))continue;
  if(civPriceOf(s,k,h,n.flag)+reserved<=cash)return k;
 }
 return null;
}
function idleTrade(s,n,v,h,preferred){
 if(!idleOpenVendor(s,n,v)||(n.inside??null)!==(v.civicStall.counter??null)||civGap(n,v)>2.4||civGap(n,v.civicStall)>2.55)return false;
 if(preferred==='sell'){
  const offer=personalSurplus(s,n,v,h);
  if(offer){
   if(h.talk&&!h.talk(s,n,v,1.2,{ask:'Would you buy my spare '+display(offer.k).toLowerCase()+'?',reply:'Yes, for '+offer.cost+' gold.'}))return false;
   civMove(offer.bag,v.civicStall.stock,offer.k,1,offer.bag===civicPurse(n)?n.flag:null,realmCalendarTime(s));
   civMove(v.civicStall.till,civicPurse(n),'gold',offer.cost);recordMarketTrade(s,n.flag,'sell',offer.k,1);
   civSaleNote(s,h,'market.citizen_resale',{person:n.id,vendor:v.id,item:offer.k,amount:offer.cost,town:n.flag});return true;
  }
 }
 const k=leisureBuy(s,n,v,h);if(!k)return false;
 bindMarketBag(n.civic,civicPurse(n));return civBuyStall(s,n,v,k,h).ok;
}
export function civicIdleOuting(s,n,f,dt,h={}){
 if(!s.localDialogue||!n.settled||!n.hp||!f?.hp||n.child||n.leader||n.advisor||n.watch||n.unit||n.party||n.event||n.messenger||n.postalDuty||n.adventurer||n.adventureCompany||n.customJob||n.civicVocation||n.task||n.combat||n.rescue||n.bodyCarry||n.workCargo||n.civicBuild||n.civicSupply||n.civicStall||n.civic?.tavernCargo||n.civic?.bankCargo||!civDaylight(s)){
  idleOutings.delete(n);return false;
 }
 let plan=idleOutings.get(n);const m=civDistrict(s,f);
 if(plan?.flag!==f.id||plan?.expires<=s.time){plan=null;idleOutings.delete(n);}
 if(plan?.until>s.time)return true;
 if(plan?.until){plan={...plan,last:plan.target,until:0,target:null};idleOutings.set(n,plan);}
 if(!plan?.target){
  const salt=(plan?.salt??0)+1,seed=hash(s.seed,n.x,n.y,Math.floor(s.time/7)+salt*617);
  const former=plan?.last;
  // Only select a real trade if a merchant has both the stock/cash and a
  // useful transaction. Otherwise a storefront or street visit is enough.
  const vendors=m.pop.filter(v=>idleOpenVendor(s,n,v)&&v.id!==former);
  const ranked=vendors.sort((a,b)=>civGap(n,a)-civGap(n,b)).slice(0,4);
  let offer=null;
  if(seed<.6){
   for(const vendor of ranked){
    const sell=personalSurplus(s,n,vendor,h),buy=leisureBuy(s,n,vendor,h);
    if(sell||buy){offer={target:vendor.id,kind:'market',trade:sell?'sell':'buy'};break;}
   }
  }
  if(!offer){
   const stores=m.places.filter(b=>b.id!==former&&b.hp>0&&idleVisitTypes.has(b.type)&&b.claimedBy==null&&!b.npcBusinessDeed&&!b.buried&&!b.estateUnclaimed&&!b.fieldCamp);
   const occupied=new Map(),used=[];
   for(const a of m.pop){const v=idleOutings.get(a);if(v?.target&&v.expires>s.time){occupied.set(v.target,(occupied.get(v.target)??0)+1);if(v.point&&!v.inside&&a!==n)used.push(v.point);}}
   const rank=b=>(occupied.get(b.id)??0)*9+civGap(n,b)*.32+hash(s.seed,b.x,b.y,Math.floor(seed*10000)+salt*97)*12;
   stores.sort((a,b)=>rank(a)-rank(b));
   const lots=stores.length?stores:m.places.filter(b=>b.id!==f.id&&b.id!==former&&b.hp>0&&!b.buried).sort((a,b)=>rank(a)-rank(b));
   for(const lot of lots.slice(0,10)){
    const retail=['market','tavern','smith','bakehouse'].includes(lot.type)&&(occupied.get(lot.id)??0)<2&&
     !lot.door?.locked&&m.pop.some(a=>a.job===lot.id&&a.hp>0&&a.inside===lot.id&&!a.combat&&!a.bed);
    const indoor=retail?h.outingInterior?.(s,n,lot,salt):null;
    const point=indoor??h.outingPoint?.(s,n,lot,f,salt,used)??(!h.outingPoint?h.atBuilding?.(lot):null);
    if(point){offer={target:lot.id,kind:'visit',point,inside:indoor?lot.id:null};break;}
   }
   if(!offer){
    const point=h.outingPoint?.(s,n,f,f,salt,used);
    if(point)offer={target:'street:'+salt,kind:'street',point};
   }
  }
  if(!offer)return false;
  plan={...offer,flag:f.id,salt,last:former,expires:s.time+35};idleOutings.set(n,plan);
 }
 if(plan.kind==='market'){
  const v=s.people[plan.target];
  if(!idleOpenVendor(s,n,v)){plan.until=s.time+1;return true;}
  const q=v.civicStall;
  if((n.inside??null)!==(q.counter??null)||civGap(n,v)>1.7||civGap(n,q)>2){
   // The stall sits inside a market or outdoors; the normal walker enters
   // through the actual door. Approach the merchant, never the banner.
   const point={x:q.x+(n.x-q.x)*.15,y:q.y+(n.y-q.y)*.15,inside:q.counter??null};
   h.walk(s,n,point,dt,2.45);return true;
  }
  idleTrade(s,n,v,h,plan.trade);plan.until=s.time+3.5;return true;
 }
 if(plan.kind==='visit'&&!s.buildings[plan.target]?.hp){plan.until=s.time+1;return true;}
 if(plan.inside&&s.buildings[plan.target]?.type==='tavern'&&h.tavernRest){const inn=s.buildings[plan.target],rest=h.tavernRest(s,n,inn,dt,{force:true,hold:plan.expires>s.time+6});if(rest==='resting'||rest==='seeking')return true;if(h.tavernStanding&&h.tavernStanding(s,n,inn,dt,'idle')!=='unavailable')return true;plan.until=s.time+1;return false;}
 if(!h.walk(s,n,plan.point,dt,2.3)||(n.inside??null)!==(plan.inside??null))return true;
 // Stop briefly at the storefront, greet another visitor if present, then
 // pick a different stop. The cooldown is spent here, not at the flag.
 const visitor=m.pop.find(other=>other!==n&&other.hp>0&&!other.combat&&!other.bed&&(other.inside??null)===(n.inside??null)&&civGap(n,other)<1.8&&idleOutings.get(other)?.until>s.time);
 if(visitor)h.talk?.(s,n,visitor,1.2,{ask:'How is your day going?',reply:'Not too badly. I am having a look around.'});
 plan.until=s.time+3+hash(s.seed,n.x,n.y,plan.salt+331)*4;return true;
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
 if(!marketWork&&!bankWork&&!shopping&&!tavernWork&&!c.tavernVisit&&!h.leisure&&!(b?.hp>0&&!n.adventurer&&civicShift(s)))return false;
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
 if(!tavernWork&&(h.leisure||c.tavernVisit||(h.onShift??civicShift(s)))&&tavernPatronVisit(s,n,b,dt,h,m))return true;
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
