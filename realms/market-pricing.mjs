import {isFoodItem} from './food-items.mjs';
import {COMMODITIES,GEAR,itemPrice} from './rules.mjs';
import {DAY,realmCalendarTime,realmOption} from './world.mjs';

const marketPriceTraded=new Set(COMMODITIES.filter(k=>k!=='gold'));
const marketPriceKey=k=>typeof k==='string'&&k.length>0&&k.length<=120&&!['__proto__','prototype','constructor'].includes(k);
const marketPriceCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
const marketPriceClock=s=>Number.isFinite(s.time)?Math.max(0,realmCalendarTime(s)):0;
const marketPriceClamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const marketPriceEntry=(s,location,k)=>marketPriceKey(location)&&Object.hasOwn(s.marketDemand??{},location)&&Object.hasOwn(s.marketDemand[location],k)?s.marketDemand[location][k]:null;

export function enableMarketEconomy(s){
 if(!s||s.marketEconomy===1)return false;
 s.marketEconomy=1;s.marketDemand={};return true;
}

function marketPressureAt(s,location,k){
 const q=marketPriceEntry(s,location,k);
 return q&&Number.isFinite(q.net)&&Number.isFinite(q.at)?q.net*Math.pow(.5,Math.max(0,marketPriceClock(s)-q.at)/(2*DAY)):0;
}

// Persist only successful trades. The bounded price curve uses signed demand;
// actual quantities remain in the existing inventories, never in this ledger.
export function recordMarketTrade(s,location,mode,k,quantity){
 if(s.marketEconomy!==1||!marketPriceKey(location)||!marketPriceTraded.has(k)||!marketPriceCount(quantity))return;
 const net=marketPressureAt(s,location,k)+(mode==='sell'?-quantity:quantity);
 const locationDemand=(s.marketDemand??={})[location]??={};
 locationDemand[k]={net,at:marketPriceClock(s)};
}

export function priceAnyMarket(s,k,mode='buy',location=null,stock=null,quantity=1){
 const base=itemPrice(k,s.marketEconomy===1);
 if(s.marketEconomy!==1||!location||!marketPriceTraded.has(k)){
  return mode==='sell'?Math.max(1,Math.floor(base*.8*realmOption(s,'sellPrice'))):Math.max(1,Math.round(base*realmOption(s,'buyPrice')));
 }
 const relative=mode==='sell'?-1:1;
 const target=GEAR[k]||k.startsWith('scroll')?4:(isFoodItem(k)||['water','wood','stone','fiber','dirt'].includes(k))?20:10;
 const halfLot=relative*marketPriceCount(quantity)/2;
 const available=Math.max(0,marketPriceCount(stock?.[k])-halfLot);
 const net=marketPressureAt(s,location,k)+halfLot;
 const scarcity=marketPriceClamp(.61+1.38*Math.exp(-available/(target*.7))+.38*Math.tanh(net/target),.5,2.37);
 const ask=Math.max(2,Math.ceil(base*scarcity*realmOption(s,'buyPrice')));
 // Mid-lot inventory and demand make a bought lot worth the same before
 // spread when sold straight back. Even custom rate rules preserve that spread.
 return mode==='sell'?Math.max(1,Math.min(ask-1,Math.floor(base*scarcity*.74*realmOption(s,'sellPrice')))):ask;
}
