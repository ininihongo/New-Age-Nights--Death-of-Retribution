import {cargoQuantity,itemBagWeight} from './item-mass.mjs';
import {recordMarketTrade} from './market-pricing.mjs';
import {COMMODITIES,GEAR,REALM_SPELLS,display} from './rules.mjs';
import {INDUSTRY_RECIPES,INDUSTRY_RAW} from './industry.mjs';
import {buildingLevel,realmStoreLimit} from './building-levels.mjs';
import {DAY,realmCalendarTime} from './world.mjs';

const shopSides=['buy','sell'];
const shopItems=new Set(COMMODITIES.filter(k=>k!=='gold'));
const shopObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const shopOwn=(o,k)=>shopObject(o)&&Object.hasOwn(o,k)?o[k]:undefined;
const shopCount=(o,k)=>{const n=shopOwn(o,k);return Number.isSafeInteger(n)&&n>0?n:0;};
const shopError=message=>({ok:false,message});
const shopSet=(o,k,n)=>{if(n>0)o[k]=n;else delete o[k];};
// Manufactured stock is a subset of a physical stack; keep actual inventory
// untouched, but only offer units with verified origin in this settlement.
const marketMade=new Set([...Object.keys(GEAR),'arrows','bolts',...Object.values(REALM_SPELLS).map(r=>r.scroll),
 ...Object.keys(INDUSTRY_RECIPES).filter(k=>!Object.hasOwn(INDUSTRY_RAW,k))]);
const livestockLotGoods=new Set(['farmEgg','freshMilk','rawWool','manure','meat','hide','feather','cheese','farmMeal','woolYarn','woolCloth','compost']);
const livestockLocalGoods=new Set(['farmEgg','freshMilk','rawWool','manure']);
const livestockShelfDays={farmEgg:5,freshMilk:2,meat:3,cheese:12,farmMeal:4};
const cleanLivestockOrigin=(item,lot)=>livestockLotGoods.has(item)&&Number.isFinite(lot?.since)&&lot.since>=0&&lot.since<1e12?
 {since:lot.since,grade:Number.isSafeInteger(lot.grade)?Math.max(1,Math.min(5,lot.grade)):null,
  producer:typeof lot.producer==='string'?lot.producer.slice(0,100):null}:null;
const livestockFresh=(item,row,now)=>!Number.isFinite(now)||!Object.hasOwn(livestockShelfDays,item)||!Number.isFinite(row.since)||
 now-row.since<DAY*livestockShelfDays[item];
const marketOriginHolders=new WeakMap(),marketOriginRealms=new WeakSet();
export const marketMakes=k=>marketMade.has(k)||livestockLocalGoods.has(k);
export const strictTownMarkets=s=>s.directed&&s.retribution===1;
export function bindMarketBag(holder,bag=holder?.stock??holder?.pack){
 if(holder&&shopObject(bag))marketOriginHolders.set(bag,holder);
 return bag;
}
export function bindRealmMarketBags(s){
 if(!strictTownMarkets(s)||marketOriginRealms.has(s))return;
 marketOriginRealms.add(s);
 for(const group of [s.players,s.people,s.drops,s.buildings])for(const holder of Object.values(group??{})){
  if(holder.marketOrigins)bindMarketBag(holder);
  if(holder.civicStall?.marketOrigins)bindMarketBag(holder.civicStall);
 }
}
// Optional origins are receipts for actual units, not inventory. Keep oldest
// dates when merging lots; a carry/transfer or legacy upgrade can't refresh food.
export function stampMarketBag(holder,item,flag,amount,bag=holder?.stock??holder?.pack,lot=null){
 const metadata=cleanLivestockOrigin(item,lot);
 if(!metadata&&(typeof flag!=='string'||!flag||!marketMakes(item))||!Number.isSafeInteger(amount)||amount<=0||!shopCount(bag,item))return;
 flag=typeof flag==='string'&&flag?flag:'@wild';
 bindMarketBag(holder,bag);
 const rows=(holder.marketOrigins??={})[item]??=[];
 const marked=rows.reduce((n,row)=>n+row.amount,0),added=Math.min(amount,shopCount(bag,item)-marked);
 if(added<=0)return;
 const row=rows.find(v=>v.flag===flag&&(!metadata?v.since==null:
  v.producer===metadata.producer&&v.grade===metadata.grade&&v.since===metadata.since));
 if(row){row.amount+=added;return;}
 if(metadata&&rows.length>=28){
  const same=rows.find(v=>v.flag===flag&&Number.isFinite(v.since));
  if(same){same.amount+=added;same.since=Math.min(same.since,metadata.since);same.grade=Math.min(same.grade??1,metadata.grade??1);same.producer='Pooled farm lot';return;}
  // Once there are many distinct locations we keep the real physical count,
  // but do not assert an origin that was not recorded.
  if(rows.length>=48)return;
 }
 rows.push({flag,amount:added,...metadata});
}
export function withdrawMarketOrigin(bag,item,count,onlyFlag=null,freshAt=null){
 const holder=marketOriginHolders.get(bag),rows=holder?.marketOrigins?.[item],removed=[];
 if(!rows||!(count>0))return removed;
 for(const row of rows){
  if(onlyFlag!==null&&row.flag!==onlyFlag||!livestockFresh(item,row,freshAt))continue;
  const amount=Math.min(count,row.amount);if(!amount)continue;
  row.amount-=amount;count-=amount;removed.push({...row,amount});if(!count)break;
 }
 const remaining=rows.filter(row=>row.amount>0);
 if(remaining.length)holder.marketOrigins[item]=remaining;else delete holder.marketOrigins[item];
 if(!Object.keys(holder.marketOrigins).length)delete holder.marketOrigins;
 return removed;
}
export function receiveMarketOrigins(bag,item,rows){
 const holder=marketOriginHolders.get(bag);
 if(holder&&rows?.length)for(const row of rows)stampMarketBag(holder,item,row.flag,row.amount,bag,row);
}
export function copyMarketOrigins(from,holder,to=holder?.pack){
 const rows=marketOriginHolders.get(from)?.marketOrigins;
 if(rows)for(const [k,origins] of Object.entries(rows))for(const row of origins)stampMarketBag(holder,k,row.flag,row.amount,to,row);
}
export function farmGoodsReceipt(holder,bag,item,now){
 const rows=(holder?.marketOrigins?.[item]??[]).filter(r=>Number.isFinite(r.since)),count=shopCount(bag,item);
 if(!rows.length||count===0)return null;
 const obsolete=rows.filter(row=>!livestockFresh(item,row,now)).reduce((n,row)=>n+row.amount,0);
 const oldest=rows.reduce((a,b)=>a.since<=b.since?a:b);
 return {tracked:Math.min(count,rows.reduce((n,row)=>n+row.amount,0)),obsolete:Math.min(count,obsolete),
  grade:Math.max(1,Math.min(5,...rows.map(row=>row.grade??1))),oldestDays:Math.floor(Math.max(0,now-oldest.since)*10/DAY)/10};
}
export function marketMadeAvailable(s,holder,item,flag=holder?.flag,bag=holder?.stock){
 const count=shopCount(bag,item),rows=holder?.marketOrigins?.[item]??[],now=rows.some(v=>v.since!=null)?realmCalendarTime(s):null;
 if(!strictTownMarkets(s)||!marketMakes(item))return Math.max(0,count-(farmGoodsReceipt(holder,bag,item,now)?.obsolete??0));
 const marked=rows.filter(row=>row.flag===flag&&livestockFresh(item,row,now)).reduce((n,row)=>n+row.amount,0);
 return Math.min(count,marked);
}
export const SHOP_STACK_LIMIT=500;
export function newShopDraft(){return {buy:{},sell:{}};}

// Validate the draft against authoritative holdings before any subtraction.
// Gold settles net so a sale can help pay for purchases in the same basket.
export function inspectRealmShop(stock,pack,draft,price,quotes=null,maxStack=SHOP_STACK_LIMIT){
 if(!shopObject(stock)||!shopObject(pack)||!shopObject(draft))return shopError('The trading counter is unavailable.');
 let bought=0,sold=0,cost=0,credit=0;
 const order=newShopDraft(),bill=newShopDraft();
 for(const side of shopSides){
  const entries=shopOwn(draft,side);
  if(!shopObject(entries))return shopError('The basket is not valid.');
  for(const [item,count] of Object.entries(entries)){
   if(!shopItems.has(item)||!Number.isSafeInteger(count)||count<1||count>maxStack)return shopError('Choose valid stacks of 1–'+maxStack+' trade goods.');
   if(side==='sell'&&shopOwn(order.buy,item))return shopError('Choose one direction for each item.');
   const rate=price(item,side,count);
   if(!Number.isSafeInteger(rate)||rate<1||!Number.isSafeInteger(rate*count))return shopError('A price at this counter is not available.');
   if(quotes&&shopOwn(shopOwn(quotes,side),item)!==rate)return shopError('Prices changed. Review the basket and refresh its prices.');
   order[side][item]=count;bill[side][item]=rate;
   const origin=side==='buy'?stock:pack, destination=side==='buy'?pack:stock;
   if(shopCount(origin,item)<count)return shopError('There is no longer enough '+display(item).toLowerCase()+' on the '+(side==='buy'?'merchant’s shelf.':'pack side.'));
   if(!Number.isSafeInteger(shopCount(destination,item)+count))return shopError('That stack cannot hold more.');
   if(side==='buy'){bought+=count;cost+=rate*count;}else{sold+=count;credit+=rate*count;}
  }
 }
 if(!bought&&!sold)return shopError('Move a stack across to start a basket.');
 const packGold=shopCount(pack,'gold'),shopGold=shopCount(stock,'gold'),net=cost-credit;
 if(!Number.isSafeInteger(cost)||!Number.isSafeInteger(credit)||!Number.isSafeInteger(packGold-net)||!Number.isSafeInteger(shopGold+net))return shopError('This basket is too large.');
 if(net>packGold)return shopError('You need '+(net-packGold)+' more gold.');
 if(-net>shopGold)return shopError('The merchant needs '+(-net-shopGold)+' more gold.');
 return {ok:true,bought,sold,cost,credit,net,order,bill,packGold,shopGold};
}

// A directed settlement has one inventory network, not a second, synthetic shelf.
// Browsers use a fresh read-only aggregate; the host books each actual building.
const marketBuildings=(s,flag,type)=>flag==null?[]:Object.values(s.buildings??{}).filter(b=>b.hp>0&&!b.buried&&!b.dismantled&&b.flag===flag&&b.type===type&&shopObject(b.stock));
const marketFree=(s,b,k)=>Math.max(0,shopCount(b.stock,k)-Object.values(s.markets??{}).reduce((n,o)=>n+(o.abort?0:shopCount(o.reserves?.[b.id],k)),0));
const marketWeight=(s,bag)=>itemBagWeight(s,bag);
const marketRetail=(s,b,k)=>Math.max(0,marketMadeAvailable(s,b,k)-Math.max(0,shopCount(b.stock,k)-marketFree(s,b,k)));
const marketCapacity=(s,b)=>s.cargoCapacityVersion===1||s.buildingLevels===1?realmStoreLimit(s,b):Infinity;
function marketSupply(s,flag){
 const stores=marketBuildings(s,flag,'store'),banks=marketBuildings(s,flag,'bank');
 return {stores,banks:banks.length?banks:stores};
}
export function townMarketStock(s,flag){
 const {stores,banks}=marketSupply(s,flag),stock={};
 for(const b of stores)for(const k of Object.keys(b.stock))if(shopItems.has(k)){
  const n=marketRetail(s,b,k);if(n)stock[k]=(stock[k]??0)+n;
 }
 for(const b of banks){const n=marketFree(s,b,'gold');if(n)stock.gold=(stock.gold??0)+n;}
 return stock;
}
// Count physically available stock across the settlement, including stock
// moved from the storehouse to operating counters. Cache membership only:
// sales, reservations and deliveries still affect the very next quote.
const quoteMembership=new WeakMap();
function quoteMembers(s,flag){
 let entries=quoteMembership.get(s);
 if(entries?.time!==s.time||!entries){
  const byFlag=new Map();
  const add=(flag,value)=>{if(!flag)return;if(!byFlag.has(flag))byFlag.set(flag,[]);byFlag.get(flag).push(value);};
  for(const b of Object.values(s.buildings??{}))if(['store','tavern','smith'].includes(b.type))add(b.flag,b);
  for(const n of Object.values(s.people??{}))if(n.civicStall?.phase==='open')add(n.flag,n);
  entries={time:s.time,byFlag};quoteMembership.set(s,entries);
 }
 return entries.byFlag.get(flag)??[];
}
export function townMarketPriceStock(s,flag,k=null){
 if(s.marketEconomy!==1)return null;
 const stock={},add=(item,count)=>{if(item!=='gold'&&count)stock[item]=(stock[item]??0)+count;};
 for(const b of quoteMembers(s,flag)){
  if(!(b.hp>0)||b.buried||b.dismantled||b.flag!==flag)continue;
  if(b.civicStall){
   const q=b.civicStall;if(q.phase!=='open'||q.flag!=null&&q.flag!==flag)continue;
   for(const item of k?[k]:Object.keys(q.stock??{}))add(item,marketMadeAvailable(s,q,item,flag));
  }else{
   for(const item of k?[k]:Object.keys(b.stock??{}))add(item,b.type==='store'?marketRetail(s,b,item):shopCount(b.stock,item));
   if(b.type==='smith')for(const gear of Object.values(b.civicGear??{}))if(gear.durability>0&&(!k||k===gear.kind))add(gear.kind,1);
  }
 }
 return stock;
}
export function realmShopStock(s,p,id){
 if(typeof id!=='string'||id.length>100||!(p.hp>0)||p.ghost)return null;
 const market=shopOwn(s.known,id);
 if(s.directed){
  const room=shopOwn(s.buildings,p.inside),town=shopOwn(s.director?.towns,id);
  if(!town||!(room?.hp>0)||room.buried||Math.round(p.houseHeight??0)||p.houseRamp!=null||room.type!=='market'||room.flag!==town.flag)return null;
  return marketBuildings(s,town.flag,'store').length?townMarketStock(s,town.flag):null;
 }
 return shopObject(market?.stock)&&Math.hypot(p.x-market.x,p.y-market.y)<=4?market.stock:null;
}

// Build an atomic per-store plan. Buy withdrawals run before incoming sales so
// one basket can use shelf space it just cleared. No transaction alters reserves.
export function settleTownMarket(s,flag,pack,result,canFit=()=>true){
 const {stores,banks}=marketSupply(s,flag);
 if(!stores.length)return shopError('This settlement has no working storehouse.');
 const {order,bought,sold,net,packGold}=result,now=realmCalendarTime(s);
 const owner=marketOriginHolders.get(pack);
 for(const [k,n] of Object.entries(order.sell)){
  if(shopCount(pack,k)-(farmGoodsReceipt(owner,pack,k,now)?.obsolete??0)<n)return shopError('Some '+display(k).toLowerCase()+' has passed its market shelf life.');
 }
 if(!canFit(bought-sold,order))return shopError('That basket would overfill your pack. Sell or store items first.');
 const draft=new Map([...stores,...banks].map(b=>{bindMarketBag(b);return [b,{...b.stock}];})),transfers=[];
 const move=(buildings,k,count,incoming)=>{
  for(const b of buildings){
   const bag=draft.get(b);
   const available=incoming?cargoQuantity(s,k,marketCapacity(s,b)-marketWeight(s,bag)):
    Math.max(0,(k==='gold'?marketFree(s,b,k):marketRetail(s,b,k))-(shopCount(b.stock,k)-shopCount(bag,k)));
   const n=Math.min(count,Math.max(0,available));if(!n)continue;
   shopSet(bag,k,shopCount(bag,k)+(incoming?n:-n));if(k!=='gold')transfers.push([b,k,n,incoming]);count-=n;if(!count)return true;
  }
  return !count;
 };
 for(const [k,n] of Object.entries(order.buy))if(!move(stores,k,n,false))return shopError('The storehouse no longer has enough '+display(k).toLowerCase()+'.');
 for(const [k,n] of Object.entries(order.sell))if(!move(stores,k,n,true))return shopError('There is not enough free space in the settlement storehouses.');
 if(net&&!move(banks,'gold',Math.abs(net),net>0))return shopError('The settlement cannot fund that purchase.');
 const toPack=new Map();
 for(const [b,k,n,incoming] of transfers){
  if(!incoming){
   const rows=withdrawMarketOrigin(b.stock,k,n,strictTownMarkets(s)&&marketMakes(k)?flag:null,now);
   if(rows.length){if(!toPack.has(k))toPack.set(k,[]);toPack.get(k).push(...rows);}
  }
 }
 for(const [b,bag] of draft){
  for(const k of Object.keys(b.stock))if(!(k in bag))delete b.stock[k];
  Object.assign(b.stock,bag);
 }
 for(const [k,n] of Object.entries(order.buy)){shopSet(pack,k,shopCount(pack,k)+n);receiveMarketOrigins(pack,k,toPack.get(k));}
 for(const [b,k,n,incoming] of transfers)if(incoming)receiveMarketOrigins(b.stock,k,withdrawMarketOrigin(pack,k,n,null,now));
 for(const [k,n] of Object.entries(order.sell))shopSet(pack,k,shopCount(pack,k)-n);
 shopSet(pack,'gold',packGold-net);
 return {ok:true};
}
function shopClearEquipment(p,order){
 for(const k of Object.keys(order.sell))if(!shopCount(p.pack,k)){
  if(p.weapon===k&&p.gearItems?.[p.gearEquipped?.weapon]?.kind!==k)p.weapon=null;
  if(p.armor===k&&p.gearItems?.[p.gearEquipped?.armor]?.kind!==k)p.armor=null;
  if(p.quality)delete p.quality[k];
 }
}
export function checkoutRealmShop(s,p,a,price,canFit=()=>true){
 bindMarketBag(p,p.pack);
 const stock=realmShopStock(s,p,a.id);
 if(s.localDialogue&&['buy','sell'].some(side=>shopOwn(shopOwn(a.draft,side),'lockpick')!==undefined))
  return shopError('Lockpicks are sold at stocked market stalls, not this counter.');
 if(!stock)return shopError('Enter the correct market before trading. This settlement needs a working storehouse.');
 if(!shopObject(a.quote))return shopError('Review the current prices before purchasing.');
 const location=s.directed?s.director.towns[a.id].flag:a.id;
 const priceStock=s.directed?townMarketPriceStock(s,location)??stock:stock;
 const result=inspectRealmShop(stock,p.pack,a.draft,(k,side,n)=>price(s,k,side,location,priceStock,n),a.quote);
 if(!result.ok)return result;
 const {order,bought,sold,net,packGold,shopGold}=result;
 if(s.directed){
  const settled=settleTownMarket(s,s.director.towns[a.id].flag,p.pack,result,canFit);
  if(!settled.ok)return settled;
 }else{
  if(!canFit(bought-sold,order))return shopError('That basket would overfill your pack. Sell or store items first.');
  for(const side of shopSides)for(const [item,count] of Object.entries(order[side])){
   const origin=side==='buy'?stock:p.pack,destination=side==='buy'?p.pack:stock;
   shopSet(origin,item,shopCount(origin,item)-count);
   shopSet(destination,item,shopCount(destination,item)+count);
  }
  shopSet(p.pack,'gold',packGold-net);shopSet(stock,'gold',shopGold+net);
 }
 for(const side of shopSides)for(const [item,quantity] of Object.entries(order[side]))recordMarketTrade(s,location,side,item,quantity);
 shopClearEquipment(p,order);
 return {ok:true,message:[bought?'Bought '+bought+' item'+(bought===1?'':'s'):null,sold?'sold '+sold+' item'+(sold===1?'':'s'):null].filter(Boolean).join(' and ').replace(/^./,s=>s.toUpperCase())+
  (net>0?' · paid '+net+' gold.':net<0?' · received '+(-net)+' gold.':' · no gold exchanged.')};
}
